# QM-Training – Projektanweisungen für Claude

## Ziel
Interaktive Übungsplattform (HTML/JS) für die Module Quantitative Methoden I und II
(Bachelor Psychologie, Charlotte Fresenius Hochschule München, Lehrstuhl Psychologische Methodenlehre).
Ersetzt die bisherigen learnr/exams2learnr-Übungen (liegen unter `legacy/`).

## Weitere Dokumente (vor jeder Arbeit lesen)
- `docs/konzept.md`: Gesamtkonzept, Panel, Dozentenseite, interaktive Module, Vorgehen.
- `docs/fehlerliste.md`: Fehler, Prüfliste, Dubletten und Lücken der Altaufgaben.
- `docs/admin-handbuch.md`: Handbuch für Mitarbeitende (Gerät einrichten, Codes, Workflow). Bei Änderungen an Abläufen mitpflegen.
- `materials/`: Vorlesungsfolien QM I/II (Markdown für Inhalte, einzelne PDFs als Design-Referenz).

## Sprache und Stil
- Gesamte Oberfläche und alle Aufgaben auf Deutsch.
- Aufgaben beziehen sich auf psychologische Fragestellungen (klinisch, Diagnostik, Therapie, Kognition …).
- Begriffe, Formeln und Notation exakt wie in den Vorlesungsfolien (`materials/`).
  Die Folien sind maßgeblich und können sich zwischenzeitlich geändert haben: Weichen Aufgaben (auch
  Altaufgaben) von den aktuellen Folien ab, Aufgaben direkt an die Folien anpassen und die Änderung
  dokumentieren (`docs/prototyp-aenderungen.md`). Nur wenn die Folien selbst unklar oder widersprüchlich sind: nachfragen.
- Design orientiert sich an den Folien des Lehrstuhls.

## Architektur
- Veröffentlichung: Cloudflare Worker mit Static Assets (`worker/`) liefert App **und** API unter einer Adresse aus
  (Entscheidung 27.11.2026 statt GitHub Pages). Veröffentlicht wird nur, was `worker/scripts/build.mjs` kopiert.
  Keine Geheimnisse im Repo (Dozenten-Token nur als Cloudflare-Secret). Einrichtung: `docs/backend-einrichtung.md`.
- Backend: Cloudflare Worker (`worker/src/index.js`) + Cloudflare D1 (`worker/schema.sql`, Speicherort EU).
  - Tabelle `codes`: gültige Codes + Modul (QM1/QM2). Codes nur in D1, nie im Repo.
  - Tabelle `attempts`: code, task_id, variant, correct, attempt_no, timestamp.
- Code `test`: kein Schreiben ins Backend, Fortschritt nur im localStorage.
- Dozentenseite (`admin/`): geschützter Endpunkt liefert ausschließlich Code, Modul + Fortschritt in %.
  Keine Fehler, keine Einzelantworten, keine Analysen – das erzwingt das Backend, nicht nur die UI.
  Ein Token für beide Module; nach der Anmeldung Wahl QM I/QM II, Blöcke „In Bearbeitung“/„Abgeschlossen (100 %)“,
  Sortierung, Löschen einzelner Codes (`/api/admin/delete`, löscht Code + Versuche).
- Entschlüsselungsdatei (Code ↔ Person) existiert nur intern beim Lehrstuhl, niemals im Projekt.

## Festgelegte Entscheidungen
- Ein Code pro Modul (QM1 und QM2 getrennt). Code-Format kurz, aber nicht erratbar (Details offen).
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
- Rechen- und Output-Aufgaben unterscheiden sich pro Person (Variante deterministisch aus Code + Aufgaben-ID).
- Datenschutz wird vor dem Live-Gang geklärt; trotzdem von Anfang an datensparsam bauen
  (keine Namen, keine IP-Speicherung, EU-Standort für D1, Löschbarkeit pro Semester).

## Aufgaben
- Aufgaben als Daten (JSON/YAML) mit stabiler `task_id`; Änderungen am Inhalt dürfen IDs nicht ändern.
- Jeder Slot braucht einen Themenpool, der groß genug für neue Varianten ist: Generator, R-Pool (≥ 200)
  oder 3–6 gleichwertige `items` bei Verständnisfragen. Jede Aufgabe hat ein `competency`.
- Muss von Hand ausgezählt werden (Urliste/Häufigkeitstabelle), gilt N ≤ 20.
- Rechenaufgaben immer über die Generatoren in `assets/js/trainer/tasks.js` (`calc`), damit Trainer und Übungen
  identisch rechnen. Rundung: Endergebnis 2 Nachkommastellen; exakter und gerundeter Rechenweg zählen beide.
- Aufgabentypen: Single/Multiple Choice, numerisch (mit Toleranz), Output-Interpretation,
  interaktive Module (Regler, Drag, Simulation).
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
- Jede Antwortoption hat eine eigene Erklärung, die den Aussagetext wiederholt.
- QM II: Schwerpunkt auf R-Outputs. Pools mit je ≥ 200 echten Outputs aus `tools/generate_pools_qm2.R`, Aussagen, Lücken und
  APA-Berichte baut `assets/js/qm2-outputs.js` je Variante neu. Kennwerte dort mit Dezimalpunkt (wie Output und Folien).
- Bekannte Fehler der Altaufgaben: siehe `docs/fehlerliste.md`. Nicht ungeprüft übernehmen.

## Arbeitsweise
- Iterativ: erst Prototyp (Login, eine Einheit, 3–4 Aufgabentypen, Fortschrittspanel, Dozentenseite), dann ausbauen.
- Vor Änderungen an Inhalten, die Definitionssache sein könnten: Folien prüfen; die Folien entscheiden.
- Reihenfolge der Aufgaben einer Einheit folgt der Reihenfolge der Folien.
- Commits klein und beschreibend.
- Varianten: JavaScript für interaktive und einfache Rechenaufgaben; in R vorab erzeugte Variantenpools
  (JSON) für Aufgaben mit echten R-Outputs (Details in `docs/konzept.md`, Abschnitt 3).
