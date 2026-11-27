// Kleine MathML-Hilfen (MathML Core: Chrome/Edge ≥ 109, Firefox, Safari) – keine externe Bibliothek nötig.

/** Zahl deutsch: Dezimalkomma, höchstens d Nachkommastellen, echtes Minuszeichen */
export function num(x, d = 2) {
  const f = 10 ** d;
  const r = Math.round((x + Math.sign(x) * Number.EPSILON * Math.abs(x)) * f) / f;
  const s = Math.abs(r).toLocaleString('de-DE', { maximumFractionDigits: d, useGrouping: false });
  return (r < 0 ? '−' : '') + s;
}

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export const mi = (s) => `<mi>${esc(s)}</mi>`;
export const mo = (s) => `<mo>${esc(s)}</mo>`;
export const mt = (s) => `<mtext>${esc(s)}</mtext>`;
/** Zahl als MathML (negative Zahlen mit Minus-Operator) */
export const mn = (x, d = 2) => {
  const s = typeof x === 'number' ? num(x, d) : String(x);
  return s.startsWith('−') ? `<mrow><mo>−</mo><mn>${s.slice(1)}</mn></mrow>` : `<mn>${s}</mn>`;
};
export const row = (...p) => `<mrow>${p.join('')}</mrow>`;
export const frac = (a, b) => `<mfrac>${row(a)}${row(b)}</mfrac>`;
export const sqrt = (a) => `<msqrt>${a}</msqrt>`;
export const sub = (a, b) => `<msub>${row(a)}${row(b)}</msub>`;
export const sup = (a, b) => `<msup>${row(a)}${row(b)}</msup>`;
export const subsup = (a, b, c) => `<msubsup>${row(a)}${row(b)}${row(c)}</msubsup>`;
export const bar = (a) => `<mover accent="true">${row(a)}<mo>‾</mo></mover>`;
export const hat = (a) => `<mover accent="true">${row(a)}<mo>^</mo></mover>`;
export const tilde = (a) => `<mover accent="true">${row(a)}<mo>~</mo></mover>`;
export const par = (a) => row(mo('('), a, mo(')'));
export const sq = (a) => sup(par(a), mn(2));
export const sigma = (lo, hi) => `<munderover><mo>∑</mo>${row(lo)}${row(hi)}</munderover>`;
export const SIGMA = (lo = row(mi('i'), mo('='), mn(1)), hi = mi('n')) => sigma(lo, hi);
export const eq = (...parts) => parts.join(mo('='));
export const join = (arr, op = '+') => arr.join(mo(op));
export const sp = '<mspace width="1em"></mspace>';

/** Block-Formel */
export const M = (...parts) => `<math display="block">${row(...parts)}</math>`;
/** Inline-Formel */
export const m = (...parts) => `<math>${row(...parts)}</math>`;

// Häufige Symbole
export const XBAR = bar(mi('x'));
export const YBAR = bar(mi('y'));
export const S2 = sup(mi('s'), mn(2));
export const xi = (i = 'i') => sub(mi('x'), typeof i === 'number' ? mn(i) : mi(i));
export const xsub = (s) => sub(mi('x'), s);
