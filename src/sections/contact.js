import { esc, safeUrl, icon, sectionHead } from './_shared.js';

/**
 * Form handling (all free, pick one in the inspector):
 *  - empty            → mailto: link to `email` (works everywhere, opens the visitor's mail app)
 *  - "netlify"        → Netlify Forms (free tier, zero config when hosted on Netlify)
 *  - any https:// URL → POST to that endpoint (FormSubmit, Getform, your own worker…)
 */
export default {
  type: 'contact',
  label: 'Contact / form',
  icon: 'mail',
  description: 'Contact details plus a form that works on free static hosting.',
  defaults: {
    eyebrow: 'Contact',
    title: 'Let’s talk',
    subtitle: 'Questions, ideas or feedback? We usually reply within a day.',
    email: 'hello@example.com',
    phone: '',
    address: '',
    formAction: '',
    submitText: 'Send message',
    background: 'alt',
  },
  fields: [
    { key: 'eyebrow', label: 'Small label', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
    { key: 'email', label: 'Email', type: 'text' },
    { key: 'phone', label: 'Phone', type: 'text' },
    { key: 'address', label: 'Address', type: 'textarea', rows: 2 },
    { key: 'formAction', label: 'Form destination', type: 'text', help: 'Leave empty to use email (mailto). Type "netlify" for Netlify Forms, or paste a form endpoint URL (e.g. FormSubmit).' },
    { key: 'submitText', label: 'Submit button', type: 'text' },
    { key: 'background', label: 'Background', type: 'select', options: [['default', 'Page'], ['alt', 'Surface']] },
  ],
  render(p, { id }) {
    const action = String(p.formAction || '').trim();
    let formAttrs;
    if (action.toLowerCase() === 'netlify') {
      formAttrs = `name="contact" method="POST" data-netlify="true" netlify-honeypot="company"`;
    } else if (action) {
      formAttrs = `action="${esc(safeUrl(action))}" method="POST"`;
    } else {
      formAttrs = `action="mailto:${esc(p.email)}" method="POST" enctype="text/plain"`;
    }
    const info = [
      p.email && `<li>${icon('mail')}<a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>`,
      p.phone && `<li>${icon('phone')}<a href="tel:${esc(String(p.phone).replace(/[^\d+]/g, ''))}">${esc(p.phone)}</a></li>`,
      p.address && `<li>${icon('map-pin')}<span>${esc(p.address)}</span></li>`,
    ].filter(Boolean).join('');
    return `<section id="${id}" class="os-section${p.background === 'alt' ? ' os-section--alt' : ''}">
  <div class="os-container os-contact">
    <div>
      ${sectionHead(p.eyebrow, p.title, p.subtitle).replace('class="os-head"', 'class="os-head os-head--left"')}
      ${info ? `<ul class="os-contact__info">${info}</ul>` : ''}
    </div>
    <form class="os-card os-form" ${formAttrs}>
      ${action.toLowerCase() === 'netlify' ? '<input type="hidden" name="form-name" value="contact"><p hidden><label>Company <input name="company"></label></p>' : ''}
      <label>Name<input name="name" autocomplete="name" required></label>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Message<textarea name="message" rows="5" required></textarea></label>
      <button class="os-btn os-btn--primary" type="submit">${esc(p.submitText || 'Send')}</button>
    </form>
  </div>
</section>`;
  },
};
