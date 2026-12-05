import { esc, icon, sectionHead } from './_shared.js';

export default {
  type: 'features',
  label: 'Features',
  icon: 'layout-grid',
  description: 'A grid of benefits with icons.',
  defaults: {
    eyebrow: 'Why us',
    title: 'Everything you need, nothing you don’t',
    subtitle: 'Explain the three to six biggest benefits in plain words.',
    columns: '3',
    background: 'alt',
    items: [
      { icon: 'zap', title: 'Fast by default', text: 'Static pages load instantly and cost nothing to host.' },
      { icon: 'shield-check', title: 'Private', text: 'Your work stays in your browser until you export it.' },
      { icon: 'palette', title: 'Your style', text: 'Colors, fonts and spacing update everywhere at once.' },
      { icon: 'smartphone', title: 'Responsive', text: 'Looks great on phones, tablets and desktops.' },
      { icon: 'code', title: 'Clean code', text: 'Readable HTML and CSS you can edit by hand.' },
      { icon: 'heart', title: 'Free forever', text: 'MIT licensed. No accounts, no paywalls, no lock-in.' },
    ],
  },
  fields: [
    { key: 'eyebrow', label: 'Small label', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
    { key: 'columns', label: 'Columns (desktop)', type: 'select', options: [['2', '2'], ['3', '3'], ['4', '4']] },
    { key: 'background', label: 'Background', type: 'select', options: [['default', 'Page'], ['alt', 'Surface']] },
    { key: 'items', label: 'Features', type: 'list', itemLabel: 'title', item: [
      { key: 'icon', label: 'Icon', type: 'icon' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'text', label: 'Text', type: 'textarea', rows: 2 },
    ] },
  ],
  render(p, { id }) {
    const cols = ['2', '3', '4'].includes(String(p.columns)) ? p.columns : '3';
    const items = (p.items || []).map((f) => `<div class="os-card os-feature">
        ${f.icon ? `<div class="os-icon">${icon(f.icon)}</div>` : ''}
        <h3>${esc(f.title)}</h3>
        <p>${esc(f.text)}</p>
      </div>`).join('\n      ');
    return `<section id="${id}" class="os-section${p.background === 'alt' ? ' os-section--alt' : ''}">
  <div class="os-container">
    ${sectionHead(p.eyebrow, p.title, p.subtitle)}
    <div class="os-grid os-cols-${cols}">
      ${items}
    </div>
  </div>
</section>`;
  },
};
