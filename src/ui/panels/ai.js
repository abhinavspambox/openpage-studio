// "AI" tab: choose a free provider, generate pages/sections.
import { store } from '../../state.js';
import { PROVIDERS, listModels, chat } from '../../ai/providers.js';
import { generatePage, generateSection, isOffline } from '../../ai/index.js';
import { SECTIONS } from '../../sections/index.js';
import { pageOutline } from '../../render.js';
import { h, icon, button, busy, toast, confirmDialog, refreshIcons } from '../dom.js';
import { insertSection } from '../actions.js';

const EXAMPLES = [
  'A landing page for "Sprout", a free app that reminds you to water your plants',
  'Portfolio for a wedding photographer in Lisbon called Ana Costa',
  'A neighbourhood bakery called "Rise & Shine" with opening hours and a menu',
];

export function initAiPanel(root, ctx) {
  const { settings } = ctx;

  function providerBox() {
    const prov = settings.ai.provider;
    const meta = PROVIDERS[prov];
    const cfg = settings.ai[prov] || {};
    const listId = `models_${prov}`;
    const datalist = h('datalist', { id: listId });
    const status = h('p', { class: 'hint' });

    const fields = meta.fields.map((f) => h('div', { class: 'field' },
      h('label', { class: 'field-label' }, f.label),
      h('input', {
        class: 'input', type: f.type || 'text', placeholder: f.placeholder, value: cfg[f.key] || '', autocomplete: 'off',
        list: f.key === 'model' ? listId : undefined,
        onChange: (e) => { settings.ai[prov][f.key] = e.target.value.trim(); ctx.saveSettings(); },
      })));

    const listBtn = button('List models', () => busy(listBtn, async () => {
      const models = await listModels(prov, settings.ai[prov]);
      datalist.replaceChildren(...models.map((m) => h('option', { value: m })));
      status.textContent = models.length ? `${models.length} models found. Click the Model box to pick one.` : 'No models found.';
    }), { icon: 'list', cls: 'btn-sm btn-ghost' });

    const testBtn = button('Test', () => busy(testBtn, async () => {
      status.textContent = 'Testing…';
      const reply = await chat(prov, settings.ai[prov], [{ role: 'user', content: 'Reply with the JSON {"ok":true} and nothing else.' }], { json: true, onProgress: (t) => { status.textContent = t; } });
      status.textContent = `Connected ✓ ${String(reply).slice(0, 60)}`;
      toast('AI provider works!', 'success');
    }), { icon: 'plug-zap', cls: 'btn-sm' });

    return h('div', { class: 'card' },
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Free AI provider'),
        h('select', { class: 'input', onChange: (e) => { settings.ai.provider = e.target.value; ctx.saveSettings(); render(); } },
          Object.entries(PROVIDERS).map(([k, p]) => h('option', { value: k, selected: k === prov }, p.label)))),
      h('p', { class: 'hint' }, meta.help),
      ...fields, datalist,
      prov !== 'offline' ? h('div', { class: 'row' }, testBtn, listBtn) : null,
      status,
      meta.fields.some((f) => f.type === 'password') ? h('p', { class: 'hint' }, icon('lock', 12), ' Keys are saved only in this browser (localStorage) and sent only to the provider.') : null);
  }

  function generateBox() {
    const prompt = h('textarea', { class: 'input', rows: 4, placeholder: 'Describe your site: what it is, who it is for, the vibe…' });
    const examples = h('div', { class: 'chips' }, EXAMPLES.map((ex) => h('button', { type: 'button', class: 'chip', onClick: () => { prompt.value = ex; } }, ex.slice(0, 38) + '…')));
    const status = h('p', { class: 'hint' });
    const genBtn = button('Generate page', () => busy(genBtn, async () => {
      if (!prompt.value.trim()) return toast('Describe your site first.', 'error');
      if (store.project.sections.length > 2 && !(await confirmDialog('Replace the current page with a generated one? (You can undo with Ctrl+Z.)', { okLabel: 'Replace page' }))) return;
      status.textContent = isOffline(settings) ? 'Building from templates…' : 'Asking the model… free models can take 10–60 seconds.';
      const r = await generatePage(settings, prompt.value.trim(), { onProgress: (t) => { status.textContent = t; } });
      store.update((p) => {
        p.sections = r.sections;
        Object.assign(p.theme, r.theme || {});
        if (r.name) { p.name = r.name; }
        if (r.title) p.meta.title = r.title; else if (r.name) p.meta.title = r.name;
        if (r.description) p.meta.description = r.description;
      }, { event: 'struct' });
      store.select(null);
      ctx.refreshTitle();
      status.textContent = '';
      toast(isOffline(settings) ? 'Page built from a template. Connect a free AI model above for custom copy.' : 'Page generated! Review the text and swap in real images.', 'success', 5000);
    }), { icon: 'sparkles', cls: 'btn-primary' });

    const type = h('select', { class: 'input' }, h('option', { value: 'auto' }, 'Let AI choose'),
      SECTIONS.filter((s) => !['custom'].includes(s.type)).map((s) => h('option', { value: s.type }, s.label)));
    const secPrompt = h('input', { class: 'input', placeholder: 'e.g. "3 pricing tiers for a dog-walking service"' });
    const secBtn = button('Add section', () => busy(secBtn, async () => {
      if (!secPrompt.value.trim()) return toast('Describe the section first.', 'error');
      const s = await generateSection(settings, type.value, secPrompt.value.trim(), pageOutline(store.project));
      insertSection(s);
      toast('Section added — Ctrl+Z to undo', 'success');
    }), { icon: 'plus' });

    return [
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Generate a whole page')),
      h('div', { class: 'stack' }, prompt, examples, genBtn, status),
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Generate one section')),
      h('div', { class: 'stack' }, type, secPrompt, secBtn),
      h('p', { class: 'hint' }, 'Tip: select a section and use "Improve copy with AI" in the editor panel. The Check tab gives contrast, SEO and layout advice.'),
    ];
  }

  function mediaKeys() {
    const field = (key, label, url) => h('div', { class: 'field' }, h('label', { class: 'field-label' }, label, ' ', h('a', { href: url, target: '_blank', rel: 'noopener', class: 'hint-inline' }, 'get a free key')),
      h('input', { class: 'input', type: 'password', autocomplete: 'off', value: settings.media[key] || '', onChange: (e) => { settings.media[key] = e.target.value.trim(); ctx.saveSettings(); } }));
    return h('details', { class: 'card' }, h('summary', {}, 'Optional free stock photo keys'),
      h('p', { class: 'hint' }, 'Openverse works with no key. Add these for more photo choices.'),
      field('pexelsKey', 'Pexels API key', 'https://www.pexels.com/api/'),
      field('unsplashKey', 'Unsplash access key', 'https://unsplash.com/developers'));
  }

  function render() {
    root.replaceChildren(
      h('div', { class: 'panel-intro' }, h('h3', {}, 'AI assistant'), h('p', { class: 'hint' }, 'Everything here is free: local models, in-browser models or free-tier keys.')),
      providerBox(), ...generateBox(), mediaKeys());
    refreshIcons();
  }
  render();
}
