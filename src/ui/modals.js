// Project manager, templates, export and welcome dialogs.
import { store } from '../state.js';
import { listProjects, getProject, deleteProject, saveProject } from '../storage.js';
import { TEMPLATES, newProject, normaliseProject } from '../templates.js';
import { exportZip, exportSingleHtml, exportProjectJson } from '../export.js';
import { renderDocument, renderBody } from '../render.js';
import { inlineIconsSync } from '../icons.js';
import { h, icon, button, openModal, confirmDialog, toast, busy, refreshIcons } from './dom.js';
import { uid, clone } from '../util.js';

export function openTemplates(ctx, { replaceCurrent = false } = {}) {
  const m = openModal({
    title: replaceCurrent ? 'Start from a template' : 'New project',
    wide: true,
    body: h('div', { class: 'tpl-grid' }, Object.entries(TEMPLATES).map(([key, t]) =>
      h('button', { class: 'tpl-card', type: 'button', onClick: async () => {
        m.close();
        const p = newProject(key, key === 'blank' ? 'Untitled site' : t.label);
        await saveProject(p);
        ctx.loadProject(p);
        toast(`Created "${p.name}"`, 'success');
      } }, h('strong', {}, t.label), h('small', {}, t.description), h('span', { class: 'tpl-count' }, `${t.sections.length} sections`)))),
  });
}

export async function openProjects(ctx) {
  const list = h('ul', { class: 'project-list' });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onChange: async () => {
    try {
      const raw = JSON.parse(await file.files[0].text());
      const p = normaliseProject(raw);
      if (await getProject(p.id)) p.id = uid('prj');
      p.updatedAt = Date.now();
      await saveProject(p);
      m.close();
      ctx.loadProject(p);
      toast(`Imported "${p.name}"`, 'success');
    } catch (e) { toast(e.message, 'error', 5000); }
  } });

  async function draw() {
    const items = await listProjects();
    list.replaceChildren(...items.map((p) => h('li', { class: p.id === store.project.id ? 'is-current' : '' },
      h('button', { class: 'project-open', type: 'button', onClick: async () => { m.close(); ctx.loadProject(await getProject(p.id)); } },
        h('strong', {}, p.name || 'Untitled'), h('small', {}, `${p.sections} sections · edited ${new Date(p.updatedAt).toLocaleString()}`)),
      button('', async () => {
        const src = await getProject(p.id);
        const copy = { ...clone(src), id: uid('prj'), name: `${src.name} (copy)`, updatedAt: Date.now() };
        await saveProject(copy);
        draw();
      }, { icon: 'copy', cls: 'btn-icon', title: 'Duplicate' }),
      button('', async () => {
        if (!(await confirmDialog(`Delete "${p.name}" from this browser? This cannot be undone.`, { okLabel: 'Delete', danger: true }))) return;
        await deleteProject(p.id);
        if (p.id === store.project.id) {
          const rest = await listProjects();
          ctx.loadProject(rest[0] ? await getProject(rest[0].id) : newProject('landing'));
        }
        draw();
      }, { icon: 'trash-2', cls: 'btn-icon btn-danger-ghost', title: 'Delete' }))));
    refreshIcons();
  }

  const m = openModal({
    title: 'Your projects',
    body: h('div', { class: 'stack' },
      h('p', { class: 'hint' }, icon('hard-drive', 12), ' Projects are stored in this browser (IndexedDB). Export a backup to move them to another device.'),
      list, file),
    actions: [
      { label: 'Import backup', icon: 'upload', onClick: () => file.click() },
      { label: 'Export backup', icon: 'download', onClick: () => exportProjectJson(store.project) },
      { label: 'New project', icon: 'plus', primary: true, onClick: (close) => { close(); openTemplates(ctx); } },
    ],
  });
  draw();
}

