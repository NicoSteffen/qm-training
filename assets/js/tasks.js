// Darstellung und Auswertung der Aufgabentypen:
// single, multiple, numeric, output (Mehrfachauswahl zu R-Output), nv (Normalverteilungs-Modul),
// interactive (freigegebene Module: corr, hist, boxplot – siehe interactive.js).

import { makeRng } from './rng.js';
import { generators as baseGenerators } from './generators.js';
import { qm2Generators } from './qm2-outputs.js';
import { loadPool } from './catalog.js';
import { renderNvModule } from './nv.js';
import { renderInteractive } from './interactive.js';
import { TASKS as CALC } from './trainer/tasks.js';
import { makeRandom } from './trainer/stats.js';

/**
 * Rechenaufgabe aus den Generatoren des Statistiktrainers (gleiche Formeln und Rundungsregeln).
 * JSON: { type: 'numeric', calc: '<trainer-id>', check: <Index des Prüffelds>, contexts: ['…'] }
 */
function calcSpec(task, rng) {
  const def = CALC.find((t) => t.id === task.calc);
  if (!def) throw new Error(`Unbekannter Rechengenerator ${task.calc}`);
  const context = task.contexts?.length ? rng.pick(task.contexts) : '';
  const o = def.generate(makeRandom(rng.next));
  const c = o.checks[task.check ?? 0];
  return {
    prompt: (context ? `<p>${context}</p>` : '') + o.prompt + (o.given ? `<div class="tr-given">${o.given}</div>` : '') + (o.data || '')
      + `<p class="instruction">Gesucht: ${c.label}. Endergebnis auf 2 Nachkommastellen; exakter oder gerundeter Rechenweg zählen beide.</p>`,
    answers: [c.value, ...(c.alt || [])],
    tolerance: c.tol,
    unit: '',
    inputLabel: `${c.label} =`,
    hint: o.formula ? `Formel:</p>${o.formula}<p>` : 'Gehen Sie Schritt für Schritt vor.',
    solution: (o.steps || '') + `<div class="tr-result">${o.solution}</div>`,
  };
}

// Bei allen Aufgabentypen: Nach so vielen Fehlversuchen in der aktuellen Runde erscheint
// „Lösung anzeigen“. Danach ist die Runde beendet (zählt nicht als gelöst) und es gibt
// „Neue Aufgabe zu diesem Thema“ – eine neue Variante aus demselben Themenpool,
// damit die angezeigte Lösung nicht einfach übernommen werden kann.
export const REVEAL_AFTER = 3;

const generators = { ...baseGenerators, ...qm2Generators };

const TYPE_LABEL = {
  single: 'Single Choice',
  multiple: 'Multiple Choice',
  numeric: 'Rechenaufgabe',
  output: 'Output-Interpretation',
  nv: 'Interaktiv',
  interactive: 'Interaktiv',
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
  const s = String(raw).replace(/\s|%/g, '').replace('−', '-').replace(',', '.');
  if (!/^[-+]?\d*\.?\d+$/.test(s)) return NaN;
  return Number(s);
}

/**
 * Rendert eine Aufgabe.
 * ctx: { index, variant, round, poolIndex(size), state: { solved, tries },
 *        submit(correct) => Promise, reveal() => Promise, onNext(), onNewRound() }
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
  if (ctx.round > 0) meta.append(el('span', { class: 'tag' }, `Variante ${ctx.round + 1}`));
  wrap.appendChild(meta);
  wrap.appendChild(el('h3', { id: 'task-title' }, `Aufgabe ${ctx.index + 1}`));

  // Inhalt je Typ vorbereiten
  let spec = { ...task };
  if (Array.isArray(task.items) && task.items.length) {
    // Themenpool aus gleichwertigen Items (Verständnisfragen)
    spec = { ...task, ...task.items[ctx.poolIndex(task.items.length)] };
  }
  if (task.type === 'numeric' && task.calc) {
    spec = { ...spec, ...calcSpec(task, rng) };
  } else if (task.type === 'interactive' && task.pool) {
    const { variants } = await loadPool(task.pool);
    spec.poolCtx = { variants, idx: ctx.poolIndex(variants.length), kind: task.pool.match(/([^/]+)\.json$/)[1] };
  } else if (task.generator) {
    // Generator, ggf. mit R-Pool (echte Outputs)
    const pool = task.pool ? await loadPool(task.pool) : null;
    spec = { ...spec, ...generators[task.generator](rng, pool, pool ? ctx.poolIndex(pool.variants.length) : 0) };
  }

  const prompt = el('div', { class: 'prompt' }, spec.prompt);
  if (spec.figure && FIGURES[spec.figure]) prompt.insertAdjacentHTML('beforeend', FIGURES[spec.figure]);
  wrap.appendChild(prompt);

  if (task.type === 'single' || task.type === 'multiple' || task.type === 'output') {
    renderChoice(wrap, spec, task.type === 'single' ? 'single' : 'multiple', rng, ctx);
  } else if (task.type === 'numeric') {
    renderNumeric(wrap, spec, ctx);
  } else if (task.type === 'interactive') {
    renderInteractive(wrap, spec, rng, ctx, { el, revealControls });
  } else if (task.type === 'nv') {
    renderNvModule(wrap, spec, rng, ctx, { el, revealControls });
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
    li.querySelector('.stmt').innerHTML = o.text; // wie Prompt und Erklärung: HTML aus den eigenen Aufgabendateien (z. B. <sub>)
    li.lastChild.innerHTML = o.explanation;
    ul.appendChild(li);
  }
  return ul;
}

function nextButton(ctx) {
  return el('button', { type: 'button', onclick: () => ctx.onNext() }, 'Weiter zur nächsten Aufgabe →');
}

/**
 * „Lösung anzeigen“ (ab REVEAL_AFTER Fehlversuchen) und danach „Neue Aufgabe zu diesem Thema“.
 * show(): typspezifische Anzeige der Lösung + Sperren der Eingaben.
 * Rückgabe: update(tries) – nach jedem Fehlversuch aufrufen.
 */
