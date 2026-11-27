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
/* F · Fläche unter der Standardnormalverteilung                       */
/* ------------------------------------------------------------------ */
function modZArea() {
  const sec = card('m6', 'F · Fläche unter der Standardnormalverteilung', 'Einheit 5 · Normalverteilung',
    'z-Wert und Wahrscheinlichkeit (Fläche links von z) verbinden; Symmetrie Φ(−z) = 1 − Φ(z).',
    `<p id="m6task"></p><svg class="lab-svg" viewBox="0 0 ${W} ${H}"></svg>
     <div class="nv-controls"><div><label for="m6z">z <output id="m6o"></output></label><input type="range" id="m6z" min="-300" max="300" value="0"></div></div>
     <div class="actions"><button type="button" id="m6ok">Bestätigen</button><button type="button" class="secondary" id="m6new">Neue Aufgabe</button></div><div id="m6fb" aria-live="polite"></div>`);
  const svg = sec.querySelector('svg'); const zIn = sec.querySelector('#m6z'); let target;
  const d = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  const render = () => {
    const z = zIn.value / 100; sec.querySelector('#m6o').textContent = num(z);
    const f = frame(-4, 4, 0, 0.45); const xs = Array.from({ length: 161 }, (_, i) => -4 + i * 0.05);
    const left = xs.filter((x) => x <= z);
    let g = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(0)}" y2="${f.sy(0)}"/>`;
    for (let x = -4; x <= 4; x++) g += `<text class="tick" x="${f.sx(x)}" y="${H - P.b + 16}" text-anchor="middle">${x}</text>`;
    if (left.length) g += `<path d="M${f.sx(-4)},${f.sy(0)} ${left.map((x) => `L${f.sx(x)},${f.sy(d(x))}`).join(' ')} L${f.sx(z)},${f.sy(d(z))} L${f.sx(z)},${f.sy(0)} Z" fill="#EE0071" fill-opacity=".3"/>`;
    g += `<path d="${xs.map((x, i) => `${i ? 'L' : 'M'}${f.sx(x)},${f.sy(d(x))}`).join(' ')}" fill="none" stroke="#621C37" stroke-width="2.5"/>`;
    g += `<text class="tick" x="${P.l + 4}" y="${P.t + 4}">Φ(${num(z)}) = ${num(S.pnorm(z), 4)}</text>`;
    svg.innerHTML = g;
  };
  const newTask = () => {
    const z = Math.round((R.next() * 4.4 - 2.2) * 100) / 100; const right = R.next() < 0.4;
    target = { z, right, p: right ? 1 - S.pnorm(z) : S.pnorm(z) };
    sec.querySelector('#m6task').innerHTML = `<strong>Aufgabe:</strong> Für eine standardnormalverteilte Variable gilt P(Z ${right ? '>' : '≤'} z) = ${num(target.p, 4)}. Stellen Sie den passenden z-Wert ein (die rosa Fläche zeigt immer P(Z ≤ z)).`;
    zIn.value = 0; sec.querySelector('#m6fb').className = ''; sec.querySelector('#m6fb').innerHTML = ''; render();
  };
  zIn.addEventListener('input', render); sec.querySelector('#m6new').addEventListener('click', newTask);
  sec.querySelector('#m6ok').addEventListener('click', () => {
    const z = zIn.value / 100; const ok = Math.abs(z - target.z) <= 0.02;
    fb(sec.querySelector('#m6fb'), ok, ok ? `<p><strong>Richtig!</strong> z = ${num(target.z)}.${target.right ? ` Rechts von z liegt 1 − Φ(z) = ${num(target.p, 4)}.` : ''}</p>`
      : `<p><strong>Noch nicht.</strong> ${target.right ? 'Gesucht ist die Fläche <em>rechts</em> von z: Φ(z) muss also 1 − ' + num(target.p, 4) + ' = ' + num(1 - target.p, 4) + ' sein.' : 'Die rosa Fläche (Φ(z)) muss ' + num(target.p, 4) + ' betragen.'}</p>`);
  });
  newTask();
}

