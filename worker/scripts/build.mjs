// Kopiert NUR die öffentlichen Dateien der App nach worker/dist (wird vom Worker ausgeliefert).
// Alles andere (Folien, Altaufgaben, Doku, Werkzeuge, Worker-Code) wird nie veröffentlicht.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = join(root, 'worker', 'dist');
const PUBLIC = ['index.html', 'app.html', 'trainer.html', 'admin', 'assets', 'data'];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
for (const p of PUBLIC) cpSync(join(root, p), join(dist, p), { recursive: true, filter: (src) => !src.endsWith('.DS_Store') });
console.log(`App nach worker/dist kopiert: ${PUBLIC.join(', ')}`);
