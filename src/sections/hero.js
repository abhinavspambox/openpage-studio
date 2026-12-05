import { esc, btn, img, placeholder } from './_shared.js';

export default {
  type: 'hero',
  label: 'Hero',
  icon: 'sparkles',
  description: 'Big headline, supporting text, buttons and an optional image.',
  defaults: {
    layout: 'split',
    eyebrow: 'New · Free forever',
    title: 'Build something people love',
    subtitle: 'A short, specific sentence that explains what you offer, who it is for and why it matters.',
    primaryText: 'Get started',
    primaryUrl: '#contact',
    secondaryText: 'Learn more',
    secondaryUrl: '#features',
    image: placeholder('Hero image', 1200, 900, 240),
    imageAlt: 'Product screenshot',
  },
  fields: [
    { key: 'layout', label: 'Layout', type: 'select', options: [['split', 'Text + image'], ['centered', 'Centered'], ['background', 'Image background']] },
    { key: 'eyebrow', label: 'Small label above title', type: 'text' },
    { key: 'title', label: 'Headline', type: 'textarea', rows: 2 },
    { key: 'subtitle', label: 'Subheadline', type: 'textarea' },
    { key: 'primaryText', label: 'Primary button', type: 'text' },
    { key: 'primaryUrl', label: 'Primary link', type: 'url' },
    { key: 'secondaryText', label: 'Secondary button', type: 'text' },
    { key: 'secondaryUrl', label: 'Secondary link', type: 'url' },
    { key: 'image', label: 'Image', type: 'image' },
    { key: 'imageAlt', label: 'Image description (alt text)', type: 'text' },
  ],
  render(p, { id }) {
    const layout = ['split', 'centered', 'background'].includes(p.layout) ? p.layout : 'split';
    const text = `<div class="os-hero__text">
      ${p.eyebrow ? `<span class="os-eyebrow">${esc(p.eyebrow)}</span>` : ''}
      <h1>${esc(p.title)}</h1>
      ${p.subtitle ? `<p class="os-lead">${esc(p.subtitle)}</p>` : ''}
      <div class="os-btns">${btn(p.primaryText, p.primaryUrl, 'primary')}${btn(p.secondaryText, p.secondaryUrl, 'ghost')}</div>
    </div>`;
    if (layout === 'background') {
      return `<section id="${id}" class="os-hero os-hero--background">
  ${img(p.image, p.imageAlt, 'os-hero__bg', 'eager')}
  <div class="os-container">${text}</div>
</section>`;
    }
    return `<section id="${id}" class="os-section os-hero os-hero--${layout}">
  <div class="os-container os-hero__inner">
    ${text}
    ${p.image ? `<div class="os-hero__media">${img(p.image, p.imageAlt, '', 'eager')}</div>` : ''}
  </div>
</section>`;
  },
};
