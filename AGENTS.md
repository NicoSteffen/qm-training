# QM-Training – Anweisungen für KI-Assistenten

Gilt für alle KI-Werkzeuge (Claude Code liest diese Datei über `CLAUDE.md`, OpenAI Codex und andere lesen `AGENTS.md` direkt).
Für Menschen: [`docs/admin-handbuch.md`](docs/admin-handbuch.md).

## Ziel
Interaktive Übungsplattform (HTML/JS) für die Module Quantitative Methoden I und II
(Bachelor Psychologie, Charlotte Fresenius Hochschule München, Lehrstuhl Psychologische Methodenlehre).
Ersetzt die bisherigen learnr/exams2learnr-Übungen (liegen unter `legacy/`).

## Weitere Dokumente (vor jeder Arbeit lesen)
- `docs/konzept.md`: Gesamtkonzept, Panel, Dozentenseite, interaktive Module, Vorgehen.
- `docs/fehlerliste.md`: Fehler, Prüfliste, Dubletten und Lücken der Altaufgaben.
- `docs/admin-handbuch.md`: Handbuch für Mitarbeitende (Gerät einrichten, Codes, Workflow). Bei Änderungen an Abläufen mitpflegen.
- `docs/prototyp-aenderungen.md`: Änderungsprotokoll; Abweichungen von Folien und Altaufgaben hier dokumentieren.
- `README.md`: technischer Überblick (Dateien, Runden/Varianten, Kompetenzberechnung).
- `Materials/`: Vorlesungsfolien QM I/II (Markdown für Inhalte, einzelne PDFs als Design-Referenz).
  Nicht in Git (enthält u. a. Zoom-Zugangsdaten). Fehlt der Ordner, Folieninhalte nicht erfinden, sondern nachfragen.

## Sicherheits- und Datenschutzregeln (nie verletzen)
- **Nicht ohne ausdrückliche Anweisung:** `npx wrangler deploy` (veröffentlicht live), `wrangler d1 execute --remote`
  (echte Datenbank), `wrangler secret …`, `git push`. Löschbefehle auf der Datenbank immer vorher bestätigen lassen.
- Keine Geheimnisse ins Repo: Dozenten-Token nur als Cloudflare-Secret `ADMIN_TOKEN`, Codes nur in D1.
  `worker/codes-*.csv|sql`, `worker/.dev.vars`, `Materials/`, `legacy/` nie committen (stehen in `.gitignore`).
- Keine echten Codes, Tokens oder Code-Listen lesen, ausgeben oder in Dateien schreiben.
- Dozentenseite (`admin/`): geschützter Endpunkt liefert ausschließlich Code, Modul, Semester + Fortschritt in %.
  Keine Fehler, keine Einzelantworten, keine Analysen – das erzwingt das Backend, nicht nur die UI. Diese Grenze nicht aufweichen.
- Datensparsam: keine Namen, keine IP-Speicherung, keine Logs, EU-Standort für D1, Löschbarkeit pro Semester.
- Entschlüsselungsdatei (Code ↔ Person) existiert nur intern beim Lehrstuhl, niemals im Projekt.

## Sprache und Stil
- Gesamte Oberfläche und alle Aufgaben auf Deutsch.
- Aufgaben beziehen sich auf psychologische Fragestellungen (klinisch, Diagnostik, Therapie, Kognition …).
- Begriffe, Formeln und Notation exakt wie in den Vorlesungsfolien (`Materials/`).
  Die Folien sind maßgeblich und können sich zwischenzeitlich geändert haben: Weichen Aufgaben (auch
  Altaufgaben) von den aktuellen Folien ab, Aufgaben direkt an die Folien anpassen und die Änderung
  dokumentieren (`docs/prototyp-aenderungen.md`). Nur wenn die Folien selbst unklar oder widersprüchlich sind: nachfragen.
- Design orientiert sich an den Folien des Lehrstuhls (Bordeaux `#621C37`, Pink `#EE0071`, siehe `assets/css/style.css`).

