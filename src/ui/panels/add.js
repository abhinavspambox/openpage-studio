// "Add" tab: section library + templates.
import { SECTIONS } from '../../sections/index.js';
import { h, icon, button, refreshIcons } from '../dom.js';
import { addSection } from '../actions.js';

export function initAddPanel(root, ctx) {
  root.replaceChildren(
    h('div', { class: 'panel-intro' },
      h('h3', {}, 'Add a section'),
      h('p', { class: 'hint' }, 'New sections go below the selected one (or above the footer).')),
    h('div', { class: 'lib-grid' }, SECTIONS.map((s) =>
      h('button', { class: 'lib-card', type: 'button', onClick: () => { addSection(s.type); ctx.closeSheets?.(); } },
        h('span', { class: 'lib-icon' }, icon(s.icon, 20)),
        h('span', { class: 'lib-text' }, h('strong', {}, s.label), h('small', {}, s.description))))),
    h('div', { class: 'panel-intro' },
      h('h3', {}, 'Start over'),
      h('div', { class: 'row wrap' },
        button('Templates', () => ctx.openTemplates(), { icon: 'layout-template' }),
        button('Generate with AI', () => ctx.showTab('ai'), { icon: 'sparkles', cls: 'btn-ghost' }))),
  );
  refreshIcons();
}
