// High-level AI tasks. All model output is parsed as JSON and validated
// against the section schema before it touches the project, so a model can
// never inject markup or scripts.
import { chat } from './providers.js';
import { offlinePage, offlineImprove } from './offline.js';
import { SECTIONS, REGISTRY, createSection, coerceProps, schemaFor } from '../sections/index.js';
import { PRESETS, FONTS } from '../theme.js';
import { extractJson, isHex } from '../util.js';
import { pageOutline } from '../render.js';

const SYSTEM = `You are an expert website copywriter and conversion-focused web designer.
Write clear, specific, friendly copy in plain language. Avoid hype, buzzwords and made-up statistics.
Never invent testimonials attributed to real people; use clearly placeholder names like "Customer name" if needed.
Always reply with a single valid JSON object and nothing else.`;

const AI_TYPES = SECTIONS.filter((s) => s.type !== 'custom').map((s) => s.type);

function ask(settings, user, opts = {}) {
  const { provider } = settings.ai;
  return chat(provider, settings.ai[provider], [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], { json: true, ...opts });
}

export const isOffline = (settings) => settings.ai.provider === 'offline';

/** Generate a whole page. Returns { name, sections, theme? }. */
export async function generatePage(settings, prompt, opts) {
  if (isOffline(settings)) {
    const r = offlinePage(prompt);
    return { name: r.name, sections: r.sections, theme: PRESETS[r.preset] };
  }
  const schemas = AI_TYPES.map((t) => `"${t}": ${JSON.stringify(schemaFor(t))}`).join('\n');
  const user = `Create a one-page website for this request:
"""${prompt}"""

Pick 5–9 sections from these types (start with navbar, end with footer). Each section's "props" must follow its schema:
${schemas}

Also pick a color theme and Google Fonts from: ${FONTS.map((f) => f.name).join(', ')}.

Return JSON exactly like:
{"siteName":"…","title":"SEO title under 60 chars","description":"meta description 120-155 chars",
 "theme":{"primary":"#hex","secondary":"#hex","background":"#hex","surface":"#hex","text":"#hex","muted":"#hex","headingFont":"…","bodyFont":"…"},
 "sections":[{"type":"navbar","anchor":"top","props":{…}}, …]}
Navbar links must use "#anchor" values that match the anchors you give other sections.`;
  const data = extractJson(await ask(settings, user, opts));
  const sections = (Array.isArray(data.sections) ? data.sections : [])
    .filter((s) => AI_TYPES.includes(s?.type))
    .slice(0, 12)
    .map((s) => {
      const sec = createSection(s.type);
      sec.props = coerceProps(s.type, s.props, sec.props);
      if (typeof s.anchor === 'string' && /^[a-z0-9-]{1,40}$/i.test(s.anchor)) sec.anchor = s.anchor.toLowerCase();
      return sec;
    });
  if (!sections.length) throw new Error('The model did not return any usable sections. Try again or try another model.');
  const theme = {};
  for (const k of ['primary', 'secondary', 'background', 'surface', 'text', 'muted']) if (isHex(data.theme?.[k])) theme[k] = data.theme[k];
  for (const k of ['headingFont', 'bodyFont']) if (FONTS.some((f) => f.name === data.theme?.[k])) theme[k] = data.theme[k];
  return { name: String(data.siteName || '').slice(0, 60), title: String(data.title || '').slice(0, 70), description: String(data.description || '').slice(0, 170), sections, theme };
}

/** Generate one section of a given type (or let the model choose with type = 'auto'). */
export async function generateSection(settings, type, prompt, context = '', opts) {
  if (isOffline(settings)) {
    const t = type === 'auto' ? 'features' : type;
    const s = createSection(t);
    s.props = offlineImprove(s.props);
    if (prompt && 'title' in s.props) s.props.title = prompt.slice(0, 70).replace(/^./, (c) => c.toUpperCase());
    return s;
  }
  const types = type === 'auto' ? AI_TYPES.filter((t) => !['navbar', 'footer'].includes(t)) : [type];
  const user = `Write one website section.
Request: """${prompt}"""
${context ? `The rest of the page, for context:\n${context.slice(0, 3000)}\n` : ''}
Allowed types and their props schema:
${types.map((t) => `"${t}": ${JSON.stringify(schemaFor(t))}`).join('\n')}

Return JSON: {"type":"${types.length === 1 ? types[0] : '<one of the types>'}","props":{…}}`;
  const data = extractJson(await ask(settings, user, opts));
  const t = types.includes(data.type) ? data.type : types[0];
  const s = createSection(t);
  s.props = coerceProps(t, data.props || data, s.props);
  return s;
}

/** Rewrite an existing section's copy. Returns new props (same shape). */
export async function improveSection(settings, section, instruction = '', opts) {
  if (isOffline(settings)) return offlineImprove(section.props);
  const def = REGISTRY[section.type];
  const editable = JSON.parse(JSON.stringify(section.props, (k, v) => (typeof v === 'string' && v.startsWith('data:') ? undefined : v)));
  const user = `Improve the copy of this "${def.label}" website section. ${instruction ? `Instruction: ${instruction}.` : 'Make it clearer, more specific and more persuasive, keep a friendly tone, keep similar length.'}
Keep exactly the same JSON keys and structure; only change human-readable text (titles, text, labels, questions, answers). Keep URLs, icons and option values unchanged.
Current props:
${JSON.stringify(editable, null, 1)}

Return JSON: {"props":{…}}`;
  const data = extractJson(await ask(settings, user, opts));
  return coerceProps(section.type, data.props || data, section.props);
}

/** Ask the model for layout / copy / SEO / accessibility suggestions. */
export async function suggestImprovements(settings, project, findings, opts) {
  if (isOffline(settings)) return [];
  const user = `Review this one-page website and suggest the 5–8 most valuable improvements.
Page title: ${project.meta.title || '(none)'}
Meta description: ${project.meta.description || '(none)'}
Automated checks already found:
${findings.filter((f) => f.level !== 'ok').map((f) => `- [${f.category}] ${f.message}`).join('\n') || '- nothing'}
Sections in order:
${pageOutline(project).slice(0, 6000)}

Focus on: clarity of the main message, layout/order of sections, copy quality, calls-to-action, SEO (title, description, headings, keywords) and accessibility. Be specific and refer to sections by name.
Return JSON: {"suggestions":[{"category":"Layout|Copy|SEO|Accessibility|Design","title":"short","detail":"1-2 sentences"}]}`;
  const data = extractJson(await ask(settings, user, opts));
  return (data.suggestions || []).slice(0, 10).map((s) => ({ category: String(s.category || 'Tip').slice(0, 20), title: String(s.title || '').slice(0, 120), detail: String(s.detail || '').slice(0, 400) }));
}

/** Suggest an SEO title + description. */
export async function suggestMeta(settings, project, opts) {
  if (isOffline(settings)) return null;
  const user = `Write an SEO page title (max 60 characters) and meta description (120–155 characters) for this website:\n${pageOutline(project).slice(0, 4000)}\nReturn JSON: {"title":"…","description":"…"}`;
  const data = extractJson(await ask(settings, user, opts));
  return { title: String(data.title || '').slice(0, 70), description: String(data.description || '').slice(0, 170) };
}
