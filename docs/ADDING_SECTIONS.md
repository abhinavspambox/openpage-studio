# Adding a section

Each section is one self-contained file in `src/sections/`. The builder generates the
editing form, AI schema, validation and preview from it automatically.

## 1. Create the file

`src/sections/stats.js`:

```js
import { esc, sectionHead } from './_shared.js';

export default {
  type: 'stats',                       // unique id, lowercase
  label: 'Stats',                      // shown in the Add panel
  icon: 'chart-column',                // any Lucide icon name (lucide.dev/icons)
  description: 'Big numbers that build trust.',
  defaults: {
    title: 'By the numbers',
    items: [
      { value: '10k+', label: 'Happy users' },
      { value: '99.9%', label: 'Uptime' },
    ],
  },
  fields: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'items', label: 'Stats', type: 'list', itemLabel: 'label', item: [
      { key: 'value', label: 'Value', type: 'text' },
      { key: 'label', label: 'Label', type: 'text' },
    ] },
  ],
  render(p, { id }) {
    return `<section id="${id}" class="os-section">
  <div class="os-container">
    ${sectionHead('', p.title, '')}
    <div class="os-grid">
      ${(p.items || []).map((s) => `<div class="os-card"><strong style="font-size:2.5rem">${esc(s.value)}</strong><p class="os-muted">${esc(s.label)}</p></div>`).join('')}
    </div>
  </div>
</section>`;
  },
};
```

## 2. Register it

Add it to `SECTIONS` in `src/sections/index.js`:

```js
import stats from './stats.js';
export const SECTIONS = [navbar, hero, features, stats, /* … */];
```

That's it. The section now appears in the Add panel, gets an editing form, and the AI can generate it.

## Field types

| type | value | notes |
| --- | --- | --- |
| `text`, `url` | string | single line |
| `textarea` | string | `rows` optional; arrays from AI are joined by newlines |
| `code` | string | monospace |
| `number` | number | |
| `checkbox` | boolean | |
| `select` | string | `options: [['value', 'Label'], …]` |
| `color` | `#rrggbb` | |
| `icon` | Lucide name | opens the icon picker |
| `image` | URL / data URI | opens free photo search + upload; AI never sets these |
| `list` | array of objects | `item: [fields]`, `itemLabel: 'key'` for the collapsed title |

## Rules

- **Always** escape text with `esc()` and links with `esc(safeUrl(url))`. The unit test
  `every section renders and escapes user text` checks this for every section.
- Put `id="${id}"` on the outer element so navbar links (`#anchor`) work.
- Use the shared `os-*` classes and CSS variables (`--c-primary`, `--radius`, `--space`, …) so themes apply.
  If you need new styles, add them to `SITE_CSS` in `src/site-assets.js`.
- Icons: use the `icon(name)` helper. Icons are inlined as SVG on export.
- Keep `render` pure: no DOM access, no network.
