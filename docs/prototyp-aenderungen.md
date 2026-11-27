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
