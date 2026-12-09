# Backend und Veröffentlichung einrichten (Cloudflare)

Ein einziger Cloudflare Worker liefert **die App und die API** aus. Die Daten liegen in einer D1-Datenbank,
deren Speicherort auf die **EU** beschränkt ist. Zeitaufwand beim ersten Mal: etwa 30–45 Minuten.

> Alle Befehle werden im **Terminal** ausgeführt (Mac: Programme → Dienstprogramme → Terminal).
> Wenn etwas nicht klappt: die komplette Fehlermeldung kopieren und an Claude schicken.

---

## Schritt 1 – Voraussetzungen prüfen

```bash
node -v
```

Es sollte eine Versionsnummer ab `v20` erscheinen. Falls „command not found“: Node.js (LTS) von nodejs.org installieren.

## Schritt 2 – In den Worker-Ordner wechseln und Werkzeuge installieren

```bash
cd "/Users/nicosteffen/Documents/01 Arbeit/01 CFH/01 Stephan Goerigk/R/Github Repositories/qm-training/qm-training/worker"
```

```bash
npm install
```

Hinweise wie „install scripts blocked“ können ignoriert werden.

## Schritt 3 – Mit Cloudflare verbinden

```bash
npx wrangler login
```

Ein Browserfenster öffnet sich → mit dem Cloudflare-Konto anmelden → **Allow**. Im Terminal erscheint „Successfully logged in“.

## Schritt 4 – Datenbank anlegen (nur in der EU)

```bash
npx wrangler d1 create qm-training --jurisdiction eu
```

Die Ausgabe enthält eine Zeile `database_id = "…"`. Diese ID in `worker/wrangler.toml` bei
`database_id = "HIER-DIE-DATABASE-ID-EINTRAGEN"` einsetzen (die ID ist kein Geheimnis und darf ins Repository).
Ebenso `account_id` auf die Konto-ID setzen, die `npx wrangler whoami` anzeigt. Dann landet jedes Deployment sicher im richtigen
Konto, auch wenn jemand gerade mit einem anderen Konto angemeldet ist. Aktuell: Lehrstuhl-Konto, Adresse <https://qm-training.cfhmethoden.workers.dev>.

## Schritt 5 – Tabellen anlegen

```bash
npx wrangler d1 execute qm-training --remote --file=schema.sql
```

Die Datei legt nur fehlende Tabellen an (`IF NOT EXISTS`). Kommt später eine Tabelle hinzu (z. B. `hidden_semesters`, 09.12.2026),
genügt es, den Befehl erneut auszuführen; bestehende Codes und Versuche bleiben unverändert.

Erwartet: „… commands executed successfully“.

## Schritt 6 – App und API veröffentlichen

```bash
npx wrangler deploy
```

Beim allerersten Mal fragt Cloudflare evtl. nach einer **workers.dev-Subdomain** (frei wählbar, z. B. `cfh-methoden`).
Am Ende steht die Adresse, z. B. `https://qm-training.cfh-methoden.workers.dev`. Sie ist ab jetzt erreichbar.

## Schritt 7 – Zugangstoken für die Dozentenseite festlegen

Ein zufälliges Token erzeugen und **im Passwortmanager speichern**:

```bash
openssl rand -base64 24
```

Dann bei Cloudflare hinterlegen (der Befehl fragt nach dem Wert – das Token einfügen, Enter):

```bash
npx wrangler secret put ADMIN_TOKEN
```

Das Token liegt nur bei Cloudflare, nie im Repository.

## Schritt 8 – Codes für das Semester erzeugen und einspielen

Beispiel: 120 Codes für QM I im Wintersemester 2026:

```bash
npm run codes -- QM1 WS2026 120
```

Es entstehen zwei Dateien im Ordner `worker/` (beide vom Repository ausgeschlossen):

- `codes-QM1-WS2026.sql` – in die Datenbank einspielen:

  ```bash
  npx wrangler d1 execute qm-training --remote --file=codes-QM1-WS2026.sql
  ```

- `codes-QM1-WS2026.csv` – Liste zum Verteilen. **Die Zuordnung Code ↔ Person** führt der Lehrstuhl intern
  (z. B. auf dem Lehrstuhl-Laufwerk) – nie im Repository, nie in Cloudflare.