/* ------------------------------------------------------------------ */
/* G · Erwartete Häufigkeiten in der Kreuztabelle                      */
/* ------------------------------------------------------------------ */
function modExpected() {
  const sec = card('m7', 'G · Erwartete Häufigkeiten eintragen', 'Einheit 10 · χ²-Test',
    'Erwartete Häufigkeiten unter H₀ aus Randsummen bestimmen: f_e = Zeilensumme · Spaltensumme / N.',
    `<p><strong>Aufgabe:</strong> Therapie vs. Warteliste und Therapieerfolg. Tragen Sie die unter H₀ (Unabhängigkeit) erwarteten Häufigkeiten ein (2 Nachkommastellen).</p>
     <div id="m7t"></div>
     <div class="actions"><button type="button" id="m7ok">Bestätigen</button><button type="button" class="secondary" id="m7new">Neue Tabelle</button></div><div id="m7fb" aria-live="polite"></div>`);
  let o; let e;
  const reset = () => {
    o = [[R.int(8, 40), R.int(8, 40)], [R.int(8, 40), R.int(8, 40)]];
    const rs = o.map((r) => r[0] + r[1]); const cs = [o[0][0] + o[1][0], o[0][1] + o[1][1]]; const N = rs[0] + rs[1];
    e = o.map((r, i) => r.map((_, j) => Math.round((rs[i] * cs[j] / N) * 100) / 100));
    const rowN = ['Therapie', 'Warteliste'];
    sec.querySelector('#m7t').innerHTML = `<table class="data-table"><thead><tr><th></th><th>Erfolg: ja</th><th>Erfolg: nein</th><th>Σ</th></tr></thead><tbody>
      ${o.map((r, i) => `<tr><th scope="row">${rowN[i]}</th>${r.map((v, j) => `<td>${v}<br><input type="text" inputmode="decimal" class="lab-in" data-i="${i}" data-j="${j}" aria-label="erwartet ${rowN[i]} ${j ? 'nein' : 'ja'}" placeholder="f_e"></td>`).join('')}<td>${rs[i]}</td></tr>`).join('')}
      <tr><th scope="row">Σ</th><td>${cs[0]}</td><td>${cs[1]}</td><td>${N}</td></tr></tbody></table>`;
    sec.querySelector('#m7fb').className = ''; sec.querySelector('#m7fb').innerHTML = '';
  };
  sec.querySelector('#m7new').addEventListener('click', reset);
  sec.querySelector('#m7ok').addEventListener('click', () => {
    let wrong = 0; let chi = 0;
    sec.querySelectorAll('.lab-in').forEach((inp) => {
      const i = Number(inp.dataset.i); const j = Number(inp.dataset.j); const v = Number(inp.value.replace(',', '.'));
      const ok = Math.abs(v - e[i][j]) <= 0.011; inp.style.borderColor = ok ? 'var(--ok)' : 'var(--bad)'; if (!ok) wrong += 1;
      chi += (o[i][j] - e[i][j]) ** 2 / e[i][j];
    });
    fb(sec.querySelector('#m7fb'), !wrong, wrong ? `<p><strong>${wrong} Feld(er) noch falsch.</strong> f<sub>e</sub> = Zeilensumme · Spaltensumme / N.</p>`
      : `<p><strong>Richtig!</strong> Damit ergibt sich χ² = ${num(chi)} (df = 1, χ²<sub>krit</sub> = 3,841) → H₀ ${chi > 3.841 ? 'verwerfen' : 'beibehalten'}.</p>`);
  });
  reset();
}

