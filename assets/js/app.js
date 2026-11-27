// Studierendenansicht: Einheiten, Aufgaben, Fortschrittspanel.

import { session, backendFor, TEST_CODE } from './backend.js';
import { loadModule, loadAllTasks } from './catalog.js';
import { variantFor } from './rng.js';
import { computeProgress } from './progress.js';
import { renderTask } from './tasks.js';

const sess = session.get();
if (!sess || !sess.module) location.replace('index.html');

const $ = (id) => document.getElementById(id);
const lastKey = `qmt_last_${sess.code}_${sess.module}`;
const readLast = () => { try { return JSON.parse(localStorage.getItem(lastKey)); } catch { return null; } };
const writeLast = (v) => { try { localStorage.setItem(lastKey, JSON.stringify(v)); } catch { /* egal */ } };

const be = backendFor(sess);
let mod;
let tasks = [];
let attempts = [];
let progress;
let current = { unit: null, index: 0 };

const unitTasks = (n) => tasks.filter((t) => t.unit === n);

async function init() {
  mod = await loadModule(sess.module);
  tasks = await loadAllTasks(sess.module);
  attempts = await be.getAttempts();
  progress = computeProgress(tasks, attempts);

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
      refresh(true);
    });
  }
  $('logout-btn').addEventListener('click', () => { session.clear(); location.href = 'index.html'; });

  const last = readLast();
  const firstUnit = mod.units.find((u) => u.file)?.n;
  if (last && unitTasks(last.unit).length) {
    current = { unit: last.unit, index: Math.max(0, unitTasks(last.unit).findIndex((t) => t.id === last.taskId)) };
  } else {
    current = { unit: firstUnit, index: 0 };
  }
  refresh(true);
}

function refresh(rerenderTask = false) {
  progress = computeProgress(tasks, attempts);
  renderSidebar();
  renderPanel();
  if (rerenderTask) renderContent();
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
    if (u.n === current.unit) { b.classList.add('active'); b.setAttribute('aria-current', 'true'); }
    const name = document.createElement('span');
    name.textContent = `${u.n}. ${u.title}`;
    const pct = document.createElement('span');
    pct.className = 'pct';
    pct.textContent = has ? `${progress.perUnit[u.n]?.pct ?? 0} %` : 'folgt';
    b.append(name, pct);
    b.addEventListener('click', () => { current = { unit: u.n, index: 0 }; refresh(true); });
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
      <button type="button" class="secondary" id="next-open" ${p.solved === p.total ? 'disabled' : ''}>Nächste offene Aufgabe</button>
      ${p.total && p.solved === p.total ? '<p class="feedback ok small">Alle Aufgaben gelöst – sehr gut!</p>' : ''}
    </div>`;
  $('next-open').addEventListener('click', goNextOpen);
}

function goNextOpen() {
  const ordered = tasks.slice().sort((a, b) => a.unit - b.unit);
  const startAt = ordered.findIndex((t) => t.id === unitTasks(current.unit)[current.index]?.id);
  const rotated = ordered.slice(startAt + 1).concat(ordered.slice(0, startAt + 1));
  const t = rotated.find((x) => !progress.taskState.get(x.id).solved);
  if (!t) return;
  current = { unit: t.unit, index: unitTasks(t.unit).findIndex((x) => x.id === t.id) };
  refresh(true);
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
    b.classList.toggle('done', st.solved);
    b.classList.toggle('tried', !st.solved && st.attempted);
    b.classList.toggle('current', i === current.index);
    b.setAttribute('aria-label', `Aufgabe ${i + 1}${st.solved ? ', gelöst' : ''}`);
  });
}

async function renderContent() {
  const content = $('content');
  const u = mod.units.find((x) => x.n === current.unit);
  const list = unitTasks(current.unit);
  const task = list[current.index];
  writeLast({ unit: current.unit, taskId: task.id });

  content.innerHTML = `
    <div class="unit-head">
      <h2>Einheit ${u.n}: ${u.title}</h2>
      <p>${list.length} Aufgaben · <span id="unit-solved">${progress.perUnit[u.n].solved}</span> gelöst</p>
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
  renderTaskNav();

  const variant = variantFor(sess.code, task.id);
  const st = progress.taskState.get(task.id);
  try {
    await renderTask($('task-root'), task, {
      index: current.index,
      variant,
      state: { solved: st.solved, tries: st.tries },
      submit: async (correct) => {
        const saved = await be.saveAttempt({ task_id: task.id, variant, correct });
        attempts.push(saved);
        refresh(false);
      },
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