export function openExport(ctx) {
  const opts = ctx.settings.export;
  const check = (key, label, hint) => h('label', { class: 'field field-check' },
    h('input', { type: 'checkbox', checked: !!opts[key], onChange: (e) => { opts[key] = e.target.checked; ctx.saveSettings(); } }),
    h('span', {}, label, hint ? h('small', { class: 'hint-inline' }, ` ${hint}`) : null));

  const zipBtn = button('Download .zip', () => busy(zipBtn, async () => {
    const r = await exportZip(store.project, opts);
    toast(`Exported ${r.count} files${r.missingIcons.length ? ` (icons loaded via CDN: ${r.missingIcons.join(', ')})` : ''}`, 'success', 5000);
  }), { icon: 'folder-archive', cls: 'btn-primary' });
  const htmlBtn = button('Single index.html', () => busy(htmlBtn, () => exportSingleHtml(store.project, opts)), { icon: 'file-code' });
  const copyBtn = button('Copy HTML', () => busy(copyBtn, async () => {
    await navigator.clipboard.writeText(renderDocument(store.project, { mode: 'single', body: inlineIconsSync(renderBody(store.project)), includeLucide: false }));
    toast('HTML copied to clipboard', 'success');
  }), { icon: 'clipboard' });

  const step = (n, title, ...body) => h('li', {}, h('span', { class: 'step-n' }, n), h('div', {}, h('strong', {}, title), h('p', { class: 'hint' }, ...body)));
  openModal({
    title: 'Export & publish for free',
    wide: true,
    body: h('div', { class: 'export' },
      h('div', { class: 'stack' },
        h('h3', {}, '1. Download your site'),
        h('p', { class: 'hint' }, 'Clean static files: index.html, assets/styles.css, assets/main.js, your uploaded images, a README and a re-importable project file.'),
        check('inlineIcons', 'Inline icons as SVG', '(no icon JavaScript needed on your site)'),
        check('includeProject', 'Include project file', '(opsite.json, to keep editing later)'),
        h('div', { class: 'row wrap' }, zipBtn, htmlBtn, copyBtn)),
      h('div', { class: 'stack' },
        h('h3', {}, '2. Publish (pick one, all free)'),
        h('ol', { class: 'steps' },
          step('A', 'Netlify Drop — easiest', 'Unzip, then drag the folder onto ', h('a', { href: 'https://app.netlify.com/drop', target: '_blank', rel: 'noopener' }, 'app.netlify.com/drop'), '. Live in seconds.'),
          step('B', 'GitHub Pages', 'Create a repo, upload the files, then Settings → Pages → Deploy from branch (main / root).'),
          step('C', 'Cloudflare Pages', 'Workers & Pages → Create → Pages → Upload assets, and drop the folder in.')),
        h('p', { class: 'hint' }, 'The exported README.md explains each option step by step, plus free contact-form setups.'))),
  });
}

export function openWelcome(ctx) {
  openModal({
    title: 'Welcome to OpenPage Studio',
    body: h('div', { class: 'stack' },
      h('p', {}, 'A free, open-source website builder. No account, no paywall, no lock-in.'),
      h('ul', { class: 'ticks' },
        h('li', {}, icon('mouse-pointer-click'), ' Click a section in the preview to edit it.'),
        h('li', {}, icon('palette'), ' Change colors and fonts for the whole site in Theme.'),
        h('li', {}, icon('sparkles'), ' Use free AI (local, in-browser or free-tier keys) to write and review.'),
        h('li', {}, icon('download'), ' Export clean HTML/CSS and host it free on GitHub Pages, Cloudflare or Netlify.'),
        h('li', {}, icon('hard-drive'), ' Your work is saved automatically in this browser.'))),
    actions: [
      { label: 'Pick a template', onClick: (c) => { c(); openTemplates(ctx); } },
      { label: 'Start editing', primary: true, onClick: (c) => c() },
    ],
    onClose: () => { ctx.settings.seenWelcome = true; ctx.saveSettings(); },
  });
}
