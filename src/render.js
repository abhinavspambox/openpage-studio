// Turns a project (plain JSON) into HTML. Pure: no DOM access.
import { esc, safeUrl, slugify } from './util.js';
import { REGISTRY } from './sections/index.js';
import { themeCss, fontsHref } from './theme.js';
import { SITE_CSS, SITE_JS } from './site-assets.js';

export const LUCIDE_CDN = 'https://unpkg.com/lucide@latest';
export const TAILWIND_CDN = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4';

/** Make section anchors unique and URL-safe. */
export function anchorsFor(sections) {
  const seen = new Map();
  const out = {};
  for (const s of sections) {
    let a = slugify(s.anchor || s.type);
    const n = seen.get(a) || 0;
    seen.set(a, n + 1);
    if (n) a = `${a}-${n + 1}`;
    out[s.id] = a;
  }
  return out;
}

export function renderSection(section, anchor) {
  const def = REGISTRY[section.type];
  if (section.customHtml != null) return String(section.customHtml);
  if (!def) return `<!-- unknown section type: ${esc(section.type)} -->`;
  return def.render(section.props || {}, { id: esc(anchor) });
}

/** Body HTML. In preview mode each section is wrapped for click-to-select. */
export function renderBody(project, { preview = false } = {}) {
  const sections = (project.sections || []).filter((s) => !s.hidden);
  const anchors = anchorsFor(project.sections || []);
  return sections.map((s) => {
    const html = renderSection(s, anchors[s.id]);
    return preview ? `<div class="os-sel" data-os-sid="${esc(s.id)}" data-os-label="${esc(REGISTRY[s.type]?.label || s.type)}">${html}</div>` : html;
  }).join('\n\n');
}

export function pageCss(project) {
  return `${themeCss(project.theme)}\n${SITE_CSS}${project.meta?.customCss ? `\n/* Custom CSS */\n${project.meta.customCss}\n` : ''}`;
}

const faviconFor = (emoji) =>
  emoji ? `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${emoji}</text></svg>`)}` : '';

function tailwindHead() {
  return `<script src="${TAILWIND_CDN}"></script>
<style type="text/tailwindcss">
@theme inline {
  --color-primary: var(--c-primary); --color-secondary: var(--c-secondary); --color-accent: var(--c-accent);
  --color-bg: var(--c-bg); --color-surface: var(--c-surface); --color-text: var(--c-text); --color-muted: var(--c-muted);
  --font-heading: var(--font-heading); --font-body: var(--font-body); --radius-theme: var(--radius);
}
</style>`;
}

function headTags(project, { cssHref, inlineCss, includeLucide }) {
  const m = project.meta || {};
  const title = m.title || project.name || 'My website';
  const href = fontsHref(project.theme);
  const fav = faviconFor(m.favicon);
  const site = m.siteUrl ? String(m.siteUrl).replace(/\/+$/, '') + '/' : '';
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(title)}</title>`,
    m.description ? `<meta name="description" content="${esc(m.description)}">` : '',
    `<meta property="og:title" content="${esc(title)}">`,
    m.description ? `<meta property="og:description" content="${esc(m.description)}">` : '',
    '<meta property="og:type" content="website">',
    site ? `<meta property="og:url" content="${esc(site)}">\n<link rel="canonical" href="${esc(site)}">` : '',
    m.ogImage ? `<meta property="og:image" content="${esc(safeUrl(m.ogImage))}">\n<meta name="twitter:card" content="summary_large_image">` : '',
    fav ? `<link rel="icon" href="${esc(fav)}">` : '',
    href ? `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="${esc(href)}" data-os-fonts>` : '<link rel="stylesheet" href="" data-os-fonts>',
    cssHref ? `<link rel="stylesheet" href="${cssHref}">` : `<style data-os-css>${inlineCss}</style>`,
    m.tailwind ? tailwindHead() : '',
    includeLucide ? `<script src="${LUCIDE_CDN}" defer></script>` : '',
    m.headHtml && !inlineCss?.includes('/*preview*/') ? String(m.headHtml) : '',
  ].filter(Boolean).join('\n');
}

