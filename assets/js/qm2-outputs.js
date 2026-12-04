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

const design = (v) => `<p>${esc(v.text)} (AV: <code>${v.dv}</code>; UV: <code>${v.uv}</code> mit den ${v.unit || 'Gruppen'} ${v.levels.map(esc).join(', ')})</p>`;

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

/* ==================================================================== */
/* Einheiten 4–12                                                         */
/* ==================================================================== */
const pH = (p) => pText(p).replace('<', '&lt;').replace('>', '&gt;');
/** zutreffende und unzutreffende Fassung je nach Bedingung, gemeinsame Erklärung */
const either = (cond, yes, no, why) => (cond ? [[yes, why], [no, why]] : [[no, why], [yes, why]]);
const ask = '<p>Welche Aussagen treffen zu (α = .05)?</p>';
const multi = (rng, v, aspects, n = 5, extra = '') => ({ prompt: `<p>${esc(v.text)}</p>${extra}${pre(v.output)}${ask}`, options: statements(rng, aspects, n) });
const numeric = (prompt, label, answers, hint, solution, tolerance = 0.011) => ({
  prompt: `${prompt}<p class="instruction">Endergebnis auf 2 Nachkommastellen; exakter oder gerundeter Rechenweg zählen beide.</p>`, answers, tolerance, inputLabel: `${label} =`, hint, solution });
/** Schätzwerte (Spalte Estimate) wie im Output gedruckt */
const est = (output, name) => Number(output.split('\n').find((l) => l.startsWith(`${name} `)).slice(name.length).trim().split(/\s+/)[0]);
const estimates = (output) => { const L = output.split('\n'); const i = L.findIndex((l) => l.startsWith('(Intercept)')); const o = []; for (let k = i; L[k] && !L[k].startsWith('---'); k++) o.push(Number(L[k].trim().split(/\s+/)[1])); return o; };

/** Vier Berichte zu einem F-Test; andere = { name, F } eines anderen Effekts (falsche Zeile) */
function fReport(intro, ok, df1, df2, F, p, otherF) {
  const t = (yes, a, b, f) => `${intro(yes)}, F(${a}, ${b}) = ${f2(f)}, ${pText(p)}.`;
  return [
    { text: t(ok, df1, df2, F), correct: true, explanation: 'Reihenfolge: F(df<sub>Zähler</sub>, df<sub>Nenner</sub>), F-Wert, p-Wert – alles aus der Zeile des Effekts.' },
    { text: t(ok, df2, df1, F), correct: false, explanation: 'Die Freiheitsgrade sind vertauscht: Zuerst steht df<sub>Zähler</sub>, dann df<sub>Nenner</sub>.' },
    { text: t(!ok, df1, df2, F), correct: false, explanation: `Die Kennwerte stimmen, die Schlussfolgerung nicht: Der Effekt ist ${ok ? '' : 'nicht '}signifikant.` },
    { text: t(ok, df1, df2, f2(otherF) === f2(F) ? otherF + 1 : otherF), correct: false, explanation: `Der F-Wert gehört nicht zu diesem Effekt. Richtig ist F = ${f2(F)}.` },
  ];
}
const KORR = { keine: 'keine Korrektur', GG: 'die Greenhouse-Geisser-Korrektur', HF: 'die Huynh-Feldt-Korrektur' };
const korrWhy = (v) => (v.korr === 'keine' ? `Der Mauchly-Test ist nicht signifikant (${pH(v.mauchly)}): keine Korrektur nötig.`
  : `Der Mauchly-Test ist signifikant (${pH(v.mauchly)}). GG-ε = ${v.eps.toFixed(2)} ist ${v.korr === 'GG' ? 'kleiner als 0.75 → Greenhouse-Geisser' : 'mindestens 0.75 → Huynh-Feldt'}.`);
const korrAspects = (rng, v) => [
  either(sig(v.mauchly), 'Die Sphärizitätsannahme ist verletzt.', 'Es gibt keinen Hinweis auf eine Verletzung der Sphärizität.', `Mauchly-Test: ${pH(v.mauchly)}.`),
  [[`Für den F-Test der Messwiederholung wird ${KORR[v.korr]} verwendet.`, korrWhy(v)], [`Für den F-Test der Messwiederholung wird ${KORR[rng.pick(Object.keys(KORR).filter((k) => k !== v.korr))]} verwendet.`, korrWhy(v)]],
];

