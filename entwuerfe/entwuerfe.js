// Entwürfe interaktiver Aufgaben für QM II (nicht freigegeben, wird nicht veröffentlicht).
import * as S from '../assets/js/trainer/stats.js';
import { pText } from '../assets/js/qm2-outputs.js';

const R = S.makeRandom();
const load = async (n) => (await (await fetch(`../data/qm2/pools/${n}.json`, { cache: 'no-cache' })).json()).variants;
const [REG, AOV] = await Promise.all([load('regression'), load('anova')]);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const W = 560; const H = 300;

function card(title, unit, goal) {
  const el = document.createElement('section'); el.className = 'card';
  el.innerHTML = `<h2>${title}</h2><p class="small muted">${unit}. ${goal}</p><div class="b"></div>
    <div class="actions"><button type="button" class="ok">Bestätigen</button><button type="button" class="secondary new">Neue Aufgabe</button></div><div class="f" aria-live="polite"></div>`;
  document.getElementById('lab').append(el);
  const q = (s) => el.querySelector(s);
  return { el, q, say: (ok, t) => { q('.f').className = `f feedback ${ok ? 'ok' : 'bad'}`; q('.f').innerHTML = `<p>${t}</p>`; }, clear: () => { q('.f').className = 'f'; q('.f').innerHTML = ''; } };
}
const slider = (id, label, min, max, step, v) => `<div><label>${label} <output data-o="${id}"></output></label><input type="range" data-s="${id}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const val = (c, id) => Number(c.q(`[data-s="${id}"]`).value);

/* A · Wert im Output finden */
{
  const c = card('A · Wert im Output finden', 'Alle Output-Einheiten', 'Den gesuchten Kennwert im R-Output anklicken.');
  c.q('.ok').remove();
  const NUM = /(?:< ?)?(?<![\w.])-?\d+(?:\.\d+)?(?:e-\d+)?(?![\w.])/g;
  const draw = () => {
    c.clear(); const reg = R.next() < 0.5; const v = R.pick(reg ? REG : AOV);
    const lines = v.output.split('\n'); const at = (start) => lines.findIndex((l) => l.startsWith(start));
    const Q = reg ? [
      ['die Steigung b', [[at(`${v.x} `), 0]]], ['den Y-Achsenabschnitt a', [[at('(Intercept)'), 0]]],
      ['den Standardfehler der Steigung', [[at(`${v.x} `), 1]]], ['den t-Wert der Steigung', [[at(`${v.x} `), 2]]],
      ['den p-Wert der Steigung', [[at(`${v.x} `), 3], [at('F-statistic'), 3]]],
      ['den Anteil der aufgeklärten Varianz (R²)', [[at('Multiple R-squared'), 0]]],
    ] : [
      ['den F-Wert', [[at(`${v.uv} `), 3]]], ['die Varianz innerhalb (Residualvarianz)', [[at('Residuals'), 2]]],
      ['die Quadratsumme zwischen', [[at(`${v.uv} `), 1]]], ['die Freiheitsgrade innerhalb', [[at('Residuals'), 0]]], ['den p-Wert', [[at(`${v.uv} `), 4]]],
    ];
    const [label, hits] = R.pick(Q);
    const html = lines.map((l, i) => {
      let n = -1; let last = 0; let out = '';
      for (const m of l.matchAll(NUM)) { n += 1; out += `${esc(l.slice(last, m.index))}<button type="button" class="num" data-p="${i}-${n}">${esc(m[0])}</button>`; last = m.index + m[0].length; }
      return out + esc(l.slice(last));
    }).join('\n');
    c.q('.b').innerHTML = `<p>${v.text}</p><p><strong>Klicken Sie auf ${label}.</strong></p><pre class="r-output">${html}</pre>`;
    c.el.querySelectorAll('.num').forEach((b) => b.addEventListener('click', () => {
      const ok = hits.some(([i, n]) => b.dataset.p === `${i}-${n}`); b.classList.add(ok ? 'good' : 'bad');
      c.say(ok, ok ? 'Richtig.' : 'Das ist ein anderer Wert. Achten Sie auf Zeile und Spaltenüberschrift.');
    }));
  };
  c.q('.new').addEventListener('click', draw); draw();
}

/* B · APA-Bericht zusammensetzen */
{
  const c = card('B · APA-Bericht zusammensetzen', 'Einheit 2, 4, 5, 8, 9', 'Aus dem Output einen korrekten Ergebnissatz bauen, wie er in der Klausur verlangt wird.');
  let sol;
  const draw = () => {
    c.clear(); const v = R.pick(AOV); const s = v.p < 0.05;
    const nums = [...new Set([v.df1, v.df2, v.N, v.k, v.F.toFixed(2), v.ms1.toFixed(2), v.ms2.toFixed(2)].map(String))];
    sol = [s ? 'einen' : 'keinen', String(v.df1), String(v.df2), v.F.toFixed(2), pText(v.p)];
    const ps = [...new Set([pText(v.p), 'p < .001', 'p = .05', `p = ${v.F.toFixed(2)}`])];
    const sel = (opts, l) => `<select aria-label="${l}"><option value="">…</option>${R.sample(opts, opts.length).map((x) => `<option>${esc(x)}</option>`).join('')}</select>`;
    c.q('.b').innerHTML = `<p>${v.text}</p><pre class="r-output">${esc(v.output)}</pre><p class="apa">Die ANOVA zeigte ${sel(['einen', 'keinen'], 'einen oder keinen')} signifikanten Unterschied zwischen den Gruppen, <em>F</em>(${sel(nums, 'df Zähler')}, ${sel(nums, 'df Nenner')}) = ${sel(nums, 'F-Wert')}, ${sel(ps, 'p-Wert')}.</p>`;
  };
  c.q('.ok').addEventListener('click', () => {
    const s = [...c.el.querySelectorAll('select')]; const wrong = s.filter((x, i) => x.value !== sol[i]);
    s.forEach((x, i) => { x.style.borderColor = x.value === sol[i] ? 'var(--ok)' : 'var(--bad)'; });
    c.say(!wrong.length, wrong.length ? `${wrong.length} Lücke(n) stimmen noch nicht: ${wrong.map((x) => x.getAttribute('aria-label')).join(', ')}.` : 'Richtig. So könnte der Satz in der Klausur stehen.');
  });
  c.q('.new').addEventListener('click', draw); draw();
}

/* C · F-Wert einstellen */
{
  const c = card('C · F-Wert einstellen', 'Einheit 1', 'Erleben, wie Varianz zwischen und Varianz innerhalb den F-Wert bestimmen.');
  const n = 12; let z; let target;
  const stats = () => {
    const d = val(c, 'd'); const sd = val(c, 's'); const g = z.map((r, i) => r.map((e) => 50 + (i - 1) * d + e * sd));
    return { g, msb: n * d * d, msw: sd * sd };   // Mittelwerte 50 − d, 50, 50 + d; Streuung exakt sd
  };
  const upd = () => {
    const { g, msb, msw } = stats(); c.q('[data-o="d"]').textContent = val(c, 'd'); c.q('[data-o="s"]').textContent = val(c, 's');
    const y = (v) => 280 - ((v - 5) / 90) * 265; let h = '';
    g.forEach((r, i) => { const x = 110 + i * 170; r.forEach((v, j) => { h += `<circle cx="${x - 40 + (j / (n - 1)) * 80}" cy="${y(v)}" r="4" fill="#621C37" fill-opacity=".55"/>`; }); const m = S.mean(r); h += `<line x1="${x - 50}" x2="${x + 50}" y1="${y(m)}" y2="${y(m)}" stroke="#EE0071" stroke-width="3"/><text x="${x}" y="298" text-anchor="middle">${['Warteliste', 'Training A', 'Training B'][i]}</text>`; });
    c.q('svg').innerHTML = h; c.q('.v').textContent = `Varianz zwischen: ${msb.toFixed(2)} · Varianz innerhalb: ${msw.toFixed(2)}`;
  };
  const draw = () => {
    c.clear(); target = R.pick([1, 2, 4, 5, 8, 10]);
    z = [0, 1, 2].map(() => { const r = Array.from({ length: n }, () => R.normal()); const m = S.mean(r); const s = S.sd(r); return r.map((v) => (v - m) / s); });
    c.q('.b').innerHTML = `<p><strong>Stellen Sie die Gruppen so ein, dass der F-Wert etwa ${target} beträgt.</strong></p><svg class="p" viewBox="0 0 ${W} ${H}" role="img" aria-label="Messwerte in drei Gruppen"></svg><p class="v"></p><div class="nv-controls">${slider('d', 'Abstand der Mittelwerte', 0, 12, 0.5, R.pick([2, 6, 9]))}${slider('s', 'Streuung innerhalb', 3, 12, 0.5, R.pick([4, 7, 11]))}</div>`;
    c.el.querySelectorAll('input').forEach((i) => i.addEventListener('input', upd)); upd();
  };
  c.q('.ok').addEventListener('click', () => { const { msb, msw } = stats(); const F = msb / msw; const ok = Math.abs(F - target) <= target * 0.15; c.say(ok, `${ok ? 'Richtig.' : 'Noch nicht.'} F = ${msb.toFixed(2)} / ${msw.toFixed(2)} = ${F.toFixed(2)}.`); });
  c.q('.new').addEventListener('click', draw); draw();
}

/* D · Regressionsgerade anpassen */
{
  const c = card('D · Regressionsgerade anpassen', 'Einheit 3', 'Die Methode der kleinsten Quadrate nachvollziehen.');
  let x; let y; let best;
  const sse = (a, b) => S.sum(x.map((v, i) => (y[i] - a - b * v) ** 2));
  const upd = () => {
    const a = val(c, 'a'); const b = val(c, 'b'); c.q('[data-o="a"]').textContent = a; c.q('[data-o="b"]').textContent = b;
    const X = (v) => 40 + v * 50; const Y = (v) => 270 - v * 8; let h = `<line x1="40" x2="540" y1="270" y2="270" stroke="#333"/><line x1="40" x2="40" y1="10" y2="270" stroke="#333"/><text x="540" y="290" text-anchor="end">Therapiesitzungen</text><text x="46" y="18">Verbesserung</text>`;
    x.forEach((v, i) => { h += `<line x1="${X(v)}" x2="${X(v)}" y1="${Y(y[i])}" y2="${Y(a + b * v)}" stroke="#EE0071" stroke-width="2"/><circle cx="${X(v)}" cy="${Y(y[i])}" r="5" fill="#621C37"/>`; });
    c.q('svg').innerHTML = `${h}<line x1="${X(0)}" x2="${X(10)}" y1="${Y(a)}" y2="${Y(a + b * 10)}" stroke="#621C37" stroke-width="2.5"/>`;
    c.q('.v').textContent = `Summe der quadrierten Residuen: ${sse(a, b).toFixed(1)}`;
  };
  const draw = () => {
    c.clear(); const b0 = R.pick([-1.4, -0.8, 0.8, 1.4]); const a0 = b0 > 0 ? 8 : 22;
    x = [1, 2, 3, 4, 5, 6, 7, 8, 9]; y = x.map((v) => Math.min(31, Math.max(1, a0 + b0 * v + R.normal(0, 2.2))));
    const b = S.cov(x, y) / S.variance(x); best = { b, a: S.mean(y) - b * S.mean(x) };
    c.q('.b').innerHTML = `<p><strong>Finden Sie die Gerade, bei der die Summe der quadrierten Residuen (rosa Abstände) möglichst klein ist.</strong></p><svg class="p" viewBox="0 0 ${W} ${H}" role="img" aria-label="Streudiagramm mit Gerade"></svg><p class="v"></p><div class="nv-controls">${slider('a', 'Y-Achsenabschnitt a', 0, 30, 0.5, 15)}${slider('b', 'Steigung b', -3, 3, 0.1, 0)}</div>`;
    c.el.querySelectorAll('input').forEach((i) => i.addEventListener('input', upd)); upd();
  };
  c.q('.ok').addEventListener('click', () => { const ok = sse(val(c, 'a'), val(c, 'b')) <= sse(best.a, best.b) * 1.1; c.say(ok, `${ok ? 'Richtig.' : 'Es geht noch besser.'} ${ok ? `Die exakte Lösung ist ŷ = ${best.a.toFixed(2)} ${best.b < 0 ? '−' : '+'} ${Math.abs(best.b).toFixed(2)} · x.` : 'Passen Sie zuerst die Steigung an, dann den Achsenabschnitt.'}`); });
  c.q('.new').addEventListener('click', draw); draw();
}

/* E · Interaktionsdiagramm bauen */
{
  const c = card('E · Interaktionsdiagramm bauen', 'Einheit 5, 7, 9', 'Haupteffekte und Interaktion im Liniendiagramm unterscheiden.');
  const keys = [['pn', 'Placebo, niedrig'], ['ph', 'Placebo, hoch'], ['vn', 'Verum, niedrig'], ['vh', 'Verum, hoch']]; let t;
  const eff = () => { const [pn, ph, vn, vh] = keys.map(([k]) => val(c, k)); return [vn + vh !== pn + ph, ph + vh !== pn + vn, vh - vn !== ph - pn]; };
  const names = ['Haupteffekt Medikament', 'Haupteffekt Dosis', 'Interaktion Medikament × Dosis'];
  const upd = () => {
    const v = Object.fromEntries(keys.map(([k]) => [k, val(c, k)])); keys.forEach(([k]) => { c.q(`[data-o="${k}"]`).textContent = v[k]; });
    const Y = (n) => 260 - n * 24; const line = (a, b, col, l) => `<line x1="150" x2="390" y1="${Y(a)}" y2="${Y(b)}" stroke="${col}" stroke-width="3"/><circle cx="150" cy="${Y(a)}" r="6" fill="${col}"/><circle cx="390" cy="${Y(b)}" r="6" fill="${col}"/><text x="402" y="${Y(b) + 4}">${l}</text>`;
    c.q('svg').innerHTML = `<line x1="90" x2="500" y1="260" y2="260" stroke="#333"/><line x1="90" x2="90" y1="10" y2="260" stroke="#333"/><text x="150" y="282" text-anchor="middle">Placebo</text><text x="390" y="282" text-anchor="middle">Verum</text><text x="96" y="18">Verbesserung</text>${line(v.pn, v.vn, '#1f6f8b', 'Dosis niedrig')}${line(v.ph, v.vh, '#EE0071', 'Dosis hoch')}`;
  };
  const draw = () => {
    c.clear(); t = R.pick([[1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]].map((a) => a.map(Boolean)));
    c.q('.b').innerHTML = `<p><strong>Stellen Sie die vier Zellmittelwerte so ein, dass dieses Muster entsteht:</strong></p><ul>${names.map((x, i) => `<li>${x}: ${t[i] ? 'vorhanden' : 'nicht vorhanden'}</li>`).join('')}</ul><svg class="p" viewBox="0 0 ${W} ${H}" role="img" aria-label="Interaktionsdiagramm"></svg><div class="nv-controls">${keys.map(([k, l]) => slider(k, l, 0, 10, 1, 5)).join('')}</div>`;
    c.el.querySelectorAll('input').forEach((i) => i.addEventListener('input', upd)); upd();
  };
  c.q('.ok').addEventListener('click', () => { const e = eff(); const w = names.filter((_, i) => e[i] !== t[i]); c.say(!w.length, w.length ? `Noch nicht. Prüfen Sie: ${w.join(', ')}.` : 'Richtig. Parallele Linien bedeuten: keine Interaktion.'); });
  c.q('.new').addEventListener('click', draw); draw();
}