export const PREVIEW_CSS = `/*preview*/
.os-sel{display:contents}
.os-sel>*{transition:outline-color .12s}
.os-sel:hover>*{outline:2px dashed rgb(99 102 241/.55);outline-offset:-2px}
.os-sel.is-selected>*{outline:2px solid #6366f1;outline-offset:-2px}
`;

/** Script injected only into the builder preview iframe. */
const PREVIEW_JS = `(function(){
  var post=function(m){parent.postMessage(Object.assign({source:'os-preview'},m),'*')};
  var icons=function(){try{window.lucide&&window.lucide.createIcons()}catch(e){}};
  var selected=null;
  var mark=function(scroll){document.querySelectorAll('.os-sel.is-selected').forEach(function(n){n.classList.remove('is-selected')});
    if(!selected)return;var el=document.querySelector('[data-os-sid="'+selected+'"]');if(!el)return;el.classList.add('is-selected');
    if(scroll){var f=el.firstElementChild;f&&f.scrollIntoView({behavior:'smooth',block:'start'})}};
  document.addEventListener('click',function(e){
    if(e.target.closest('[data-os-toggle]'))return;
    var a=e.target.closest('a,button[type=submit]');if(a)e.preventDefault();
    var s=e.target.closest('[data-os-sid]');if(s){selected=s.getAttribute('data-os-sid');mark(false);post({type:'select',sid:selected})}
  },true);
  document.addEventListener('submit',function(e){e.preventDefault()},true);
  window.addEventListener('message',function(e){var d=e.data||{};
    if(d.type==='os:update'){var r=document.getElementById('os-root');r.innerHTML=d.html;
      document.querySelector('style[data-os-css]').textContent=d.css;
      var f=document.querySelector('link[data-os-fonts]');if(f&&f.getAttribute('href')!==d.fonts)f.setAttribute('href',d.fonts||'');
      icons();mark(false)}
    if(d.type==='os:select'){selected=d.sid;mark(d.scroll)}
  });
  window.addEventListener('load',function(){icons();post({type:'ready'})});
})();`;

/**
 * Full HTML document.
 *  mode: 'preview' | 'export' (links assets/) | 'single' (everything inline)
 */
export function renderDocument(project, { mode = 'export', includeLucide = true, body } = {}) {
  const lang = esc(project.meta?.lang || 'en');
  const preview = mode === 'preview';
  const css = pageCss(project) + (preview ? PREVIEW_CSS : '');
  const head = headTags(project, {
    cssHref: mode === 'export' ? 'assets/styles.css' : null,
    inlineCss: mode === 'export' ? null : css,
    includeLucide,
  });
  const content = body ?? renderBody(project, { preview });
  const scripts = mode === 'export'
    ? '<script src="assets/main.js" defer></script>'
    : `<script>${SITE_JS.replace('(function () {', 'window.addEventListener("DOMContentLoaded",function () {').replace(/\}\)\(\);\s*$/, '});')}</script>${preview ? `\n<script>${PREVIEW_JS}</script>` : ''}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
${head}
</head>
<body>
<div id="os-root">
${content}
</div>
${scripts}
</body>
</html>
`;
}

/** Plain-text outline of the page for AI prompts and audits. */
export function pageOutline(project) {
  return (project.sections || []).filter((s) => !s.hidden).map((s, i) => {
    if (s.customHtml != null || s.type === 'custom') {
      const txt = String(s.customHtml ?? s.props.html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
      return `${i + 1}. [${s.type}, custom HTML] ${txt}`;
    }
    return `${i + 1}. [${s.type}] ${JSON.stringify(s.props, (k, v) => (typeof v === 'string' && v.startsWith('data:') ? '(image)' : v)).slice(0, 900)}`;
  }).join('\n');
}
