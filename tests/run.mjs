// Zero-dependency unit tests for the pure modules. Run: node tests/run.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { esc, safeUrl, contrastRatio, ensureContrast, extractJson, slugify } from '../src/util.js';
import { SECTIONS, createSection, coerceProps } from '../src/sections/index.js';
import { newProject, normaliseProject, TEMPLATES } from '../src/templates.js';
import { renderDocument, renderBody, anchorsFor } from '../src/render.js';
import { auditProject, applyFix } from '../src/audit.js';
import { createZip, crc32 } from '../src/zip.js';
import { buildSiteFiles, inlineIcons, extractImages } from '../src/export.js';
import { offlinePage, extractName, detectKind } from '../src/ai/offline.js';
import { iconSvg, inlineIconsSync } from '../src/icons.js';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { COMMON_ICONS } from '../src/ui/pickers.js';

// Load the UMD bundle without a bundler.
const lucideModule = { exports: {} };
new Function('module', 'exports', readFileSync(new URL('../vendor/lucide.min.js', import.meta.url), 'utf8'))(lucideModule, lucideModule.exports);
const lucide = lucideModule.exports;

let passed = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('escaping & safe URLs', () => {
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  assert.equal(safeUrl('javascript:alert(1)'), '#');
  assert.equal(safeUrl(' JaVaScRiPt:alert(1)'), '#');
  assert.equal(safeUrl('data:text/html,<script>'), '#');
  assert.equal(safeUrl('data:image/png;base64,AAA'), 'data:image/png;base64,AAA');
  assert.equal(safeUrl('#pricing'), '#pricing');
  assert.equal(slugify('Hello World!'), 'hello-world');
});

test('contrast math', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#ffffff')), 21);
  const fixed = ensureContrast('#aaaaaa', '#ffffff', 4.5);
  assert.ok(contrastRatio(fixed, '#ffffff') >= 4.5);
});

test('extractJson handles fences and chatter', () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('Sure! Here you go: {"a":{"b":2}} hope it helps'), { a: { b: 2 } });
  assert.throws(() => extractJson('no json here'));
});

test('every section renders and escapes user text', () => {
  for (const def of SECTIONS) {
    const s = createSection(def.type);
    const html = def.render(s.props, { id: 'x' });
    assert.ok(html.length > 10, def.type);
    if (def.type === 'custom') continue;
    const evil = createSection(def.type);
    for (const f of def.fields) if (f.type === 'text' || f.type === 'textarea') evil.props[f.key] = '<script>alert(1)</script>';
    const out = def.render(evil.props, { id: 'x' });
    assert.ok(!out.includes('<script>alert'), `${def.type} must escape`);
  }
});

test('coerceProps drops unknown keys, bad selects and AI-supplied images', () => {
  const p = coerceProps('hero', { title: 'Hi', layout: 'nope', image: 'https://evil/x.png', bogus: 1 });
  assert.equal(p.title, 'Hi');
  assert.equal(p.layout, 'split');
  assert.ok(p.image.startsWith('data:image/svg'));
  assert.ok(!('bogus' in p));
  const f = coerceProps('features', { items: [{ icon: 'BAD ICON!', title: 'A', text: 'B' }] });
  assert.equal(f.items.length, 1);
  assert.equal(f.items[0].icon, 'zap');
  const pr = coerceProps('pricing', { plans: [{ name: 'X', features: ['a', 'b'], featured: 'true' }] });
  assert.equal(pr.plans[0].features, 'a\nb');
  assert.equal(pr.plans[0].featured, true);
});

test('templates render full documents', () => {
  for (const k of Object.keys(TEMPLATES)) {
    const doc = renderDocument(newProject(k), { mode: 'single' });
    assert.ok(doc.startsWith('<!doctype html>'));
    assert.ok(doc.includes('--c-primary'));
  }
});

test('anchors are unique', () => {
  const p = newProject('blank');
  p.sections.push(createSection('features'), createSection('features'));
  const a = Object.values(anchorsFor(p.sections));
  assert.equal(new Set(a).size, a.length);
});

test('preview wraps sections, export does not', () => {
  const p = newProject('landing');
  assert.ok(renderBody(p, { preview: true }).includes('data-os-sid'));
  assert.ok(!renderBody(p).includes('data-os-sid'));
});

test('audit flags contrast and fix resolves it', () => {
  const p = newProject('landing');
  p.theme.text = '#cccccc';
  p.theme.muted = '#dddddd';
  assert.ok(auditProject(p).some((f) => f.category === 'Contrast' && f.level !== 'ok'));
  applyFix(p, 'contrast');
  assert.ok(auditProject(p).some((f) => f.category === 'Contrast' && f.level === 'ok'));
});

test('audit catches broken anchor links and multiple h1', () => {
  const p = newProject('landing');
  p.sections = p.sections.filter((s) => s.type !== 'pricing');
  p.sections.push(createSection('hero'));
  const f = auditProject(p);
  assert.ok(f.some((x) => x.message.includes('#pricing')));
  assert.ok(f.some((x) => x.message.includes('<h1> headings')));
});

