// Lädt Modul-/Einheitenkatalog und Aufgabendaten (JSON unter data/).

const BASE = new URL('../../data/', import.meta.url);
const cache = new Map();

async function getJson(rel) {
  const url = new URL(rel, BASE).href;
  if (!cache.has(url)) {
    cache.set(url, fetch(url, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Konnte ${rel} nicht laden (${r.status})`);
      return r.json();
    }));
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
