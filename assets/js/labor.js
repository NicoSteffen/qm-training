// Entwürfe interaktiver Module (nicht freigegeben). Jedes Modul: Aufgabe, Interaktion, Bestätigen, Feedback.
import * as S from './trainer/stats.js';
import { num } from './trainer/math.js';

const lab = document.getElementById('lab');
const R = S.makeRandom();
const W = 520; const H = 300; const P = { l: 44, r: 14, t: 16, b: 36 };
const frame = (x0, x1, y0, y1) => ({
  sx: (x) => P.l + ((x - x0) / (x1 - x0)) * (W - P.l - P.r),
  sy: (y) => H - P.b - ((y - y0) / (y1 - y0)) * (H - P.t - P.b),
});

function card(id, title, unit, goal, body) {
  const sec = document.createElement('section');
  sec.className = 'lab-card'; sec.id = id;
  sec.innerHTML = `<div class="lab-head"><h2>${title}</h2><span class="tag type">${unit}</span></div>
    <p class="small muted">Lernziel: ${goal}</p>${body}
    <div class="lab-vote small"><strong>Ihre Entscheidung:</strong>
      <label><input type="radio" name="v-${id}"> behalten</label>
      <label><input type="radio" name="v-${id}"> ändern</label>
      <label><input type="radio" name="v-${id}"> verwerfen</label>
      <span class="muted">(nur lokal, Rückmeldung bitte an Nico)</span></div>`;
  lab.appendChild(sec);
  return sec;
}
const fb = (el, ok, html) => { el.className = `feedback ${ok ? 'ok' : 'bad'}`; el.innerHTML = html; };