Object.assign(qm2Generators, {
  /* ---------------- E4 ---------------- */
  dummyOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const [r, g] = v.lv; const m1 = v.a + v.b;
    const code = `${v.g}${g}`;
    return multi(rng, v, [
      [[`Der Mittelwert der Gruppe „${r}“ beträgt ${f2(v.a)}.`, `„${r}“ ist die Referenz (0), ihr Mittelwert ist der Y-Achsenabschnitt.`], [`Der Mittelwert der Gruppe „${g}“ beträgt ${f2(v.a)}.`, `${f2(v.a)} ist der Mittelwert der Referenz „${r}“. Für „${g}“ gilt ${f2(v.a)} + (${f2(v.b)}) = ${f2(m1)}.`]],
      [[`Der Mittelwert der Gruppe „${g}“ beträgt ${f2(m1)}.`, `Y-Achsenabschnitt plus Steigung: ${f2(v.a)} + (${f2(v.b)}).`], [`Der Mittelwert der Gruppe „${g}“ beträgt ${f2(v.b)}.`, `${f2(v.b)} ist die Differenz zur Referenz. Der Mittelwert ist ${f2(m1)}.`]],
      either(sig(v.p), 'Die beiden Gruppen unterscheiden sich signifikant.', 'Die beiden Gruppen unterscheiden sich nicht signifikant.', `Zeile ${code}: ${pH(v.p)}.`),
      [['Ein unabhängiger t-Test mit gleichen Varianzen käme zum selben p-Wert.', 'Die Steigung entspricht der Mittelwertsdifferenz; beide Tests sind äquivalent.'], ['Ein unabhängiger t-Test mit gleichen Varianzen käme zu einem anderen p-Wert.', 'Die Steigung entspricht der Mittelwertsdifferenz; beide Tests sind äquivalent.']],
      [[`Die Gruppe „${r}“ ist die Referenzkategorie.`, `Im Output steht nur ${code}; die fehlende Kategorie ist die Referenz.`], [`Die Gruppe „${g}“ ist die Referenzkategorie.`, `Im Output steht ${code}; die fehlende Kategorie „${r}“ ist die Referenz.`]],
    ], 4);
  },
  confintOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const zero = v.lo < 0 && v.hi > 0; const mid = (v.lo + v.hi) / 2;
    return multi(rng, v, [
      either(!zero, 'Die Steigung ist signifikant von 0 verschieden.', 'Die Steigung ist nicht signifikant von 0 verschieden.', `Das KI der Steigung [${f2(v.lo)}; ${f2(v.hi)}] enthält die 0 ${zero ? '' : 'nicht'}.`),
      [[`Die geschätzte Steigung beträgt etwa ${f2(mid)}.`, 'Sie liegt genau in der Mitte des Konfidenzintervalls.'], [`Die geschätzte Steigung beträgt etwa ${f2(v.hi)}.`, `${f2(v.hi)} ist die obere Grenze. Die Steigung liegt in der Mitte: ${f2(mid)}.`]],
      [['Entscheidend für den Zusammenhang ist das Intervall der Steigung, nicht das des Y-Achsenabschnitts.', `Maßgeblich ist die Zeile ${v.x}.`], ['Entscheidend für den Zusammenhang ist das Intervall des Y-Achsenabschnitts.', `Maßgeblich ist die Zeile ${v.x}.`]],
      [['Bei einer deutlich größeren Stichprobe wäre das Intervall voraussichtlich schmaler.', 'Der Standardfehler sinkt mit wachsendem n.'], ['Bei einer deutlich größeren Stichprobe wäre das Intervall voraussichtlich breiter.', 'Der Standardfehler sinkt mit wachsendem n, das Intervall wird schmaler.']],
    ], 3);
  },
  /* ---------------- E5 ---------------- */
  anova2Output(rng, pool, idx) {
    const v = pool.variants[idx]; const p = v.a.length; const q = v.b.length; const r = row(v.output, 'Residuals');
    const e = (i, n) => either(sig(v.pv[i]), `${n} ist signifikant.`, `${n} ist nicht signifikant.`, `${pH(v.pv[i])}.`);
    return multi(rng, v, [
      e(0, `Der Haupteffekt ${v.A}`), e(1, `Der Haupteffekt ${v.B}`), e(2, `Die Interaktion ${v.A} x ${v.B}`),
      either(sig(v.pv[2]), `Die Wirkung von ${v.B} hängt signifikant von ${v.A} ab.`, `Es gibt keinen Hinweis darauf, dass die Wirkung von ${v.B} von ${v.A} abhängt.`, `Das prüft die Interaktion (Zeile ${v.A}:${v.B}): ${pH(v.pv[2])}.`),
      [[`Es handelt sich um eine ${p} x ${q} ANOVA.`, 'Stufenzahl = df des Haupteffekts + 1.'], [`Es handelt sich um eine ${p - 1} x ${q - 1} ANOVA.`, `Das sind die Freiheitsgrade. Die Stufenzahl ist jeweils um 1 größer: ${p} x ${q}.`]],
      [[`Alle drei F-Werte haben ${r[2]} im Nenner.`, 'Im Nenner steht immer die Residualvarianz (Mean Sq der Residuals).'], [`Alle drei F-Werte haben ${r[1]} im Nenner.`, `${r[1]} ist die Quadratsumme. Im Nenner steht die Residualvarianz ${r[2]}.`]],
    ]);
  },
  anova2Gap(rng, pool, idx) {
    const v = pool.variants[idx]; const names = [v.A, v.B, `${v.A}:${v.B}`]; const i = rng.int(0, 2); const a = row(v.output, names[i]); const r = row(v.output, 'Residuals');
    const masked = v.output.split('\n').map((l) => { if (!l.startsWith(`${names[i]} `)) return l; let k = -1; return names[i] + l.slice(names[i].length).replace(/\S+/g, (t) => { k += 1; return k === 3 ? '?'.repeat(t.length) : t; }); }).join('\n');
    return numeric(`<p>${esc(v.text)}</p>${pre(masked)}<p>Ein F-Wert fehlt (<code>??</code>). <strong>Berechnen Sie ihn.</strong></p>`, 'F', [v.F[i], Number(a[2]) / Number(r[2])],
      'F = geschätzte Varianz des Effekts / Residualvarianz.', `<p>F = ${a[2]} / ${r[2]} = <strong>${f2(v.F[i])}</strong></p>`, Math.max(0.011, v.F[i] * 0.003));
  },
  anova2Apa(rng, pool, idx) {
    const v = pool.variants[idx]; const i = rng.int(0, 2); const n = [`Der Haupteffekt ${v.A}`, `Der Haupteffekt ${v.B}`, `Die Interaktion ${v.A} x ${v.B}`][i];
    return { prompt: `<p>${esc(v.text)}</p>${pre(v.output)}<p>Welcher Bericht zu „${n.replace(/^D.. /, '')}“ ist korrekt?</p>`, options: fReport((y) => `${n} war ${y ? '' : 'nicht '}signifikant`, sig(v.pv[i]), v.df[i], v.dfr, v.F[i], v.pv[i], v.F[(i + 1) % 3]) };
  },
  /* ---------------- E6 ---------------- */
  multregOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const k = rng.int(0, 1); const o = 1 - k; const ch = (b, u) => `${u ? 'steigt' : 'sinkt'} der vorhergesagte Wert um ${f2(Math.abs(b))}`; const pct = (v.r2 * 100).toFixed(1);
    const s1 = (b, u) => `Nimmt „${v.xl[k]}“ um 1 Einheit zu und bleibt „${v.xl[o]}“ konstant, ${ch(b, u)}.`;
    return multi(rng, v, [
      [[s1(v.b[k], v.b[k] > 0), `Zeile ${v.x[k]}: b = ${f2(v.b[k])}.`], [s1(v.b[k], v.b[k] < 0), `Zeile ${v.x[k]}: b = ${f2(v.b[k])}. Das Vorzeichen gibt die Richtung an.`]],
      ...[0, 1].map((i) => either(sig(v.p[i]), `„${v.xl[i]}“ ist bei Konstanthaltung des anderen Prädiktors signifikant.`, `„${v.xl[i]}“ ist bei Konstanthaltung des anderen Prädiktors nicht signifikant.`, `Zeile ${v.x[i]}: ${pH(v.p[i])}.`)),
      [[`Das Modell erklärt ${pct} % der Varianz der AV.`, 'Multiple R-squared.'], [`Jeder der beiden Prädiktoren erklärt ${pct} % der Varianz der AV.`, `${pct} % erklären beide Prädiktoren gemeinsam.`]],
      either(sig(v.pF), 'Das Gesamtmodell erklärt signifikant Varianz.', 'Das Gesamtmodell erklärt nicht signifikant Varianz.', `Omnibustest in der letzten Zeile: F = ${f2(v.F)}, ${pH(v.pF)}.`),
      [['Die Größe der beiden Estimates lässt sich nicht direkt vergleichen, weil die Prädiktoren verschiedene Einheiten haben.', 'Für den Vergleich braucht man standardisierte Gewichte (β).'], ['Der Prädiktor mit dem größeren Estimate hat immer den größeren Vorhersagebeitrag.', 'Unstandardisierte Gewichte hängen von der Einheit ab. Für den Vergleich braucht man β.']],
    ]);
  },
  multregPredict(rng, pool, idx) {
    const v = pool.variants[idx]; const x = v.m.map((m) => Math.max(1, m + rng.int(-2, 2))); const a = est(v.output, '(Intercept)'); const b = v.x.map((n) => est(v.output, n));
    return numeric(`<p>${esc(v.text)}</p>${pre(v.output)}<p>Welchen Wert sagt das Modell für eine Person mit „${esc(v.xl[0])}“ = <strong>${x[0]}</strong> und „${esc(v.xl[1])}“ = <strong>${x[1]}</strong> vorher?</p>`, 'ŷ',
      [a + b[0] * x[0] + b[1] * x[1], r2(a) + r2(b[0]) * x[0] + r2(b[1]) * x[1]], 'ŷ = a + b₁ · x₁ + b₂ · x₂', `<p>ŷ = ${a} + (${b[0]}) · ${x[0]} + (${b[1]}) · ${x[1]} = <strong>${f2(a + b[0] * x[0] + b[1] * x[1])}</strong></p>`);
  },
  modelCompOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p); const n = v.xl[2];
    return multi(rng, v, [
      either(s, 'Modell 2 erklärt signifikant mehr Varianz als Modell 1.', 'Modell 2 erklärt nicht signifikant mehr Varianz als Modell 1.', `Modellvergleich: F = ${f2(v.F)}, ${pH(v.p)}.`),
      [[`Geprüft wird, ob „${n}“ die Modellpassung verbessert.`, `Nur dieser Prädiktor kommt in Modell 2 hinzu.`], ['Geprüft wird, ob mindestens einer aller drei Prädiktoren wirkt.', `Verglichen werden zwei Modelle, die sich nur in „${n}“ unterscheiden.`]],
      [['Die Modelle sind geschachtelt: Modell 2 enthält alle Prädiktoren von Modell 1.', 'Das ist die Voraussetzung für diesen Vergleich.'], ['Die Modelle sind nicht geschachtelt.', 'Modell 2 enthält alle Prädiktoren von Modell 1 und einen weiteren.']],
      [['Modell 2 hat die kleinere Residuenquadratsumme (RSS).', 'Ein zusätzlicher Prädiktor kann die RSS nur verkleinern oder gleich lassen.'], ['Modell 1 hat die kleinere Residuenquadratsumme (RSS).', 'In der Spalte RSS steht bei Modell 2 der kleinere Wert.']],
    ], 3);
  },
  vifOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const mx = Math.max(...v.vif); const k = v.vif.indexOf(mx); const hi = mx > 10;
    return multi(rng, v, [
      either(hi, 'Nach der Faustregel (größter VIF über 10) besteht ein Multikollinearitätsproblem.', 'Nach der Faustregel (größter VIF über 10) besteht kein Multikollinearitätsproblem.', `Der größte VIF beträgt ${f2(mx)}.`),
      [[`Die Toleranz von ${v.x[k]} beträgt ${f2(1 / mx)}.`, 'Toleranz = 1 / VIF.'], [`Die Toleranz von ${v.x[k]} beträgt ${f2(mx)}.`, `${f2(mx)} ist der VIF. Toleranz = 1 / VIF = ${f2(1 / mx)}.`]],
      [['Geprüft wird, ob die Prädiktoren zu stark miteinander korrelieren.', 'Das ist die Annahme, die nur bei multipler Regression hinzukommt.'], ['Geprüft wird, ob die Prädiktoren mit der AV korrelieren.', 'Der VIF betrifft nur die Beziehungen der Prädiktoren untereinander.']],
    ], 3);
  },
  /* ---------------- E7 ---------------- */
  interDsOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const [r, g] = v.lv; const b = v.b; const s1 = b[2] + b[3];
    const sl = (gr, x) => `In der Gruppe „${gr}“ verändert sich der vorhergesagte Wert pro Einheit „${v.xl}“ um ${f2(x)}.`;
    return multi(rng, v, [
      [[sl(r, b[2]), `Das ist die Steigung der Referenzgruppe (Zeile ${v.x}).`], [sl(g, b[2]), `${f2(b[2])} gilt für die Referenz „${r}“. Für „${g}“: ${f2(b[2])} + (${f2(b[3])}) = ${f2(s1)}.`]],
      [[sl(g, s1), `Steigung der Referenz plus Interaktion: ${f2(b[2])} + (${f2(b[3])}).`], [sl(g, b[3]), `${f2(b[3])} ist der Unterschied der Steigungen. Für „${g}“ ergibt sich ${f2(s1)}.`]],
      either(sig(v.p[3]), `„${v.g}“ moderiert den Zusammenhang signifikant.`, `„${v.g}“ moderiert den Zusammenhang nicht signifikant.`, `Das prüft die Interaktion (letzte Koeffizientenzeile): ${pH(v.p[3])}.`),
      either(sig(v.p[2]), `In der Gruppe „${r}“ ist die Steigung signifikant von 0 verschieden.`, `In der Gruppe „${r}“ ist die Steigung nicht signifikant von 0 verschieden.`, `Zeile ${v.x}: ${pH(v.p[2])}.`),
      [[`Ob die Steigung in der Gruppe „${g}“ von 0 verschieden ist, steht nicht direkt im Output.`, 'Dafür müsste man die Referenzkategorie tauschen.'], [`Ob die Steigung in der Gruppe „${g}“ von 0 verschieden ist, zeigt der p-Wert der Interaktion.`, 'Die Interaktion prüft nur, ob sich die beiden Steigungen unterscheiden.']],
    ], 4);
  },
  interDsSlope(rng, pool, idx) {
    const v = pool.variants[idx]; const e = estimates(v.output);
    return numeric(`<p>${esc(v.text)}</p>${pre(v.output)}<p>Wie groß ist die Steigung von „${esc(v.xl)}“ in der Gruppe <strong>„${v.lv[1]}“</strong>?</p>`, 'b', [e[2] + e[3], r2(e[2]) + r2(e[3])],
      'Steigung der Referenzgruppe plus Interaktionskoeffizient.', `<p>b = ${e[2]} + (${e[3]}) = <strong>${f2(e[2] + e[3])}</strong></p>`);
  },
  interDdMean(rng, pool, idx) {
    const v = pool.variants[idx]; const e = estimates(v.output); const [i, j] = rng.pick([[1, 0], [0, 1], [1, 1], [1, 1]]); const parts = [e[0], ...(i ? [e[1]] : []), ...(j ? [e[2]] : []), ...(i && j ? [e[3]] : [])]; const sum = parts.reduce((a, b) => a + b, 0);
    return numeric(`<p>${esc(v.text)}</p>${pre(v.output)}<p>Welcher Mittelwert ergibt sich für ${v.A} = <strong>„${v.a[i]}“</strong> und ${v.B} = <strong>„${v.b[j]}“</strong>?</p>`, 'Mittelwert', [sum, parts.reduce((a, b) => a + r2(b), 0)],
      'Beginnen Sie beim Intercept (beide Faktoren auf der Referenz) und addieren Sie alle Koeffizienten, die auf die Gruppe zutreffen.', `<p>${parts.map((x, k) => (k ? `(${x})` : x)).join(' + ')} = <strong>${f2(sum)}</strong></p>`);
  },
  interSsOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const [A, B] = v.xl; const b = v.b; const w3 = (x) => x.toFixed(3).replace('-', '−');
    return multi(rng, v, [
      [[`Bei durchschnittlicher Ausprägung von ${A} und ${B} wird ein Wert von ${f2(b[0])} vorhergesagt.`, 'Durch die Zentrierung steht 0 für den Durchschnitt; der Wert ist der Intercept.'], [`Wenn ${A} und ${B} den Rohwert 0 haben, wird ein Wert von ${f2(b[0])} vorhergesagt.`, 'Die Prädiktoren sind zentriert: 0 steht für den Durchschnitt, nicht für den Rohwert 0.']],
      either(sig(v.p[3]), `${B} moderiert den Zusammenhang zwischen ${A} und ${v.yl} signifikant.`, `${B} moderiert den Zusammenhang zwischen ${A} und ${v.yl} nicht signifikant.`, `Interaktionszeile: ${pH(v.p[3])}.`),
      [[`Pro Einheit ${B} verändert sich die Steigung von ${A} um ${w3(b[3])}.`, 'Das ist der Interaktionskoeffizient.'], [`Pro Einheit ${B} verändert sich der vorhergesagte Wert immer um ${w3(b[3])}.`, `${w3(b[3])} ist die Veränderung der Steigung von ${A}, nicht des vorhergesagten Werts.`]],
      [[`Die Steigung von ${A} (${f2(b[1])}) gilt bei durchschnittlicher Ausprägung von ${B}.`, `Bei zentrierter ${B} = 0 entfällt der Interaktionsterm.`], [`Die Steigung von ${A} (${f2(b[1])}) gilt bei jeder Ausprägung von ${B}.`, 'Im Modell mit Interaktion hängt die Steigung vom anderen Prädiktor ab.']],
    ], 3);
  },
  /* ---------------- E8 ---------------- */
  rmOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p);
    return multi(rng, v, [
      either(s, 'Es gibt einen signifikanten Zeiteffekt.', 'Es gibt keinen signifikanten Zeiteffekt.', 'Zeile Zeit; die korrigierten p-Werte führen hier zur selben Entscheidung.'),
      ...korrAspects(rng, v),
      [[`Es gab ${v.k} Messzeitpunkte.`, `df = p − 1 = ${v.df1}.`], [`Es gab ${v.df1} Messzeitpunkte.`, `${v.df1} sind die Freiheitsgrade (p − 1). Es waren ${v.k} Messzeitpunkte.`]],
      [[`Untersucht wurden ${v.n} Personen.`, `df<sub>Nenner</sub> = (p − 1) · (n − 1) = ${v.df2}, also n = ${v.n}.`], [`Untersucht wurden ${v.df2} Personen.`, `${v.df2} sind die Freiheitsgrade im Nenner. Es waren n = ${v.n} Personen.`]],
    ], 4);
  },
  rmEta(rng, pool, idx) {
    const v = pool.variants[idx]; const r = row(v.output, 'Zeit'); const A = Number(r[0]); const E = Number(r[2]);
    return numeric(`<p>${esc(v.text)}</p>${pre(v.output)}<p>Berechnen Sie das partielle <strong>η²</strong> für den Faktor Zeit.</p>`, 'η²p', [v.ss / (v.ss + v.sse), A / (A + E)],
      'η²<sub>p</sub> = QS<sub>A</sub> / (QS<sub>A</sub> + QS<sub>A x Vpn</sub>). Die Werte stehen unter Sum Sq und Error SS.', `<p>η²<sub>p</sub> = ${r[0]} / (${r[0]} + ${r[2]}) = <strong>${f2(A / (A + E))}</strong></p>`, 0.0055);
  },
  rmApa(rng, pool, idx) {
    const L = pool.variants.filter((x) => x.korr === 'keine'); const v = L[idx % L.length]; const ic = Number(row(v.output, '(Intercept)')[4]);
    return { prompt: `<p>${esc(v.text)}</p>${pre(v.output)}<p>Welcher Bericht zum Faktor Zeit ist korrekt?</p>`, options: fReport((y) => `Der Faktor Zeit hatte ${y ? 'einen' : 'keinen'} signifikanten Einfluss`, sig(v.p), v.df1, v.df2, v.F, v.p, ic) };
  },
  /* ---------------- E9 ---------------- */
  mixedOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const c = 'Auch die korrigierten p-Werte führen zur selben Entscheidung.';
    return multi(rng, v, [
      either(sig(v.pv[0]), 'Die Gruppen unterscheiden sich über alle Messzeitpunkte gemittelt signifikant.', 'Die Gruppen unterscheiden sich über alle Messzeitpunkte gemittelt nicht signifikant.', `Haupteffekt Gruppe: ${pH(v.pv[0])}.`),
      either(sig(v.pv[1]), 'Es gibt einen signifikanten Haupteffekt der Zeit.', 'Es gibt keinen signifikanten Haupteffekt der Zeit.', `Zeile Zeit: ${pH(v.pv[1])}. ${c}`),
      either(sig(v.pv[2]), 'Der zeitliche Verlauf unterscheidet sich signifikant zwischen den Gruppen.', 'Der zeitliche Verlauf unterscheidet sich nicht signifikant zwischen den Gruppen.', `Das prüft die Interaktion Gruppe:Zeit: ${pH(v.pv[2])}. ${c}`),
      ...korrAspects(rng, v),
      [['Der Haupteffekt Gruppe hat eine andere Prüfvarianz als der Zeiteffekt.', 'Das sieht man an den unterschiedlichen Werten unter Error SS und den Df.'], ['Alle drei Effekte haben dieselbe Prüfvarianz.', 'Bei Gruppe stehen andere Werte unter Error SS und den Df als bei Zeit.']],
    ]);
  },
  mixedApa(rng, pool, idx) {
    const L = pool.variants.filter((x) => x.korr === 'keine'); const v = L[idx % L.length]; const i = rng.int(0, 2); const n = ['Der Haupteffekt Gruppe', 'Der Haupteffekt Zeit', 'Die Interaktion Gruppe x Zeit'][i];
    return { prompt: `<p>${esc(v.text)}</p>${pre(v.output)}<p>Welcher Bericht zu „${n.replace(/^D.. /, '')}“ ist korrekt?</p>`, options: fReport((y) => `${n} war ${y ? '' : 'nicht '}signifikant`, sig(v.pv[i]), v.df1[i], v.df2[i], v.F[i], v.pv[i], v.F[(i + 1) % 3]) };
  },
  /* ---------------- E10 ---------------- */
  chi1Output(rng, pool, idx) {
    const v = pool.variants[idx]; const e = v.N / v.lv.length;
    return multi(rng, v, [
      either(sig(v.p), 'Die Verteilung weicht signifikant von einer Gleichverteilung ab.', 'Die Verteilung weicht nicht signifikant von einer Gleichverteilung ab.', `χ² = ${f2(v.x2)}, ${pH(v.p)}.`),
      [[`Unter H0 werden in jeder Kategorie ${f2(e)} Personen erwartet.`, `N / k = ${v.N} / ${v.lv.length}.`], [`Unter H0 werden in jeder Kategorie ${f2(v.N / (v.lv.length + 1))} Personen erwartet.`, `Erwartet werden N / k = ${v.N} / ${v.lv.length} = ${f2(e)}.`]],
      [[`Die Freiheitsgrade ergeben sich aus k − 1 = ${v.df}.`, `Es gibt k = ${v.lv.length} Kategorien.`], [`Die Freiheitsgrade ergeben sich aus N − 1 = ${v.df}.`, `df = k − 1; die Stichprobengröße N = ${v.N} spielt dafür keine Rolle.`]],
      [['Die AV ist nominalskaliert.', 'Ausgezählt werden Kategorien.'], ['Für den Test muss die AV intervallskaliert sein.', 'χ²-Tests werten Häufigkeiten nominalskalierter Variablen aus.']],
    ], 3);
  },
  chi2Output(rng, pool, idx) {
    const v = pool.variants[idx]; const R = v.a.length; const C = v.b.length; const i = rng.int(0, R - 1); const j = rng.int(0, C - 1); const rs = v.tab[i].reduce((a, b) => a + b, 0);
    return multi(rng, v, [
      either(sig(v.p), `${v.A} und ${v.B} hängen signifikant zusammen.`, `Es gibt keinen signifikanten Zusammenhang zwischen ${v.A} und ${v.B}.`, `χ² = ${f2(v.x2)}, ${pH(v.p)}.`),
      [[`Die Freiheitsgrade ergeben sich aus (${R} − 1) · (${C} − 1) = ${v.df}.`, 'df = (k − 1) · (l − 1).'], [`Die Freiheitsgrade ergeben sich aus ${R} · ${C} = ${R * C}.`, `df = (k − 1) · (l − 1) = ${v.df}.`]],
      [[`${v.tab[i][j]} Personen gehören gleichzeitig zu „${v.a[i]}“ und „${v.b[j]}“.`, 'Das ist die beobachtete Häufigkeit dieser Zelle.'], [`${rs} Personen gehören gleichzeitig zu „${v.a[i]}“ und „${v.b[j]}“.`, `${rs} ist die Zeilensumme von „${v.a[i]}“. In der Zelle stehen ${v.tab[i][j]}.`]],
      [['Die Nullhypothese lautet, dass die beiden Merkmale stochastisch unabhängig sind.', 'Daraus werden die erwarteten Häufigkeiten berechnet.'], ['Die Nullhypothese lautet, dass die beiden Merkmale zusammenhängen.', 'H<sub>0</sub> ist die stochastische Unabhängigkeit.']],
    ], 4);
  },
  chiEffect(rng, pool, idx) {
    const v = pool.variants[idx]; const R = Math.min(v.a.length, v.b.length); const q = v.x2 / (v.N * (R - 1));
    return numeric(`<p>${esc(v.text)}</p>${pre(v.output)}<p>Berechnen Sie die Effektstärke <strong>Cramérs Index (CI)</strong>. Insgesamt wurden N = ${v.N} Personen untersucht.</p>`, 'CI', [Math.sqrt(q), Math.sqrt(r2(q))],
      'CI = √(χ² / (N · (R − 1))) mit R = min(k; l).', `<p>R = min(${v.a.length}; ${v.b.length}) = ${R}</p><p>CI = √(${f2(v.x2)} / (${v.N} · ${R - 1})) = <strong>${f2(Math.sqrt(q))}</strong></p>`, 0.0055);
  },
  /* ---------------- E11 ---------------- */
  glmOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const or = Math.exp(v.b); const up = v.b > 0;
    const o = multi(rng, v, [
      [[`Steigt „${v.xl}“ um 1 Einheit, verändern sich die Odds für ${v.yl} um den Faktor ${f2(or)}.`, `Odds Ratio = e<sup>β</sup> = e<sup>${f2(v.b)}</sup>.`], [`Steigt „${v.xl}“ um 1 Einheit, verändert sich die Wahrscheinlichkeit für ${v.yl} um ${f2(v.b)}.`, `${f2(v.b)} ist die Veränderung der Log-Odds, nicht der Wahrscheinlichkeit.`]],
      either(sig(v.p), `„${v.xl}“ sagt ${v.yl} signifikant vorher.`, `„${v.xl}“ sagt ${v.yl} nicht signifikant vorher.`, `Zeile ${v.x}: ${pH(v.p)}.`),
      either(up, `Je höher „${v.xl}“, desto höher ist die geschätzte Wahrscheinlichkeit für ${v.yl}.`, `Je höher „${v.xl}“, desto niedriger ist die geschätzte Wahrscheinlichkeit für ${v.yl}.`, `Das Vorzeichen von β (${f2(v.b)}) gibt die Richtung an.`),
      [['Die Werte unter Estimate sind Log-Odds.', 'Erst durch Exponieren (e<sup>β</sup>) erhält man Odds.'], ['Die Werte unter Estimate sind Odds.', 'Unter Estimate stehen Log-Odds. Erst durch Exponieren (e<sup>β</sup>) erhält man Odds.']],
      [['Die AV ist dichotom.', 'Das zeigt family = "binomial".'], ['Die AV ist intervallskaliert.', 'family = "binomial" zeigt eine dichotome AV.']],
    ], 4);
    return o;
  },
  glmOr(rng, pool, idx) {
    const v = pool.variants[idx]; const b = est(v.output, v.x);
    return numeric(`<p>${esc(v.text)}</p>${pre(v.output)}<p>Um welchen Faktor verändern sich die Odds, wenn „${esc(v.xl)}“ um 1 Einheit steigt?</p>`, 'Faktor', [Math.exp(b), Math.exp(r2(b))],
      'Exponieren Sie den Koeffizienten: e<sup>β</sup>.', `<p>e<sup>${b}</sup> = <strong>${f2(Math.exp(b))}</strong></p>`);
  },
  glmCiOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p);
    return multi(rng, { text: v.text, output: v.ci }, [
      either(s, `„${v.xl}“ ist ein signifikanter Prädiktor.`, `„${v.xl}“ ist kein signifikanter Prädiktor.`, `Das KI des Odds Ratios [${f2(v.lo)}; ${f2(v.hi)}] enthält die 1 ${s ? 'nicht' : ''}. Bei Odds steht 1 für „kein Einfluss“.`),
      [['Entscheidend ist, ob das Intervall die 1 enthält.', 'Bei Odds bedeutet 1: kein Einfluss.'], ['Entscheidend ist, ob das Intervall die 0 enthält.', 'Das gilt für Log-Odds. Hier wurde exponiert, deshalb ist die 1 entscheidend.']],
      [[`Plausibel ist eine Veränderung der Odds um den Faktor ${f2(v.lo)} bis ${f2(v.hi)} pro Einheit „${v.xl}“.`, `Das sind die Grenzen in der Zeile ${v.x}.`], [`Plausibel ist eine Veränderung der Wahrscheinlichkeit um ${f2(v.lo)} bis ${f2(v.hi)} pro Einheit „${v.xl}“.`, 'Das Intervall gilt für die Odds, nicht für Wahrscheinlichkeiten.']],
    ], 3);
  },
  /* ---------------- E12 ---------------- */
  nonparamOutput(rng, pool, idx) {
    const v = pool.variants[idx]; const s = sig(v.p);
    const T = { U: ['den unabhängigen t-Test', 'Mann-Whitney U-Test', 'den beiden Gruppen'], W: ['den abhängigen t-Test', 'Wilcoxon-Test', 'den beiden Messzeitpunkten'], H: ['die einfaktorielle ANOVA', 'Kruskal-Wallis H-Test', 'den Gruppen'] };
    const [par, name, what] = T[v.art]; const oth = rng.pick(Object.keys(T).filter((k) => k !== v.art));
    const A = [
      either(s, `Es gibt einen signifikanten Unterschied zwischen ${what}.`, `Es gibt keinen signifikanten Unterschied zwischen ${what}.`, `${pH(v.p)}.`),
      [[`Der Test ist die nonparametrische Alternative für ${par}.`, `Es handelt sich um den ${name}.`], [`Der Test ist die nonparametrische Alternative für ${T[oth][0]}.`, `Es handelt sich um den ${name}, die Alternative für ${par}.`]],
      [['Der Test wertet Rangplätze aus.', 'Deshalb genügt Ordinalskalenniveau.'], ['Der Test vergleicht arithmetische Mittel.', 'Er wertet Rangplätze aus.']],
      [['Normalverteilung ist für diesen Test nicht erforderlich.', 'Nonparametrische Verfahren sind verteilungsfrei.'], ['Der Test setzt normalverteilte Daten voraus.', 'Nonparametrische Verfahren sind verteilungsfrei.']],
    ];
    if (v.art === 'H') A.push([[`Es wurden ${v.k} Gruppen verglichen.`, `df = p − 1 = ${v.df}.`], [`Es wurden ${v.df} Gruppen verglichen.`, `df = p − 1, also p = ${v.k} Gruppen.`]]);
    return multi(rng, v, A, 4);
  },
});

