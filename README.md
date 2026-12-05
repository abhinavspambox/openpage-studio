# OpenPage Studio

[![Open the builder](https://img.shields.io/badge/Open_the_builder-live-c6ff3d?style=flat-square&logo=githubpages&logoColor=black)](https://abhinavspambox.github.io/projects/openpage-studio/app/) ![No build step](https://img.shields.io/badge/build_step-none-success?style=flat-square) ![Vanilla JS](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

**A free, open-source website builder. No account, no paywall, no subscription, no lock-in.**

Design a responsive website visually, get help from free AI models, and export clean static
HTML/CSS/JS that you can host for free on GitHub Pages, Cloudflare Pages or Netlify.

- 🧱 **Visual builder**: 10 responsive sections (navbar, hero, features, gallery, pricing, testimonials, FAQ, call-to-action, contact form, footer) plus raw custom-HTML blocks
- 📱 **Live preview** at desktop, tablet and mobile sizes. Click any section to edit it.
- 🎨 **Global theme**: 7 presets, colors, Google Fonts, corner radius, spacing, content width, with a live contrast check
- 🧑‍💻 **Full control**: edit any section's raw HTML, add custom CSS, or turn on Tailwind utilities
- ✨ **Free AI**: generate pages and sections, rewrite copy and review your site using
  Ollama, an in-browser model (WebLLM), the Gemini free tier, OpenRouter free models or any OpenAI-compatible server.
  There is also an offline helper that needs no model at all.
- ✅ **Site check**: offline checks for WCAG contrast, SEO (title, description, headings, alt text), layout and broken links, many with one-click fixes
- 🖼️ **Free media**: [Lucide](https://lucide.dev) icons (vendored), [Google Fonts](https://fonts.google.com), keyless image search via [Openverse](https://openverse.org) (attribution saved automatically), optional Pexels/Unsplash keys, and image uploads
- 💾 **Local-first**: projects autosave to your browser's IndexedDB, with undo/redo, multiple projects and JSON backup/import
- 📦 **Export**: a `.zip` with `index.html`, `assets/`, a README and a project file, or a single self-contained `index.html`

It's plain JavaScript (ES modules) with **zero runtime dependencies and no build step**. Fork it, open it, and it runs.

**Try it live:** https://abhinavspambox.github.io/projects/openpage-studio/app/ · [Project page](https://abhinavspambox.github.io/projects/openpage-studio/)

---

## Quick start

```bash
git clone https://github.com/abhinavspambox/openpage-studio.git
cd openpage-studio
python3 -m http.server 8080      # or: npx serve .
# open http://localhost:8080
```

> ES modules don't load from `file://` URLs, so serve the folder over HTTP. Any static server works.

### Host the builder itself for free

The builder is a static site too:

- **GitHub Pages**: push to GitHub. The included workflow (`.github/workflows/pages.yml`) deploys on every push to `main`.
  Enable it under *Settings → Pages → Source: GitHub Actions*.
- **Cloudflare Pages / Netlify**: connect the repo. Leave the build command empty and set the output directory to `/`.

---

## Using it

1. **Pick a template** (product landing page, portfolio, local business or blank), or describe your site in the **AI** tab.
2. **Click a section** in the preview to edit its text, links, icons and images in the right-hand panel.
   On phones, the panels open as bottom sheets.
3. **Add / reorder** sections in **Add** and **Layers** (drag and drop, or use the arrows).
4. **Style everything** in **Theme**.
5. **Check** your site: fix contrast and SEO issues and get AI suggestions.
6. **Page** settings: SEO title and description, language, favicon, social image, custom CSS, Tailwind and extra `<head>` code.
7. **Export** and publish (see below).

Keyboard: `Ctrl/⌘+Z` undo · `Ctrl/⌘+Shift+Z` redo · `Ctrl/⌘+S` save now · `Esc` close panels.

---

## Free AI options

Open the **AI** tab and choose a provider. Keys are stored only in your browser's `localStorage`
and are sent only to the provider you pick.

| Provider | Cost | Setup |
| --- | --- | --- |
| **Basic (offline)** | Free | Nothing. Template-based page generation plus simple copy tidying. |
| **In-browser (WebLLM)** | Free | Needs a WebGPU browser (recent Chrome/Edge). The first run downloads a small open model (~1 GB), which is cached after that and works offline. |
| **Ollama** | Free | [Install Ollama](https://ollama.com), run `ollama pull llama3.2`, then start it with `OLLAMA_ORIGINS="*" ollama serve` so the browser is allowed to call it. |
| **Google Gemini** | Free tier | Create a key at [aistudio.google.com](https://aistudio.google.com). The default model is `gemini-flash-latest`; click **List models** to choose another. Free-tier limits apply, and Google may use free-tier prompts to improve its products. |
| **OpenRouter** | Free models | Create a key at [openrouter.ai](https://openrouter.ai). The default `openrouter/free` picks a free model automatically; **List models** shows the specific `:free` models. |
| **OpenAI-compatible** | Free/local | LM Studio (`http://localhost:1234/v1`), llama.cpp server, LocalAI and similar servers. |

What the AI can do:

- **Generate a page** from a description (sections, copy, colors and fonts)
- **Generate a section** that fits the rest of the page
- **Improve copy** for the selected section, with an optional instruction ("shorter", "more playful")
- **Suggest an SEO title and description**
- **Review** layout, copy, SEO and accessibility on top of the offline checks

**Safety:** model output is parsed as JSON and validated against each section's schema
(`coerceProps` in `src/sections/index.js`). Every text value is HTML-escaped when rendered, and models can't set image URLs or raw HTML.
A model can only change text, not inject scripts.

Free tiers and model names change often. If a default model stops working, click **List models**.

---

## Export & free hosting

**Export → Download .zip** produces:

```
index.html          the page (icons inlined as SVG, so it needs no JavaScript)
404.html            copy of index for hosts that want one
assets/styles.css   theme variables + layout CSS (readable and editable)
assets/main.js      ~20 lines for the mobile menu
assets/images/      images you uploaded (pulled out of the HTML)
CREDITS.md          attributions for Openverse/Pexels/Unsplash images
README.md           deploy steps for the person who receives the site
opsite.json         project file; import it to keep editing
.nojekyll           tells GitHub Pages to serve files as-is
```

Then publish it:

- **Netlify Drop**: unzip and drag the folder onto <https://app.netlify.com/drop>.
- **GitHub Pages**: create a repo, upload the files, then *Settings → Pages → Deploy from a branch → main / root*.
- **Cloudflare Pages**: *Workers & Pages → Create → Pages → Upload assets*.

### Contact forms on static hosting

Set the **Form destination** in the contact section:

- *(empty)*: `mailto:` your email. Works anywhere and opens the visitor's mail app.
- `netlify`: [Netlify Forms](https://docs.netlify.com/forms/setup/) (free tier) with a honeypot field.
- any URL: the form POSTs there (a FormSubmit endpoint, your own Cloudflare Worker, and so on).

### Tailwind

Turning on **Page → Enable Tailwind** adds the Tailwind v4 browser build, so utility classes work in custom HTML.
Theme colors are available as `bg-primary`, `text-muted`, `font-heading`, `rounded-theme` and so on.
The browser build is ideal for prototyping. For production, compile a small stylesheet with the free CLI:

```bash
npx @tailwindcss/cli -i input.css -o assets/tailwind.css --minify   # input.css: @import "tailwindcss";
```

Then replace the CDN `<script>` in `index.html` with `<link rel="stylesheet" href="assets/tailwind.css">`.

---

## Project structure

```
index.html               builder shell
styles/app.css           builder UI styles (light + dark)
vendor/lucide.min.js     Lucide icons (ISC), vendored for offline use
src/
  main.js                boot + wiring
  state.js               store, undo/redo, autosave
  storage.js             IndexedDB projects + localStorage settings
  sections/              ONE FILE PER SECTION (+ registry in index.js)
  theme.js               fonts, presets, CSS variables
  site-assets.js         CSS + JS shipped with every exported site
  render.js              project JSON → HTML (pure, testable)
  icons.js               <i data-lucide> → inline SVG
  export.js              zip / single-file export
  zip.js                 tiny dependency-free ZIP writer
  audit.js               contrast / SEO / layout checks + fixes
  media.js               Openverse, Pexels, Unsplash, uploads
  templates.js           starter templates
  ai/providers.js        Ollama, Gemini, OpenRouter, OpenAI-compatible, WebLLM
  ai/index.js            page/section generation, copy improvement, review
  ai/offline.js          no-model fallback
  ui/                    panels, form fields, pickers, modals, preview iframe
tests/run.mjs            zero-dependency unit tests (node tests/run.mjs)
docs/                    contributor guides
```

The data model is plain JSON: `{ name, theme, meta, sections: [{ id, type, anchor, hidden, props, customHtml }] }`.

---

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and
[docs/ADDING_SECTIONS.md](docs/ADDING_SECTIONS.md). A new section is usually one file of about 50 lines.

```bash
node tests/run.mjs   # requires Node 18+
```

## Privacy

There's no server, analytics or tracking. Projects stay in your browser. Network requests happen only when you use:
Google Fonts (preview/export), the AI provider you choose, the image search you run, and the
Lucide CDN as a fallback for icons that aren't in the vendored set.

## License

[MIT](LICENSE) © OpenPage Studio contributors. Lucide icons are ISC licensed. Google Fonts are under the SIL Open Font License or Apache 2.0.
Openverse images carry their own Creative Commons licenses (see `CREDITS.md` in your export).
