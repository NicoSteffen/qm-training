# QM-Training (Prototyp)

Interaktive Übungsplattform für Quantitative Methoden I und II (Bachelor Psychologie, CFH).
Statisches HTML/CSS/JS ohne Build-Schritt; veröffentlicht über einen Cloudflare Worker (App + API, siehe `docs/backend-einrichtung.md`). Konzept und Regeln: `AGENTS.md` (für KI-Assistenten, `CLAUDE.md` verweist darauf), `docs/`. **Für Mitarbeitende: [`docs/admin-handbuch.md`](docs/admin-handbuch.md).**

## Lokal öffnen

Die Seiten laden Aufgaben per `fetch()` und nutzen ES-Module. Ein Doppelklick auf `index.html`
(`file://`) funktioniert deshalb **nicht**, es braucht einen kleinen lokalen Webserver.

**In RStudio** (Projekt `qm-training.Rproj` geöffnet):

```r
servr::httd(port = 8000)
```

**Oder im Terminal** (im Projektordner):

```bash
python3 -m http.server 8000
```

Dann im Browser öffnen: <http://localhost:8000>, Dozentenseite unter <http://localhost:8000/admin/>,
Statistiktrainer (ohne Anmeldung) unter <http://localhost:8000/trainer.html>.

### Zugänge im Prototyp

| Code | Verhalten |
|---|---|
| `test` | Modulauswahl, Fortschritt nur im localStorage dieses Browsers, kein Backend |
| `demo1`–`demo3` (QM I), `demo4`, `demo5` (QM II) | Platzhalter-Codes für das **gemockte** Backend |

Die Dozentenseite akzeptiert im Mock jedes nicht leere Token und zeigt nur Code, Modul und Fortschritt in %.
Alle Daten des Mocks liegen im localStorage des Browsers (Schlüssel `qmt_mock_db`); Löschen der Website-Daten setzt alles zurück.

## Aufbau

```
index.html            Anmeldung
app.html              Studierendenansicht (#aufgaben, #kompetenzen)
trainer.html          Statistiktrainer: freies Üben, zählt nicht in Fortschritt/Kompetenz
admin/index.html      Dozentenseite (nur Code + Fortschritt)
assets/css/style.css  Gestaltung nach den Folien (Bordeaux #621C37, Pink #EE0071)
assets/img/logo-cfh.png  CFH-Logo (aus legacy/Statistiktrainer/WWW)
assets/js/
  backend.js          LocalBackend (test) und MockServer (simuliert Worker + D1)
  catalog.js          lädt data/catalog.json und Einheiten
  rng.js              Variante = hash(code + task_id + Runde), poolIndex() für endliche Pools
  generators.js       JS-Varianten für Rechen-, Tabellen- und Output-Aufgaben
  tasks.js            Aufgabentypen: single, multiple, numeric, output, nv; „Lösung anzeigen“
  nv.js               interaktives Modul Normalverteilung
  progress.js         Fortschritt, Runden, Kompetenzberechnung
  competence.js       Kompetenzcenter (Netzdiagramm, Liste)
  app.js              Seitensteuerung, 100 %-Dialog, Übungsrunden
  trainer/            Statistiktrainer (stats, math = MathML, plots, tables, tasks, app);
                      tasks.js ist zugleich die Quelle aller Rechenaufgaben (numeric + calc)
  interactive.js      freigegebene interaktive Module (corr, hist, boxplot, expected)
data/
  catalog.json        Module, Einheiten, Kompetenzbereiche
  qm1/einheit01–12.json  Aufgaben QM I (stabile task_id; items = Themenpool; calc = Rechengenerator)
  qm1/pools/*.json    in R erzeugte Variantenpools (echte R-Outputs, 200 Varianten)
tools/generate_pools.R  erzeugt die Pools neu: Rscript tools/generate_pools.R
tools/check-tasks.mjs   prüft alle Aufgaben: node tools/check-tasks.mjs
```

## Aufgabenpool, Runden und Varianten

- **Slot** = Aufgabenposition mit stabiler `task_id`. Hinter jedem Slot steht ein Themenpool:
  Generator (Rechenaufgaben, Häufigkeitstabelle: unbegrenzt), R-Pool (`pool`, 200 Varianten) oder
  mehrere gleichwertige Verständnisfragen (`items`).
- **Runde**: Variante = hash(code, task_id, Runde). Eine neue Runde beginnt
  - nach „Lösung anzeigen“ (ab 3 Fehlversuchen, alle Aufgabentypen) – die Aufgabe ist erst gelöst,
    wenn die neue Variante richtig beantwortet wird;
  - nach 100 % mit „Neue Aufgaben generieren“ (Übungsrunde; Fortschritt bleibt 100 %).
- Endliche Pools (`items`, R-Pools) werden je Person ab einem zufälligen Start reihum durchlaufen,
  sodass sich erst nach dem ganzen Pool etwas wiederholt. Ziel für Verständnisfragen: 3–6 Items je Slot.
- Stichproben: Muss von Hand ausgezählt werden, gilt N ≤ 20. Größere N nur, wenn R die Häufigkeiten ausgibt.

## Kompetenzcenter

Kompetenzbereiche stehen modulweit in `data/catalog.json` (`competencies`, mit `units`); jede Aufgabe
verweist über `competency` auf genau einen Bereich. Bereiche aus mehreren Vorlesungen werden so zusammengefasst
(z. B. später ANOVA in QM II). Punkte je abgeschlossener Runde: auf Anhieb 1,0 · 2. Versuch 0,6 · ab 3. Versuch 0,3 ·
nach „Lösung anzeigen“ 0; letzte Runde je Aufgabe zählt voll, ältere halb. Stufen: unsicher < 50 % ≤ solide ≤ 80 % < sicher;
„noch offen“ bis mindestens 3 Aufgaben (bzw. alle eines kleinen Bereichs) bearbeitet sind.

Gespeichert wird je Versuch nur: `task_id`, `variant`, `round`, `correct`, `revealed`, `attempt_no`, `timestamp` (+ Code beim Mock).
Übungsrunden-Wunsch und letzte Position liegen nur im localStorage des Browsers.

## Noch offen

- Backend ist vorbereitet (`worker/`), Einrichtung bei Cloudflare: `docs/backend-einrichtung.md`. Lokal (Port ≠ 8787) läuft weiter der Mock.
- Schriften (Cabin, Noto Sans) selbst hosten – kein Google-Fonts-CDN.
- Änderungen gegenüber den Altaufgaben: `docs/prototyp-aenderungen.md`.
- Statistiktrainer: Formeln und Rundungsregeln 1:1 aus der Shiny-App übernommen – noch mit den Folien abgleichen.
- Weitere Items für Verständnisfragen schreiben (Ziel 3–6 je Slot; derzeit 1–5).
- QM II: Einheiten 1–12 vollständig (74 Aufgaben, davon 44 zu R-Outputs). R-Pools neu erzeugen: `Rscript tools/generate_pools_qm2.R`.
