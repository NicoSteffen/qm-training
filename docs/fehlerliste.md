# Fehlerliste Altaufgaben (Review vom 18.11.2026)

Bezieht sich auf `legacy/QM1` und `legacy/QM2`. Bei der Konvertierung jede Aufgabe gegen diese Liste prüfen.

## A. Bereits in den Altdateien korrigiert (sicher)
QM2: `VO11_MC_2`, `VO11_MC_9`, `VO12_MC_8` (Schlüssel) · `VO4_MC_StandardisierteReg2` (β = 1,5) ·
`VO2_MC_Tukey2` (HSD ≈ 1,75) · `VO1_MC_EinfaktorielleANOVA_df1` (df = N − k) · `VO1_MC_SystematischeVarianz` ·
`VO3_MC_LMInterpretation` · `VO6_MC_4` · `VO11_MC_4` (Odds vs. OR) · `VO4_Output6` (t für 95 %, σ̂ aus Output) ·
`VO8_Output2` („verdoppelt“) · `VO5_MC_2` (ordinal/disordinal)
QM1: `VO5_2` (disjunkt statt unabhängig) · `VO8_9` · `VO10_Outputs_1` · `VO10_6` · `VO6_8`

## B. Prüfliste – gegen die Folien abgleichen, dann entscheiden
1. QM1 `VO7_7`: p-Wert als „Wahrscheinlichkeit für den Fehler 1. Art“ – wird p als „Irrtumswahrscheinlichkeit“ gelehrt?
2. QM1 `VO7_uebung2`: Welche Formel steht unter „Bonferroni“ (α/k oder 1−(1−α)^(1/k))?
3. QM1 `VO5_2`: Axiom „0 ≤ P ≤ 1“ oder „P ≥ 0“?
4. QM1 `VO6_11`: Zufallsstichprobe als „zufällige Zuteilung von Eigenschaften“ definiert?
5. QM1 `VO5_zsd4`: IQ-Grenze ≈ 119,2 – Lösung 119 oder 120 (Rundungskonvention)?
6. QM2 `VO4_Output6`: KI für bedingten Mittelwert oder Prognoseintervall (mit „1 +“)? Nenner n·s_x² oder Σ(x−x̄)²?
7. QM2 `VO9_MC_8`: Sphärizitätskorrektur bei der Stichprobenplanung berücksichtigen? (Schlüssel vs. Erklärung)

## C. Fehlerhafte Erklärungen (Schlüssel stimmt)
- QM1 `VO1_MC_StichprobePopulation`: Erklärungen 1+2 aus Variablenrollen kopiert.
- QM1 `VO1_MC_ZentraleTendenz`: Erklärung SD lautet „Varianz ist …“.
- QM1 `VO6_1`: Erklärung Option 1 falsch kopiert.
- QM1 `VO4_Histogramm`: „Y-Achse“ → X-Achse.
- QM1 `VO7_8`: „obwohl H1 wahr“ → H0.
- QM1 `VO7_12`: „5 % auf beiden Seiten“ → 2,5 % je Seite.
- QM1 `VO5_zsd1`: „70. Perzentil“ → 30.; Verweis auf „vorherige Aufgaben“.
- QM1 `VO8_Output3`: „nicht signifikant (p < 0.05)“, englische Fragmente.
- QM2 `VO2_MC_omega`: „f² = 6,5“ → 0,108.
- QM2 `VO2_MC_eta1`: „beschreibt den F-Wert“ falsch.
- QM2 `VO7_Output2`: Bei 41.675,56 fehlt der Haupteffekt Weiterbildung, nicht die Interaktion.

