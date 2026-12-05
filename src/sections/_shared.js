// Helpers used by section templates. Keep templates pure: props in → HTML string out.
import { esc, safeUrl, lines, initials } from '../util.js';

export { esc, safeUrl, lines, initials };

/** Lucide icon placeholder. Replaced by an inline SVG (export) or by lucide.js (preview). */
export const icon = (name, cls = '') =>
  name ? `<i data-lucide="${esc(String(name).toLowerCase())}"${cls ? ` class="${esc(cls)}"` : ''} aria-hidden="true"></i>` : '';

export const btn = (text, url, variant = 'primary') =>
  text ? `<a class="os-btn os-btn--${variant}" href="${esc(safeUrl(url))}">${esc(text)}</a>` : '';

export const sectionHead = (eyebrow, title, subtitle) => {
  if (!eyebrow && !title && !subtitle) return '';
  return `<div class="os-head">
      ${eyebrow ? `<span class="os-eyebrow">${esc(eyebrow)}</span>` : ''}
      ${title ? `<h2>${esc(title)}</h2>` : ''}
      ${subtitle ? `<p class="os-lead">${esc(subtitle)}</p>` : ''}
    </div>`;
};

export const img = (src, alt = '', cls = '', loading = 'lazy') =>
  src ? `<img src="${esc(safeUrl(src))}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} loading="${loading}" decoding="async">` : '';

/** Neutral SVG placeholder image as a data URI (no network, no licensing). */
export function placeholder(label = 'Image', w = 1200, h = 800, hue = 235) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,92%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},70%,80%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<g fill="hsl(${hue},40%,45%)" opacity=".55"><circle cx="${w * 0.36}" cy="${h * 0.4}" r="${Math.min(w, h) * 0.07}"/><path d="M${w * 0.18} ${h * 0.78} L${w * 0.42} ${h * 0.5} L${w * 0.58} ${h * 0.66} L${w * 0.68} ${h * 0.56} L${w * 0.84} ${h * 0.78} Z"/></g>
<text x="50%" y="${h * 0.9}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${Math.round(h * 0.045)}" fill="hsl(${hue},30%,35%)">${esc(label)}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
