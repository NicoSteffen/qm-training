// Variantengeneratoren (JavaScript) für einfache Rechenaufgaben und
// für Output-Aufgaben, deren R-Output aus einem vorab erzeugten Pool stammt.
// Jeder Generator bekommt einen deterministisch geseedeten Zufallsgenerator.

/** Zahl deutsch formatieren (Komma), höchstens `digits` Nachkommastellen */
export function fmt(x, digits = 2) {
  const r = Math.round(x * 10 ** digits) / 10 ** digits;
  return r.toLocaleString('de-DE', { maximumFractionDigits: digits, useGrouping: false });
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Summenzeichen mit Unter- und Obergrenze als HTML */
export function sumHtml(lower, upper, body) {
  return `<span class="math"><span class="sum" aria-hidden="true"><span class="lim">${upper}</span><span class="sigma">Σ</span><span class="lim">${lower}</span></span>${body}</span>`;
}
const xi = (i = 'i') => `x<sub>${i}</sub>`;

/** Urliste als Tabelle x1 … xn */
function urlisteHtml(values, label) {
  const head = values.map((_, i) => `<th scope="col">${xi(i + 1)}</th>`).join('');
  const row = values.map((v) => `<td>${esc(v)}</td>`).join('');
  return `<table class="data-table"><thead><tr><th scope="row"></th>${head}</tr></thead>`
    + `<tbody><tr><th scope="row">${esc(label)}</th>${row}</tr></tbody></table>`;
}

export const generators = {
  /* --------------------------------------------------------------- */
  /* Σ x_i²  (aus VO1_Num_Summe1, jetzt Zahleneingabe)                */
  /* --------------------------------------------------------------- */
  sumSquares(rng) {
    const x = Array.from({ length: 10 }, () => rng.int(0, 10));
    const answer = x.reduce((s, v) => s + v * v, 0);
    const sumX = x.reduce((s, v) => s + v, 0);
    return {
      prompt: `<p>Zehn Patient:innen einer Schlafambulanz geben an, in wie vielen der letzten 10 Nächte sie länger als 30 Minuten zum Einschlafen gebraucht haben (Variable <span class="math">X</span>).</p>`
        + urlisteHtml(x, 'Nächte')
        + `<p>Berechnen Sie:</p><p class="formula">${sumHtml('i=1', '10', `${xi()}<sup>2</sup>`)}</p>`,
      answers: [answer],
      unit: '',
      hint: `Quadrieren Sie zuerst jeden einzelnen Wert ${xi()} und addieren Sie dann die Quadrate. `
        + `Achtung: Σ${xi()}² ist nicht dasselbe wie (Σ${xi()})².`,
      solution: `<p>${x.map((v) => `${v}²`).join(' + ')}</p><p>= ${x.map((v) => v * v).join(' + ')} = <strong>${answer}</strong></p>`
        + `<p class="muted small">Zum Vergleich: (Σ${xi()})² = ${sumX}² = ${sumX * sumX} – das ist etwas anderes.</p>`,
    };
  },

  /* --------------------------------------------------------------- */
  /* Σ_{i=a}^{b} (x_i − c)  (aus VO1_Num_Summe2, Klammern eindeutig)  */
  /* --------------------------------------------------------------- */
  sumRangeMinusConst(rng) {
    const x = Array.from({ length: 10 }, () => rng.int(0, 9));
    const a = rng.int(2, 4);
    const b = rng.int(7, 9);
    const c = rng.int(1, 3);
    const part = x.slice(a - 1, b);
    const n = b - a + 1;
    const sumPart = part.reduce((s, v) => s + v, 0);
    const answer = sumPart - n * c;
    return {
      prompt: `<p>Bei zehn Patient:innen mit Panikstörung wurde die Anzahl der Panikattacken in den letzten vier Wochen erhoben (Variable <span class="math">X</span>).</p>`
        + urlisteHtml(x, 'Attacken')
        + `<p>Berechnen Sie:</p><p class="formula">${sumHtml(`i=${a}`, String(b), `(${xi()} − ${c})`)}</p>`,
      answers: [answer],
      unit: '',
      hint: `Die Summe läuft nur von ${xi(a)} bis ${xi(b)}. Von jedem dieser ${n} Werte wird ${c} abgezogen – `
        + `oder Sie nutzen die Rechenregel Σ(${xi()} − c) = Σ${xi()} − n · c.`,
      solution: `<p>${part.map((v) => `(${v} − ${c})`).join(' + ')} = <strong>${answer}</strong></p>`
        + `<p>Alternativ mit den Rechenregeln: ${sumHtml(`i=${a}`, String(b), xi())} − ${n} · ${c} = ${sumPart} − ${n * c} = <strong>${answer}</strong></p>`,
    };
  },

  /* --------------------------------------------------------------- */
  /* Relative Häufigkeit in % aus einer Urliste                        */
  /* (ersetzt VO1_MC_RelativeHaeufigkeit + VO1_MC_AbsoluteHaeufigkeit) */
  /* --------------------------------------------------------------- */
  relativeFrequency(rng) {
    const cats = ['Depression', 'Angststörung', 'Zwangsstörung', 'PTBS'];
    const N = rng.int(12, 18);
    let x;
    do { x = Array.from({ length: N }, () => rng.pick(cats)); } while (new Set(x).size < 3);
    const present = cats.filter((c) => x.includes(c));
    const target = rng.pick(present);
    const abs = x.filter((v) => v === target).length;
    const exact = (abs / N) * 100;
    // Folien: exakt rechnen ODER Zwischenergebnis auf 2 Nachkommastellen runden – beides gilt.
    const viaRounded = Math.round((abs / N) * 100) / 100 * 100;
    return {
      prompt: `<p>In der Hochschulambulanz wurde bei <span class="math">N = ${N}</span> Patient:innen die Hauptdiagnose dokumentiert (nominalskalierte Variable <span class="math">X</span>):</p>`
        + urlisteHtml(x, 'Diagnose')
        + `<p>Berechnen Sie die <strong>relative Häufigkeit</strong> der Diagnose <strong>${target}</strong> in Prozent.</p>`
        + `<p class="instruction">Geben Sie das Ergebnis auf 2 Nachkommastellen gerundet an (ohne %-Zeichen).</p>`,
      answers: [exact, viaRounded],
      unit: '%',
      hint: 'Zählen Sie zuerst die absolute Häufigkeit n der Diagnose. Relative Häufigkeit in % = (absolut / N) · 100.',
      solution: `<p>Absolute Häufigkeit von „${target}“: <span class="math">n = ${abs}</span></p>`
        + `<p>Relative Häufigkeit: (${abs} / ${N}) · 100 = <strong>${fmt(exact)} %</strong></p>`
        + (Math.abs(viaRounded - exact) > 0.005
          ? `<p class="muted small">Mit gerundetem Zwischenergebnis (${abs} / ${N} ≈ ${fmt(viaRounded / 100)}) ergibt sich ${fmt(viaRounded)} % – laut Folien ebenfalls richtig.</p>`
          : ''),
    };
  },

  /* --------------------------------------------------------------- */
  /* Häufigkeitstabelle n (%) lesen (aus VO1_MC_Haeufigkeitstabelle)   */
  /* N ≤ 20, damit alles nachzählbar bleibt                           */
  /* --------------------------------------------------------------- */
  frequencyTable(rng) {
    const themes = [
      { intro: 'In einer Befragung von Studierenden wurde erhoben, welche <strong>Bewältigungsstrategie bei Prüfungsstress</strong> sie am häufigsten nutzen.',
        cats: ['Sport', 'Gespräche', 'Meditation', 'Ablenkung', 'Musik'] },
      { intro: 'In einer Hochschulambulanz wurde erfasst, <strong>über welchen Weg</strong> Patient:innen auf das Therapieangebot aufmerksam wurden.',
        cats: ['Hausarzt', 'Internet', 'Freunde', 'Krankenkasse', 'Flyer'] },
      { intro: 'Teilnehmende eines Achtsamkeitskurses gaben an, <strong>zu welcher Tageszeit</strong> sie am liebsten üben.',
        cats: ['morgens', 'mittags', 'nachmittags', 'abends'] },
    ];
    const th = rng.pick(themes);
    let N; let counts;
    do {
      N = rng.int(10, 20);
      counts = th.cats.map(() => 0);
      for (let i = 0; i < N; i++) counts[rng.int(0, th.cats.length - 1)] += 1;
    } while (counts.some((c) => c === 0) || counts.filter((c) => c === Math.max(...counts)).length > 1);
    const pct = counts.map((c) => (c / N) * 100);
    const mi = counts.indexOf(Math.max(...counts));
    const mode = th.cats[mi];
    const q = (x) => `„${x}“`;
    const sumText = counts.join(' + ');
    const st = [];
    if (rng.next() < 0.5) st.push({ text: `N = ${N}`, correct: true, explanation: `N ist der Stichprobenumfang: ${sumText} = ${N} Personen.` });
    else st.push({ text: 'N = 100', correct: false, explanation: `N ist der Stichprobenumfang: ${sumText} = ${N}. Dass sich die Prozentwerte zu 100 addieren, sagt nichts über N aus.` });
    if (rng.next() < 0.5) st.push({ text: `${q(mode)} ist der Modalwert.`, correct: true, explanation: `${q(mode)} wurde am häufigsten genannt (${counts[mi]}-mal) und ist damit die Merkmalsausprägung mit den meisten Elementen.` });
    else {
      const oi = rng.pick(counts.map((_, i) => i).filter((i) => i !== mi));
      st.push({ text: `${q(th.cats[oi])} ist der Modalwert.`, correct: false, explanation: `Der Modalwert ist die Ausprägung mit den meisten Nennungen: ${q(mode)} (${counts[mi]}), nicht ${q(th.cats[oi])} (${counts[oi]}).` });
    }
    const ci = rng.int(0, th.cats.length - 1);
    if (rng.next() < 0.5) st.push({ text: `${fmt(pct[ci], 1)} % der Befragten nannten ${q(th.cats[ci])}.`, correct: true, explanation: `Das ist die relative Häufigkeit: ${counts[ci]} / ${N} · 100 = ${fmt(pct[ci], 1)} %.` });
    else st.push({ text: `${counts[ci]} % der Befragten nannten ${q(th.cats[ci])}.`, correct: false, explanation: `${counts[ci]} ist die absolute Häufigkeit (Anzahl Personen). Der Anteil beträgt ${counts[ci]} / ${N} · 100 = ${fmt(pct[ci], 1)} %.` });
    const c2 = rng.pick(counts.map((_, i) => i).filter((i) => i !== ci && Math.abs(pct[i] - counts[i]) > 0.05));
    if (c2 !== undefined) {
      if (rng.next() < 0.5) st.push({ text: `${fmt(pct[c2], 1)} Personen nannten ${q(th.cats[c2])}.`, correct: false, explanation: `Die Zahl in Klammern ist die relative Häufigkeit in Prozent. ${q(th.cats[c2])} wurde von ${counts[c2]} Personen genannt.` });
      else st.push({ text: `${counts[c2]} Personen nannten ${q(th.cats[c2])}.`, correct: true, explanation: `Die Zahl vor der Klammer ist die absolute Häufigkeit: ${counts[c2]} Personen.` });
    }
    if (!st.some((x) => x.correct)) st[0] = { text: `N = ${N}`, correct: true, explanation: `N ist der Stichprobenumfang: ${sumText} = ${N} Personen.` };
    const head = th.cats.map((c) => `<th scope="col">${esc(c)}</th>`).join('');
    const row = counts.map((c, i) => `<td>${c} (${fmt(pct[i], 1)})</td>`).join('');
    return {
      prompt: `<p>${th.intro} Die Häufigkeitstabelle ist im Format <em>n (%)</em> angegeben.</p>`
        + `<table class="data-table"><thead><tr>${head}</tr></thead><tbody><tr>${row}</tr></tbody></table>`
        + '<p>Welche Aussagen treffen zu?</p>',
      options: st,
    };
  },

  /* --------------------------------------------------------------- */
  /* Output-Interpretation: table() / prop.table() aus R-Pool          */
  /* --------------------------------------------------------------- */
  frequencyOutput(rng, pool, variantNo) {
    const v = pool.variants[variantNo % pool.variants.length];
    const { N, levels, counts, percent, mode } = v;
    const q = (s) => `„${s}“`;
    const others = levels.filter((l) => l !== mode);
    const sumText = levels.map((l) => counts[l]).join(' + ');

    const statements = [];
    // 1) Stichprobenumfang
    if (rng.next() < 0.5) {
      statements.push({ text: `Insgesamt wurden N = ${N} Personen befragt.`, correct: true,
        explanation: `N ist die Summe der absoluten Häufigkeiten: ${sumText} = ${N}.` });
    } else {
      statements.push({ text: 'Insgesamt wurden N = 100 Personen befragt.', correct: false,
        explanation: `Dass sich die Prozentwerte zu 100 addieren, sagt nichts über N aus. N ist die Summe der absoluten Häufigkeiten: ${sumText} = ${N}.` });
    }
    // 2) Modalwert
    if (rng.next() < 0.5) {
      statements.push({ text: `${q(mode)} ist der Modalwert.`, correct: true,
        explanation: `${q(mode)} hat mit ${counts[mode]} Nennungen die größte absolute Häufigkeit.` });
    } else {
      const o = rng.pick(others);
      statements.push({ text: `${q(o)} ist der Modalwert.`, correct: false,
        explanation: `Der Modalwert ist die Ausprägung mit den meisten Nennungen: ${q(mode)} (${counts[mode]}), nicht ${q(o)} (${counts[o]}).` });
    }
    // 3) Prozentangabe
    const c = rng.pick(levels);
    if (rng.next() < 0.5) {
      statements.push({ text: `${fmt(percent[c])} % der Befragten bevorzugen ${q(c)}.`, correct: true,
        explanation: `Das ist die relative Häufigkeit aus dem zweiten Output: (${counts[c]} / ${N}) · 100 = ${fmt(percent[c])} %.` });
    } else {
      statements.push({ text: `${counts[c]} % der Befragten bevorzugen ${q(c)}.`, correct: false,
        explanation: `${counts[c]} ist die absolute Häufigkeit (Anzahl Personen). Der Prozentanteil beträgt (${counts[c]} / ${N}) · 100 = ${fmt(percent[c])} %.` });
    }
    // 4) absolute vs. relative Häufigkeit
    const c2 = rng.pick(levels.filter((l) => l !== c));
    if (rng.next() < 0.5) {
      statements.push({ text: `Die Zahl ${counts[c2]} unter ${q(c2)} im ersten Output ist eine absolute Häufigkeit.`, correct: true,
        explanation: `table() zählt, wie viele Personen ${q(c2)} gewählt haben – das ist die absolute Häufigkeit.` });
    } else {
      statements.push({ text: `Die Zahl ${counts[c2]} unter ${q(c2)} im ersten Output ist eine relative Häufigkeit.`, correct: false,
        explanation: `table() zählt Personen: ${counts[c2]} ist die absolute Häufigkeit. Die relative Häufigkeit (${fmt(percent[c2])} %) steht im zweiten Output.` });
    }
    // mindestens eine zutreffende Aussage
    if (!statements.some((s) => s.correct)) {
      statements[0] = { text: `Insgesamt wurden N = ${N} Personen befragt.`, correct: true,
        explanation: `N ist die Summe der absoluten Häufigkeiten: ${sumText} = ${N}.` };
    }

    return {
      prompt: '<p>Psychologiestudierende wurden gefragt, welches psychotherapeutische Leitlinienverfahren sie bevorzugen (Variable <code>verfahren</code>). In R wurde folgender Output erzeugt:</p>'
        + `<pre class="r-output">${esc(v.output)}</pre>`
        + '<p>Welche Aussagen treffen zu?</p>',
      options: statements,
      poolIndex: variantNo % pool.variants.length,
    };
  },
};
