// Freigegebene interaktive Module (zusätzlich zum NV-Modul):
//   corr    – Korrelation schätzen (Einheit 9)
//   hist    – Histogramm bauen (Einheit 2)
//   boxplot – Boxplot zeichnen (Einheit 4)
//   expected – erwartete Häufigkeiten in der Kreuztabelle (Einheit 10)
// QM II: value – Wert im Output anklicken · apa – APA-Bericht zusammensetzen (beide mit R-Pool, Feld `pool`)
//        fvalue – F-Wert einstellen · regline – Regressionsgerade anpassen · interaction – Interaktionsdiagramm bauen
// Aufgabentyp im JSON: { "type": "interactive", "module": "corr" | "hist" | "boxplot" | "expected" }
// Varianten deterministisch über den Aufgaben-Zufallsgenerator; „Lösung anzeigen“ nach 3 Fehlversuchen,
// danach neue Variante (wie bei allen Aufgaben).

import * as S from './trainer/stats.js';
import { num } from './trainer/math.js';
import { findables, apaBlanks } from './qm2-outputs.js';

const W = 520; const H = 300; const P = { l: 44, r: 14, t: 16, b: 36 };
const frame = (x0, x1, y0, y1) => ({
  sx: (x) => P.l + ((x - x0) / (x1 - x0)) * (W - P.l - P.r),
  sy: (y) => H - P.b - ((y - y0) / (y1 - y0)) * (H - P.t - P.b),
});
const axisLabels = (xl, yl) => `<text class="tick" x="${W / 2}" y="${H - 4}" text-anchor="middle">${xl}</text>`
  + (yl ? `<text class="tick" transform="translate(12 ${H / 2}) rotate(-90)" text-anchor="middle">${yl}</text>` : '');

