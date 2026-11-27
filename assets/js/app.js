// Studierendenansicht: Einheiten, Aufgaben, Fortschrittspanel, Kompetenzcenter.

import { session, backendFor, TEST_CODE } from './backend.js';
import { loadModule, loadAllTasks } from './catalog.js';
import { variantFor, poolIndex } from './rng.js';
import { computeProgress, computeCompetencies } from './progress.js';
import { renderTask } from './tasks.js';
import { renderCompetencyCenter, competencySummaryHtml } from './competence.js';

const sess = session.get();
if (!sess || !sess.module) location.replace('index.html');

const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* egal */ } },
};
const lastKey = `qmt_last_${sess.code}_${sess.module}`;
// Übungsrunden nach 100 %: nur UI-Zustand dieses Browsers ({ task_id: Mindestrunde }).
// Die Versuche selbst (inkl. Runde) liegen im Backend.
const practiceKey = `qmt_practice_${sess.code}_${sess.module}`;

const be = backendFor(sess);
let mod;
let tasks = [];
let attempts = [];
let practice = store.get(practiceKey, {});
let progress;
let comps;
let current = { unit: null, index: 0 };
let view = 'aufgaben';

const unitTasks = (n) => tasks.filter((t) => t.unit === n);

async function init() {
  mod = await loadModule(sess.module);
  tasks = await loadAllTasks(sess.module);
  attempts = await be.getAttempts();

  document.title = `QM-Training · ${mod.short}`;
  $('module-title').textContent = `QM-Training · ${mod.title}`;
  $('who').textContent = sess.code === TEST_CODE
    ? 'Testzugang – Fortschritt nur in diesem Browser ·'
    : `Code: ${sess.code} ·`;
  if (be.reset) {
    $('reset-btn').hidden = false;
    $('reset-btn').addEventListener('click', async () => {
      if (!confirm('Gesamten Testfortschritt in diesem Browser löschen?')) return;
      await be.reset();
      attempts = [];
      practice = {};
      store.set(practiceKey, practice);
      refresh(true);
    });
  }
  $('logout-btn').addEventListener('click', () => { session.clear(); location.href = 'index.html'; });
  $('dlg-close').addEventListener('click', () => $('dlg').close());

  const last = store.get(lastKey, null);
  const firstUnit = mod.units.find((u) => u.file)?.n;
  if (last && unitTasks(last.unit).length) {
    current = { unit: last.unit, index: Math.max(0, unitTasks(last.unit).findIndex((t) => t.id === last.taskId)) };
  } else {
    current = { unit: firstUnit, index: 0 };
  }
  window.addEventListener('hashchange', () => { readView(); refresh(true); });
  readView();
  refresh(true);
}