test('zip is valid (crc + unzip -t)', () => {
  assert.equal(crc32(new TextEncoder().encode('hello')), 0x3610a686);
  const zip = createZip([{ name: 'index.html', data: '<h1>hi</h1>' }, { name: 'assets/a.txt', data: 'ünïcødé' }]);
  const dir = mkdtempSync(join(tmpdir(), 'ops-'));
  const file = join(dir, 't.zip');
  writeFileSync(file, zip);
  try {
    const out = execFileSync('unzip', ['-t', file]).toString();
    assert.ok(out.includes('No errors'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e; // unzip not installed: skip
  }
});

test('export: icons inlined, data-URI images extracted', async () => {
  const fakeSvg = '<svg xmlns="http://www.w3.org/2000/svg" class="lucide lucide-zap" viewBox="0 0 24 24"><path d="M0 0"/></svg>';
  const { html, missing } = await inlineIcons('<i data-lucide="zap" aria-hidden="true"></i><i data-lucide="nope" aria-hidden="true"></i>', async (n) => (n === 'zap' ? fakeSvg : null));
  assert.ok(html.includes('<svg aria-hidden="true"'));
  assert.deepEqual(missing, ['nope']);
  const img = extractImages('<img src="data:image/png;base64,iVBORw0KGgo=">');
  assert.equal(img.files[0].name, 'assets/images/image-1.png');
  assert.ok(img.html.includes('assets/images/image-1.png'));
  const p = newProject('landing');
  const r = await buildSiteFiles(p, { iconFetcher: async () => fakeSvg });
  const names = r.files.map((f) => f.name);
  for (const n of ['index.html', 'assets/styles.css', 'assets/main.js', 'README.md', 'opsite.json']) assert.ok(names.includes(n), n);
  const index = r.files.find((f) => f.name === 'index.html').data;
  assert.ok(!index.includes('unpkg.com/lucide'), 'no lucide CDN when all icons inlined');
  assert.ok(index.includes('assets/styles.css'));
});

test('import round-trip', () => {
  const p = newProject('portfolio');
  const back = normaliseProject(JSON.parse(JSON.stringify(p)));
  assert.equal(back.sections.length, p.sections.length);
  assert.throws(() => normaliseProject({ foo: 1 }));
});

test('offline AI helper', () => {
  assert.equal(detectKind('a website for my bakery'), 'local');
  assert.equal(detectKind('portfolio for a photographer'), 'portfolio');
  assert.equal(extractName('A landing page for "Sprout", a plant app'), 'Sprout');
  const r = offlinePage('A neighbourhood bakery called "Rise & Shine"');
  assert.equal(r.name, 'Rise & Shine');
  assert.ok(r.sections.find((s) => s.type === 'navbar').props.brand === 'Rise & Shine');
});

test('vendored icons render and every icon name used exists', () => {
  assert.ok(iconSvg('zap', '', lucide).startsWith('<svg'));
  assert.ok(inlineIconsSync('<i data-lucide="star" class="x"></i>', lucide).includes('lucide-star x'));
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.(js|html)$/.test(f) && files.push(p); });
  walk('src'); files.push('index.html');
  const names = new Set(COMMON_ICONS);
  const re = /(?:\bicon\(|iconButton\(|icon: |Icon: |data-lucide=")['"]?([a-z0-9-]+)['"]/g;
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(re)) names.add(m[1]);
  for (const s of SECTIONS) names.add(s.icon);
  ['menu', 'check', 'mail', 'phone', 'map-pin'].forEach((n) => names.add(n));
  names.delete('name'); // from doc comments
  const missing = [...names].filter((n) => !iconSvg(n, '', lucide));
  assert.deepEqual(missing, [], `missing icons: ${missing}`);
});

test('AI pipeline validates model output (mocked OpenAI-compatible server)', async () => {
  const { generatePage, improveSection } = await import('../src/ai/index.js');
  const reply = {
    siteName: 'Sprout', title: 'Sprout — plant reminders', description: 'Never forget to water again.',
    theme: { primary: '#15803d', text: 'red; } body { display:none', headingFont: 'Comic Sans' },
    sections: [
      { type: 'navbar', anchor: 'top', props: { brand: 'Sprout', links: [{ label: 'Features', url: '#features' }] } },
      { type: 'hero', props: { title: '<img src=x onerror=alert(1)>', image: 'https://evil.example/x.png', layout: 'centered' } },
      { type: 'custom', props: { html: '<script>alert(1)</script>' } },
      { type: 'features', anchor: 'features', props: { items: [{ icon: 'leaf', title: 'Reminders', text: 'Daily nudges' }] } },
      { type: 'footer', props: { brand: 'Sprout' } },
    ],
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content: 'Here:\n```json\n' + JSON.stringify(reply) + '\n```' } }] }), { status: 200 });
  try {
    const settings = { ai: { provider: 'openai', openai: { baseUrl: 'http://mock/v1', model: 'm' } } };
    const r = await generatePage(settings, 'plant app');
    assert.deepEqual(r.sections.map((x) => x.type), ['navbar', 'hero', 'features', 'footer']);
    assert.equal(r.theme.primary, '#15803d');
    assert.ok(!('text' in r.theme) && !('headingFont' in r.theme));
    const hero = r.sections[1];
    assert.ok(hero.props.image.startsWith('data:image/svg'));
    const p = newProject('blank'); p.sections = r.sections;
    const html = renderBody(p);
    assert.ok(!html.includes('<img src=x') && !html.includes('<script>alert'));
    const better = await improveSection(settings, createSection('cta'));
    assert.equal(typeof better.title, 'string');
  } finally { globalThis.fetch = realFetch; }
});

for (const [name, fn] of tests) {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { console.error(`  ✗ ${name}\n    ${e.stack}`); process.exitCode = 1; }
}
console.log(`\n${passed}/${tests.length} passed`);
