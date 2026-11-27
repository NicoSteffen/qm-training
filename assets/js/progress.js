// Fortschritt aus Aufgabenliste + Versuchen berechnen.
// Abgeschlossen = mindestens ein richtiger Versuch.
// „Auf Anhieb richtig“ = erster Versuch richtig, bezogen auf alle bereits bearbeiteten Aufgaben.

export function computeProgress(tasks, attempts) {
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
    const isSolved = list.some((a) => a.correct);
    const first = list[0];
    const st = { solved: isSolved, tries: list.filter((a) => !a.correct).length, firstTry: !!(first && first.correct), attempted: list.length > 0 };
    taskState.set(t.id, st);
    perUnit[t.unit] ??= { total: 0, solved: 0 };
    perUnit[t.unit].total += 1;
    if (isSolved) { solved += 1; perUnit[t.unit].solved += 1; }
    if (st.attempted) { attempted += 1; if (st.firstTry) firstTry += 1; }
  }
  for (const u of Object.values(perUnit)) u.pct = u.total ? Math.round((u.solved / u.total) * 100) : 0;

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
