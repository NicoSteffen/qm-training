// Kompetenzcenter: Netzdiagramm + Liste je Kompetenzbereich.
// Berechnung siehe progress.js (computeCompetencies).

// Eine Farbe je Einheit (Vorlesung) – zum Hervorheben der Bereiche einer Vorlesung.
const UNIT_COLORS = ['#621C37', '#EE0071', '#1f6f8b', '#b8860b', '#2e7d32', '#6a4c93',
  '#c0392b', '#00838f', '#8d6e63', '#3949ab', '#ad1457', '#558b2f'];
export const unitColor = (n) => UNIT_COLORS[(n - 1) % UNIT_COLORS.length];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function levelChip(level) {
  return `<span class="lvl lvl-${level.id}">${level.label}</span>`;
}

/** Kompakte Übersicht im Panel: Bereiche mit dem größten Übungsbedarf */
export function competencySummaryHtml(competencies, comps) {
  const rated = competencies
    .map((c) => ({ c, s: comps.get(c.id) }))
    .filter(({ s }) => s.slots > 0 && s.score !== null);
  if (!rated.length) return '<p class="small muted">Sobald Sie Aufgaben bearbeitet haben, sehen Sie hier, wie sicher Sie in den einzelnen Themen sind.</p>';
  const need = rated.filter(({ s }) => s.level.id === 'unsicher' || s.level.id === 'offen')
    .sort((a, b) => a.s.score - b.s.score).slice(0, 3);
  const best = rated.filter(({ s }) => s.level.id === 'sicher').length;
  const rows = (need.length ? need : rated.sort((a, b) => a.s.score - b.s.score).slice(0, 3))
    .map(({ c, s }) => `<li><span>${esc(c.title)}</span>${levelChip(s.level)}</li>`).join('');
  return `<p class="small muted" style="margin:0 0 .4rem">${need.length ? 'Hier lohnt sich Üben:' : 'Ihre schwächsten Bereiche:'}</p>
    <ul class="comp-mini">${rows}</ul>
    <p class="small muted" style="margin:.4rem 0">${best} Bereich${best === 1 ? '' : 'e'} „sicher“.</p>`;
}

