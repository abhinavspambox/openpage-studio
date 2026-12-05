// A raw HTML block. What you type is what you get (Tailwind classes work when
// Tailwind is enabled under Page settings).
export default {
  type: 'custom',
  label: 'Custom HTML',
  icon: 'code-xml',
  description: 'Write your own HTML (and Tailwind classes) from scratch.',
  defaults: {
    html: `<section class="os-section">
  <div class="os-container">
    <h2>Custom block</h2>
    <p>Write any HTML here. Use the <code>os-*</code> classes, your own CSS from Page settings, or Tailwind utilities when Tailwind is enabled.</p>
  </div>
</section>`,
  },
  fields: [
    { key: 'html', label: 'HTML', type: 'code' },
  ],
  render(p) {
    return String(p.html || '');
  },
};
