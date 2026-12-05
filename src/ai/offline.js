// Rule-based "AI" that works with no model, no key and no network.
// It is intentionally simple — a useful baseline, and a fallback when a free
// provider is rate limited.
import { TEMPLATES } from '../templates.js';
import { createSection } from '../sections/index.js';

const KIND_RULES = [
  { kind: 'local', words: /(caf[eé]|coffee|restaurant|bakery|bar|salon|barber|spa|gym|yoga|studio|shop|store|clinic|dentist|plumber|cleaning|florist|hotel|bistro|pizza|food)/i },
  { kind: 'portfolio', words: /(portfolio|designer|photographer|artist|illustrator|developer|freelanc|writer|architect|personal site|my work|resume|cv)/i },
];

export function detectKind(prompt = '') {
  return KIND_RULES.find((r) => r.words.test(prompt))?.kind || 'landing';
}

export function extractName(prompt = '') {
  const quoted = prompt.match(/["“'‘]([^"”'’]{2,40})["”'’]/);
  if (quoted) return quoted[1].trim();
  const called = prompt.match(/\b(?:called|named|for)\s+([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,3})/);
  if (called) return called[1].trim();
  const caps = prompt.match(/\b([A-Z][a-z0-9]+(?:\s+[A-Z][a-z0-9]+){0,2})\b/g)?.filter((w) => !/^(A|An|The|I|My|We|Our|Make|Build|Create|Website|Site|Page)$/.test(w));
  return caps?.[0] || '';
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Build a page from a prompt with templates + string substitution. */
export function offlinePage(prompt) {
  const kind = detectKind(prompt);
  const name = extractName(prompt) || (kind === 'portfolio' ? 'Your Name' : kind === 'local' ? 'Your Business' : 'Your Product');
  const topic = prompt.replace(/^(make|build|create|generate|design)\s+(me\s+)?(a|an)?\s*/i, '').replace(/\s*(website|site|landing page|page)\b/i, '').trim().slice(0, 80);
  const tpl = TEMPLATES[kind];
  const sections = tpl.sections.map(([type, props]) => {
    const s = createSection(type, props);
    const p = s.props;
    if (p.brand !== undefined) p.brand = name;
    if (type === 'hero') {
      p.title = kind === 'portfolio' ? `Hi, I’m ${name}` : kind === 'local' ? `Welcome to ${name}` : `${name}: ${cap(topic || 'the simple way to get it done')}`.slice(0, 70);
      p.subtitle = topic ? `${cap(topic)} — made simple, friendly and affordable.` : p.subtitle;
    }
    if (type === 'footer') p.copyright = `© {year} ${name}`;
    if (type === 'cta') p.title = `Ready to try ${name}?`;
    return s;
  });
  return { name, sections, preset: tpl.preset };
}

const WEAK = [
  [/\bvery (good|great)\b/gi, 'excellent'], [/\bvery (fast|quick)\b/gi, 'lightning-fast'], [/\bvery easy\b/gi, 'effortless'],
  [/\bin order to\b/gi, 'to'], [/\butilize\b/gi, 'use'], [/\bleverage\b/gi, 'use'], [/\bsolutions?\b/gi, 'tools'],
  [/\bclick here\b/gi, 'learn more'], [/\bsubmit\b/gi, 'send'], [/\s{2,}/g, ' '], [/!{2,}/g, '!'],
];
const tidy = (s) => WEAK.reduce((acc, [re, rep]) => acc.replace(re, rep), String(s)).trim();

/** Light copy-editing: removes filler, fixes spacing, sentence-cases headings. */
export function offlineImprove(props) {
  const walk = (v, key = '') => {
    if (typeof v === 'string') {
      if (!v || v.startsWith('data:') || /url|src|icon|avatar|image|layout|columns|background/i.test(key)) return v;
      let s = tidy(v);
      if (/title|q$/i.test(key) && s.length > 2) s = cap(s.replace(/\.$/, ''));
      if (/text|subtitle|description|a$|quote/i.test(key) && s && !/[.!?…]$/.test(s) && s.split(' ').length > 5) s += '.';
      return s;
    }
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(props);
}
