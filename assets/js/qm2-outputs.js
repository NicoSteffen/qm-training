// QM II: Aufgaben zu echten R-Outputs (Pools aus tools/generate_pools_qm2.R).
// Jeder Generator: (rng, pool, idx) -> { prompt, options } bzw. { prompt, answers, … }.
// Aussagen werden je Variante neu zusammengestellt (Aspekt + zutreffende oder unzutreffende Fassung).
// Zahlen stehen mit Dezimalpunkt wie im Output und in den APA-Berichten der Folien.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pre = (...t) => `<pre class="r-output">${t.map(esc).join('\n\n')}</pre>`;
const r2 = (x) => Math.round((x + Math.sign(x) * 1e-9) * 100) / 100;
const f2 = (x) => (Object.is(r2(x), -0) ? 0 : r2(x)).toFixed(2).replace('-', '−');
/** p-Wert nach Folienregel: unter .001 → „p < .001“, sonst 3 Nachkommastellen */
export const pText = (p) => (p < 0.001 ? 'p < .001' : p > 0.9994 ? 'p > .999' : `p = ${p.toFixed(3).replace(/^0/, '')}`);
const sig = (p) => p < 0.05;

/** Wählt n Aspekte, je zufällig zutreffend/unzutreffend; mindestens eine Aussage von jeder Sorte. */
function statements(rng, aspects, n) {
  const chosen = rng.shuffle(aspects).slice(0, n);
  const flags = chosen.map(() => rng.next() < 0.5);
  if (flags.every((f) => !f)) flags[rng.int(0, n - 1)] = true;
  if (flags.every(Boolean)) flags[rng.int(0, n - 1)] = false;
  return chosen.map(([yes, no], i) => {
    const [text, explanation] = flags[i] ? yes : no;
    return { text, correct: flags[i], explanation };
  });
}

/** Zahlen einer Zeile der ANOVA-Tabelle so, wie sie im Output stehen: [Df, Sum Sq, Mean Sq, F, p] */
function row(output, name) {
  const line = output.split('\n').find((l) => l.startsWith(`${name} `));
  return line.slice(name.length).trim().split(/\s+/);
}

const design = (v) => `<p>${esc(v.text)} (AV: <code>${v.dv}</code>; UV: <code>${v.uv}</code> mit den Gruppen ${v.levels.map(esc).join(', ')})</p>`;