## Architektur
- Statisches HTML/CSS/JS mit ES-Modulen, **kein Build-Schritt, keine Abhängigkeiten im Frontend**. Keine Frameworks oder CDNs einführen.
- Veröffentlichung: Cloudflare Worker mit Static Assets (`worker/`) liefert App **und** API unter einer Adresse aus
  (Entscheidung 27.11.2026 statt GitHub Pages). Veröffentlicht wird nur, was `worker/scripts/build.mjs` kopiert
  (`index.html`, `app.html`, `trainer.html`, `admin/`, `assets/`, `data/`). Einrichtung: `docs/backend-einrichtung.md`.
- Live: <https://qm-training.cfhmethoden.workers.dev> (Cloudflare-Konto des Lehrstuhls, `account_id` fest in `worker/wrangler.toml`).
- Kostenlos-Tarif (Limits pro Tag: 100.000 geschriebene / 5 Mio. gelesene D1-Zeilen). Abfragen sparsam halten: keine Abfrage,
  die bei jeder Antwort alle Versuche eines Codes liest; keinen weiteren Index auf `attempts` ohne Not (kostet je Antwort eine Schreibzeile).
- Backend: Cloudflare Worker (`worker/src/index.js`) + Cloudflare D1 (`worker/schema.sql`, Speicherort EU).
  - Tabelle `codes`: gültige Codes + Modul (QM1/QM2) + Semester. Codes nur in D1, nie im Repo.
  - Tabelle `attempts`: code, task_id, variant, round, correct, revealed, attempt_no, timestamp.
  - Tabelle `hidden_semesters`: auf der Dozentenseite ausgeblendete Semester (Codes bleiben gültig, nichts wird gelöscht).
  - Admin-Endpunkte `/api/admin/progress`, `/api/admin/delete` (löscht Code + Versuche) und `/api/admin/semester` (aus-/einblenden), Bearer-Token.
- `assets/js/config.js`: auf `localhost` (außer Port 8787) läuft ein **simuliertes** Backend im localStorage (`backend.js`, MockServer).
- Code `test`: kein Schreiben ins Backend, Fortschritt nur im localStorage.
- Dozentenseite: ein Token für beide Module; nach der Anmeldung Wahl QM I/QM II, Semester-Filter, Kennzahlen (nur aus den %-Werten),
  Blöcke „In Bearbeitung“/„Abgeschlossen (100 %)“, Sortierung, CSV-Export je Semester, Löschen einzelner Codes,
  Semester ausblenden/wieder einblenden (Entscheidung 09.12.2026: ausgeblendete Codes bleiben für Studierende gültig).

## Festgelegte Entscheidungen
- Ein Code pro Modul (QM1 und QM2 getrennt). Format `xxxx-xxxx` (`worker/scripts/generate-codes.mjs`).
- Alle Einheiten sofort freigeschaltet.
- Aufgabe gilt als abgeschlossen, sobald sie richtig gelöst wurde (beliebig viele Versuche).
- „Lösung anzeigen“ nach 3 Fehlversuchen bei **allen** Aufgabentypen. Danach gibt es eine neue Variante
  aus demselben Themenpool („Neue Aufgabe zu diesem Thema“); gelöst ist die Aufgabe erst, wenn eine
  Variante richtig beantwortet wurde. Quote „auf Anhieb richtig“ ist nur für Studierende sichtbar.
- Nach 100 % (Einheit oder gesamt): Glückwunsch-Dialog mit „Neue Aufgaben generieren“ (Übungsrunde).
- Kompetenzcenter: Kompetenzbereiche modulweit, Bereiche aus mehreren Vorlesungen zusammengefasst
  (Logik in README/`assets/js/progress.js`).
- Statistiktrainer (`trainer.html`): freies Üben im händischen Rechnen, zählt nicht in Fortschritt/Kompetenz.
- Studierende sehen: Fortschritt in % (gesamt/Einheit), Kompetenzprofil nach Themen,
  Übungsbedarf, Wiederholung falscher Aufgaben, Weitermachen an der letzten Stelle.
