// Welches Backend nutzt die App?
//  - 'mock'   : alles nur im Browser simuliert – lokale Entwicklung (`python3 -m http.server`, servr; beliebiger Port)
//  - 'worker' : echter Cloudflare Worker unter /api – veröffentlichte Adresse und `npx wrangler dev` (Port 8787)
// Der Code `test` speichert in beiden Fällen nur im Browser.
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const BACKEND = isLocal && location.port !== '8787' ? 'mock' : 'worker';
export const API_BASE = '';   // gleiche Adresse wie die App
