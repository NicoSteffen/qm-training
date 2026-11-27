// Darstellung und Auswertung der Aufgabentypen:
// single, multiple, numeric, output (Mehrfachauswahl zu R-Output), nv (Normalverteilungs-Modul).

import { makeRng } from './rng.js';
import { generators } from './generators.js';
import { loadPool } from './catalog.js';
import { renderNvModule } from './nv.js';

const REVEAL_AFTER = 3; // Fehlversuche, nach denen „Lösung anzeigen“ erscheint

const TYPE_LABEL = {
  single: 'Single Choice',
  multiple: 'Multiple Choice',
  numeric: 'Rechenaufgabe',
  output: 'Output-Interpretation',
  nv: 'Interaktiv',
};

const FIGURES = {
  stoervariable: `
    <svg viewBox="0 0 520 170" role="img" aria-label="Schema: UV wirkt auf AV, eine Störvariable wirkt zusätzlich auf die AV" style="max-width:520px;width:100%;height:auto;margin:.2rem 0 1rem">
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#333"/></marker></defs>
      <rect x="190" y="12" width="140" height="38" fill="#fff" stroke="#333"/><text x="260" y="37" text-anchor="middle" font-size="16">Störvariable</text>
      <rect x="10" y="112" width="120" height="38" fill="#fff" stroke="#333"/><text x="70" y="137" text-anchor="middle" font-size="16">UV</text>
      <rect x="390" y="112" width="120" height="38" fill="#fff" stroke="#333"/><text x="450" y="137" text-anchor="middle" font-size="16">AV</text>
      <line x1="130" y1="131" x2="388" y2="131" stroke="#333" stroke-width="1.5" marker-end="url(#arr)"/>
      <line x1="330" y1="40" x2="446" y2="110" stroke="#333" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#arr)"/>
    </svg>`,
};

function el(tag, attrs = {}, html) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  if (html !== undefined) e.innerHTML = html;
  return e;
}

/** Zahl aus deutscher oder englischer Schreibweise */
export function parseNumber(raw) {
  const s = String(raw).replace(/\s|%/g, '').replace(',', '.');
  if (!/^[-+]?\d*\.?\d+$/.test(s)) return NaN;
  return Number(s);
}

/**
 * Rendert eine Aufgabe.
 * ctx: { variant, state: { solved, tries }, submit(correct) => Promise, onNext() }
 */
export async function renderTask(root, task, ctx) {
  root.innerHTML = '';
  const rng = makeRng(ctx.variant + 1);
  const wrap = el('article', { class: 'task', 'aria-labelledby': 'task-title' });
  root.appendChild(wrap);

  const meta = el('div', { class: 'task-meta' });
  meta.append(
    el('span', { class: 'tag type' }, TYPE_LABEL[task.type] || task.type),
    el('span', { class: 'tag' }, task.topic || ''),
  );
  if (ctx.state.solved) meta.append(el('span', { class: 'tag ok' }, '✓ gelöst'));
  wrap.appendChild(meta);
  wrap.appendChild(el('h3', { id: 'task-title' }, `Aufgabe ${ctx.index + 1}`));

  // Inhalt je Typ vorbereiten
  let spec = { ...task };
  if (task.type === 'numeric') {
    spec = { ...task, ...generators[task.generator](rng) };
  } else if (task.type === 'output') {
    const pool = await loadPool(task.pool);
    spec = { ...task, ...generators[task.generator](rng, pool, ctx.variant) };
  }

  const prompt = el('div', { class: 'prompt' }, spec.prompt);
  if (task.figure && FIGURES[task.figure]) prompt.insertAdjacentHTML('beforeend', FIGURES[task.figure]);
  wrap.appendChild(prompt);

  if (task.type === 'single' || task.type === 'multiple' || task.type === 'output') {
    renderChoice(wrap, spec, task.type === 'single' ? 'single' : 'multiple', rng, ctx);
  } else if (task.type === 'numeric') {
    renderNumeric(wrap, spec, ctx);
  } else if (task.type === 'nv') {
    renderNvModule(wrap, spec, rng, ctx, { el, REVEAL_AFTER });
  }
}