/* ------------------------------------------------------------------ */
/* A · Korrelation schätzen                                            */
/* ------------------------------------------------------------------ */
function modCorrelation() {
  const sec = card('m1', 'A · Korrelation schätzen', 'Einheit 9 · Korrelation',
    'Stärke und Richtung eines Zusammenhangs im Streudiagramm einschätzen (Cohen-Grenzen .10/.30/.50).',
    `<p><strong>Aufgabe:</strong> Schätzen Sie die Pearson-Korrelation r des Streudiagramms mit dem Regler. Treffer: Abweichung ≤ 0,15.</p>
     <svg class="lab-svg" viewBox="0 0 ${W} ${H}"></svg>
     <div class="nv-controls"><div><label for="m1r">Ihre Schätzung r <output id="m1o">0</output></label>
       <input type="range" id="m1r" min="-100" max="100" step="1" value="0"></div></div>
     <div class="actions"><button type="button" id="m1ok">Bestätigen</button><button type="button" class="secondary" id="m1new">Neues Diagramm</button></div>
     <div id="m1fb" aria-live="polite"></div>`);
  let x; let y; let r;
  const svg = sec.querySelector('svg');
  const draw = () => {
    const rho = (R.int(-95, 95)) / 100; const n = 40;
    const z = Array.from({ length: n }, () => [R.normal(), R.normal()]);
    x = z.map(([a]) => 50 + 10 * a); y = z.map(([a, b]) => 50 + 10 * (rho * a + Math.sqrt(1 - rho * rho) * b));
    r = S.cor(x, y);
    const f = frame(15, 85, 15, 85);
    svg.innerHTML = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${H - P.b}" y2="${H - P.b}"/><line class="axis" x1="${P.l}" x2="${P.l}" y1="${P.t}" y2="${H - P.b}"/>
      <text class="tick" x="${W / 2}" y="${H - 6}" text-anchor="middle">Schlafdauer (X)</text><text class="tick" transform="translate(14 ${H / 2}) rotate(-90)" text-anchor="middle">Konzentration (Y)</text>`
      + x.map((v, i) => `<circle cx="${f.sx(v)}" cy="${f.sy(y[i])}" r="4" fill="#621C37" fill-opacity=".7"/>`).join('');
    sec.querySelector('#m1fb').className = ''; sec.querySelector('#m1fb').innerHTML = '';
  };
  const inp = sec.querySelector('#m1r');
  inp.addEventListener('input', () => { sec.querySelector('#m1o').textContent = num(inp.value / 100); });
  sec.querySelector('#m1new').addEventListener('click', draw);
  sec.querySelector('#m1ok').addEventListener('click', () => {
    const g = inp.value / 100; const ok = Math.abs(g - r) <= 0.15;
    const lab_ = (v) => (Math.abs(v) < 0.1 ? 'kein' : Math.abs(v) < 0.3 ? 'kleiner' : Math.abs(v) < 0.5 ? 'mittlerer' : 'großer');
    fb(sec.querySelector('#m1fb'), ok, `<p><strong>${ok ? 'Gut geschätzt!' : 'Noch daneben.'}</strong> Tatsächlich: r = ${num(r)} (${lab_(r)} ${r < 0 ? 'negativer' : 'positiver'} Zusammenhang nach Cohen); Ihre Schätzung: ${num(g)}.</p>`);
  });
  draw();
}

/* ------------------------------------------------------------------ */
/* B · Histogramm bauen                                                */
/* ------------------------------------------------------------------ */
function modHistogram() {
  const sec = card('m2', 'B · Histogramm bauen', 'Einheit 2 · Darstellung einer Variable',
    'Aus einer Urliste die Häufigkeitstabelle bilden und als Histogramm darstellen.',
    `<p><strong>Aufgabe:</strong> N = 15 Studierende gaben ihren Alkoholkonsum (Gläser/Woche) an. Stellen Sie mit den Plus/Minus-Knöpfen das Histogramm der absoluten Häufigkeiten ein.</p>
     <p class="lab-urliste" id="m2u"></p>
     <svg class="lab-svg" viewBox="0 0 ${W} ${H}"></svg>
     <div class="lab-bars" id="m2c"></div>
     <div class="actions"><button type="button" id="m2ok">Bestätigen</button><button type="button" class="secondary" id="m2new">Neue Urliste</button></div>
     <div id="m2fb" aria-live="polite"></div>`);
  const K = 6; let data; let counts; let target;
  const svg = sec.querySelector('svg');
  const render = () => {
    const ymax = Math.max(8, ...counts, ...target) + 1; const f = frame(-0.5, K - 0.5, 0, ymax); const bw = (W - P.l - P.r) / K;
    let g = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(0)}" y2="${f.sy(0)}"/><line class="axis" x1="${P.l}" x2="${P.l}" y1="${P.t}" y2="${f.sy(0)}"/>`;
    for (let y = 0; y <= ymax; y += 2) g += `<text class="tick" x="${P.l - 6}" y="${f.sy(y) + 4}" text-anchor="end">${y}</text>`;
    counts.forEach((c, i) => {
      g += `<rect x="${f.sx(i) - bw / 2 + 2}" width="${bw - 4}" y="${f.sy(c)}" height="${f.sy(0) - f.sy(c)}" fill="#621C37" fill-opacity=".8"/>`;
      g += `<text class="tick" x="${f.sx(i)}" y="${H - P.b + 16}" text-anchor="middle">${i}</text>`;
    });
    g += `<text class="tick" x="${W / 2}" y="${H - 4}" text-anchor="middle">Gläser pro Woche</text><text class="tick" transform="translate(12 ${H / 2}) rotate(-90)" text-anchor="middle">absolute Häufigkeit f</text>`;
    svg.innerHTML = g;
    sec.querySelector('#m2c').innerHTML = counts.map((c, i) => `<div><span>${i}</span><button type="button" class="secondary" data-i="${i}" data-d="-1" aria-label="Säule ${i} verringern">−</button><output>${c}</output><button type="button" class="secondary" data-i="${i}" data-d="1" aria-label="Säule ${i} erhöhen">+</button></div>`).join('');
    sec.querySelectorAll('#m2c button').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.i); counts[i] = Math.max(0, Math.min(15, counts[i] + Number(b.dataset.d))); render();
    }));
  };
  const reset = () => {
    data = Array.from({ length: 15 }, () => Math.min(K - 1, Math.max(0, Math.round(R.normal(2.5, 1.3)))));
    target = Array.from({ length: K }, (_, i) => data.filter((v) => v === i).length);
    counts = Array(K).fill(0);
    sec.querySelector('#m2u').innerHTML = `<strong>Urliste:</strong> ${data.join('; ')}`;
    sec.querySelector('#m2fb').className = ''; sec.querySelector('#m2fb').innerHTML = '';
    render();
  };
  sec.querySelector('#m2new').addEventListener('click', reset);
  sec.querySelector('#m2ok').addEventListener('click', () => {
    const wrong = target.map((t, i) => (t !== counts[i] ? i : null)).filter((v) => v !== null);
    fb(sec.querySelector('#m2fb'), !wrong.length, wrong.length
      ? `<p><strong>Noch nicht ganz.</strong> Prüfen Sie die Säulen für ${wrong.join(', ')} Gläser. Tipp: zuerst eine Strichliste/Häufigkeitstabelle anlegen.</p>`
      : '<p><strong>Richtig!</strong> Die Säulenhöhen entsprechen den absoluten Häufigkeiten; ihre Summe ist N = 15.</p>');
  });
  reset();
}

