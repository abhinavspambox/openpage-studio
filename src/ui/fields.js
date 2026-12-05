// Generic form controls generated from a section's `fields` schema.
import { h, icon, iconButton, button, refreshIcons } from './dom.js';
import { openIconPicker, openMediaPicker } from './pickers.js';
import { clone } from '../util.js';

// Remember which list items are expanded across re-renders.
const openItems = new Set();

/**
 * @param {object} field     schema entry
 * @param {*} value          current value
 * @param {(v:any, opts?:{structural?:boolean}) => void} onChange
 * @param {object} ctx       { settings, onCredit }
 */
export function renderField(field, value, onChange, ctx) {
  const id = `f_${Math.random().toString(36).slice(2, 8)}`;
  const label = h('label', { class: 'field-label', for: id }, field.label);
  const help = field.help ? h('p', { class: 'hint' }, field.help) : null;
  let control;

  switch (field.type) {
    case 'textarea':
      control = h('textarea', { id, class: 'input', rows: field.rows || 3, value: value ?? '', onInput: (e) => onChange(e.target.value) });
      break;
    case 'code':
      control = h('textarea', { id, class: 'input code', rows: field.rows || 14, spellcheck: 'false', value: value ?? '', onInput: (e) => onChange(e.target.value) });
      break;
    case 'number':
      control = h('input', { id, class: 'input', type: 'number', value: value ?? '', onInput: (e) => onChange(Number(e.target.value)) });
      break;
    case 'checkbox':
      return h('label', { class: 'field field-check' }, h('input', { type: 'checkbox', checked: !!value, onChange: (e) => onChange(e.target.checked, { structural: true }) }), h('span', {}, field.label));
    case 'select':
      control = h('select', { id, class: 'input', onChange: (e) => onChange(e.target.value, { structural: true }) },
        field.options.map(([v, l]) => h('option', { value: v, selected: String(value) === String(v) }, l)));
      break;
    case 'color':
      control = colorControl(id, value, onChange);
      break;
    case 'icon': {
      const name = h('input', { id, class: 'input', value: value ?? '', placeholder: 'icon name', onChange: (e) => { onChange(e.target.value.trim().toLowerCase(), { structural: true }); } });
      control = h('div', { class: 'row' },
        h('button', { class: 'btn btn-icon icon-preview', type: 'button', title: 'Choose icon', onClick: () => openIconPicker(value, (v) => onChange(v, { structural: true })) }, value ? icon(value, 18) : icon('plus')),
        name);
      break;
    }
    case 'image': {
      const isData = String(value || '').startsWith('data:');
      const input = h('input', { id, class: 'input', value: isData ? '' : value ?? '', placeholder: isData ? '(uploaded / placeholder image)' : 'https://…', onChange: (e) => onChange(e.target.value.trim(), { structural: true }) });
      control = h('div', { class: 'image-field' },
        value ? h('img', { src: value, alt: '', class: 'thumb' }) : h('div', { class: 'thumb thumb-empty' }, icon('image-off')),
        h('div', { class: 'stack-sm' }, input,
          button('Free photos / upload', () => openMediaPicker(ctx.settings, (src, credit) => { if (credit) ctx.onCredit?.(credit); onChange(src, { structural: true }); }), { icon: 'images', cls: 'btn-sm' })));
      break;
    }
    case 'list':
      return renderList(field, value || [], onChange, ctx);
    case 'url':
    case 'text':
    default:
      control = h('input', { id, class: 'input', value: value ?? '', onInput: (e) => onChange(e.target.value) });
  }
  return h('div', { class: 'field' }, label, control, help);
}

function colorControl(id, value, onChange) {
  const text = h('input', { class: 'input mono', value: value || '', maxlength: 7, onChange: (e) => { const v = e.target.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) { picker.value = v; onChange(v); } } });
  const picker = h('input', { id, type: 'color', class: 'swatch', value: value || '#000000', onInput: (e) => { text.value = e.target.value; onChange(e.target.value); } });
  return h('div', { class: 'row' }, picker, text);
}
export { colorControl };

function renderList(field, items, onChange, ctx) {
  const wrap = h('div', { class: 'field list-field' });
  const head = h('div', { class: 'list-head' }, h('span', { class: 'field-label' }, `${field.label} (${items.length})`));
  wrap.append(head);
  const commit = (next) => onChange(next, { structural: true });

  items.forEach((item, i) => {
    const summaryText = String(item[field.itemLabel] || '').slice(0, 40) || `Item ${i + 1}`;
    const body = h('div', { class: 'list-item-body' }, field.item.map((sub) =>
      renderField(sub, item[sub.key], (v, opts) => {
        const next = clone(items);
        next[i][sub.key] = v;
        items[i][sub.key] = v; // keep local copy in sync for subsequent keystrokes
        onChange(next, opts);
      }, ctx)));
    const actions = h('span', { class: 'list-actions' },
      iconButton('arrow-up', 'Move up', (e) => { e.preventDefault(); if (i === 0) return; const n = clone(items); [n[i - 1], n[i]] = [n[i], n[i - 1]]; commit(n); }),
      iconButton('arrow-down', 'Move down', (e) => { e.preventDefault(); if (i === items.length - 1) return; const n = clone(items); [n[i + 1], n[i]] = [n[i], n[i + 1]]; commit(n); }),
      iconButton('copy', 'Duplicate', (e) => { e.preventDefault(); const n = clone(items); n.splice(i + 1, 0, clone(items[i])); commit(n); }),
      iconButton('trash-2', 'Remove', (e) => { e.preventDefault(); const n = clone(items); n.splice(i, 1); commit(n); }, 'btn-danger-ghost'));
    const k = `${ctx.scope}:${field.key}:${i}`;
    const det = h('details', { class: 'list-item', open: openItems.has(k) }, h('summary', {}, h('span', { class: 'list-title' }, summaryText), actions), body);
    det.open = openItems.has(k);
    det.addEventListener('toggle', () => (det.open ? openItems.add(k) : openItems.delete(k)));
    wrap.append(det);
  });

  wrap.append(button(`Add ${field.label.toLowerCase().replace(/s$/, '')}`, () => {
    const blank = Object.fromEntries(field.item.map((s) => [s.key, s.type === 'checkbox' ? false : '']));
    const template = items[items.length - 1] ? { ...blank, ...clone(items[items.length - 1]) } : blank;
    openItems.add(`${ctx.scope}:${field.key}:${items.length}`);
    commit([...clone(items), template]);
  }, { icon: 'plus', cls: 'btn-sm btn-ghost' }));
  refreshIcons();
  return wrap;
}