/* ------------------------------------------------------------------ */
function explanationList(options, mode) {
  const ul = el('ul', { class: 'explanations' });
  for (const o of options) {
    const verdict = mode === 'single'
      ? (o.correct ? 'Richtige Antwort' : 'Falsche Antwort')
      : (o.correct ? 'Trifft zu' : 'Trifft nicht zu');
    const li = el('li', { class: o.correct ? 'true' : 'false' });
    li.append(
      el('span', { class: 'verdict' }, `${verdict}: `),
      el('span', { class: 'stmt' }),
      el('div', {}, ''),
    );
    li.querySelector('.stmt').textContent = `„${o.text}“`;
    li.lastChild.innerHTML = o.explanation;
    ul.appendChild(li);
  }
  return ul;
}

function nextButton(ctx) {
  return el('button', { type: 'button', onclick: () => ctx.onNext() }, 'Weiter zur nächsten Aufgabe →');
}

function renderChoice(wrap, spec, mode, rng, ctx) {
  const options = rng.shuffle(spec.options);
  const name = `opt-${spec.id}`;
  wrap.appendChild(el('p', { class: 'instruction' },
    mode === 'single' ? 'Wählen Sie genau eine Antwort.' : 'Wählen Sie alle zutreffenden Aussagen aus (eine oder mehrere).'));

  const list = el('ul', { class: 'options', role: mode === 'single' ? 'radiogroup' : 'group', 'aria-labelledby': 'task-title' });
  const inputs = options.map((o, i) => {
    const id = `${name}-${i}`;
    const li = el('li', { class: 'option' });
    const label = el('label', { for: id });
    const input = el('input', { type: mode === 'single' ? 'radio' : 'checkbox', name, id, value: String(i) });
    const span = el('span');
    span.textContent = o.text;
    label.append(input, span);
    li.appendChild(label);
    list.appendChild(li);
    return input;
  });
  wrap.appendChild(list);

  const actions = el('div', { class: 'actions' });
  const check = el('button', { type: 'button' }, 'Antwort prüfen');
  const reveal = el('button', { type: 'button', class: 'secondary', hidden: true }, 'Lösung anzeigen');
  actions.append(check, reveal);
  wrap.appendChild(actions);
  const fb = el('div', { 'aria-live': 'polite' });
  wrap.appendChild(fb);

  const lock = (showCorrect) => {
    inputs.forEach((inp, i) => {
      inp.disabled = true;
      if (showCorrect) inp.checked = options[i].correct;
      inp.closest('.option').classList.add('locked');
    });
    check.hidden = true;
    reveal.hidden = true;
  };

  let tries = ctx.state.tries;
  if (ctx.state.solved) {
    lock(true);
    fb.className = 'feedback ok';
    fb.innerHTML = '<p><strong>Bereits richtig gelöst.</strong> Erklärungen zu allen Optionen:</p>';
    fb.appendChild(explanationList(options, mode));
    wrap.appendChild(el('div', { class: 'actions' })).appendChild(nextButton(ctx));
    return;
  }
  if (tries >= REVEAL_AFTER) reveal.hidden = false;

  check.addEventListener('click', async () => {
    const chosen = inputs.map((inp) => inp.checked);
    if (!chosen.some(Boolean)) {
      fb.className = 'feedback bad';
      fb.innerHTML = '<p>Bitte wählen Sie mindestens eine Antwort aus.</p>';
      return;
    }
    const wrong = options.filter((o, i) => o.correct !== chosen[i]).length;
    const correct = wrong === 0;
    check.disabled = true;
    try { await ctx.submit(correct); } finally { check.disabled = false; }
    tries += 1;
    if (correct) {
      lock(false);
      fb.className = 'feedback ok';
      fb.innerHTML = `<p><strong>Richtig${tries === 1 ? ' – auf Anhieb!' : '!'}</strong> Erklärungen zu allen Optionen:</p>`;
      fb.appendChild(explanationList(options, mode));
      wrap.appendChild(el('div', { class: 'actions' })).appendChild(nextButton(ctx));
    } else {
      fb.className = 'feedback bad';
      fb.innerHTML = mode === 'single'
        ? '<p><strong>Leider nicht richtig.</strong> Versuchen Sie es noch einmal.</p>'
        : `<p><strong>Noch nicht richtig:</strong> ${wrong} von ${options.length} Aussagen ${wrong === 1 ? 'ist' : 'sind'} falsch beurteilt. Versuchen Sie es noch einmal.</p>`;
      if (tries >= REVEAL_AFTER) reveal.hidden = false;
    }
  });

  reveal.addEventListener('click', () => {
    fb.className = 'feedback bad';
    fb.innerHTML = '<p><strong>Lösung:</strong> Lesen Sie die Erklärungen und wählen Sie dann die richtige Antwort aus – die Aufgabe zählt als erledigt, sobald Sie sie richtig beantwortet haben.</p>';
    fb.appendChild(explanationList(options, mode));
    reveal.hidden = true;
  });
}

