// QM-Training – Cloudflare Worker (API) mit D1.
//
// Endpunkte (alle JSON):
//   POST /api/login            { code }                         -> { ok, module }
//   GET  /api/attempts         Header Authorization: Bearer <code> -> [ Versuch … ]   (nur eigene)
//   POST /api/attempts         Header Authorization: Bearer <code>, Body { task_id, variant, round, correct, revealed }
//                                                                -> gespeicherter Versuch (attempt_no serverseitig)
//   POST /api/admin/progress   Header Authorization: Bearer <ADMIN_TOKEN>, Body { tasks: { QM1: [task_id…], QM2: […] } }
//                                                                -> { rows: [ { code, module, semester, progress } ],
//                                                                     hidden: [ { module, semester, count } ] }
//   POST /api/admin/semester   Header Authorization: Bearer <ADMIN_TOKEN>, Body { module, semester, hidden }
//                                                                -> { ok }  (Semester nur in der Übersicht aus-/einblenden;
//                                                                   die Codes bleiben gültig, nichts wird gelöscht)
//   POST /api/admin/delete     Header Authorization: Bearer <ADMIN_TOKEN>, Body { codes: [code…] }
//                                                                -> { deleted }  (Code + alle zugehörigen Versuche)
//
// Die Dozenten-Antwort enthält bewusst NUR Code, Modul, Semester (Angabe zum Code) und Fortschritt in Prozent – keine Einzelantworten,
// keine Fehler, keine Zeitstempel. Das wird hier im Backend erzwungen, nicht nur in der Oberfläche.
// Datensparsam: keine IP-Speicherung, keine Logs (siehe wrangler.toml).

const CODE_RE = /^[a-z0-9-]{4,32}$/;
const TASK_RE = /^[a-z0-9_.]{1,100}$/;
const SEM_RE = /^[A-Za-z0-9_-]{1,20}$/;
// Missbrauchsschutz pro Aufgabe statt pro Code: Ein Zählen aller Versuche eines Codes würde bei jedem
// Speichern Hunderte Zeilen lesen (D1 berechnet gelesene Zeilen). So wird nur die eine Aufgabe gezählt.
const MAX_ATTEMPTS_PER_TASK = 500;

function cors(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowed.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

const json = (data, status, headers) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});

const bearer = (request) => {
  const m = (request.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
};
const normCode = (raw) => String(raw || '').trim().toLowerCase();

/** Vergleich in konstanter Zeit (Token nicht über Antwortzeiten erratbar) */
function safeEqual(a, b) {
  const ea = new TextEncoder().encode(a); const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] || 0) ^ (eb[i] || 0);
  return diff === 0;
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

async function findCode(env, code) {
  if (!CODE_RE.test(code)) return null;
  return env.DB.prepare('SELECT code, module FROM codes WHERE code = ?').bind(code).first();
}

const toClient = (r) => ({
  task_id: r.task_id, variant: r.variant, round: r.round,
  correct: !!r.correct, revealed: !!r.revealed, attempt_no: r.attempt_no, timestamp: r.timestamp,
});