export const qm2Generators = {
  /* ---------------- E1: anova(lm()) interpretieren ---------------- */
  aovOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const a = row(v.output, v.uv); const b = row(v.output, 'Residuals'); const s = sig(v.p);
    const aspects = [
      [[`An der Untersuchung nahmen N = ${v.N} Personen teil.`, `Die Freiheitsgrade addieren sich zu N − 1: ${v.df1} + ${v.df2} = ${v.N - 1}, also N = ${v.N}.`],
        [`An der Untersuchung nahmen N = ${v.df2} Personen teil.`, `${v.df2} sind die Freiheitsgrade innerhalb. N = ${v.df1} + ${v.df2} + 1 = ${v.N}.`]],
      [[`Es wurden ${v.k} Gruppen verglichen.`, `df<sub>zwischen</sub> = p − 1 = ${v.df1}, also p = ${v.k} Gruppen.`],
        [`Es wurden ${v.df1} Gruppen verglichen.`, `${v.df1} sind die Freiheitsgrade zwischen (p − 1). Verglichen wurden p = ${v.k} Gruppen.`]],
      s ? [['Das Ergebnis ist auf dem 5-%-Niveau signifikant.', `Der p-Wert in der Spalte Pr(>F) ist kleiner als .05 (${pText(v.p)}).`],
        ['Das Ergebnis ist auf dem 5-%-Niveau nicht signifikant.', `Der p-Wert in der Spalte Pr(>F) ist kleiner als .05 (${pText(v.p)}); das Ergebnis ist signifikant.`]]
        : [['Das Ergebnis ist auf dem 5-%-Niveau nicht signifikant.', `Der p-Wert in der Spalte Pr(>F) ist größer als .05 (${pText(v.p)}).`],
          ['Das Ergebnis ist auf dem 5-%-Niveau signifikant.', `Der p-Wert in der Spalte Pr(>F) ist größer als .05 (${pText(v.p)}); das Ergebnis ist nicht signifikant.`]],
      s ? [['Mindestens ein Gruppenmittelwert unterscheidet sich signifikant von einem anderen.', 'Genau das besagt die Alternativhypothese der ANOVA.'],
        ['Alle Gruppenmittelwerte unterscheiden sich signifikant voneinander.', 'Die ANOVA zeigt nur, dass mindestens ein Unterschied besteht. Welche Gruppen sich unterscheiden, zeigen Post-hoc-Tests.']]
        : [['Die Nullhypothese gleicher Gruppenmittelwerte wird beibehalten.', 'Das Ergebnis ist nicht signifikant, deshalb wird H<sub>0</sub> beibehalten.'],
          ['Damit ist bewiesen, dass alle Gruppenmittelwerte in der Population gleich sind.', 'H<sub>0</sub> wird nur beibehalten, nicht bewiesen.']],
      [[`Die Varianz innerhalb (Residualvarianz) beträgt ${b[2]}.`, 'Sie steht in der Zeile Residuals unter Mean Sq.'],
        [`Die Varianz innerhalb (Residualvarianz) beträgt ${b[1]}.`, `${b[1]} ist die Quadratsumme innerhalb (Sum Sq). Die Varianz ist QS / df = ${b[2]}.`]],
      [[`Der F-Wert ergibt sich aus ${a[2]} / ${b[2]}.`, `F = Varianz zwischen / Varianz innerhalb = ${a[3]}.`],
        [`Der F-Wert ergibt sich aus ${a[1]} / ${b[1]}.`, `Das wären die Quadratsummen. F ist der Quotient der Varianzen (Mean Sq): ${a[2]} / ${b[2]} = ${a[3]}.`]],
    ];
    if (/e-/.test(a[4])) {
      aspects.push([['Der p-Wert ist kleiner als .001.', `${a[4]} ist wissenschaftliche Schreibweise für eine sehr kleine Zahl.`],
        [`Der p-Wert ist etwa ${a[4].split('e')[0]} und damit größer als .05.`, `${a[4]} ist wissenschaftliche Schreibweise für eine sehr kleine Zahl. Der p-Wert ist kleiner als .001.`]]);
    }
    return { prompt: `${design(v)}${pre(v.output)}<p>Welche Aussagen treffen zu?</p>`, options: statements(rng, aspects, 5) };
  },

  /* ---------------- E1: fehlenden Wert im Output berechnen ---------------- */
  aovGap(rng, pool, idx) {
    const v = pool.variants[idx]; const a = row(v.output, v.uv); const b = row(v.output, 'Residuals');
    const G = [
      { rowName: v.uv, col: 3, label: 'F-Wert', ans: [v.F, Number(a[2]) / Number(b[2])], how: `F = σ̂²<sub>zwischen</sub> / σ̂²<sub>innerhalb</sub> = ${a[2]} / ${b[2]} = ${a[3]}`, hint: 'F ist das Verhältnis der Varianz zwischen zur Varianz innerhalb.' },
      { rowName: v.uv, col: 2, label: 'Varianz zwischen (Mean Sq)', ans: [v.ms1, Number(a[1]) / v.df1], how: `σ̂²<sub>zwischen</sub> = QS<sub>zwischen</sub> / df<sub>zwischen</sub> = ${a[1]} / ${a[0]} = ${a[2]}`, hint: 'Varianz = Quadratsumme / Freiheitsgrade.' },
      { rowName: 'Residuals', col: 2, label: 'Varianz innerhalb (Mean Sq)', ans: [v.ms2, Number(b[1]) / v.df2], how: `σ̂²<sub>innerhalb</sub> = QS<sub>innerhalb</sub> / df<sub>innerhalb</sub> = ${b[1]} / ${b[0]} = ${b[2]}`, hint: 'Varianz = Quadratsumme / Freiheitsgrade.' },
      { rowName: 'Residuals', col: 0, label: 'df innerhalb', ans: [v.df2], exact: true, how: `df<sub>innerhalb</sub> = p · (n − 1) = ${v.k} · (${v.n} − 1) = ${v.df2}`, hint: 'df<sub>innerhalb</sub> = p · (n − 1).' },
      { rowName: v.uv, col: 0, label: 'df zwischen', ans: [v.df1], exact: true, how: `df<sub>zwischen</sub> = p − 1 = ${v.k} − 1 = ${v.df1}`, hint: 'df<sub>zwischen</sub> = p − 1.' },
    ];
    const g = rng.pick(G);
    const masked = v.output.split('\n').map((l) => {
      if (!l.startsWith(`${g.rowName} `)) return l;
      let i = -1;
      return l.slice(0, g.rowName.length) + l.slice(g.rowName.length).replace(/\S+/g, (t) => { i += 1; return i === g.col ? '?'.repeat(Math.max(t.length, 2)) : t; });
    }).join('\n');
    return {
      prompt: `${design(v)}<p>Pro Gruppe wurden n = ${v.n} Personen untersucht.</p>${pre(masked)}<p>Im Output fehlt ein Wert (<code>??</code>). <strong>Berechnen Sie ihn: ${g.label}.</strong></p>`,
      answers: g.ans, tolerance: g.exact ? 0 : Math.max(0.011, Math.abs(g.ans[0]) * 0.002), inputLabel: `${g.label} =`, hint: g.hint, solution: `<p>${g.how}</p>`,
    };
  },

  /* ---------------- E2: ω² aus dem Output ---------------- */
  aovOmega(rng, pool, idx) {
    const list = pool.variants.filter((x) => x.F > 1.5); const v = list[idx % list.length]; const F = Number(row(v.output, v.uv)[3]);
    const fs = ((F - 1) * v.df1) / v.N;
    return {
      prompt: `${design(v)}${pre(v.output)}<p>Berechnen Sie aus dem Output die Effektstärke <strong>ω²</strong>.</p><p class="instruction">Endergebnis auf 2 Nachkommastellen.</p>`,
      answers: [fs / (1 + fs), r2(fs) / (1 + r2(fs))], tolerance: 0.0051, inputLabel: 'ω² =',
      hint: 'Zuerst f² = (F − 1) · df<sub>Zähler</sub> / N, dann ω² = f² / (1 + f²). N ergibt sich aus den Freiheitsgraden.',
      solution: `<p>N = ${v.df1} + ${v.df2} + 1 = ${v.N}</p><p>f² = (${F} − 1) · ${v.df1} / ${v.N} = ${f2(fs)}</p><p>ω² = f² / (1 + f²) = <strong>${f2(fs / (1 + fs))}</strong></p>`,
    };
  },

  /* ---------------- E2: Tukey-Post-hoc ---------------- */
  tukeyOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const nSig = v.pv.filter(sig).length; const m = v.pv.length;
    const pair = (i) => {
      const t = `${v.a[i]} und ${v.b[i]} unterscheiden sich signifikant.`; const n = `${v.a[i]} und ${v.b[i]} unterscheiden sich nicht signifikant.`;
      const why = `Zeile „${v.a[i]} - ${v.b[i]}“: ${pText(v.pv[i])}.`;
      return sig(v.pv[i]) ? [[t, why], [n, why]] : [[n, why], [t, why]];
    };
    const big = rng.pick(v.est.map((_, i) => i).filter((i) => Math.abs(v.est[i]) > 0.01));
    const hi = v.est[big] > 0 ? [v.a[big], v.b[big]] : [v.b[big], v.a[big]];
    const dir = `Die Schätzung ist die Differenz ${v.a[big]} − ${v.b[big]}; sie ist ${v.est[big] > 0 ? 'positiv' : 'negativ'}, also hat ${hi[0]} den höheren Mittelwert.`;
    const wrongN = nSig === m ? m - 1 : nSig + 1;
    const aspects = rng.shuffle(v.pv.map((_, i) => i)).slice(0, 3).map(pair).concat([
      [[`In der Stichprobe hat ${hi[0]} einen höheren Mittelwert als ${hi[1]}.`, dir], [`In der Stichprobe hat ${hi[1]} einen höheren Mittelwert als ${hi[0]}.`, dir]],
      [[`Von den ${m} Paarvergleichen sind ${nSig} signifikant.`, `In ${nSig} Zeilen ist p < .05.`], [`Von den ${m} Paarvergleichen sind ${wrongN} signifikant.`, `In ${nSig} Zeilen ist p < .05.`]],
      [['Die p-Werte sind bereits für die Anzahl der Vergleiche korrigiert.', 'Unter der Tabelle steht „P value adjustment: tukey method“.'],
        ['Die p-Werte müssen noch für die Anzahl der Vergleiche korrigiert werden.', 'Unter der Tabelle steht „P value adjustment: tukey method“ – die Korrektur ist schon enthalten.']],
    ]);
    return { prompt: `${design(v)}<p>Die ANOVA war signifikant. Es folgt ein Post-hoc-Test:</p>${pre(v.output)}<p>Welche Aussagen treffen zu (α = .05)?</p>`, options: statements(rng, aspects, 5) };
  },

  /* ---------------- E2: Voraussetzungen prüfen ---------------- */
  aovAssumptions(rng, pool, idx) {
    const v = pool.variants[idx]; const lev = sig(v.levene); const bad = v.levels.filter((_, i) => sig(v.sh[i]));
    const g = rng.int(0, v.k - 1); const gs = sig(v.sh[g]);
    const swap = (cond, yes, no, why) => (cond ? [[yes, why], [no, why]] : [[no, why], [yes, why]]);
    const aspects = [
      swap(lev, 'Die Annahme der Varianzhomogenität ist verletzt.', 'Es gibt keinen Hinweis auf eine Verletzung der Varianzhomogenität.', `Levene-Test: ${pText(v.levene)}. Nur ein signifikantes Ergebnis weist auf eine Verletzung hin.`),
      swap(bad.length > 0, 'Die Normalverteilungsannahme ist in mindestens einer Gruppe verletzt.', 'In keiner Gruppe gibt es einen Hinweis auf eine Verletzung der Normalverteilung.', `Shapiro-Wilk-Tests: ${v.levels.map((l, i) => `${esc(l)} ${pText(v.sh[i]).replace('<', '&lt;')}`).join('; ')}.`),
      swap(gs, `In der Gruppe ${v.levels[g]} weicht die AV signifikant von der Normalverteilung ab.`, `In der Gruppe ${v.levels[g]} weicht die AV nicht signifikant von der Normalverteilung ab.`, `Shapiro-Wilk-Test für ${esc(v.levels[g])}: ${pText(v.sh[g]).replace('<', '&lt;')}.`),
      [['Ein signifikanter Levene-Test würde gegen Varianzhomogenität sprechen.', 'H<sub>0</sub> des Levene-Tests: Die Varianzen sind gleich.'],
        ['Ein signifikanter Levene-Test würde Varianzhomogenität bestätigen.', 'H<sub>0</sub> des Levene-Tests ist die Gleichheit der Varianzen. Ein signifikantes Ergebnis spricht dagegen.']],
      [['Der Levene-Test prüft die Varianzen der Gruppen, nicht ihre Mittelwerte.', 'Mittelwertsunterschiede prüft erst die ANOVA.'],
        ['Der Levene-Test prüft, ob sich die Gruppenmittelwerte unterscheiden.', 'Er prüft die Gleichheit der Varianzen. Mittelwertsunterschiede prüft die ANOVA.']],
    ];
    return { prompt: `${design(v)}<p>Vor der ANOVA werden die Voraussetzungen geprüft:</p>${pre(v.output, v.shapiro)}<p>Welche Aussagen treffen zu (α = .05)?</p>`, options: statements(rng, aspects, 4) };
  },

  /* ---------------- E2: passender APA-Bericht zur ANOVA ---------------- */
  aovApa(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p); const F = f2(v.F); const p = pText(v.p);
    const txt = (yes, stat) => `Die ANOVA zeigte ${yes ? 'einen' : 'keinen'} signifikanten Unterschied zwischen den Gruppen, ${stat}.`;
    const ms = f2(v.ms1) === F ? f2(v.ss1) : f2(v.ms1);
    return {
      prompt: `${design(v)}${pre(v.output)}<p>Welcher Bericht gibt das Ergebnis korrekt wieder?</p>`,
      options: [
        { text: txt(s, `F(${v.df1}, ${v.df2}) = ${F}, ${p}`), correct: true, explanation: 'Reihenfolge: F(df<sub>Zähler</sub>, df<sub>Nenner</sub>), F-Wert, p-Wert. Ist p kleiner als .001, schreibt man „p &lt; .001“.' },
        { text: txt(s, `F(${v.df2}, ${v.df1}) = ${F}, ${p}`), correct: false, explanation: 'Die Freiheitsgrade sind vertauscht: Zuerst steht df<sub>Zähler</sub> (zwischen), dann df<sub>Nenner</sub> (innerhalb).' },
        { text: txt(!s, `F(${v.df1}, ${v.df2}) = ${F}, ${p}`), correct: false, explanation: `Die Kennwerte stimmen, die Schlussfolgerung nicht: Das Ergebnis ist ${s ? '' : 'nicht '}signifikant.` },
        { text: txt(s, `F(${v.df1}, ${v.df2}) = ${ms}, ${p}`), correct: false, explanation: `${ms} ist nicht der F-Wert. Er steht in der Spalte F value: ${F}.` },
      ],
    };
  },

  /* ---------------- E3: summary(lm()) interpretieren ---------------- */
  regOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p); const up = v.b > 0; const pct = (v.r2 * 100).toFixed(1);
    const change = (b, u) => `Nimmt „${v.xl}“ um 1 Einheit zu, ${u ? 'steigt' : 'sinkt'} der vorhergesagte Wert für „${v.yl}“ um ${f2(Math.abs(b))}.`;
    const slopeWhy = `Die Steigung steht in der Zeile ${v.x} unter Estimate: b = ${f2(v.b)}.`;
    const aspects = [
      [[change(v.b, up), slopeWhy], rng.next() < 0.5 ? [change(v.b, !up), `${slopeWhy} Das Vorzeichen gibt die Richtung an.`] : [change(v.a, v.a > 0), `${f2(v.a)} ist der Y-Achsenabschnitt. ${slopeWhy}`]],
      [[`Bei „${v.xl}“ = 0 sagt das Modell für „${v.yl}“ einen Wert von ${f2(v.a)} vorher.`, 'Das ist der Y-Achsenabschnitt (Intercept).'],
        [`Bei „${v.xl}“ = 0 sagt das Modell für „${v.yl}“ einen Wert von ${f2(v.b)} vorher.`, `${f2(v.b)} ist die Steigung. Der Y-Achsenabschnitt (Intercept) beträgt ${f2(v.a)}.`]],
      s ? [['Die Steigung ist auf dem 5-%-Niveau signifikant von 0 verschieden.', `Zeile ${v.x}: ${pText(v.p).replace('<', '&lt;')}.`], ['Die Steigung ist auf dem 5-%-Niveau nicht signifikant von 0 verschieden.', `Zeile ${v.x}: ${pText(v.p).replace('<', '&lt;')} – die Steigung ist signifikant.`]]
        : [['Die Steigung ist auf dem 5-%-Niveau nicht signifikant von 0 verschieden.', `Zeile ${v.x}: ${pText(v.p)}. Der p-Wert des Intercepts ist hier nicht entscheidend.`], ['Die Steigung ist auf dem 5-%-Niveau signifikant von 0 verschieden.', `Zeile ${v.x}: ${pText(v.p)}. Der p-Wert des Intercepts ist hier nicht entscheidend.`]],
      [[`Das Modell klärt etwa ${pct} % der Varianz der AV auf.`, 'Das steht unter Multiple R-squared.'],
        [`Das Modell klärt etwa ${(Math.sqrt(v.r2) * 100).toFixed(1)} % der Varianz der AV auf.`, `R² = ${v.r2.toFixed(3)}, also etwa ${pct} %.`]],
      [[`Die Stichprobe umfasst N = ${v.N} Personen.`, `df = N − 2 = ${v.df}, also N = ${v.N}.`], [`Die Stichprobe umfasst N = ${v.df} Personen.`, `${v.df} sind die Freiheitsgrade (N − 2). N = ${v.N}.`]],
      [['Die Wirkrichtung muss aus der Theorie begründet werden, sie folgt nicht aus dem Output.', 'Die Regression unterstellt eine Richtung, sie prüft sie nicht.'],
        [`Der Output beweist, dass „${v.xl}“ die AV ursächlich beeinflusst.`, 'Die Regression unterstellt eine Richtung, sie prüft sie nicht.']],
    ];
    return { prompt: `<p>${esc(v.text)}</p>${pre(v.output)}<p>Welche Aussagen treffen zu?</p>`, options: statements(rng, aspects, 5) };
  },

  /* ---------------- E3: Wert vorhersagen ---------------- */
  regPredict(rng, pool, idx) {
    const v = pool.variants[idx]; const x0 = rng.int(Math.max(1, Math.ceil(v.xmin)), Math.floor(v.xmax));
    const est = (name) => Number(v.output.split('\n').find((l) => l.startsWith(`${name} `)).slice(name.length).trim().split(/\s+/)[0]);
    const a = est('(Intercept)'); const b = est(v.x);
    return {
      prompt: `<p>${esc(v.text)}</p>${pre(v.output)}<p>Welchen Wert sagt das Modell für „${esc(v.yl)}“ vorher, wenn „${esc(v.xl)}“ = <strong>${x0}</strong> ist?</p><p class="instruction">Endergebnis auf 2 Nachkommastellen; exakter oder gerundeter Rechenweg zählen beide.</p>`,
      answers: [a + b * x0, r2(a) + r2(b) * x0], tolerance: 0.011, inputLabel: 'ŷ =',
      hint: 'Lesen Sie a (Intercept) und b (Steigung) in der Spalte Estimate ab und setzen Sie ein: ŷ = a + b · x.',
      solution: `<p>ŷ = a + b · x = ${a} + (${b}) · ${x0} = <strong>${f2(a + b * x0)}</strong></p>`,
    };
  },

  /* ---------------- E4: passender APA-Bericht zur Regression ---------------- */
  regApa(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p); const p = pText(v.p);
    const t = (yes, b, df, tv) => `„${v.xl}“ ist ${yes ? 'ein' : 'kein'} signifikanter Prädiktor für „${v.yl}“, b = ${f2(b)}, t(${df}) = ${f2(tv)}, ${p}.`;
    return {
      prompt: `<p>${esc(v.text)}</p>${pre(v.output)}<p>Welcher Bericht gibt das Ergebnis korrekt wieder?</p>`,
      options: [
        { text: t(s, v.b, v.df, v.t), correct: true, explanation: 'Berichtet werden Steigung b, t-Wert mit df = N − 2 und p-Wert aus der Zeile des Prädiktors.' },
        { text: t(s, v.a, v.df, v.t), correct: false, explanation: `${f2(v.a)} ist der Y-Achsenabschnitt. Die Steigung ist b = ${f2(v.b)}.` },
        { text: t(s, v.b, v.N, v.t), correct: false, explanation: `Die Freiheitsgrade sind N − 2 = ${v.df}, nicht N = ${v.N}.` },
        { text: t(!s, v.b, v.df, v.t), correct: false, explanation: `Die Kennwerte stimmen, die Schlussfolgerung nicht: Die Steigung ist ${s ? '' : 'nicht '}signifikant.` },
      ],
    };
  },
};
