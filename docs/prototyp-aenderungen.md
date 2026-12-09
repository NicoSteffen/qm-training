# Prototyp: Änderungen gegenüber den Altaufgaben (QM I, Einheit 1)

Stand: 27.11.2026. Abgeglichen mit `Materials/QMI/Statistik_I_01.Rmd` und `docs/fehlerliste.md`.
Alle Choice-Aufgaben: Optionsreihenfolge wird je Variante gemischt; jede Option hat eine eigene
Erklärung, die zusammen mit dem Aussagetext angezeigt wird (vorher nur „Richtig./Falsch.“).

## Übernommen mit Änderungen

| Neue `task_id` | Altaufgabe | Änderung |
|---|---|---|
| `qm1.e01.inferenzstatistik` | `VO1_MC_Inferenzstatistik` | Erklärungen nach Folien („schließende oder induktive Statistik“, „verallgemeinern“). |
| `qm1.e01.variablenrollen` | `VO1_MC_Variablenrollen` (bisher ungenutzt, Fehlerliste E) | Klinisches Beispiel (KVT vs. Warteliste) statt „Männer schlafen länger“. Option „Moderatorvariable“ → „Kontrollvariable“ (Moderator steht nicht in den Folien zu Einheit 1). |
| `qm1.e01.variablenarten_gewicht` | `VO1_MC_Variablenarten1` | Erklärungen präzisiert (latent = hypothetisches Konstrukt). |
| `qm1.e01.latente_variablen` | `VO1_MC_Variablenarten2` | Nur Erklärungen vereinheitlicht. |
| `qm1.e01.stoervariable` | `VO1_MC_Stoervariable` | Bild durch SVG ersetzt; Beispiel „Mathekompetenz“ → Achtsamkeitstraining/Konzentrationstest; Beispiel steht jetzt im Aufgabentext (Abbildung zeigte es nicht). |
| `qm1.e01.stichprobe_population` | `VO1_MC_StichprobePopulation` | **Fehlerliste C:** Erklärungen 1 + 2 waren aus Variablenrollen kopiert – neu geschrieben. |
| `qm1.e01.zentrale_tendenz` | `VO1_MC_ZentraleTendenz` | **Fehlerliste C:** Erklärung zur SD lautete „Varianz ist …“ – korrigiert. Option „unabhängiger t-Test“ → „Quartilabstand“ (Streuungsmaß laut Folie); Option „Modalwert“ ergänzt. |
| `qm1.e01.digitale_analyse` | `VO1_MC_Digitale` | Optionen an Folie „Anwendung von Statistik“ angelehnt (Iteration/Monte-Carlo). |
| `qm1.e01.haeufigkeitstabelle` | `VO1_MC_Haeufigkeitstabelle` | Bild → HTML-Tabelle; „Modus“ → „Modalwert“ (Folienbegriff); Erklärungen ausführlicher. Jetzt Generator mit psychologischen Themen und N = 10–20 (nachzählbar), Aussagen je Variante neu. |
| `qm1.e01.summe_quadrate` | `VO1_Num_Summe1` | MC → Zahleneingabe mit Variante pro Code; psychologischer Kontext; Rechenweg im Feedback. |
| `qm1.e01.summe_bereich` | `VO1_Num_Summe2` | **Fehlerliste D:** Notation eindeutig als Σ(xᵢ − c) mit Klammern. MC → Zahleneingabe, variable Grenzen/Konstante, Rechenregel Σc = n·c im Lösungsweg. |
| `qm1.e01.relative_haeufigkeit` | `VO1_MC_RelativeHaeufigkeit` + `VO1_MC_AbsoluteHaeufigkeit` | **Fehlerliste E:** doppelte Distraktoren/NA entfallen. Zusammengeführt zu einer Zahleneingabe (relative Häufigkeit in %, Diagnosen der Hochschulambulanz). Exaktes Ergebnis und gerundetes Zwischenergebnis werden laut Folie „Prüfung: Hinweise zu Rechenaufgaben“ beide akzeptiert. |

## Neu

