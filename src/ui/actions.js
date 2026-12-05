// Project mutations used by several panels.
import { store } from '../state.js';
import { createSection, getSection } from '../sections/index.js';
import { clone, uid } from '../util.js';
import { toast } from './dom.js';

const idx = (id) => store.project.sections.findIndex((s) => s.id === id);

export function insertSection(section) {
  store.update((p) => {
    let at = p.sections.length;
    const sel = idx(store.selectedId);
    if (sel !== -1) at = sel + 1;
    else {
      const footer = p.sections.findIndex((s) => s.type === 'footer');
      if (footer !== -1) at = footer;
    }
    // Keep navbars on top unless the user chose a position.
    if (section.type === 'navbar' && sel === -1) at = 0;
    p.sections.splice(at, 0, section);
  }, { event: 'struct' });
  store.select(section.id);
}

export function addSection(type, props) {
  const s = createSection(type, props);
  // Avoid duplicate anchors like "features" twice.
  const taken = new Set(store.project.sections.map((x) => x.anchor));
  if (taken.has(s.anchor)) { let n = 2; while (taken.has(`${s.anchor}-${n}`)) n++; s.anchor = `${s.anchor}-${n}`; }
  insertSection(s);
  toast(`${getSection(type).label} added`, 'success', 1600);
}

export function moveSection(id, dir) {
  store.update((p) => {
    const i = idx(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= p.sections.length) return;
    [p.sections[i], p.sections[j]] = [p.sections[j], p.sections[i]];
  }, { event: 'struct' });
}

export function moveSectionTo(id, toIndex) {
  store.update((p) => {
    const i = idx(id);
    if (i < 0) return;
    const [s] = p.sections.splice(i, 1);
    p.sections.splice(Math.max(0, Math.min(toIndex, p.sections.length)), 0, s);
  }, { event: 'struct' });
}

export function duplicateSection(id) {
  const i = idx(id);
  if (i < 0) return;
  const copy = { ...clone(store.project.sections[i]), id: uid('sec') };
  copy.anchor = `${copy.anchor}-copy`;
  store.update((p) => p.sections.splice(i + 1, 0, copy), { event: 'struct' });
  store.select(copy.id);
}

export function removeSection(id) {
  const s = store.project.sections[idx(id)];
  if (!s) return;
  store.update((p) => p.sections.splice(idx(id), 1), { event: 'struct' });
  if (store.selectedId === id) store.select(null);
  toast(`${getSection(s.type)?.label || 'Section'} removed — press Ctrl+Z to undo`, 'info');
}

export function toggleHidden(id) {
  store.update((p) => { const s = p.sections[idx(id)]; s.hidden = !s.hidden; }, { event: 'struct' });
}

export function setProp(id, key, value, structural = false) {
  store.update((p) => { p.sections[idx(id)].props[key] = value; }, { key: `${id}.${key}`, event: structural ? 'struct' : 'change' });
}

export function addCredit(credit) {
  if (!credit) return;
  store.update((p) => {
    p.meta.credits = p.meta.credits || [];
    if (!p.meta.credits.some((c) => c.url && c.url === credit.url)) p.meta.credits.push(credit);
  });
}
