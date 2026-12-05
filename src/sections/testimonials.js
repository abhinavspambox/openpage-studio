import { esc, img, sectionHead, initials } from './_shared.js';

export default {
  type: 'testimonials',
  label: 'Testimonials',
  icon: 'quote',
  description: 'Quotes from real customers.',
  defaults: {
    eyebrow: 'Testimonials',
    title: 'What people say',
    subtitle: 'Replace these with real quotes from real customers (with their permission).',
    background: 'alt',
    items: [
      { quote: 'Put a short, specific quote from a real customer here.', name: 'Customer name', role: 'Role, Company', avatar: '' },
      { quote: 'Specific results beat vague praise: "We launched in a day."', name: 'Customer name', role: 'Role, Company', avatar: '' },
      { quote: 'Ask happy customers if you can feature their words.', name: 'Customer name', role: 'Role, Company', avatar: '' },
    ],
  },
  fields: [
    { key: 'eyebrow', label: 'Small label', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
    { key: 'background', label: 'Background', type: 'select', options: [['default', 'Page'], ['alt', 'Surface']] },
    { key: 'items', label: 'Testimonials', type: 'list', itemLabel: 'name', item: [
      { key: 'quote', label: 'Quote', type: 'textarea' },
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'role', label: 'Role / company', type: 'text' },
      { key: 'avatar', label: 'Photo (optional)', type: 'image' },
    ] },
  ],
  render(p, { id }) {
    const items = (p.items || []).map((t) => `<figure class="os-card os-quote">
        <blockquote>“${esc(t.quote)}”</blockquote>
        <figcaption>
          ${t.avatar ? img(t.avatar, t.name, 'os-avatar') : `<span class="os-avatar" aria-hidden="true">${esc(initials(t.name))}</span>`}
          <span><strong>${esc(t.name)}</strong>${t.role ? `<small>${esc(t.role)}</small>` : ''}</span>
        </figcaption>
      </figure>`).join('\n      ');
    return `<section id="${id}" class="os-section${p.background === 'alt' ? ' os-section--alt' : ''}">
  <div class="os-container">
    ${sectionHead(p.eyebrow, p.title, p.subtitle)}
    <div class="os-grid">
      ${items}
    </div>
  </div>
</section>`;
  },
};
