// Turn <i data-lucide="name"></i> placeholders into inline SVG using the
// vendored Lucide library (vendor/lucide.min.js, ISC license). No network needed.

const toPascal = (n) => String(n).split('-').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : '')).join('');
const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Inline SVG markup for a Lucide icon, or null if unknown / library not loaded. */
export function iconSvg(name, cls = '', lib = globalThis.lucide) {
  const node = lib?.icons?.[toPascal(name)];
  if (!node) return null;
  const inner = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs || {}).map(([k, v]) => `${k}="${escAttr(v)}"`).join(' ')}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${name}${cls ? ` ${escAttr(cls)}` : ''}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

/** Matches <i data-lucide="x" …></i> including hand-written ones in custom HTML. */
export const ICON_RE = /<i\s+data-lucide="([a-z0-9-]+)"([^>]*)>\s*<\/i>/g;

export const iconClass = (attrs = '') => (attrs.match(/\bclass="([^"]*)"/) || [])[1] || '';

/** Synchronously inline every icon we can; leaves unknown ones untouched. */
export function inlineIconsSync(html, lib = globalThis.lucide) {
  if (!lib?.icons) return html;
  return html.replace(ICON_RE, (m, name, attrs) => iconSvg(name, iconClass(attrs), lib) || m);
}
