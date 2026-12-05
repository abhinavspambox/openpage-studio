// "Page" tab: SEO meta, language, favicon, Tailwind, custom CSS and head code.
import { store } from '../../state.js';
import { h, button, busy, refreshIcons, toast } from '../dom.js';
import { renderField } from '../fields.js';
import { suggestMeta, isOffline } from '../../ai/index.js';
import { applyFix } from '../../audit.js';
import { addCredit } from '../actions.js';

export function initPagePanel(root, ctx) {
  const set = (k, v, structural = false) => store.update((p) => { p.meta[k] = v; }, { key: `meta.${k}`, event: structural ? 'struct' : 'change' });

  function counter(value, min, max) {
    const el = h('span', { class: 'count' });
    el.update = (v) => {
      const n = (v || '').length;
      el.className = `count ${n >= min && n <= max ? 'ok' : 'warn'}`;
      el.textContent = `${n}/${max}`;
    };
    el.update(value);
    return el;
  }

  function render() {
    const m = store.project.meta;
    const titleCount = counter(m.title, 10, 60);
    const descCount = counter(m.description, 50, 160);
    const metaBtn = button('Suggest title & description', () => busy(metaBtn, async () => {
      if (isOffline(ctx.settings)) {
        store.update((p) => { p.meta.title = ''; p.meta.description = ''; applyFix(p, 'meta'); }, { event: 'struct' });
        toast('Filled from your hero section. Connect a free AI model for smarter suggestions.', 'info', 4000);
        return;
      }
      const r = await suggestMeta(ctx.settings, store.project);
      if (r) store.update((p) => { if (r.title) p.meta.title = r.title; if (r.description) p.meta.description = r.description; }, { event: 'struct' });
      toast('SEO title and description updated', 'success');
    }), { icon: 'sparkles', cls: 'btn-sm' });

    root.replaceChildren(
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Search & sharing (SEO)')),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Page title ', titleCount),
        h('input', { class: 'input', value: m.title || '', onInput: (e) => { set('title', e.target.value); titleCount.update(e.target.value); } })),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Meta description ', descCount),
        h('textarea', { class: 'input', rows: 3, value: m.description || '', onInput: (e) => { set('description', e.target.value); descCount.update(e.target.value); } })),
      metaBtn,
      h('div', { class: 'grid-2' },
        h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Language code'), h('input', { class: 'input', value: m.lang || 'en', placeholder: 'en', onInput: (e) => set('lang', e.target.value.trim()) })),
        h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Favicon emoji'), h('input', { class: 'input', value: m.favicon || '', maxlength: 4, onInput: (e) => set('favicon', e.target.value.trim()) }))),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Final site URL (optional)'),
        h('input', { class: 'input', value: m.siteUrl || '', placeholder: 'https://yourname.github.io/site/', onInput: (e) => set('siteUrl', e.target.value.trim()) }),
        h('p', { class: 'hint' }, 'Used for canonical and og:url tags.')),
      renderField({ key: 'ogImage', label: 'Social share image (og:image)', type: 'image' }, m.ogImage, (v) => set('ogImage', v, true), { settings: ctx.settings, onCredit: addCredit, scope: 'meta' }),

      h('div', { class: 'panel-intro' }, h('h3', {}, 'Code')),
      h('label', { class: 'field field-check' },
        h('input', { type: 'checkbox', checked: !!m.tailwind, onChange: (e) => set('tailwind', e.target.checked, true) }),
        h('span', {}, 'Enable Tailwind CSS utilities ', h('small', { class: 'hint-inline' }, '(browser build, great for prototyping; see README to compile for production)'))),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Custom CSS'),
        h('textarea', { class: 'input code', rows: 10, spellcheck: 'false', placeholder: '.os-hero h1 { letter-spacing: -0.03em; }', value: m.customCss || '', onInput: (e) => set('customCss', e.target.value) })),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Extra <head> HTML (export only)'),
        h('textarea', { class: 'input code', rows: 4, spellcheck: 'false', placeholder: '<!-- e.g. free, privacy-friendly analytics like GoatCounter -->', value: m.headHtml || '', onInput: (e) => set('headHtml', e.target.value) }),
        h('p', { class: 'hint' }, 'Not run inside the builder preview, for safety.')),

      m.credits?.length ? h('div', {},
        h('div', { class: 'panel-intro' }, h('h3', {}, `Media credits (${m.credits.length})`), h('p', { class: 'hint' }, 'Exported as CREDITS.md. Openly licensed images usually require attribution.')),
        h('ul', { class: 'credits' }, m.credits.map((c, i) => h('li', {}, h('span', {}, c.attribution || c.title || 'Image'),
          button('', () => store.update((p) => p.meta.credits.splice(i, 1), { event: 'struct' }), { icon: 'x', cls: 'btn-icon btn-sm', title: 'Remove credit' }))))) : null,
    );
    refreshIcons();
  }

  store.subscribe((t) => { if (['load', 'history', 'struct'].includes(t)) render(); });
  render();
}