/* ------------------------------------------------------------------ */
/* C · Verwerfungsbereich einstellen                                   */
/* ------------------------------------------------------------------ */
function modRejection() {
  const sec = card('m3', 'C · Verwerfungsbereich einstellen', 'Einheit 7/8 · Hypothesentest',
    'Ein- vs. zweiseitige Tests, Lage des kritischen Werts und Entscheidung über die H₀.',
    `<p id="m3task"></p>
     <svg class="lab-svg" viewBox="0 0 ${W} ${H}"></svg>
     <div class="nv-controls">
       <div><label>Testrichtung</label>
         <div class="lab-seg"><label><input type="radio" name="m3s" value="two" checked> zweiseitig</label><label><input type="radio" name="m3s" value="right"> einseitig (rechts)</label></div></div>
       <div><label for="m3c">kritischer z-Wert <output id="m3o"></output></label><input type="range" id="m3c" min="50" max="300" step="1" value="100"></div>
     </div>
     <div class="lab-seg"><span>Entscheidung:</span><label><input type="radio" name="m3d" value="1"> H₀ verwerfen</label><label><input type="radio" name="m3d" value="0"> H₀ beibehalten</label></div>
     <div class="actions"><button type="button" id="m3ok">Bestätigen</button><button type="button" class="secondary" id="m3new">Neue Aufgabe</button></div>
     <div id="m3fb" aria-live="polite"></div>`);
  const svg = sec.querySelector('svg'); const c = sec.querySelector('#m3c');
  let task;
  const side = () => sec.querySelector('input[name="m3s"]:checked').value;
  const render = () => {
    const crit = c.value / 100; sec.querySelector('#m3o').textContent = num(crit);
    const f = frame(-4, 4, 0, 0.45); const xs = Array.from({ length: 161 }, (_, i) => -4 + i * 0.05);
    const d = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
    const area = (a, b) => { const p = xs.filter((x) => x >= a && x <= b); return p.length ? `<path d="M${f.sx(p[0])},${f.sy(0)} ${p.map((x) => `L${f.sx(x)},${f.sy(d(x))}`).join(' ')} L${f.sx(p[p.length - 1])},${f.sy(0)} Z" fill="#EE0071" fill-opacity=".3"/>` : ''; };
    let g = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(0)}" y2="${f.sy(0)}"/>`;
    for (let x = -4; x <= 4; x++) g += `<text class="tick" x="${f.sx(x)}" y="${H - P.b + 16}" text-anchor="middle">${x}</text>`;
    g += area(crit, 4); if (side() === 'two') g += area(-4, -crit);
    g += `<path d="${xs.map((x, i) => `${i ? 'L' : 'M'}${f.sx(x)},${f.sy(d(x))}`).join(' ')}" fill="none" stroke="#621C37" stroke-width="2.5"/>`;
    const pArea = side() === 'two' ? 2 * (1 - S.pnorm(crit)) : 1 - S.pnorm(crit);
    g += `<text class="tick" x="${P.l + 4}" y="${P.t + 4}" text-anchor="start">Fläche Verwerfungsbereich: ${num(pArea * 100, 1)} %</text>`;
    g += `<line x1="${f.sx(task.z)}" x2="${f.sx(task.z)}" y1="${f.sy(0)}" y2="${P.t + 20}" stroke="#111" stroke-width="2"/><text class="tick" x="${f.sx(task.z)}" y="${P.t + 16}" text-anchor="middle">z_emp = ${num(task.z)}</text>`;
    svg.innerHTML = g;
  };
  const newTask = () => {
    task = { two: R.next() < 0.5, z: Math.round((R.next() * 5 - 1.5) * 100) / 100 };
    sec.querySelector('#m3task').innerHTML = `<strong>Aufgabe:</strong> ${task.two ? 'Ungerichtete' : 'Gerichtete (H₁: μ > μ₀)'} Hypothese, α = .05, empirischer Wert z<sub>emp</sub> = ${num(task.z)}. Stellen Sie Testrichtung und kritischen Wert so ein, dass der rosa Verwerfungsbereich genau 5 % der Fläche umfasst, und entscheiden Sie über die H₀.`;
    c.value = 100; sec.querySelectorAll('input[name="m3d"]').forEach((i) => { i.checked = false; });
    sec.querySelector('#m3fb').className = ''; sec.querySelector('#m3fb').innerHTML = '';
    render();
  };
  c.addEventListener('input', render); sec.querySelectorAll('input[name="m3s"]').forEach((i) => i.addEventListener('change', render));
  sec.querySelector('#m3new').addEventListener('click', newTask);
  sec.querySelector('#m3ok').addEventListener('click', () => {
    const crit = c.value / 100; const want = task.two ? 1.96 : 1.65; const sideOk = (side() === 'two') === task.two;
    const critOk = Math.abs(crit - want) <= 0.02;
    const reject = task.two ? Math.abs(task.z) > want : task.z > want;
    const dec = sec.querySelector('input[name="m3d"]:checked'); const decOk = dec && (dec.value === '1') === reject;
    const ok = sideOk && critOk && decOk;
    const parts = [];
    if (!sideOk) parts.push(task.two ? 'Ungerichtete Hypothese → zweiseitig testen.' : 'Gerichtete Hypothese → einseitig testen.');
    if (!critOk) parts.push(`Kritischer Wert: ${task.two ? 'z(0,975) = 1,96 (je 2,5 % pro Seite)' : 'z(0,95) = 1,65 (5 % auf einer Seite)'}.`);
    if (!decOk) parts.push(`Da ${task.two ? `|z<sub>emp</sub>| = ${num(Math.abs(task.z))}` : `z<sub>emp</sub> = ${num(task.z)}`} ${reject ? '>' : '≤'} ${num(want)}, wird die H₀ ${reject ? 'verworfen' : 'beibehalten'}.`);
    fb(sec.querySelector('#m3fb'), ok, ok ? '<p><strong>Richtig!</strong> Testrichtung, kritischer Wert und Entscheidung stimmen.</p>' : `<p><strong>Noch nicht ganz.</strong> ${parts.join(' ')}</p>`);
  });
  newTask();
}