const escH = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slide = (id, label, min, max, step, v) => `<div><label>${label} <output data-o="${id}"></output></label><input type="range" data-s="${id}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const get = (box, id) => Number(box.querySelector(`[data-s="${id}"]`).value);
const set = (box, id, v) => { box.querySelector(`[data-s="${id}"]`).value = v; };
const outs = (box) => box.querySelectorAll('[data-s]').forEach((i) => { box.querySelector(`[data-o="${i.dataset.s}"]`).textContent = num(Number(i.value), 1); });
const onSlide = (box, draw) => { box.querySelectorAll('[data-s]').forEach((i) => i.addEventListener('input', () => draw(box))); draw(box); };

/* ------------------------------------------------------------------ */
/* Modul-Definitionen: build(R) -> { prompt, html, init(box), read(box), check(value) -> {ok, msg}, show(box), solutionHtml } */
/* ------------------------------------------------------------------ */
const MODULES = {
  corr(R) {
    const contexts = [
      ['Schlafdauer (X)', 'Konzentration (Y)'], ['Lerndauer (X)', 'Prüfungsleistung (Y)'],
      ['Stresserleben (X)', 'Schlafqualität (Y)'], ['Soziale Unterstützung (X)', 'Depressivität (Y)'],
    ];
    const [xl, yl] = R.pick(contexts);
    const rho = R.int(-95, 95) / 100; const n = 40;
    const z = Array.from({ length: n }, () => [R.normal(), R.normal()]);
    const x = z.map(([a]) => 50 + 10 * a); const y = z.map(([a, b]) => 50 + 10 * (rho * a + Math.sqrt(1 - rho * rho) * b));
    const r = S.cor(x, y);
    const f = frame(15, 85, 15, 85);
    const cohen = (v) => (Math.abs(v) < 0.1 ? 'kein nennenswerter' : Math.abs(v) < 0.3 ? 'kleiner' : Math.abs(v) < 0.5 ? 'mittlerer' : 'großer');
    return {
      prompt: `<p>Das Streudiagramm zeigt ${xl.replace(' (X)', '')} und ${yl.replace(' (Y)', '')} von n = ${n} Personen.</p>
        <p><strong>Schätzen Sie die Pearson-Korrelation r</strong> mit dem Regler und bestätigen Sie. Als richtig gilt eine Abweichung von höchstens 0,15.</p>`,
      html: `<svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Streudiagramm">
          <line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${H - P.b}" y2="${H - P.b}"/><line class="axis" x1="${P.l}" x2="${P.l}" y1="${P.t}" y2="${H - P.b}"/>
          ${axisLabels(xl, yl)}${x.map((v, i) => `<circle cx="${f.sx(v).toFixed(1)}" cy="${f.sy(y[i]).toFixed(1)}" r="4" fill="#621C37" fill-opacity=".7"/>`).join('')}</svg>
        <div class="nv-controls"><div><label>Ihre Schätzung r <output data-o>0</output></label>
          <input type="range" data-r min="-100" max="100" step="1" value="0" aria-label="geschätzte Korrelation r"></div></div>`,
      init(box) { const i = box.querySelector('[data-r]'); i.addEventListener('input', () => { box.querySelector('[data-o]').textContent = num(i.value / 100); }); },
      read: (box) => box.querySelector('[data-r]').value / 100,
      check: (g) => ({
        ok: Math.abs(g - r) <= 0.15,
        msg: Math.abs(g - r) <= 0.15 ? '' : g * r < 0 ? 'Achten Sie auf die Richtung: Steigt die Punktewolke an (positiv) oder fällt sie ab (negativ)?'
          : Math.abs(g) < Math.abs(r) ? 'Der Zusammenhang ist stärker, als Sie schätzen – je enger die Ellipse, desto größer |r|.'
            : 'Der Zusammenhang ist schwächer, als Sie schätzen – eine breite, rundliche Wolke spricht für kleines |r|.',
      }),
      show(box) { const i = box.querySelector('[data-r]'); i.value = Math.round(r * 100); i.dispatchEvent(new Event('input')); },
      solutionHtml: `<p>Tatsächlich ist r = ${num(r)}: ein ${cohen(r)} ${r < 0 ? 'negativer' : 'positiver'} Zusammenhang nach Cohen (|r| ≥ .10 klein, ≥ .30 mittel, ≥ .50 groß).</p>`,
    };
  },

  hist(R) {
    const themes = [
      ['Alkoholkonsum (Gläser pro Woche)', 'Gläser pro Woche'], ['Anzahl Psychotherapiesitzungen im letzten Monat', 'Sitzungen'],
      ['Anzahl nächtlicher Wachphasen', 'Wachphasen'], ['Sporteinheiten pro Woche', 'Einheiten pro Woche'],
    ];
    const [title, xl] = R.pick(themes);
    const K = 6; const N = R.int(12, 20);
    const center = R.int(1, 3) + 0.5;
    const data = Array.from({ length: N }, () => Math.min(K - 1, Math.max(0, Math.round(R.normal(center, 1.3)))));
    const target = Array.from({ length: K }, (_, i) => data.filter((v) => v === i).length);
    const state = Array(K).fill(0);
    const draw = (box) => {
      const ymax = Math.max(8, ...target, ...state) + 1; const f = frame(-0.5, K - 0.5, 0, ymax); const bw = (W - P.l - P.r) / K;
      let g = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(0)}" y2="${f.sy(0)}"/><line class="axis" x1="${P.l}" x2="${P.l}" y1="${P.t}" y2="${f.sy(0)}"/>`;
      for (let yy = 0; yy <= ymax; yy += 2) g += `<text class="tick" x="${P.l - 6}" y="${f.sy(yy) + 4}" text-anchor="end">${yy}</text>`;
      state.forEach((c, i) => {
        g += `<rect x="${f.sx(i) - bw / 2 + 2}" width="${bw - 4}" y="${f.sy(c)}" height="${f.sy(0) - f.sy(c)}" fill="#621C37" fill-opacity=".8"/>`;
        g += `<text class="tick" x="${f.sx(i)}" y="${H - P.b + 16}" text-anchor="middle">${i}</text>`;
      });
      box.querySelector('svg').innerHTML = g + axisLabels(xl, 'absolute Häufigkeit f');
      box.querySelectorAll('[data-c]').forEach((o) => { o.textContent = state[Number(o.dataset.c)]; });
    };
    return {
      prompt: `<p>N = ${N} Personen gaben ihre ${title} an.</p><p class="lab-urliste"><strong>Urliste:</strong> ${data.join('; ')}</p>
        <p><strong>Stellen Sie das Histogramm der absoluten Häufigkeiten ein</strong> (Plus/Minus je Ausprägung) und bestätigen Sie.</p>`,
      html: `<svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Histogramm"></svg>
        <div class="lab-bars">${state.map((_, i) => `<div><span>${i}</span><button type="button" class="secondary" data-i="${i}" data-d="-1" aria-label="Säule ${i} verringern">−</button><output data-c="${i}">0</output><button type="button" class="secondary" data-i="${i}" data-d="1" aria-label="Säule ${i} erhöhen">+</button></div>`).join('')}</div>`,
      init(box) {
        box.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.dataset.i); state[i] = Math.max(0, Math.min(N, state[i] + Number(b.dataset.d))); draw(box);
        }));
        draw(box);
      },
      read: () => state.slice(),
      check: (s) => {
        const wrong = target.map((t, i) => (t !== s[i] ? i : null)).filter((v) => v !== null);
        const sum = s.reduce((a, b) => a + b, 0);
        return { ok: !wrong.length, msg: wrong.length ? `Prüfen Sie die Säule(n) für ${wrong.join(', ')}.${sum !== N ? ` Ihre Säulen ergeben zusammen ${sum}, es sind aber N = ${N} Personen.` : ''} Tipp: zuerst eine Strichliste anlegen.` : '' };
      },
      show(box) { target.forEach((t, i) => { state[i] = t; }); draw(box); },
      solutionHtml: `<p>Häufigkeitstabelle: ${target.map((t, i) => `${i}: ${t}`).join(' · ')} (Summe N = ${N}). Die Säulenhöhen entsprechen den absoluten Häufigkeiten f<sub>j</sub>.</p>`,
    };
  },

  boxplot(R) {
    const themes = ['Tremor-Ratings (Händezittern)', 'Stresswerte', 'Anzahl der Fehltage', 'Grübelneigung (Fragebogenwert)'];
    const title = R.pick(themes);
    const n = R.pick([10, 12, 15, 16]);
    let raw;
    do { raw = Array.from({ length: n }, () => Math.max(0, Math.min(20, Math.round(R.normal(9, 3.5))))); } while (new Set(raw).size < 6);
    if (R.next() < 0.4) raw[R.int(0, n - 1)] = R.pick([0, 1, 19, 20]); // gelegentlich ein Ausreißer
    const xs = [...raw].sort((a, b) => a - b);
    const quart = (a, al) => { const nn = a.length * al; return Number.isInteger(nn) ? (a[nn - 1] + a[nn]) / 2 : a[Math.ceil(nn) - 1]; };
    const md = S.median(xs); const q1 = quart(xs, 0.25); const q3 = quart(xs, 0.75); const iqr = q3 - q1;
    const sol = { md, q1, q3, wl: Math.min(...xs.filter((v) => v >= q1 - 1.5 * iqr)), wh: Math.max(...xs.filter((v) => v <= q3 + 1.5 * iqr)) };
    const out = xs.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr);
    const keys = [['wl', 'unterer Whisker'], ['q1', 'unteres Quartil'], ['md', 'Median'], ['q3', 'oberes Quartil'], ['wh', 'oberer Whisker']];
    const val = (box, k) => Number(box.querySelector(`[data-k="${k}"]`).value) / 2;
    const draw = (box) => {
      const v = Object.fromEntries(keys.map(([k]) => [k, val(box, k)]));
      keys.forEach(([k]) => { box.querySelector(`[data-o="${k}"]`).textContent = num(v[k], 1); });
      const sx = (x) => 30 + (x / 20) * (W - 60);
      let g = '<line class="axis" x1="30" x2="490" y1="140" y2="140"/>';
      for (let x = 0; x <= 20; x += 2) g += `<text class="tick" x="${sx(x)}" y="158" text-anchor="middle">${x}</text>`;
      xs.forEach((x) => { g += `<circle cx="${sx(x)}" cy="122" r="3" fill="#999"/>`; });
      g += `<line x1="${sx(v.wl)}" x2="${sx(v.q1)}" y1="70" y2="70" stroke="#621C37" stroke-width="2"/><line x1="${sx(v.q3)}" x2="${sx(v.wh)}" y1="70" y2="70" stroke="#621C37" stroke-width="2"/>`;
      g += `<line x1="${sx(v.wl)}" x2="${sx(v.wl)}" y1="55" y2="85" stroke="#621C37" stroke-width="2"/><line x1="${sx(v.wh)}" x2="${sx(v.wh)}" y1="55" y2="85" stroke="#621C37" stroke-width="2"/>`;
      g += `<rect x="${sx(Math.min(v.q1, v.q3))}" width="${Math.abs(sx(v.q3) - sx(v.q1))}" y="40" height="60" fill="#fff" stroke="#621C37" stroke-width="2"/>`;
      g += `<line x1="${sx(v.md)}" x2="${sx(v.md)}" y1="40" y2="100" stroke="#EE0071" stroke-width="3"/>`;
      box.querySelector('svg').innerHTML = g;
    };
    return {
      prompt: `<p>Von N = ${n} Personen liegen ${title} vor.</p><p class="lab-urliste"><strong>Urliste:</strong> ${raw.join('; ')}</p>
        <p><strong>Stellen Sie den Boxplot ein</strong> (Median, Quartile nach Folienregel, Whisker bis zum letzten Wert innerhalb 1,5 · IQR) und bestätigen Sie.</p>`,
      html: `<svg class="lab-svg" viewBox="0 0 ${W} 170" role="img" aria-label="Boxplot"></svg>
        <div class="nv-controls">${keys.map(([k, l], i) => `<div><label>${l} <output data-o="${k}"></output></label><input type="range" data-k="${k}" min="0" max="40" value="${8 + i * 6}" aria-label="${l}"></div>`).join('')}</div>`,
      init(box) { box.querySelectorAll('[data-k]').forEach((i) => i.addEventListener('input', () => draw(box))); draw(box); },
      read: (box) => Object.fromEntries(keys.map(([k]) => [k, val(box, k)])),
      check: (v) => {
        const wrong = keys.filter(([k]) => Math.abs(v[k] - sol[k]) > 0.01).map(([, l]) => l);
        return { ok: !wrong.length, msg: wrong.length ? `Noch nicht richtig: ${wrong.join(', ')}. Tipp: Werte sortieren und n · α prüfen (ganzzahlig → Mittel aus x<sub>(l)</sub> und x<sub>(l+1)</sub>).` : '' };
      },
      show(box) { keys.forEach(([k]) => { box.querySelector(`[data-k="${k}"]`).value = Math.round(sol[k] * 2); }); draw(box); },
      solutionHtml: `<p>Sortiert: ${xs.join('; ')}<br>Median = ${num(md)}, x̃<sub>0,25</sub> = ${num(q1)}, x̃<sub>0,75</sub> = ${num(q3)}, IQR = ${num(iqr)}.<br>
        Grenzen: ${num(q1)} − 1,5 · ${num(iqr)} = ${num(q1 - 1.5 * iqr)} und ${num(q3)} + 1,5 · ${num(iqr)} = ${num(q3 + 1.5 * iqr)} → Whisker ${num(sol.wl)} bis ${num(sol.wh)}.
        ${out.length ? `Ausreißer: ${out.join(', ')}.` : 'Keine Ausreißer.'}</p>`,
    };
  },

  expected(R) {
    const themes = [
      { rows: ['Therapie', 'Warteliste'], cols: ['Erfolg: ja', 'Erfolg: nein'], text: 'Behandlungsgruppe und Therapieerfolg' },
      { rows: ['Achtsamkeitstraining', 'Kontrollgruppe'], cols: ['Rückfall: ja', 'Rückfall: nein'], text: 'Gruppe und Rückfall nach 6 Monaten' },
      { rows: ['Studierende', 'Berufstätige'], cols: ['Schlafstörung: ja', 'Schlafstörung: nein'], text: 'Lebenssituation und Schlafstörung' },
    ];
    const th = R.pick(themes);
    const o = [[R.int(8, 40), R.int(8, 40)], [R.int(8, 40), R.int(8, 40)]];
    const rs = o.map((r) => r[0] + r[1]); const cs = [o[0][0] + o[1][0], o[0][1] + o[1][1]]; const N = rs[0] + rs[1];
    const exact = o.map((r, i) => r.map((_, j) => (rs[i] * cs[j]) / N));
    const e = exact.map((r) => r.map((v) => Math.round(v * 100) / 100));
    const chi = o.flat().reduce((a, v, k) => a + (v - exact.flat()[k]) ** 2 / exact.flat()[k], 0);
    return {
      prompt: `<p>Untersucht wird der Zusammenhang zwischen ${th.text} (N = ${N}).</p>
        <p><strong>Tragen Sie unter jede beobachtete Häufigkeit die unter H<sub>0</sub> (stochastische Unabhängigkeit) erwartete Häufigkeit f<sub>e</sub> ein</strong> (2 Nachkommastellen) und bestätigen Sie.</p>`,
      html: `<table class="data-table"><thead><tr><th></th><th scope="col">${th.cols[0]}</th><th scope="col">${th.cols[1]}</th><th scope="col">Σ</th></tr></thead><tbody>
        ${o.map((r, i) => `<tr><th scope="row">${th.rows[i]}</th>${r.map((v, j) => `<td>${v}<br><input type="text" inputmode="decimal" class="lab-in" data-i="${i}" data-j="${j}" aria-label="erwartete Häufigkeit ${th.rows[i]}, ${th.cols[j]}" placeholder="f_e"></td>`).join('')}<td>${rs[i]}</td></tr>`).join('')}
        <tr><th scope="row">Σ</th><td>${cs[0]}</td><td>${cs[1]}</td><td>${N}</td></tr></tbody></table>`,
      init() {},
      read: (box) => [...box.querySelectorAll('.lab-in')].map((inp) => ({ i: +inp.dataset.i, j: +inp.dataset.j, v: Number(inp.value.replace(/\s/g, '').replace(',', '.')), inp })),
      check: (cells) => {
        let wrong = 0;
        cells.forEach(({ i, j, v, inp }) => {
          const ok = Number.isFinite(v) && Math.abs(v - e[i][j]) <= 0.011;
          inp.style.borderColor = ok ? 'var(--ok)' : 'var(--bad)'; if (!ok) wrong += 1;
        });
        return { ok: !wrong, msg: wrong ? `${wrong} Feld(er) stimmen noch nicht. Formel: f<sub>e</sub> = Zeilensumme · Spaltensumme / N.` : '' };
      },
      show(box) { box.querySelectorAll('.lab-in').forEach((inp) => { inp.value = String(e[+inp.dataset.i][+inp.dataset.j]).replace('.', ','); inp.style.borderColor = ''; }); },
      solutionHtml: `<p>f<sub>e</sub> = Zeilensumme · Spaltensumme / N, z. B. ${rs[0]} · ${cs[0]} / ${N} = ${num(e[0][0])}.<br>
        Erwartet: ${th.rows[0]} ${num(e[0][0])} / ${num(e[0][1])}; ${th.rows[1]} ${num(e[1][0])} / ${num(e[1][1])}.<br>
        Damit ergibt sich χ² = ${num(chi)} (df = 1, χ²<sub>krit</sub> = 3,841) → H<sub>0</sub> ${chi > 3.841 ? 'verwerfen' : 'beibehalten'}.</p>`,
    };
  },

  /* ---------------- QM II: Wert im Output finden ---------------- */
  value(R, { variants, idx, kind }) {
    const v = variants[idx]; const lines = v.output.split('\n');
    const NUM = /(?:< ?)?(?<![\w.])-?\d+(?:\.\d+)?(?:e-\d+)?(?![\w.])/g;
    const [label, hits] = R.pick(findables(kind, v)); const ids = hits.map(([i, n]) => `${i}-${n}`);
    const html = lines.map((l, i) => {
      let n = -1; let last = 0; let out = '';
      for (const m of l.matchAll(NUM)) { n += 1; out += `${escH(l.slice(last, m.index))}<button type="button" class="num" data-p="${i}-${n}" aria-pressed="false">${escH(m[0])}</button>`; last = m.index + m[0].length; }
      return out + escH(l.slice(last));
    }).join('\n');
    const select = (box, id) => box.querySelectorAll('.num').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === id)));
    return {
      prompt: `<p>${escH(v.text)}</p><p><strong>Klicken Sie im Output auf ${label}</strong> und bestätigen Sie.</p>`,
      html: `<pre class="r-output">${html}</pre>`,
      init(box) { box.querySelectorAll('.num').forEach((b) => b.addEventListener('click', () => select(box, b.dataset.p))); },
      read: (box) => box.querySelector('.num[aria-pressed="true"]')?.dataset.p ?? null,
      check: (id) => ({ ok: ids.includes(id), empty: id === null, msg: 'Das ist ein anderer Wert. Achten Sie auf Zeile und Spaltenüberschrift.' }),
      show(box) { select(box, ids[0]); },
      get solutionHtml() { return `<p>Gesucht war ${label}: <strong>${escH([...lines[hits[0][0]].matchAll(NUM)][hits[0][1]][0])}</strong> (im Output markiert).</p>`; },
    };
  },

  /* ---------------- QM II: APA-Bericht zusammensetzen ---------------- */
  apa(R, { variants, idx, kind }) {
    const list = kind === 'mixed' ? variants.filter((x) => x.korr === 'keine') : variants;
    const v = { ...list[idx % list.length], i: R.int(0, 2) }; const parts = apaBlanks(kind, v, R); const gaps = parts.filter((x) => typeof x !== 'string');
    const full = parts.map((x) => (typeof x === 'string' ? x : x.ans)).join('');
    return {
      prompt: `<p>${escH(v.text)}</p><pre class="r-output">${escH(v.output)}</pre><p><strong>Vervollständigen Sie den Ergebnisbericht.</strong></p>`,
      html: `<p class="apa">${parts.map((x) => (typeof x === 'string' ? escH(x) : `<select aria-label="${x.label}"><option value="">…</option>${R.sample(x.opts, x.opts.length).map((o) => `<option>${escH(o)}</option>`).join('')}</select>`)).join('')}</p>`,
      init() {},
      read: (box) => [...box.querySelectorAll('select')],
      check: (sel) => {
        if (sel.some((x) => !x.value)) return { ok: false, empty: true };   // keine Rückmeldung ohne Versuch
        const wrong = gaps.filter((g, i) => sel[i].value !== g.ans); sel.forEach((x, i) => { x.style.borderColor = x.value === gaps[i].ans ? 'var(--ok)' : 'var(--bad)'; });
        return { ok: !wrong.length, msg: `Prüfen Sie: ${wrong.map((g) => g.label).join(', ')}.` };
      },
      show(box) { box.querySelectorAll('select').forEach((x, i) => { x.value = gaps[i].ans; x.style.borderColor = ''; }); },
      solutionHtml: `<p>${escH(full)}</p>`,
    };
  },

  /* ---------------- QM II: F-Wert einstellen ---------------- */
  fvalue(R) {
    const n = 12; const target = R.pick([1, 2, 3, 4, 5, 6, 8, 10]); const F = (d, s) => (n * d * d) / (s * s);
    const z = [0, 1, 2].map(() => { const r = Array.from({ length: n }, () => R.normal()); const m = S.mean(r); const sd = S.sd(r); return r.map((v) => (v - m) / sd); });
    let d0; let s0; do { d0 = R.int(2, 20) / 2; s0 = R.int(6, 24) / 2; } while (Math.abs(F(d0, s0) - target) < target * 0.35);
    const [names, av] = R.pick([[['Warteliste', 'Training A', 'Training B'], 'Symptomverbesserung'], [['Placebo', 'Med. 1', 'Med. 2'], 'Symptomverbesserung'], [['Lesen', 'Bilder', 'Geschichte'], 'Gedächtnisleistung']]);
    const draw = (box) => {
      const d = get(box, 'd'); const sd = get(box, 's'); outs(box); const y = (v) => 270 - ((v - 5) / 90) * 255; let h = '';
      z.forEach((r, i) => { const x = 100 + i * 160; const m = 50 + (i - 1) * d; r.forEach((e, j) => { h += `<circle cx="${x - 38 + (j / (n - 1)) * 76}" cy="${y(m + e * sd)}" r="4" fill="#621C37" fill-opacity=".55"/>`; }); h += `<line x1="${x - 48}" x2="${x + 48}" y1="${y(m)}" y2="${y(m)}" stroke="#EE0071" stroke-width="3"/><text class="tick" x="${x}" y="294" text-anchor="middle">${names[i]}</text>`; });
      box.querySelector('svg').innerHTML = h; box.querySelector('[data-v]').textContent = `Varianz zwischen: ${(n * d * d).toFixed(2)} · Varianz innerhalb: ${(sd * sd).toFixed(2)}`;
    };
    return {
      prompt: `<p>Drei Gruppen (je n = ${n}) werden hinsichtlich ihrer ${av} verglichen.</p><p><strong>Stellen Sie die Gruppen so ein, dass der F-Wert etwa ${target} beträgt</strong> (± 15 %), und bestätigen Sie.</p>`,
      html: `<svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Messwerte in drei Gruppen"></svg><p data-v></p><div class="nv-controls">${slide('d', 'Abstand der Mittelwerte', 0, 12, 0.5, d0)}${slide('s', 'Streuung innerhalb', 3, 12, 0.5, s0)}</div>`,
      init(box) { onSlide(box, draw); },
      read: (box) => F(get(box, 'd'), get(box, 's')),
      check: (f) => ({ ok: Math.abs(f - target) <= target * 0.15, msg: `Ihr F-Wert ist noch zu ${f > target ? 'groß' : 'klein'}. F = Varianz zwischen / Varianz innerhalb.` }),
      show(box) { let b = [1e9]; for (let d = 0.5; d <= 12; d += 0.5) for (let q = 3; q <= 12; q += 0.5) { const e = Math.abs(F(d, q) - target); if (e < b[0]) b = [e, d, q]; } set(box, 'd', b[1]); set(box, 's', b[2]); draw(box); },
      solutionHtml: `<p>F = Varianz zwischen / Varianz innerhalb. F steigt, wenn die Mittelwerte weiter auseinander liegen oder die Werte innerhalb der Gruppen weniger streuen.</p>`,
    };
  },

  /* ---------------- QM II: Regressionsgerade anpassen ---------------- */
  regline(R) {
    const [xl, yl] = R.pick([['Therapiesitzungen', 'Symptomverbesserung'], ['Lernzeit', 'Klausurpunkte'], ['Stress', 'Schlafqualität'], ['Sport', 'Wohlbefinden']]);
    const b0 = R.pick([-1.6, -1.2, -0.8, 0.8, 1.2, 1.6]); const a0 = b0 > 0 ? R.int(5, 10) : R.int(19, 25);
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9]; const y = x.map((v) => Math.min(31, Math.max(1, a0 + b0 * v + R.normal(0, 2.2))));
    const b = S.cov(x, y) / S.variance(x); const a = S.mean(y) - b * S.mean(x); const sse = (p, q) => S.sum(x.map((v, i) => (y[i] - p - q * v) ** 2)); const min = sse(a, b);
    const draw = (box) => {
      const p = get(box, 'a'); const q = get(box, 'b'); outs(box); const X = (v) => 40 + v * 46; const Y = (v) => 265 - v * 7.8;
      let h = `<line class="axis" x1="40" x2="510" y1="265" y2="265"/><line class="axis" x1="40" x2="40" y1="10" y2="265"/><text class="tick" x="510" y="284" text-anchor="end">${xl}</text><text class="tick" x="46" y="18">${yl}</text>`;
      x.forEach((v, i) => { h += `<line x1="${X(v)}" x2="${X(v)}" y1="${Y(y[i])}" y2="${Y(p + q * v)}" stroke="#EE0071" stroke-width="2"/><circle cx="${X(v)}" cy="${Y(y[i])}" r="5" fill="#621C37"/>`; });
      box.querySelector('svg').innerHTML = `${h}<line x1="${X(0)}" x2="${X(10)}" y1="${Y(p)}" y2="${Y(p + q * 10)}" stroke="#621C37" stroke-width="2.5"/>`;
      box.querySelector('[data-v]').textContent = `Summe der quadrierten Residuen: ${sse(p, q).toFixed(1)}`;
    };
    return {
      prompt: `<p>Aus „${xl}“ soll „${yl}“ vorhergesagt werden.</p><p><strong>Stellen Sie die Gerade so ein, dass die Summe der quadrierten Residuen (rosa Abstände) möglichst klein ist</strong>, und bestätigen Sie.</p>`,
      html: `<svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Streudiagramm mit Gerade"></svg><p data-v></p><div class="nv-controls">${slide('a', 'Y-Achsenabschnitt a', 0, 30, 0.5, 15)}${slide('b', 'Steigung b', -3, 3, 0.1, 0)}</div>`,
      init(box) { onSlide(box, draw); },
      read: (box) => [get(box, 'a'), get(box, 'b')],
      check: ([p, q]) => ({ ok: sse(p, q) <= min * 1.15, msg: Math.sign(q) !== Math.sign(b) ? 'Die Steigung hat noch das falsche Vorzeichen.' : 'Es geht noch besser. Passen Sie zuerst die Steigung an, dann den Achsenabschnitt.' }),
      show(box) { set(box, 'a', Math.round(a * 2) / 2); set(box, 'b', b.toFixed(1)); draw(box); },
      solutionHtml: `<p>Die Methode der kleinsten Quadrate ergibt ŷ = ${a.toFixed(2)} ${b < 0 ? '−' : '+'} ${Math.abs(b).toFixed(2)} · x.</p>`,
    };
  },

  /* ---------------- QM II: Interaktionsdiagramm bauen ---------------- */
  interaction(R) {
    const t = R.pick([[['Medikament', 'Placebo', 'Verum'], ['Dosis', 'niedrig', 'hoch'], 'Verbesserung'], [['Strategie', 'A', 'B'], ['Motivation', 'niedrig', 'hoch'], 'Testergebnis'], [['Setting', 'ambulant', 'stationär'], ['Erfahrung', 'niedrig', 'hoch'], 'Therapieerfolg']]);
    const [A, B, av] = t; const keys = [['k0', 0, 0], ['k1', 0, 1], ['k2', 1, 0], ['k3', 1, 1]];
    const want = R.pick([[1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]).map(Boolean);
    const sol = { '1,0,0': [3, 3, 7, 7], '0,1,0': [3, 7, 3, 7], '1,1,0': [2, 5, 5, 8], '0,0,1': [3, 7, 7, 3], '1,0,1': [5, 3, 5, 7], '0,1,1': [5, 5, 3, 7], '1,1,1': [3, 3, 3, 7] }[want.map(Number).join()];
    const eff = ([a, b, c, d]) => [c + d !== a + b, b + d !== a + c, d - c !== b - a]; const names = [`Haupteffekt ${A[0]}`, `Haupteffekt ${B[0]}`, `Interaktion ${A[0]} x ${B[0]}`];
    const vals = (box) => keys.map(([k]) => get(box, k));
    const draw = (box) => {
      const [a, b, c, d] = vals(box); outs(box); const Y = (n) => 255 - n * 23; const ln = (p, q, col, l) => `<line x1="140" x2="360" y1="${Y(p)}" y2="${Y(q)}" stroke="${col}" stroke-width="3"/><circle cx="140" cy="${Y(p)}" r="6" fill="${col}"/><circle cx="360" cy="${Y(q)}" r="6" fill="${col}"/><text class="tick" x="372" y="${Y(q) + (l === B[2] ? -4 : 12)}">${B[0]} ${l}</text>`;
      box.querySelector('svg').innerHTML = `<line class="axis" x1="80" x2="480" y1="255" y2="255"/><line class="axis" x1="80" x2="80" y1="10" y2="255"/><text class="tick" x="140" y="276" text-anchor="middle">${A[1]}</text><text class="tick" x="360" y="276" text-anchor="middle">${A[2]}</text><text class="tick" x="86" y="18">${av}</text>${ln(a, c, '#1f6f8b', B[1])}${ln(b, d, '#EE0071', B[2])}`;
    };
    return {
      prompt: `<p><strong>Stellen Sie die vier Zellmittelwerte so ein, dass dieses Muster entsteht</strong>, und bestätigen Sie:</p><ul>${names.map((x, i) => `<li>${x}: <strong>${want[i] ? 'vorhanden' : 'nicht vorhanden'}</strong></li>`).join('')}</ul>`,
      html: `<svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Interaktionsdiagramm"></svg><div class="nv-controls">${keys.map(([k, i, j]) => slide(k, `${A[i + 1]}, ${B[0]} ${B[j + 1]}`, 0, 10, 1, 5)).join('')}</div>`,
      init(box) { onSlide(box, draw); },
      read: vals,
      check: (v) => { const w = names.filter((_, i) => eff(v)[i] !== want[i]); return { ok: !w.length, msg: `Prüfen Sie: ${w.join(', ')}.` }; },
      show(box) { keys.forEach(([k], i) => set(box, k, sol[i])); draw(box); },
      solutionHtml: '<p>Haupteffekt: Die über den anderen Faktor gemittelten Werte unterscheiden sich. Interaktion: Die Linien verlaufen nicht parallel.</p>',
    };
  },
};

