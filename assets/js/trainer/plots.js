// Einfache SVG-Grafiken für die Lösungen im Statistiktrainer.
import { num } from './math.js';
import { pt, pchisq, pf } from './stats.js';

const W = 360; const H = 250; const P = { l: 42, r: 12, t: 22, b: 36 };

function frame(xmin, xmax, ymin, ymax) {
  const sx = (x) => P.l + ((x - xmin) / (xmax - xmin || 1)) * (W - P.l - P.r);
  const sy = (y) => H - P.b - ((y - ymin) / (ymax - ymin || 1)) * (H - P.t - P.b);
  return { sx, sy };
}
function ticks(min, max, n = 5) {
  const step = (max - min) / n;
  const mag = 10 ** Math.floor(Math.log10(step || 1));
  const nice = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= step) || step;
  const out = [];
  for (let v = Math.ceil(min / nice) * nice; v <= max + 1e-9; v += nice) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}
function axes(f, xmin, xmax, ymin, ymax, xl, yl, yTicks = true) {
  let g = `<line class="ax" x1="${P.l}" x2="${W - P.r}" y1="${f.sy(ymin)}" y2="${f.sy(ymin)}"/>`;
  g += `<line class="ax" x1="${P.l}" x2="${P.l}" y1="${f.sy(ymin)}" y2="${P.t}"/>`;
  for (const t of ticks(xmin, xmax)) g += `<text class="tk" x="${f.sx(t)}" y="${H - P.b + 15}" text-anchor="middle">${num(t, 2)}</text>`;
  if (yTicks) for (const t of ticks(ymin, ymax, 4)) g += `<text class="tk" x="${P.l - 5}" y="${f.sy(t) + 4}" text-anchor="end">${num(t, 2)}</text>`;
  g += `<text class="lb" x="${(P.l + W - P.r) / 2}" y="${H - 4}" text-anchor="middle">${xl}</text>`;
  if (yl) g += `<text class="lb" transform="translate(11 ${(P.t + H - P.b) / 2}) rotate(-90)" text-anchor="middle">${yl}</text>`;
  return g;
}
const svg = (inner, title) => `<svg class="tr-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${title ? `<text class="ttl" x="${W / 2}" y="14" text-anchor="middle">${title}</text>` : ''}${inner}</svg>`;

/** Streudiagramm, optional mit Regressionsgerade y = a + b·x */
export function scatter(x, y, line) {
  const pad = (a) => { const mn = Math.min(...a); const mx = Math.max(...a); const d = (mx - mn) * 0.08 || 1; return [mn - d, mx + d]; };
  const [x0, x1] = pad(x); const [y0, y1] = pad(y);
  const f = frame(x0, x1, y0, y1);
  let g = axes(f, x0, x1, y0, y1, 'X', 'Y');
  if (line) {
    const ya = line.a + line.b * x0; const yb = line.a + line.b * x1;
    g += `<clipPath id="cp"><rect x="${P.l}" y="${P.t}" width="${W - P.l - P.r}" height="${H - P.t - P.b}"/></clipPath>`;
    g += `<line class="fit" clip-path="url(#cp)" x1="${f.sx(x0)}" y1="${f.sy(ya)}" x2="${f.sx(x1)}" y2="${f.sy(yb)}"/>`;
  }
  x.forEach((v, i) => { g += `<circle class="pt" cx="${f.sx(v)}" cy="${f.sy(y[i])}" r="4"/>`; });
  return svg(g, 'Streudiagramm');
}

/**
 * Prüfverteilung mit Ablehnungsbereich und empirischem Wert.
 * kind: 't' | 'chi2' | 'F'; side: 'two' | 'right'
 */
