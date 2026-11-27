// Statistiktrainer: freies Üben, händisches Rechnen. Kein Backend, kein Fortschritt.
import { TASKS } from './tasks.js';
import { makeRandom } from './stats.js';
import { distTable, TABLE_NAMES } from './tables.js';

const $ = (id) => document.getElementById(id);
const KEY = 'qmt_trainer_last';
const load = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const save = (v) => { try { localStorage.setItem(KEY, v); } catch { /* egal */ } };

// Ohne Anmeldung zeigen die App-Links auf die Anmeldung
let loggedIn = false;
try { loggedIn = !!JSON.parse(sessionStorage.getItem('qmt_session'))?.module; } catch { /* egal */ }
if (!loggedIn) {
  $('trainer-nav').innerHTML = '<a href="index.html">Zum QM-Training (Anmeldung)</a><a href="trainer.html" aria-current="page">Statistiktrainer</a>';
}

const groups = [...new Set(TASKS.map((t) => t.group))];
let currentId = TASKS.some((t) => t.id === load()) ? load() : TASKS[0].id;

function renderNav() {
  $('tr-list').innerHTML = groups.map((g) => `<h4 class="tr-group">${g}</h4><ul class="unit-list">${TASKS.filter((t) => t.group === g)
    .map((t) => `<li><button type="button" data-id="${t.id}" class="${t.id === currentId ? 'active' : ''}"${t.id === currentId ? ' aria-current="true"' : ''}><span>${t.label}</span></button></li>`).join('')}</ul>`).join('');
  $('tr-list').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => select(b.dataset.id)));
  $('tr-select').innerHTML = groups.map((g) => `<optgroup label="${g}">${TASKS.filter((t) => t.group === g)
    .map((t) => `<option value="${t.id}"${t.id === currentId ? ' selected' : ''}>${t.label}</option>`).join('')}</optgroup>`).join('');
}
$('tr-select').addEventListener('change', (e) => select(e.target.value));

function select(id) {
  currentId = id;
  save(id);
  renderNav();
  renderTask();
  if (window.innerWidth < 760) $('tr-content').scrollIntoView({ behavior: 'smooth' });
}

const parse = (raw) => {
  const s = String(raw).trim().replace(/\s/g, '').replace('−', '-').replace(',', '.');
  return /^[-+]?\d*\.?\d+$/.test(s) ? Number(s) : NaN;
};