export function revealControls(wrap, actions, ctx, show) {
  const btn = el('button', { type: 'button', class: 'secondary', hidden: true }, 'Lösung anzeigen');
  actions.append(btn);
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try { await ctx.reveal(); } finally { btn.disabled = false; }
    btn.hidden = true;
    show();
    const row = el('div', { class: 'actions' });
    row.append(
      el('button', { type: 'button', onclick: () => ctx.onNewRound() }, 'Neue Aufgabe zu diesem Thema'),
    );
    wrap.appendChild(row);
    wrap.appendChild(el('p', { class: 'small muted' },
      'Die Aufgabe gilt erst als gelöst, wenn Sie eine neue Variante zu diesem Thema richtig beantworten.'));
  });
  const update = (tries) => { btn.hidden = tries < REVEAL_AFTER; };
  update(ctx.state.tries);
  return update;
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
    span.innerHTML = o.text;
    label.append(input, span);
    li.appendChild(label);
    list.appendChild(li);
    return input;
  });
  wrap.appendChild(list);

  const actions = el('div', { class: 'actions' });
  const check = el('button', { type: 'button' }, 'Antwort prüfen');
  actions.append(check);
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

  const updateReveal = revealControls(wrap, actions, ctx, () => {
    lock(true);
    fb.className = 'feedback bad';
    fb.innerHTML = '<p><strong>Lösung:</strong> Die richtigen Antworten sind markiert. Erklärungen zu allen Optionen:</p>';
    fb.appendChild(explanationList(options, mode));
  });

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
      updateReveal(tries);
    }
  });
}

function renderNumeric(wrap, spec, ctx) {
  const id = `num-${spec.id}`;
  const box = el('div', { class: 'numeric-input' });
  const label = el('label', { for: id }, spec.inputLabel || 'Ihr Ergebnis:');
  const input = el('input', { type: 'text', id, inputmode: 'decimal', autocomplete: 'off' });
  box.append(label, input);
  if (spec.unit) box.append(el('span', {}, spec.unit));
  wrap.appendChild(box);

  const actions = el('div', { class: 'actions' });
  const check = el('button', { type: 'button' }, 'Antwort prüfen');
  actions.append(check);
  wrap.appendChild(actions);
  const fb = el('div', { 'aria-live': 'polite' });
  wrap.appendChild(fb);

  let tries = ctx.state.tries;
  const done = (title) => {
    input.disabled = true;
    check.hidden = true;
    fb.className = 'feedback ok';
    fb.innerHTML = `<p><strong>${title}</strong></p><p>Rechenweg:</p>${spec.solution}`;
    wrap.appendChild(el('div', { class: 'actions' })).appendChild(nextButton(ctx));
  };
  if (ctx.state.solved) {
    input.value = String(spec.answers[0]).replace('.', ',');
    done('Bereits richtig gelöst.');
    return;
  }
  const updateReveal = revealControls(wrap, actions, ctx, () => {
    input.disabled = true;
    check.hidden = true;
    fb.className = 'feedback bad';
    fb.innerHTML = `<p><strong>Lösungsweg:</strong></p>${spec.solution}`;
  });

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
      updateReveal(tries);
    }
  };
  check.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}