export function testDistribution(kind, df, crit, emp, side = 'right') {
  const dens = (x, h = 1e-4) => {
    const cdf = kind === 't' ? (v) => pt(v, df) : kind === 'chi2' ? (v) => pchisq(v, df) : (v) => pf(v, df[0], df[1]);
    return (cdf(x + h) - cdf(x - h)) / (2 * h);
  };
  const lim = Math.max(Math.abs(emp), crit) * 1.25;
  const xmin = kind === 't' ? -Math.max(lim, 4) : 0;
  const xmax = kind === 't' ? Math.max(lim, 4) : Math.max(lim, crit * 1.6, kind === 'chi2' ? df * 2.2 : 4);
  const xs = Array.from({ length: 201 }, (_, i) => xmin + ((xmax - xmin) * i) / 200).map((x) => (x <= 0 && kind !== 't' ? 1e-3 : x));
  const ys = xs.map((x) => Math.min(dens(x), 3));
  const ymax = Math.max(...ys.filter(Number.isFinite)) * 1.1;
  const f = frame(xmin, xmax, 0, ymax);
  const path = xs.map((x, i) => `${i ? 'L' : 'M'}${f.sx(x).toFixed(1)},${f.sy(ys[i]).toFixed(1)}`).join(' ');
  const area = (a, b) => {
    const pts = xs.map((x, i) => [x, ys[i]]).filter(([x]) => x >= a && x <= b);
    if (!pts.length) return '';
    return `<path class="rej" d="M${f.sx(pts[0][0])},${f.sy(0)} ${pts.map(([x, y]) => `L${f.sx(x).toFixed(1)},${f.sy(y).toFixed(1)}`).join(' ')} L${f.sx(pts[pts.length - 1][0])},${f.sy(0)} Z"/>`;
  };
  let g = axes(f, xmin, xmax, 0, ymax, kind === 't' ? 't' : kind === 'chi2' ? 'χ²' : 'F', '', false);
  g += area(crit, xmax);
  if (side === 'two') g += area(xmin, -crit);
  g += `<path class="dens" d="${path}"/>`;
  const vline = (x, cls, label, dy) => `<line class="${cls}" x1="${f.sx(x)}" x2="${f.sx(x)}" y1="${f.sy(0)}" y2="${P.t + 6}"/><text class="tk ${cls}-t" x="${f.sx(x)}" y="${P.t + dy}" text-anchor="middle">${label}</text>`;
  g += vline(crit, 'crit', `krit ${num(crit, 2)}`, 2);
  if (side === 'two') g += vline(-crit, 'crit', `−${num(crit, 2)}`, 2);
  if (emp >= xmin && emp <= xmax) g += vline(emp, 'emp', `emp ${num(emp, 2)}`, 16);
  const name = kind === 't' ? `t-Verteilung (df = ${df})` : kind === 'chi2' ? `χ²-Verteilung (df = ${df})` : `F-Verteilung (df = ${df[0]}; ${df[1]})`;
  return svg(g, name);
}

/** Boxplot (vertikal) */
export function boxplot({ q1, md, q3, wl, wh, out }) {
  const all = [wl, wh, ...out];
  const lo = Math.min(...all); const hi = Math.max(...all); const d = (hi - lo) * 0.1 || 1;
  const f = frame(0, 1, lo - d, hi + d);
  let g = axes(f, 0, 1, lo - d, hi + d, '', 'X');
  g = g.replace(/<text class="tk"[^>]*text-anchor="middle">[^<]*<\/text>/g, '');
  const cx = f.sx(0.5); const w = 50;
  g += `<line class="wh" x1="${cx}" x2="${cx}" y1="${f.sy(wl)}" y2="${f.sy(q1)}"/><line class="wh" x1="${cx}" x2="${cx}" y1="${f.sy(q3)}" y2="${f.sy(wh)}"/>`;
  g += `<line class="wh" x1="${cx - w / 3}" x2="${cx + w / 3}" y1="${f.sy(wl)}" y2="${f.sy(wl)}"/><line class="wh" x1="${cx - w / 3}" x2="${cx + w / 3}" y1="${f.sy(wh)}" y2="${f.sy(wh)}"/>`;
  g += `<rect class="box" x="${cx - w}" width="${2 * w}" y="${f.sy(q3)}" height="${Math.max(1, f.sy(q1) - f.sy(q3))}"/>`;
  g += `<line class="md" x1="${cx - w}" x2="${cx + w}" y1="${f.sy(md)}" y2="${f.sy(md)}"/>`;
  out.forEach((o) => { g += `<circle class="pt" cx="${cx}" cy="${f.sy(o)}" r="3.5"/>`; });
  return svg(g, 'Boxplot');
}

/** Säulendiagramm der Häufigkeiten, hervorgehobene Kategorie */
export function bars(labels, counts, highlight) {
  const ymax = Math.max(...counts) + 1;
  const f = frame(0, labels.length, 0, ymax);
  let g = axes(f, 0, labels.length, 0, ymax, 'Ausprägung', 'Häufigkeit');
  g = g.replace(/<text class="tk"[^>]*text-anchor="middle">[^<]*<\/text>/g, '');
  const bw = (W - P.l - P.r) / labels.length;
  labels.forEach((l, i) => {
    const x = P.l + i * bw + bw * 0.15;
    g += `<rect class="${l === highlight ? 'bar hl' : 'bar'}" x="${x}" width="${bw * 0.7}" y="${f.sy(counts[i])}" height="${f.sy(0) - f.sy(counts[i])}"/>`;
    g += `<text class="tk" x="${x + bw * 0.35}" y="${H - P.b + 15}" text-anchor="middle">${num(l, 2)}</text>`;
  });
  return svg(g, 'Häufigkeiten');
}
