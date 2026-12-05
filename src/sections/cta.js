import { esc, btn } from './_shared.js';

export default {
  type: 'cta',
  label: 'Call to action',
  icon: 'megaphone',
  description: 'A bold band that asks visitors to take one action.',
  defaults: {
    title: 'Ready to get started?',
    text: 'It takes less than a minute. No credit card, no account.',
    buttonText: 'Start now',
    buttonUrl: '#contact',
  },
  fields: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'text', label: 'Text', type: 'textarea' },
    { key: 'buttonText', label: 'Button text', type: 'text' },
    { key: 'buttonUrl', label: 'Button link', type: 'url' },
  ],
  render(p, { id }) {
    return `<section id="${id}" class="os-section os-cta-wrap">
  <div class="os-container">
    <div class="os-cta">
      <div>
        <h2>${esc(p.title)}</h2>
        ${p.text ? `<p>${esc(p.text)}</p>` : ''}
      </div>
      ${btn(p.buttonText, p.buttonUrl, 'inverse')}
    </div>
  </div>
</section>`;
  },
};