function renderTask() {
  const task = TASKS.find((t) => t.id === currentId);
  const o = task.generate(makeRandom());
  const root = $('tr-content');
  const hasChecks = (o.checks && o.checks.length) || o.decision !== undefined;
  root.innerHTML = `
    <div class="unit-head"><h2>${task.label}</h2><p>${task.group}</p></div>
    <article class="task tr-task">
      <div class="prompt"><p class="tr-label">Aufgabe</p>${o.prompt}</div>
      ${o.given ? `<div class="tr-given">${o.given}</div>` : ''}
      ${o.data || ''}
      <div class="actions">
        <button type="button" id="tr-new">Neue Aufgabe</button>
        <button type="button" class="secondary" id="tr-formula" aria-expanded="false">Formel anzeigen</button>
        ${(o.tables || []).map((k) => `<button type="button" class="secondary" data-table="${k}" aria-expanded="false">${TABLE_NAMES[k]}</button>`).join('')}
      </div>
      <div id="tr-formula-box" class="tr-box" hidden><p class="tr-label">Formel</p>${o.formula || ''}</div>
      <div id="tr-table-box" hidden></div>
      ${hasChecks ? `
      <form class="tr-check" id="tr-check" autocomplete="off">
        <p class="tr-label">Ihr Ergebnis <span class="small muted">(optional – zum Selbstprüfen)</span></p>
        <p class="small muted" style="margin:0 0 .5rem">Endergebnis auf 2 Nachkommastellen. Wie in der Prüfung gilt beides: exakt weiterrechnen oder Zwischenergebnisse auf 2 Nachkommastellen runden.</p>
        <div class="tr-fields">
          ${(o.checks || []).map((c, i) => `<label class="tr-field"><span>${c.label}</span><input type="text" inputmode="decimal" data-i="${i}"><span class="tr-mark" aria-live="polite"></span></label>`).join('')}
        </div>
        ${o.decision !== undefined ? `<fieldset class="tr-decision"><legend>Entscheidung</legend>
          <label><input type="radio" name="dec" value="1"> H<sub>0</sub> verwerfen</label>
          <label><input type="radio" name="dec" value="0"> H<sub>0</sub> beibehalten</label>
          <span class="tr-mark" id="dec-mark" aria-live="polite"></span></fieldset>` : ''}
        <div class="actions"><button type="submit" class="secondary">Ergebnis prüfen</button><span id="tr-check-msg" class="small"></span></div>
      </form>` : ''}
      <div class="actions"><button type="button" id="tr-solve">Lösungsweg anzeigen</button></div>
      <div id="tr-solution" hidden>
        <div class="tr-box"><p class="tr-label">Lösungsweg</p>${o.steps || ''}</div>
        <div class="tr-box tr-result"><p class="tr-label">Lösung</p>${o.solution}</div>
        ${o.plot ? `<div class="tr-box"><p class="tr-label">Grafische Darstellung</p><div class="tr-plots">${o.plot}</div></div>` : ''}
      </div>
    </article>`;

  $('tr-new').addEventListener('click', renderTask);
  const fBtn = $('tr-formula');
  fBtn.addEventListener('click', () => {
    const box = $('tr-formula-box'); box.hidden = !box.hidden;
    fBtn.setAttribute('aria-expanded', String(!box.hidden));
    fBtn.textContent = box.hidden ? 'Formel anzeigen' : 'Formel ausblenden';
  });
  root.querySelectorAll('[data-table]').forEach((b) => b.addEventListener('click', () => {
    const box = $('tr-table-box');
    const open = b.getAttribute('aria-expanded') === 'true';
    root.querySelectorAll('[data-table]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    if (open) { box.hidden = true; return; }
    box.innerHTML = distTable(b.dataset.table);
    box.hidden = false;
    b.setAttribute('aria-expanded', 'true');
  }));
  $('tr-solve').addEventListener('click', () => {
    $('tr-solution').hidden = false;
    $('tr-solve').hidden = true;
    $('tr-solution').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('tr-check')?.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = 0; let total = 0;
    root.querySelectorAll('.tr-field input').forEach((inp) => {
      const c = o.checks[Number(inp.dataset.i)];
      const mark = inp.parentElement.querySelector('.tr-mark');
      if (inp.value.trim() === '') { mark.textContent = ''; mark.className = 'tr-mark'; return; }
      total += 1;
      const v = parse(inp.value);
      const good = Number.isFinite(v) && [c.value, ...(c.alt || [])].some((t) => Math.abs(v - t) <= c.tol + 1e-9);
      if (good) ok += 1;
      mark.textContent = good ? '✓' : '✗';
      mark.className = `tr-mark ${good ? 'good' : 'bad'}`;
      mark.title = good ? 'stimmt' : 'stimmt noch nicht';
    });
    if (o.decision !== undefined) {
      const sel = root.querySelector('input[name="dec"]:checked');
      const mark = $('dec-mark');
      if (sel) {
        total += 1;
        const good = (sel.value === '1') === o.decision;
        if (good) ok += 1;
        mark.textContent = good ? '✓' : '✗';
        mark.className = `tr-mark ${good ? 'good' : 'bad'}`;
      }
    }
    $('tr-check-msg').textContent = total ? `${ok} von ${total} richtig.` : 'Bitte mindestens ein Feld ausfüllen.';
  });
}

renderNav();
renderTask();
