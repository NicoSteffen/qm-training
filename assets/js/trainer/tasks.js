// Aufgaben des Statistiktrainers (Port der Shiny-App legacy/Statistiktrainer/app.R).
// Rechenwege und Rundungsregeln (Zwischenergebnisse meist auf 2 Nachkommastellen) wie im Original.
//
// Jede Aufgabe: { id, label, group, generate(R) } -> {
//   prompt, data, given, formula, steps, solution   (HTML, Formeln als MathML)
//   checks: [{ label, value, tol }]                  Eingabefelder zum Selbstprüfen
//   decision: true|false                             H0 verwerfen? (nur Testaufgaben)
//   tables: ['z'|'t'|'chi2'|'F']                     Verteilungstabellen
//   plot                                             SVG
// }

import * as S from './stats.js';
import {
  num, mi, mo, mt, mn, row, frac, sqrt, sub, sup, subsup, bar, hat, tilde, par, sq, join, sp, M, m,
  XBAR, YBAR, S2, xi, SIGMA,
} from './math.js';
import { scatter, testDistribution, boxplot, bars } from './plots.js';

const { round: r } = S;
const r2 = (x) => r(x, 2);
const r3 = (x) => r(x, 3);
const r4 = (x) => r(x, 4);

/* ------------------------------------------------------------------ */
/* Daten                                                               */
/* ------------------------------------------------------------------ */
const SD_FACTORS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
const COHEN_D = Array.from({ length: 151 }, (_, i) => i / 100);

function baseParams(R) {
  const n = R.pick([10, 12]);
  const m1 = R.int(5, 20);
  const m2 = R.int(5, 20);
  const s1 = Math.max(1.5, m1 * R.pick(SD_FACTORS));
  const s2 = Math.max(1.5, m2 * R.pick(SD_FACTORS));
  return { n, m1, m2, s1, s2 };
}
const roundAll = (a) => a.map((v) => Math.round(v));
const hasSpread = (a) => new Set(a).size > 1;

function genX(R) {
  const p = baseParams(R);
  let x;
  do { x = roundAll(Array.from({ length: p.n }, () => R.normal(p.m1, p.s1))); } while (!hasSpread(x));
  return { ...p, x };
}
function genXY(R) {
  for (;;) {
    const p = baseParams(R);
    const rho = R.int(-90, 90) / 100;
    const z = Array.from({ length: p.n }, () => [R.normal(), R.normal()]);
    const x = roundAll(z.map(([a]) => p.m1 + p.s1 * a));
    const y = roundAll(z.map(([a, b]) => p.m2 + p.s2 * (rho * a + Math.sqrt(1 - rho * rho) * b)));
    if (hasSpread(x) && hasSpread(y) && Math.abs(S.cor(x, y)) < 0.98) return { ...p, x, y };
  }
}
function genGroups(R, k = 2, per) {
  for (;;) {
    const p = baseParams(R);
    const size = per || p.n / 2;
    const groups = Array.from({ length: k }, (_, i) => {
      const shift = i === 0 ? 0 : R.pick(COHEN_D) * p.s1;
      return roundAll(Array.from({ length: size }, () => R.normal(p.m1 + shift, p.s1)));
    });
    if (k === 2 && S.mean(groups[1]) > S.mean(groups[0])) groups.reverse();
    if (groups.every(hasSpread)) return { ...p, groups };
  }
}

/* ------------------------------------------------------------------ */
/* Darstellung                                                         */
/* ------------------------------------------------------------------ */
const P = (h) => `<p>${h}</p>`;

