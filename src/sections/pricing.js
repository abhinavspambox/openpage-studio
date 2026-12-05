import { esc, icon, btn, sectionHead, lines } from './_shared.js';

export default {
  type: 'pricing',
  label: 'Pricing',
  icon: 'badge-dollar-sign',
  description: 'Plans side by side with a highlighted favourite.',
  defaults: {
    eyebrow: 'Pricing',
    title: 'Simple, honest pricing',
    subtitle: 'Start free. Upgrade only if you need more.',
    plans: [
      { name: 'Starter', price: '$0', period: '/month', description: 'For trying things out.', features: 'One project\nCommunity support\nAll core features', ctaText: 'Start free', ctaUrl: '#contact', featured: false },
      { name: 'Pro', price: '$12', period: '/month', description: 'For growing teams.', features: 'Unlimited projects\nPriority support\nCustom domain', ctaText: 'Choose Pro', ctaUrl: '#contact', featured: true },
      { name: 'Business', price: 'Custom', period: '', description: 'For larger organisations.', features: 'Everything in Pro\nSSO & audit logs\nDedicated help', ctaText: 'Contact us', ctaUrl: '#contact', featured: false },
    ],
  },
  fields: [
    { key: 'eyebrow', label: 'Small label', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
    { key: 'plans', label: 'Plans', type: 'list', itemLabel: 'name', item: [
      { key: 'name', label: 'Plan name', type: 'text' },
      { key: 'price', label: 'Price', type: 'text' },
      { key: 'period', label: 'Period (e.g. /month)', type: 'text' },
      { key: 'description', label: 'Short description', type: 'text' },
      { key: 'features', label: 'Features (one per line)', type: 'textarea', rows: 4 },
      { key: 'ctaText', label: 'Button text', type: 'text' },
      { key: 'ctaUrl', label: 'Button link', type: 'url' },
      { key: 'featured', label: 'Highlight this plan', type: 'checkbox' },
    ] },
  ],
  render(p, { id }) {
    const plans = (p.plans || []).map((pl) => `<div class="os-card os-plan${pl.featured ? ' os-plan--featured' : ''}">
        ${pl.featured ? '<span class="os-plan__badge">Most popular</span>' : ''}
        <h3>${esc(pl.name)}</h3>
        <p class="os-plan__price"><strong>${esc(pl.price)}</strong>${pl.period ? `<span>${esc(pl.period)}</span>` : ''}</p>
        ${pl.description ? `<p class="os-muted">${esc(pl.description)}</p>` : ''}
        <ul class="os-checklist">${lines(pl.features).map((f) => `<li>${icon('check')}<span>${esc(f)}</span></li>`).join('')}</ul>
        ${btn(pl.ctaText, pl.ctaUrl, pl.featured ? 'primary' : 'ghost')}
      </div>`).join('\n      ');
    return `<section id="${id}" class="os-section">
  <div class="os-container">
    ${sectionHead(p.eyebrow, p.title, p.subtitle)}
    <div class="os-grid os-pricing">
      ${plans}
    </div>
  </div>
</section>`;
  },
};
