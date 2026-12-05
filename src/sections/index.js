// Section registry. To add a section: create a file next to this one that
// exports { type, label, icon, description, defaults, fields, render } and
// add it to the list below. See docs/ADDING_SECTIONS.md.
import { clone, uid } from '../util.js';
import navbar from './navbar.js';
import hero from './hero.js';
import features from './features.js';
import gallery from './gallery.js';
import pricing from './pricing.js';
import testimonials from './testimonials.js';
import faq from './faq.js';
import cta from './cta.js';
import contact from './contact.js';
import footer from './footer.js';
import custom from './custom.js';

export const SECTIONS = [navbar, hero, features, gallery, pricing, testimonials, faq, cta, contact, footer, custom];
export const REGISTRY = Object.fromEntries(SECTIONS.map((s) => [s.type, s]));
export const getSection = (type) => REGISTRY[type];

/** Create a new section instance with default props. */
export function createSection(type, props = {}) {
  const def = REGISTRY[type];
  if (!def) throw new Error(`Unknown section type: ${type}`);
  return { id: uid('sec'), type, anchor: type, hidden: false, customHtml: null, props: { ...clone(def.defaults), ...clone(props) } };
}

const MAX_STR = 4000;
const MAX_ITEMS = 12;

function coerceValue(field, value, fallback) {
  if (value === undefined || value === null) return fallback;
  switch (field.type) {
    case 'checkbox':
      return typeof value === 'boolean' ? value : value === 'true' ? true : value === 'false' ? false : fallback;
    case 'select': {
      const allowed = field.options.map((o) => String(o[0]));
      return allowed.includes(String(value)) ? String(value) : fallback;
    }
    case 'icon':
      return /^[a-z0-9-]{1,40}$/.test(String(value)) ? String(value) : fallback;
    case 'image':
      return fallback; // AI and imports never inject image URLs; users pick images explicitly.
    case 'list': {
      if (!Array.isArray(value)) return fallback;
      const template = (Array.isArray(fallback) && fallback[0]) || {};
      return value.slice(0, MAX_ITEMS).map((raw, i) => {
        const base = (Array.isArray(fallback) && fallback[i]) || template;
        const out = {};
        for (const sub of field.item) out[sub.key] = coerceValue(sub, raw?.[sub.key], sub.type === 'image' ? (base[sub.key] ?? '') : (base[sub.key] ?? ''));
        return out;
      });
    }
    case 'textarea':
      // Allow arrays for "one per line" fields (models often return lists).
      if (Array.isArray(value)) return value.map(String).join('\n').slice(0, MAX_STR);
      return String(value).slice(0, MAX_STR);
    default:
      return typeof value === 'object' ? fallback : String(value).slice(0, MAX_STR);
  }
}

/**
 * Merge untrusted props (from AI output or an imported file) onto `current`,
 * keeping only known keys with the right shape. Never returns raw HTML for
 * non-custom sections, because every template escapes text.
 */
export function coerceProps(type, raw, current) {
  const def = REGISTRY[type];
  const base = current ? clone(current) : clone(def.defaults);
  if (!raw || typeof raw !== 'object') return base;
  for (const field of def.fields) {
    if (type === 'custom') continue; // custom HTML is never accepted from AI
    base[field.key] = coerceValue(field, raw[field.key], base[field.key]);
  }
  return base;
}

/** Compact schema description used in AI prompts. */
export function schemaFor(type) {
  const def = REGISTRY[type];
  const describe = (f) => {
    if (f.type === 'list') return { [f.key]: [Object.assign({}, ...f.item.filter((s) => s.type !== 'image').map(describe))] };
    if (f.type === 'image') return {};
    if (f.type === 'select') return { [f.key]: f.options.map((o) => o[0]).join(' | ') };
    if (f.type === 'checkbox') return { [f.key]: 'boolean' };
    if (f.type === 'icon') return { [f.key]: 'lucide icon name, e.g. zap' };
    return { [f.key]: f.label };
  };
  return Object.assign({}, ...def.fields.map(describe));
}
