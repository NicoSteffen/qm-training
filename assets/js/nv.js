// Interaktives Modul „Normalverteilung“ (freigegeben):
// Regler für μ und σ, Aufgabe „Stellen Sie die Standardnormalverteilung ein“, Bestätigen-Button.

import { fmt } from './generators.js';

const W = 640;
const H = 300;
const PAD = { l: 44, r: 16, t: 14, b: 34 };
const X_MIN = -6;
const X_MAX = 6;
const Y_MAX = 0.85;

const sx = (x) => PAD.l + ((x - X_MIN) / (X_MAX - X_MIN)) * (W - PAD.l - PAD.r);
const sy = (y) => H - PAD.b - (y / Y_MAX) * (H - PAD.t - PAD.b);
const dnorm = (x, mu, s) => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

function axesSvg() {
  let g = '';
  for (let x = X_MIN; x <= X_MAX; x++) {
    g += `<line class="grid" x1="${sx(x)}" x2="${sx(x)}" y1="${sy(0)}" y2="${sy(Y_MAX)}"/>`;
    g += `<text class="tick" x="${sx(x)}" y="${H - PAD.b + 18}" text-anchor="middle">${x < 0 ? '−' + -x : x}</text>`;
  }
  for (const y of [0, 0.2, 0.4, 0.6, 0.8]) {
    g += `<text class="tick" x="${PAD.l - 8}" y="${sy(y) + 4}" text-anchor="end">${fmt(y, 1)}</text>`;
  }
  g += `<line class="axis" x1="${PAD.l}" x2="${W - PAD.r}" y1="${sy(0)}" y2="${sy(0)}"/>`;
  g += `<line class="axis" x1="${PAD.l}" x2="${PAD.l}" y1="${sy(0)}" y2="${sy(Y_MAX)}"/>`;
  g += `<text class="tick" x="${W - PAD.r}" y="${H - 2}" text-anchor="end">x</text>`;
  return g;
}

function curvePath(mu, s) {
  const pts = [];
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const x = X_MIN + (i / steps) * (X_MAX - X_MIN);
    pts.push(`${sx(x).toFixed(1)},${sy(Math.min(dnorm(x, mu, s), Y_MAX)).toFixed(1)}`);
  }
  return {
    fill: `M${sx(X_MIN)},${sy(0)} L${pts.join(' L')} L${sx(X_MAX)},${sy(0)} Z`,
    line: `M${pts.join(' L')}`,
  };
}

export function renderNvModule(wrap, spec, rng, ctx, { el, REVEAL_AFTER }) {
  // Startwerte je Variante, nie bereits die Lösung. Intern in Zehnteln (ganzzahlig), um Rundungsfehler zu vermeiden.
  const muStart = rng.pick([-30, -25, -20, -15, -10, 10, 15, 20, 25, 30]);
  const sStart = rng.pick([5, 6, 15, 20, 25, 30]);

  const box = el('div', { class: 'nv-module' });
  box.innerHTML = `
    <svg class="nv-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Dichtefunktion der eingestellten Normalverteilung">
      ${axesSvg()}
      <line class="mu-line" x1="0" x2="0" y1="${sy(0)}" y2="${sy(Y_MAX)}"/>
      <path class="curve-fill" d=""/>
      <path class="curve" d=""/>
    </svg>
    <p class="nv-label math" aria-live="polite"></p>
    <div class="nv-controls">
      <div>
        <label for="nv-mu">Erwartungswert μ <output id="nv-mu-out"></output></label>
        <input type="range" id="nv-mu" min="-40" max="40" step="1">
      </div>
      <div>
        <label for="nv-sigma">Standardabweichung σ <output id="nv-sigma-out"></output></label>
        <input type="range" id="nv-sigma" min="5" max="30" step="1">
      </div>
    </div>`;
  wrap.appendChild(box);

  const muIn = box.querySelector('#nv-mu');
  const sIn = box.querySelector('#nv-sigma');
  const path = box.querySelector('.curve');
  const fillPath = box.querySelector('.curve-fill');
  const muLine = box.querySelector('.mu-line');
  const label = box.querySelector('.nv-label');

  const draw = () => {
    const mu = Number(muIn.value) / 10;
    const s = Number(sIn.value) / 10;
    const c = curvePath(mu, s);
    path.setAttribute('d', c.line);
    fillPath.setAttribute('d', c.fill);
    muLine.setAttribute('x1', sx(mu));
    muLine.setAttribute('x2', sx(mu));
    box.querySelector('#nv-mu-out').textContent = fmt(mu, 1);
    box.querySelector('#nv-sigma-out').textContent = fmt(s, 1);
    label.textContent = `N(μ = ${fmt(mu, 1)}; σ² = ${fmt(s * s, 2)})`;
    muIn.setAttribute('aria-valuetext', fmt(mu, 1));
    sIn.setAttribute('aria-valuetext', fmt(s, 1));
  };
  muIn.addEventListener('input', draw);
  sIn.addEventListener('input', draw);

  const actions = el('div', { class: 'actions' });
  const confirm = el('button', { type: 'button' }, 'Bestätigen');
  const reveal = el('button', { type: 'button', class: 'secondary', hidden: true }, 'Lösung anzeigen');
  actions.append(confirm, reveal);
  wrap.appendChild(actions);
  const fb = el('div', { 'aria-live': 'polite' });
  wrap.appendChild(fb);

  const finish = (title) => {
    muIn.disabled = true;
    sIn.disabled = true;
    confirm.hidden = true;
    reveal.hidden = true;
    fb.className = 'feedback ok';
    fb.innerHTML = `<p><strong>${title}</strong></p>${spec.solution}`;
    const next = el('button', { type: 'button', onclick: () => ctx.onNext() }, 'Weiter →');
    wrap.appendChild(el('div', { class: 'actions' })).appendChild(next);
  };

  let tries = ctx.state.tries;
  if (ctx.state.solved) {
    muIn.value = '0';
    sIn.value = '10';
    draw();
    finish('Bereits richtig gelöst.');
    return;
  }
  muIn.value = String(muStart);
  sIn.value = String(sStart);
  draw();
  if (tries >= REVEAL_AFTER) reveal.hidden = false;

  confirm.addEventListener('click', async () => {
    const muOk = Number(muIn.value) === 0;
    const sOk = Number(sIn.value) === 10;
    const correct = muOk && sOk;
    confirm.disabled = true;
    try { await ctx.submit(correct); } finally { confirm.disabled = false; }
    tries += 1;
    if (correct) {
      finish(tries === 1 ? 'Richtig – auf Anhieb!' : 'Richtig!');
      return;
    }
    const parts = [];
    parts.push(muOk ? 'Die Lage (μ) stimmt.' : 'Die Lage der Kurve (μ) stimmt noch nicht.');
    parts.push(sOk ? 'Die Breite (σ) stimmt.' : 'Die Breite der Kurve (σ) stimmt noch nicht.');
    fb.className = 'feedback bad';
    fb.innerHTML = `<p><strong>Noch nicht die Standardnormalverteilung.</strong> ${parts.join(' ')}</p>`;
    if (tries >= REVEAL_AFTER) reveal.hidden = false;
  });

  reveal.addEventListener('click', () => {
    fb.className = 'feedback bad';
    fb.innerHTML = '<p><strong>Lösung:</strong> Die Standardnormalverteilung hat μ = 0 und σ = 1, also N(0, 1). Stellen Sie diese Werte ein und bestätigen Sie, um die Aufgabe abzuschließen.</p>';
    reveal.hidden = true;
  });
}
