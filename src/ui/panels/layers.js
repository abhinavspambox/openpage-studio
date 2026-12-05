// "Layers" tab: reorder (drag & drop or arrows), hide, duplicate, delete.
import { store } from '../../state.js';
import { getSection } from '../../sections/index.js';
import { h, icon, iconButton, refreshIcons } from '../dom.js';
import { moveSection, moveSectionTo, duplicateSection, removeSection, toggleHidden } from '../actions.js';

export function initLayersPanel(root, ctx) {
  let dragId = null;

  function render() {
    const list = h('ol', { class: 'layers' });
    store.project.sections.forEach((s, i) => {
      const def = getSection(s.type) || { label: s.type, icon: 'square' };
      const li = h('li', {
        class: `layer${s.id === store.selectedId ? ' is-selected' : ''}${s.hidden ? ' is-hidden' : ''}`,
        draggable: 'true',
        onDragstart: (e) => { dragId = s.id; e.dataTransfer.effectAllowed = 'move'; li.classList.add('dragging'); },
        onDragend: () => { dragId = null; li.classList.remove('dragging'); },
        onDragover: (e) => { e.preventDefault(); li.classList.add('drop-target'); },
        onDragleave: () => li.classList.remove('drop-target'),
        onDrop: (e) => { e.preventDefault(); li.classList.remove('drop-target'); if (dragId && dragId !== s.id) moveSectionTo(dragId, i); },
      },
      h('span', { class: 'grip', title: 'Drag to reorder' }, icon('grip-vertical')),
      h('button', { class: 'layer-main', type: 'button', onClick: () => { store.select(s.id); ctx.openInspector?.(); } },
        icon(def.icon), h('span', {}, def.label, s.customHtml != null ? h('em', {}, ' · HTML') : null), h('small', {}, `#${s.anchor || s.type}`)),
      h('span', { class: 'layer-actions' },
        iconButton('chevron-up', 'Move up', () => moveSection(s.id, -1)),
        iconButton('chevron-down', 'Move down', () => moveSection(s.id, 1)),
        iconButton(s.hidden ? 'eye-off' : 'eye', s.hidden ? 'Show' : 'Hide', () => toggleHidden(s.id)),
        iconButton('copy', 'Duplicate', () => duplicateSection(s.id)),
        iconButton('trash-2', 'Delete', () => removeSection(s.id), 'btn-danger-ghost')));
      list.append(li);
    });
    root.replaceChildren(
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Page sections'), h('p', { class: 'hint' }, 'Drag to reorder, or use the arrows.')),
      store.project.sections.length ? list : h('p', { class: 'empty' }, 'No sections yet. Add one from the Add tab.'));
    refreshIcons();
  }

  store.subscribe((t) => { if (['load', 'struct', 'history', 'select'].includes(t)) render(); });
  render();
}
