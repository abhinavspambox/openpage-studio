// Starter templates. Each is a list of [sectionType, propOverrides].
import { createSection } from './sections/index.js';
import { DEFAULT_THEME, PRESETS } from './theme.js';
import { uid } from './util.js';
import { placeholder } from './sections/_shared.js';

export const TEMPLATES = {
  landing: {
    label: 'Product landing page',
    description: 'Navbar, hero, features, pricing, testimonials, FAQ, CTA, contact, footer.',
    preset: 'Indigo',
    sections: [['navbar'], ['hero'], ['features', { }], ['pricing'], ['testimonials'], ['faq'], ['cta'], ['contact'], ['footer']],
  },
  portfolio: {
    label: 'Portfolio',
    description: 'Introduce yourself, show your work and get in touch.',
    preset: 'Editorial',
    sections: [
      ['navbar', { brand: 'Jane Doe', brandIcon: 'pen-tool', links: [{ label: 'Work', url: '#gallery' }, { label: 'Services', url: '#features' }, { label: 'Contact', url: '#contact' }], ctaText: 'Hire me' }],
      ['hero', { layout: 'centered', eyebrow: 'Designer & illustrator', title: 'I design friendly brands for small businesses', subtitle: 'Logos, websites and illustrations with a warm, human touch.', primaryText: 'See my work', primaryUrl: '#gallery', secondaryText: 'Get in touch', secondaryUrl: '#contact' }],
      ['gallery', { title: 'Selected work' }],
      ['features', { eyebrow: 'Services', title: 'How I can help', subtitle: 'Small studio, full attention on your project.', columns: '3', items: [
        { icon: 'pen-tool', title: 'Brand identity', text: 'Logo, colors and type that feel like you.' },
        { icon: 'monitor-smartphone', title: 'Websites', text: 'Simple, fast sites that are easy to update.' },
        { icon: 'brush', title: 'Illustration', text: 'Custom artwork for packaging, editorial and web.' },
      ] }],
      ['testimonials', { title: 'Kind words' }],
      ['contact', { title: 'Let’s work together', subtitle: 'Tell me about your project. I reply within two working days.' }],
      ['footer', { brand: 'Jane Doe', links: [{ label: 'Work', url: '#gallery' }, { label: 'Services', url: '#features' }, { label: 'Contact', url: '#contact' }], copyright: '© {year} Jane Doe' }],
    ],
  },
  local: {
    label: 'Local business',
    description: 'Café, salon, studio or shop: services, prices, reviews and directions.',
    preset: 'Forest',
    sections: [
      ['navbar', { brand: 'Corner Café', brandIcon: 'coffee', links: [{ label: 'Menu', url: '#pricing' }, { label: 'About', url: '#features' }, { label: 'Visit', url: '#contact' }], ctaText: 'Find us', ctaUrl: '#contact' }],
      ['hero', { layout: 'background', eyebrow: 'Open daily 7am – 6pm', title: 'Good coffee, fresh bread, friendly faces', subtitle: 'Your neighbourhood café since 2012.', image: placeholder('', 1600, 1000, 20), imageAlt: 'Inside the café', primaryText: 'See the menu', primaryUrl: '#pricing', secondaryText: 'Directions', secondaryUrl: '#contact' }],
      ['features', { eyebrow: 'About us', title: 'Small batch, big flavour', subtitle: 'Everything is made fresh, close to home.', items: [
        { icon: 'coffee', title: 'Local roasts', text: 'Beans roasted ten minutes away.' },
        { icon: 'croissant', title: 'Baked this morning', text: 'Pastries and bread made in-house every day.' },
        { icon: 'wifi', title: 'Stay a while', text: 'Free Wi-Fi, plenty of plugs and quiet corners.' },
      ] }],
      ['pricing', { eyebrow: 'Menu', title: 'Favourites', subtitle: 'Full menu in store.', plans: [
        { name: 'Coffee', price: 'from $3', period: '', description: 'Espresso, filter and more.', features: 'Flat white\nCappuccino\nPour-over', ctaText: '', ctaUrl: '', featured: false },
        { name: 'Breakfast', price: 'from $7', period: '', description: 'Served until noon.', features: 'Avocado toast\nGranola bowl\nEgg sandwich', ctaText: '', ctaUrl: '', featured: true },
        { name: 'Bakery', price: 'from $2', period: '', description: 'Fresh every morning.', features: 'Croissants\nSourdough\nCookies', ctaText: '', ctaUrl: '', featured: false },
      ] }],
      ['testimonials', { title: 'Our regulars say' }],
      ['contact', { eyebrow: 'Visit', title: 'Come say hi', subtitle: 'Mon–Sun, 7am – 6pm', phone: '+1 555 0100', address: '12 Market Street, Springfield' }],
      ['footer', { brand: 'Corner Café', links: [{ label: 'Menu', url: '#pricing' }, { label: 'About', url: '#features' }, { label: 'Visit', url: '#contact' }], copyright: '© {year} Corner Café' }],
    ],
  },
  blank: {
    label: 'Blank page',
    description: 'Just a navbar and footer. Add sections yourself.',
    preset: 'Indigo',
    sections: [['navbar', { links: [], ctaText: '' }], ['footer', { links: [], socials: [] }]],
  },
};

export function newProject(templateKey = 'landing', name = 'My website') {
  const tpl = TEMPLATES[templateKey] || TEMPLATES.landing;
  return {
    id: uid('prj'),
    version: 1,
    name,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    theme: { ...DEFAULT_THEME, ...(PRESETS[tpl.preset] || {}) },
    meta: {
      title: name,
      description: '',
      lang: 'en',
      siteUrl: '',
      favicon: '✨',
      ogImage: '',
      tailwind: false,
      customCss: '',
      headHtml: '',
      credits: [],
    },
    sections: tpl.sections.map(([type, props]) => createSection(type, props)),
  };
}

/** Validate/normalise an imported project file. */
export function normaliseProject(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.sections)) throw new Error('This file is not an OpenPage Studio project.');
  const base = newProject('blank', raw.name || 'Imported site');
  return {
    ...base,
    ...raw,
    id: raw.id || base.id,
    theme: { ...base.theme, ...(raw.theme || {}) },
    meta: { ...base.meta, ...(raw.meta || {}) },
    sections: raw.sections.filter((s) => s && s.type).map((s) => ({ id: s.id || uid('sec'), anchor: s.anchor || s.type, hidden: !!s.hidden, customHtml: s.customHtml ?? null, type: s.type, props: s.props || {} })),
  };
}