Danach die `.sql`-Datei löschen und die `.csv` an den internen Ablageort verschieben.

## Schritt 9 – Testen

1. Adresse aus Schritt 6 öffnen, mit einem Code aus der CSV anmelden, eine Aufgabe lösen.
2. `…/admin/` öffnen, Token aus Schritt 7 eingeben → Tabelle mit Code und Fortschritt.
3. Mit `test` anmelden → funktioniert wie bisher, speichert nur im Browser.

---

## QM II einrichten

Datenbank, Adresse und Dozenten-Token gelten für beide Module. Die Schritte 1–7 müssen **nicht** wiederholt werden.
Für QM II sind nur die aktuelle App und eigene Codes nötig. Alle Befehle im Ordner `worker/` ausführen (Schritt 2).

### QM II – 1. App mit den QM-II-Aufgaben veröffentlichen

```bash
npx wrangler deploy
```

### QM II – 2. Codes erzeugen

Beispiel: 30 Codes für das Sommersemester 2027. Semester und Anzahl anpassen:

```bash
npm run codes -- QM2 SS2027 30
```

### QM II – 3. Codes in die Datenbank einspielen

```bash
npx wrangler d1 execute qm-training --remote --file=codes-QM2-SS2027.sql
```

Danach wie bei QM I: die `.sql`-Datei löschen, die `.csv` an den internen Ablageort verschieben und von dort verteilen.

### QM II – 4. Kontrollieren

Anzahl der Codes je Modul anzeigen:

```bash
npx wrangler d1 execute qm-training --remote --command="SELECT module, semester, COUNT(*) AS anzahl FROM codes GROUP BY module, semester"
```

Dann mit einem QM-II-Code aus der CSV anmelden: Oben muss „Quantitative Methoden II“ stehen.

### Gut zu wissen

- **Ein Code gilt für genau ein Modul.** Wer QM I und QM II belegt, bekommt zwei Codes. Alte QM-I-Codes öffnen weiterhin nur QM I.
- **Dozentenseite:** gleiche Adresse, gleiches Token. Codes beider Module erscheinen in einer gemeinsamen Liste.
- **Löschen:** Der Befehl unter „Löschen am Semesterende“ löscht **beide** Module des Semesters. Nur QM II löschen
  (Semester anpassen, lässt sich nicht rückgängig machen):

  ```bash
  npx wrangler d1 execute qm-training --remote --command="PRAGMA foreign_keys = ON; DELETE FROM attempts WHERE code IN (SELECT code FROM codes WHERE semester = 'SS2027' AND module = 'QM2'); DELETE FROM codes WHERE semester = 'SS2027' AND module = 'QM2';"
  ```

---

## Später: Änderungen veröffentlichen

Nach jeder Änderung an Aufgaben oder App (im Ordner `worker/`):

```bash
npx wrangler deploy
```

## Lokal testen mit echtem Backend (optional)

```bash
npx wrangler d1 execute qm-training --local --file=schema.sql
```

```bash
npx wrangler dev
```

Dann <http://localhost:8787> öffnen (lokale Testdatenbank, eigenes Token in `worker/.dev.vars`: `ADMIN_TOKEN=…`).
Der bisherige Weg (`python3 -m http.server 8000`) nutzt weiterhin den simulierten Mock mit `demo1`–`demo3` (QM I) und `demo4`, `demo5` (QM II).

## Löschen am Semesterende

Alle Daten eines Semesters (Versuche werden über die Codes mitgelöscht):

```bash
npx wrangler d1 execute qm-training --remote --command="PRAGMA foreign_keys = ON; DELETE FROM attempts WHERE code IN (SELECT code FROM codes WHERE semester = 'WS2026'); DELETE FROM codes WHERE semester = 'WS2026';"
```

## Was gespeichert wird (Datenschutz)

- `codes`: Code, Modul, Semester, Anlagedatum.
- `attempts`: Code, Aufgaben-ID, Variante, Runde, richtig/falsch, „Lösung angezeigt“, Versuchsnummer, Zeitpunkt (minutengenau).
- Keine Namen, keine E-Mail-Adressen, keine IP-Adressen; Worker-Logs sind abgeschaltet (`observability.enabled = false`).
- Die Dozentenseite erhält vom Server **nur** Code und Fortschritt in %.
- Speicherort der Datenbank: EU (`--jurisdiction eu`).
