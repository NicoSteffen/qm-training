// Deterministische Varianten: Seed = hash(code + task_id [+ Runde]).
// Gleiche Person + gleiche Aufgabe + gleiche Runde -> gleiche Variante (auch nach Neuladen),
// verschiedene Codes -> in der Regel verschiedene Varianten.
// Eine neue Runde beginnt nach „Lösung anzeigen“ oder „Neue Aufgaben generieren“.

/** FNV-1a, 32 Bit */
export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Variantennummer für Code + Aufgabe + Runde (0 … 99 999). Runde 0 = erste Variante. */
export function variantFor(code, taskId, round = 0) {
  const key = round ? `${code}|${taskId}|${round}` : `${code}|${taskId}`;
  return hashString(key) % 100000;
}

/**
 * Index in einen endlichen Pool (Aufgaben-Items, R-Outputs): Start je Person zufällig,
 * dann pro Runde ein Element weiter – so kommt erst jedes Element einmal dran,
 * bevor sich etwas wiederholt.
 */
export function poolIndex(code, taskId, round, size) {
  return (hashString(`${code}|${taskId}|pool`) + round) % size;
}

/** mulberry32: kleiner, seedbarer Zufallsgenerator */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** ganze Zahl in [min, max] */
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}