function renderNumeric(wrap, spec, ctx) {
  const id = `num-${spec.id}`;
  const box = el('div', { class: 'numeric-input' });
  const label = el('label', { for: id }, 'Ihr Ergebnis:');
  const input = el('input', { type: 'text', id, inputmode: 'decimal', autocomplete: 'off' });
  box.append(label, input);
  if (spec.unit) box.append(el('span', {}, spec.unit));
  wrap.appendChild(box);

  const actions = el('div', { class: 'actions' });
  const check = el('button', { type: 'button' }, 'Antwort prüfen');
  const reveal = el('button', { type: 'button', class: 'secondary', hidden: true }, 'Lösung anzeigen');
  actions.append(check, reveal);
  wrap.appendChild(actions);
  const fb = el('div', { 'aria-live': 'polite' });
  wrap.appendChild(fb);

  let tries = ctx.state.tries;
  const done = (title) => {
    input.disabled = true;
    check.hidden = true;
    reveal.hidden = true;
    fb.className = 'feedback ok';
    fb.innerHTML = `<p><strong>${title}</strong></p><p>Rechenweg:</p>${spec.solution}`;
    wrap.appendChild(el('div', { class: 'actions' })).appendChild(nextButton(ctx));
  };
  if (ctx.state.solved) {
    input.value = String(spec.answers[0]).replace('.', ',');
    done('Bereits richtig gelöst.');
    return;
  }
  if (tries >= REVEAL_AFTER) reveal.hidden = false;

  const submit = async () => {
    const val = parseNumber(input.value);
    if (Number.isNaN(val)) {
      fb.className = 'feedback bad';
      fb.innerHTML = '<p>Bitte geben Sie eine Zahl ein (Dezimalkomma oder -punkt).</p>';
      return;
    }
    const tol = spec.tolerance ?? 0.005;
    const correct = spec.answers.some((a) => Math.abs(val - a) <= tol + 1e-9);
    check.disabled = true;
    try { await ctx.submit(correct); } finally { check.disabled = false; }
    tries += 1;
    if (correct) {
      done(tries === 1 ? 'Richtig – auf Anhieb!' : 'Richtig!');
    } else {
      fb.className = 'feedback bad';
      fb.innerHTML = `<p><strong>Leider nicht richtig.</strong> Tipp: ${spec.hint}</p>`;
      if (tries >= REVEAL_AFTER) reveal.hidden = false;
    }
  };
  check.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

  reveal.addEventListener('click', () => {
    fb.className = 'feedback bad';
    fb.innerHTML = `<p><strong>Lösungsweg:</strong></p>${spec.solution}<p class="small">Tragen Sie das Ergebnis ein, um die Aufgabe abzuschließen.</p>`;
    reveal.hidden = true;
  });
}
