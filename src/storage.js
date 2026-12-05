// Local-first persistence: projects in IndexedDB, small settings in localStorage.
// No server, no account. Falls back to localStorage if IndexedDB is unavailable.

const DB_NAME = 'openpage-studio';
const STORE = 'projects';
const LS_PREFIX = 'ops:';
let dbPromise;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch((e) => {
    console.warn('[storage] falling back to localStorage:', e.message);
    return null;
  });
  return dbPromise;
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const req = fn(store);
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transaction aborted (storage full?)'));
  });
}

const lsKey = (id) => `${LS_PREFIX}project:${id}`;

export async function saveProject(project) {
  const db = await openDb();
  const copy = JSON.parse(JSON.stringify(project));
  if (db) return tx(db, 'readwrite', (s) => s.put(copy));
  localStorage.setItem(lsKey(project.id), JSON.stringify(copy));
}

export async function getProject(id) {
  const db = await openDb();
  if (db) return tx(db, 'readonly', (s) => s.get(id));
  const raw = localStorage.getItem(lsKey(id));
  return raw ? JSON.parse(raw) : undefined;
}

export async function deleteProject(id) {
  const db = await openDb();
  if (db) return tx(db, 'readwrite', (s) => s.delete(id));
  localStorage.removeItem(lsKey(id));
}

export async function listProjects() {
  const db = await openDb();
  let all;
  if (db) all = await tx(db, 'readonly', (s) => s.getAll());
  else all = Object.keys(localStorage).filter((k) => k.startsWith(`${LS_PREFIX}project:`)).map((k) => JSON.parse(localStorage.getItem(k)));
  return (all || []).map((p) => ({ id: p.id, name: p.name, updatedAt: p.updatedAt, sections: p.sections?.length || 0 }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/* ------------------------------------------------------------ settings */

export const DEFAULT_SETTINGS = {
  ai: {
    provider: 'offline',
    ollama: { baseUrl: 'http://localhost:11434', model: 'llama3.2' },
    gemini: { apiKey: '', model: 'gemini-flash-latest' },
    openrouter: { apiKey: '', model: 'openrouter/free' },
    openai: { baseUrl: 'http://localhost:1234/v1', apiKey: '', model: '' },
    webllm: { model: 'Llama-3.2-1B-Instruct-q4f16_1-MLC' },
  },
  media: { pexelsKey: '', unsplashKey: '' },
  export: { inlineIcons: true, includeProject: true },
  lastProjectId: null,
  seenWelcome: false,
};

function deepMerge(base, extra) {
  const out = { ...base };
  for (const [k, v] of Object.entries(extra || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? deepMerge(base[k], v) : v;
  }
  return out;
}

export function loadSettings() {
  try {
    return deepMerge(DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(`${LS_PREFIX}settings`) || '{}'));
  } catch {
    return deepMerge(DEFAULT_SETTINGS, {});
  }
}

export function saveSettings(settings) {
  localStorage.setItem(`${LS_PREFIX}settings`, JSON.stringify(settings));
}
