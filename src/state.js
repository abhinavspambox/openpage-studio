// A tiny store with undo/redo and debounced autosave. No framework.
import { saveProject } from './storage.js';
import { debounce } from './util.js';

const listeners = new Set();
let project = null;
let selectedId = null;
let past = [];
let future = [];
let lastKey = null;
let lastTime = 0;
let saveState = 'saved';

const persist = debounce(async () => {
  try {
    await saveProject(project);
    saveState = 'saved';
  } catch (e) {
    console.error(e);
    saveState = 'error';
  }
  emit('saved');
}, 500);

function emit(type) {
  for (const fn of listeners) fn(type);
}

export const store = {
  get project() { return project; },
  get selectedId() { return selectedId; },
  get selected() { return project?.sections.find((s) => s.id === selectedId) || null; },
  get canUndo() { return past.length > 0; },
  get canRedo() { return future.length > 0; },
  get saveState() { return saveState; },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  load(p) {
    project = p;
    selectedId = null;
    past = [];
    future = [];
    emit('load');
  },

  /**
   * Mutate the project. `key` groups rapid edits (e.g. typing in one field)
   * into a single undo step.
   */
  update(mutator, { key = null, event = 'change' } = {}) {
    const snapshot = JSON.stringify(project);
    const now = Date.now();
    mutator(project);
    project.updatedAt = now;
    if (!(key && key === lastKey && now - lastTime < 1200)) {
      past.push(snapshot);
      if (past.length > 80) past.shift();
    }
    lastKey = key;
    lastTime = now;
    future = [];
    saveState = 'saving';
    persist();
    emit(event);
  },

  undo() {
    if (!past.length) return;
    future.push(JSON.stringify(project));
    project = JSON.parse(past.pop());
    lastKey = null;
    if (!project.sections.some((s) => s.id === selectedId)) selectedId = null;
    persist();
    emit('history');
  },

  redo() {
    if (!future.length) return;
    past.push(JSON.stringify(project));
    project = JSON.parse(future.pop());
    lastKey = null;
    persist();
    emit('history');
  },

  select(id) {
    selectedId = id;
    emit('select');
  },

  saveNow() {
    persist.flush();
  },
};
