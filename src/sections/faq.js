import { esc, sectionHead } from './_shared.js';

export default {
  type: 'faq',
  label: 'FAQ',
  icon: 'circle-help',
  description: 'Expandable questions and answers (no JavaScript needed).',
  defaults: {
    eyebrow: 'FAQ',
    title: 'Frequently asked questions',
    subtitle: '',
    items: [
      { q: 'Is it really free?', a: 'Yes. The builder is MIT licensed and the sites it exports can be hosted free on GitHub Pages, Cloudflare Pages or Netlify.' },
      { q: 'Do I need to know how to code?', a: 'No. Use the visual editor, or open the code editor whenever you want full control.' },
      { q: 'Where is my data stored?', a: 'In your own browser (IndexedDB). Export a backup file at any time.' },
    ],
  },
  fields: [
    { key: 'eyebrow', label: 'Small label', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
    { key: 'items', label: 'Questions', type: 'list', itemLabel: 'q', item: [
      { key: 'q', label: 'Question', type: 'text' },
      { key: 'a', label: 'Answer', type: 'textarea' },
    ] },
  ],
  render(p, { id }) {
    const items = (p.items || []).map((f) => `<details class="os-faq__item">
        <summary>${esc(f.q)}</summary>
        <p>${esc(f.a)}</p>
      </details>`).join('\n      ');
    return `<section id="${id}" class="os-section">
  <div class="os-container os-narrow">
    ${sectionHead(p.eyebrow, p.title, p.subtitle)}
    <div class="os-faq">
      ${items}
    </div>
  </div>
</section>`;
  },
};