/* ------------------------------------------------------------------ */
/* H · Mittelwert als Balancepunkt                                     */
/* ------------------------------------------------------------------ */
function modBalance() {
  const sec = card('m8', 'H · Mittelwert als Balancepunkt', 'Einheit 2/3 · Kennwerte',
    'Verstehen, dass sich die Abweichungen vom Mittelwert zu 0 summieren (und warum die Varianz quadriert).',
    `<p><strong>Aufgabe:</strong> Verschieben Sie die Linie, bis sich die Abweichungen der Werte ausgleichen (Σ(x<sub>i</sub> − m) = 0). Das ist der Mittelwert.</p>
     <p class="lab-urliste" id="m8u"></p><svg class="lab-svg" viewBox="0 0 ${W} 200"></svg>
     <div class="nv-controls"><div><label for="m8m">Linie m <output id="m8o"></output></label><input type="range" id="m8m" min="0" max="200" value="100"></div></div>
     <div class="actions"><button type="button" id="m8ok">Bestätigen</button><button type="button" class="secondary" id="m8new">Neue Werte</button></div><div id="m8fb" aria-live="polite"></div>`);
  const svg = sec.querySelector('svg'); const mIn = sec.querySelector('#m8m'); let x;
  const sx = (v) => 30 + (v / 20) * (W - 60);
  const render = () => {
    const m = mIn.value / 10; sec.querySelector('#m8o').textContent = num(m, 1);
    const devs = x.map((v) => v - m); const sum = devs.reduce((a, b) => a + b, 0);
    let g = `<line class="axis" x1="30" x2="${W - 30}" y1="170" y2="170"/>`;
    for (let v = 0; v <= 20; v += 2) g += `<text class="tick" x="${sx(v)}" y="188" text-anchor="middle">${v}</text>`;
    x.forEach((v, i) => { const y = 30 + i * (120 / x.length); g += `<line x1="${sx(m)}" x2="${sx(v)}" y1="${y}" y2="${y}" stroke="${v >= m ? '#621C37' : '#EE0071'}" stroke-width="3"/><circle cx="${sx(v)}" cy="${y}" r="4" fill="#333"/>`; });
    g += `<line x1="${sx(m)}" x2="${sx(m)}" y1="20" y2="170" stroke="#111" stroke-dasharray="4 3"/>`;
    g += `<text class="tick" x="${W - 30}" y="14" text-anchor="end">Σ(xᵢ − m) = ${num(sum, 1)}</text>`;
    svg.innerHTML = g;
  };
  const reset = () => { x = Array.from({ length: R.int(5, 8) }, () => R.int(1, 19)); sec.querySelector('#m8u').innerHTML = `<strong>Werte:</strong> ${x.join('; ')}`; mIn.value = 100; sec.querySelector('#m8fb').className = ''; render(); };
  mIn.addEventListener('input', render); sec.querySelector('#m8new').addEventListener('click', reset);
  sec.querySelector('#m8ok').addEventListener('click', () => {
    const m = mIn.value / 10; const mean = S.mean(x); const ok = Math.abs(m - mean) <= 0.05 + 1e-9;
    fb(sec.querySelector('#m8fb'), ok, ok ? `<p><strong>Richtig!</strong> x̄ = ${num(mean)}. Weil sich positive und negative Abweichungen aufheben, werden sie für die Varianz quadriert.</p>`
      : `<p><strong>Noch nicht ausgeglichen.</strong> ${m < mean ? 'Die positiven Abweichungen überwiegen – Linie nach rechts.' : 'Die negativen Abweichungen überwiegen – Linie nach links.'}</p>`);
  });
  reset();
}

