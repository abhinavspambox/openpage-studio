// Tiny DOM helpers: element factory, icons, toasts, modals.

/** h('button', {class: 'btn', onClick}, 'Label', child…) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'disabled') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Lucide icon placeholder; call refreshIcons() after inserting. */
export const icon = (name, size = 16) => h('i', { 'data-lucide': name, class: 'ic', style: { width: `${size}px`, height: `${size}px` }, 'aria-hidden': 'true' });

let iconRaf = 0;
export function refreshIcons() {
  cancelAnimationFrame(iconRaf);
  iconRaf = requestAnimationFrame(() => {
    try { window.lucide?.createIcons({ attrs: { 'stroke-width': 2 } }); } catch { /* icons are decorative */ }
  });
}

export const button = (label, onClick, { icon: ic, cls = '', title, type = 'button', disabled } = {}) =>
  h('button', { class: `btn ${cls}`.trim(), type, title,'aria-label': !label ? title : undefined, onClick, disabled }, ic ? icon(ic) : null, label ? h('span', {}, label) : null);

export const iconButton = (ic, title, onClick, cls = '') =>
  h('button', { class: `btn btn-icon ${cls}`.trim(), type: 'button', title, 'aria-label': title, onClick }, icon(ic));

/* --------------------------------------------------------------- toasts */
export function toast(message, type = 'info', ms = 3200) {
  const box = document.getElementById('toasts');
  const el = h('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' }, message);
  box.append(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

/* --------------------------------------------------------------- modals */
export function openModal({ title, body, actions = [], wide = false, onClose } = {}) {
  const dlg = h('dialog', { class: `modal${wide ? ' modal-wide' : ''}` });
  const close = () => {
    dlg.close();
    dlg.remove();
    onClose?.();
  };
  dlg.append(...[
    h('header', { class: 'modal-head' }, h('h2', {}, title), iconButton('x', 'Close', close)),
    h('div', { class: 'modal-body' }, body),
    actions.length ? h('footer', { class: 'modal-foot' }, actions.map((a) => button(a.label, () => a.onClick?.(close), { cls: a.primary ? 'btn-primary' : a.danger ? 'btn-danger' : '', icon: a.icon }))) : null,
  ].filter(Boolean));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  document.body.append(dlg);
  dlg.showModal();
  refreshIcons();
  return { close, el: dlg };
}

export function confirmDialog(message, { okLabel = 'OK', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({
      title: 'Please confirm',
      body: h('p', {}, message),
      actions: [
        { label: 'Cancel', onClick: (c) => { done = true; c(); resolve(false); } },
        { label: okLabel, primary: !danger, danger, onClick: (c) => { done = true; c(); resolve(true); } },
      ],
      onClose: () => { if (!done) resolve(false); },
    });
    m.el.querySelector('.modal-foot .btn:last-child')?.focus();
  });
}

/** Wrap an async action: disables the button and shows a spinner/toast on error. */
export async function busy(btn, fn) {
  const prev = btn.innerHTML;
  btn.disabled = true;
  btn.classList.add('is-busy');
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    toast(e.message || String(e), 'error', 6000);
    return undefined;
  } finally {
    btn.disabled = false;
    btn.classList.remove('is-busy');
    btn.innerHTML = prev;
    refreshIcons();
  }
}
