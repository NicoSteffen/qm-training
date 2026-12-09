-- D1-Schema QM-Training. Datensparsam: keine Namen, keine IP-Adressen, keine E-Mail-Adressen.
-- Die Zuordnung Code ↔ Person existiert nur intern beim Lehrstuhl, nie hier und nie im Repository.

CREATE TABLE IF NOT EXISTS codes (
  code       TEXT PRIMARY KEY,                         -- z. B. "k7m2-p9xd" (klein geschrieben)
  module     TEXT NOT NULL CHECK (module IN ('QM1', 'QM2')),
  semester   TEXT NOT NULL,                            -- z. B. "WS2026" – für das Löschen pro Semester
  created_at TEXT NOT NULL DEFAULT (date('now'))
);

CREATE TABLE IF NOT EXISTS attempts (
  id         INTEGER PRIMARY KEY,                      -- ohne AUTOINCREMENT: spart einen Schreibvorgang je Versuch
  code       TEXT    NOT NULL REFERENCES codes(code) ON DELETE CASCADE,
  task_id    TEXT    NOT NULL,
  variant    INTEGER NOT NULL,
  round      INTEGER NOT NULL DEFAULT 0,
  correct    INTEGER NOT NULL CHECK (correct IN (0, 1)),
  revealed   INTEGER NOT NULL DEFAULT 0 CHECK (revealed IN (0, 1)),
  attempt_no INTEGER NOT NULL,
  timestamp  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:00Z', 'now'))  -- minutengenau, reicht
);

-- Einziger Index: macht Laden der eigenen Versuche und Zählen pro Aufgabe billig.
-- Jeder weitere Index kostet bei jedem Speichern eine zusätzlich geschriebene Zeile.
CREATE INDEX IF NOT EXISTS idx_attempts_code_task ON attempts (code, task_id);

-- Semester, die auf der Dozentenseite ausgeblendet sind. Die Codes bleiben gültig (Studierende können weiter üben),
-- sie erscheinen nur nicht mehr in der Übersicht. Wieder einblenden = Zeile löschen.
CREATE TABLE IF NOT EXISTS hidden_semesters (
  module   TEXT NOT NULL CHECK (module IN ('QM1', 'QM2')),
  semester TEXT NOT NULL,
  PRIMARY KEY (module, semester)
);
