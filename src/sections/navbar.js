import { esc, safeUrl, icon, btn } from './_shared.js';

export default {
  type: 'navbar',
  label: 'Navbar',
  icon: 'panel-top',
  description: 'Logo, links and a call-to-action. Collapses to a menu on mobile.',
  defaults: {
    brand: 'Acme',
    brandIcon: 'hexagon',
    links: [
      { label: 'Features', url: '#features' },
      { label: 'Pricing', url: '#pricing' },
      { label: 'FAQ', url: '#faq' },
      { label: 'Contact', url: '#contact' },
    ],
    ctaText: 'Get started',
    ctaUrl: '#contact',
    sticky: true,
  },
  fields: [
    { key: 'brand', label: 'Brand name', type: 'text' },
    { key: 'brandIcon', label: 'Brand icon', type: 'icon' },
    { key: 'links', label: 'Links', type: 'list', itemLabel: 'label', item: [
      { key: 'label', label: 'Label', type: 'text' },
      { key: 'url', label: 'URL or #section-id', type: 'url' },
    ] },
    { key: 'ctaText', label: 'Button text', type: 'text' },
    { key: 'ctaUrl', label: 'Button link', type: 'url' },
    { key: 'sticky', label: 'Stick to top while scrolling', type: 'checkbox' },
  ],
  render(p, { id }) {
    const links = (p.links || []).map((l) => `<a href="${esc(safeUrl(l.url))}">${esc(l.label)}</a>`).join('');
    return `<header id="${id}" class="os-nav${p.sticky ? ' os-nav--sticky' : ''}">
  <div class="os-container os-nav__inner">
    <a class="os-nav__brand" href="#">${icon(p.brandIcon)}<span>${esc(p.brand)}</span></a>
    <button class="os-nav__toggle" type="button" aria-label="Toggle menu" aria-expanded="false" data-os-toggle>${icon('menu')}</button>
    <nav class="os-nav__menu" aria-label="Main">
      <div class="os-nav__links">${links}</div>
      ${btn(p.ctaText, p.ctaUrl, 'primary')}
    </nav>
  </div>
</header>`;
  },
};
