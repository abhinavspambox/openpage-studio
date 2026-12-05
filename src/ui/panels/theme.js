// "Theme" tab: global colors, fonts, spacing and radius.
import { store } from '../../state.js';
import { FONTS, PRESETS } from '../../theme.js';
import { contrastRatio, readableOn } from '../../util.js';
import { h, button, refreshIcons, toast } from '../dom.js';
import { colorControl } from '../fields.js';
import { applyFix } from '../../audit.js';

const COLORS = [
  ['primary', 'Primary (buttons, accents)'],
  ['secondary', 'Secondary'],
  ['accent', 'Accent'],
  ['background', 'Page background'],
  ['surface', 'Alternate background'],
  ['text', 'Text'],
  ['muted', 'Muted text'],
];

export function initThemePanel(root) {
  const set = (k, v, structural = false) => store.update((p) => { p.theme[k] = v; }, { key: `theme.${k}`, event: structural ? 'struct' : 'change' });

  function contrastBadge(t) {
    const pairs = [contrastRatio(t.text, t.background), contrastRatio(t.muted, t.background), contrastRatio(readableOn(t.primary), t.primary)];
    const min = Math.min(...pairs);
    const ok = min >= 4.5;
    return h('div', { class: `contrast ${ok ? 'ok' : 'bad'}` },
      h('span', {}, ok ? `Contrast OK (min ${min.toFixed(1)}:1)` : `Low contrast (${min.toFixed(1)}:1, needs 4.5)`),
      ok ? null : button('Auto-fix', () => { store.update((p) => applyFix(p, 'contrast'), { event: 'struct' }); toast('Colors adjusted for readability', 'success'); }, { cls: 'btn-sm' }));
  }

  function render() {
    const t = store.project.theme;
    const fontSel = (key) => h('select', { class: 'input', onChange: (e) => set(key, e.target.value, true) },
      FONTS.map((f) => h('option', { value: f.name, selected: f.name === t[key] }, f.name)));
    const range = (key, label, min, max, step, unit = '') => {
      const out = h('output', {}, `${t[key]}${unit}`);
      return h('div', { class: 'field' }, h('label', { class: 'field-label' }, label, ' ', out),
        h('input', { type: 'range', min, max, step, value: t[key], onInput: (e) => { out.textContent = `${e.target.value}${unit}`; set(key, Number(e.target.value)); } }));
    };

    root.replaceChildren(
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Presets')),
      h('div', { class: 'presets' }, Object.entries(PRESETS).map(([name, pr]) =>
        h('button', { class: 'preset', type: 'button', title: name, onClick: () => store.update((p) => { Object.assign(p.theme, pr); }, { event: 'struct' }) },
          h('span', { class: 'preset-sw', style: { background: `linear-gradient(135deg, ${pr.primary} 0 50%, ${pr.background} 50% 75%, ${pr.text} 75%)` } }),
          h('small', {}, name)))),
      contrastBadge(t),
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Colors')),
      ...COLORS.map(([k, label]) => h('div', { class: 'field' }, h('label', { class: 'field-label' }, label), colorControl(`c_${k}`, t[k], (v) => set(k, v)))),
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Typography'), h('p', { class: 'hint' }, 'Free Google Fonts (SIL Open Font License).')),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Headings'), fontSel('headingFont')),
      h('div', { class: 'field' }, h('label', { class: 'field-label' }, 'Body text'), fontSel('bodyFont')),
      range('baseSize', 'Base font size', 14, 20, 1, 'px'),
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Shape & spacing')),
      range('radius', 'Corner radius', 0, 32, 1, 'px'),
      range('spacing', 'Section spacing', 0.5, 1.6, 0.05, '×'),
      range('maxWidth', 'Content width', 880, 1440, 20, 'px'),
    );
    refreshIcons();
  }

  // Re-render on structural changes so the contrast badge stays current.
  store.subscribe((type) => { if (['load', 'history', 'struct'].includes(type)) render(); });
  render();
}