/* ------------------------------------------------------------------ */
/* I · α, β und Power                                                  */
/* ------------------------------------------------------------------ */
function modPower() {
  const sec = card('m9', 'I · α, β und Power sichtbar machen', 'Einheit 7/11 · Fehlerarten und Power',
    'Zusammenhang von kritischem Wert, α-Fehler, β-Fehler und Power (1 − β) bei gegebenem Effekt.',
    `<p id="m9task"></p><svg class="lab-svg" viewBox="0 0 ${W} ${H}"></svg>
     <div class="nv-controls"><div><label for="m9c">kritischer Wert <output id="m9o"></output></label><input type="range" id="m9c" min="0" max="400" value="100"></div>
       <div><label for="m9p">Ihre Antwort: Power in % </label><input type="text" id="m9p" inputmode="decimal" style="width:6rem"></div></div>
     <div class="actions"><button type="button" id="m9ok">Bestätigen</button><button type="button" class="secondary" id="m9new">Neuer Effekt</button></div><div id="m9fb" aria-live="polite"></div>`);
  const svg = sec.querySelector('svg'); const c = sec.querySelector('#m9c'); let delta;
  const d = (x, mu) => Math.exp(-((x - mu) ** 2) / 2) / Math.sqrt(2 * Math.PI);
  const render = () => {
    const k = c.value / 100; sec.querySelector('#m9o').textContent = num(k);
    const f = frame(-3.5, 7, 0, 0.45); const xs = Array.from({ length: 211 }, (_, i) => -3.5 + i * 0.05);
    const area = (mu, a, b, col) => { const p = xs.filter((x) => x >= a && x <= b); return p.length ? `<path d="M${f.sx(p[0])},${f.sy(0)} ${p.map((x) => `L${f.sx(x)},${f.sy(d(x, mu))}`).join(' ')} L${f.sx(p[p.length - 1])},${f.sy(0)} Z" fill="${col}" fill-opacity=".3"/>` : ''; };
    let g = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(0)}" y2="${f.sy(0)}"/>`;
    g += area(0, k, 7, '#EE0071') + area(delta, -3.5, k, '#1f6f8b');
    g += `<path d="${xs.map((x, i) => `${i ? 'L' : 'M'}${f.sx(x)},${f.sy(d(x, 0))}`).join(' ')}" fill="none" stroke="#621C37" stroke-width="2.5"/>`;
    g += `<path d="${xs.map((x, i) => `${i ? 'L' : 'M'}${f.sx(x)},${f.sy(d(x, delta))}`).join(' ')}" fill="none" stroke="#1f6f8b" stroke-width="2.5" stroke-dasharray="6 4"/>`;
    g += `<line x1="${f.sx(k)}" x2="${f.sx(k)}" y1="${f.sy(0)}" y2="${P.t}" stroke="#111" stroke-width="2"/>`;
    g += `<text class="tick" x="${f.sx(0)}" y="${P.t + 6}" text-anchor="middle" fill="#621C37">H₀</text><text class="tick" x="${f.sx(delta)}" y="${P.t + 6}" text-anchor="middle">H₁</text>`;
    g += `<text class="tick" x="${W - P.r}" y="${H - 6}" text-anchor="end">α = ${num((1 - S.pnorm(k)) * 100, 1)} % (rosa) · β = ${num(S.pnorm(k - delta) * 100, 1)} % (blau)</text>`;
    svg.innerHTML = g;
  };
  const reset = () => {
    delta = R.pick([1.5, 2, 2.5, 3, 3.5]);
    sec.querySelector('#m9task').innerHTML = `<strong>Aufgabe:</strong> Unter H₁ ist die Teststatistik um ${num(delta)} verschoben (durchgezogen: H₀, gestrichelt: H₁). Stellen Sie den kritischen Wert für einen einseitigen Test mit α = 5 % ein und lesen Sie die Power (1 − β) ab.`;
    c.value = 100; sec.querySelector('#m9p').value = ''; sec.querySelector('#m9fb').className = ''; render();
  };
  c.addEventListener('input', render); sec.querySelector('#m9new').addEventListener('click', reset);
  sec.querySelector('#m9ok').addEventListener('click', () => {
    const k = c.value / 100; const power = (1 - S.pnorm(1.645 - delta)) * 100; const ans = Number(sec.querySelector('#m9p').value.replace(',', '.'));
    const kOk = Math.abs(k - 1.65) <= 0.02; const pOk = Math.abs(ans - power) <= 2;
    fb(sec.querySelector('#m9fb'), kOk && pOk, kOk && pOk ? `<p><strong>Richtig!</strong> Power ≈ ${num(power, 1)} %. Ein strengeres α (Linie nach rechts) würde β vergrößern und die Power senken.</p>`
      : `<p><strong>Noch nicht.</strong> ${kOk ? '' : 'Für α = 5 % einseitig liegt der kritische Wert bei 1,65. '}${pOk ? '' : 'Power = 1 − β = 100 % − blaue Fläche.'}</p>`);
  });
  reset();
}

modRejection();
modSampling();
modZArea();
modExpected();
modBalance();
modPower();
