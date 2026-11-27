// Statistik-Hilfsfunktionen für den Statistiktrainer (ohne externe Bibliotheken).
// Verteilungsfunktionen über unvollständige Beta-/Gammafunktion (Numerical Recipes),
// Quantile per Bisektion. Genauigkeit für Tabellenwerte (3–4 Nachkommastellen) ausreichend.

/** Runden wie in den Lösungen (kaufmännisch, robust gegen Gleitkommafehler) */
export function round(x, d = 2) {
  const f = 10 ** d;
  return Math.round((x + Math.sign(x) * Number.EPSILON * Math.abs(x)) * f) / f;
}

export const sum = (a) => a.reduce((s, v) => s + v, 0);
export const mean = (a) => sum(a) / a.length;
export function variance(a) {
  const m = mean(a);
  return sum(a.map((v) => (v - m) ** 2)) / (a.length - 1);
}
export const sd = (a) => Math.sqrt(variance(a));
export function cov(x, y) {
  const mx = mean(x); const my = mean(y);
  return sum(x.map((v, i) => (v - mx) * (y[i] - my))) / (x.length - 1);
}
export const cor = (x, y) => cov(x, y) / (sd(x) * sd(y));
export const median = (a) => {
  const s = [...a].sort((p, q) => p - q); const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

/* ---------- Gamma / Beta ---------- */
function gammaln(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x; const tmp0 = x + 5.5;
  const tmp = tmp0 - (x + 0.5) * Math.log(tmp0);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betacf(a, b, x) {
  const MAXIT = 300; const EPS = 3e-14; const FPMIN = 1e-300;
  const qab = a + b; const qap = a + 1; const qam = a - 1;
  let c = 1; let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** regularisierte unvollständige Betafunktion I_x(a, b) */
export function ibeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/** regularisierte unvollständige Gammafunktion P(a, x) */
export function igamma(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let ap = a; let s = 1 / a; let del = s;
    for (let n = 0; n < 500; n++) { ap += 1; del *= x / ap; s += del; if (Math.abs(del) < Math.abs(s) * 1e-15) break; }
    return s * Math.exp(-x + a * Math.log(x) - gammaln(a));
  }
  let b = x + 1 - a; let c = 1 / 1e-300; let d = 1 / b; let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a); b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - gammaln(a)) * h;
}

/* ---------- Verteilungsfunktionen ---------- */
export function pnorm(z) {
  // über die unvollständige Gammafunktion: Φ(z) = (1 + sign(z)·P(1/2, z²/2)) / 2
  const p = igamma(0.5, (z * z) / 2);
  return z >= 0 ? (1 + p) / 2 : (1 - p) / 2;
}
export function pt(t, df) {
  const x = df / (df + t * t);
  const tail = 0.5 * ibeta(x, df / 2, 0.5);
  return t >= 0 ? 1 - tail : tail;
}
export const pchisq = (x, df) => igamma(df / 2, x / 2);
export const pf = (f, d1, d2) => (f <= 0 ? 0 : ibeta((d1 * f) / (d1 * f + d2), d1 / 2, d2 / 2));

function invert(cdf, p, lo, hi) {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid; else hi = mid;
    if (hi - lo < 1e-10) break;
  }
  return (lo + hi) / 2;
}
export const qnorm = (p) => invert(pnorm, p, -10, 10);
export const qt = (p, df) => invert((t) => pt(t, df), p, -1000, 1000);
export const qchisq = (p, df) => invert((x) => pchisq(x, df), p, 0, 1000);
export const qf = (p, d1, d2) => invert((f) => pf(f, d1, d2), p, 0, 10000);

export function choose(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
export const dbinom = (k, n, p) => choose(n, k) * p ** k * (1 - p) ** (n - k);

/* ---------- Zufall ----------
 * Statistiktrainer: Math.random (freies Üben).
 * QM-Training: deterministischer Generator aus rng.js (Variante je Code/Aufgabe/Runde) –
 * so nutzen beide dieselben Rechenwege. */
export function makeRandom(next = Math.random) {
  const r = {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    normal(m = 0, s = 1) {
      let u = 0; let v = 0;
      while (u === 0) u = next();
      while (v === 0) v = next();
      return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    sample(arr, k) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a.slice(0, k);
    },
    /** Multinomialverteilung: n Würfe auf Kategorien mit Wahrscheinlichkeiten probs */
    multinom(n, probs) {
      const out = probs.map(() => 0);
      for (let i = 0; i < n; i++) {
        let u = next(); let j = 0;
        while (j < probs.length - 1 && u > probs[j]) { u -= probs[j]; j++; }
        out[j] += 1;
      }
      return out;
    },
  };
  return r;
}
