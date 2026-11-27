// Erzeugt neue Zugangscodes für ein Modul und Semester.
//
//   node scripts/generate-codes.mjs QM1 WS2026 120
//
// Ergebnis (im Ordner worker/, beide per .gitignore vom Repository ausgeschlossen):
//   codes-QM1-WS2026.sql  -> in die Datenbank einspielen (siehe Anleitung)
//   codes-QM1-WS2026.csv  -> Liste der Codes zum Verteilen. Die Zuordnung Code ↔ Person
//                            führt der Lehrstuhl intern – NIE im Repository oder in der Datenbank.
//
// Format: xxxx-xxxx aus 31 gut lesbaren Zeichen (ohne 0/o, 1/l/i) ≈ 40 Bit → nicht erratbar.

import { randomInt } from 'node:crypto';
import { writeFileSync, existsSync } from 'node:fs';

const [module, semester, countRaw] = process.argv.slice(2);
const count = Number(countRaw);
if (!['QM1', 'QM2'].includes(module) || !/^[A-Za-z0-9]{3,12}$/.test(semester || '') || !Number.isInteger(count) || count < 1 || count > 2000) {
  console.error('Aufruf: node scripts/generate-codes.mjs <QM1|QM2> <Semester, z. B. WS2026> <Anzahl>');
  process.exit(1);
}
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const part = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const codes = new Set();
while (codes.size < count) codes.add(`${part()}-${part()}`);

const base = `codes-${module}-${semester}`;
if (existsSync(`${base}.sql`) || existsSync(`${base}.csv`)) {
  console.error(`${base}.sql/.csv existiert bereits – bitte erst umbenennen oder löschen.`);
  process.exit(1);
}
const list = [...codes];
writeFileSync(`${base}.sql`, list.map((c) => `INSERT INTO codes (code, module, semester) VALUES ('${c}', '${module}', '${semester}');`).join('\n') + '\n');
writeFileSync(`${base}.csv`, 'code;modul;semester\n' + list.map((c) => `${c};${module};${semester}`).join('\n') + '\n');
console.log(`${count} Codes erzeugt: ${base}.sql (für die Datenbank) und ${base}.csv (zum Verteilen).`);