/* ------------------------------------------------------------------ */
/* D · Stichprobenmittelwerte simulieren                               */
/* ------------------------------------------------------------------ */
function modSampling() {
  const sec = card('m4', 'D · Stichprobenmittelwerte simulieren', 'Einheit 6 · Schätzen',
    'Stichprobenverteilung des Mittelwerts erleben: SE = σ/√n wird mit wachsendem n kleiner (Konsistenz).',
    `<p><strong>Aufgabe:</strong> IQ ist normalverteilt mit μ = 100 und σ = 15. Ziehen Sie viele Stichproben und finden Sie das <strong>kleinste n</strong>, bei dem der Standardfehler höchstens 3 beträgt.</p>
     <svg class="lab-svg" viewBox="0 0 ${W} ${H}"></svg>
     <div class="nv-controls"><div><label for="m4n">Stichprobengröße n <output id="m4o">5</output></label><input type="range" id="m4n" min="2" max="100" value="5"></div></div>
     <div class="actions"><button type="button" class="secondary" id="m4draw">500 Stichproben ziehen</button><button type="button" id="m4ok">n bestätigen</button></div>
     <p class="small" id="m4stat"></p>
     <div id="m4fb" aria-live="polite"></div>`);
  const svg = sec.querySelector('svg'); const n = sec.querySelector('#m4n');
  const draw = () => {
    const k = Number(n.value); const means = Array.from({ length: 500 }, () => S.mean(Array.from({ length: k }, () => R.normal(100, 15))));
    const bins = Array(31).fill(0); means.forEach((m) => { const b = Math.round((m - 70) / 2); if (b >= 0 && b <= 30) bins[b] += 1; });
    const ymax = Math.max(...bins, 10); const f = frame(69, 131, 0, ymax); const bw = (W - P.l - P.r) / 31;
    let g = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(0)}" y2="${f.sy(0)}"/>`;
    for (let x = 70; x <= 130; x += 10) g += `<text class="tick" x="${f.sx(x)}" y="${H - P.b + 16}" text-anchor="middle">${x}</text>`;
    bins.forEach((b, i) => { g += `<rect x="${f.sx(70 + i * 2) - bw / 2 + 1}" width="${bw - 2}" y="${f.sy(b)}" height="${f.sy(0) - f.sy(b)}" fill="#621C37" fill-opacity=".75"/>`; });
    g += `<text class="tick" x="${W / 2}" y="${H - 4}" text-anchor="middle">Stichprobenmittelwerte x̄ (500 Ziehungen)</text>`;
    svg.innerHTML = g;
    sec.querySelector('#m4stat').innerHTML = `Streuung der 500 Mittelwerte: ${num(S.sd(means))} · theoretischer Standardfehler σ/√n = ${num(15 / Math.sqrt(k))}`;
  };
  n.addEventListener('input', () => { sec.querySelector('#m4o').textContent = n.value; });
  n.addEventListener('change', draw);
  sec.querySelector('#m4draw').addEventListener('click', draw);
  sec.querySelector('#m4ok').addEventListener('click', () => {
    const k = Number(n.value); const ok = k === 25;
    fb(sec.querySelector('#m4fb'), ok, ok ? '<p><strong>Richtig!</strong> 15/√25 = 3. Für ein halb so großes SE braucht man das Vierfache an n.</p>'
      : `<p><strong>${15 / Math.sqrt(k) <= 3 ? 'SE ist zwar ≤ 3, aber n ist nicht das kleinste.' : 'Der Standardfehler ist noch größer als 3.'}</strong> SE = 15/√${k} = ${num(15 / Math.sqrt(k))}. Gesucht: σ/√n ≤ 3.</p>`);
  });
  draw();
}

