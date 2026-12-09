# QM-Training – Handbuch für Mitarbeitende

Für alle am Lehrstuhl, die das QM-Training betreuen: neues Gerät einrichten, Codes verwalten, Aufgaben ändern, veröffentlichen.
Einmalige Grundeinrichtung (Cloudflare-Konto, Datenbank anlegen, Token festlegen): [`backend-einrichtung.md`](backend-einrichtung.md).

> **Die Webseite:** <https://qm-training.cfhmethoden.workers.dev>
> **Die Dozentenseite:** <https://qm-training.cfhmethoden.workers.dev/admin/>
> **Das Repository:** <https://github.com/NicoSteffen/qm-training>

Alle Befehle stehen in grauen Kästen und werden im **Terminal** ausgeführt (Mac: Programme → Dienstprogramme → Terminal).

---

## Inhalt

1. [Das Wichtigste in Kürze](#1-das-wichtigste-in-kürze)
2. [Neues Gerät einrichten](#2-neues-gerät-einrichten)
3. [Das Admin-Token](#3-das-admin-token)
4. [Codes für Studierende erstellen](#4-codes-für-studierende-erstellen)
5. [Codes löschen](#5-codes-löschen)
6. [Die Dozentenseite](#6-die-dozentenseite)
7. [Arbeitsablauf: Änderungen vornehmen und veröffentlichen](#7-arbeitsablauf-änderungen-vornehmen-und-veröffentlichen)
8. [Mit KI-Assistenten arbeiten (Claude Code, Codex)](#8-mit-ki-assistenten-arbeiten-claude-code-codex)
9. [Ordnerstruktur](#9-ordnerstruktur)
10. [Semester-Checkliste](#10-semester-checkliste)
11. [Datenschutz – feste Regeln](#11-datenschutz--feste-regeln)
12. [Wenn etwas schiefgeht](#12-wenn-etwas-schiefgeht)
13. [Befehle auf einen Blick](#13-befehle-auf-einen-blick)

---

## 1. Das Wichtigste in Kürze

- **GitHub** speichert den Quelltext und seine Geschichte. **Cloudflare** liefert die Webseite aus und speichert Codes und Fortschritt.
  Beide sind **nicht** automatisch verbunden: Ein Push zu GitHub veröffentlicht nichts. Veröffentlicht wird nur mit `npx wrangler deploy`.
- **Studierende** melden sich mit einem Code an (ein Code pro Person und Modul). Wer zu welchem Code gehört, weiß nur der Lehrstuhl intern.
- **Codes stehen nur in der Cloudflare-Datenbank**, nie im Repository.
- **Code `test`** funktioniert immer, speichert aber nur im eigenen Browser. Damit kann man alles gefahrlos ausprobieren.
- Der **Statistiktrainer** (`/trainer.html`) ist ohne Anmeldung nutzbar und zählt nicht in den Fortschritt.

## 2. Neues Gerät einrichten

Nur nötig, wenn Sie Codes verwalten, Aufgaben ändern oder veröffentlichen wollen. Zum reinen Anschauen genügt der Browser.

### 2.1 Zugänge, die Sie brauchen

| Zugang | Wofür | Wer vergibt ihn |
|---|---|---|
| GitHub-Konto mit Zugriff auf `NicoSteffen/qm-training` | Quelltext holen und Änderungen speichern | Repository-Inhaber (GitHub → Settings → Collaborators) |
| Zugang zum Cloudflare-Konto des Lehrstuhls | Codes verwalten, veröffentlichen | Login im Passwortmanager des Lehrstuhls (Eintrag „Cloudflare QM-Training“) |
| Admin-Token | Dozentenseite | Passwortmanager des Lehrstuhls (siehe [Abschnitt 3](#3-das-admin-token)) |

Zugangsdaten nur über den Passwortmanager weitergeben, nie per E-Mail, Chat oder an einen KI-Assistenten.

### 2.2 Programme installieren (einmal pro Gerät)

- **Node.js** (LTS-Version) von <https://nodejs.org>. Prüfen:

  ```bash
  node -v
  ```

  Es sollte `v20` oder höher erscheinen.
- **Git**: Auf dem Mac beim ersten Aufruf von `git` automatisch angeboten. Prüfen:

  ```bash
  git --version
  ```

- Optional: **R** mit den Paketen `jsonlite`, `afex`, `emmeans`, `car` (nur, wenn Sie die R-Output-Pools neu erzeugen wollen), **RStudio**.

### 2.3 Projekt von GitHub holen

In den Ordner wechseln, in dem das Projekt liegen soll (Beispiel: Dokumente):

```bash
cd ~/Documents
```

Projekt herunterladen. Mit eingerichtetem SSH-Schlüssel:

```bash
git clone git@github.com:NicoSteffen/qm-training.git
```

Ohne SSH-Schlüssel (GitHub fragt dann nach Benutzername und einem Personal Access Token):

```bash
git clone https://github.com/NicoSteffen/qm-training.git
```

### 2.4 Cloudflare-Werkzeug einrichten

```bash
cd ~/Documents/qm-training/worker
```

```bash
npm install
```

```bash
npx wrangler login
```

Es öffnet sich ein Browserfenster: mit dem **Cloudflare-Konto des Lehrstuhls** anmelden → **Allow**. Kontrolle:

```bash
npx wrangler whoami
```

Das Konto des Lehrstuhls muss in der Liste stehen. Die Konto-ID ist in `worker/wrangler.toml` fest eingetragen (`account_id`);
ist ein anderes Konto angemeldet, bricht `wrangler` mit einem Fehler ab, statt versehentlich dorthin zu veröffentlichen.

### 2.5 Kurztest

Zeigt die Anzahl der Codes je Modul und Semester. Funktioniert der Befehl, ist alles eingerichtet:

```bash
npx wrangler d1 execute qm-training --remote --command="SELECT module, semester, COUNT(*) AS anzahl FROM codes GROUP BY module, semester"
```

### 2.6 Lokal ansehen (ohne Internet, ohne echte Daten)

Im Projektordner (nicht in `worker/`):

```bash
cd ~/Documents/qm-training
```

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen. Lokal ist das Backend nur **simuliert**: Codes `demo1`–`demo3` (QM I), `demo4`, `demo5` (QM II),
die Dozentenseite akzeptiert jedes Token. Es werden keine echten Daten gelesen oder geschrieben. Beenden mit `Ctrl + C`.

> **Neues Cloudflare-Konto?** Wenn das Projekt einmal zu einem anderen Konto umzieht, gilt die komplette
> Grundeinrichtung in [`backend-einrichtung.md`](backend-einrichtung.md) (Datenbank, `database_id` in `worker/wrangler.toml`, Token, Codes).
> Die Adresse der Webseite ändert sich dann; dieses Handbuch und die Links für Studierende anpassen.

> **Kosten:** Das Projekt läuft im kostenlosen Cloudflare-Tarif. Der wird nie automatisch berechnet; wird ein Tageslimit
> erreicht, schlägt das Speichern bis 01:00 Uhr (00:00 UTC) fehl. Seitenaufrufe sind unbegrenzt; je Antwort fallen 1 Anfrage und
> 2 geschriebene Zeilen an (Limit 100.000 Zeilen/Tag ≈ 50.000 Antworten/Tag). Verbrauch: Cloudflare-Dashboard → Storage & Databases → D1.
> Bei Engpässen hebt der Tarif „Workers Paid“ (5 $/Monat) die Limits auf. Kein weiterer Index auf `attempts` ohne Not:
> jeder Index kostet bei jeder Antwort eine zusätzlich geschriebene Zeile.

## 3. Das Admin-Token

- Das Token ist das Passwort der Dozentenseite. **Ein Token gilt für QM I und QM II.**
- Es liegt an **zwei** Stellen:
  1. bei **Cloudflare** als verschlüsseltes Secret `ADMIN_TOKEN` (dort kann es niemand mehr auslesen, auch nicht im Dashboard);
  2. im **Passwortmanager des Lehrstuhls** (Eintrag „QM-Training Admin-Token“). Nur dort kann man es nachschlagen.
- Es steht **nie** im Repository, in E-Mails oder in Chats.

**Token ändern** (z. B. wenn es verloren ging oder eine Person ausscheidet): neues Token erzeugen, im Passwortmanager speichern,

```bash
openssl rand -base64 24
```

dann im Ordner `worker/` bei Cloudflare hinterlegen (der Befehl fragt nach dem Wert, Token einfügen, Enter):

```bash
npx wrangler secret put ADMIN_TOKEN
```

Das alte Token ist sofort ungültig. Ein neues Deployment ist nicht nötig.

## 4. Codes für Studierende erstellen

Ein Code gilt für **genau ein Modul**. Wer QM I und QM II belegt, bekommt zwei Codes.
Semesterkürzel einheitlich schreiben: `WS2026`, `SS2027` usw. (darüber wird später gelöscht).

Alle Befehle im Ordner `worker/`:

```bash
cd ~/Documents/qm-training/worker
```

**1. Codes erzeugen.** Modul (`QM1` oder `QM2`), Semester und Anzahl anpassen. Lieber ein paar Codes mehr als Teilnehmende:

```bash
npm run codes -- QM1 WS2027 130
```

Es entstehen zwei Dateien in `worker/`, beide werden von Git ignoriert:

| Datei | Inhalt | Was damit tun |
|---|---|---|
| `codes-QM1-WS2027.sql` | Befehle für die Datenbank | einspielen, danach löschen |
| `codes-QM1-WS2027.csv` | Liste der Codes | an den internen Ablageort verschieben, von dort verteilen |

**2. In die Datenbank einspielen:**

```bash
npx wrangler d1 execute qm-training --remote --file=codes-QM1-WS2027.sql
```

**3. Kontrollieren** (Befehl aus [2.5](#25-kurztest)) und mit einem Code aus der CSV auf der Webseite anmelden.
Oben muss das richtige Modul stehen.

**4. Aufräumen:** `.sql` löschen, `.csv` aus `worker/` heraus an den internen Ablageort verschieben.

**Codes verteilen:** Jede Person bekommt einen Code (z. B. per Moodle-Einzelnachricht oder Ausdruck).
Die Zuordnung Code ↔ Person führt der Lehrstuhl **nur intern** (Lehrstuhl-Laufwerk), nie im Repository und nie bei Cloudflare.

**Nachträglich weitere Codes:** einfach erneut erzeugen. Gibt es die Dateien schon, bricht der Befehl ab.
Dann die alten Dateien zuerst verschieben oder ein Kürzel wie `WS2027b` verwenden (gelöscht wird dann aber auch über dieses Kürzel).

## 5. Codes löschen

Mit einem Code wird immer auch der gesamte Fortschritt dieses Codes gelöscht. **Das lässt sich nicht rückgängig machen.**

### 5.1 Einzelne Codes: über die Dozentenseite

Modul wählen → Codes ankreuzen (die Kästchen im Tabellenkopf wählen einen ganzen Block) → **„… ausgewählte Code(s) löschen“** → bestätigen.
Gut geeignet z. B. für alle abgeschlossenen Codes oder für Codes, die nie ausgegeben wurden.

### 5.2 Ein ganzes Semester: im Terminal

Am Semesterende (Ordner `worker/`). **Nur ein Modul** eines Semesters (Modul und Semester anpassen):

```bash
npx wrangler d1 execute qm-training --remote --command="PRAGMA foreign_keys = ON; DELETE FROM attempts WHERE code IN (SELECT code FROM codes WHERE semester = 'WS2026' AND module = 'QM1'); DELETE FROM codes WHERE semester = 'WS2026' AND module = 'QM1';"
```

**Beide Module** eines Semesters:

```bash
npx wrangler d1 execute qm-training --remote --command="PRAGMA foreign_keys = ON; DELETE FROM attempts WHERE code IN (SELECT code FROM codes WHERE semester = 'WS2026'); DELETE FROM codes WHERE semester = 'WS2026';"
```

Danach mit dem Befehl aus [2.5](#25-kurztest) kontrollieren und die interne Zuordnungsliste des Semesters ebenfalls löschen.

## 6. Die Dozentenseite

Adresse: `…/admin/`. Ablauf: Token eingeben → **QM I oder QM II wählen** → Übersicht.

- Zwei Blöcke je Modul: **In Bearbeitung** und **Abgeschlossen (100 %)**. Codes rutschen automatisch in den zweiten Block.
- **Sortieren** je Block: In Bearbeitung nach Fortschritt (auf- oder absteigend) oder alphabetisch; Abgeschlossen alphabetisch (A–Z/Z–A).
- **Löschen** von Codes: siehe [5.1](#51-einzelne-codes-über-die-dozentenseite).
- **Semester-Filter:** „Alle Semester“ oder ein einzelnes Semester (neuestes zuerst). Kennzahlen, Tabelle und CSV-Export folgen dem Filter.
- **Kennzahlen** oben: Anzahl Codes, davon mit Fortschritt (> 0 %), abgeschlossen (100 %) und Ø Fortschritt.
  Sie werden nur aus den Prozentwerten berechnet, nicht aus Einzelantworten.
- **CSV-Export** (Spalten `code;modul;semester;fortschritt_prozent`) des gewählten Moduls und Semesters, z. B. zum internen Abgleich mit der Zuordnungsliste;
  **Aktualisieren** lädt den aktuellen Stand; **Modul wechseln** ohne neue Anmeldung.
- **Semester ausblenden:** Semester wählen → **„… aus der Übersicht ausblenden“** → bestätigen. Die Codes bleiben **gültig**, Studierende
  können weiter üben und ihr Fortschritt bleibt gespeichert; das Semester erscheint nur nicht mehr in der Übersicht. Unten unter
  **„Ausgeblendete Semester“** lässt es sich jederzeit **wieder einblenden**. Ausblenden ist kein Löschen (dafür [Abschnitt 5](#5-codes-löschen)).
- Sichtbar sind bewusst **nur Code, Modul, Semester und Fortschritt in %**. Einzelantworten, Fehler oder Zeiten liefert der Server nicht aus (Datenschutz).
- Fortschritt = Anteil der Aufgaben des Moduls, die mindestens einmal richtig gelöst wurden.
  Kommen Aufgaben hinzu, sinkt der Prozentwert aller Codes entsprechend.
- Das Token wird nicht gespeichert. Nach dem Neuladen der Seite muss es neu eingegeben werden.

## 7. Arbeitsablauf: Änderungen vornehmen und veröffentlichen

### 7.1 Grundregeln

- **Die Vorlesungsfolien sind maßgeblich.** Begriffe, Formeln, Notation und Rundung wie in den Folien (`Materials/`).
  Weicht eine Aufgabe ab, wird sie an die Folien angepasst und die Änderung in `docs/prototyp-aenderungen.md` notiert.
- **Aufgaben-IDs (`id`) nie ändern.** Daran hängt der Fortschritt aller Studierenden. Neue Aufgabe = neue ID.
  Eine gelöschte Aufgabe verschwindet aus dem Fortschritt.
- Jede Aufgabe braucht einen Pool für neue Varianten (Generator, R-Pool oder 3–6 gleichwertige Fragen) und eine `competency`.
- Kleine Commits mit verständlicher Beschreibung.

### 7.2 Ablauf

```
holen → ändern → lokal testen → committen → zu GitHub pushen → veröffentlichen → online prüfen
```

1. **Aktuellen Stand holen** (immer zuerst, damit niemand die Arbeit anderer überschreibt):

   ```bash
   cd ~/Documents/qm-training
   ```

   ```bash
   git pull
   ```

2. **Ändern**, z. B. Aufgaben in `data/qm1/einheitXX.json` / `data/qm2/einheitXX.json`
   (Aufbau und Aufgabentypen: `README.md` und `docs/konzept.md`). Mit KI-Assistenten: siehe [Abschnitt 8](#8-mit-ki-assistenten-arbeiten-claude-code-codex).
3. **Prüfen und lokal testen.** Zuerst das Prüfskript (findet kaputtes JSON, doppelte IDs, fehlende richtige Antworten,
   Varianten mit „NaN“ usw.; muss „Keine Fehler.“ melden):

   ```bash
   node tools/check-tasks.mjs
   ```

   Dann im Browser (siehe [2.6](#26-lokal-ansehen-ohne-internet-ohne-echte-daten)) mit Code `test` alle geänderten Aufgaben durchklicken,
   auch eine falsche Antwort und „Lösung anzeigen“.
4. **Committen und pushen:**

   ```bash
   git add -A
   ```

   ```bash
   git commit -m "QM II Einheit 3: Aufgabe zur Vorhersage ergänzt"
   ```

   ```bash
   git push
   ```

   Vorher mit `git status` prüfen, dass nichts Unerwartetes dabei ist (z. B. keine Code-Listen; die sind aber ohnehin ausgeschlossen).
5. **Veröffentlichen:**

   ```bash
   cd worker
   ```

   ```bash
   npx wrangler deploy
   ```

   Der Befehl kopiert automatisch nur die öffentlichen Dateien (`index.html`, `app.html`, `trainer.html`, `admin/`, `assets/`, `data/`) nach `worker/dist` und lädt sie hoch.
   Folien, Altaufgaben, Dokumentation und Werkzeuge gehen nie online.
6. **Online prüfen:** Webseite neu laden (bei Bedarf `Cmd + Shift + R`) und mit `test` kurz durchklicken.

### 7.3 R-Output-Pools neu erzeugen (nur bei Änderungen an R-Aufgaben)

Die Output-Aufgaben nutzen vorab in R erzeugte Pools (je 200 Varianten) in `data/qm1/pools/` und `data/qm2/pools/`.
Nach Änderungen an `tools/generate_pools.R` (QM I) oder `tools/generate_pools_qm2.R` (QM II) im Projektordner:

```bash
Rscript tools/generate_pools_qm2.R
```

Achtung: Neue Pools bedeuten neue Varianten, d. h. Studierende sehen bei bereits geöffneten Aufgaben andere Zahlen.
Am besten zwischen den Semestern.

## 8. Mit KI-Assistenten arbeiten (Claude Code, Codex)

Aufgaben ergänzen oder ändern geht gut mit einem KI-Assistenten, der direkt im Projektordner arbeitet
(z. B. **Claude Code** oder **OpenAI Codex**, als App oder im Terminal).

### 8.1 Was die KI über das Projekt weiß

| Datei | Wer liest sie | Inhalt |
|---|---|---|
| `AGENTS.md` | Codex und die meisten KI-Werkzeuge automatisch | **Alle Regeln für KI**: Folien maßgeblich, stabile IDs, Aufgabenformat, Datenschutz, Testen, was nie ohne Freigabe passieren darf |
| `CLAUDE.md` | Claude Code automatisch | verweist nur auf `AGENTS.md` (eine gemeinsame Quelle, nichts doppelt pflegen) |
| `docs/…`, `README.md` | die KI bei Bedarf | Konzept, Fehlerliste, Änderungsprotokoll, technischer Überblick |

Neue Entscheidungen (z. B. „Modul X freigegeben“, „Aufgabe Y nicht mehr verwenden“) gehören in `AGENTS.md`.
Am einfachsten der KI sagen: „Halte das in AGENTS.md fest.“

### 8.2 Voraussetzungen

- Projekt wie in [Abschnitt 2](#2-neues-gerät-einrichten) geholt; Node.js installiert (für das Prüfskript).
- Für inhaltliche Arbeit: den Ordner `Materials/` (Folien) vom Lehrstuhl-Laufwerk in den Projektordner kopieren.
  Ohne Folien kann die KI nicht prüfen, ob Begriffe und Formeln stimmen.
- Cloudflare-Login ist für reine Aufgabenarbeit **nicht** nötig.

### 8.3 So geht man vor

1. `git pull`, dann die KI im Projektordner starten (z. B. im Terminal `claude` bzw. `codex` im Ordner `qm-training`).
2. Konkret beschreiben, was passieren soll, mit Bezug auf die Folien. Beispiele:
   - „Ergänze in QM II Einheit 6 eine Verständnisfrage zur Multikollinearität mit 4 gleichwertigen Items, nach Folie 23–25.“
   - „In QM I Einheit 3 haben mehrere Fragen nur 2 Items. Ergänze jeweils auf 4, passend zu den Folien.“
   - „Studierende melden, dass bei qm1.e07.power die Erklärung zu Option B falsch ist. Prüfe gegen die Folien und korrigiere.“
3. Die KI ändert die Dateien und sollte selbst `node tools/check-tasks.mjs` laufen lassen.
4. **Selbst kontrollieren:** Änderungen ansehen (in der App den Diff, oder `git diff`), lokal mit `test` durchklicken.
   Fachlich entscheidet ein Mensch, nicht die KI.
5. Committen und pushen lassen (oder selbst, [7.2](#72-ablauf)). Veröffentlichen mit `npx wrangler deploy` erst nach eigener Kontrolle.

### 8.4 Darauf achten

- **Keine Codes, Tokens oder Code-Listen** in den Chat mit der KI kopieren. Die KI braucht sie für Aufgabenarbeit nie.
- Befehle, die die **echte Datenbank** oder die **Live-Seite** betreffen (`wrangler d1 execute --remote`, `wrangler deploy`,
  `wrangler secret`), nur ausführen lassen, wenn man genau weiß, was sie tun. `AGENTS.md` weist die KI an, dafür nachzufragen.
- **IDs nie ändern lassen** (Fortschritt hängt daran). Bei Umbenennungen oder Löschungen nachfragen.
- Große Umbauten (Design, Backend, neue interaktive Module) vorher mit dem Team absprechen.
- Vor dem Arbeiten `git pull`, danach zeitnah pushen. So überschreiben sich Personen nicht gegenseitig.

## 9. Ordnerstruktur

```
qm-training/
├── index.html                Anmeldung
├── app.html                  Studierendenansicht (Aufgaben, Kompetenzcenter)
├── trainer.html              Statistiktrainer (ohne Anmeldung)
├── admin/index.html          Dozentenseite
├── assets/
│   ├── css/style.css         Gestaltung (Farben der CFH)
│   ├── img/                  Logo
│   └── js/                   Programmlogik
│       ├── app.js            Studierendenansicht
│       ├── tasks.js          Darstellung und Auswertung aller Aufgabentypen
│       ├── interactive.js    Interaktive Aufgaben (Histogramm, Boxplot, F-Wert, …)
│       ├── generators.js     Variantengeneratoren QM I
│       ├── qm2-outputs.js    Aussagen, Lücken, APA-Berichte zu den R-Outputs in QM II
│       ├── progress.js       Fortschritt und Kompetenzcenter
│       ├── backend.js        Verbindung zum Server (lokal: Simulation)
│       └── trainer/          Statistiktrainer (Rechenaufgaben; auch von den Übungen genutzt)
├── data/                     ALLE AUFGABEN
│   ├── catalog.json          Module, Einheiten, Kompetenzbereiche
│   ├── qm1/einheit01–12.json Aufgaben QM I
│   ├── qm2/einheit01–12.json Aufgaben QM II
│   └── qm1|qm2/pools/        R-Outputs (je 200 Varianten)
├── tools/                    R-Skripte, die die Pools erzeugen; check-tasks.mjs prüft alle Aufgaben
├── worker/                   Cloudflare: Server und Veröffentlichung
│   ├── src/index.js          Server (Anmeldung, Fortschritt speichern, Dozenten-Endpunkte)
│   ├── schema.sql            Aufbau der Datenbank
│   ├── wrangler.toml         Cloudflare-Konfiguration (ohne Geheimnisse)
│   └── scripts/              Codes erzeugen, Veröffentlichung vorbereiten
├── docs/                     INFOS
│   ├── admin-handbuch.md     dieses Handbuch
│   ├── backend-einrichtung.md  einmalige Cloudflare-Grundeinrichtung
│   ├── konzept.md            Gesamtkonzept
│   ├── prototyp-aenderungen.md Änderungsprotokoll, Abweichungen von den Folien
│   └── fehlerliste.md        Fehler der alten learnr-Aufgaben
├── AGENTS.md                 Regeln und Entscheidungen für KI-Assistenten (auch für Menschen lesenswert)
├── CLAUDE.md                 verweist für Claude Code auf AGENTS.md
├── README.md                 technischer Überblick
├── Materials/                Vorlesungsfolien        ← nicht in Git
└── legacy/                   alte learnr-Übungen     ← nicht in Git
```

### Was Git ignoriert (`.gitignore`) und warum

| Eintrag | Grund |
|---|---|
| `Materials/`, `legacy/` | Folien und Altaufgaben sind nicht öffentlich (enthalten u. a. Zoom-Zugangsdaten). Bekommen Sie intern, nicht über GitHub. |
| `worker/codes-*.csv`, `worker/codes-*.sql` | Echte Studierendencodes. Dürfen nie ins Repository. |
| `worker/.dev.vars` | Lokales Test-Token für `wrangler dev` |
| `worker/node_modules`, `worker/.wrangler`, `worker/dist` | Automatisch erzeugt, jederzeit wiederherstellbar |
| `.Rproj.user`, `.Rhistory`, `.RData`, `.DS_Store` … | Persönliche Arbeitsdateien von RStudio/macOS |

Nach einem frischen `git clone` fehlen deshalb `Materials/` und `legacy/`. Bei Bedarf vom Lehrstuhl-Laufwerk in den Projektordner kopieren.

## 10. Semester-Checkliste

**Vor Semesterbeginn**
- [ ] `git pull`, Aufgaben gegen die aktuellen Folien prüfen, ggf. anpassen und veröffentlichen
- [ ] Codes für das Modul erzeugen, einspielen, kontrollieren ([Abschnitt 4](#4-codes-für-studierende-erstellen))
- [ ] Zuordnungsliste intern anlegen, Codes verteilen
- [ ] Mit einem Code und mit `test` anmelden, Dozentenseite öffnen

**Während des Semesters**
- [ ] Rückmeldungen zu fehlerhaften Aufgaben sammeln, beheben, veröffentlichen (IDs nicht ändern)
- [ ] Bei Bedarf Fortschritt auf der Dozentenseite ansehen / CSV exportieren

**Nach Semesterende** (sobald Fortschritt nicht mehr benötigt wird)
- [ ] Ggf. CSV des Semesters exportieren und intern ablegen
- [ ] Semester auf der Dozentenseite **ausblenden** (Codes bleiben gültig, Studierende können weiter üben)
- [ ] Spätestens zur festgelegten Frist: Codes des Semesters löschen ([Abschnitt 5](#5-codes-löschen)) und interne Zuordnungsliste löschen
- [ ] Bei Personalwechsel: Token ändern ([Abschnitt 3](#3-das-admin-token)), Zugänge bei GitHub/Cloudflare entziehen

## 11. Datenschutz – feste Regeln

- Keine Namen, E-Mail-Adressen oder Matrikelnummern im System. Die Zuordnung Code ↔ Person existiert nur intern.
- Gespeichert wird pro Versuch nur: Code, Aufgabe, Variante, richtig/falsch, Zeitpunkt (minutengenau). Keine IP-Adressen, Server-Logs sind abgeschaltet.
- Datenbank-Standort: EU.
- Die Dozentenseite zeigt nur Code, Modul und Fortschritt in %. Diese Grenze ist im Server festgelegt; bitte nicht aufweichen.
- Codes, Token und Code-Listen nie per E-Mail/Chat weitergeben oder ins Repository legen.
- Daten werden am Semesterende gelöscht.

## 12. Wenn etwas schiefgeht

| Problem | Lösung |
|---|---|
| Studierende: „Code unbekannt“ | Tippfehler? Codes sind klein geschrieben, Format `xxxx-xxxx`. Wurde die `.sql`-Datei eingespielt? Kontrolle mit [2.5](#25-kurztest). |
| Code für falsches Modul ausgegeben | Code löschen, neuen Code für das richtige Modul ausgeben (Fortschritt geht verloren). |
| „Die Aufgaben konnten nicht geladen werden“ | Seite neu laden. Lokal: Wird ein Webserver benutzt (nicht Doppelklick auf die Datei)? |
| Änderung ist online nicht zu sehen | `npx wrangler deploy` ausgeführt? Seite mit `Cmd + Shift + R` neu laden. |
| `wrangler`: „not authenticated“ / Konto fehlt | `npx wrangler login` erneut; ggf. vom Kontoinhaber zum Cloudflare-Konto hinzufügen lassen. |
| Dozentenseite: „Zugriff verweigert“ | Token aus dem Passwortmanager prüfen (Leerzeichen?). Notfalls neues Token setzen ([Abschnitt 3](#3-das-admin-token)). |
| Fehlerhafte Version veröffentlicht | Zur vorherigen Version zurück: im Ordner `worker/` `npx wrangler rollback`, dann den Fehler in Ruhe beheben. |
| Versehentlich Daten gelöscht | Cloudflare D1 kann die Datenbank auf einen früheren Zeitpunkt zurücksetzen (Free-Tarif: bis 7 Tage, siehe `npx wrangler d1 time-travel --help`). Vorher mit dem Kontoinhaber absprechen: Das setzt **alle** Daten zurück. |
| `git push` abgelehnt | Erst `git pull`, dann erneut `git push`. Bei Konflikten Hilfe holen. |

## 13. Befehle auf einen Blick

Alle `wrangler`- und `npm`-Befehle im Ordner `worker/`, Git-Befehle im Projektordner.

| Zweck | Befehl |
|---|---|
| Neuesten Stand holen | `git pull` |
| Aufgaben prüfen | `node tools/check-tasks.mjs` |
| Lokal ansehen | `python3 -m http.server 8000` |
| Bei Cloudflare anmelden | `npx wrangler login` |
| Veröffentlichen | `npx wrangler deploy` |
| Letzte Veröffentlichung zurücknehmen | `npx wrangler rollback` |
| Codes erzeugen | `npm run codes -- QM2 SS2027 120` |
| Codes einspielen | `npx wrangler d1 execute qm-training --remote --file=codes-QM2-SS2027.sql` |
| Codes zählen | siehe [2.5](#25-kurztest) |
| Token ändern | `npx wrangler secret put ADMIN_TOKEN` |