/* ==================================================================== */
/* Für die interaktiven Module „Wert im Output finden“ und „APA-Bericht“  */
/* ==================================================================== */
/** [Beschriftung, [[Zeile, n-te Zahl], …]] je Pool */
export function findables(kind, v) {
  const L = v.output.split('\n'); const at = (start, after) => { const o = after ? L.findIndex((l) => l.includes(after)) + 1 : 0; return L.findIndex((l, i) => i >= o && l.startsWith(start)); };
  const c = (start, n, after) => [at(start, after), n];
  switch (kind) {
    case 'anova': return [['den F-Wert', [c(`${v.uv} `, 3)]], ['die Varianz innerhalb (Residualvarianz)', [c('Residuals', 2)]], ['die Quadratsumme zwischen', [c(`${v.uv} `, 1)]], ['die Freiheitsgrade innerhalb', [c('Residuals', 0)]], ['den p-Wert', [c(`${v.uv} `, 4)]]];
    case 'regression': return [['die Steigung b', [c(`${v.x} `, 0)]], ['den Y-Achsenabschnitt a', [c('(Intercept)', 0)]], ['den Standardfehler der Steigung', [c(`${v.x} `, 1)]], ['den t-Wert der Steigung', [c(`${v.x} `, 2)]], ['den p-Wert der Steigung', [c(`${v.x} `, 3), c('F-statistic', 3)]], ['den Anteil der aufgeklärten Varianz (R²)', [c('Multiple R-squared', 0)]]];
    case 'multreg': return [[`die Steigung von ${v.x[0]}`, [c(`${v.x[0]} `, 0)]], [`die Steigung von ${v.x[1]}`, [c(`${v.x[1]} `, 0)]], [`den p-Wert von ${v.x[1]}`, [c(`${v.x[1]} `, 3)]], ['den F-Wert des Omnibustests', [c('F-statistic', 0)]], ['den p-Wert des Gesamtmodells', [c('F-statistic', 3)]], ['den Anteil der aufgeklärten Varianz (R²)', [c('Multiple R-squared', 0)]]];
    case 'rm': return [['den F-Wert des Zeiteffekts', [c('Zeit ', 4)]], ['den p-Wert des Mauchly-Tests', [c('Zeit ', 1, 'Mauchly')]], ['das Greenhouse-Geisser-Epsilon', [c('Zeit ', 0, 'GG eps')]], ['den nach Huynh-Feldt korrigierten p-Wert', [c('Zeit ', 1, 'HF eps')]], ['die Nennerfreiheitsgrade des Zeiteffekts', [c('Zeit ', 3)]]];
    case 'glm': return [['den Steigungsparameter β', [c(`${v.x} `, 0)]], ['die Log-Odds bei einem UV-Wert von 0', [c('(Intercept)', 0)]], ['den p-Wert der Steigung', [c(`${v.x} `, 3)]], ['den Standardfehler der Steigung', [c(`${v.x} `, 1)]]];
    default: throw new Error(kind);
  }
}

