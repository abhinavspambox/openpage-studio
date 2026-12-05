// Right-hand panel: edit the selected section's content, code, or ask AI to improve it.
import { store } from '../../state.js';
import { getSection } from '../../sections/index.js';
import { renderSection, anchorsFor } from '../../render.js';
import { clone, slugify } from '../../util.js';
import { h, icon, iconButton, button, refreshIcons, busy, toast, confirmDialog } from '../dom.js';
import { renderField } from '../fields.js';
import { setProp, moveSection, duplicateSection, removeSection, toggleHidden, addCredit } from '../actions.js';
import { improveSection, isOffline } from '../../ai/index.js';

export function initInspector(root, ctx) {
  let tab = 'content';

  let lastId = null;
  function render() {
    const s = store.selected;
    const keepScroll = s && s.id === lastId ? root.scrollTop : 0;
    lastId = s?.id || null;
    root.replaceChildren();
    if (!s) {
      root.append(h('div', { class: 'empty' },
        icon('mouse-pointer-click', 28),
        h('h3', {}, 'Nothing selected'),
        h('p', {}, 'Click any section in the preview (or in Layers) to edit its text, images, links and code.')));
      refreshIcons();
      return;
    }
    const def = getSection(s.type) || { label: s.type, fields: [] };
    const header = h('div', { class: 'insp-head' },
      h('div', { class: 'insp-title' }, icon(def.icon || 'square', 18), h('strong', {}, def.label), s.hidden ? h('span', { class: 'badge' }, 'hidden') : null),
      h('div', { class: 'row-tight' },
        iconButton('arrow-up', 'Move up', () => moveSection(s.id, -1)),
        iconButton('arrow-down', 'Move down', () => moveSection(s.id, 1)),
        iconButton('copy', 'Duplicate', () => duplicateSection(s.id)),
        iconButton(s.hidden ? 'eye' : 'eye-off', s.hidden ? 'Show' : 'Hide', () => toggleHidden(s.id)),
        iconButton('trash-2', 'Delete section', () => removeSection(s.id), 'btn-danger-ghost'),
        iconButton('x', 'Close', () => { store.select(null); ctx.closeSheets?.(); }, 'only-mobile')));

    const tabs = h('div', { class: 'seg' },
      ['content', 'code'].map((t) => h('button', { type: 'button', class: tab === t ? 'is-active' : '', onClick: () => { tab = t; render(); } }, t === 'content' ? 'Content' : 'Code')));

    root.append(header, s.type === 'custom' ? null : tabs, tab === 'code' && s.type !== 'custom' ? codeTab(s) : contentTab(s, def));
    root.scrollTop = keepScroll;
    refreshIcons();
  }

  function contentTab(s, def) {
    const wrap = h('div', { class: 'stack' });
    if (s.customHtml != null) {
      wrap.append(h('div', { class: 'notice' },
        h('p', {}, 'This section uses custom HTML, so the visual fields are paused.'),
        h('div', { class: 'row' },
          button('Edit code', () => { tab = 'code'; render(); }, { icon: 'code-xml', cls: 'btn-sm' }),
          button('Back to visual editing', async () => {
            if (await confirmDialog('Discard your custom HTML for this section and return to the visual fields?', { okLabel: 'Discard HTML', danger: true })) {
              store.update((p) => { p.sections.find((x) => x.id === s.id).customHtml = null; }, { event: 'struct' });
            }
          }, { cls: 'btn-sm btn-ghost' }))));
      return wrap;
    }
    const anchor = anchorsFor(store.project.sections)[s.id];
    wrap.append(h('div', { class: 'field' },
      h('label', { class: 'field-label' }, 'Section ID ', h('span', { class: 'hint-inline' }, `link to it with #${anchor}`)),
      h('input', { class: 'input mono', value: s.anchor || '', onChange: (e) => { const v = slugify(e.target.value); e.target.value = v; store.update((p) => { p.sections.find((x) => x.id === s.id).anchor = v; }, { event: 'struct' }); } })));

    const props = clone(s.props);
    for (const field of def.fields) {
      wrap.append(renderField(field, props[field.key], (v, opts) => setProp(s.id, field.key, v, !!opts?.structural), {
        settings: ctx.settings,
        onCredit: addCredit,
        scope: s.id,
      }));
    }

    if (s.type !== 'custom') {
      const instr = h('input', { class: 'input', placeholder: 'Optional: "shorter", "more playful", "for dentists"…' });
      const btn = button('Improve copy with AI', () => busy(btn, async () => {
        const fresh = store.selected;
        const next = await improveSection(ctx.settings, fresh, instr.value.trim(), { onProgress: (t) => toast(t, 'info', 1500) });
        store.update((p) => { p.sections.find((x) => x.id === fresh.id).props = next; }, { event: 'struct' });
        toast(isOffline(ctx.settings) ? 'Tidied with the offline helper. Connect a free AI model in the AI tab for real rewrites.' : 'Copy updated — Ctrl+Z to undo.', 'success', 4000);
      }), { icon: 'wand-sparkles', cls: 'btn-primary' });
      wrap.append(h('div', { class: 'ai-box' }, h('label', { class: 'field-label' }, icon('sparkles'), ' AI writing help'), instr, btn,
        h('p', { class: 'hint' }, `Using: ${ctx.providerLabel()}`)));
    }
    return wrap;
  }

  function codeTab(s) {
    const anchor = anchorsFor(store.project.sections)[s.id];
    const current = s.customHtml ?? renderSection(s, anchor);
    const ta = h('textarea', { class: 'input code', rows: 22, spellcheck: 'false', value: current });
    return h('div', { class: 'stack' },
      h('p', { class: 'hint' }, 'Edit the raw HTML for this section. Use the built-in ', h('code', {}, 'os-*'), ' classes, your own CSS (Page tab), or Tailwind utilities if Tailwind is enabled in the Page tab. Icons: ', h('code', {}, '<i data-lucide="star"></i>'), '.'),
      ta,
      h('div', { class: 'row' },
        button('Apply HTML', () => {
          store.update((p) => { p.sections.find((x) => x.id === s.id).customHtml = ta.value; }, { event: 'struct' });
          toast('Custom HTML applied', 'success', 1600);
        }, { icon: 'check', cls: 'btn-primary' }),
        s.customHtml != null ? button('Revert to visual', () => {
          store.update((p) => { p.sections.find((x) => x.id === s.id).customHtml = null; }, { event: 'struct' });
        }, { icon: 'undo-2', cls: 'btn-ghost' }) : null));
  }

  store.subscribe((type) => {
    if (['select', 'load', 'struct', 'history'].includes(type)) render();
  });
  render();
  return { render };
}
