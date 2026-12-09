// Backend-Schicht.
//
// - Code `test`  -> LocalBackend: Fortschritt nur im localStorage dieses Browsers,
//                   keinerlei Schreibzugriffe aufs Backend.
// - andere Codes -> MockServer: simuliert vorerst den späteren Cloudflare Worker + D1
//                   (Tabellen `codes` und `attempts`) im localStorage.
//                   Später durch einen WorkerBackend mit fetch() ersetzen; die
//                   Schnittstelle (login / getAttempts / saveAttempt / adminProgress)
//                   bleibt gleich.
//
// Datensparsam: gespeichert werden nur code, task_id, variant, round, correct, revealed, attempt_no, timestamp.
// round = Runde des Slots (neue Variante nach „Lösung anzeigen“ bzw. Übungsrunde),
// revealed = true markiert „Lösung anzeigen“ (zählt nie als gelöst).

import { loadAllTasks } from './catalog.js';
import { BACKEND, API_BASE } from './config.js';

export const TEST_CODE = 'test';

export function normalizeCode(raw) {
  return String(raw || '').trim().toLowerCase();
}

function readJson(storage, key, fallback) {
  try {
    const v = storage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(storage, key, value) {
  try { storage.setItem(key, JSON.stringify(value)); } catch { /* z. B. privater Modus */ }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Sitzung (nur Tab-lokal)                                             */
/* ------------------------------------------------------------------ */
export const session = {
  get() { return readJson(sessionStorage, 'qmt_session', null); },
  set(s) { writeJson(sessionStorage, 'qmt_session', s); },
  clear() { try { sessionStorage.removeItem('qmt_session'); } catch { /* egal */ } },
};

/* ------------------------------------------------------------------ */
/* Code `test`: nur localStorage                                       */
/* ------------------------------------------------------------------ */
class LocalBackend {
  key(module) { return `qmt_test_attempts_${module}`; }
  async getAttempts(_code, module) { return readJson(localStorage, this.key(module), []); }
  async saveAttempt(_code, module, attempt) {
    const list = readJson(localStorage, this.key(module), []);
    list.push(attempt);
    writeJson(localStorage, this.key(module), list);
    return attempt;
  }
  async reset(module) { try { localStorage.removeItem(this.key(module)); } catch { /* egal */ } }
}

/* ------------------------------------------------------------------ */
/* Mock des späteren Workers (nur für den Prototyp)                    */
/* ------------------------------------------------------------------ */
const MOCK_KEY = 'qmt_mock_db';

// Nur Platzhalter-Codes für den Prototyp. Echte Codes liegen später
// ausschließlich in D1 und niemals im Repository.
const MOCK_SEED_CODES = [
  { code: 'demo1', module: 'QM1', semester: 'WS2026' },
  { code: 'demo2', module: 'QM1', semester: 'WS2026' },
  { code: 'demo3', module: 'QM1', semester: 'WS2025' },
  { code: 'demo4', module: 'QM2', semester: 'SS2027' },
  { code: 'demo5', module: 'QM2', semester: 'SS2027' },
];

class MockServer {
  db() {
    const db = readJson(localStorage, MOCK_KEY, null);
    if (db) return db;
    const fresh = { codes: MOCK_SEED_CODES, attempts: [] };
    writeJson(localStorage, MOCK_KEY, fresh);
    return fresh;
  }
  save(db) { writeJson(localStorage, MOCK_KEY, db); }

  /** POST /login  -> { module } | Fehler */
  async login(code) {
    await delay(120);
    const entry = this.db().codes.find((c) => c.code === code);
    if (!entry) return { ok: false };
    return { ok: true, module: entry.module };
  }

  /** GET /attempts?code=…  (nur eigene Versuche) */
  async getAttempts(code, module) {
    await delay(60);
    return this.db().attempts
      .filter((a) => a.code === code && a.module === module)
      .map(({ code: _c, module: _m, ...rest }) => rest);
  }

  /** POST /attempts */
  async saveAttempt(code, module, attempt) {
    await delay(60);
    const db = this.db();
    const entry = db.codes.find((c) => c.code === code && c.module === module);
    if (!entry) throw new Error('Ungültiger Code');
    // attempt_no wird serverseitig bestimmt, nicht dem Client geglaubt
    const prior = db.attempts.filter((a) => a.code === code && a.task_id === attempt.task_id).length;
    const row = {
      code,
      module,
      task_id: attempt.task_id,
      variant: attempt.variant,
      round: attempt.round ?? 0,
      correct: !!attempt.correct && !attempt.revealed,
      revealed: !!attempt.revealed,
      attempt_no: prior + 1,
      timestamp: new Date().toISOString(),
    };
    db.attempts.push(row);
    this.save(db);
    const { code: _c, module: _m, ...rest } = row;
    return rest;
  }

  /**
   * GET /admin/progress (geschützt)
   * Liefert ausschließlich { rows: [{ code, module, semester, progress }], hidden } – keine Einzelantworten, keine Fehler,
   * keine Zeitstempel. Diese Beschränkung gehört später in den Worker, nicht in die UI.
   */
  async adminProgress(token) {
    await delay(150);
    if (!token) throw new Error('Nicht autorisiert');
    const db = this.db();
    const totals = {};
    for (const m of new Set(db.codes.map((c) => c.module))) {
      try { totals[m] = (await loadAllTasks(m)).map((t) => t.id); } catch { totals[m] = []; }
    }
    const hiddenList = db.hidden || [];
    const isHidden = (m, sem) => hiddenList.some((h) => h.module === m && h.semester === sem);
    // Ältere lokale Testdaten haben noch kein Semester
    const codes = db.codes.map((c) => ({ ...c, semester: c.semester || MOCK_SEED_CODES.find((d) => d.code === c.code)?.semester || 'WS2026' }));
    const hidden = hiddenList.map((h) => ({ ...h, count: codes.filter((c) => c.module === h.module && c.semester === h.semester).length }));
    const rows = codes.filter((c) => !isHidden(c.module, c.semester)).map(({ code, module, semester }) => {
      const ids = new Set(totals[module] || []);
      const solved = new Set(
        db.attempts.filter((a) => a.code === code && a.correct && ids.has(a.task_id)).map((a) => a.task_id),
      );
      const progress = ids.size ? Math.round((solved.size / ids.size) * 100) : 0;
      return { code, module, semester, progress };
    });
    return { rows, hidden };
  }

  /** POST /admin/semester (geschützt): Semester in der Übersicht aus-/einblenden, Codes bleiben gültig */
  async adminSemester(token, module, semester, hide) {
    await delay(100);
    if (!token) throw new Error('Nicht autorisiert');
    const db = this.db();
    db.hidden = (db.hidden || []).filter((h) => !(h.module === module && h.semester === semester));
    if (hide) db.hidden.push({ module, semester });
    this.save(db);
    return { ok: true };
  }

  /** POST /admin/delete (geschützt): Codes samt Versuchen löschen */
  async adminDelete(token, codes) {
    await delay(150);
    if (!token) throw new Error('Nicht autorisiert');
    const db = this.db(); const set = new Set(codes);
    const before = db.codes.length;
    db.codes = db.codes.filter((c) => !set.has(c.code));
    db.attempts = db.attempts.filter((a) => !set.has(a.code));
    this.save(db);
    return { deleted: before - db.codes.length };
  }

  async resetAll() { try { localStorage.removeItem(MOCK_KEY); } catch { /* egal */ } }
}

/* ------------------------------------------------------------------ */
/* Echtes Backend: Cloudflare Worker + D1 (worker/src/index.js)        */
/* ------------------------------------------------------------------ */
class WorkerBackend {
  async call(path, { method = 'GET', token, body } = {}) {
    const res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.error || `HTTP ${res.status}`); e.status = res.status; throw e; }
    return data;
  }
  async login(code) {
    try { return await this.call('/login', { method: 'POST', body: { code } }); } catch (e) { if (e.status === 401) return { ok: false }; throw e; }
  }
  getAttempts(code) { return this.call('/attempts', { token: code }); }
  saveAttempt(code, _module, attempt) { return this.call('/attempts', { method: 'POST', token: code, body: attempt }); }
  async adminProgress(token) {
    const cat = await (await fetch(new URL('../../data/catalog.json', import.meta.url), { cache: 'no-cache' })).json();
    const tasks = {};
    for (const [id, m] of Object.entries(cat.modules)) {
      if (!m.available) continue;
      try { tasks[id] = (await loadAllTasks(id)).map((t) => t.id); } catch { tasks[id] = []; }
    }
    return this.call('/admin/progress', { method: 'POST', token, body: { tasks } });
  }
  adminDelete(token, codes) { return this.call('/admin/delete', { method: 'POST', token, body: { codes } }); }
  adminSemester(token, module, semester, hidden) {
    return this.call('/admin/semester', { method: 'POST', token, body: { module, semester, hidden } });
  }
}

const local = new LocalBackend();
export const mockServer = new MockServer();
/** Backend für Codes ≠ test: Mock (lokal) oder Worker (veröffentlicht), siehe config.js */
export const server = BACKEND === 'worker' ? new WorkerBackend() : mockServer;
export const isMock = BACKEND !== 'worker';

/** Anmeldung: `test` braucht kein Backend */
export async function login(rawCode) {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, reason: 'leer' };
  if (code === TEST_CODE) return { ok: true, code, module: null, isTest: true };
  const res = await server.login(code);
  return res.ok ? { ok: true, code, module: res.module, isTest: false } : { ok: false, reason: 'unbekannt' };
}

/** Backend für die aktuelle Sitzung */
export function backendFor(sess) {
  const isTest = sess.code === TEST_CODE;
  const impl = isTest ? local : server;
  return {
    isTest,
    getAttempts: () => impl.getAttempts(sess.code, sess.module),
    async saveAttempt(attempt) {
      if (isTest) {
        const prior = (await local.getAttempts(sess.code, sess.module))
          .filter((a) => a.task_id === attempt.task_id).length;
        return local.saveAttempt(sess.code, sess.module, {
          ...attempt, attempt_no: prior + 1, timestamp: new Date().toISOString(),
        });
      }
      return server.saveAttempt(sess.code, sess.module, attempt);
    },
    reset: isTest ? () => local.reset(sess.module) : null,
  };
}