| `task_id` | Inhalt |
|---|---|
| `qm1.e01.output_haeufigkeit` | Output-Interpretation `table()` / `prop.table()` (Leitlinienverfahren, vgl. Folie „Aufgabe 4“); 200 Varianten aus `tools/generate_pools.R`. |
| `qm1.e05.nv_standardnormal` | Freigegebenes Normalverteilungs-Modul (Einheit 5). |

| Neue `task_id` | Altaufgabe | Änderung |
|---|---|---|
| `qm1.e01.begriffe_variable` | `VO1_MC_Alter` | Schlüssel wertete „Variable“ **und** „Daten“ als richtig. Nach den Folien („Variable = interessierendes Merkmal …“, „Merkmalsausprägung = konkrete Erscheinungsform“) neu formuliert: Das *Merkmal* „Alter“ ist eine Variable; eindeutige Distraktoren Merkmalsausprägung, Datensatz, Datenbank, statistisches Verfahren. |

## Verschoben

| Altaufgabe | Grund |
|---|---|
| `VO1_MC_Hypothesen1–4` | Kriterien wissenschaftlicher Hypothesen stehen in den aktuellen Folien in Einheit 7 („Hypothesen und Hypothesentests“) → werden dort umgesetzt. |

## Weitere Anpassungen

- Reihenfolge der Aufgaben folgt jetzt der Folienreihenfolge von Einheit 1 (Begriffe → Variablen → Population/Stichprobe → Deskriptiv/Inferenz → Summenzeichen → Häufigkeiten).
- „Lösung anzeigen“ nach 3 Fehlversuchen bei allen Aufgabentypen; danach neue Variante aus dem Themenpool (Stand 27.11.2026, ersetzt die vorherige Regel „nur Zahleneingaben“).
- Neue gleichwertige Items (gleicher Slot, gleiche Folieninhalte) für: `begriffe_variable` (+2), `variablenarten_gewicht` (+2),
  `latente_variablen` (+1, manifest), `variablenrollen` (+2, AV / Kontrollvariable), `stoervariable` (+1), `stichprobe_population` (+1),
  `zentrale_tendenz` (+1, Streuungsmaße), `inferenzstatistik` (+1, „keine Inferenzstatistik bei Vollerhebung“).
- R-Pool `output_haeufigkeit` von 50 auf 200 Varianten erweitert.

## Statistiktrainer (legacy/Statistiktrainer → trainer.html)

Alle 48 Aufgabentypen der Shiny-App übernommen; Rechenwege und Rundungsregeln wie im Original. Abweichungen:

- Kein R/MathJax mehr: Formeln als MathML, Verteilungsfunktionen in JavaScript (Werte gegen R geprüft), Grafiken als SVG.
- Neu: optionale Felder zum Selbstprüfen (mit Toleranz für Rundungsunterschiede) und Auswahl „H0 verwerfen/beibehalten“.
- Datenerzeugung: Streuungsfaktor 0,2–0,8 statt 0,1–2 (weniger negative/extreme Werte), Korrelation über ρ statt
  `mvrnorm` mit Standardabweichungen als Varianzen (konnte im Original fehlschlagen), Modalwert immer eindeutig.
- Unabhängiger t-Test: p-Wert mit df = n₁ + n₂ − 2 (Original: Welch-df; t-Wert bei gleich großen Gruppen identisch).
- Offen: Formeln/Notation mit den aktuellen Folien abgleichen (z. B. „Levene-Test“ als F-Test der Varianzen, Quartilsregel).

## Stand 27.11.2026 (2): Abgleich Trainer ↔ Folien, QM I vollständig angelegt

**Einheitliche Berechnung:** Rechenaufgaben der Einheiten nutzen jetzt dieselben Generatoren wie der Statistiktrainer
(`numeric` mit `calc`). Rundungsregel laut Folie „Prüfung: Hinweise zu Rechenaufgaben“: Endergebnis auf 2 Nachkommastellen,
Zwischenergebnisse exakt **oder** auf 2 Nachkommastellen gerundet – beide Ergebnisse werden akzeptiert. Kritische Werte wie in der Tabelle.

