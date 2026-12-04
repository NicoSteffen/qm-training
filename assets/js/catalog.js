// Lädt Modul-/Einheitenkatalog und Aufgabendaten (JSON unter data/).

const BASE = new URL('../../data/', import.meta.url);
const cache = new Map();

/** Verbindungsabbrüche (z. B. instabiles WLAN) bis zu dreimal wiederholen */
async function fetchRetry(url, left = 3) {
  try {
    return await fetch(url, { cache: 'no-cache' });
  } catch (err) {
    if (!left) throw err;
    await new Promise((r) => { setTimeout(r, 300 * (4 - left)); });
    return fetchRetry(url, left - 1);
  }
}

async function getJson(rel) {
  const url = new URL(rel, BASE).href;
  if (!cache.has(url)) {
    const p = fetchRetry(url).then((r) => {
      if (!r.ok) throw new Error(`Konnte ${rel} nicht laden (${r.status})`);
      return r.json();
    });
    p.catch(() => cache.delete(url));   // Fehler nicht merken, damit ein neuer Versuch möglich ist
    cache.set(url, p);
  }
  return cache.get(url);
}

export async function loadCatalog() {
  return getJson('catalog.json');
}

export async function loadModule(moduleId) {
  const cat = await loadCatalog();
  const mod = cat.modules[moduleId];
  if (!mod) throw new Error(`Unbekanntes Modul ${moduleId}`);
  return mod;
}

export async function loadUnit(file) {
  return getJson(file);
}

export async function loadPool(file) {
  return getJson(file);
}

/** Alle Aufgaben eines Moduls, je mit Einheitennummer */
export async function loadAllTasks(moduleId) {
  const mod = await loadModule(moduleId);
  const units = await Promise.all(
    mod.units.filter((u) => u.file).map(async (u) => {
      const data = await loadUnit(u.file);
      return data.tasks.map((t) => ({ ...t, unit: u.n }));
    }),
  );
  return units.flat();
}
