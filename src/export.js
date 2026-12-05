// Build a static site (zip or single file). Runs in the browser; the pure
// `buildSiteFiles` part also runs in Node for tests.
import { renderDocument, renderBody, pageCss } from './render.js';
import { SITE_JS } from './site-assets.js';
import { createZip } from './zip.js';
import { slugify } from './util.js';
import { iconSvg, ICON_RE, iconClass } from './icons.js';

const ICON_CDN = (name) => `https://unpkg.com/lucide-static@latest/icons/${name}.svg`;
const iconCache = new Map();

async function fetchIcon(name) {
  const local = iconSvg(name);
  if (local) return local;
  if (iconCache.has(name)) return iconCache.get(name);
  const p = fetch(ICON_CDN(name)).then((r) => (r.ok ? r.text() : null)).catch(() => null);
  iconCache.set(name, p);
  return p;
}

/**
 * Replace <i data-lucide="x"></i> with inline SVG so the exported site needs
 * no JavaScript for icons. Unknown/unreachable icons are left for lucide.js.
 * @returns {{html: string, missing: string[]}}
 */
export async function inlineIcons(html, fetcher = fetchIcon) {
  const re = new RegExp(ICON_RE.source, 'g');
  const names = [...new Set([...html.matchAll(re)].map((m) => m[1]))];
  const svgs = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await fetcher(n)])));
  const missing = names.filter((n) => !svgs[n]);
  const out = html.replace(re, (m, name, attrs) => {
    const cls = iconClass(attrs);
    const svg = svgs[name];
    if (!svg) return m;
    return svg
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\s+/g, ' ')
      .replace(/<svg(?![^>]*\bclass=)/, `<svg class="lucide lucide-${name}"`)
      .replace(/class="([^"]*)"/, (_, c) => `class="${c}${cls ? ' ' + cls : ''}"`)
      .replace(/<svg(?![^>]*aria-hidden)/, '<svg aria-hidden="true" focusable="false"')
      .trim();
  });
  return { html: out, missing };
}

const DATA_URI = /data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);base64,([A-Za-z0-9+/=]+)/g;

function base64ToBytes(b64) {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/** Move uploaded (base64) images out of the HTML into assets/images/. */
export function extractImages(html) {
  const files = [];
  const seen = new Map();
  const out = html.replace(DATA_URI, (m, ext, b64) => {
    if (seen.has(b64)) return seen.get(b64);
    const e = ext === 'jpeg' ? 'jpg' : ext === 'svg+xml' ? 'svg' : ext;
    const name = `assets/images/image-${files.length + 1}.${e}`;
    files.push({ name, data: base64ToBytes(b64) });
    seen.set(b64, name);
    return name;
  });
  return { html: out, files };
}

function siteReadme(project) {
  const name = project.name || 'My website';
  return `# ${name}

This static website was made with OpenPage Studio — a free, MIT-licensed website builder.
It is plain HTML, CSS and a few lines of JavaScript. No build step is needed.

## Files

| Path | What it is |
| --- | --- |
| \`index.html\` | The page |
| \`assets/styles.css\` | Theme variables + layout styles (edit freely) |
| \`assets/main.js\` | Mobile menu toggle (optional) |
| \`assets/images/\` | Images you uploaded |
| \`opsite.json\` | Your project file — re-import it in OpenPage Studio to keep editing |

## Preview locally

Open \`index.html\` in a browser, or run a tiny local server:

\`\`\`bash
python3 -m http.server 8080   # or: npx serve .
\`\`\`

## Publish for free

**GitHub Pages**
1. Create a new public repository and upload these files (keep \`index.html\` at the root).
2. Settings → Pages → *Deploy from a branch* → \`main\` / \`root\` → Save.
3. Your site appears at \`https://<user>.github.io/<repo>/\` within a minute or two.

**Cloudflare Pages**
1. dash.cloudflare.com → Workers & Pages → Create → Pages → *Upload assets*.
2. Drag this folder in. You get a free \`*.pages.dev\` address.

**Netlify**
1. Go to app.netlify.com/drop and drag this folder onto the page.
2. To receive contact-form submissions, set the form destination to \`netlify\` in the builder.

## Contact form

- Empty destination → opens the visitor's email app (\`mailto:\`).
- \`netlify\` → Netlify Forms (free tier).
- Any URL → the form POSTs there (e.g. a free FormSubmit endpoint or your own serverless function).
`;
}

function credits(project) {
  const list = project.meta?.credits || [];
  if (!list.length) return null;
  return `# Media credits\n\n${list.map((c) => `- ${c.attribution || `${c.title || 'Image'} by ${c.creator || 'unknown'}`}${c.url ? ` — ${c.url}` : ''}`).join('\n')}\n`;
}

/**
 * Produce the list of files for a static export.
 * @param {object} project
 * @param {{inlineIcons?: boolean, includeProject?: boolean, iconFetcher?: Function}} opts
 */
export async function buildSiteFiles(project, opts = {}) {
  const { inlineIcons: doInline = true, includeProject = true, iconFetcher } = opts;
  let body = renderBody(project);
  let missing = [];
  if (doInline) ({ html: body, missing } = await inlineIcons(body, iconFetcher));
  const stillNeedsLucide = /<i\s+data-lucide=/.test(body);
  const { html: bodyWithAssets, files: images } = extractImages(body);
  let html = renderDocument(project, { mode: 'export', includeLucide: stillNeedsLucide, body: bodyWithAssets });
  // Images in <head> (og:image) can be data URIs too.
  const headPass = extractImages(html);
  html = headPass.html;
  const files = [
    { name: 'index.html', data: html },
    { name: 'assets/styles.css', data: pageCss(project) },
    { name: 'assets/main.js', data: SITE_JS },
    { name: 'README.md', data: siteReadme(project) },
    { name: '.nojekyll', data: '' },
    { name: '404.html', data: html },
    ...images,
    ...headPass.files.filter((f) => !images.some((i) => i.name === f.name)),
  ];
  const c = credits(project);
  if (c) files.push({ name: 'CREDITS.md', data: c });
  if (includeProject) files.push({ name: 'opsite.json', data: JSON.stringify(project, null, 2) });
  return { files, missingIcons: missing };
}

export async function exportZip(project, opts) {
  const { files, missingIcons } = await buildSiteFiles(project, opts);
  const blob = new Blob([createZip(files)], { type: 'application/zip' });
  download(blob, `${slugify(project.name)}-site.zip`);
  return { count: files.length, missingIcons };
}

export async function exportSingleHtml(project, opts = {}) {
  const { inlineIcons: doInline = true } = opts;
  let body = renderBody(project);
  if (doInline) ({ html: body } = await inlineIcons(body));
  const html = renderDocument(project, { mode: 'single', includeLucide: /<i\s+data-lucide=/.test(body), body });
  download(new Blob([html], { type: 'text/html' }), 'index.html');
  return html;
}

export function exportProjectJson(project) {
  download(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), `${slugify(project.name)}.opsite.json`);
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