**Trainer an Folien angepasst:**
- Bonferroni wie Einheit 7: α<sub>adj</sub> = 1 − (1 − α)<sup>1/k</sup> (vorher α/k). *Hinweis:* Fachlich ist das die Šidák-Formel; α/k ist die übliche Bonferroni-Formel. Bitte bei Gelegenheit in den Folien prüfen.
- F-Test: größere Varianz im Zähler, F<sub>krit</sub>(1 − α/2); Bezeichnung „F-Test (Levene-Test)“ wie in Einheit 8.
- χ²: Notation f<sub>e</sub>; φ über (a·d − b·c)/√… (Einheit 10); Cramérs Index CI mit R = min(k; l); neu ŵ² = χ²/N.
- η² und ω² über f<sub>s</sub>² bzw. f² (QM II, Einheit 2) – Ergebnis identisch, Rechenweg wie in den Folien.
- Quartilabstand q<sub>A</sub>, Spannweite R = x<sub>n</sub> − x<sub>1</sub>; Kovarianz/Korrelation wie Einheit 9.
- Neu: z-Test (Gauß-Test), Welch-Test (df abrunden), Cohen's d aus t, Mittelwert aus Häufigkeitstabelle, gemeinsamer Mittelwert,
  Laplace/Komplement, Binomial E/Var, Wahrscheinlichkeit bei NV, Standardfehler, χ²-Freiheitsgrade, R².
- Endergebnisse einheitlich mit 2 Nachkommastellen (vorher teils 3).
- FDR (Benjamini-Hochberg) steht in den QM-II-Folien nur als R-Option, ohne Formel – im Trainer unverändert.

**QM I, Einheiten 2–12 neu angelegt** (106 Slots insgesamt): je Einheit Verständnisfragen nach den Folien (mehrere Items pro Slot)
und Rechenaufgaben mit psychologischen Kontexten. Altaufgaben VO2–VO11 wurden nicht 1:1 übernommen; Inhalte stammen aus den aktuellen Folien.
Hypothesen (ehem. `VO1_MC_Hypothesen1–4`) jetzt in Einheit 7 (`qm1.e07.hypothese_kriterien`, Mehrfachauswahl der verletzten Kriterien wie in den Folien).

**Hinweise zu Folieninhalten (bewusst nicht als Aufgabe umgesetzt):**
- p-Wert wird in Einheit 7 als „Wahrscheinlichkeit für den Fehler erster Art“ beschrieben (Fehlerliste B1) – dazu keine Aufgabe, bis geklärt.

**Interaktive Module:** Entwürfe A–E unter `labor.html` (nicht in den Aufgaben, zählt nirgends) – Entscheidung durch das Team.

## Interaktive Module – Freigabe A, B, E (27.11.2026)

Freigegeben und im Aufgabenpool (Typ `interactive`, Varianten je Code/Runde, „Lösung anzeigen“ nach 3 Fehlversuchen):

| `task_id` | Modul | Inhalt |
|---|---|---|
| `qm1.e02.histogramm_bauen` | `hist` | Urliste (N = 12–20) → Histogramm der absoluten Häufigkeiten einstellen |
| `qm1.e04.boxplot_zeichnen` | `boxplot` | Median, Quartile (Folienregel) und Whisker per Regler; gelegentlich mit Ausreißer |
| `qm1.e09.korrelation_schaetzen` | `corr` | r aus dem Streudiagramm schätzen (Toleranz ± 0,15), Einordnung nach Cohen |

Weiterhin Entwürfe in `labor.html`: C (Verwerfungsbereich), D (Stichprobenmittelwerte), neu F (Fläche unter N(0,1)),
G (erwartete Häufigkeiten), H (Mittelwert als Balancepunkt), I (α, β und Power).

## Interaktive Module – Abschluss der Auswahl (27.11.2026)