- Rechen- und Output-Aufgaben unterscheiden sich pro Person (Variante deterministisch aus Code + Aufgaben-ID + Runde).

## Aufgaben – Regeln
- Aufgaben als Daten (JSON) mit stabiler `id`; **Änderungen am Inhalt dürfen IDs nie ändern** (daran hängt der
  Fortschritt aller Studierenden). Neue Aufgabe = neue ID. Aufgaben nur nach Rückfrage löschen.
- Jeder Slot braucht einen Themenpool, der groß genug für neue Varianten ist: Generator, R-Pool (≥ 200)
  oder 3–6 gleichwertige `items` bei Verständnisfragen. Jede Aufgabe hat ein `competency`.
- Muss von Hand ausgezählt werden (Urliste/Häufigkeitstabelle), gilt N ≤ 20.
- Rechenaufgaben immer über die Generatoren in `assets/js/trainer/tasks.js` (`calc`), damit Trainer und Übungen
  identisch rechnen. Rundung: Endergebnis 2 Nachkommastellen; exakter und gerundeter Rechenweg zählen beide.
- Aufgabentypen: Single/Multiple Choice, numerisch (mit Toleranz), Output-Interpretation,
  interaktive Module (Regler, Drag, Simulation).
- Jede Antwortoption hat eine eigene Erklärung, die den Aussagetext wiederholt.
- Reihenfolge der Aufgaben einer Einheit folgt der Reihenfolge der Folien.
- Interaktive Module: Freigegeben sind Normalverteilung (`nv`, E5) sowie `interactive` mit `corr` (Korrelation schätzen, E9),
  `hist` (Histogramm bauen, E2), `boxplot` (Boxplot zeichnen, E4) und `expected` (erwartete Häufigkeiten, E10).
  Für QM II zusätzlich freigegeben (04.12.2026): `value` (Wert im Output finden), `apa` (APA-Bericht zusammensetzen),
  `fvalue` (F-Wert einstellen), `regline` (Regressionsgerade anpassen), `interaction` (Interaktionsdiagramm bauen).
  Neue interaktive Module nur nach Rücksprache vorschlagen.
- **Abgelehnte Vorschläge – nicht erneut vorschlagen** (Entwürfe gelöscht, Stand 27.11.2026):
  - Verwerfungsbereich einstellen (Testrichtung/kritischer z-Wert per Regler, Entscheidung über H₀; E7/E8)
  - Stichprobenmittelwerte simulieren (Verteilung von x̄ bei variablem n, Standardfehler; E6)
  - Fläche unter der Standardnormalverteilung (z-Wert zu vorgegebener Wahrscheinlichkeit einstellen; E5)
  - Mittelwert als Balancepunkt (Linie verschieben, bis Σ(xᵢ − m) = 0; E2/E3)
  - α, β und Power (H₀-/H₁-Verteilung, kritischen Wert einstellen, Power ablesen; E7/E11)
- QM II: Schwerpunkt auf R-Outputs. Pools mit je ≥ 200 echten Outputs aus `tools/generate_pools_qm2.R`, Aussagen, Lücken und
  APA-Berichte baut `assets/js/qm2-outputs.js` je Variante neu. Kennwerte dort mit Dezimalpunkt (wie Output und Folien);
  p-Werte `p < .001`, sonst drei Nachkommastellen ohne führende Null.
- Bekannte Fehler der Altaufgaben: siehe `docs/fehlerliste.md`. Nicht ungeprüft übernehmen.
- Offene Unstimmigkeiten in den QM-II-Folien (Ende von `docs/prototyp-aenderungen.md`): keine Aufgaben darauf aufbauen.

## Aufgabenformat (Kurzreferenz)

