// Prüft alle Aufgabendateien und erzeugt testweise Varianten.
//
//   node tools/check-tasks.mjs            (im Projektordner; braucht nur Node ≥ 20)
//   node tools/check-tasks.mjs 200        (mehr Varianten je Aufgabe, Standard 30)
//
// Fehler (Exit-Code 1): kaputtes JSON, doppelte/ungültige IDs, unbekannte Kompetenz, fehlende Pools,
// unbekannte Generatoren/Rechenaufgaben/Module, falsche Anzahl richtiger Antworten, Varianten mit
// „undefined“/„NaN“ oder Abstürzen. Hinweise: Abweichungen von den Projektregeln (z. B. < 3 items).
// Die Darstellung im Browser ersetzt das nicht: geänderte Aufgaben zusätzlich lokal mit Code `test` ansehen.

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeRng } from '../assets/js/rng.js';
import { generators as base } from '../assets/js/generators.js';
import { qm2Generators } from '../assets/js/qm2-outputs.js';
import { TASKS as CALC } from '../assets/js/trainer/tasks.js';
import { makeRandom } from '../assets/js/trainer/stats.js';
import { MODULE_IDS } from '../assets/js/interactive.js';

const ROOT = fileURLToPath(new URL('../data/', import.meta.url));
const RUNS = Number(process.argv[2]) || 30;
const generators = { ...base, ...qm2Generators };
const TYPES = ['single', 'multiple', 'numeric', 'output', 'interactive', 'nv'];
const POOL_MODULES = ['value', 'apa'];          // interaktive Module, die einen R-Pool brauchen
const ID_RE = /^qm[12]\.e\d\d\.[a-z0-9_]+$/;     // muss auch zum Worker passen (a-z, 0-9, _ und .)

const errors = []; const warnings = [];
const err = (id, m) => errors.push(`${id}: ${m}`);
const warn = (id, m) => warnings.push(`${id}: ${m}`);
const load = (rel) => JSON.parse(readFileSync(ROOT + rel, 'utf8'));
const poolCache = new Map();
const pool = (rel) => { if (!poolCache.has(rel)) poolCache.set(rel, load(rel)); return poolCache.get(rel); };
const bad = (x) => /undefined|NaN|\[object Object\]/.test(JSON.stringify(x));

function checkOptions(id, type, opts, where = '') {
  if (!Array.isArray(opts) || opts.length < 2) return err(id, `${where}braucht mindestens 2 Antwortoptionen`);
  const right = opts.filter((o) => o.correct).length;
  if (!right) err(id, `${where}keine richtige Antwort`);
  if (type === 'single' && right !== 1) err(id, `${where}Single Choice braucht genau 1 richtige Antwort (hat ${right})`);
  opts.forEach((o, i) => {
    if (typeof o.text !== 'string' || !o.text.trim()) err(id, `${where}Option ${i + 1} ohne Text`);
    if (typeof o.explanation !== 'string' || !o.explanation.trim()) warn(id, `${where}Option ${i + 1} ohne Erklärung`);
  });
}