export const MODULE_IDS = Object.keys(MODULES);

/**
 * Rendert ein interaktives Modul im QM-Training.
 * rng: Aufgaben-Zufallsgenerator (rng.js); ctx/helpers wie bei renderNvModule.
 */
export function renderInteractive(wrap, spec, rng, ctx, { el, revealControls }) {
  const R = S.makeRandom(rng.next);
  const m = MODULES[spec.module](R, spec.poolCtx);
  wrap.querySelector('.prompt').insertAdjacentHTML('beforeend', m.prompt);
  const box = el('div', { class: 'nv-module' }, m.html);
  wrap.appendChild(box);
  m.init(box);
  const actions = el('div', { class: 'actions' });
  const confirm = el('button', { type: 'button' }, 'Bestätigen');
  actions.append(confirm);
  wrap.appendChild(actions);
  const fb = el('div', { 'aria-live': 'polite' });
  wrap.appendChild(fb);
  const lock = () => { box.querySelectorAll('input, button, select').forEach((i) => { i.disabled = true; }); confirm.hidden = true; };
  const finish = (title) => {
    lock();
    fb.className = 'feedback ok';
    fb.innerHTML = `<p><strong>${title}</strong></p>${m.solutionHtml}`;
    wrap.appendChild(el('div', { class: 'actions' })).appendChild(el('button', { type: 'button', onclick: () => ctx.onNext() }, 'Weiter →'));
  };
  if (ctx.state.solved) { m.show(box); finish('Bereits richtig gelöst.'); return; }
  const updateReveal = revealControls(wrap, actions, ctx, () => {
    m.show(box); lock();
    fb.className = 'feedback bad';
    fb.innerHTML = `<p><strong>Lösung:</strong></p>${m.solutionHtml}`;
  });
  let tries = ctx.state.tries;
  confirm.addEventListener('click', async () => {
    const res = m.check(m.read(box));
    if (res.empty) { fb.className = 'feedback bad'; fb.innerHTML = '<p>Bitte wählen Sie zuerst etwas aus.</p>'; return; }
    confirm.disabled = true;
    try { await ctx.submit(res.ok); } finally { confirm.disabled = false; }
    tries += 1;
    if (res.ok) { finish(tries === 1 ? 'Richtig – auf Anhieb!' : 'Richtig!'); return; }
    fb.className = 'feedback bad';
    fb.innerHTML = `<p><strong>Noch nicht richtig.</strong> ${res.msg}</p>`;
    updateReveal(tries);
  });
}
