// "Check" tab: offline audit (contrast, SEO, layout, copy) + optional AI review.
import { store } from '../../state.js';
import { auditProject, auditScore, applyFix } from '../../audit.js';
import { suggestImprovements, isOffline } from '../../ai/index.js';
import { h, icon, button, busy, toast, refreshIcons } from '../dom.js';

const LEVEL_ICON = { error: 'circle-x', warn: 'triangle-alert', info: 'info', ok: 'circle-check' };

export function initCheckPanel(root, ctx) {
  let aiTips = [];

  function render() {
    const findings = auditProject(store.project);
    const score = auditScore(findings);
    const aiBtn = button('Get AI suggestions', () => busy(aiBtn, async () => {
      if (isOffline(ctx.settings)) { toast('Pick a free AI provider in the AI tab to get a model review.', 'info', 4000); ctx.showTab('ai'); return; }
      aiTips = await suggestImprovements(ctx.settings, store.project, findings);
      render();
    }), { icon: 'sparkles', cls: 'btn-primary' });

    root.replaceChildren(
      h('div', { class: 'panel-intro' }, h('h3', {}, 'Site check'), h('p', { class: 'hint' }, 'Instant, offline checks. Updates as you edit.')),
      h('div', { class: `score ${score >= 85 ? 'good' : score >= 60 ? 'ok' : 'bad'}` }, h('strong', {}, score), h('span', {}, '/100')),
      h('ul', { class: 'findings' }, findings.map((f) => h('li', { class: `finding ${f.level}` },
        icon(LEVEL_ICON[f.level]),
        h('div', {}, h('small', {}, f.category), h('p', {}, f.message),
          f.fix ? button(f.fix === 'contrast' ? 'Fix colors' : 'Fill from hero', () => {
            let msg = '';
            store.update((p) => { msg = applyFix(p, f.fix); }, { event: 'struct' });
            toast(msg, 'success');
          }, { cls: 'btn-sm' }) : null)))),
      h('div', { class: 'panel-intro' }, h('h3', {}, 'AI review')),
      aiBtn,
      aiTips.length ? h('ul', { class: 'findings' }, aiTips.map((t) => h('li', { class: 'finding tip' }, icon('lightbulb'), h('div', {}, h('small', {}, t.category), h('p', {}, h('strong', {}, t.title)), h('p', {}, t.detail))))) : null,
    );
    refreshIcons();
  }

  let visible = false;
  let timer;
  store.subscribe(() => { if (visible) { clearTimeout(timer); timer = setTimeout(render, 400); } });
  return { show() { visible = true; render(); }, hide() { visible = false; } };
}
