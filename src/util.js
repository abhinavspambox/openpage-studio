// Small, dependency-free helpers shared by the builder and the renderer.
// Everything in this file is pure (no DOM) so it can be unit-tested in Node.

export const uid = (prefix = 's') =>
  `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape text for safe use in HTML text and attribute values. */
export const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Block script-capable URLs (javascript:, vbscript:, data:text/html …). */
export function safeUrl(u = '') {
  const s = String(u ?? '').trim();
  if (!s) return '#';
  if (/^\s*(javascript|vbscript):/i.test(s)) return '#';
  if (/^\s*data:/i.test(s) && !/^\s*data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(s)) return '#';
  return s;
}

export const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

export function debounce(fn, ms = 300) {
  let t;
  const d = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
  d.flush = (...args) => {
    clearTimeout(t);
    fn(...args);
  };
  return d;
}

export const slugify = (s = '') =>
  String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'site';

/** Split a textarea value into trimmed, non-empty lines. */
export const lines = (s = '') => String(s ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

export const initials = (name = '') =>
  String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || '?';

/* ---------------------------------------------------------------- colors */

export function hexToRgb(hex = '#000') {
  let h = String(hex).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return { r: 0, g: 0, b: 0 };
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export const rgbToHex = ({ r, g, b }) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const ch = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

/** WCAG 2.x contrast ratio between two hex colors (1 – 21). */
export function contrastRatio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Pick near-white or near-black, whichever reads better on `bg`. */
export const readableOn = (bg, light = '#ffffff', dark = '#0b1020') =>
  contrastRatio(bg, light) >= contrastRatio(bg, dark) ? light : dark;

/** Linear mix: t = 0 → a, t = 1 → b. */
export function mix(a, b, t = 0.5) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
}

/**
 * Nudge `fg` toward black or white until it reaches `target` contrast on `bg`.
 * Returns the original color if it already passes.
 */
export function ensureContrast(fg, bg, target = 4.5) {
  if (contrastRatio(fg, bg) >= target) return fg;
  const toward = luminance(bg) > 0.4 ? '#000000' : '#ffffff';
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const c = mix(fg, toward, t);
    if (contrastRatio(c, bg) >= target) return c;
  }
  return toward;
}

export const isHex = (s) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(s || '').trim());

/** Extract the first JSON object/array from a model response (handles ```json fences and chatter). */
export function extractJson(text = '') {
  const t = String(text).trim();
  try { return JSON.parse(t); } catch { /* fall through */ }
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) { try { return JSON.parse(fenced[1]); } catch { /* fall through */ } }
  const start = t.search(/[[{]/);
  if (start === -1) throw new Error('The AI response did not contain JSON.');
  const open = t[start];
  const close = open === '{' ? '}' : ']';
  const end = t.lastIndexOf(close);
  if (end > start) {
    try { return JSON.parse(t.slice(start, end + 1)); } catch { /* fall through */ }
  }
  throw new Error('Could not parse JSON from the AI response.');
}
