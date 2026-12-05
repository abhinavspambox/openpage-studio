import { esc, safeUrl, icon } from './_shared.js';

export default {
  type: 'footer',
  label: 'Footer',
  icon: 'panel-bottom',
  description: 'Brand, links, social icons and copyright.',
  defaults: {
    brand: 'Acme',
    text: 'Made with free and open-source tools.',
    links: [
      { label: 'Features', url: '#features' },
      { label: 'Pricing', url: '#pricing' },
      { label: 'Contact', url: '#contact' },
    ],
    socials: [
      { icon: 'globe', url: 'https://example.com' },
      { icon: 'mail', url: 'mailto:hello@example.com' },
      { icon: 'rss', url: '#' },
    ],
    copyright: '© {year} Acme. All rights reserved.',
  },
  fields: [
    { key: 'brand', label: 'Brand', type: 'text' },
    { key: 'text', label: 'Short text', type: 'textarea', rows: 2 },
    { key: 'links', label: 'Links', type: 'list', itemLabel: 'label', item: [
      { key: 'label', label: 'Label', type: 'text' },
      { key: 'url', label: 'URL', type: 'url' },
    ] },
    { key: 'socials', label: 'Social icons', type: 'list', itemLabel: 'icon', item: [
      { key: 'icon', label: 'Icon', type: 'icon' },
      { key: 'url', label: 'URL', type: 'url' },
    ] },
    { key: 'copyright', label: 'Copyright ({year} = current year)', type: 'text' },
  ],
  render(p, { id }) {
    const year = new Date().getFullYear();
    const links = (p.links || []).map((l) => `<a href="${esc(safeUrl(l.url))}">${esc(l.label)}</a>`).join('');
    const socials = (p.socials || []).map((s) => `<a href="${esc(safeUrl(s.url))}" aria-label="${esc(s.icon)}" rel="noopener">${icon(s.icon)}</a>`).join('');
    return `<footer id="${id}" class="os-footer">
  <div class="os-container os-footer__inner">
    <div>
      <strong class="os-footer__brand">${esc(p.brand)}</strong>
      ${p.text ? `<p class="os-muted">${esc(p.text)}</p>` : ''}
    </div>
    ${links ? `<nav class="os-footer__links" aria-label="Footer">${links}</nav>` : ''}
    ${socials ? `<div class="os-footer__social">${socials}</div>` : ''}
  </div>
  <div class="os-container os-footer__bottom"><small>${esc(String(p.copyright || '').replace('{year}', year))}</small></div>
</footer>`;
  },
};