/* ------------------------------------------------------------------ */
function radarSvg(competencies, comps, highlightUnit) {
  const W = 620; const H = 520; const cx = W / 2; const cy = H / 2 + 6; const R = 175;
  const n = competencies.length;
  const ang = (i) => -Math.PI / 2 + (i / n) * 2 * Math.PI;
  const pt = (i, v) => [cx + Math.cos(ang(i)) * R * v, cy + Math.sin(ang(i)) * R * v];
  let g = '';
  // Ringe: 50 % (solide) und 80 % (sicher) hervorgehoben
  for (const v of [0.25, 0.5, 0.8, 1]) {
    const pts = competencies.map((_, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
    g += `<polygon class="ring${v === 0.5 || v === 0.8 ? ' ring-mark' : ''}" points="${pts}"/>`;
  }
  g += `<text class="ring-label" x="${cx + 4}" y="${cy - R * 0.5 - 3}">50</text><text class="ring-label" x="${cx + 4}" y="${cy - R * 0.8 - 3}">80</text>`;
  competencies.forEach((c, i) => {
    const [x, y] = pt(i, 1);
    const hl = highlightUnit && c.units.includes(highlightUnit);
    g += `<line class="spoke${hl ? ' hl' : ''}" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"${hl ? ` style="stroke:${unitColor(highlightUnit)}"` : ''}/>`;
    const [lx, ly] = pt(i, 1.13);
    const cos = Math.cos(ang(i));
    const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
    const s = comps.get(c.id);
    const parts = c.title.includes(' & ') ? c.title.replace(' & ', ' &|').split('|') : [c.title];
    const cls = `axis-label${s.slots === 0 ? ' empty' : ''}${highlightUnit && !hl ? ' dim' : ''}`;
    const fill = hl ? ` style="fill:${unitColor(highlightUnit)};font-weight:700"` : '';
    const dy0 = ly < cy - R * 0.9 ? -(parts.length - 1) * 13 : ly > cy + R * 0.9 ? 6 : -(parts.length - 1) * 6.5;
    g += `<text class="${cls}" x="${lx.toFixed(1)}" y="${(ly + dy0 + 4).toFixed(1)}" text-anchor="${anchor}"${fill}>`
      + parts.map((p, k) => `<tspan x="${lx.toFixed(1)}" dy="${k ? 13 : 0}">${esc(p)}</tspan>`).join('')
      + '</text>';
  });
  // Profil: Bereiche ohne Daten liegen auf 0
  const pts = competencies.map((c, i) => {
    const s = comps.get(c.id);
    return pt(i, (s.score ?? 0) / 100);
  });
  g += `<polygon class="profile" points="${pts.map((p) => p.map((x) => x.toFixed(1)).join(',')).join(' ')}"/>`;
  competencies.forEach((c, i) => {
    const s = comps.get(c.id);
    const [x, y] = pts[i];
    const hl = highlightUnit && c.units.includes(highlightUnit);
    const cls = s.score === null ? 'dot nodata' : `dot lvl-${s.level.id}`;
    g += `<circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${hl ? 6 : 4.5}"${hl ? ` style="stroke:${unitColor(highlightUnit)};stroke-width:2.5"` : ''}><title>${esc(c.title)}: ${s.score === null ? 'noch keine Daten' : `${s.score} %`}</title></circle>`;
  });
  return `<svg class="radar" viewBox="0 0 ${W} ${H}" role="img" aria-label="Netzdiagramm der Kompetenzbereiche (Details in der Liste darunter)">${g}</svg>`;
}

export function renderCompetencyCenter(root, { mod, tasks, comps, onPractice }) {
  const competencies = mod.competencies || [];
  let highlight = null;
  const unitsWithTasks = mod.units.filter((u) => tasks.some((t) => t.unit === u.n)).map((u) => u.n);

  const draw = () => {
    const shown = highlight ? competencies.filter((c) => c.units.includes(highlight)) : competencies;
    const rows = shown.map((c) => {
      const s = comps.get(c.id);
      const unitsTxt = c.units.map((n) => `<span class="unit-dot" style="background:${unitColor(n)}" title="Einheit ${n}"></span>${n}`).join(' ');
      if (s.slots === 0) {
        return `<li class="comp-row empty"><div class="comp-head"><strong>${esc(c.title)}</strong><span class="lvl lvl-folgt">folgt</span></div>
          <div class="small muted">Einheit ${unitsTxt} · Aufgaben folgen</div></li>`;
      }
      return `<li class="comp-row">
        <div class="comp-head"><strong>${esc(c.title)}</strong>${levelChip(s.level)}</div>
        <div class="bar comp-bar"><span class="lvl-bg-${s.level.id}" style="width:${s.score ?? 0}%"></span></div>
        <div class="comp-meta small muted">
          <span>${s.score === null ? 'noch nicht bearbeitet' : `Sicherheit ${s.score} %`}</span>
          <span>${s.slotsDone} von ${s.slots} Aufgaben bearbeitet${s.rounds ? ` · ${s.firstTry} von ${s.rounds} auf Anhieb` : ''}</span>
          <span class="practice-count" title="Freiwillige Übungsaufgaben nach dem Lösen">🏋 ${s.practice} Übungsaufgabe${s.practice === 1 ? '' : 'n'}</span>
          <span>Einheit ${unitsTxt}</span>
        </div>
        <button type="button" class="link small" data-practice="${c.id}">Diesen Bereich üben →</button>
      </li>`;
    }).join('');

    const tot = [...comps.values()].reduce((a, s) => ({ rounds: a.rounds + s.rounds, practice: a.practice + s.practice }), { rounds: 0, practice: 0 });
    root.innerHTML = `
      <div class="unit-head">
        <h2>Kompetenzcenter</h2>
        <p>Wie sicher sind Sie in den Themen von ${esc(mod.title)}? Nur für Sie sichtbar.</p>
      </div>
      <div class="counter-row">
        <div class="counter"><span class="counter-num">${tot.rounds}</span><span>bearbeitete Aufgaben insgesamt</span></div>
        <div class="counter accent"><span class="counter-num">${tot.practice}</span><span>davon freiwillige Übungsaufgaben</span></div>
      </div>
      <div class="chip-row" role="group" aria-label="Vorlesung hervorheben">
        <button type="button" class="chip${highlight ? '' : ' on'}" data-unit="">Alle Einheiten</button>
        ${mod.units.map((u) => `<button type="button" class="chip${highlight === u.n ? ' on' : ''}" data-unit="${u.n}"
          style="--c:${unitColor(u.n)}" title="${esc(u.title)}">${u.n}${unitsWithTasks.includes(u.n) ? '' : ''}</button>`).join('')}
      </div>
      ${highlight ? `<p class="small" style="margin:.2rem 0 0"><span class="unit-dot" style="background:${unitColor(highlight)}"></span>
        Einheit ${highlight}: ${esc(mod.units.find((u) => u.n === highlight).title)}</p>` : ''}
      <div class="radar-wrap">${radarSvg(competencies, comps, highlight)}</div>
      <div class="legend small">
        <span>${levelChip({ id: 'sicher', label: 'sicher' })} über 80 %</span>
        <span>${levelChip({ id: 'solide', label: 'solide' })} 50–80 %</span>
        <span>${levelChip({ id: 'unsicher', label: 'unsicher' })} unter 50 %</span>
        <span>${levelChip({ id: 'offen', label: 'noch offen' })} zu wenig bearbeitet</span>
      </div>
      <ul class="comp-list">${rows}</ul>
      <details class="small comp-explain">
        <summary>Wie wird die Sicherheit berechnet?</summary>
        <p>Jede abgeschlossene Aufgabe bringt Punkte: <strong>auf Anhieb richtig 1,0</strong> · im 2. Versuch 0,6 ·
          ab dem 3. Versuch 0,3 · nach „Lösung anzeigen“ 0. Die Sicherheit eines Bereichs ist der Durchschnitt dieser Punkte (in %).
          Ihre jeweils letzte Runde einer Aufgabe zählt voll, frühere Runden halb – wer mit neuen Varianten weiterübt, kann sich also verbessern.</p>
        <p>Eine Einstufung gibt es, sobald mindestens drei Aufgaben des Bereichs bearbeitet sind (bei kleineren Bereichen: alle).
          Bereiche, die in mehreren Vorlesungen vorkommen, werden zusammengefasst.</p>
      </details>`;
    root.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
      highlight = b.dataset.unit ? Number(b.dataset.unit) : null;
      draw();
    }));
    root.querySelectorAll('[data-practice]').forEach((b) => b.addEventListener('click', () => onPractice(b.dataset.practice)));
  };
  draw();
}