## D. Unpräzise / strittig (bei Konvertierung präzisieren, ggf. Folien prüfen)
- QM1 `VO3_MC_Aussagen`: 68/95/99,7 % nur bei Normalverteilung.
- QM1 `VO3_MC_Varianz`: „durchschnittliche quadrierte Abweichung“.
- QM1 `VO2_MC_Modalwert`: Modus = Median nur bei unimodal-symmetrisch.
- QM1 `VO1_Num_Summe2`: Notation Σ(x_i − 1) eindeutig schreiben.
- QM2 `VO1_MC_Varianz_Rev`: angeben, ob durch n oder n−1 geteilt wird.
- QM1 `VO10_2` vs. `VO10_10`: erwartete Häufigkeit „> 5“ vs. „≥ 5“ vereinheitlichen.
- QM1 `VO10_3`: ω² ist ANOVA-Maß; für χ² Cohens w, φ, Cramérs V.
- QM1 `VO10_9`: 2×2 (df = 1) kann gerichtet getestet werden.
- QM2 `VO8_MC_2/5/6`: Sphärizität = gleiche Varianzen der Differenzwerte; einheitlich definieren.
- QM2 `VO7_MC_6`: R² vs. adj. R² unterscheiden.
- QM2 `VO7_MC_7`: Referenzkategorie beeinflusst Haupteffekte, nicht die Interaktion höchster Ordnung.
- QM2 `VO7_MC_1/5/8`: Haupteffekte im Interaktionsmodell = bedingte Effekte bei 0; widersprüchlich.
- QM2 `VO12_MC_4`: Bei Varianzheterogenität eher Welch-Test.
- QM1 `VO8_Output4`, QM2 `VO2_MC_Levene2`: „nicht signifikant → gegeben“ besser „kein Hinweis auf Verletzung“.
- QM2 `VO9_MC_11`: Titel der Abbildung verrät Lösung; x-Achse in `mixed.jpeg` und `plot1–4.png` heißt „Gruppe“ statt „Zeit“.
- QM2 `VO4_Output7`: Text sagt „standardisierte Residuen“, Plot zeigt rohe Residuals vs Fitted.
- QM2 `VO8_Output6`: unrealistische Werte (μ₀ bis 1000 Punkte).

## E. Technische Probleme (entfallen größtenteils mit Neuumsetzung)
- QM1 `VO1_MC_AbsoluteHaeufigkeit`/`RelativeHaeufigkeit`: doppelte Distraktoren, NA möglich.
- QM1 `VO3_Num_rechnen1_`: ohne Seed kann die „falsche“ Option zufällig richtig sein.
- `extol: 0` bei Zahlenaufgaben → Toleranz passend zur Rundung.
- Feedback bisher nur als unbeschriftete „Richtig./Falsch.“-Liste, englische UI.
- Ungenutzt/leer: QM1 `VO9_15`, `VO5_3`, `VO7_6`, `VO6_9.html`, `VO1_MC_Variablenrollen` (gut, einbinden);
  QM2 `VO4_MC_SESteigung`, `VO11_Outputs_1`, `VO1_Calc_ANOVA` (englisch), `VO7_Output4`.

## F. Dubletten (bei Konvertierung zusammenführen/ersetzen)
- Identisch: QM2 `VO2_MC_PostHoc1` = `VO2_MC_Tukey1` → ersetzen durch `TukeyHSD()`-Output.
- Identisch: QM2 `VO10` = QM1 `VO10` (16 Dateien) → QM2 neue χ²-Aufgaben (erwartete Häufigkeiten, Fisher, Cramérs V, McNemar).
- Fast gleich: QM2 `VO6_MC_5` ≈ `VO6_MC_7` (→ `car::vif()`-Output) · QM1 `VO8_Output3` ≈ `VO8_Output7` (→ Welch/abhängiger t-Test) ·
  QM1 `VO8_Output5` ≈ `VO8_Output6` · QM2 `LMEinsetzen` ≈ `LMEinsetzen2` · QM2 `VO4_MC_Homoskedastizitaet` ≈ `VO6_MC_6`.
- Starke Überlappung: QM1 Skalenniveau (`VO2_IQ/Mittelwert/Skalenniveau/Fussballteam`), `VO4_Graph/YAchse/Aussagen`,
  `Boxplot/Boxplot2/Whisker`, NV `VO5_10/13`, `VO6_8`, Korrelation `VO9_4/7/12/13`, `VO11_12`;
  QM2 Mann-Whitney `VO12_MC_5/6/7`, `VO11_MC_2/9`, Mixed-Interaktion `VO9_MC_2/5/11`.

## G. Fehlende Inhalte (neue Aufgaben)
- QM1: Diagnostik/Bayes (PPV), Binomialverteilung rechnen, lineare Transformation, z-Vergleich zweier Tests,
  `cor.test()`-Output, Cohens d aus t, Welch vs. Student, typische p-Wert- und KI-Fehlinterpretationen.
- QM2: `anova(m1, m2)`, Simple Slopes, `glm()`-Output mit `exp(coef)`, `kruskal.test`/`wilcox.test`/`friedman.test`-Outputs,
  Einheit 12 „Robuste Tests“ enthält nur nonparametrische Verfahren (Welch-ANOVA, getrimmte Mittel, Bootstrap ergänzen oder umbenennen).
