// Media picker (free stock photos + upload) and icon picker (Lucide).
import { h, icon, openModal, refreshIcons, toast, button } from './dom.js';
import { MEDIA_PROVIDERS, searchImages, fileToDataUrl } from '../media.js';

export const COMMON_ICONS = [
  'zap', 'sparkles', 'star', 'heart', 'shield-check', 'lock', 'check', 'circle-check', 'rocket', 'target', 'trending-up', 'chart-line',
  'palette', 'brush', 'pen-tool', 'camera', 'image', 'film', 'music', 'mic', 'headphones', 'code', 'code-xml', 'terminal', 'cpu', 'database',
  'cloud', 'globe', 'wifi', 'smartphone', 'monitor', 'monitor-smartphone', 'laptop', 'tablet', 'mail', 'phone', 'message-circle', 'send',
  'map-pin', 'calendar', 'clock', 'timer', 'users', 'user', 'smile', 'thumbs-up', 'award', 'gift', 'shopping-cart', 'shopping-bag', 'credit-card',
  'wallet', 'badge-dollar-sign', 'tag', 'truck', 'package', 'box', 'leaf', 'sun', 'moon', 'droplet', 'flame', 'coffee', 'croissant', 'utensils',
  'pizza', 'wine', 'dumbbell', 'bike', 'car', 'plane', 'house', 'building', 'store', 'briefcase', 'graduation-cap', 'book-open', 'lightbulb',
  'puzzle', 'settings', 'wrench', 'hammer', 'scissors', 'paw-print', 'baby', 'stethoscope', 'hexagon', 'circle', 'square', 'triangle',
  'rss', 'link', 'external-link', 'arrow-right', 'at-sign', 'share-2', 'video', 'podcast', 'newspaper', 'hash',
];

export function openIconPicker(current, onPick) {
  const grid = h('div', { class: 'icon-grid' });
  const custom = h('input', { class: 'input', placeholder: 'Any Lucide icon name, e.g. "sprout"', value: current || '' });
  const filter = h('input', { class: 'input', type: 'search', placeholder: 'Filter icons…', onInput: () => draw(filter.value) });
  let modal;
  const draw = (q = '') => {
    grid.replaceChildren(...COMMON_ICONS.filter((n) => n.includes(q.toLowerCase().trim())).map((n) =>
      h('button', { class: `icon-cell${n === current ? ' is-active' : ''}`, type: 'button', title: n, onClick: () => { onPick(n); modal.close(); } }, icon(n, 22), h('small', {}, n))));
    refreshIcons();
  };
  modal = openModal({
    title: 'Choose an icon',
    wide: true,
    body: h('div', { class: 'stack' }, filter, grid,
      h('div', { class: 'row' }, custom, button('Use', () => { const v = custom.value.trim().toLowerCase(); if (/^[a-z0-9-]+$/.test(v)) { onPick(v); modal.close(); } else toast('Icon names use lowercase letters, numbers and dashes.', 'error'); }, { cls: 'btn-primary' })),
      h('p', { class: 'hint' }, 'Browse 1,500+ free icons at ', h('a', { href: 'https://lucide.dev/icons/', target: '_blank', rel: 'noopener' }, 'lucide.dev/icons'), ' (ISC license). Lucide has no brand logos; use generic icons like globe, mail, video or at-sign.')),
  });
  draw();
  filter.focus();
}

/**
 * @param {object} settings  app settings (for optional Pexels/Unsplash keys)
 * @param {(src: string, credit?: object) => void} onPick
 */
export function openMediaPicker(settings, onPick, { query = '' } = {}) {
  const providerSel = h('select', { class: 'input' }, Object.entries(MEDIA_PROVIDERS).map(([k, p]) =>
    h('option', { value: k, disabled: p.needsKey && !settings.media[p.needsKey] }, p.label + (p.needsKey && !settings.media[p.needsKey] ? ' — add key in AI tab' : ''))));
  const q = h('input', { class: 'input', type: 'search', placeholder: 'Search free photos, e.g. "coffee shop"', value: query });
  const grid = h('div', { class: 'media-grid' });
  const status = h('p', { class: 'hint' }, 'Openverse searches 600M+ openly licensed images. Attribution is saved automatically to CREDITS.md on export.');
  let page = 1;
  let modal;
  const more = button('Load more', () => run(false), { cls: 'btn-ghost' });
  more.hidden = true;

  async function run(reset = true) {
    if (!q.value.trim()) return;
    if (reset) { page = 1; grid.replaceChildren(); } else page += 1;
    status.textContent = 'Searching…';
    try {
      const results = await searchImages(providerSel.value, q.value, settings.media, page);
      status.textContent = results.length ? `${providerSel.selectedOptions[0].textContent.split(' —')[0]} · click an image to use it` : 'No results. Try different words.';
      more.hidden = results.length < 18;
      grid.append(...results.map((r) => h('button', { class: 'media-cell', type: 'button', title: r.credit?.attribution || r.alt, onClick: () => { onPick(r.src, { ...r.credit, alt: r.alt }); modal.close(); } },
        h('img', { src: r.thumb, alt: r.alt, loading: 'lazy' }))));
    } catch (e) {
      status.textContent = e.message;
    }
  }

  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onChange: async () => {
    const f = file.files[0];
    if (!f) return;
    try {
      const data = await fileToDataUrl(f);
      if (data.length > 1.5e6) toast('Large image — it will be compressed into your project. Consider a smaller file.', 'info');
      onPick(data, null);
      modal.close();
    } catch (e) { toast(e.message, 'error'); }
  } });
  const url = h('input', { class: 'input', placeholder: 'https://… image URL' });

  modal = openModal({
    title: 'Free images',
    wide: true,
    body: h('div', { class: 'stack' },
      h('form', { class: 'row', onSubmit: (e) => { e.preventDefault(); run(true); } }, providerSel, q, button('Search', null, { cls: 'btn-primary', type: 'submit', icon: 'search' })),
      status, grid, more,
      h('div', { class: 'divider' }, 'or'),
      h('div', { class: 'row' }, button('Upload from device', () => file.click(), { icon: 'upload' }), file),
      h('form', { class: 'row', onSubmit: (e) => { e.preventDefault(); if (url.value.trim()) { onPick(url.value.trim(), null); modal.close(); } } }, url, button('Use URL', null, { type: 'submit' })),
      h('div', { class: 'row' }, button('Remove image', () => { onPick('', null); modal.close(); }, { cls: 'btn-ghost', icon: 'trash-2' }))),
  });
  if (query) run(true);
  q.focus();
}