const catalog = load('catalog.json');
const ids = new Set(); let total = 0;
for (const [modId, mod] of Object.entries(catalog.modules)) {
  const comps = new Map((mod.competencies || []).map((c) => [c.id, c]));
  for (const u of mod.units) {
    if (!u.file) { if (mod.available) warn(`${modId} E${u.n}`, 'Einheit ohne Datei'); continue; }
    if (!existsSync(ROOT + u.file)) { err(`${modId} E${u.n}`, `Datei ${u.file} fehlt`); continue; }
    let unit; try { unit = load(u.file); } catch (e) { err(u.file, `kein gültiges JSON (${e.message})`); continue; }
    for (const t of unit.tasks) {
      total += 1; const id = t.id || `(ohne id in ${u.file})`;
      if (!ID_RE.test(t.id || '')) err(id, 'ungültige id (Format qm1.e01.name, nur a–z, 0–9, _)');
      else if (!t.id.startsWith(`${modId.toLowerCase()}.e${String(u.n).padStart(2, '0')}.`)) warn(id, `id passt nicht zu ${modId} Einheit ${u.n}`);
      if (ids.has(t.id)) err(id, 'id doppelt vergeben'); ids.add(t.id);
      if (!TYPES.includes(t.type)) err(id, `unbekannter Typ „${t.type}“`);
      if (!t.topic) warn(id, 'kein topic');
      const comp = comps.get(t.competency);
      if (!comp) err(id, `unbekannte competency „${t.competency}“ (siehe catalog.json)`);
      else if (!comp.units.includes(u.n)) warn(id, `competency „${t.competency}“ führt Einheit ${u.n} nicht in units`);
      if (t.pool && !existsSync(ROOT + t.pool)) { err(id, `Pool ${t.pool} fehlt`); continue; }
      if (t.pool) { const n = pool(t.pool).variants?.length || 0; if (n < 200) warn(id, `Pool hat nur ${n} Varianten (Ziel ≥ 200)`); }

      if (Array.isArray(t.items)) {
        if (t.items.length < 3) warn(id, `nur ${t.items.length} items (Ziel 3–6)`);
        t.items.forEach((it, i) => {
          if (!it.prompt) err(id, `item ${i + 1} ohne prompt`);
          if (['single', 'multiple', 'output'].includes(t.type)) checkOptions(id, t.type, it.options, `item ${i + 1}: `);
        });
      } else if (['single', 'multiple', 'output'].includes(t.type) && !t.generator) {
        checkOptions(id, t.type, t.options); warn(id, 'kein Themenpool (items/generator) – keine neue Variante nach „Lösung anzeigen“');
      }

      try {
        if (t.calc) {
          const def = CALC.find((c) => c.id === t.calc);
          if (!def) { err(id, `unbekannte Rechenaufgabe calc „${t.calc}“ (assets/js/trainer/tasks.js)`); continue; }
          for (let r = 0; r < RUNS; r++) {
            const o = def.generate(makeRandom(makeRng(r + 1).next)); const c = o.checks[t.check ?? 0];
            if (!c) { err(id, `check ${t.check} existiert nicht (nur ${o.checks.length} Prüffelder)`); break; }
            if (!Number.isFinite(c.value) || bad(o)) { err(id, `Variante ${r}: ungültiger Wert`); break; }
          }
        } else if (t.generator) {
          const g = generators[t.generator];
          if (!g) { err(id, `unbekannter generator „${t.generator}“`); continue; }
          const p = t.pool ? pool(t.pool) : null;
          for (let r = 0; r < RUNS; r++) {
            const s = g(makeRng(r * 7919 + 1), p, p ? r % p.variants.length : 0);
            if (!s?.prompt || bad(s)) { err(id, `Variante ${r}: leer oder „undefined/NaN“ im Text`); break; }
            if (['single', 'multiple', 'output'].includes(t.type)) checkOptions(id, t.type, s.options, `Variante ${r}: `);
            if (t.type === 'numeric' && !(s.answers || []).every(Number.isFinite)) { err(id, `Variante ${r}: keine gültige Lösung`); break; }
          }
        } else if (t.type === 'interactive') {
          if (!MODULE_IDS.includes(t.module)) err(id, `unbekanntes interaktives Modul „${t.module}“`);
          if (POOL_MODULES.includes(t.module) && !t.pool) err(id, `Modul ${t.module} braucht einen pool`);
        } else if (t.type === 'numeric' && !Array.isArray(t.items)) {
          warn(id, 'Rechenaufgabe ohne calc/generator');
        }
      } catch (e) { err(id, `Absturz beim Erzeugen: ${e.message}`); }
    }
  }
}

console.log(`${total} Aufgaben geprüft (${RUNS} Varianten je Generator).`);
if (warnings.length) console.log(`\nHinweise (${warnings.length}):\n  ${warnings.join('\n  ')}`);
if (errors.length) { console.log(`\nFEHLER (${errors.length}):\n  ${errors.join('\n  ')}`); process.exit(1); }
console.log('Keine Fehler.');