- Freigegeben zusätzlich: G „Erwartete Häufigkeiten eintragen“ → `qm1.e10.erwartete_haeufigkeiten` (Modul `expected`, Einheit 10).
- Abgelehnt und gelöscht: C, D, F, H, I (Liste in `AGENTS.md`, vormals `CLAUDE.md`, damit sie nicht erneut vorgeschlagen werden).
- Vorschauseite `labor.html` entfernt.

## QM II – Prototyp (04.12.2026)

Einheiten 1–4 mit 15 Aufgaben, davon 9 zu R-Outputs (Pools: `anova`, `tukey`, `voraussetzungen`, `regression`, je 200 Varianten).
Entwürfe interaktiver Aufgaben: `entwuerfe/index.html` (A Wert im Output finden, B APA-Bericht zusammensetzen, C F-Wert einstellen,
D Regressionsgerade anpassen, E Interaktionsdiagramm bauen).

**Auffälligkeiten in den QM-II-Folien (bitte prüfen, nicht in Aufgaben übernommen):**
- Einheit 2, Stichprobenumfangsplanung: `pwr.anova.test` liefert n = 106.5 **pro Gruppe**; die Folie nennt N = 106 insgesamt (richtig: 3 · 107 = 321).
- Einheit 4, Signifikanztest der Steigung: H₁ ist ungerichtet, verwendet wird aber der einseitige kritische Wert 1.734 (zweiseitig, df = 18: 2.101).
- Einheit 7, Berichte: Zwei verschiedene Beispiele nennen denselben Wert F = 796.8, R² = .92 (vermutlich kopiert).
- Einheit 8/9, Sphärizität: definiert als gleiche Varianzen der Faktorstufen; fachlich sind es die Varianzen der **Differenzen** zwischen den Stufen.

## QM II – vollständig umgesetzt (04.12.2026)

- 74 Aufgaben in 12 Einheiten, davon 44 zu R-Outputs (20 Pools mit je 200 Varianten) und 13 interaktive.
- Alle fünf Entwürfe freigegeben und im Aufgabenpool: `value` (E1, 3, 6, 8, 11), `apa` (E2, 4, 5, 9), `fvalue` (E1),
  `regline` (E3), `interaction` (E5). `expected` aus QM I wird in E10 wiederverwendet. Ordner `entwuerfe/` entfernt.
- Neue Rechenaufgaben (auch im Statistiktrainer): Tukey HSD, F-Wert der 2-faktoriellen ANOVA, Freiheitsgrade im Mixed Design,
  logistische Funktion, U-Test, Wilcoxon-Test, Kruskal-Wallis-Test.
- Sphärizität: gefragt werden nur Mauchly-Test und Korrektur, nicht die Definition (siehe Auffälligkeiten oben).
- Daten werden bei Verbindungsabbruch automatisch erneut geladen (`assets/js/catalog.js`).

## QM I – Aufgabenausbau (09.12.2026)

- Einheit 12 („Übungsaufgaben Schritt für Schritt“) entfernt (`data/qm1/einheit12.json`, `catalog.json`): reine Wiederholung.
- Ziel: mind. 10 Aufgaben je Einheit (E11 Effektstärke/Power bewusst kleiner), 3–5 Fassungen je Verständnisaufgabe.
  Rechen- und Output-Aufgaben haben weiterhin Generatoren bzw. Pools mit vielen Varianten.
- Stand: 118 Aufgaben (vorher 103 ohne E12); 15 neue Verständnisaufgaben; Fassungen von Verständnisaufgaben 122 → 212.
  Jede Verständnisaufgabe hat jetzt mind. 3 Fassungen. Alle neuen Inhalte stammen aus den Vorlesungsfolien.
- Neue Aufgaben: `qm1.e03.quantile`, `qm1.e03.schiefe`, `qm1.e03.stichprobenbeschreibung`, `qm1.e04.uni_bi_multivariat`,
  `qm1.e04.whisker_regel`, `qm1.e05.binomial_eigenschaften`, `qm1.e06.schaetzfunktion`, `qm1.e06.standardfehler_konzept`,
  `qm1.e06.t_verteilung`, `qm1.e07.testverteilung`, `qm1.e07.p_wert`, `qm1.e08.voraussetzungen_pruefen`,
  `qm1.e08.abhaengig_prinzip`, `qm1.e09.zusammenhang_begriff`, `qm1.e09.korrelation_hypothesen`.