/** Querformat-Tabelle: Zeilen [Label, Werte…] */
function hTable(rows, caption = 'Daten') {
  return `<table class="data-table"><caption>${caption}</caption><tbody>${rows.map((rw) => `<tr><th scope="row">${rw[0]}</th>${rw.slice(1).map((v) => `<td>${typeof v === 'number' ? num(v, 4) : v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
/** Hochformat-Tabelle mit Kopfzeile */
function vTable(head, rows, caption = '') {
  return `<table class="data-table">${caption ? `<caption>${caption}</caption>` : ''}<thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((rw) => `<tr>${rw.map((v) => `<td>${typeof v === 'number' ? num(v, 4) : v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const ids = (n) => ['ID', ...Array.from({ length: n }, (_, i) => i + 1)];

function hyp(h0, h1) {
  return `<div class="hyp">${M(sub(mi('H'), mn(0)), mo(':'), h0)}${M(sub(mi('H'), mn(1)), mo(':'), h1)}</div>`;
}

function decide(stat, emp, crit, side, tail = '') {
  const e = side === 'two' ? Math.abs(emp) : emp;
  const lhs = side === 'two' ? `|${stat}<sub>emp</sub>| = ${num(e, 3)}` : `${stat}<sub>emp</sub> = ${num(e, 3)}`;
  const rej = e > crit;
  return {
    reject: rej,
    html: `<p>Da ${lhs} ${rej ? '&gt;' : '≤'} ${stat}<sub>krit</sub> = ${num(crit, 3)}, wird die H<sub>0</sub> ${rej ? 'verworfen' : 'beibehalten'}.${tail ? ` ${tail(rej)}` : ''}</p>`,
  };
}

/* Bausteine für Rechenwege */
const sumOf = (vals) => join(vals.map((v) => mn(v)));
function meanStep(x, sym = XBAR) {
  return M(sym, mo('='), frac(sumOf(x), mn(x.length)), mo('='), mn(r2(S.mean(x))));
}
function varStep(x, sym = S2) {
  const mbar = r2(S.mean(x));
  return M(sym, mo('='), frac(join(x.map((v) => sq(row(mn(v), mo('−'), mn(mbar))))), row(mn(x.length), mo('−'), mn(1))))
    + M(sym, mo('='), frac(join(x.map((v) => mn(r2((v - S.mean(x)) ** 2)))), mn(x.length - 1)), mo('='), mn(r2(S.variance(x))));
}
function sdStep(x, sym = mi('s')) {
  return M(sym, mo('='), sqrt(mn(r2(S.variance(x)))), mo('='), mn(r2(S.sd(x))));
}
function sortedStep(x) {
  return M(sub(mi('x'), mt('sortiert')), mo('='), [...x].sort((a, b) => a - b).map((v) => mn(v)).join(mo(';')));
}
/** Quartil nach Folienregel */
function quartile(xs, alpha) {
  const n = xs.length; const na = n * alpha;
  if (Number.isInteger(na)) return { value: (xs[na - 1] + xs[na]) / 2, l: na, integer: true };
  const l = Math.ceil(na); return { value: xs[l - 1], l, integer: false };
}
function quartileStep(xs, alpha) {
  const q = quartile(xs, alpha); const n = xs.length;
  const qs = sub(tilde(mi('x')), mn(alpha, 2));
  const a = M(mi('n'), mo('·'), mi('α'), mo('='), mn(n), mo('·'), mn(alpha, 2), mo('='), mn(n * alpha, 2),
    sp, mo('→'), sp, mt(q.integer ? 'ganze Zahl, l = ' : 'keine ganze Zahl, l = '), mn(q.l));
  const b = q.integer
    ? M(qs, mo('='), frac(row(sub(mi('x'), par(mn(q.l))), mo('+'), sub(mi('x'), par(mn(q.l + 1)))), mn(2)), mo('='),
      frac(row(mn(xs[q.l - 1]), mo('+'), mn(xs[q.l])), mn(2)), mo('='), mn(q.value))
    : M(qs, mo('='), sub(mi('x'), par(mn(q.l))), mo('='), mn(q.value));
  return { q: q.value, html: a + b };
}

// Folien („Prüfung: Hinweise zu Rechenaufgaben“): Endergebnis auf 2 Nachkommastellen; Zwischenergebnisse
// entweder exakt oder auf 2 Nachkommastellen gerundet – beides richtig. Die Lösungswege hier zeigen den
// gerundeten Weg; geprüft wird gegen beide Werte (value = gerundeter Weg, exact = exakter Weg).
/** Varianz mit auf 2 Nachkommastellen gerundetem Mittelwert (Rechenweg b der Folien) */
const varRounded = (x) => { const mb = r2(S.mean(x)); return r2(S.sum(x.map((v) => (v - mb) ** 2)) / (x.length - 1)); };
const tolAbs = (v, rel = 0.01, min = 0.015) => Math.max(min, Math.abs(v) * rel);
const chk = (label, value, tol, exact) => ({ label, value, tol: tol ?? tolAbs(value), alt: exact === undefined ? [] : [exact] });

/* ------------------------------------------------------------------ */
/* Formeln (wie im Original)                                            */
/* ------------------------------------------------------------------ */
const F = {
  mean: M(XBAR, mo('='), frac(row(SIGMA(), xi()), mi('n'))),
  var: M(S2, mo('='), frac(row(SIGMA(), sq(row(xi(), mo('−'), XBAR))), row(mi('n'), mo('−'), mn(1)))),
  sd: M(mi('s'), mo('='), sqrt(frac(row(SIGMA(), sq(row(xi(), mo('−'), XBAR))), row(mi('n'), mo('−'), mn(1))))),
  median: `${M(mi('Md'), mo('='), frac(row(sub(mi('x'), par(frac(mi('n'), mn(2)))), mo('+'), sub(mi('x'), par(row(frac(mi('n'), mn(2)), mo('+'), mn(1))))), mn(2)), sp, mt('falls n gerade'))}${M(mi('Md'), mo('='), sub(mi('x'), par(frac(row(mi('n'), mo('+'), mn(1)), mn(2)))), sp, mt('falls n ungerade'))}`,
  quart: `${M(sub(tilde(mi('x')), mi('α')), mo('='), frac(row(sub(mi('x'), par(mi('l'))), mo('+'), sub(mi('x'), par(row(mi('l'), mo('+'), mn(1))))), mn(2)), sp, mt('falls n·α ganzzahlig, l = n·α'))}${M(sub(tilde(mi('x')), mi('α')), mo('='), sub(mi('x'), par(mi('l'))), sp, mt('sonst; l = die auf n·α folgende ganze Zahl'))}`,
  z: M(sub(mi('z'), mi('i')), mo('='), frac(row(xi(), mo('−'), XBAR), mi('s'))),
};

/* ------------------------------------------------------------------ */
/* Aufgaben                                                             */
/* ------------------------------------------------------------------ */
const T = [];
const def = (group, id, label, generate) => T.push({ group, id, label, generate });

/* ---------- Deskriptive Statistik ---------- */
def('Deskriptive Statistik', 'xtable', 'Kreuztabelle', (R) => {
  const n = R.pick([10, 12]); const h = n / 2;
  const mk = () => { const a = Array(h).fill('X1'); R.sample([...Array(h).keys()], Math.round(h * R.int(1, 9) / 10)).forEach((i) => { a[i] = 'X2'; }); return a; };
  const A = mk(); const B = mk();
  const cnt = (g, v) => g.filter((x) => x === v).length;
  const c = { A1: cnt(A, 'X1'), A2: cnt(A, 'X2'), B1: cnt(B, 'X1'), B2: cnt(B, 'X2') };
  const sol = vTable(['', 'X1', 'X2', 'Σ'], [['A', c.A1, c.A2, h], ['B', c.B1, c.B2, h], ['Σ', c.A1 + c.B1, c.A2 + c.B2, n]]);
  return {
    prompt: P('Erstellen Sie eine Kreuztabelle von Variable X (Ausprägungen X<sub>1</sub> und X<sub>2</sub>) für die beiden Gruppen A und B.'),
    data: hTable([ids(n), ['X', ...A, ...B], ['Gruppe', ...Array(h).fill('A'), ...Array(h).fill('B')]]),
    steps: P('Zählen Sie für jede Kombination aus Gruppe und Ausprägung die Personen und ergänzen Sie die Randsummen (Σ).'),
    solution: sol,
    checks: [chk('A und X<sub>1</sub>', c.A1, 0), chk('A und X<sub>2</sub>', c.A2, 0), chk('B und X<sub>1</sub>', c.B1, 0), chk('B und X<sub>2</sub>', c.B2, 0)],
  };
});

def('Deskriptive Statistik', 'modalwert', 'Modalwert', (R) => {
  let d; let freq;
  do {
    d = genX(R);
    freq = new Map(); d.x.forEach((v) => freq.set(v, (freq.get(v) || 0) + 1));
  } while ([...freq.values()].filter((c) => c === Math.max(...freq.values())).length > 1);
  const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const mode = sorted[0][0];
  const byVal = [...freq.entries()].sort((a, b) => a[0] - b[0]);
  return {
    prompt: P('Bestimmen Sie den Modalwert (x<sub>mod</sub>) der Variable X.'),
    data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: P('Der Modalwert x<sub>mod</sub> ist der Wert mit der höchsten Häufigkeit in der Verteilung.'),
    steps: P(`Häufigkeiten: ${sorted.map(([v, c]) => `${num(v)} (${c}×)`).join(', ')}`),
    solution: M(sub(mi('x'), mt('mod')), mo('='), mn(mode)),
    checks: [chk(m(sub(mi('x'), mt('mod'))), mode, 0)],
    plot: bars(byVal.map(([v]) => v), byVal.map(([, c]) => c), mode),
  };
});

def('Deskriptive Statistik', 'mean', 'Mittelwert', (R) => {
  const d = genX(R);
  const v = r2(S.mean(d.x));
  return { prompt: P('Berechnen Sie den Mittelwert (x̄) der Variable X.'), data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: F.mean, steps: meanStep(d.x), solution: M(XBAR, mo('='), mn(v)), checks: [chk(m(XBAR), v)] };
});

def('Deskriptive Statistik', 'mean_freq', 'Mittelwert aus Häufigkeitstabelle', (R) => {
  const k = R.int(4, 6); const start = R.int(0, 3);
  const vals = Array.from({ length: k }, (_, i) => start + i);
  let f; do { f = vals.map(() => R.int(0, 9)); } while (S.sum(f) < 10 || S.sum(f) > 40);
  const n = S.sum(f); const tot = S.sum(vals.map((v, i) => v * f[i])); const v = r2(tot / n);
  const xp = sub(sup(mi('x'), mo('′')), mi('j'));
  return { prompt: P('Berechnen Sie den Mittelwert der Variable X auf Grundlage der Häufigkeitstabelle (x′<sub>j</sub> = Ausprägung, f<sub>j</sub> = absolute Häufigkeit).'),
    data: vTable(['x′<sub>j</sub>', ...vals.map(String)], [['f<sub>j</sub>', ...f]], 'Häufigkeitstabelle'),
    formula: M(XBAR, mo('='), frac(row(SIGMA(row(mi('j'), mo('='), mn(1)), mi('k')), xp, mo('·'), sub(mi('f'), mi('j'))), mi('n'))),
    steps: M(mi('n'), mo('='), sumOf(f), mo('='), mn(n)) + M(XBAR, mo('='), frac(join(vals.map((x, i) => row(mn(x), mo('·'), mn(f[i])))), mn(n)), mo('='), frac(mn(tot), mn(n)), mo('='), mn(v)),
    solution: M(XBAR, mo('='), mn(v)), checks: [chk(m(XBAR), v, 0.011)] };
});

def('Deskriptive Statistik', 'mean_pooled', 'Gemeinsamer Mittelwert mehrerer Gruppen', (R) => {
  const n1 = R.int(5, 40); const n2 = R.int(5, 40); const m1 = r2(5 + R.next() * 20); const m2 = r2(5 + R.next() * 20);
  const v = r2((n1 * m1 + n2 * m2) / (n1 + n2)); const XX = bar(bar(mi('x')));
  return { prompt: P(`Für dieselbe Variable liegen die Mittelwerte zweier Gruppen vor: Gruppe 1 mit n<sub>1</sub> = ${n1} und x̄<sub>1</sub> = ${num(m1)}, Gruppe 2 mit n<sub>2</sub> = ${n2} und x̄<sub>2</sub> = ${num(m2)}. Berechnen Sie den gemeinsamen Mittelwert.`),
    formula: M(XX, mo('='), frac(row(sub(mi('n'), mn(1)), mo('·'), sub(XBAR, mn(1)), mo('+'), sub(mi('n'), mn(2)), mo('·'), sub(XBAR, mn(2))), row(sub(mi('n'), mn(1)), mo('+'), sub(mi('n'), mn(2))))),
    steps: M(XX, mo('='), frac(row(mn(n1), mo('·'), mn(m1), mo('+'), mn(n2), mo('·'), mn(m2)), row(mn(n1), mo('+'), mn(n2))), mo('='), frac(mn(r2(n1 * m1 + n2 * m2)), mn(n1 + n2)), mo('='), mn(v)),
    solution: M(XX, mo('='), mn(v)) + P('Achtung: Der einfache Durchschnitt der beiden Mittelwerte wäre nur bei gleich großen Gruppen richtig.'),
    checks: [chk(m(XX), v, 0.011)] };
});

def('Deskriptive Statistik', 'median', 'Median', (R) => {
  const d = genX(R); const xs = [...d.x].sort((a, b) => a - b); const n = d.n;
  const md = S.median(d.x);
  const step = n % 2 === 0
    ? M(mi('Md'), mo('='), frac(row(sub(mi('x'), par(mn(n / 2))), mo('+'), sub(mi('x'), par(mn(n / 2 + 1)))), mn(2)), mo('='), frac(row(mn(xs[n / 2 - 1]), mo('+'), mn(xs[n / 2])), mn(2)), mo('='), mn(md))
    : M(mi('Md'), mo('='), sub(mi('x'), par(mn((n + 1) / 2))), mo('='), mn(md));
  return { prompt: P('Berechnen Sie den Median der Variable X.'), data: hTable([ids(n), ['X', ...d.x]]),
    formula: F.median, steps: sortedStep(d.x) + step, solution: M(mi('Md'), mo('='), mn(md)), checks: [chk('Md', md, 0.01)] };
});

def('Deskriptive Statistik', 'spannweite', 'Spannweite', (R) => {
  const d = genX(R); const mx = Math.max(...d.x); const mnv = Math.min(...d.x);
  return { prompt: P('Berechnen Sie die Spannweite (R) der Variable X.'), data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: M(mi('R'), mo('='), sub(mi('x'), mi('n')), mo('−'), sub(mi('x'), mn(1)), sp, mt('(sortierte Werte)')),
    steps: sortedStep(d.x) + M(mi('R'), mo('='), mn(mx), mo('−'), mn(mnv), mo('='), mn(mx - mnv)),
    solution: M(mi('R'), mo('='), mn(mx - mnv)), checks: [chk('R', mx - mnv, 0)] };
});

def('Deskriptive Statistik', 'var', 'Varianz', (R) => {
  const d = genX(R); const v = r2(S.variance(d.x));
  return { prompt: P('Berechnen Sie die Varianz (s²) der Variable X.'), data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: F.var, steps: meanStep(d.x) + varStep(d.x), solution: M(S2, mo('='), mn(v)), checks: [chk(m(S2), v, undefined, varRounded(d.x))] };
});

def('Deskriptive Statistik', 'sd', 'Standardabweichung', (R) => {
  const d = genX(R); const v = r2(S.sd(d.x));
  return { prompt: P('Berechnen Sie die Standardabweichung (s) der Variable X.'), data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: F.sd, steps: meanStep(d.x) + varStep(d.x) + sdStep(d.x), solution: M(mi('s'), mo('='), mn(v)), checks: [chk('s', v, undefined, r2(Math.sqrt(varRounded(d.x))))] };
});

def('Deskriptive Statistik', 'iqr', 'Quartilabstand', (R) => {
  const d = genX(R); const xs = [...d.x].sort((a, b) => a - b);
  const lo = quartileStep(xs, 0.25); const hi = quartileStep(xs, 0.75);
  const iqr = hi.q - lo.q;
  return { prompt: P('Berechnen Sie den Quartilabstand (q<sub>A</sub>) für die Variable X.'), data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: M(sub(mi('q'), mi('A')), mo('='), sub(tilde(mi('x')), mn('0,75')), mo('−'), sub(tilde(mi('x')), mn('0,25'))) + F.quart,
    steps: sortedStep(d.x) + P('<strong>Unteres Quartil (α = 0,25):</strong>') + lo.html + P('<strong>Oberes Quartil (α = 0,75):</strong>') + hi.html
      + M(sub(mi('q'), mi('A')), mo('='), sub(tilde(mi('x')), mn('0,75')), mo('−'), sub(tilde(mi('x')), mn('0,25')), mo('='), mn(hi.q), mo('−'), mn(lo.q), mo('='), mn(iqr)),
    solution: M(sub(mi('q'), mi('A')), mo('='), mn(iqr)), checks: [chk(m(sub(mi('q'), mi('A'))), iqr, 0.01)] };
});

def('Deskriptive Statistik', 'boxplot', 'Boxplot', (R) => {
  const d = genX(R); const xs = [...d.x].sort((a, b) => a - b); const n = d.n;
  const md = S.median(d.x);
  const lo = quartileStep(xs, 0.25); const hi = quartileStep(xs, 0.75);
  const iqr = hi.q - lo.q; const fl = lo.q - 1.5 * iqr; const fh = hi.q + 1.5 * iqr;
  const wl = Math.min(...xs.filter((v) => v >= fl)); const wh = Math.max(...xs.filter((v) => v <= fh));
  const out = xs.filter((v) => v < fl || v > fh);
  const Q = (a) => sub(tilde(mi('x')), mn(a));
  return {
    prompt: P('Berechnen Sie für die Variable X Median, unteres Quartil, oberes Quartil sowie die Whisker-Enden und stellen Sie die Verteilung als Boxplot dar.'),
    data: hTable([ids(n), ['X', ...d.x]]),
    formula: F.median + F.quart + P('Whisker: bis zum letzten Wert innerhalb von x̃<sub>0,25</sub> − 1,5 · IQR bzw. x̃<sub>0,75</sub> + 1,5 · IQR.'),
    steps: sortedStep(d.x) + M(Q('0,50'), mo('='), mn(md)) + P('<strong>Unteres Quartil:</strong>') + lo.html + P('<strong>Oberes Quartil:</strong>') + hi.html
      + M(mi('IQR'), mo('='), mn(hi.q), mo('−'), mn(lo.q), mo('='), mn(iqr))
      + M(mt('untere Grenze: '), mn(lo.q), mo('−'), mn(1.5 * iqr), mo('='), mn(fl), sp, mo('→'), sp, sub(mi('W'), mt('unten')), mo('='), mn(wl))
      + M(mt('obere Grenze: '), mn(hi.q), mo('+'), mn(1.5 * iqr), mo('='), mn(fh), sp, mo('→'), sp, sub(mi('W'), mt('oben')), mo('='), mn(wh))
      + (out.length ? P(`Ausreißer: ${out.map((v) => num(v)).join(', ')}`) : P('Keine Ausreißer.')),
    solution: M(Q('0,50'), mo('='), mn(md), mo(';'), sp, Q('0,25'), mo('='), mn(lo.q), mo(';'), sp, Q('0,75'), mo('='), mn(hi.q))
      + M(mi('IQR'), mo('='), mn(iqr), mo(';'), sp, sub(mi('W'), mt('unten')), mo('='), mn(wl), mo(';'), sp, sub(mi('W'), mt('oben')), mo('='), mn(wh)),
    checks: [chk('Median', md, 0.01), chk('unteres Quartil', lo.q, 0.01), chk('oberes Quartil', hi.q, 0.01), chk('unterer Whisker', wl, 0.01), chk('oberer Whisker', wh, 0.01)],
    plot: boxplot({ q1: lo.q, md, q3: hi.q, wl, wh, out }),
  };
});

def('Deskriptive Statistik', 'scale', 'z-Transformation', (R) => {
  const d = genX(R); const mb = r2(S.mean(d.x)); const s = r2(S.sd(d.x));
  const z = d.x.map((v) => r2((v - S.mean(d.x)) / S.sd(d.x)));
  return { prompt: P('Standardisieren Sie die Variable X (z-Transformation).'), data: hTable([ids(d.n), ['X', ...d.x]]),
    formula: F.z,
    steps: meanStep(d.x) + varStep(d.x) + sdStep(d.x)
      + M(sub(mi('z'), mn(1)), mo('='), frac(row(mn(d.x[0]), mo('−'), mn(mb)), mn(s)), mo('='), mn(z[0])) + P('… und entsprechend für alle weiteren Werte.'),
    solution: hTable([ids(d.n), ['X', ...d.x], ['z', ...z.map((v) => num(v))]], 'z-Werte'),
    checks: [chk(m(XBAR), mb), chk('s', s), chk(m(sub(mi('z'), mn(1))), z[0], 0.03)] };
});

/* ---------- Wahrscheinlichkeit & Verteilungen ---------- */
def('Wahrscheinlichkeit & Verteilungen', 'binom', 'Binomialverteilung', (R) => {
  const n = R.int(5, 10); const p = R.int(1, 9) / 10; const k = R.int(0, n);
  const bc = S.choose(n, k); const res = r4(S.dbinom(k, n, p));
  const P_ = (kk) => row(mi('P'), par(row(mi('X'), mo('='), mn(kk))));
  return {
    prompt: P(`Eine Zufallsvariable X ist binomialverteilt mit n = ${n} Versuchen und einer Erfolgswahrscheinlichkeit von p = ${num(p, 1)}. Berechnen Sie ${m(P_(k))}.`),
    formula: M(P_(mi('k')), mo('='), `<mrow><mo>(</mo><mfrac linethickness="0">${mi('n')}${mi('k')}</mfrac><mo>)</mo></mrow>`, mo('·'), sup(mi('p'), mi('k')), mo('·'), sup(par(row(mn(1), mo('−'), mi('p'))), row(mi('n'), mo('−'), mi('k')))),
    steps: M(`<mrow><mo>(</mo><mfrac linethickness="0">${mn(n)}${mn(k)}</mfrac><mo>)</mo></mrow>`, mo('='), frac(row(mn(n), mo('!')), row(mn(k), mo('!'), mo('·'), mn(n - k), mo('!'))), mo('='), mn(bc))
      + M(P_(k), mo('='), mn(bc), mo('·'), sup(mn(p, 1), mn(k)), mo('·'), sup(mn(r(1 - p, 1), 1), mn(n - k)))
      + M(P_(k), mo('='), mn(bc), mo('·'), mn(r4(p ** k), 4), mo('·'), mn(r4((1 - p) ** (n - k)), 4), mo('='), mn(res, 4)),
    solution: M(P_(k), mo('='), mn(res, 4)), checks: [chk(m(P_(k)), res, Math.max(0.0015, res * 0.01))] };
});

def('Wahrscheinlichkeit & Verteilungen', 'bernoulli', 'Bernoulliverteilung', (R) => {
  const p = R.int(1, 9) / 10; const k = R.int(0, 1); const res = r4(p ** k * (1 - p) ** (1 - k));
  const P_ = row(mi('P'), par(row(mi('X'), mo('='), mn(k))));
  return {
    prompt: P(`Eine Zufallsvariable X ist bernoulliverteilt mit einer Erfolgswahrscheinlichkeit von p = ${num(p, 1)}. Berechnen Sie ${m(P_)}. (Hinweis: Die Bernoulliverteilung ist ein Spezialfall der Binomialverteilung mit n = 1.)`),
    formula: M(mi('P'), par(row(mi('X'), mo('='), mi('k'))), mo('='), sup(mi('p'), mi('k')), mo('·'), sup(par(row(mn(1), mo('−'), mi('p'))), row(mn(1), mo('−'), mi('k')))),
    steps: M(P_, mo('='), sup(mn(p, 1), mn(k)), mo('·'), sup(mn(r(1 - p, 1), 1), mn(1 - k)), mo('='), mn(res, 4)),
    solution: M(P_, mo('='), mn(res, 4)), checks: [chk(m(P_), res, 0.001)] };
});

def('Wahrscheinlichkeit & Verteilungen', 'zdist', 'Standardnormalverteilung', (R) => {
  const d = genX(R); const pos = R.int(1, d.n); const lower = R.next() < 0.5;
  const z = r2((d.x[pos - 1] - S.mean(d.x)) / S.sd(d.x));
  const phi = r4(S.pnorm(z)); const res = lower ? phi : r4(1 - phi);
  const ord = ['erste', 'zweite', 'dritte', 'vierte', 'fünfte', 'sechste', 'siebte', 'achte', 'neunte', 'zehnte', 'elfte', 'zwölfte'][pos - 1];
  const Pexpr = row(mi('P'), par(row(mi('X'), mo(lower ? '≤' : '>'), xi(pos))));
  return {
    prompt: P(`Bestimmen Sie für die ${ord} Ausprägung der Variable X die Wahrscheinlichkeit, diesen oder einen ${lower ? 'kleineren' : 'größeren'} Wert zu erhalten. Die Wahrscheinlichkeit kann aus der z-Tabelle abgelesen werden.`),
    data: hTable([ids(d.n), ['X', ...d.x]]), formula: F.z,
    steps: meanStep(d.x) + varStep(d.x) + sdStep(d.x)
      + M(sub(mi('z'), mn(pos)), mo('='), frac(row(mn(d.x[pos - 1]), mo('−'), mn(r2(S.mean(d.x)))), mn(r2(S.sd(d.x)))), mo('='), mn(z))
      + (lower ? M(Pexpr, mo('='), mi('Φ'), par(mn(z)), mo('='), mn(res, 4))
        : M(Pexpr, mo('='), mn(1), mo('−'), mi('Φ'), par(mn(z)), mo('='), mn(1), mo('−'), mn(phi, 4), mo('='), mn(res, 4))),
    solution: M(sub(mi('z'), mn(pos)), mo('='), mn(z), sp, Pexpr, mo('='), mn(res, 4)),
    checks: [chk(m(sub(mi('z'), mn(pos))), z, 0.03), chk(m(Pexpr), res, 0.01)], tables: ['z'] };
});

def('Wahrscheinlichkeit & Verteilungen', 'zprob', 'Wahrscheinlichkeit bei Normalverteilung', (R) => {
  const mu = R.pick([20, 50, 100, 11, 30]); const sd0 = R.pick([2, 3, 4, 5, 10, 15]); const v2 = r2(sd0 * sd0 * (0.8 + R.next() * 0.4));
  const sdv = Math.sqrt(v2); const x = r2(mu + (R.next() - 0.5) * 4 * sdv); const lower = R.next() < 0.5;
  const z = r2((x - mu) / r2(sdv)); const phi = r4(S.pnorm(Math.abs(z))); const pz = z >= 0 ? phi : r4(1 - phi);
  const res = lower ? pz : r4(1 - pz);
  const PX = row(mi('P'), par(row(mi('Z'), mo(lower ? '≤' : '>'), mn(z))));
  return { prompt: P(`Eine normalverteilte Variable X hat den Mittelwert ${num(mu)} und die Varianz ${num(v2)}. Wie hoch ist die Wahrscheinlichkeit, dass X ${lower ? 'nicht mehr als' : 'mehr als'} ${num(x)} beträgt? (z auf 2 Nachkommastellen runden, dann in der z-Tabelle ablesen.)`),
    formula: M(mi('z'), mo('='), frac(row(mi('x'), mo('−'), XBAR), mi('s'))) + M(mi('Φ'), par(row(mo('−'), mi('z'))), mo('='), mn(1), mo('−'), mi('Φ'), par(mi('z'))),
    steps: M(mi('z'), mo('='), frac(row(mn(x), mo('−'), mn(mu)), sqrt(mn(v2))), mo('='), frac(mn(r2(x - mu)), mn(r2(sdv))), mo('='), mn(z))
      + (z < 0 ? M(mi('Φ'), par(mn(z)), mo('='), mn(1), mo('−'), mi('Φ'), par(mn(-z)), mo('='), mn(1), mo('−'), mn(phi, 4), mo('='), mn(pz, 4)) : M(mi('Φ'), par(mn(z)), mo('='), mn(pz, 4)))
      + (lower ? '' : M(PX, mo('='), mn(1), mo('−'), mn(pz, 4), mo('='), mn(res, 4))),
    solution: M(PX, mo('='), mn(res, 4)), checks: [chk('Wahrscheinlichkeit', res, 0.006)], tables: ['z'] };
});

def('Wahrscheinlichkeit & Verteilungen', 'binom_ev', 'Erwartungswert und Varianz der Binomialverteilung', (R) => {
  const n = R.int(5, 60); const p = R.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8]); const askVar = R.next() < 0.5;
  const E = r2(n * p); const V = r2(n * p * (1 - p));
  return { prompt: P(`Eine Zufallsvariable X ist binomialverteilt mit n = ${n} und p = ${num(p)}. Berechnen Sie ${askVar ? 'die Varianz σ²' : 'den Erwartungswert E[X]'}.`),
    formula: M(mi('E'), mo('['), mi('X'), mo(']'), mo('='), mi('n'), mi('p')) + M(sup(mi('σ'), mn(2)), mo('='), mi('n'), mi('p'), par(row(mn(1), mo('−'), mi('p')))),
    steps: askVar ? M(sup(mi('σ'), mn(2)), mo('='), mn(n), mo('·'), mn(p), mo('·'), mn(r2(1 - p)), mo('='), mn(V)) : M(mi('E'), mo('['), mi('X'), mo(']'), mo('='), mn(n), mo('·'), mn(p), mo('='), mn(E)),
    solution: askVar ? M(sup(mi('σ'), mn(2)), mo('='), mn(V)) : M(mi('E'), mo('['), mi('X'), mo(']'), mo('='), mn(E)),
    checks: [chk(askVar ? 'σ²' : 'E[X]', askVar ? V : E, 0.011)] };
});

def('Wahrscheinlichkeit & Verteilungen', 'laplace', 'Laplace-Wahrscheinlichkeit und Gegenereignis', (R) => {
  const N = R.pick([20, 25, 40, 50, 60, 80, 100, 120]); const a = R.int(2, Math.floor(N * 0.6)); const comp = R.next() < 0.5;
  const grp = R.pick([['Personen mit Angststörung', 'Ambulanz'], ['Personen mit Schlafstörung', 'Schlafstudie'], ['Personen mit Migräne', 'Patientengruppe'], ['Linkshänder:innen', 'Seminargruppe']]);
  const p = r4(a / N); const res = comp ? r4(1 - a / N) : p;
  return { prompt: P(`In einer ${grp[1]} mit N = ${N} Personen gibt es ${a} ${grp[0]}. Eine Person wird zufällig gezogen (jede Person mit gleicher Wahrscheinlichkeit). Wie groß ist die Wahrscheinlichkeit, dass die gezogene Person ${comp ? '<strong>nicht</strong> zu den ' + grp[0] + ' gehört' : 'zu den ' + grp[0] + ' gehört'}?`),
    formula: M(mi('P'), par(mi('A')), mo('='), frac(mt('Anzahl günstiger Ergebnisse'), mt('Anzahl möglicher Ergebnisse'))) + M(mi('P'), par(bar(mi('A'))), mo('='), mn(1), mo('−'), mi('P'), par(mi('A'))),
    steps: M(mi('P'), par(mi('A')), mo('='), frac(mn(a), mn(N)), mo('='), mn(p, 4)) + (comp ? M(mi('P'), par(bar(mi('A'))), mo('='), mn(1), mo('−'), mn(p, 4), mo('='), mn(res, 4)) : ''),
    solution: M(mi('P'), mo('='), mn(res, 4)), checks: [chk('P', res, 0.006)] };
});

/* ---------- Konfidenzintervalle ---------- */
def('Konfidenzintervalle', 'se', 'Standardfehler des Mittelwerts', (R) => {
  const sigma = R.pick([5, 8, 10, 12, 15, 20]); const n = R.pick([9, 16, 25, 36, 49, 64, 81, 100, 120, 234]);
  const v = r2(sigma / Math.sqrt(n));
  return { prompt: P(`Eine normalverteilte Variable hat in der Population die Standardabweichung σ = ${sigma}. Es werden Zufallsstichproben vom Umfang n = ${n} gezogen. Berechnen Sie den Standardfehler des Mittelwerts.`),
    formula: M(mi('SE'), mo('='), frac(mi('σ'), sqrt(mi('n')))),
    steps: M(mi('SE'), mo('='), frac(mn(sigma), sqrt(mn(n))), mo('='), frac(mn(sigma), mn(r2(Math.sqrt(n)))), mo('='), mn(v)),
    solution: M(mi('SE'), mo('='), mn(v)) + P('Je größer n, desto kleiner der Standardfehler (Konsistenz).'), checks: [chk('SE', v, 0.011)] };
});

function confint(R, known) {
  const d = genX(R); const n = d.n; const mb = r2(S.mean(d.x)); const s = r2(S.sd(d.x)); const sn = r2(Math.sqrt(n));
  const q = known ? 1.96 : r3(S.qt(0.975, n - 1));
  const half = r2((q * s) / sn); const lo = r2(mb - half); const hi = r2(mb + half);
  const qs = known ? sub(mi('z'), row(mn(1), mo('−'), frac(mi('α'), mn(2)))) : sub(mi('t'), row(mn(1), mo('−'), frac(mi('α'), mn(2))));
  return {
    prompt: P(`Berechnen Sie das 95%-Konfidenzintervall für den Mittelwert der Variable X. Die Populationsvarianz ist ${known ? 'bekannt' : 'unbekannt'}.`),
    data: hTable([ids(n), ['X', ...d.x]]),
    given: M(XBAR, mo('='), mn(mb), sp, known ? sup(mi('σ'), mn(2)) : S2, mo('='), mn(r2(S.variance(d.x))), sp, mi('α'), mo('='), mn('0,05')),
    formula: M(sub(mi('μ'), mn('1,2')), mo('='), XBAR, mo('±'), qs, mo('·'), frac(known ? mi('σ') : hat(mi('σ')), sqrt(mi('n'))), known ? '' : row(sp, mi('df'), mo('='), mi('n'), mo('−'), mn(1))),
    steps: (known ? '' : M(mi('df'), mo('='), mn(n), mo('−'), mn(1), mo('='), mn(n - 1)))
      + M(sub(mi('μ'), mn('1,2')), mo('='), mn(mb), mo('±'), mn(q, 3), mo('·'), frac(mn(s), mn(sn)), mo('='), mn(mb), mo('±'), mn(half))
      + M(sub(mi('μ'), mn(1)), mo('='), mn(lo), sp, sub(mi('μ'), mn(2)), mo('='), mn(hi)),
    solution: M(sub(mi('KI'), mn('95 %')), mo('='), mo('['), mn(lo), mo(';'), mn(hi), mo(']')),
    checks: [chk('untere Grenze', lo, 0.05), chk('obere Grenze', hi, 0.05)], tables: known ? [] : ['t'] };
}
def('Konfidenzintervalle', 'confint_mean_with_var', 'KI für Mittelwert, σ bekannt', (R) => confint(R, true));
def('Konfidenzintervalle', 'confint_mean_no_var', 'KI für Mittelwert, σ unbekannt', (R) => confint(R, false));

/* ---------- Zusammenhang ---------- */
const xyTable = (d) => hTable([ids(d.n), ['X', ...d.x], ['Y', ...d.y]]);
function covSteps(d) {
  const mx = r2(S.mean(d.x)); const my = r2(S.mean(d.y));
  const prods = d.x.map((v, i) => r2((v - S.mean(d.x)) * (d.y[i] - S.mean(d.y))));
  return meanStep(d.x) + meanStep(d.y, YBAR)
    + M(sub(mi('s'), mi('xy')), mo('='), frac(join(d.x.map((v, i) => row(par(row(mn(v), mo('−'), mn(mx))), mo('·'), par(row(mn(d.y[i]), mo('−'), mn(my)))))), row(mn(d.n), mo('−'), mn(1))))
    + M(sub(mi('s'), mi('xy')), mo('='), frac(join(prods.map((p) => mn(p))), mn(d.n - 1)), mo('='), frac(mn(r2(S.sum(d.x.map((v, i) => (v - S.mean(d.x)) * (d.y[i] - S.mean(d.y)))))), mn(d.n - 1)), mo('='), mn(r2(S.cov(d.x, d.y))));
}
const FCOV = M(sub(mi('s'), mi('xy')), mo('='), frac(row(SIGMA(), par(row(xi(), mo('−'), XBAR)), mo('·'), par(row(sub(mi('y'), mi('i')), mo('−'), YBAR))), row(mi('n'), mo('−'), mn(1))));

def('Zusammenhang', 'cov', 'Kovarianz', (R) => {
  const d = genXY(R); const v = r2(S.cov(d.x, d.y));
  return { prompt: P('Berechnen Sie die Kovarianz (s<sub>xy</sub>) zwischen X und Y.'), data: xyTable(d), formula: FCOV,
    steps: covSteps(d), solution: M(sub(mi('s'), mi('xy')), mo('='), mn(v)), checks: [chk(m(sub(mi('s'), mi('xy'))), v, tolAbs(v, 0.03, 0.05))], plot: scatter(d.x, d.y) };
});

function interpCor(rv) {
  const a = Math.abs(rv);
  const lbl = a < 0.1 ? 'einem vernachlässigbaren' : a < 0.3 ? 'einem schwachen' : a < 0.5 ? 'einem mittleren' : 'einem starken';
  return P(`<strong>Interpretation:</strong> Nach Cohen (1992) entspricht dies ${lbl} Zusammenhang.`);
}
def('Zusammenhang', 'cor_pearson', 'Pearson-Korrelation', (R) => {
  const d = genXY(R); const c = r2(S.cov(d.x, d.y)); const sx = r2(S.sd(d.x)); const sy = r2(S.sd(d.y)); const v = r2(S.cor(d.x, d.y));
  return { prompt: P('Berechnen Sie die Pearson-Korrelation (r) zwischen X und Y.'), data: xyTable(d),
    formula: M(mi('r'), mo('='), frac(sub(mi('s'), mi('xy')), row(sub(mi('s'), mi('x')), mo('·'), sub(mi('s'), mi('y'))))),
    steps: covSteps(d) + varStep(d.x, sup(sub(mi('s'), mi('x')), mn(2))) + M(sub(mi('s'), mi('x')), mo('='), mn(sx)) + varStep(d.y, sup(sub(mi('s'), mi('y')), mn(2))) + M(sub(mi('s'), mi('y')), mo('='), mn(sy))
      + M(mi('r'), mo('='), frac(mn(c), row(mn(sx), mo('·'), mn(sy))), mo('='), mn(v)),
    solution: M(mi('r'), mo('='), mn(v)) + interpCor(v), checks: [chk('r', v, 0.02)], plot: scatter(d.x, d.y) };
});

function genRanks(R) {
  for (;;) {
    const n = R.pick([10, 12]);
    const x = R.sample(Array.from({ length: n }, (_, i) => i + 1), n);
    const y = R.sample(Array.from({ length: n }, (_, i) => i + 1), n);
    const d2 = S.sum(x.map((v, i) => (v - y[i]) ** 2));
    const rs = r2(1 - (6 * d2) / (n * (n * n - 1)));
    if (Math.abs(rs) < 0.99) return { n, x, y, d2, rs };
  }
}
def('Zusammenhang', 'cor_spearman', 'Spearman-Korrelation', (R) => {
  const d = genRanks(R); const n = d.n; const q = r2((6 * d.d2) / (n * (n * n - 1)));
  return { prompt: P('Berechnen Sie die Spearman-Korrelation (r<sub>s</sub>) zwischen X und Y. Die Daten liegen bereits als Ränge vor.'),
    data: hTable([ids(n), ['X (Rang)', ...d.x], ['Y (Rang)', ...d.y]]),
    formula: M(sub(mi('r'), mi('s')), mo('='), mn(1), mo('−'), frac(row(mn(6), mo('·'), SIGMA(), sup(sub(mi('d'), mi('i')), mn(2))), row(mi('N'), mo('·'), par(row(sup(mi('N'), mn(2)), mo('−'), mn(1)))))),
    steps: M(SIGMA(), sup(sub(mi('d'), mi('i')), mn(2)), mo('='), join(d.x.map((v, i) => sq(row(mn(v), mo('−'), mn(d.y[i]))))), mo('='), mn(d.d2))
      + M(sub(mi('r'), mi('s')), mo('='), mn(1), mo('−'), frac(row(mn(6), mo('·'), mn(d.d2)), row(mn(n), mo('·'), par(row(mn(n * n), mo('−'), mn(1))))), mo('='), mn(1), mo('−'), frac(mn(6 * d.d2), mn(n * (n * n - 1))), mo('='), mn(1), mo('−'), mn(q), mo('='), mn(r2(1 - q))),
    solution: M(sub(mi('r'), mi('s')), mo('='), mn(r2(1 - q))) + interpCor(1 - q), checks: [chk(m(sub(mi('r'), mi('s'))), r2(1 - q), 0.02)] };
});

function corSig(R, spearman, twoSided) {
  let d; let rv; let n;
  if (spearman) { d = genRanks(R); rv = d.rs; n = d.n; } else { d = genXY(R); rv = r2(S.cor(d.x, d.y)); n = d.n; }
  const df = n - 2; const temp = r2((rv * Math.sqrt(df)) / Math.sqrt(1 - rv * rv));
  const crit = r3(S.qt(twoSided ? 0.975 : 0.95, df));
  const rs = spearman ? sub(mi('r'), mi('s')) : mi('r'); const rho = spearman ? sub(mi('ρ'), mi('s')) : mi('ρ');
  const dec = decide('t', temp, crit, twoSided ? 'two' : 'right');
  return {
    prompt: P(`Gegeben ist der folgende ${spearman ? 'Spearman' : 'Pearson'}-Korrelationskoeffizient sowie die zugehörigen Daten. Testen Sie ${twoSided ? 'zweiseitig, ob der Korrelationskoeffizient signifikant von 0 verschieden ist' : 'einseitig, ob der Korrelationskoeffizient signifikant größer als 0 ist'} (α = .05).`),
    data: spearman ? hTable([ids(n), ['X (Rang)', ...d.x], ['Y (Rang)', ...d.y]]) : xyTable(d),
    given: M(rs, mo('='), mn(rv), mo(','), sp, mi('N'), mo('='), mn(n)) + hyp(row(rho, mo(twoSided ? '=' : '≤'), mn(0)), row(rho, mo(twoSided ? '≠' : '>'), mn(0))),
    formula: M(mi('t'), mo('='), frac(row(rs, mo('·'), sqrt(row(mi('N'), mo('−'), mn(2)))), sqrt(row(mn(1), mo('−'), sup(rs, mn(2))))), mo(';'), sp, mi('df'), mo('='), mi('N'), mo('−'), mn(2)),
    steps: M(sub(mi('t'), mt('emp')), mo('='), frac(row(mn(rv), mo('·'), sqrt(mn(df))), sqrt(row(mn(1), mo('−'), sup(mn(rv), mn(2))))), mo('='), frac(mn(r3(rv * Math.sqrt(df)), 3), mn(r3(Math.sqrt(1 - rv * rv)), 3)), mo('='), mn(temp))
      + M(mi('df'), mo('='), mi('N'), mo('−'), mn(2), mo('='), mn(df)) + M(sub(mi('t'), mt('krit')), mo('='), mn(crit, 3)),
    solution: M(sub(mi('t'), mt('emp')), mo('='), mn(temp), mo(','), sp, mi('df'), mo('='), mn(df)) + dec.html,
    checks: [chk(m(sub(mi('t'), mt('emp'))), temp), chk(m(sub(mi('t'), mt('krit'))), crit, 0.01)],
    decision: dec.reject, tables: ['t'],
    plot: (spearman ? '' : scatter(d.x, d.y)) + testDistribution('t', df, crit, temp, twoSided ? 'two' : 'right'),
  };
}
def('Zusammenhang', 'cor_sig', 'Pearson-Korrelation (Signifikanztest, zweiseitig)', (R) => corSig(R, false, true));
def('Zusammenhang', 'cor_sig2', 'Pearson-Korrelation (Signifikanztest, einseitig)', (R) => corSig(R, false, false));
def('Zusammenhang', 'cor_sig_s', 'Spearman-Korrelation (Signifikanztest, zweiseitig)', (R) => corSig(R, true, true));
def('Zusammenhang', 'cor_sig_s2', 'Spearman-Korrelation (Signifikanztest, einseitig)', (R) => corSig(R, true, false));

/* ---------- t-Tests & Varianzen ---------- */
def('t-Tests & Varianzvergleich', 'levene', 'F-Test auf Varianzhomogenität (Levene-Test)', (R) => {
  const p = baseParams(R); const h = p.n / 2;
  let a; let b;
  do {
    const sA = Math.max(1, Math.round(p.m1 * R.pick([0.1, 0.2, 0.3, 0.4, 0.5])));
    const sB = Math.max(1, Math.round(p.m1 * R.pick([0.6, 0.8, 1.0, 1.2, 1.5])));
    a = roundAll(Array.from({ length: h }, () => R.normal(p.m1, sA)));
    b = roundAll(Array.from({ length: h }, () => R.normal(p.m1, sB)));
  } while (!hasSpread(a) || !hasSpread(b));
  const v1 = r2(S.variance(a)); const v2 = r2(S.variance(b));
  const big = v1 >= v2 ? 'A' : 'B'; const small = big === 'A' ? 'B' : 'A';
  const f = r2(Math.max(v1, v2) / Math.min(v1, v2)); const df1 = h - 1; const df2 = h - 1;
  const crit = r2(S.qf(0.975, df1, df2));
  const fExact = Math.max(S.variance(a), S.variance(b)) / Math.min(S.variance(a), S.variance(b));
  const dec = decide('F', f, crit, 'right', (rej) => (rej ? 'Die Varianzen unterscheiden sich signifikant.' : 'Die Varianzen unterscheiden sich nicht signifikant.'));
  return {
    prompt: P('Prüfen Sie mit dem F-Test (Levene-Test), ob sich die Varianzen der Gruppen A und B signifikant unterscheiden (α = .05). Achtung: Die größere Varianz steht im Zähler.'),
    data: hTable([ids(p.n), ['X', ...a, ...b], ['Gruppe', ...Array(h).fill('A'), ...Array(h).fill('B')]]),
    given: hyp(row(subsup(mi('σ'), mi('A'), mn(2)), mo('='), subsup(mi('σ'), mi('B'), mn(2))), row(subsup(mi('σ'), mi('A'), mn(2)), mo('≠'), subsup(mi('σ'), mi('B'), mn(2)))),
    formula: M(mi('F'), mo('='), frac(subsup(mi('s'), mt('max'), mn(2)), subsup(mi('s'), mt('min'), mn(2))), mo(','), sp, sub(mi('df'), mn(1)), mo('='), sub(mi('n'), mn(1)), mo('−'), mn(1), mo(','), sp, sub(mi('df'), mn(2)), mo('='), sub(mi('n'), mn(2)), mo('−'), mn(1)),
    steps: meanStep(a, sub(XBAR, mi('A'))) + varStep(a, subsup(mi('s'), mi('A'), mn(2))) + meanStep(b, sub(XBAR, mi('B'))) + varStep(b, subsup(mi('s'), mi('B'), mn(2)))
      + M(sub(mi('F'), mt('emp')), mo('='), frac(subsup(mi('s'), mi(big), mn(2)), subsup(mi('s'), mi(small), mn(2))), mo('='), frac(mn(Math.max(v1, v2)), mn(Math.min(v1, v2))), mo('='), mn(f))
      + M(sub(mi('df'), mn(1)), mo('='), mn(df1), mo(','), sp, sub(mi('df'), mn(2)), mo('='), mn(df2), sp, sub(mi('F'), row(mi('krit'), mo(';'), mn('1 − α/2'))), mo('='), mn(crit)),
    solution: M(sub(mi('F'), mt('emp')), mo('='), mn(f), mo(','), sp, sub(mi('F'), mt('krit')), mo('='), mn(crit)) + dec.html,
    checks: [chk(m(sub(mi('F'), mt('emp'))), f, undefined, fExact)], decision: dec.reject, tables: ['F'],
    plot: testDistribution('F', [df1, df2], crit, f, 'right'),
  };
});

function ttest1(R, two) {
  const d = genX(R); const n = d.n; const mu0 = Math.round(S.mean(d.x)) + R.int(-3, 3);
  const mb = r2(S.mean(d.x)); const s = r2(S.sd(d.x)); const se = r2(s / Math.sqrt(n)); const temp = r2((mb - mu0) / se);
  const df = n - 1; const crit = r3(S.qt(two ? 0.975 : 0.95, df));
  const pv = r3(two ? 2 * S.pt(-Math.abs(temp), df) : 1 - S.pt(temp, df));
  const dec = decide('t', temp, crit, two ? 'two' : 'right');
  const mu = mi('μ');
  return {
    prompt: P(`Berechnen Sie einen ${two ? 'zweiseitigen' : 'einseitigen'} Ein-Stichproben-t-Test für die Variable X gegen den Referenzwert μ<sub>0</sub> = ${mu0} (α = .05).`),
    data: hTable([ids(n), ['X', ...d.x]]),
    given: hyp(row(mu, mo(two ? '=' : '≤'), mn(mu0)), row(mu, mo(two ? '≠' : '>'), mn(mu0))),
    formula: M(mi('t'), mo('='), frac(row(XBAR, mo('−'), sub(mi('μ'), mn(0))), frac(mi('s'), sqrt(mi('n')))), mo(';'), sp, mi('df'), mo('='), mi('n'), mo('−'), mn(1)),
    steps: meanStep(d.x) + varStep(d.x) + sdStep(d.x)
      + M(sub(mi('t'), mt('emp')), mo('='), frac(row(mn(mb), mo('−'), mn(mu0)), frac(mn(s), sqrt(mn(n)))), mo('='), frac(mn(r2(mb - mu0)), mn(se)), mo('='), mn(temp))
      + M(mi('df'), mo('='), mn(df), sp, sub(mi('t'), mt('krit')), mo('='), mn(crit, 3)),
    solution: M(sub(mi('t'), mt('emp')), mo('='), mn(temp), mo(','), sp, mi('p'), mo('='), mn(pv, 3)) + dec.html,
    checks: [chk(m(sub(mi('t'), mt('emp'))), temp, undefined, (S.mean(d.x) - mu0) / (S.sd(d.x) / Math.sqrt(n))), chk(m(sub(mi('t'), mt('krit'))), crit, 0.01)],
    decision: dec.reject, tables: ['t'], plot: testDistribution('t', df, crit, temp, two ? 'two' : 'right'),
  };
}
def('t-Tests & Varianzvergleich', 't.test1', 'Ein-Stichproben-t-Test (zweiseitig)', (R) => ttest1(R, true));
def('t-Tests & Varianzvergleich', 't.test1_2', 'Ein-Stichproben-t-Test (einseitig)', (R) => ttest1(R, false));

function ttestInd(R, two) {
  const d = genGroups(R, 2); const [a, b] = d.groups; const n1 = a.length; const n2 = b.length;
  const ma = r2(S.mean(a)); const mb = r2(S.mean(b)); const va = r2(S.variance(a)); const vb = r2(S.variance(b));
  const sp2 = ((n1 - 1) * S.variance(a) + (n2 - 1) * S.variance(b)) / (n1 + n2 - 2);
  const temp = r2((S.mean(a) - S.mean(b)) / Math.sqrt(sp2 * (1 / n1 + 1 / n2)));
  const df = n1 + n2 - 2; const crit = r3(S.qt(two ? 0.975 : 0.95, df));
  const pv = r3(two ? 2 * S.pt(-Math.abs(temp), df) : 1 - S.pt(temp, df));
  const dec = decide('t', temp, crit, two ? 'two' : 'right');
  const muA = sub(mi('μ'), mi('A')); const muB = sub(mi('μ'), mi('B'));
  const inner = r2(((n1 - 1) * va + (n2 - 1) * vb) / (n1 + n2 - 2) * r2(1 / n1 + 1 / n2));
  const tRounded = r2(r2(ma - mb) / r2(Math.sqrt(inner)));
  return {
    prompt: P(`Berechnen Sie einen ${two ? 'zweiseitigen' : 'einseitigen'} unabhängigen t-Test für den Mittelwertsunterschied zwischen den Gruppen A und B (Varianzhomogenität darf angenommen werden, α = .05).`),
    data: hTable([ids(d.n), ['X', ...a, ...b], ['Gruppe', ...Array(n1).fill('A'), ...Array(n2).fill('B')]]),
    given: hyp(row(muA, mo('−'), muB, mo(two ? '=' : '≤'), mn(0)), row(muA, mo('−'), muB, mo(two ? '≠' : '>'), mn(0))),
    formula: M(mi('t'), mo('='), frac(row(sub(XBAR, mn(1)), mo('−'), sub(XBAR, mn(2))), sqrt(row(frac(row(par(row(sub(mi('n'), mn(1)), mo('−'), mn(1))), mo('·'), subsup(mi('σ'), mn(1), mn(2)), mo('+'), par(row(sub(mi('n'), mn(2)), mo('−'), mn(1))), mo('·'), subsup(mi('σ'), mn(2), mn(2))), row(par(row(sub(mi('n'), mn(1)), mo('−'), mn(1))), mo('+'), par(row(sub(mi('n'), mn(2)), mo('−'), mn(1))))), mo('·'), par(row(frac(mn(1), sub(mi('n'), mn(1))), mo('+'), frac(mn(1), sub(mi('n'), mn(2)))))))), mo(';'), sp, mi('df'), mo('='), sub(mi('n'), mn(1)), mo('+'), sub(mi('n'), mn(2)), mo('−'), mn(2)),
    steps: meanStep(a, sub(XBAR, mi('A'))) + meanStep(b, sub(XBAR, mi('B'))) + varStep(a, subsup(mi('σ'), mi('A'), mn(2))) + varStep(b, subsup(mi('σ'), mi('B'), mn(2)))
      + M(sub(mi('t'), mt('emp')), mo('='), frac(row(mn(ma), mo('−'), mn(mb)), sqrt(row(frac(row(mn(n1 - 1), mo('·'), mn(va), mo('+'), mn(n2 - 1), mo('·'), mn(vb)), mn(n1 + n2 - 2)), mo('·'), mn(r2(1 / n1 + 1 / n2))))), mo('='), frac(mn(r2(ma - mb)), sqrt(mn(inner))), mo('='), mn(tRounded))
      + M(mi('df'), mo('='), mn(df), sp, sub(mi('t'), mt('krit')), mo('='), mn(crit, 3)),
    solution: M(sub(mi('t'), mt('emp')), mo('='), mn(tRounded), mo(','), sp, mi('p'), mo('='), mn(pv, 3)) + dec.html,
    checks: [chk(m(sub(mi('t'), mt('emp'))), tRounded, undefined, temp), chk(m(sub(mi('t'), mt('krit'))), crit, 0.01)],
    decision: dec.reject, tables: ['t'], plot: testDistribution('t', df, crit, temp, two ? 'two' : 'right'),
  };
}
def('t-Tests & Varianzvergleich', 't.test', 'Unabhängiger t-Test (zweiseitig)', (R) => ttestInd(R, true));
def('t-Tests & Varianzvergleich', 't.test2', 'Unabhängiger t-Test (einseitig)', (R) => ttestInd(R, false));

function ttestDep(R, two) {
  let d; let diff;
  do { d = genGroups(R, 2); diff = d.groups[0].map((v, i) => v - d.groups[1][i]); } while (!hasSpread(diff));
  const [t0, t1] = d.groups; const n = t0.length;
  const md = r2(S.mean(diff)); const sdd = r2(S.sd(diff)); const sqn = r2(Math.sqrt(n)); const se = r2(sdd / sqn); const temp = r2(md / se);
  const df = n - 1; const crit = r3(S.qt(two ? 0.975 : 0.95, df));
  const pv = r3(two ? 2 * S.pt(-Math.abs(temp), df) : 1 - S.pt(temp, df));
  const dec = decide('t', temp, crit, two ? 'two' : 'right');
  const xd = sub(XBAR, mi('d')); const sxd = sub(hat(mi('σ')), sub(XBAR, mi('d')));
  return {
    prompt: P(`Berechnen Sie einen ${two ? 'zweiseitigen' : 'einseitigen'} abhängigen t-Test für den Mittelwertsunterschied zwischen den Messzeitpunkten t<sub>0</sub> (Prä) und t<sub>1</sub> (Post) (α = .05).`),
    data: vTable(['ID', 't<sub>0</sub>', 't<sub>1</sub>'], t0.map((v, i) => [i + 1, v, t1[i]]), 'Daten'),
    given: hyp(row(sub(mi('μ'), mi('d')), mo(two ? '=' : '≤'), mn(0)), row(sub(mi('μ'), mi('d')), mo(two ? '≠' : '>'), mn(0))),
    formula: M(mi('t'), mo('='), frac(xd, sxd)),
    steps: vTable(['ID', 't<sub>0</sub>', 't<sub>1</sub>', 'd = t<sub>0</sub> − t<sub>1</sub>'], t0.map((v, i) => [i + 1, v, t1[i], diff[i]]))
      + M(xd, mo('='), frac(sumOf(diff), mn(n)), mo('='), mn(md))
      + M(sxd, mo('='), frac(sqrt(frac(join(diff.map((v) => sq(row(mn(v), mo('−'), mn(md))))), row(mn(n), mo('−'), mn(1)))), sqrt(mn(n))), mo('='), frac(mn(sdd), mn(sqn)), mo('='), mn(se))
      + M(sub(mi('t'), mt('emp')), mo('='), frac(mn(md), mn(se)), mo('='), mn(temp)) + M(mi('df'), mo('='), mn(df), sp, sub(mi('t'), mt('krit')), mo('='), mn(crit, 3)),
    solution: M(sub(mi('t'), mt('emp')), mo('='), mn(temp), mo(','), sp, mi('p'), mo('='), mn(pv, 3)) + dec.html,
    checks: [chk(m(xd), md, 0.01), chk(m(sub(mi('t'), mt('emp'))), temp, undefined, S.mean(diff) / (S.sd(diff) / Math.sqrt(n)))],
    decision: dec.reject, tables: ['t'], plot: testDistribution('t', df, crit, temp, two ? 'two' : 'right'),
  };
}
def('t-Tests & Varianzvergleich', 'abh_t.test', 'Abhängiger t-Test (zweiseitig)', (R) => ttestDep(R, true));
def('t-Tests & Varianzvergleich', 'abh_t.test2', 'Abhängiger t-Test (einseitig)', (R) => ttestDep(R, false));

/* ---------- z-Test und Welch-Test (Folien Einheit 7 und 8) ---------- */
function ztest(R, two) {
  const sigma = R.pick([10, 12, 15]); const mu0 = R.pick([50, 100]); const n = R.pick([16, 25, 36, 49, 64, 81, 100, 108, 144]);
  const xb = r2(mu0 + (R.next() - 0.5) * sigma * 0.9);
  const zemp = r2((Math.sqrt(n) * (xb - mu0)) / sigma); const crit = two ? 1.96 : 1.65;
  const dec = decide('z', zemp, crit, two ? 'two' : 'right');
  const mu = mi('μ'); const m0 = sub(mi('μ'), mn(0));
  return {
    prompt: P(`Ein normierter Test hat in der Population den Mittelwert μ<sub>0</sub> = ${mu0} und die (bekannte) Standardabweichung σ = ${sigma}. Eine Stichprobe von n = ${n} Personen, die an einem Training teilgenommen hat, erzielt x̄ = ${num(xb)}. Prüfen Sie ${two ? 'zweiseitig, ob sich der Mittelwert vom Referenzwert unterscheidet' : 'einseitig, ob der Mittelwert über dem Referenzwert liegt'} (α = .05).`),
    given: hyp(row(mu, mo(two ? '=' : '≤'), m0), row(mu, mo(two ? '≠' : '>'), m0)),
    formula: M(sub(mi('z'), mt('emp')), mo('='), sqrt(mi('n')), mo('·'), frac(row(XBAR, mo('−'), m0), mi('σ'))),
    steps: M(sub(mi('z'), mt('emp')), mo('='), sqrt(mn(n)), mo('·'), frac(row(mn(xb), mo('−'), mn(mu0)), mn(sigma)), mo('='), mn(zemp))
      + M(sub(mi('z'), mt('krit')), mo('='), mn(crit), sp, mt(two ? '(z-Tabelle bei 0,975)' : '(z-Tabelle bei 0,95)')),
    solution: M(sub(mi('z'), mt('emp')), mo('='), mn(zemp), mo(','), sp, sub(mi('z'), mt('krit')), mo('='), mn(crit)) + dec.html,
    checks: [chk(m(sub(mi('z'), mt('emp'))), zemp, undefined, (Math.sqrt(n) * (xb - mu0)) / sigma), chk(m(sub(mi('z'), mt('krit'))), crit, 0.011)],
    decision: dec.reject, tables: ['z'],
  };
}
def('t-Tests & Varianzvergleich', 'ztest', 'Ein-Stichproben-z-Test (Gauß-Test, zweiseitig)', (R) => ztest(R, true));
def('t-Tests & Varianzvergleich', 'ztest2', 'Ein-Stichproben-z-Test (Gauß-Test, einseitig)', (R) => ztest(R, false));

def('t-Tests & Varianzvergleich', 'welch', "Welch's t-Test (zweiseitig)", (R) => {
  const n1 = R.int(8, 30); const n2 = R.int(8, 30);
  const m1 = r2(10 + R.next() * 10); const m2 = r2(m1 + (R.next() - 0.5) * 8);
  const v1 = r2(2 + R.next() * 10); const v2 = r2(v1 * (2 + R.next() * 3));
  const a = r2(v1 / n1); const b = r2(v2 / n2); const se = r2(Math.sqrt(a + b));
  const t = r2((m1 - m2) / se);
  const dfx = (a + b) ** 2 / (a ** 2 / (n1 - 1) + b ** 2 / (n2 - 1)); const df = Math.floor(dfx);
  const crit = r3(S.qt(0.975, df)); const dec = decide('t', t, crit, 'two');
  const tExact = (m1 - m2) / Math.sqrt(v1 / n1 + v2 / n2);
  const s1 = subsup(mi('s'), mn(1), mn(2)); const s2 = subsup(mi('s'), mn(2), mn(2));
  return {
    prompt: P(`Zwei unabhängige Gruppen werden verglichen; die Varianzen sind <strong>nicht homogen</strong>. Gruppe 1: n<sub>1</sub> = ${n1}, x̄<sub>1</sub> = ${num(m1)}, s²<sub>1</sub> = ${num(v1)}; Gruppe 2: n<sub>2</sub> = ${n2}, x̄<sub>2</sub> = ${num(m2)}, s²<sub>2</sub> = ${num(v2)}. Prüfen Sie zweiseitig mit dem Welch-Test (α = .05).`),
    given: hyp(row(sub(mi('μ'), mn(1)), mo('='), sub(mi('μ'), mn(2))), row(sub(mi('μ'), mn(1)), mo('≠'), sub(mi('μ'), mn(2)))),
    formula: M(sub(mi('t'), mt('Welch')), mo('='), frac(row(sub(XBAR, mn(1)), mo('−'), sub(XBAR, mn(2))), sqrt(row(frac(s1, sub(mi('n'), mn(1))), mo('+'), frac(s2, sub(mi('n'), mn(2)))))))
      + M(mi('df'), mo('='), frac(sup(par(row(frac(s1, sub(mi('n'), mn(1))), mo('+'), frac(s2, sub(mi('n'), mn(2))))), mn(2)), row(frac(sup(par(frac(s1, sub(mi('n'), mn(1)))), mn(2)), row(sub(mi('n'), mn(1)), mo('−'), mn(1))), mo('+'), frac(sup(par(frac(s2, sub(mi('n'), mn(2)))), mn(2)), row(sub(mi('n'), mn(2)), mo('−'), mn(1)))))) + P('Korrigierte df auf die nächste ganze Zahl <strong>abrunden</strong>.'),
    steps: M(frac(s1, sub(mi('n'), mn(1))), mo('='), frac(mn(v1), mn(n1)), mo('='), mn(a), mo(';'), sp, frac(s2, sub(mi('n'), mn(2))), mo('='), frac(mn(v2), mn(n2)), mo('='), mn(b))
      + M(sub(mi('t'), mt('Welch')), mo('='), frac(row(mn(m1), mo('−'), mn(m2)), sqrt(row(mn(a), mo('+'), mn(b)))), mo('='), frac(mn(r2(m1 - m2)), mn(se)), mo('='), mn(t))
      + M(mi('df'), mo('='), frac(sup(par(row(mn(a), mo('+'), mn(b))), mn(2)), row(frac(sup(mn(a), mn(2)), mn(n1 - 1)), mo('+'), frac(sup(mn(b), mn(2)), mn(n2 - 1)))), mo('='), mn(dfx), sp, mo('→'), sp, mi('df'), mo('='), mn(df))
      + M(sub(mi('t'), mt('krit')), mo('='), mn(crit, 3)),
    solution: M(sub(mi('t'), mt('emp')), mo('='), mn(t), mo(','), sp, mi('df'), mo('='), mn(df)) + dec.html,
    checks: [chk(m(sub(mi('t'), mt('Welch'))), t, undefined, tExact), chk('df (abgerundet)', df, 0.5)],
    decision: dec.reject, tables: ['t'], plot: testDistribution('t', df, crit, t, 'two'),
  };
});

/* ---------- ANOVA ---------- */
def('Varianzanalyse', 'oneway_anova', 'Einfaktorielle ANOVA', (R) => {
  const d = genGroups(R, 3, 4); const [a, b, c] = d.groups; const k = 4;
  const all = [...a, ...b, ...c]; const G = r2(S.mean(all));
  const ms = d.groups.map((g) => r2(S.mean(g))); const vs = d.groups.map((g) => r2(S.variance(g)));
  const res = r2((vs[0] + vs[1] + vs[2]) / 3);
  const sqd = ms.map((x) => r2((x - G) ** 2));
  const sys = r2((k * r2(ms.reduce((s, x) => s + (x - G) ** 2, 0))) / 2);
  const f = r2(sys / res); const df2 = 3 * (k - 1); const crit = r2(S.qf(0.95, 2, df2));
  const dec = decide('F', f, crit, 'right', (rej) => (rej ? 'Es besteht ein signifikanter Mittelwertsunterschied zwischen den Gruppen.' : 'Es besteht kein signifikanter Mittelwertsunterschied zwischen den Gruppen.'));
  const L = ['A', 'B', 'C'];
  return {
    prompt: P('Berechnen Sie eine einfaktorielle ANOVA für den Mittelwertsunterschied zwischen den Gruppen A, B und C (Varianzhomogenität darf angenommen werden, α = .05).'),
    data: hTable([ids(12), ['X', ...all], ['Gruppe', ...L.flatMap((l) => Array(k).fill(l))]]),
    given: hyp(row(sub(mi('μ'), mn(1)), mo('='), sub(mi('μ'), mn(2)), mo('='), sub(mi('μ'), mn(3))), row(mo('∃'), sp, mi('i'), mo(','), mi('j'), sp, mt('mit'), sp, sub(mi('μ'), mi('i')), mo('≠'), sub(mi('μ'), mi('j')))),
    formula: M(sub(mi('F'), par(row(sub(mi('df'), mn(1)), mo(','), sub(mi('df'), mn(2))))), mo('='), frac(subsup(mi('σ'), mt('Sys'), mn(2)), subsup(mi('σ'), mt('Res'), mn(2))), mo(';'), sp, sub(mi('df'), mn(1)), mo('='), mi('p'), mo('−'), mn(1), mo(';'), sp, sub(mi('df'), mn(2)), mo('='), mi('p'), mo('·'), par(row(mi('n'), mo('−'), mn(1)))),
    steps: d.groups.map((g, i) => meanStep(g, sub(XBAR, mi(L[i])))).join('') + M(bar(mi('G')), mo('='), frac(sumOf(all), mn(12)), mo('='), mn(G))
      + d.groups.map((g, i) => varStep(g, subsup(mi('s'), mi(L[i]), mn(2)))).join('')
      + M(subsup(hat(mi('σ')), mt('Res'), mn(2)), mo('='), frac(join(vs.map((v) => mn(v))), mn(3)), mo('='), mn(res))
      + M(subsup(hat(mi('σ')), mt('Sys'), mn(2)), mo('='), frac(row(mn(k), mo('·'), par(join(sqd.map((v) => mn(v))))), mn(2)), mo('='), mn(sys))
      + M(sub(mi('F'), mt('emp')), mo('='), frac(mn(sys), mn(res)), mo('='), mn(f))
      + M(sub(mi('df'), mn(1)), mo('='), mn(2), mo(','), sp, sub(mi('df'), mn(2)), mo('='), mn(3), mo('·'), par(row(mn(k), mo('−'), mn(1))), mo('='), mn(df2), sp, sub(mi('F'), mt('krit')), mo('='), mn(crit)),
    solution: M(sub(mi('F'), mt('emp')), mo('='), mn(f), mo(','), sp, sub(mi('F'), mt('krit')), mo('='), mn(crit)) + dec.html,
    checks: [chk(m(subsup(hat(mi('σ')), mt('Res'), mn(2))), res, tolAbs(res, 0.02, 0.05)), chk(m(subsup(hat(mi('σ')), mt('Sys'), mn(2))), sys, tolAbs(sys, 0.03, 0.1)), chk(m(sub(mi('F'), mt('emp'))), f, tolAbs(f, 0.03, 0.03))],
    decision: dec.reject, tables: ['F'], plot: testDistribution('F', [2, df2], crit, f, 'right'),
  };
});

def('Varianzanalyse', 'rm_anova', 'ANOVA mit Messwiederholung', (R) => {
  const p = baseParams(R); const nS = 6; const k = 3;
  let t0; let t1; let t2;
  do {
    const base = Array.from({ length: nS }, () => Math.round(R.normal(p.m1, p.s1)));
    const effs = Array.from({ length: 9 }, (_, i) => -p.s1 + (2 * p.s1 * i) / 8);
    const e1 = R.pick(effs); const e2 = R.pick(effs); const noise = p.s1 * 0.3;
    t0 = base.map((v) => Math.round(v + R.normal(0, noise)));
    t1 = base.map((v) => Math.round(v + e1 + R.normal(0, noise)));
    t2 = base.map((v) => Math.round(v + e2 + R.normal(0, noise)));
  } while (!hasSpread([...t0, ...t1, ...t2]));
  const all = [...t0, ...t1, ...t2]; const gm = r2(S.mean(all));
  const mt_ = [t0, t1, t2].map((t) => r2(S.mean(t)));
  const pm = t0.map((_, i) => r2((t0[i] + t1[i] + t2[i]) / 3));
  const sys = r2((nS * mt_.reduce((s, x) => s + (x - gm) ** 2, 0)) / (k - 1));
  let qs = 0; [t0, t1, t2].forEach((t, i) => t.forEach((v, j) => { qs += (v - (mt_[i] + pm[j] - gm)) ** 2; }));
  qs = r2(qs); const dfe = (k - 1) * (nS - 1); const res = r2(qs / dfe);
  const f = r2(sys / res); const crit = r2(S.qf(0.95, k - 1, dfe));
  const dec = decide('F', f, crit, 'right', (rej) => (rej ? 'Es besteht ein signifikanter Unterschied zwischen den Messzeitpunkten.' : 'Es besteht kein signifikanter Unterschied zwischen den Messzeitpunkten.'));
  const tt = (i) => sub(XBAR, sub(mi('t'), mn(i)));
  return {
    prompt: P('Berechnen Sie eine ANOVA mit Messwiederholung für den Mittelwertsunterschied zwischen den Messzeitpunkten t<sub>0</sub>, t<sub>1</sub> und t<sub>2</sub> (α = .05).'),
    data: vTable(['ID', 't<sub>0</sub>', 't<sub>1</sub>', 't<sub>2</sub>'], t0.map((v, i) => [i + 1, v, t1[i], t2[i]]), 'Daten'),
    given: hyp(row(sub(mi('μ'), sub(mi('t'), mn(0))), mo('='), sub(mi('μ'), sub(mi('t'), mn(1))), mo('='), sub(mi('μ'), sub(mi('t'), mn(2)))), row(mo('∃'), sp, mi('i'), mo(','), mi('j'), sp, mt('mit'), sp, sub(mi('μ'), mi('i')), mo('≠'), sub(mi('μ'), mi('j')))),
    formula: M(mi('F'), mo('='), frac(subsup(hat(mi('σ')), mi('A'), mn(2)), subsup(hat(mi('σ')), row(mi('A'), mo('×'), mi('Vpn')), mn(2))))
      + M(subsup(hat(mi('σ')), mi('A'), mn(2)), mo('='), frac(row(mi('n'), mo('·'), mo('∑'), sq(row(sub(bar(mi('A')), mi('i')), mo('−'), bar(mi('G'))))), row(mi('p'), mo('−'), mn(1))))
      + M(subsup(hat(mi('σ')), row(mi('A'), mo('×'), mi('Vpn')), mn(2)), mo('='), frac(row(mo('∑'), mo('∑'), sup(row(mo('['), sub(mi('x'), mi('im')), mo('−'), par(row(sub(bar(mi('A')), mi('i')), mo('+'), sub(bar(mi('P')), mi('m')), mo('−'), bar(mi('G')))), mo(']')), mn(2))), row(par(row(mi('p'), mo('−'), mn(1))), par(row(mi('n'), mo('−'), mn(1)))))),
    steps: [t0, t1, t2].map((t, i) => meanStep(t, tt(i))).join('') + M(bar(mi('G')), mo('='), frac(sumOf(all), mn(18)), mo('='), mn(gm))
      + M(sub(bar(mi('P')), mi('m')), mo(':'), sp, pm.map((v) => mn(v)).join(mo(';')))
      + M(subsup(hat(mi('σ')), mi('A'), mn(2)), mo('='), frac(row(mn(nS), mo('·'), par(join(mt_.map((x) => mn(r2((x - gm) ** 2)))))), mn(2)), mo('='), mn(sys))
      + M(subsup(hat(mi('σ')), row(mi('A'), mo('×'), mi('Vpn')), mn(2)), mo('='), frac(mn(qs), mn(dfe)), mo('='), mn(res))
      + M(sub(mi('F'), mt('emp')), mo('='), frac(mn(sys), mn(res)), mo('='), mn(f))
      + M(sub(mi('df'), mn(1)), mo('='), mn(2), mo(','), sp, sub(mi('df'), mn(2)), mo('='), mn(dfe), sp, sub(mi('F'), mt('krit')), mo('='), mn(crit)),
    solution: M(sub(mi('F'), mt('emp')), mo('='), mn(f), mo(','), sp, sub(mi('F'), mt('krit')), mo('='), mn(crit)) + dec.html,
    checks: [chk(m(subsup(hat(mi('σ')), mi('A'), mn(2))), sys, tolAbs(sys, 0.03, 0.1)), chk(m(sub(mi('F'), mt('emp'))), f, tolAbs(f, 0.04, 0.05))],
    decision: dec.reject, tables: ['F'], plot: testDistribution('F', [2, dfe], crit, f, 'right'),
  };
});

/* ---------- χ²-Tests ---------- */
const chiF = (obs, exp) => join(obs.map((o, i) => frac(sq(row(mn(o), mo('−'), mn(exp[i]))), mn(exp[i]))));
function chiResult(emp, df, tail) {
  const crit = r3(S.qchisq(0.95, df));
  const dec = decide('χ²', emp, crit, 'right', tail);
  return { crit, dec };
}
const C2 = sup(mi('χ'), mn(2));
const C2e = subsup(mi('χ'), mt('emp'), mn(2));
const C2k = subsup(mi('χ'), mt('krit'), mn(2));
const FCHI1 = M(C2, mo('='), SIGMA(row(mi('i'), mo('='), mn(1)), mi('k')), frac(sq(row(sub(mi('f'), mi('bi')), mo('−'), sub(mi('f'), mi('ei')))), sub(mi('f'), mi('ei'))), mo(','), sp, mi('df'), mo('='), mi('k'), mo('−'), mn(1));

def('χ²-Tests', 'chi2_df', 'Freiheitsgrade beim χ²-Test', (R) => {
  const twoD = R.next() < 0.6; const k = R.int(2, 8); const l = R.int(2, 6);
  const df = twoD ? (k - 1) * (l - 1) : k - 1;
  return { prompt: twoD ? P(`Für einen zweidimensionalen χ²-Test liegt eine Kreuztabelle mit k = ${k} Zeilen und l = ${l} Spalten vor. Wie viele Freiheitsgrade hat der Test?`)
      : P(`Ein eindimensionaler χ²-Test prüft die Verteilung einer Variable mit k = ${k} Kategorien. Wie viele Freiheitsgrade hat der Test?`),
    formula: twoD ? M(mi('df'), mo('='), par(row(mi('k'), mo('−'), mn(1))), mo('·'), par(row(mi('l'), mo('−'), mn(1)))) : M(mi('df'), mo('='), mi('k'), mo('−'), mn(1)),
    steps: twoD ? M(mi('df'), mo('='), par(row(mn(k), mo('−'), mn(1))), mo('·'), par(row(mn(l), mo('−'), mn(1))), mo('='), mn(df)) : M(mi('df'), mo('='), mn(k), mo('−'), mn(1), mo('='), mn(df)),
    solution: M(mi('df'), mo('='), mn(df)), checks: [chk('df', df, 0)] };
});

def('χ²-Tests', 'chi2_gleich', 'χ²-Anpassungstest (Gleichverteilung)', (R) => {
  const N = R.pick([20, 25, 30, 40, 50]); const k = R.int(3, 5);
  const obs = R.multinom(N, Array(k).fill(1 / k)); const e = N / k; const ev = Array(k).fill(r(e, 2));
  const emp = r2(S.sum(obs.map((o) => (o - e) ** 2 / e))); const df = k - 1;
  const { crit, dec } = chiResult(emp, df);
  return {
    prompt: P('Testen Sie, ob die Häufigkeitsverteilung der Variable X einer Gleichverteilung entspricht (α = .05).'),
    data: vTable(['Kategorie', 'Beobachtet', 'Erwartet'], obs.map((o, i) => [`K${i + 1}`, o, num(e, 1)]), 'Daten'),
    given: hyp(mt('Gleichverteilung'), mt('keine Gleichverteilung')), formula: FCHI1,
    steps: M(sub(mi('f'), mi('e')), mo('='), frac(mi('N'), mi('k')), mo('='), frac(mn(N), mn(k)), mo('='), mn(r2(e))) + M(C2, mo('='), chiF(obs, ev), mo('='), mn(emp))
      + M(mi('df'), mo('='), mn(k), mo('−'), mn(1), mo('='), mn(df), sp, C2k, mo('='), mn(crit, 3)),
    solution: M(C2e, mo('='), mn(emp), mo(','), sp, C2k, mo('='), mn(crit, 3)) + dec.html,
    checks: [chk(m(C2e), emp, tolAbs(emp, 0.02, 0.03))], decision: dec.reject, tables: ['chi2'], plot: testDistribution('chi2', df, crit, emp),
  };
});

def('χ²-Tests', 'chi2_verh', 'χ²-Anpassungstest (Verhältnis)', (R) => {
  const N = R.pick([20, 25, 30, 40, 50]);
  const probs = R.pick([[0.2, 0.8], [0.3, 0.7], [0.4, 0.6], [0.25, 0.75], [1 / 3, 2 / 3], [0.2, 0.3, 0.5], [0.25, 0.25, 0.5]]);
  const obs = R.multinom(N, probs); const k = obs.length;
  const ev = probs.map((p) => r2(N * p));
  const emp = r2(S.sum(obs.map((o, i) => (o - ev[i]) ** 2 / ev[i]))); const df = k - 1;
  const pct = probs.map((p) => `${Math.round(p * 100)} %`).join(' / ');
  const { crit, dec } = chiResult(emp, df);
  return {
    prompt: P(`Testen Sie, ob die Häufigkeitsverteilung der Variable X dem Verhältnis ${pct} entspricht (α = .05).`),
    data: vTable(['Kategorie', 'Beobachtet', 'Anteil'], obs.map((o, i) => [`K${i + 1}`, o, `${Math.round(probs[i] * 100)} %`]), 'Daten'),
    given: hyp(mt(`Verteilung entspricht dem Verhältnis ${pct}`), mt('Verteilung entspricht nicht dem Verhältnis')), formula: FCHI1,
    steps: ev.map((v, i) => M(sub(mi('f'), row(mi('e'), mn(i + 1))), mo('='), mn(N), mo('·'), mn(r4(probs[i]), 4), mo('='), mn(v))).join('') + M(C2, mo('='), chiF(obs, ev), mo('='), mn(emp))
      + M(mi('df'), mo('='), mn(k), mo('−'), mn(1), mo('='), mn(df), sp, C2k, mo('='), mn(crit, 3)),
    solution: M(C2e, mo('='), mn(emp), mo(','), sp, C2k, mo('='), mn(crit, 3)) + dec.html,
    checks: [chk(m(C2e), emp, tolAbs(emp, 0.02, 0.03))], decision: dec.reject, tables: ['chi2'], plot: testDistribution('chi2', df, crit, emp),
  };
});

def('χ²-Tests', 'chi2_2d', 'χ²-Unabhängigkeitstest', (R) => {
  const cols = R.int(2, 4);
  const obs = [0, 1].map(() => Array.from({ length: cols }, () => R.int(5, 20)));
  const rt = obs.map((rw) => S.sum(rw)); const ct = Array.from({ length: cols }, (_, j) => obs[0][j] + obs[1][j]); const N = S.sum(rt);
  const ex = obs.map((rw, i) => rw.map((_, j) => r2((rt[i] * ct[j]) / N)));
  const emp = r2(S.sum(obs.flatMap((rw, i) => rw.map((o, j) => (o - ex[i][j]) ** 2 / ex[i][j])))); const df = cols - 1;
  const { crit, dec } = chiResult(emp, df, (rej) => (rej ? 'X und Y sind abhängig.' : 'X und Y sind unabhängig.'));
  const K = Array.from({ length: cols }, (_, j) => `K${j + 1}`); const G = ['A', 'B'];
  return {
    prompt: P('Testen Sie, ob ein Zusammenhang zwischen den Variablen X (Gruppe A/B) und Y (Kategorien K) besteht (α = .05).'),
    data: vTable(['Gruppe', ...K], obs.map((rw, i) => [G[i], ...rw]), 'Beobachtete Häufigkeiten'),
    given: hyp(mt('X und Y sind unabhängig'), mt('X und Y sind abhängig')),
    formula: M(C2, mo('='), SIGMA(row(mi('i'), mo('='), mn(1)), mi('k')), SIGMA(row(mi('j'), mo('='), mn(1)), mi('l')), frac(sq(row(sub(mi('f'), mi('bij')), mo('−'), sub(mi('f'), mi('eij')))), sub(mi('f'), mi('eij'))), mo(','), sp, mi('df'), mo('='), par(row(mi('k'), mo('−'), mn(1))), mo('·'), par(row(mi('l'), mo('−'), mn(1)))),
    steps: vTable(['', ...K, 'Σ'], [...obs.map((rw, i) => [G[i], ...rw, rt[i]]), ['Σ', ...ct, N]], 'Randsummen')
      + obs.map((rw, i) => rw.map((_, j) => M(sub(mi('f'), row(mi('e'), mi(G[i]), mn(j + 1))), mo('='), frac(row(mn(rt[i]), mo('·'), mn(ct[j])), mn(N)), mo('='), mn(ex[i][j]))).join('')).join('')
      + M(C2, mo('='), chiF(obs.flat(), ex.flat()), mo('='), mn(emp))
      + M(mi('df'), mo('='), par(row(mn(2), mo('−'), mn(1))), mo('·'), par(row(mn(cols), mo('−'), mn(1))), mo('='), mn(df), sp, C2k, mo('='), mn(crit, 3)),
    solution: M(C2e, mo('='), mn(emp), mo(','), sp, C2k, mo('='), mn(crit, 3)) + dec.html,
    checks: [chk(m(C2e), emp, tolAbs(emp, 0.02, 0.03))], decision: dec.reject, tables: ['chi2'], plot: testDistribution('chi2', df, crit, emp),
  };
});

def('χ²-Tests', 'chi2_4feld', 'Vierfelder-χ²-Test', (R) => {
  const [a, b, c, d] = Array.from({ length: 4 }, () => R.int(5, 25)); const N = a + b + c + d;
  const ad = a * d - b * c; const den = (a + b) * (c + d) * (a + c) * (b + d); const emp = r2((N * ad * ad) / den);
  const { crit, dec } = chiResult(emp, 1, (rej) => (rej ? 'X und Y sind abhängig.' : 'X und Y sind unabhängig.'));
  return {
    prompt: P('Führen Sie einen Vierfelder-χ²-Test durch und testen Sie, ob ein Zusammenhang zwischen den Variablen X und Y besteht (α = .05).'),
    data: vTable(['Gruppe', 'K1', 'K2'], [['A', `${a} (a)`, `${b} (b)`], ['B', `${c} (c)`, `${d} (d)`]], 'Beobachtete Häufigkeiten'),
    given: hyp(mt('X und Y sind unabhängig'), mt('X und Y sind abhängig')),
    formula: M(C2, mo('='), frac(row(mi('N'), mo('·'), sq(row(mi('a'), mo('·'), mi('d'), mo('−'), mi('b'), mo('·'), mi('c')))), row(par(row(mi('a'), mo('+'), mi('b'))), par(row(mi('c'), mo('+'), mi('d'))), par(row(mi('a'), mo('+'), mi('c'))), par(row(mi('b'), mo('+'), mi('d'))))), mo(','), sp, mi('df'), mo('='), mn(1)),
    steps: M(C2, mo('='), frac(row(mn(N), mo('·'), sq(row(mn(a), mo('·'), mn(d), mo('−'), mn(b), mo('·'), mn(c)))), row(par(row(mn(a), mo('+'), mn(b))), par(row(mn(c), mo('+'), mn(d))), par(row(mn(a), mo('+'), mn(c))), par(row(mn(b), mo('+'), mn(d))))))
      + M(mo('='), frac(row(mn(N), mo('·'), sup(par(mn(ad)), mn(2))), mn(den)), mo('='), frac(mn(N * ad * ad), mn(den)), mo('='), mn(emp)) + M(mi('df'), mo('='), mn(1), sp, C2k, mo('='), mn(crit, 3)),
    solution: M(C2e, mo('='), mn(emp), mo(','), sp, C2k, mo('='), mn(crit, 3)) + dec.html,
    checks: [chk(m(C2e), emp, tolAbs(emp, 0.01, 0.01))], decision: dec.reject, tables: ['chi2'], plot: testDistribution('chi2', 1, crit, emp),
  };
});

/* ---------- Multiples Testen ---------- */
def('Multiples Testen', 'alpha_kumulierung', 'α-Fehler-Kumulierung', (R) => {
  const k = R.int(2, 20); const al = R.pick([0.05, 0.05, 0.01, 0.1]); const q = 1 - al; const res = r4(1 - q ** k);
  const Pm = row(mi('P'), par(mt('mind. 1 Fehler 1. Art')));
  return { prompt: P(`Eine Forscherin führt statt einem Test insgesamt k = ${k} unabhängige Tests durch, jeweils zum Signifikanzniveau α = ${num(al)}. Berechnen Sie die Wahrscheinlichkeit, mindestens einen Fehler 1. Art zu begehen.`),
    formula: M(sup(mi('α'), mo('′')), mo('='), mn(1), mo('−'), sup(par(row(mn(1), mo('−'), mi('α'))), mi('k'))),
    steps: M(Pm, mo('='), mn(1), mo('−'), sup(mn(q), mn(k)), mo('='), mn(1), mo('−'), mn(r4(q ** k), 4), mo('='), mn(res, 4)),
    solution: M(Pm, mo('='), mn(res, 4)), checks: [chk('Wahrscheinlichkeit', res, 0.002)] };
});
// Formel wie in den Folien (QM I, Einheit 7: „α-Fehler Adjustierung nach Bonferroni“).
def('Multiples Testen', 'bonferroni', 'α-Adjustierung nach Bonferroni', (R) => {
  const k = R.int(2, 20); const al = R.pick([0.05, 0.05, 0.01, 0.1]); const q = 1 - al; const inner = r4(q ** (1 / k)); const res = r4(1 - q ** (1 / k));
  const A = sub(mi('α'), mt('adj'));
  return { prompt: P(`Eine Forscherin führt insgesamt k = ${k} Tests zur Prüfung einer Hypothese durch. Berechnen Sie das adjustierte Signifikanzniveau α<sub>adj</sub> nach Bonferroni für α = ${num(al)} (Formel aus der Vorlesung).`),
    formula: M(A, mo('='), mn(1), mo('−'), sup(par(row(mn(1), mo('−'), mi('α'))), row(mn(1), mo('/'), mi('k')))),
    steps: M(A, mo('='), mn(1), mo('−'), sup(par(row(mn(1), mo('−'), mn(al))), row(mn(1), mo('/'), mn(k))), mo('='), mn(1), mo('−'), mn(inner, 4), mo('='), mn(res, 4)),
    solution: M(A, mo('='), mn(res, 4)) + P(`<span class="small muted">Zum Vergleich: Die vereinfachte Variante α / k ergäbe ${num(al / k, 4)}.</span>`),
    checks: [chk(m(A), res, 0.0006)] };
});
def('Multiples Testen', 'fdr', 'FDR-Korrektur (Benjamini-Hochberg)', (R) => {
  const k = R.int(2, 10); const p = Array.from({ length: k }, () => r3(0.001 + R.next() * 0.199)).sort((a, b) => a - b);
  const adj = p.map((v, i) => r4((v * k) / (i + 1))); const sig = adj.map((v) => v <= 0.05);
  const sigTxt = sig.some(Boolean) ? sig.map((s, i) => (s ? `T${i + 1}` : null)).filter(Boolean).join(', ') : 'keiner';
  return { prompt: P(`Bei k = ${k} Tests wurden die folgenden p-Werte beobachtet (bereits aufsteigend sortiert). Wenden Sie die Benjamini-Hochberg-Korrektur an (α = .05) und bestimmen Sie, welche Tests signifikant sind.`),
    data: hTable([['Test', ...p.map((_, i) => `T${i + 1}`)], ['p', ...p.map((v) => num(v, 3))]]),
    formula: M(subsup(mi('p'), par(mi('i')), mo('*')), mo('='), sub(mi('p'), par(mi('i'))), mo('·'), frac(mi('k'), mi('i')), mo(','), sp, mi('i'), mo('='), mn(1), mo(','), mo('…'), mo(','), mi('k')),
    steps: p.map((v, i) => M(subsup(mi('p'), par(mn(i + 1)), mo('*')), mo('='), mn(v, 3), mo('·'), frac(mn(k), mn(i + 1)), mo('='), mn(adj[i], 4), sp, mt(sig[i] ? '≤ 0,05 → signifikant' : '> 0,05 → nicht signifikant'))).join(''),
    solution: P(`Signifikante Tests (nach BH-Korrektur): <strong>${sigTxt}</strong>`),
    checks: [chk('Anzahl signifikanter Tests', sig.filter(Boolean).length, 0)] };
});

/* ---------- Effektstärken ---------- */
const effLabel = (v, cuts, nouns) => {
  const i = cuts.findIndex((c) => v < c);
  return ['einem vernachlässigbaren', 'einem kleinen', 'einem mittleren', 'einem großen'][i === -1 ? 3 : i] + (nouns || ' Effekt');
};
def('Effektstärken', 'cohend', "Cohen's d", (R) => {
  const d = genGroups(R, 2); const [a, b] = d.groups;
  const ma = r2(S.mean(a)); const mb = r2(S.mean(b)); const va = r2(S.variance(a)); const vb = r2(S.variance(b));
  const dv = r2((S.mean(a) - S.mean(b)) / Math.sqrt((S.variance(a) + S.variance(b)) / 2));
  return { prompt: P("Berechnen Sie Cohen's d für den Mittelwertsunterschied zwischen den Gruppen A und B."),
    data: hTable([ids(d.n), ['X', ...a, ...b], ['Gruppe', ...Array(a.length).fill('A'), ...Array(b.length).fill('B')]]),
    formula: M(mi('d'), mo('='), frac(row(sub(XBAR, mi('A')), mo('−'), sub(XBAR, mi('B'))), sqrt(frac(row(subsup(mi('s'), mi('A'), mn(2)), mo('+'), subsup(mi('s'), mi('B'), mn(2))), mn(2))))),
    steps: meanStep(a, sub(XBAR, mi('A'))) + meanStep(b, sub(XBAR, mi('B'))) + varStep(a, subsup(mi('s'), mi('A'), mn(2))) + varStep(b, subsup(mi('s'), mi('B'), mn(2)))
      + M(mi('d'), mo('='), frac(row(mn(ma), mo('−'), mn(mb)), sqrt(frac(row(mn(va), mo('+'), mn(vb)), mn(2)))), mo('='), mn(dv)),
    solution: M(mi('d'), mo('='), mn(dv)) + P(`<strong>Interpretation:</strong> Nach Cohen (1992) entspricht dies ${effLabel(Math.abs(dv), [0.2, 0.5, 0.8])}.`),
    checks: [chk('d', dv, 0.03)] };
});
function anovaResult(R) {
  const df1 = R.int(1, 4); const df2 = R.int(10, 60); const N = df1 + df2 + 1; const f = r2(1.5 + R.next() * 10.5);
  return { df1, df2, N, f, text: P(`Sie haben eine Varianzanalyse berechnet und erhalten folgendes Ergebnis: F(${df1}, ${df2}) = ${num(f)}, N = ${N}.`) };
}
def('Effektstärken', 'eta2', 'Effektstärke η²', (R) => {
  const a = anovaResult(R); const fs = r2((a.f * a.df1) / a.df2); const v = r2(fs / (1 + fs));
  const E = sup(mi('η'), mn(2)); const FS = subsup(mi('f'), mi('s'), mn(2));
  return { prompt: a.text + P('Berechnen Sie η² als Effektstärkemaß.'),
    formula: M(FS, mo('='), frac(row(mi('F'), mo('·'), sub(mi('df'), mt('Zähler'))), sub(mi('df'), mt('Nenner')))) + M(E, mo('='), frac(FS, row(mn(1), mo('+'), FS))),
    steps: M(FS, mo('='), frac(row(mn(a.f), mo('·'), mn(a.df1)), mn(a.df2)), mo('='), mn(fs)) + M(E, mo('='), frac(mn(fs), row(mn(1), mo('+'), mn(fs))), mo('='), mn(v)),
    solution: M(E, mo('='), mn(v)) + P(`<strong>Interpretation:</strong> Nach Cohen (1988) entspricht dies ${effLabel(v, [0.01, 0.06, 0.14])} (η² &lt; .01 vernachlässigbar, &lt; .06 klein, &lt; .14 mittel, ≥ .14 groß).`),
    checks: [chk('η²', v, 0.011, (a.df1 * a.f) / (a.df1 * a.f + a.df2))] };
});
def('Effektstärken', 'omega2', 'Effektstärke ω²', (R) => {
  const a = anovaResult(R); const f2 = r2(((a.f - 1) * a.df1) / a.N); const v = r2(f2 / (1 + f2));
  const O = sup(mi('ω'), mn(2)); const F2 = sup(mi('f'), mn(2));
  return { prompt: a.text + P('Berechnen Sie ω² als Effektstärkemaß.'),
    formula: M(F2, mo('='), frac(row(par(row(mi('F'), mo('−'), mn(1))), mo('·'), sub(mi('df'), mt('Zähler'))), mi('N'))) + M(O, mo('='), frac(F2, row(mn(1), mo('+'), F2))),
    steps: M(F2, mo('='), frac(row(par(row(mn(a.f), mo('−'), mn(1))), mo('·'), mn(a.df1)), mn(a.N)), mo('='), mn(f2)) + M(O, mo('='), frac(mn(f2), row(mn(1), mo('+'), mn(f2))), mo('='), mn(v)),
    solution: M(O, mo('='), mn(v)) + P(`<strong>Interpretation:</strong> Nach Cohen (1988) entspricht dies ${effLabel(v, [0.01, 0.06, 0.14])}.`),
    checks: [chk('ω²', v, 0.011, (a.df1 * (a.f - 1)) / (a.df1 * (a.f - 1) + a.N))] };
});
def('Effektstärken', 'cramersv', 'Effektstärke Cramérs Index (CI)', (R) => {
  const k = R.int(2, 4); const l = R.int(k, 5); const Rm = Math.min(k, l); const N = R.pick([30, 40, 50, 60, 80, 100]);
  const V0 = r2(0.05 + R.next() * 0.7); const chi = r2(V0 * V0 * N * (Rm - 1));
  const den = N * (Rm - 1); const inner = r2(chi / den); const v = r2(Math.sqrt(inner));
  const CI = mi('CI');
  return { prompt: P(`Sie haben einen zweidimensionalen χ²-Test für eine ${k} × ${l}-Kreuztabelle berechnet: χ² = ${num(chi)}, N = ${N}. Berechnen Sie Cramérs Index (CI) als Effektstärkemaß.`),
    formula: M(CI, mo('='), sqrt(frac(C2, row(mi('N'), mo('·'), par(row(mi('R'), mo('−'), mn(1))))))) + M(mi('R'), mo('='), mi('min'), par(row(mi('k'), mo(';'), mi('l')))),
    steps: M(mi('R'), mo('='), mi('min'), par(row(mn(k), mo(';'), mn(l))), mo('='), mn(Rm)) + M(CI, mo('='), sqrt(frac(mn(chi), row(mn(N), mo('·'), par(row(mn(Rm), mo('−'), mn(1)))))), mo('='), sqrt(mn(inner)), mo('='), mn(v)),
    solution: M(CI, mo('='), mn(v)) + P(`<strong>Interpretation:</strong> Wertebereich 0 (stochastische Unabhängigkeit) bis 1 (perfekter Zusammenhang); nach Cohen entspricht dies ${effLabel(v, [0.1, 0.3, 0.5])}.`),
    checks: [chk('CI', v, 0.011, Math.sqrt(chi / den))] };
});
// Phi-Koeffizient wie in den Folien (Einheit 10) direkt aus der Vierfeldertafel
def('Effektstärken', 'phi', 'Effektstärke φ (Phi-Koeffizient)', (R) => {
  const [a, b, c, d] = Array.from({ length: 4 }, () => R.int(5, 30));
  const num_ = a * d - b * c; const den = (a + b) * (c + d) * (a + c) * (b + d); const v = r2(num_ / Math.sqrt(den));
  return { prompt: P('Berechnen Sie für die folgende Vierfeldertafel den Phi-Koeffizienten φ (Korrelation zweier dichotomer Variablen).'),
    data: vTable(['', 'Y = 1', 'Y = 0'], [['X = 1', `${a} (a)`, `${b} (b)`], ['X = 0', `${c} (c)`, `${d} (d)`]], 'Vierfeldertafel'),
    formula: M(mi('φ'), mo('='), frac(row(mi('a'), mo('·'), mi('d'), mo('−'), mi('b'), mo('·'), mi('c')), sqrt(row(par(row(mi('a'), mo('+'), mi('b'))), mo('·'), par(row(mi('c'), mo('+'), mi('d'))), mo('·'), par(row(mi('a'), mo('+'), mi('c'))), mo('·'), par(row(mi('b'), mo('+'), mi('d'))))))),
    steps: M(mi('φ'), mo('='), frac(row(mn(a), mo('·'), mn(d), mo('−'), mn(b), mo('·'), mn(c)), sqrt(row(mn(a + b), mo('·'), mn(c + d), mo('·'), mn(a + c), mo('·'), mn(b + d)))), mo('='), frac(mn(num_), sqrt(mn(den))), mo('='), frac(mn(num_), mn(r2(Math.sqrt(den)))), mo('='), mn(v)),
    solution: M(mi('φ'), mo('='), mn(v)) + P(`<strong>Interpretation:</strong> φ wird wie eine Korrelation interpretiert; nach Cohen entspricht |φ| = ${num(Math.abs(v))} ${effLabel(Math.abs(v), [0.1, 0.3, 0.5])}.`),
    checks: [chk('φ', v, 0.011)] };
});
def('Effektstärken', 'w2', 'Effektstärke ŵ² (χ²-Test)', (R) => {
  const N = R.pick([50, 80, 100, 120, 150, 200, 300]); const chi = r2(1 + R.next() * 25); const v = r2(chi / N);
  const W = sup(hat(mi('w')), mn(2));
  return { prompt: P(`Ein χ²-Test ergab χ² = ${num(chi)} bei N = ${N}. Schätzen Sie die Effektstärke ŵ².`),
    formula: M(W, mo('='), frac(C2, mi('N'))),
    steps: M(W, mo('='), frac(mn(chi), mn(N)), mo('='), mn(v)),
    solution: M(W, mo('='), mn(v)) + P('Hinweis aus der Vorlesung: G*Power nutzt die unquadrierte Größe w.'),
    checks: [chk('ŵ²', v, 0.011, chi / N)] };
});
def('Effektstärken', 'd_aus_t', "Cohen's d aus der t-Statistik", (R) => {
  const df = R.int(10, 80); const t = r2(0.5 + R.next() * 4); const v = r2((2 * t) / Math.sqrt(df));
  return { prompt: P(`Ein unabhängiger t-Test ergab t(${df}) = ${num(t)}. Berechnen Sie Cohen's d aus der t-Statistik.`),
    formula: M(mi('d'), mo('='), frac(row(mn(2), mi('t')), sqrt(mi('df')))),
    steps: M(mi('d'), mo('='), frac(row(mn(2), mo('·'), mn(t)), sqrt(mn(df))), mo('='), frac(mn(r2(2 * t)), mn(r2(Math.sqrt(df)))), mo('='), mn(v)),
    solution: M(mi('d'), mo('='), mn(v)) + P(`<strong>Interpretation:</strong> Nach Cohen (1988) entspricht dies ${effLabel(Math.abs(v), [0.2, 0.5, 0.8])}.`),
    checks: [chk('d', v, 0.011, (2 * t) / Math.sqrt(df))] };
});

def('Effektstärken', 'r2', 'Aufgeklärte Varianz (Determinationskoeffizient)', (R) => {
  const rv = r2((R.int(5, 95) / 100) * (R.next() < 0.4 ? -1 : 1)); const v = r2(rv * rv);
  return { prompt: P(`Zwei Variablen korrelieren mit r = ${num(rv)}. Wie viel Varianz ist gemeinsam (aufgeklärt)? Geben Sie R² als Dezimalzahl an.`),
    formula: M(sup(mi('R'), mn(2)), mo('='), sup(mi('r'), mn(2))),
    steps: M(sup(mi('R'), mn(2)), mo('='), sup(par(mn(rv)), mn(2)), mo('='), mn(v)),
    solution: M(sup(mi('R'), mn(2)), mo('='), mn(v)) + P(`Das heißt: ${num(v * 100, 0)} % der Streuung sind durch die Beziehung der beiden Variablen erklärbar.`),
    checks: [chk('R²', v, 0.011, rv * rv)] };
});

/* ---------- Regression ---------- */
function lmFit(d) {
  const b = r2(S.cov(d.x, d.y) / S.variance(d.x));
  const a = r2(S.mean(d.y) - (S.cov(d.x, d.y) / S.variance(d.x)) * S.mean(d.x));
  return { a, b };
}
const plus = (b) => [mo(b < 0 ? '−' : '+'), mn(Math.abs(b))];   // „a − 1,61 · x“ statt „a + −1,61 · x“
const model = ({ a, b }) => M(hat(mi('y')), mo('='), mn(a), ...plus(b), mo('·'), mi('x'));

def('Regression', 'lm', 'Lineare Regression', (R) => {
  const d = genXY(R); const { a, b } = lmFit(d); const sxy = r2(S.cov(d.x, d.y)); const vx = r2(S.variance(d.x));
  return { prompt: P('Stellen Sie die Geradengleichung für den linearen Zusammenhang zwischen X und Y auf.'), data: xyTable(d),
    formula: M(sub(mi('y'), mi('i')), mo('='), mi('a'), mo('+'), mi('b'), mo('·'), xi()) + M(mi('b'), mo('='), frac(sub(mi('s'), mi('xy')), subsup(mi('s'), mi('x'), mn(2)))) + M(mi('a'), mo('='), YBAR, mo('−'), mi('b'), mo('·'), XBAR),
    steps: covSteps(d) + varStep(d.x, subsup(mi('s'), mi('x'), mn(2)))
      + M(mi('b'), mo('='), frac(mn(sxy), mn(vx)), mo('='), mn(b)) + M(mi('a'), mo('='), mn(r2(S.mean(d.y))), mo('−'), mn(b), mo('·'), mn(r2(S.mean(d.x))), mo('='), mn(a)),
    solution: M(sub(hat(mi('y')), mi('i')), mo('='), mn(a), ...plus(b), mo('·'), xi()),
    checks: [chk('a', a, tolAbs(a, 0.03, 0.1)), chk('b', b, tolAbs(b, 0.02, 0.02))], plot: scatter(d.x, d.y, { a, b }) };
});
def('Regression', 'lm_predict', 'Lineare Regression (Vorhersage)', (R) => {
  const d = genXY(R); const fit = lmFit(d); const xp = R.int(Math.min(...d.x), Math.max(...d.x));
  const bx = r2(fit.b * xp); const yh = r2(fit.a + fit.b * xp);
  return { prompt: P('Gegeben ist das folgende Regressionsmodell. Berechnen Sie den vorhergesagten Wert ŷ für den angegebenen Wert von x.'),
    given: model(fit) + M(mt('Vorherzusagender Wert: '), mi('x'), mo('='), mn(xp)), formula: M(hat(mi('y')), mo('='), mi('a'), mo('+'), mi('b'), mo('·'), mi('x')),
    steps: M(hat(mi('y')), mo('='), mn(fit.a), ...plus(fit.b), mo('·'), mn(xp), mo('='), mn(fit.a), ...plus(bx), mo('='), mn(yh)),
    solution: M(hat(mi('y')), mo('='), mn(yh)), checks: [chk('ŷ', yh, 0.02)], plot: scatter(d.x, d.y, fit) };
});
def('Regression', 'lm_std', 'Standardisierung des Regressionskoeffizienten', (R) => {
  const d = genXY(R); const fit = lmFit(d); const sx = r2(S.sd(d.x)); const sy = r2(S.sd(d.y)); const beta = r2((fit.b * sx) / sy);
  return { prompt: P('Gegeben ist das folgende Regressionsmodell sowie die zugehörigen Daten. Standardisieren Sie den Regressionskoeffizienten b.'),
    data: xyTable(d), given: model(fit), formula: M(mi('β'), mo('='), mi('b'), mo('·'), frac(sub(mi('s'), mi('x')), sub(mi('s'), mi('y')))),
    steps: meanStep(d.x) + varStep(d.x, subsup(mi('s'), mi('x'), mn(2))) + M(sub(mi('s'), mi('x')), mo('='), mn(sx)) + meanStep(d.y, YBAR) + varStep(d.y, subsup(mi('s'), mi('y'), mn(2))) + M(sub(mi('s'), mi('y')), mo('='), mn(sy))
      + M(mi('β'), mo('='), mn(fit.b), mo('·'), frac(mn(sx), mn(sy)), mo('='), mn(fit.b), mo('·'), mn(r2(sx / sy)), mo('='), mn(beta)),
    solution: M(mi('β'), mo('='), mn(beta)), checks: [chk('β', beta, 0.015, (S.cov(d.x, d.y) / S.variance(d.x)) * S.sd(d.x) / S.sd(d.y))], plot: scatter(d.x, d.y, fit) };
});
function lmSig(R, two) {
  const d = genXY(R); const n = d.n; const fit = lmFit(d); const sx = r2(S.sd(d.x)); const sy = r2(S.sd(d.y)); const df = n - 2;
  const num_ = r3(n * sy * sy - n * fit.b * fit.b * sx * sx); const sig = r3(Math.sqrt(num_ / df)); const sb = r3(sig / (sx * Math.sqrt(n)));
  const temp = r2(fit.b / sb); const crit = r3(S.qt(two ? 0.975 : 0.95, df));
  const dec = decide('t', temp, crit, two ? 'two' : 'right');
  const sh = sub(hat(mi('σ')), par(row(mi('y'), mo('|'), mi('x'))));
  return {
    prompt: P(`Gegeben ist das folgende Regressionsmodell sowie die zugehörigen Daten. Testen Sie ${two ? 'zweiseitig, ob der Regressionskoeffizient b signifikant von 0 verschieden ist' : 'einseitig, ob der Regressionskoeffizient b signifikant größer als 0 ist'} (α = .05).`),
    data: xyTable(d), given: model(fit) + hyp(row(mi('b'), mo(two ? '=' : '≤'), mn(0)), row(mi('b'), mo(two ? '≠' : '>'), mn(0))),
    formula: M(sh, mo('='), sqrt(frac(row(mi('n'), mo('·'), subsup(mi('s'), mi('y'), mn(2)), mo('−'), mi('n'), mo('·'), sup(mi('b'), mn(2)), mo('·'), subsup(mi('s'), mi('x'), mn(2))), row(mi('n'), mo('−'), mn(2)))))
      + M(sub(mi('s'), mi('b')), mo('='), frac(sh, row(sub(mi('s'), mi('x')), mo('·'), sqrt(mi('n'))))) + M(sub(mi('t'), mt('emp')), mo('='), frac(mi('b'), sub(mi('s'), mi('b'))), mo(','), sp, mi('df'), mo('='), mi('n'), mo('−'), mn(2)),
    steps: M(sub(mi('s'), mi('x')), mo('='), mn(sx), sp, sub(mi('s'), mi('y')), mo('='), mn(sy)) + P('(Berechnung von s<sub>x</sub> und s<sub>y</sub> wie bei der Standardabweichung.)')
      + M(sh, mo('='), sqrt(frac(row(mn(n), mo('·'), sup(mn(sy), mn(2)), mo('−'), mn(n), mo('·'), sup(mn(fit.b), mn(2)), mo('·'), sup(mn(sx), mn(2))), mn(df))), mo('='), sqrt(frac(mn(num_, 3), mn(df))), mo('='), mn(sig, 3))
      + M(sub(mi('s'), mi('b')), mo('='), frac(mn(sig, 3), row(mn(sx), mo('·'), sqrt(mn(n)))), mo('='), mn(sb, 3))
      + M(sub(mi('t'), mt('emp')), mo('='), frac(mn(fit.b), mn(sb, 3)), mo('='), mn(temp)) + M(mi('df'), mo('='), mn(df), sp, sub(mi('t'), mt('krit')), mo('='), mn(crit, 3)),
    solution: M(sub(mi('t'), mt('emp')), mo('='), mn(temp), mo(','), sp, mi('df'), mo('='), mn(df)) + dec.html,
    checks: [chk(m(sub(mi('s'), mi('b'))), sb, tolAbs(sb, 0.04, 0.01)), chk(m(sub(mi('t'), mt('emp'))), temp, tolAbs(temp, 0.04, 0.05))],
    decision: dec.reject, tables: ['t'], plot: scatter(d.x, d.y, fit) + testDistribution('t', df, crit, temp, two ? 'two' : 'right'),
  };
}
def('Regression', 'lm_sig', 'Signifikanztest Regressionskoeffizient (zweiseitig)', (R) => lmSig(R, true));
def('Regression', 'lm_sig2', 'Signifikanztest Regressionskoeffizient (einseitig)', (R) => lmSig(R, false));

/* ---------- QM II: weitere Rechenaufgaben (Folien Einheit 2, 5, 9, 11, 12) ---------- */
def('Varianzanalyse', 'hsd', 'Tukey HSD', (R) => {
  const [k, dfq, q] = R.pick([[3, 30, 3.49], [3, 40, 3.44], [3, 60, 3.4], [3, 120, 3.36], [4, 30, 3.85], [4, 40, 3.79], [4, 60, 3.74], [4, 120, 3.68]]);
  const n = R.int(12, 50); const v = r2(4 + R.next() * 40); const se = r2(Math.sqrt(r2(v / n))); const res = r2(q * se);
  const V = subsup(hat(mi('σ')), mt('innerhalb'), mn(2)); const Q = sub(mi('q'), mt('krit'));
  return { prompt: P(`Nach einer signifikanten ANOVA sollen r = ${k} Gruppen (je n = ${n} Personen) verglichen werden. Die Varianz innerhalb beträgt ${num(v)}, der kritische Wert q<sub>krit</sub> = ${num(q)}. Wie groß muss eine Mittelwertsdifferenz mindestens sein, damit sie signifikant ist?`),
    formula: M(mi('HSD'), mo('='), Q, mo('·'), sqrt(frac(V, mi('n')))),
    steps: M(mi('HSD'), mo('='), mn(q), mo('·'), sqrt(frac(mn(v), mn(n))), mo('='), mn(q), mo('·'), mn(se), mo('='), mn(res)),
    solution: M(mi('HSD'), mo('='), mn(res)), checks: [chk('HSD', res, 0.011, q * Math.sqrt(v / n))] };
});

def('Varianzanalyse', 'anova2_f', 'Zweifaktorielle ANOVA (F-Wert)', (R) => {
  const n = R.int(4, 12); const c = Array.from({ length: 4 }, () => R.int(10, 40)); const res = r2(8 + R.next() * 30); const [a, b, d, e] = c;
  const A = [(a + b) / 2, (d + e) / 2]; const B = [(a + d) / 2, (b + e) / 2]; const G = (a + b + d + e) / 4; const w = R.int(0, 2); const df = 4 * (n - 1);
  const name = ['Haupteffekt Medikament', 'Haupteffekt Dosis', 'Interaktion Medikament x Dosis'][w];
  const exp = [A[0] + B[0] - G, A[0] + B[1] - G, A[1] + B[0] - G, A[1] + B[1] - G];
  const ms = w < 2 ? n * 2 * (w ? B : A).reduce((t, x) => t + (x - G) ** 2, 0) : n * c.reduce((t, x, i) => t + (x - exp[i]) ** 2, 0);
  const f = ms / res; const crit = r2(S.qf(0.95, 1, df)); const dec = decide('F', r2(f), crit, 'right'); const V = sup(hat(mi('σ')), mn(2));
  const step = w < 2 ? M(V, mo('='), frac(row(mn(n), mo('·'), mn(2), mo('·'), par(join((w ? B : A).map((x) => sq(row(mn(x), mo('−'), mn(G))))))), mn(1)), mo('='), mn(r2(ms)))
    : M(mt('erwartet: '), exp.map((x) => mn(x)).join(mo(';'))) + M(V, mo('='), frac(row(mn(n), mo('·'), par(join(c.map((x, i) => sq(row(mn(x), mo('−'), mn(exp[i]))))))), mn(1)), mo('='), mn(r2(ms)));
  return { prompt: P(`In einer 2 x 2 ANOVA (je n = ${n} Personen pro Zelle) wurden diese Zellmittelwerte beobachtet. Die Residualvarianz beträgt ${num(res)}. Berechnen Sie den F-Wert für: <strong>${name}</strong>.`),
    data: vTable(['', 'Dosis niedrig', 'Dosis hoch', 'Mittelwert'], [['Placebo', a, b, A[0]], ['Verum', d, e, A[1]], ['Mittelwert', B[0], B[1], G]], 'Zellmittelwerte'),
    formula: w < 2 ? M(V, mo('='), frac(row(mo('∑'), mi('n'), mo('·'), mi('q'), mo('·'), sq(row(bar(mt('UV')), mo('−'), bar(mi('G'))))), row(mi('p'), mo('−'), mn(1)))) : M(mt('erwarteter Zellmittelwert = '), bar(sub(mt('UV'), mn(1))), mo('+'), bar(sub(mt('UV'), mn(2))), mo('−'), bar(mi('G'))),
    steps: step + M(mi('F'), mo('='), frac(mn(r2(ms)), mn(res)), mo('='), mn(r2(f))) + M(sub(mi('F'), mt('krit')), mo('='), mn(crit), sp, mt(`df = 1; ${df}`)),
    solution: M(mi('F'), mo('='), mn(r2(f))) + dec.html, checks: [chk('F', r2(f), undefined, f)], decision: dec.reject, tables: ['F'] };
});

def('Varianzanalyse', 'mixed_df', 'Freiheitsgrade im Mixed Design', (R) => {
  const p = R.int(2, 4); const q = R.int(2, 5); const n = R.int(8, 40); const w = R.pick([0, 1, 2]);
  const t = [['Haupteffekt Gruppe', 'p · (n − 1)', p * (n - 1), `${p} · (${n} − 1)`], ['Haupteffekt Zeit', 'p · (q − 1) · (n − 1)', p * (q - 1) * (n - 1), `${p} · (${q} − 1) · (${n} − 1)`], ['Interaktion Zeit x Gruppe', 'p · (q − 1) · (n − 1)', p * (q - 1) * (n - 1), `${p} · (${q} − 1) · (${n} − 1)`]][w];
  return { prompt: P(`In einem Mixed Design werden p = ${p} Gruppen mit je n = ${n} Personen zu q = ${q} Messzeitpunkten untersucht. Wie viele Nennerfreiheitsgrade hat der F-Test für: <strong>${t[0]}</strong>?`),
    formula: P(`df<sub>Nenner</sub> = ${t[1]}`), steps: P(`df<sub>Nenner</sub> = ${t[3]} = ${t[2]}`), solution: P(`df<sub>Nenner</sub> = <strong>${t[2]}</strong>`), checks: [chk('df Nenner', t[2], 0)] };
});

def('Logistische Regression', 'logist_p', 'Wahrscheinlichkeit aus der logistischen Regression', (R) => {
  const b = r2((0.15 + R.next() * 0.7) * (R.next() < 0.3 ? -1 : 1)); const x0 = R.int(4, 12); const a = r2(-b * x0 + (R.next() - 0.5)); const x = Math.max(1, x0 + R.int(-3, 3));
  const L = r2(a + b * x); const e = Math.exp(a + b * x); const res = r2(e / (1 + e)); const E = sup(mi('e'), row(mi('a'), mo('+'), mi('β'), mo('·'), mi('x')));
  const [uv, av] = R.pick([['Empathie', 'einen Behandlungserfolg'], ['Lernzeit', 'das Bestehen der Klausur'], ['Stress', 'einen Rückfall']]);
  return { prompt: P(`Eine logistische Regression sagt ${av} aus der Variable „${uv}“ vorher: a = ${num(a)}, β = ${num(b)}. Wie hoch ist die geschätzte Wahrscheinlichkeit für ${av} bei x = ${x}? (als Dezimalzahl)`),
    formula: M(mi('P'), mo('='), frac(E, row(mn(1), mo('+'), E))), steps: M(mi('a'), mo('+'), mi('β'), mo('·'), mi('x'), mo('='), mn(a), mo('+'), par(mn(b)), mo('·'), mn(x), mo('='), mn(L)) + M(mi('P'), mo('='), frac(sup(mi('e'), mn(L)), row(mn(1), mo('+'), sup(mi('e'), mn(L)))), mo('='), frac(mn(r2(e)), row(mn(1), mo('+'), mn(r2(e)))), mo('='), mn(res)),
    solution: M(mi('P'), mo('='), mn(res)), checks: [chk('P', res, 0.0101, e / (1 + e))] };
});

const ranksOf = (all) => { const o = [...all].sort((a, b) => a - b); return all.map((v) => o.indexOf(v) + 1); };
def('Robuste Tests', 'utest', 'Mann-Whitney U-Test', (R) => {
  const n1 = R.int(5, 8); const n2 = R.int(5, 8); const all = R.sample(Array.from({ length: 30 }, (_, i) => i + 1), n1 + n2); const rk = ranksOf(all);
  const T1 = S.sum(rk.slice(0, n1)); const U = n1 * n2 + (n1 * (n1 + 1)) / 2 - T1; const U2 = n1 * n2 - U;
  return { prompt: P(`Zwei Gruppen (A und B) werden auf einer Schmerzskala verglichen, die Daten sind nicht normalverteilt. Berechnen Sie den Wert <strong>U</strong> für Gruppe A.`),
    data: hTable([['Gruppe', ...Array(n1).fill('A'), ...Array(n2).fill('B')], ['Wert', ...all]]),
    formula: M(mi('U'), mo('='), sub(mi('n'), mn(1)), mo('·'), sub(mi('n'), mn(2)), mo('+'), frac(row(sub(mi('n'), mn(1)), mo('·'), par(row(sub(mi('n'), mn(1)), mo('+'), mn(1)))), mn(2)), mo('−'), sub(mi('T'), mn(1))) + P('T<sub>1</sub> = Summe der Ränge von Gruppe A in der gemeinsamen Rangreihe.'),
    steps: hTable([['Gruppe', ...Array(n1).fill('A'), ...Array(n2).fill('B')], ['Rang', ...rk]], 'Gemeinsame Rangreihe') + M(sub(mi('T'), mn(1)), mo('='), sumOf(rk.slice(0, n1)), mo('='), mn(T1))
      + M(mi('U'), mo('='), mn(n1), mo('·'), mn(n2), mo('+'), frac(row(mn(n1), mo('·'), mn(n1 + 1)), mn(2)), mo('−'), mn(T1), mo('='), mn(U)),
    solution: M(mi('U'), mo('='), mn(U)) + P(`(U′ = n<sub>1</sub> · n<sub>2</sub> − U = ${U2})`), checks: [chk('U', U, 0)] };
});
def('Robuste Tests', 'wilcoxon', 'Wilcoxon-Test', (R) => {
  const n = R.int(6, 9); const d = R.sample(Array.from({ length: 12 }, (_, i) => i + 1), n).map((v) => (R.next() < 0.28 ? -v : v)); if (d.every((v) => v > 0)) d[0] = -d[0];
  const pre = d.map(() => R.int(14, 25)); const post = pre.map((v, i) => v - d[i]); const rk = ranksOf(d.map(Math.abs)); const pos = S.sum(rk.filter((_, i) => d[i] > 0)); const neg = S.sum(rk.filter((_, i) => d[i] < 0)); const W = Math.min(pos, neg);
  return { prompt: P(`Bei ${n} Personen wurde die Belastung vor und nach einer Therapie gemessen. Berechnen Sie den Testwert <strong>W</strong> des Wilcoxon-Tests.`),
    data: hTable([ids(n), ['prä', ...pre], ['post', ...post]]), formula: P('Differenzen bilden, Beträge in eine Rangreihe bringen, Ränge positiver und negativer Differenzen getrennt summieren. <strong>W</strong> ist der kleinere Betrag der beiden Summen.'),
    steps: hTable([ids(n), ['Differenz', ...d], ['Rang', ...rk]], 'Differenzen und Ränge') + P(`Summe positiver Ränge: ${pos}; Summe negativer Ränge: −${neg}`),
    solution: M(mi('W'), mo('='), mn(W)), checks: [chk('W', W, 0)] };
});
def('Robuste Tests', 'kruskal', 'Kruskal-Wallis H-Test', (R) => {
  const n = R.int(4, 5); const N = 3 * n; const all = R.sample(Array.from({ length: 30 }, (_, i) => i + 1), N); const rk = ranksOf(all); const T3 = [0, 1, 2].map((g) => S.sum(rk.slice(g * n, (g + 1) * n)));
  const q = S.sum(T3.map((t) => (t * t) / n)); const h = (12 / (N * (N + 1))) * q - 3 * (N + 1); const hr = r2((12 / (N * (N + 1))) * r2(q) - 3 * (N + 1)); const crit = 5.991; const dec = decide('H', hr, crit, 'right'); const L = ['jung', 'mittel', 'alt'];
  return { prompt: P(`Verglichen wird die Prüfungsangst in drei Altersgruppen (je n = ${n}). Berechnen Sie die Teststatistik <strong>H</strong> des Kruskal-Wallis-Tests.`),
    data: hTable([['Alter', ...L.flatMap((l) => Array(n).fill(l))], ['Wert', ...all]]),
    formula: M(mi('H'), mo('='), frac(mn(12), row(mi('N'), mo('·'), par(row(mi('N'), mo('+'), mn(1))))), mo('·'), mo('∑'), frac(subsup(mi('T'), mi('i'), mn(2)), sub(mi('n'), mi('i'))), mo('−'), mn(3), mo('·'), par(row(mi('N'), mo('+'), mn(1)))),
    steps: hTable([['Alter', ...L.flatMap((l) => Array(n).fill(l))], ['Rang', ...rk]], 'Gemeinsame Rangreihe') + P(`Rangsummen: ${L.map((l, i) => `${l} ${T3[i]}`).join('; ')}`)
      + M(mo('∑'), frac(subsup(mi('T'), mi('i'), mn(2)), sub(mi('n'), mi('i'))), mo('='), join(T3.map((t) => frac(sup(mn(t), mn(2)), mn(n)))), mo('='), mn(r2(q)))
      + M(mi('H'), mo('='), frac(mn(12), row(mn(N), mo('·'), mn(N + 1))), mo('·'), mn(r2(q)), mo('−'), mn(3), mo('·'), mn(N + 1), mo('='), mn(hr)),
    solution: M(mi('H'), mo('='), mn(hr)) + dec.html + P('(df = p − 1 = 2)'), checks: [chk('H', hr, 0.0151, h)], decision: dec.reject, tables: ['chi2'] };
});

export const TASKS = T;