export default {
  async fetch(request, env) {
    const h = cors(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const { pathname } = new URL(request.url);

    try {
      if (pathname === '/api/health') return json({ ok: true }, 200, h);

      /* ---------------- Anmeldung ---------------- */
      if (pathname === '/api/login' && request.method === 'POST') {
        const body = await readJson(request);
        const row = await findCode(env, normCode(body?.code));
        if (!row) return json({ ok: false }, 401, h);
        return json({ ok: true, module: row.module }, 200, h);
      }

      /* ---------------- Eigene Versuche ---------------- */
      if (pathname === '/api/attempts') {
        const row = await findCode(env, normCode(bearer(request)));
        if (!row) return json({ error: 'Ungültiger Code' }, 401, h);

        if (request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT task_id, variant, round, correct, revealed, attempt_no, timestamp FROM attempts WHERE code = ? ORDER BY id',
          ).bind(row.code).all();
          return json(results.map(toClient), 200, h);
        }

        if (request.method === 'POST') {
          const b = await readJson(request);
          const variant = Number(b?.variant); const round = Number(b?.round ?? 0);
          if (!b || !TASK_RE.test(String(b.task_id || '')) || !Number.isInteger(variant) || variant < 0 || variant > 99999
            || !Number.isInteger(round) || round < 0 || round > 10000) {
            return json({ error: 'Ungültige Daten' }, 400, h);
          }
          const revealed = b.revealed ? 1 : 0;
          const correct = b.correct && !revealed ? 1 : 0;
          // attempt_no wird serverseitig bestimmt, nicht dem Client geglaubt. Eine Abfrage: zählt nur die Versuche
          // dieser Aufgabe (Index code+task_id), speichert und liefert die Zeile zurück – oder nichts, wenn das Limit erreicht ist.
          const saved = await env.DB.prepare(
            `INSERT INTO attempts (code, task_id, variant, round, correct, revealed, attempt_no)
             SELECT ?1, ?2, ?3, ?4, ?5, ?6, n + 1
             FROM (SELECT COUNT(*) AS n FROM attempts WHERE code = ?1 AND task_id = ?2) WHERE n < ?7
             RETURNING task_id, variant, round, correct, revealed, attempt_no, timestamp`,
          ).bind(row.code, b.task_id, variant, round, correct, revealed, MAX_ATTEMPTS_PER_TASK).first();
          if (!saved) return json({ error: 'Limit erreicht' }, 429, h);
          return json(toClient(saved), 201, h);
        }
      }

      /* ---------------- Dozentenseite ---------------- */
      const isAdmin = () => !!env.ADMIN_TOKEN && safeEqual(bearer(request), env.ADMIN_TOKEN);

      if (pathname === '/api/admin/delete' && request.method === 'POST') {
        if (!isAdmin()) return json({ error: 'Nicht autorisiert' }, 401, h);
        const b = await readJson(request);
        const list = Array.isArray(b?.codes) ? [...new Set(b.codes.map(normCode))].filter((c) => CODE_RE.test(c)) : [];
        if (!list.length || list.length > 1000) return json({ error: 'Ungültige Daten' }, 400, h);
        // Erst die Versuche, dann die Codes – unabhängig davon, ob Fremdschlüssel aktiv sind
        const stmts = list.flatMap((c) => [
          env.DB.prepare('DELETE FROM attempts WHERE code = ?').bind(c),
          env.DB.prepare('DELETE FROM codes WHERE code = ?').bind(c),
        ]);
        const res = await env.DB.batch(stmts);
        const deleted = res.filter((_, i) => i % 2 === 1).reduce((a, r) => a + (r.meta?.changes || 0), 0);
        return json({ deleted }, 200, h);
      }

      if (pathname === '/api/admin/semester' && request.method === 'POST') {
        if (!isAdmin()) return json({ error: 'Nicht autorisiert' }, 401, h);
        const b = await readJson(request);
        if (!b || !['QM1', 'QM2'].includes(b.module) || !SEM_RE.test(String(b.semester || ''))) {
          return json({ error: 'Ungültige Daten' }, 400, h);
        }
        // Nur die Sichtbarkeit in der Übersicht – Codes und Versuche bleiben unverändert, die Codes funktionieren weiter.
        const stmt = b.hidden
          ? 'INSERT OR IGNORE INTO hidden_semesters (module, semester) VALUES (?, ?)'
          : 'DELETE FROM hidden_semesters WHERE module = ? AND semester = ?';
        await env.DB.prepare(stmt).bind(b.module, b.semester).run();
        return json({ ok: true }, 200, h);
      }

      if (pathname === '/api/admin/progress' && request.method === 'POST') {
        if (!isAdmin()) return json({ error: 'Nicht autorisiert' }, 401, h);
        const b = await readJson(request);
        const tasks = b?.tasks || {};
        const sets = {};
        for (const [mod, ids] of Object.entries(tasks)) {
          if (!['QM1', 'QM2'].includes(mod) || !Array.isArray(ids)) continue;
          sets[mod] = new Set(ids.filter((id) => TASK_RE.test(String(id))));
        }
        const [{ results: codes }, { results: hidden }] = await env.DB.batch([
          env.DB.prepare(`SELECT code, module, semester FROM codes
            WHERE NOT EXISTS (SELECT 1 FROM hidden_semesters hs WHERE hs.module = codes.module AND hs.semester = codes.semester)
            ORDER BY code`),
          env.DB.prepare(`SELECT hs.module, hs.semester, COUNT(c.code) AS count FROM hidden_semesters hs
            LEFT JOIN codes c ON c.module = hs.module AND c.semester = hs.semester
            GROUP BY hs.module, hs.semester ORDER BY hs.semester`),
        ]);
        const { results: solved } = await env.DB.prepare(
          'SELECT DISTINCT code, task_id FROM attempts WHERE correct = 1',
        ).all();
        const byCode = new Map();
        for (const r of solved) {
          if (!byCode.has(r.code)) byCode.set(r.code, []);
          byCode.get(r.code).push(r.task_id);
        }
        // Ausschließlich Code, Modul, Semester und Fortschritt in Prozent
        const rows = codes.map(({ code, module, semester }) => {
          const ids = sets[module];
          if (!ids || !ids.size) return { code, module, semester, progress: 0 };
          const n = (byCode.get(code) || []).filter((t) => ids.has(t)).length;
          return { code, module, semester, progress: Math.round((n / ids.size) * 100) };
        });
        return json({ rows, hidden }, 200, h);
      }

      if (pathname.startsWith('/api/')) return json({ error: 'Nicht gefunden' }, 404, h);
      // alles andere: statische Dateien der App
      return env.ASSETS ? env.ASSETS.fetch(request) : json({ error: 'Nicht gefunden' }, 404, h);
    } catch (err) {
      return json({ error: 'Serverfehler' }, 500, h);
    }
  },
};