function readView() {
  view = location.hash === '#kompetenzen' ? 'kompetenzen' : 'aufgaben';
  document.querySelectorAll('.view-nav a[data-view]').forEach((a) => {
    if (a.dataset.view === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function setView(v) {
  if (v === view) return;
  history.replaceState(null, '', v === 'kompetenzen' ? '#kompetenzen' : '#aufgaben');
  readView();
}

function recompute() {
  progress = computeProgress(tasks, attempts, practice);
  comps = computeCompetencies(mod.competencies || [], tasks, progress);
}

function refresh(rerender = false) {
  recompute();
  renderSidebar();
  renderPanel();
  if (rerender) renderContent();
  else renderTaskNav();
}

/* ------------------------------------------------------------------ */
function renderSidebar() {
  const ul = $('unit-list');
  ul.innerHTML = '';
  for (const u of mod.units) {
    const has = unitTasks(u.n).length > 0;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = !has;
    if (view === 'aufgaben' && u.n === current.unit) { b.classList.add('active'); b.setAttribute('aria-current', 'true'); }
    const name = document.createElement('span');
    name.textContent = `${u.n}. ${u.title}`;
    const pct = document.createElement('span');
    pct.className = 'pct';
    pct.textContent = has ? `${progress.perUnit[u.n]?.pct ?? 0} %` : 'folgt';
    b.append(name, pct);
    b.addEventListener('click', () => { current = { unit: u.n, index: 0 }; setView('aufgaben'); refresh(true); });
    li.appendChild(b);
    ul.appendChild(li);
  }
}

function renderPanel() {
  const p = progress;
  const ftp = p.firstTryPct;
  const unitRows = mod.units.filter((u) => unitTasks(u.n).length).map((u) => {
    const s = p.perUnit[u.n];
    return `<li><div class="row"><span>Einheit ${u.n}</span><span>${s.solved}/${s.total} · ${s.pct} %</span></div>
      <div class="bar"><span style="width:${s.pct}%"></span></div></li>`;
  }).join('');
  const allDone = p.total && p.solved === p.total;

  $('panel').innerHTML = `
    <div class="panel-sec">
      <h3>Ihr Fortschritt</h3>
      <div class="stat">
        <div class="stat-label"><span>Gesamt</span><span>${p.solved} von ${p.total} Aufgaben</span></div>
        <div class="stat-value">${p.pct} %</div>
        <div class="bar"><span style="width:${p.pct}%"></span></div>
      </div>
      <div class="stat">
        <div class="stat-label"><span>Auf Anhieb richtig</span><span>${p.attempted ? `${p.firstTry} von ${p.attempted} bearbeiteten` : 'noch nichts bearbeitet'}</span></div>
        <div class="stat-value">${ftp === null ? '–' : `${ftp} %`}</div>
        <div class="bar accent"><span style="width:${ftp ?? 0}%"></span></div>
        <p class="small muted" style="margin:.4rem 0 0">Nur für Sie sichtbar.</p>
      </div>
    </div>
    <div class="panel-sec">
      <h3>Je Einheit</h3>
      <ul class="unit-progress">${unitRows}</ul>
      ${allDone
        ? '<p class="feedback ok small">Alle Aufgaben gelöst – sehr gut!</p><button type="button" class="secondary" id="practice-all">Neue Aufgaben generieren</button>'
        : '<button type="button" class="secondary" id="next-open">Nächste offene Aufgabe</button>'}
    </div>
    <div class="panel-sec">
      <h3>Kompetenzen</h3>
      ${competencySummaryHtml(mod.competencies || [], comps)}
      <a href="#kompetenzen" class="small">Zum Kompetenzcenter →</a>
    </div>`;
  $('next-open')?.addEventListener('click', goNextOpen);
  $('practice-all')?.addEventListener('click', () => startPractice(mod.units.map((u) => u.n)));
}

function goNextOpen() {
  const ordered = tasks.slice().sort((a, b) => a.unit - b.unit);
  const startAt = ordered.findIndex((t) => t.id === unitTasks(current.unit)[current.index]?.id);
  const rotated = ordered.slice(startAt + 1).concat(ordered.slice(0, startAt + 1));
  const t = rotated.find((x) => !progress.taskState.get(x.id).roundSolved);
  if (!t) return;
  current = { unit: t.unit, index: unitTasks(t.unit).findIndex((x) => x.id === t.id) };
  setView('aufgaben');
  refresh(true);
}

/** Übungsrunde: für alle bereits gelösten Slots der Einheiten eine neue Variante */
function startPractice(unitNs) {
  for (const t of tasks.filter((x) => unitNs.includes(x.unit))) {
    const st = progress.taskState.get(t.id);
    practice[t.id] = st.roundSolved ? st.round + 1 : st.round;
  }
  store.set(practiceKey, practice);
  if ($('dlg').open) $('dlg').close();
  const first = unitNs.find((n) => unitTasks(n).length);
  if (!unitNs.includes(current.unit)) current = { unit: first, index: 0 };
  else current.index = 0;
  setView('aufgaben');
  refresh(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showDialog(title, body, onNew) {
  $('dlg-title').textContent = title;
  $('dlg-body').innerHTML = body;
  const btn = $('dlg-new');
  const fresh = btn.cloneNode(true);
  btn.replaceWith(fresh);
  fresh.addEventListener('click', onNew);
  $('dlg').showModal();
}

/** Nach jedem richtigen Versuch: 100 %-Meldungen */
function celebrate(before) {
  const u = current.unit;
  const unitAfter = progress.perUnit[u];
  if (before.solved < progress.total && progress.solved === progress.total) {
    showDialog(
      `Herzlichen Glückwunsch – 100 % in ${mod.short}!`,
      `<p>Sie haben alle ${progress.total} Aufgaben gelöst.</p>
       <p>Damit haben Sie alles erledigt – <strong>für Ihren Fortschritt sind keine weiteren Aufgaben nötig.</strong></p>
       <p>Wenn Sie möchten, können Sie mit <strong>„Neue Aufgaben generieren“</strong> freiwillig weiterüben: Sie erhalten in allen
       Einheiten neue Varianten. Diese Übungsaufgaben zählen nicht für den Fortschritt (er bleibt bei 100 %),
       fließen aber in Ihr Kompetenzcenter ein.</p>`,
      () => startPractice(mod.units.map((x) => x.n)),
    );
    return;
  }
  if (!before.unitRoundComplete && unitAfter.roundComplete) {
    const first = before.unitPct < 100;
    showDialog(
      first ? `Herzlichen Glückwunsch – Einheit ${u} zu 100 % gelöst!` : `Übungsrunde in Einheit ${u} geschafft!`,
      `<p>${first ? `Sie haben alle ${unitAfter.total} Aufgaben dieser Einheit gelöst – <strong>für den Fortschritt in dieser Einheit ist nichts mehr nötig.</strong>` : 'Sie haben alle neuen Übungsaufgaben dieser Einheit gelöst.'}</p>
       <p>Möchten Sie freiwillig weiterüben? Mit <strong>„Neue Aufgaben generieren“</strong> erhalten Sie zu jedem Thema eine neue Variante.
       Diese Übungsaufgaben zählen <strong>nicht</strong> für den Fortschritt (er bleibt bei 100 %), fließen aber in Ihr Kompetenzcenter ein.</p>`,
      () => startPractice([u]),
    );
  }
}

/* ------------------------------------------------------------------ */
function renderTaskNav() {
  const nav = document.querySelector('.task-nav');
  if (!nav) return;
  const solvedEl = $('unit-solved');
  if (solvedEl) solvedEl.textContent = progress.perUnit[current.unit].solved;
  nav.querySelectorAll('button').forEach((b, i) => {
    const t = unitTasks(current.unit)[i];
    const st = progress.taskState.get(t.id);
    b.classList.toggle('done', st.roundSolved);
    b.classList.toggle('tried', !st.roundSolved && (st.tries > 0 || (st.solved && st.round > 0)));
    b.classList.toggle('current', i === current.index);
    b.setAttribute('aria-label', `Aufgabe ${i + 1}${st.roundSolved ? ', gelöst' : ''}`);
  });
  const banner = $('unit-banner');
  if (banner) banner.hidden = !progress.perUnit[current.unit].roundComplete;
}

function renderContent() {
  if (view === 'kompetenzen') {
    renderCompetencyCenter($('content'), {
      mod, tasks, comps, progress,
      onPractice: (compId) => {
        const list = tasks.filter((t) => t.competency === compId);
        const t = list.find((x) => !progress.taskState.get(x.id).roundSolved) || list[0];
        if (!t) return;
        current = { unit: t.unit, index: unitTasks(t.unit).findIndex((x) => x.id === t.id) };
        setView('aufgaben');
        refresh(true);
        window.scrollTo({ top: 0 });
      },
    });
    return;
  }
  renderTaskView();
}

async function renderTaskView() {
  const content = $('content');
  const u = mod.units.find((x) => x.n === current.unit);
  const list = unitTasks(current.unit);
  const task = list[current.index];
  store.set(lastKey, { unit: current.unit, taskId: task.id });

  content.innerHTML = `
    <div class="unit-head">
      <h2>Einheit ${u.n}: ${u.title}</h2>
      <p>${list.length} Aufgaben · <span id="unit-solved">${progress.perUnit[u.n].solved}</span> gelöst</p>
    </div>
    <div class="unit-banner" id="unit-banner" hidden>
      <span>Alle Aufgaben dieser Einheit gelöst. Freiwillig weiterüben? (zählt nur fürs Kompetenzcenter)</span>
      <button type="button" class="secondary" id="practice-unit">Neue Aufgaben generieren</button>
    </div>
    <div class="task-nav" role="navigation" aria-label="Aufgaben dieser Einheit">
      ${list.map((_, i) => `<button type="button" data-i="${i}">${i + 1}</button>`).join('')}
    </div>
    <div id="task-root"></div>
    <div class="actions" style="justify-content:space-between">
      <button type="button" class="secondary" id="prev" ${current.index === 0 ? 'disabled' : ''}>← Zurück</button>
      <button type="button" class="secondary" id="next" ${current.index === list.length - 1 ? 'disabled' : ''}>Weiter →</button>
    </div>`;
  content.querySelectorAll('.task-nav button').forEach((b) => {
    b.addEventListener('click', () => { current.index = Number(b.dataset.i); refresh(true); });
  });
  $('prev').addEventListener('click', () => { current.index -= 1; refresh(true); });
  $('next').addEventListener('click', () => { current.index += 1; refresh(true); });
  $('practice-unit').addEventListener('click', () => startPractice([current.unit]));
  renderTaskNav();

  const st = progress.taskState.get(task.id);
  const round = st.round;
  const variant = variantFor(sess.code, task.id, round);
  try {
    await renderTask($('task-root'), task, {
      index: current.index,
      variant,
      round,
      poolIndex: (size) => poolIndex(sess.code, task.id, round, size),
      state: { solved: st.roundSolved, tries: st.tries },
      submit: async (correct) => {
        const pu = progress.perUnit[current.unit];
        const before = { solved: progress.solved, unitPct: pu.pct, unitRoundComplete: pu.roundComplete };
        const saved = await be.saveAttempt({ task_id: task.id, variant, round, correct });
        attempts.push(saved);
        refresh(false);
        if (correct) celebrate(before);
      },
      reveal: async () => {
        const saved = await be.saveAttempt({ task_id: task.id, variant, round, correct: false, revealed: true });
        attempts.push(saved);
        refresh(false);
      },
      onNewRound: () => { refresh(true); },
      onNext: () => {
        if (current.index < list.length - 1) { current.index += 1; refresh(true); } else goNextOpen();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  } catch (err) {
    $('task-root').innerHTML = '<p class="error-text">Diese Aufgabe konnte nicht geladen werden.</p>';
    console.error(err);
  }
}

init().catch((err) => {
  $('content').innerHTML = '<p class="error-text">Die Aufgaben konnten nicht geladen werden. Läuft ein lokaler Webserver? (siehe README)</p>';
  console.error(err);
});
