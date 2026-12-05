// Global theme: colors, fonts, spacing, radius → CSS custom properties.
import { readableOn, mix, ensureContrast } from './util.js';

/** Free Google Fonts offered in the picker (all OFL / Apache licensed). */
export const FONTS = [
  { name: 'Inter', kind: 'sans-serif' },
  { name: 'DM Sans', kind: 'sans-serif' },
  { name: 'Manrope', kind: 'sans-serif' },
  { name: 'Outfit', kind: 'sans-serif' },
  { name: 'Poppins', kind: 'sans-serif' },
  { name: 'Montserrat', kind: 'sans-serif' },
  { name: 'Nunito', kind: 'sans-serif' },
  { name: 'Open Sans', kind: 'sans-serif' },
  { name: 'Roboto', kind: 'sans-serif' },
  { name: 'Lato', kind: 'sans-serif' },
  { name: 'Raleway', kind: 'sans-serif' },
  { name: 'Work Sans', kind: 'sans-serif' },
  { name: 'Space Grotesk', kind: 'sans-serif' },
  { name: 'Playfair Display', kind: 'serif' },
  { name: 'Merriweather', kind: 'serif' },
  { name: 'Lora', kind: 'serif' },
  { name: 'Source Serif 4', kind: 'serif' },
  { name: 'Fraunces', kind: 'serif' },
  { name: 'JetBrains Mono', kind: 'monospace' },
  { name: 'System UI', kind: 'system' },
];

export const DEFAULT_THEME = {
  primary: '#4f46e5',
  secondary: '#0ea5e9',
  accent: '#f59e0b',
  background: '#ffffff',
  surface: '#f6f7fb',
  text: '#0f172a',
  muted: '#55607a',
  headingFont: 'Inter',
  bodyFont: 'Inter',
  radius: 12,
  spacing: 1,
  maxWidth: 1120,
  baseSize: 16,
};

export const PRESETS = {
  Indigo: { primary: '#4f46e5', secondary: '#0ea5e9', accent: '#f59e0b', background: '#ffffff', surface: '#f6f7fb', text: '#0f172a', muted: '#55607a', headingFont: 'Inter', bodyFont: 'Inter' },
  Forest: { primary: '#15803d', secondary: '#0f766e', accent: '#ca8a04', background: '#fbfdf9', surface: '#eef5ec', text: '#14231a', muted: '#4b5e52', headingFont: 'Fraunces', bodyFont: 'DM Sans' },
  Sunset: { primary: '#e11d48', secondary: '#f97316', accent: '#7c3aed', background: '#fffaf7', surface: '#fff0e8', text: '#2a1215', muted: '#6b4b50', headingFont: 'Poppins', bodyFont: 'Nunito' },
  Ocean: { primary: '#0369a1', secondary: '#0891b2', accent: '#22c55e', background: '#ffffff', surface: '#eef7fb', text: '#0b2333', muted: '#4a6170', headingFont: 'Manrope', bodyFont: 'Manrope' },
  Mono: { primary: '#111111', secondary: '#444444', accent: '#e5e5e5', background: '#ffffff', surface: '#f4f4f4', text: '#111111', muted: '#5c5c5c', headingFont: 'Space Grotesk', bodyFont: 'Inter' },
  Editorial: { primary: '#9a3412', secondary: '#1e3a8a', accent: '#ca8a04', background: '#fdfbf6', surface: '#f4efe4', text: '#1c1917', muted: '#57534e', headingFont: 'Playfair Display', bodyFont: 'Source Serif 4' },
  Midnight: { primary: '#818cf8', secondary: '#22d3ee', accent: '#f472b6', background: '#0b1020', surface: '#121a33', text: '#e7eaf6', muted: '#9aa3c2', headingFont: 'Outfit', bodyFont: 'Inter' },
};

const fontInfo = (name) => FONTS.find((f) => f.name === name) || { name, kind: 'sans-serif' };

export function fontStack(name) {
  const f = fontInfo(name);
  if (f.kind === 'system') return 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const fallback = f.kind === 'serif' ? 'Georgia, "Times New Roman", serif'
    : f.kind === 'monospace' ? 'ui-monospace, Menlo, monospace'
      : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  return `"${f.name}", ${fallback}`;
}

/** Google Fonts stylesheet URL for the theme (or '' if only system fonts). */
export function fontsHref(theme) {
  const names = [...new Set([theme.headingFont, theme.bodyFont])].filter((n) => n && fontInfo(n).kind !== 'system');
  if (!names.length) return '';
  const fam = names.map((n) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}:wght@400;500;600;700`).join('&');
  return `https://fonts.googleapis.com/css2?${fam}&display=swap`;
}

/** Derived tokens (computed, never stored). */
export function tokens(theme) {
  const t = { ...DEFAULT_THEME, ...theme };
  return {
    ...t,
    onPrimary: readableOn(t.primary),
    onSecondary: readableOn(t.secondary),
    border: mix(t.background, t.text, 0.12),
    link: ensureContrast(t.primary, t.background, 4.5),
  };
}

export function themeCss(theme) {
  const t = tokens(theme);
  return `:root{
  --c-primary:${t.primary};--on-primary:${t.onPrimary};
  --c-secondary:${t.secondary};--on-secondary:${t.onSecondary};
  --c-accent:${t.accent};
  --c-bg:${t.background};--c-surface:${t.surface};
  --c-text:${t.text};--c-muted:${t.muted};--c-border:${t.border};--c-link:${t.link};
  --font-heading:${fontStack(t.headingFont)};--font-body:${fontStack(t.bodyFont)};
  --radius:${Number(t.radius) || 0}px;--space:${Number(t.spacing) || 1};
  --max-width:${Number(t.maxWidth) || 1120}px;--base-size:${Number(t.baseSize) || 16}px;
}`;
}
