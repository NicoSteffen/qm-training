// Verteilungstabellen (wie im alten Trainer), aus den Verteilungsfunktionen berechnet.
import { pnorm, qt, qchisq, qf } from './stats.js';
import { num } from './math.js';

const table = (head, rows, caption) => `<div class="dist-table"><table class="data-table"><caption>${caption}</caption>`
  + `<thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>`
  + `<tbody>${rows.map((r) => `<tr>${r.map((v, i) => (i === 0 ? `<th scope="row">${v}</th>` : `<td>${v}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

const cache = {};
export function distTable(kind) {
  if (cache[kind]) return cache[kind];
  let html = '';
  if (kind === 'z') {
    const cols = Array.from({ length: 10 }, (_, j) => j / 100);
    const rows = Array.from({ length: 31 }, (_, i) => i / 10).map((z) => [num(z, 1), ...cols.map((c) => num(pnorm(z + c), 4))]);
    html = table(['z', ...cols.map((c) => num(c, 2))], rows, 'Verteilungsfunktion der Standardnormalverteilung Φ(z)');
  } else if (kind === 't') {
    const ps = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 0.975, 0.99, 0.995, 0.9995];
    const dfs = [...Array.from({ length: 30 }, (_, i) => i + 1), 40, 60, 120];
    html = table(['df', ...ps.map((p) => num(p, 4))], dfs.map((df) => [df, ...ps.map((p) => num(qt(p, df), 3))]), 'Quantile der t-Verteilungen (Fläche links)');
  } else if (kind === 'chi2') {
    const ps = [0.75, 0.9, 0.95, 0.975, 0.99];
    html = table(['df', ...ps.map((p) => num(p, 3))], Array.from({ length: 20 }, (_, i) => i + 1).map((df) => [df, ...ps.map((p) => num(qchisq(p, df), 3))]), 'Quantile der χ²-Verteilung (Fläche links)');
  } else if (kind === 'F') {
    const ps = [0.9, 0.95, 0.975, 0.99];
    const rows = [];
    for (let d2 = 1; d2 <= 12; d2++) for (const p of ps) rows.push([`${d2}`, num(p, 3), ...Array.from({ length: 12 }, (_, i) => num(qf(p, i + 1, d2), 2))]);
    html = `<div class="dist-table"><table class="data-table"><caption>Quantile der F-Verteilungen (Fläche links)</caption><thead><tr><th scope="col">df<sub>2</sub> \\ df<sub>1</sub></th><th scope="col">Fläche</th>${Array.from({ length: 12 }, (_, i) => `<th scope="col">${i + 1}</th>`).join('')}</tr></thead><tbody>`
      + rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((v) => `<td>${v}</td>`).join('')}</tr>`).join('') + '</tbody></table></div>';
  }
  cache[kind] = html;
  return html;
}

export const TABLE_NAMES = { z: 'z-Tabelle', t: 't-Tabelle', chi2: 'χ²-Tabelle', F: 'F-Tabelle' };