- Bestehende Aufgaben mit nur einer Frage auf `items` umgestellt (IDs unverändert).

**Auffälligkeiten in den QM-I-Folien (bitte prüfen, nicht in Aufgaben übernommen):**
- Einheit 7: Der p-Wert wird als „Wahrscheinlichkeit für den Fehler 1. Art“ bezeichnet. Das ist α; p ist P(Ergebnis | H₀).
- Einheit 8, „Bewertung des t-Werts“: „Wahrscheinlichkeit des t-Werts gibt Wahrscheinlichkeit an, ob Nullhypothese zutrifft“ –
  widerspricht der Fehlinterpretation in Einheit 7.
- Einheit 8 vs. 11: In E8 heißt die Formel mit gewichteter gepoolter SD „Cohen's d“, in E11 ist dieselbe Formel „Hedge's g“,
  und Cohen's d nutzt dort √((s₁² + s₂²)/2).

## QM II – Verständnisfragen ausgebaut (09.12.2026)

- 49 neue Verständnisaufgaben aus den Vorlesungsfolien, je 3–5 Fassungen: 74 → 123 Aufgaben, jede Einheit hat jetzt 10–11.
  Fassungen von Verständnisaufgaben: 37 → 217. Rechen-, Output- und interaktive Aufgaben unverändert.
- Neue IDs je Einheit:
  E1 `alpha_kumulierung`, `varianzzerlegung`, `f_interpretation`, `freiheitsgrade` ·
  E2 `f_und_t`, `posthoc`, `voraussetzungen_anova` ·
  E3 `korrelation_regression`, `kleinste_quadrate`, `einsatz_regression`, `bestimmtheitsmass` ·
  E4 `dummy_kodierung`, `regressionsgewichte`, `steigung_signifikanz`, `modellannahmen` ·
  E5 `nomenklatur`, `f_bruch`, `interaktion_logik` ·
  E6 `regressionsebene`, `hypothesentests`, `modellvergleich_konzept`, `multikollinearitaet` ·
  E7 `interaktionsarten`, `kovariate`, `referenzkategorie`, `zentrierung`, `koeffizienten_lesen` ·
  E8 `varianzquellen`, `f_test_rm`, `voraussetzungen_rm`, `effekt_format` ·
  E9 `design`, `effekte_hypothesen`, `pruefvarianz_konzept`, `sphaerizitaet_mixed`, `ergebnisse_lesen` ·
  E10 `eindimensional`, `nominaldaten`, `kontingenz`, `effektstaerke_chi` ·
  E11 `logistische_funktion`, `odds_logodds`, `inferenz`, `multipel` ·
  E12 `nonparametrisch`, `rangbildung`, `u_test_logik`, `wilcoxon_vorgehen`, `kruskal_wallis` (jeweils mit Präfix `qm2.eNN.`).
- Sphärizität weiterhin nur über Mauchly-Test und Korrektur abgefragt (siehe Auffälligkeiten 04.12.2026).

**Weitere Auffälligkeiten in den QM-II-Folien (bitte prüfen, nicht in Aufgaben übernommen):**
- Einheit 6, Vorhersagewerte: „Modellfehler 60.43 − 53 = 7.43“. Nach der Definition aus Einheit 3 (ε = y − ŷ) ist das Residuum −7.43.
- Einheit 7, stetig × stetig: Die Folie nennt „UV: IQ, Moderator: Erfahrung“; die Frage ist aber, ob Intelligenz den Effekt der
  Konfrontationsbereitschaft moderiert (UV Konfrontation, Moderator IQ).
- Einheit 12, Wilcoxon-Test: W = |min(ΣR₊ · ΣR₋)| – gemeint ist das Minimum der beiden Rangsummen (Komma statt Malpunkt).
