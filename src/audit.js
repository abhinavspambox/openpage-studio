// Free, offline checks for contrast, SEO, layout and copy. No AI needed.
// Each finding: { level: 'error'|'warn'|'info'|'ok', category, message, fix? }
import { contrastRatio, ensureContrast, readableOn } from './util.js';
import { tokens } from './theme.js';
import { renderBody, anchorsFor } from './render.js';

const PLACEHOLDER_TEXT = [/lorem ipsum/i, /customer name/i, /hello@example\.com/i, /put a short, specific quote/i, /role, company/i, /\bacme\b/i];

export function auditProject(project) {
  const out = [];
  const add = (level, category, message, fix) => out.push({ level, category, message, fix });
  const t = tokens(project.theme);
  const m = project.meta || {};
  const visible = project.sections.filter((s) => !s.hidden);
  const html = renderBody(project);
  const text = html.replace(/<[^>]+>/g, ' ');

  /* ---- contrast (WCAG 2.2 AA: 4.5 for body text, 3 for large text) ---- */
  const pairs = [
    ['Body text on background', t.text, t.background, 4.5],
    ['Muted text on background', t.muted, t.background, 4.5],
    ['Body text on surface', t.text, t.surface, 4.5],
    ['Muted text on surface', t.muted, t.surface, 4.5],
    ['Button text on primary color', t.onPrimary, t.primary, 4.5],
    ['Links (primary) on background', t.primary, t.background, 3],
  ];
  let contrastOk = true;
  for (const [label, fg, bg, min] of pairs) {
    const r = contrastRatio(fg, bg);
    if (r < min) {
      contrastOk = false;
      add(r < 3 ? 'error' : 'warn', 'Contrast', `${label}: ${r.toFixed(2)}:1 (needs ${min}:1).`, 'contrast');
    }
  }
  if (contrastOk) add('ok', 'Contrast', 'All theme color pairs meet WCAG AA contrast.');

  /* ---- SEO ---- */
  const title = (m.title || '').trim();
  if (!title) add('error', 'SEO', 'Page title is empty.', 'meta');
  else if (title.length < 10 || title.length > 60) add('warn', 'SEO', `Page title is ${title.length} characters; 10–60 shows best in search results.`);
  const desc = (m.description || '').trim();
  if (!desc) add('warn', 'SEO', 'Meta description is empty. Search engines and social previews use it.', 'meta');
  else if (desc.length < 50 || desc.length > 160) add('info', 'SEO', `Meta description is ${desc.length} characters; aim for 50–160.`);
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1 === 0) add('warn', 'SEO', 'No <h1> heading. Add a Hero section or an h1 in custom HTML.');
  if (h1 > 1) add('warn', 'SEO', `${h1} <h1> headings found. Use exactly one per page.`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
  const noAlt = imgs.filter((i) => !/\balt="[^"]+"/i.test(i)).length;
  if (noAlt) add('warn', 'Accessibility', `${noAlt} image(s) without alt text.`);
  if (!m.lang) add('info', 'SEO', 'Set the page language (e.g. "en") in Page settings.');
  if (!m.siteUrl) add('info', 'SEO', 'Add your final site URL in Page settings to emit canonical and og:url tags.');
  if (!m.ogImage) add('info', 'SEO', 'Add a social share image (og:image) so links look good when shared.');

  /* ---- layout ---- */
  if (!visible.length) add('error', 'Layout', 'The page has no visible sections.');
  const types = visible.map((s) => s.type);
  if (types.length && types[0] !== 'navbar') add('info', 'Layout', 'Most sites start with a navbar so visitors can find their way.');
  if (types.length && types.at(-1) !== 'footer') add('info', 'Layout', 'End the page with a footer for contact links and legal info.');
  const heroIdx = types.indexOf('hero');
  if (heroIdx > 1) add('warn', 'Layout', 'The hero is not near the top. Visitors decide in seconds — lead with your main message.');
  if (!types.some((x) => ['cta', 'contact', 'pricing'].includes(x)) && !/os-btn--primary/.test(html)) add('warn', 'Layout', 'No clear call-to-action. Add a CTA, pricing or contact section.');
  if (visible.length > 12) add('info', 'Layout', `${visible.length} sections is a lot for one page. Consider trimming.`);
  const anchors = new Set(Object.values(anchorsFor(project.sections)));
  const hidden = new Set(project.sections.filter((s) => s.hidden).map((s) => anchorsFor(project.sections)[s.id]));
  const hashLinks = [...html.matchAll(/href="#([^"]+)"/g)].map((x) => x[1]);
  const broken = [...new Set(hashLinks.filter((h) => !anchors.has(h) || hidden.has(h)))];
  if (broken.length) add('warn', 'Layout', `Links point to missing sections: ${broken.map((b) => '#' + b).join(', ')}. Check each section's ID.`);
  const deadLinks = (html.match(/href="#"/g) || []).length;
  if (deadLinks > 1) add('info', 'Layout', `${deadLinks} links go nowhere (href="#"). Fill them in before publishing.`);

  /* ---- copy ---- */
  const placeholders = PLACEHOLDER_TEXT.filter((re) => re.test(text)).length;
  if (placeholders) add('warn', 'Copy', 'Placeholder text is still on the page (e.g. "Customer name", "hello@example.com", "Acme"). Replace it with real content.');
  const hero = visible.find((s) => s.type === 'hero' && s.customHtml == null);
  if (hero) {
    const len = (hero.props.title || '').length;
    if (len > 70) add('info', 'Copy', `Hero headline is ${len} characters. Short headlines (under ~60) are easier to scan.`);
    if (!hero.props.subtitle) add('info', 'Copy', 'Add a subheadline that says who it is for and what they get.');
  }
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 120) add('info', 'SEO', `Only ~${words} words of text. Search engines favour pages with useful detail.`);

  const order = { error: 0, warn: 1, info: 2, ok: 3 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}

export function auditScore(findings) {
  let s = 100;
  for (const f of findings) s -= f.level === 'error' ? 15 : f.level === 'warn' ? 7 : f.level === 'info' ? 2 : 0;
  return Math.max(0, s);
}

/** Apply an automatic fix in place. Returns a short description. */
export function applyFix(project, fix) {
  if (fix === 'contrast') {
    const th = project.theme;
    th.text = ensureContrast(th.text, th.background, 7);
    th.text = ensureContrast(th.text, th.surface, 4.5);
    th.muted = ensureContrast(th.muted, th.background, 4.6);
    th.muted = ensureContrast(th.muted, th.surface, 4.5);
    const on = readableOn(th.primary);
    if (contrastRatio(on, th.primary) < 4.5) th.primary = ensureContrast(th.primary, on, 4.5);
    th.primary = contrastRatio(th.primary, th.background) < 3 ? ensureContrast(th.primary, th.background, 3) : th.primary;
    return 'Adjusted text, muted and primary colors to meet WCAG AA.';
  }
  if (fix === 'meta') {
    const hero = project.sections.find((s) => s.type === 'hero' && s.customHtml == null);
    const nav = project.sections.find((s) => s.type === 'navbar');
    const brand = nav?.props.brand || project.name;
    if (!project.meta.title) project.meta.title = hero ? `${brand} — ${hero.props.title}`.slice(0, 60) : brand;
    if (!project.meta.description) project.meta.description = (hero?.props.subtitle || `${brand}. ${project.name}`).slice(0, 160);
    return 'Filled the title and description from your hero section.';
  }
  return '';
}