/* ------------------------------------------------------------------ */
/* E · Boxplot zeichnen                                                */
/* ------------------------------------------------------------------ */
function modBoxplot() {
  const sec = card('m5', 'E · Boxplot zeichnen', 'Einheit 4 · Visualisierung',
    'Median, Quartile (Folienregel) und Whisker bestimmen und als Boxplot darstellen.',
    `<p><strong>Aufgabe:</strong> Tremor-Ratings von N = 12 Patient:innen. Stellen Sie den Boxplot mit den Reglern ein.</p>
     <p class="lab-urliste" id="m5u"></p>
     <svg class="lab-svg" viewBox="0 0 ${W} 170"></svg>
     <div class="nv-controls" id="m5c"></div>
     <div class="actions"><button type="button" id="m5ok">Bestätigen</button><button type="button" class="secondary" id="m5new">Neue Daten</button></div>
     <div id="m5fb" aria-live="polite"></div>`);
  const svg = sec.querySelector('svg'); const keys = [['wl', 'unterer Whisker'], ['q1', 'unteres Quartil'], ['md', 'Median'], ['q3', 'oberes Quartil'], ['wh', 'oberer Whisker']];
  let sol; let xs;
  const quart = (a, al) => { const nn = a.length * al; return Number.isInteger(nn) ? (a[nn - 1] + a[nn]) / 2 : a[Math.ceil(nn) - 1]; };
  const render = () => {
    const v = Object.fromEntries(keys.map(([k]) => [k, Number(sec.querySelector(`#m5-${k}`).value) / 2]));
    keys.forEach(([k]) => { sec.querySelector(`#m5o-${k}`).textContent = num(v[k], 1); });
    const sx = (x) => 30 + (x / 20) * (W - 60);
    let g = `<line class="axis" x1="30" x2="${W - 30}" y1="140" y2="140"/>`;
    for (let x = 0; x <= 20; x += 2) g += `<text class="tick" x="${sx(x)}" y="158" text-anchor="middle">${x}</text>`;
    xs.forEach((x) => { g += `<circle cx="${sx(x)}" cy="122" r="3" fill="#999"/>`; });
    g += `<line x1="${sx(v.wl)}" x2="${sx(v.q1)}" y1="70" y2="70" stroke="#621C37" stroke-width="2"/><line x1="${sx(v.q3)}" x2="${sx(v.wh)}" y1="70" y2="70" stroke="#621C37" stroke-width="2"/>`;
    g += `<line x1="${sx(v.wl)}" x2="${sx(v.wl)}" y1="55" y2="85" stroke="#621C37" stroke-width="2"/><line x1="${sx(v.wh)}" x2="${sx(v.wh)}" y1="55" y2="85" stroke="#621C37" stroke-width="2"/>`;
    g += `<rect x="${sx(Math.min(v.q1, v.q3))}" width="${Math.abs(sx(v.q3) - sx(v.q1))}" y="40" height="60" fill="#fff" stroke="#621C37" stroke-width="2"/>`;
    g += `<line x1="${sx(v.md)}" x2="${sx(v.md)}" y1="40" y2="100" stroke="#EE0071" stroke-width="3"/>`;
    svg.innerHTML = g;
  };
  const reset = () => {
    let raw; do { raw = Array.from({ length: 12 }, () => Math.max(0, Math.min(20, Math.round(R.normal(9, 3.5))))); } while (new Set(raw).size < 6);
    xs = [...raw].sort((a, b) => a - b);
    const md = S.median(xs); const q1 = quart(xs, 0.25); const q3 = quart(xs, 0.75); const iqr = q3 - q1;
    sol = { md, q1, q3, wl: Math.min(...xs.filter((x) => x >= q1 - 1.5 * iqr)), wh: Math.max(...xs.filter((x) => x <= q3 + 1.5 * iqr)) };
    sec.querySelector('#m5u').innerHTML = `<strong>Urliste:</strong> ${raw.join('; ')}`;
    sec.querySelector('#m5c').innerHTML = keys.map(([k, l], i) => `<div><label for="m5-${k}">${l} <output id="m5o-${k}"></output></label><input type="range" id="m5-${k}" min="0" max="40" value="${8 + i * 6}"></div>`).join('');
    sec.querySelectorAll('#m5c input').forEach((i) => i.addEventListener('input', render));
    sec.querySelector('#m5fb').className = ''; sec.querySelector('#m5fb').innerHTML = '';
    render();
  };
  sec.querySelector('#m5new').addEventListener('click', reset);
  sec.querySelector('#m5ok').addEventListener('click', () => {
    const wrong = keys.filter(([k]) => Math.abs(Number(sec.querySelector(`#m5-${k}`).value) / 2 - sol[k]) > 0.01).map(([, l]) => l);
    fb(sec.querySelector('#m5fb'), !wrong.length, wrong.length ? `<p><strong>Noch nicht ganz:</strong> ${wrong.join(', ')}. Tipp: Werte sortieren, n · α prüfen (Folienregel), Whisker nur bis zum letzten Wert innerhalb 1,5 · IQR.</p>`
      : `<p><strong>Richtig!</strong> Md = ${num(sol.md)}, x̃<sub>0,25</sub> = ${num(sol.q1)}, x̃<sub>0,75</sub> = ${num(sol.q3)}, Whisker ${num(sol.wl)} bis ${num(sol.wh)}.</p>`);
  });
  reset();
}

modCorrelation();
modHistogram();
modRejection();
modSampling();
modBoxplot();
