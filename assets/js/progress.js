// Fortschritt und Kompetenzen aus Aufgabenliste + Versuchen berechnen.
//
// Begriffe
// - Slot: eine Aufgabenposition mit stabiler task_id. Hinter einem Slot steht ein Themenpool
//   (Generator, R-Pool oder mehrere gleichwertige Items).
// - Runde: Jede Bearbeitung eines Slots mit einer bestimmten Variante. Runde 0 ist die erste.
//   Eine neue Runde beginnt nach „Lösung anzeigen“ (Versuch mit revealed = true) oder wenn
//   die Person nach 100 % „Neue Aufgaben generieren“ wählt (practice, nur im Browser gespeichert).
//
// Fortschritt (für Studierende und Dozentenseite): Slot gilt als gelöst, sobald irgendeine
// Runde richtig gelöst wurde. Nach „Lösung anzeigen“ ist der Slot erst gelöst, wenn die
// neue Variante richtig beantwortet wurde.
//
// „Auf Anhieb richtig“: erster Versuch eines Slots überhaupt richtig, bezogen auf alle bearbeiteten Slots.

const roundOf = (a) => a.round ?? 0;

/** Versuche eines Slots in Runden zusammenfassen */
function summarizeRounds(list) {
  const rounds = new Map();
  for (const a of list) {
    const r = roundOf(a);
    if (!rounds.has(r)) rounds.set(r, { round: r, wrong: 0, solved: false, revealed: false });
    const s = rounds.get(r);
    if (s.solved || s.revealed) continue; // nach Abschluss der Runde zählt nichts mehr
    if (a.revealed) s.revealed = true;
    else if (a.correct) s.solved = true;
    else s.wrong += 1;
  }
  return rounds;
}

/**
 * @param tasks     Aufgabenliste (mit unit, competency)
 * @param attempts  Versuche { task_id, variant, correct, revealed?, round?, attempt_no }
 * @param practice  { [task_id]: minRound } – angeforderte Übungsrunden
 */
export function computeProgress(tasks, attempts, practice = {}) {
  const byTask = new Map();
  for (const a of attempts) {
    if (!byTask.has(a.task_id)) byTask.set(a.task_id, []);
    byTask.get(a.task_id).push(a);
  }
  const taskState = new Map();
  const perUnit = {};
  let solved = 0;
  let attempted = 0;
  let firstTry = 0;

  for (const t of tasks) {
    const list = (byTask.get(t.id) || []).slice().sort((a, b) => a.attempt_no - b.attempt_no);
    const rounds = summarizeRounds(list);
    const solvedEver = [...rounds.values()].some((r) => r.solved);
    const lastRound = rounds.size ? Math.max(...rounds.keys()) : 0;
    const last = rounds.get(lastRound);
    // Aktuelle Runde: nach „Lösung anzeigen“ automatisch die nächste; Übungsrunden nach Wunsch.
    let round = last && last.revealed ? lastRound + 1 : lastRound;
    if (practice[t.id] !== undefined) round = Math.max(round, practice[t.id]);
    const cur = rounds.get(round) || { wrong: 0, solved: false, revealed: false };

    const st = {
      solved: solvedEver, // für Fortschritt
      round,
      roundSolved: cur.solved, // Anzeige der aktuellen Runde
      tries: cur.wrong,
      attempted: list.length > 0,
      firstTry: !!(list[0] && list[0].correct && !list[0].revealed),
      rounds,
    };
    taskState.set(t.id, st);
    perUnit[t.unit] ??= { total: 0, solved: 0, roundSolved: 0 };
    perUnit[t.unit].total += 1;
    if (solvedEver) { solved += 1; perUnit[t.unit].solved += 1; }
    if (cur.solved) perUnit[t.unit].roundSolved += 1;
    if (st.attempted) { attempted += 1; if (st.firstTry) firstTry += 1; }
  }
  for (const u of Object.values(perUnit)) {
    u.pct = u.total ? Math.round((u.solved / u.total) * 100) : 0;
    u.roundComplete = u.total > 0 && u.roundSolved === u.total;
  }

  return {
    total: tasks.length,
    solved,
    pct: tasks.length ? Math.round((solved / tasks.length) * 100) : 0,
    attempted,
    firstTry,
    firstTryPct: attempted ? Math.round((firstTry / attempted) * 100) : null,
    perUnit,
    taskState,
  };
}

/* ------------------------------------------------------------------ */
/* Kompetenzen                                                          */
/* ------------------------------------------------------------------ */
// Punkte je abgeschlossener Runde:
//   auf Anhieb richtig 1,0 · im 2. Versuch 0,6 · ab dem 3. Versuch 0,3 · nach „Lösung anzeigen“ 0.
// Gewichtung: Die jeweils letzte abgeschlossene Runde eines Slots zählt voll (1),
// ältere Runden halb (0,5) – wer weiterübt, kann sich also verbessern.
// Stufen: zu wenig Daten (< min(3, Slots im Bereich) bearbeitete Slots) → „noch offen“;
//   sonst < 50 % „unsicher“, 50–80 % „solide“, > 80 % „sicher“.

export const ROUND_POINTS = (r) => (r.revealed ? 0 : r.wrong === 0 ? 1 : r.wrong === 1 ? 0.6 : 0.3);

export const LEVELS = [
  { id: 'offen', label: 'noch offen', min: -1 },
  { id: 'unsicher', label: 'unsicher', min: 0 },
  { id: 'solide', label: 'solide', min: 50 },
  { id: 'sicher', label: 'sicher', min: 80.0001 },
];

export function levelFor(score, enoughData) {
  if (!enoughData || score === null) return LEVELS[0];
  return [...LEVELS].reverse().find((l) => score >= l.min);
}

/**
 * @returns Map competencyId -> { score (0–100|null), slots, slotsDone, rounds, firstTry, practice, level }
 * rounds = alle abgeschlossenen Aufgaben (Runden), practice = davon freiwillige Übungsaufgaben nach dem Lösen.
 */
export function computeCompetencies(competencies, tasks, progress) {
  const out = new Map();
  for (const c of competencies) {
    const slots = tasks.filter((t) => t.competency === c.id);
    let wSum = 0;
    let pSum = 0;
    let slotsDone = 0;
    let rounds = 0;
    let firstTry = 0;
    let practice = 0; // freiwillige Übungsaufgaben: Runden, nachdem der Slot schon gelöst war
    for (const t of slots) {
      const st = progress.taskState.get(t.id);
      const finished = [...st.rounds.values()].filter((r) => r.solved || r.revealed).sort((a, b) => a.round - b.round);
      if (!finished.length) continue;
      slotsDone += 1;
      let solvedBefore = false;
      finished.forEach((r, i) => {
        if (solvedBefore) practice += 1;
        if (r.solved) solvedBefore = true;
        const w = i === finished.length - 1 ? 1 : 0.5;
        wSum += w;
        pSum += w * ROUND_POINTS(r);
        rounds += 1;
        if (r.solved && r.wrong === 0) firstTry += 1;
      });
    }
    const score = wSum ? Math.round((pSum / wSum) * 100) : null;
    const enough = slots.length > 0 && slotsDone >= Math.min(3, slots.length);
    out.set(c.id, { score, slots: slots.length, slotsDone, rounds, firstTry, practice, level: levelFor(score, enough) });
  }
  return out;
}