/** Lückensatz: Strings und Lücken { label, opts, ans } */
export function apaBlanks(kind, v, R) {
  const uniq = (a) => [...new Set(a.map(String))];
  const ps = (p, x) => uniq([pText(p), 'p < .001', 'p = .05', `p = ${x}`]);
  if (kind === 'regression') {
    const n = uniq([f2(v.b), f2(v.a), f2(v.t), f2(v.seb), v.df, v.N, f2(v.F)]);
    return [`„${v.xl}“ ist `, { label: 'ein oder kein', opts: ['ein', 'kein'], ans: sig(v.p) ? 'ein' : 'kein' }, ` signifikanter Prädiktor für „${v.yl}“, b = `, { label: 'Steigung', opts: n, ans: f2(v.b) }, ', t(', { label: 'Freiheitsgrade', opts: n, ans: String(v.df) }, ') = ', { label: 't-Wert', opts: n, ans: f2(v.t) }, ', ', { label: 'p-Wert', opts: ps(v.p, f2(v.t)), ans: pText(v.p) }, '.'];
  }
  let d; // { intro, F, df1, df2, p, more }
  if (kind === 'anova') d = { s: 'Die ANOVA zeigte', e: 'signifikanten Unterschied zwischen den Gruppen', F: v.F, a: v.df1, b: v.df2, p: v.p, more: [v.N, v.k, f2(v.ms1), f2(v.ms2)] };
  else if (kind === 'anova2') { const i = R.int(0, 2); d = { s: 'Es gab', e: ['signifikanten Haupteffekt ' + v.A, 'signifikanten Haupteffekt ' + v.B, `signifikanten Interaktionseffekt ${v.A} x ${v.B}`][i], F: v.F[i], a: v.df[i], b: v.dfr, p: v.pv[i], more: [v.N, ...v.F.map(f2)] }; }
  else d = { s: 'Es gab', e: ['signifikanten Haupteffekt der Gruppe', 'signifikanten Haupteffekt der Zeit', 'signifikanten Interaktionseffekt Gruppe x Zeit'][v.i], F: v.F[v.i], a: v.df1[v.i], b: v.df2[v.i], p: v.pv[v.i], more: [v.N, v.df2[0], v.df2[1], ...v.F.map(f2)] };
  const n = uniq([d.a, d.b, f2(d.F), ...d.more]);
  return [`${d.s} `, { label: 'einen oder keinen', opts: ['einen', 'keinen'], ans: sig(d.p) ? 'einen' : 'keinen' }, ` ${d.e}, F(`, { label: 'df Zähler', opts: n, ans: String(d.a) }, ', ', { label: 'df Nenner', opts: n, ans: String(d.b) }, ') = ', { label: 'F-Wert', opts: n, ans: f2(d.F) }, ', ', { label: 'p-Wert', opts: ps(d.p, f2(d.F)), ans: pText(d.p) }, '.'];
}
