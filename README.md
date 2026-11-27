# QM-Training (Prototyp)

Interaktive Übungsplattform für Quantitative Methoden I und II (Bachelor Psychologie, CFH).
Statisches HTML/CSS/JS ohne Build-Schritt; später auf GitHub Pages. Konzept und Regeln: `CLAUDE.md`, `docs/`.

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

Dann im Browser öffnen: <http://localhost:8000>, Dozentenseite unter <http://localhost:8000/admin/>.

### Zugänge im Prototyp

| Code | Verhalten |
|---|---|
| `test` | Modulauswahl, Fortschritt nur im localStorage dieses Browsers, kein Backend |
| `demo1`, `demo2`, `demo3` | Platzhalter-Codes (QM I) für das **gemockte** Backend |

Die Dozentenseite akzeptiert im Mock jedes nicht leere Token und zeigt nur Code und Fortschritt in %.
Alle Daten des Mocks liegen im localStorage des Browsers (Schlüssel `qmt_mock_db`); Löschen der Website-Daten setzt alles zurück.

## Aufbau

```
index.html            Anmeldung
app.html              Studierendenansicht (Einheiten, Aufgaben, Fortschrittspanel)
admin/index.html      Dozentenseite (nur Code + Fortschritt)
assets/css/style.css  Gestaltung nach den Folien (Bordeaux #621C37, Pink #EE0071)
assets/js/
  backend.js          LocalBackend (test) und MockServer (simuliert Worker + D1)
  catalog.js          lädt data/catalog.json und Einheiten
  rng.js              Variante = hash(code + task_id), seedbarer Zufallsgenerator
  generators.js       JS-Varianten für Rechen- und Output-Aufgaben
  tasks.js            Aufgabentypen: single, multiple, numeric, output
  nv.js               interaktives Modul Normalverteilung
  progress.js         Fortschritt %, Quote „auf Anhieb richtig“
  app.js              Seitensteuerung
data/
  catalog.json        Module und Einheiten
  qm1/einheit01.json  Aufgaben QM I, Einheit 1 (stabile task_id)
  qm1/einheit05.json  Normalverteilungs-Modul
  qm1/pools/*.json    in R erzeugte Variantenpools (echte R-Outputs)
tools/generate_pools.R  erzeugt die Pools neu: Rscript tools/generate_pools.R
```

Gespeichert wird je Versuch nur: `task_id`, `variant`, `correct`, `attempt_no`, `timestamp` (+ Code beim Mock).

## Noch offen

- Cloudflare Worker + D1 (`worker/`) ersetzen den MockServer; Schnittstelle bleibt `login / getAttempts / saveAttempt / adminProgress`.
- Schriften (Cabin, Noto Sans) selbst hosten – kein Google-Fonts-CDN.
- Änderungen gegenüber den Altaufgaben: `docs/prototyp-aenderungen.md`.
