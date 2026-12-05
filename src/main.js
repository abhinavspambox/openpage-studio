// OpenPage Studio — entry point. Wires the store, storage, preview and panels.
import { store } from './state.js';
import { loadSettings, saveSettings, getProject, saveProject } from './storage.js';
import { newProject } from './templates.js';
import { renderDocument, renderBody } from './render.js';
import { inlineIconsSync } from './icons.js';
import { PROVIDERS } from './ai/providers.js';
import { h, icon, refreshIcons, toast } from './ui/dom.js';
import { initPreview, DEVICES } from './ui/preview.js';
import { initInspector } from './ui/panels/inspector.js';
import { initAddPanel } from './ui/panels/add.js';
import { initLayersPanel } from './ui/panels/layers.js';
import { initThemePanel } from './ui/panels/theme.js';
import { initPagePanel } from './ui/panels/page.js';
import { initAiPanel } from './ui/panels/ai.js';
import { initCheckPanel } from './ui/panels/check.js';
import { openProjects, openExport, openTemplates, openWelcome } from './ui/modals.js';

const $ = (sel) => document.querySelector(sel);
const settings = loadSettings();
const isMobile = () => window.matchMedia('(max-width: 959px)').matches;

const TABS = [
  ['add', 'Add', 'plus'],
  ['layers', 'Layers', 'layers'],
  ['theme', 'Theme', 'palette'],
  ['ai', 'AI', 'sparkles'],
  ['check', 'Check', 'gauge'],
  ['page', 'Page', 'settings-2'],
];

const ctx = {
  settings,
  saveSettings: () => saveSettings(settings),
  providerLabel: () => PROVIDERS[settings.ai.provider]?.label || settings.ai.provider,
  loadProject(p) {
    store.load(p);
    settings.lastProjectId = p.id;
    saveSettings(settings);
    ctx.refreshTitle();
  },
  refreshTitle() {
    $('#project-name').textContent = store.project.name || 'Untitled';
    document.title = `${store.project.name || 'Untitled'} · OpenPage Studio`;
  },
  showTab,
  openTemplates: () => openTemplates(ctx),
  closeSheets,
  openInspector() { if (isMobile()) openSheet('inspector'); },
};

/* ---------------------------------------------------------------- tabs */
let checkPanel;
function showTab(name) {
  document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === name ? 'true' : 'false'));
  document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== `panel-${name}`; });
  document.querySelectorAll('.mobile-bar [data-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === name));
  if (name === 'check') checkPanel.show(); else checkPanel?.hide();
  if (isMobile()) openSheet('sidebar');
}

function openSheet(which) {
  $('#sidebar').classList.toggle('open', which === 'sidebar');
  $('#inspector').classList.toggle('open', which === 'inspector');
  $('#scrim').hidden = false;
}
function closeSheets() {
  $('#sidebar').classList.remove('open');
  $('#inspector').classList.remove('open');
  $('#scrim').hidden = true;
}

/* ---------------------------------------------------------------- boot */
async function boot() {
  let project = settings.lastProjectId ? await getProject(settings.lastProjectId).catch(() => null) : null;
  if (!project) {
    project = newProject('landing', 'My website');
    await saveProject(project);
  }

  // Load the project before any panel renders.
  ctx.loadProject(project);

  // Sidebar tabs
  $('#tabs').append(...TABS.map(([id, label, ic]) => h('button', { type: 'button', role: 'tab', 'data-tab': id, onClick: () => showTab(id) }, icon(ic, 16), h('span', {}, label))));
  $('#mobile-tabs').append(...TABS.map(([id, label, ic]) => h('button', { type: 'button', 'data-tab': id, onClick: () => showTab(id) }, icon(ic, 18), h('span', {}, label))),
    h('button', { type: 'button', onClick: () => openSheet('inspector') }, icon('pencil', 18), h('span', {}, 'Edit')));

  // Device switcher
  $('#devices').append(...Object.entries(DEVICES).map(([id, d]) => h('button', {
    type: 'button', class: `btn btn-icon${id === 'desktop' ? ' is-active' : ''}`, title: d.label, 'aria-label': `${d.label} preview`, 'data-device': id,
    onClick: (e) => {
      preview.setDevice(id);
      document.querySelectorAll('#devices button').forEach((b) => b.classList.toggle('is-active', b === e.currentTarget));
    },
  }, icon(d.icon))));

  const preview = initPreview({
    iframe: $('#preview'),
    wrap: $('#frame-wrap'),
    onSelect: (sid) => { store.select(sid); ctx.openInspector(); },
  });

  initInspector($('#inspector-body'), ctx);
  initAddPanel($('#panel-add'), ctx);
  initLayersPanel($('#panel-layers'), ctx);
  initThemePanel($('#panel-theme'), ctx);
  initAiPanel($('#panel-ai'), ctx);
  checkPanel = initCheckPanel($('#panel-check'), ctx);
  initPagePanel($('#panel-page'), ctx);

  // Top bar
  $('#btn-projects').addEventListener('click', () => openProjects(ctx));
  $('#btn-export').addEventListener('click', () => openExport(ctx));
  $('#btn-undo').addEventListener('click', () => store.undo());
  $('#btn-redo').addEventListener('click', () => store.redo());
  $('#btn-open').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([renderDocument(store.project, { mode: 'single', body: inlineIconsSync(renderBody(store.project)), includeLucide: false })], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  $('#project-name').addEventListener('dblclick', renameProject);
  $('#btn-rename').addEventListener('click', renameProject);
  $('#scrim').addEventListener('click', closeSheets);

  store.subscribe((type) => {
    $('#btn-undo').disabled = !store.canUndo;
    $('#btn-redo').disabled = !store.canRedo;
    const st = $('#save-status');
    st.dataset.state = store.saveState;
    st.title = { saved: 'Saved in this browser', saving: 'Saving…', error: 'Could not save (storage full?)' }[store.saveState];
    if (type === 'history') ctx.refreshTitle();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod) { if (e.key === 'Escape') closeSheets(); return; }
    const k = e.key.toLowerCase();
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (k === 'z' && !inField) { e.preventDefault(); e.shiftKey ? store.redo() : store.undo(); }
    else if (k === 'y' && !inField) { e.preventDefault(); store.redo(); }
    else if (k === 's') { e.preventDefault(); store.saveNow(); toast('Saved in this browser', 'success', 1400); }
  });
  window.addEventListener('beforeunload', () => store.saveNow());

  preview.reload();
  showTab('add');
  if (isMobile()) {
    closeSheets();
    if (window.innerWidth < 700) document.querySelector('#devices [data-device="mobile"]').click();
  }
  refreshIcons();
  if (!settings.seenWelcome) openWelcome(ctx);
}

function renameProject() {
  const name = prompt('Project name', store.project.name);
  if (name && name.trim()) {
    store.update((p) => { p.name = name.trim(); if (!p.meta.title || p.meta.title === 'My website') p.meta.title = name.trim(); }, { event: 'struct' });
    ctx.refreshTitle();
  }
}

boot().catch((e) => {
  console.error(e);
  document.body.prepend(h('p', { class: 'fatal' }, `OpenPage Studio failed to start: ${e.message}. Serve this folder over http (e.g. "npx serve" or "python3 -m http.server") rather than opening the file directly.`));
});
