# Konzept QM-Training (Stand: 27.11.2026)

Ergänzt `AGENTS.md`. Hier steht das *Was* und *Warum*; `AGENTS.md` enthält die verbindlichen Regeln.

## 1. Rahmen
- Zielgruppe: Bachelor Psychologie CFH, Module QM I (Statistik I) und QM II (Statistik II).
- Offen für alle: Anmeldeseite mit Hinweis
  „Wenn Sie Studierende:r der Charlotte Fresenius Hochschule sind und im Modul Quantitative Methoden I bzw. II
  einen Code erhalten haben, melden Sie sich bitte mit Ihrem Code an. Wenn Sie nur testen möchten oder nicht an
  der CFH studieren, können Sie mit dem Code `test` üben.“
- Das vollständige Durcharbeiten (alle Aufgaben richtig gelöst) gilt als Seminarleistung.

## 2. Architektur
| Teil | Technik | Inhalt |
|---|---|---|
| Frontend | GitHub Pages, öffentliches Repo, lokal als RStudio-Projekt | HTML/CSS/JS, Aufgabendaten, Design |
| Backend | Cloudflare Worker | Code prüfen, Antworten speichern, Fortschritt ausliefern |
| Datenbank | Cloudflare D1 (EU-Standort) | `codes`, `attempts` |
| Dozentenseite | separate HTML-Seite, geschützter Endpunkt | nur Code + Fortschritt % |

- Codes: je Modul ein Code; kurz, aber nicht erratbar. Liegen nur in D1.
- `test`: Fortschritt nur im localStorage, keine Backend-Schreibzugriffe.
- Zuordnung Code ↔ Person: interne Entschlüsselungsdatei des Lehrstuhls, nie im Projekt.
- Datenschutz: datensparsam bauen; formale Klärung (DSB CFH, Löschfrist, Datenschutzhinweis) vor dem Live-Gang.

## 3. Varianten pro Person
- Variante deterministisch aus `hash(code + task_id)` → gleiche Aufgabe beim Neuladen, verschieden zwischen Personen.
- **Hybrid:**
  - Interaktive Aufgaben und einfache Rechenaufgaben (z-Werte, Varianz, F aus QS, Bonferroni …): in **JavaScript**,
    mit seedbarem Zufallsgenerator.
  - Output-Interpretation (`summary(lm)`, `t.test`, `aov_ez`, `emmeans`, `chisq.test` …): **in R vorab erzeugte
    Variantenpools** (z. B. 50 je Aufgabe) als JSON. Grund: echte R-Outputs statt nachgebauter Formatierung.
- Optional nach dem Lösen: „Neue Variante üben“ (zählt nicht zum Pflichtfortschritt).

## 4. Studierenden-Panel
- Fortschritt in % (gesamt und je Einheit), Weitermachen an der letzten Stelle.
- Quote „auf Anhieb richtig“ je Thema → Kompetenzprofil (Radar/Ampel).
- „Hier solltest du nochmal ran“: schwächste Themen mit Direktlinks.
- Wiederholungsstapel: falsch gelöste Aufgaben kehren später in neuer Variante zurück.
- Sicherheitsabfrage vor dem Abschicken („Wie sicher sind Sie?“) → Kalibrierungsfeedback.
- Inspiration: Mastery-Stufen (Khan Academy), Streaks (Duolingo), Seeing Theory, R Psychologist, „Guess the Correlation“.

## 5. Dozentenseite
- Tabelle: Code | Modul | Fortschritt % | zuletzt aktiv. Export als CSV.
- Keine Fehler, Einzelantworten oder Analysen – der Endpunkt liefert diese Daten technisch nicht aus.

## 6. Aufgabentypen
- Single/Multiple Choice, numerisch (mit Toleranz), Output-Interpretation, Lückentext.
- Feedback: jede Option mit eigener Erklärung inkl. Aussagetext; Hinweis vor Lösung möglich.

### Interaktive Module (Ideenliste)
> **Wichtig – Status der Liste:** Nur das Modul **Normalverteilung** (Regler für μ und σ, „Stellen Sie die Standardnormalverteilung ein“, Bestätigen-Button) ist von Nico freigegeben und kann sofort gebaut werden (es dient als interaktives Modul im Prototyp). **Alle anderen Module sind nur unverbindliche Vorschläge.** Nico möchte sie vor der Umsetzung im Chat einzeln durchgehen, weil sich viele seiner Einschätzung nach nicht gut eignen. Deshalb: kein weiteres Modul bauen, ohne dass Nico es freigegeben hat. Vorschläge von Claude Code sind willkommen, aber erst besprechen.

| Modul | Aufgabe | Einheit |
|---|---|---|
| Normalverteilung | Regler für μ und σ; „Stellen Sie die Standardnormalverteilung ein“ | QM I VO5 |
| Schätze r | Streudiagramm → Korrelation per Regler schätzen | QM I VO9 |
| Regressionsgerade | Gerade per Maus legen, Residuenquadrate und QS live | QM II VO3 |
| α, β, Power | H0/H1-Verteilungen, Flächen schraffiert; „n so wählen, dass Power ≥ .80“ | QM I VO7/11 |
| KI-Simulation | 100 KIs ziehen, Überdeckung von μ zählen | QM I VO6 |
| Zentraler Grenzwertsatz | Stichprobenmittelwerte aus schiefer Population | QM I VO6 |
| α-Kumulierung | 20 Tests auf Rauschen, Anteil „signifikant“ | QM I VO7 / QM II VO1 |
| ANOVA-Varianzzerlegung | Gruppenmittel per Regler, QS und F live | QM II VO1 |
| Interaktionsplot | aus Zellmitteln zeichnen, ordinal/disordinal zuordnen | QM II VO5/7 |
| Welcher Test? | Szenario durch Entscheidungsbaum klicken | QM I/II übergreifend |
| Diagnostik-Bayes | Prävalenz/Sensitivität/Spezifität, Icon-Array 1000 Personen, PPV | QM I VO5 |
| Fehler im Output | falsche Zahl/Interpretation anklicken | alle |
| APA-Ergebnisbericht | Lückentext aus Output füllen | alle |

## 7. Vorgehen
1. Prototyp: Login, Einheit 1 QM I mit 3–4 Aufgabentypen (inkl. ein interaktives Modul), Fortschrittspanel, Dozentenseite.
2. Gemeinsam testen, Design anpassen.
3. Konvertierung aller Altaufgaben (`legacy/`) mit Korrekturen aus `docs/fehlerliste.md`, Dubletten ersetzen.
4. Interaktive Module: zuerst gemeinsam mit Nico im Chat durchgehen und auswählen (siehe Hinweis in Abschnitt „Interaktive Module“), dann schrittweise ergänzen.
5. Datenschutz klären, Codes erzeugen, Live-Gang.