Dateien: `data/catalog.json` (Module, Einheiten mit `file`, `competencies` mit `id`, `title`, `units`) und
`data/qm1|qm2/einheitXX.json` = `{ "module", "unit", "title", "tasks": [ … ] }`.

Pflicht in jeder Aufgabe: `id` (`qm1.e03.kurzname`, nur a–z, 0–9, `_`), `type`, `topic`, `competency` (aus `catalog.json`).
Texte sind HTML (`<p>…</p>`, `<strong>`); Zahlen im Fließtext mit Dezimalkomma (QM II-Kennwerte: Punkt).

| Variante | Felder | Beispiel-ID |
|---|---|---|
| Verständnisfrage mit Themenpool | `type: single\|multiple`, `items: [{ prompt, options: [{ text, correct, explanation }] }]` | `qm1.e01.begriffe_variable` |
| Rechenaufgabe (Trainer-Generator) | `type: numeric`, `calc: <id aus trainer/tasks.js>`, `check: <Index des Prüffelds>`, `contexts: [Einleitungssätze]` | `qm1.e02.mittelwert` |
| JS-Generator | `generator: <Name aus generators.js / qm2-outputs.js>` (+ `tolerance` bei numeric) | `qm1.e01.summe_quadrate` |
| R-Output | `type: output\|single\|numeric`, `generator`, `pool: "qm2/pools/<name>.json"` | `qm2.e01.anova_output` |
| Interaktiv | `type: interactive`, `module`, `prompt: ""` (+ `pool` bei `value`/`apa`) | `qm2.e05.interaktion_bauen` |
| Normalverteilung | `type: nv`, `prompt`, `solution` | `qm1.e05.nv_standardnormal` |

Eine `single`-Frage hat genau eine richtige Option. Neue Rechenaufgaben zuerst als `def(...)` in
`assets/js/trainer/tasks.js` anlegen (erscheinen dann auch im Statistiktrainer), dann per `calc` einbinden.
Neue Kompetenzbereiche/Einheiten in `data/catalog.json` eintragen.

## Prüfen und testen
1. **Immer** nach Änderungen an Aufgaben oder Generatoren (Node ≥ 20, im Projektordner):
   `node tools/check-tasks.mjs` – muss „Keine Fehler.“ melden. Hinweise prüfen, neue Hinweise vermeiden.
2. Im Browser ansehen: `python3 -m http.server 8000` → <http://localhost:8000>, Code `test`, geänderte Aufgaben
   inkl. falscher Antwort, „Lösung anzeigen“ und „Neue Aufgabe zu diesem Thema“ durchklicken; auch in schmaler Breite (Handy).
   Simuliertes Backend: Codes `demo1`–`demo3` (QM I), `demo4`, `demo5` (QM II); Dozentenseite `/admin/` akzeptiert lokal jedes Token.
3. Änderungen am Worker: lokal mit `npx wrangler dev` in `worker/` (lokale Testdatenbank, siehe `docs/backend-einrichtung.md`).
4. R-Pools nur bei Bedarf neu erzeugen (`Rscript tools/generate_pools_qm2.R`); das ändert die Varianten aller Studierenden.

## Arbeitsweise
- Vor Änderungen an Inhalten, die Definitionssache sein könnten: Folien prüfen; die Folien entscheiden.
- Iterativ und in kleinen, beschreibenden Commits (deutsch). Vor dem Committen `git status` prüfen.
- Varianten: JavaScript für interaktive und einfache Rechenaufgaben; in R vorab erzeugte Variantenpools
  (JSON) für Aufgaben mit echten R-Outputs (Details in `docs/konzept.md`, Abschnitt 3).
- Neue Entscheidungen der Lehrenden in dieser Datei festhalten (z. B. freigegebene/abgelehnte Module), Abläufe im Handbuch.
- Am Ende sagen, was geändert, was geprüft und was **nicht** geprüft wurde; Veröffentlichen (`npx wrangler deploy`)
  übernimmt die verantwortliche Person bzw. erst nach ausdrücklicher Freigabe.
