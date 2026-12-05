# Contributing to OpenPage Studio

Thanks for helping keep website building free. 💜

## Ground rules

1. **Free forever.** Features must not require a paid service. Optional integrations with free tiers are fine if they stay optional and something free works without them.
2. **No build step, no runtime dependencies.** Plain ES modules that run directly in the browser. Small vendored libraries are OK when they carry a permissive license and are documented in `LICENSE`.
3. **Exports stay clean.** Exported sites should be readable HTML/CSS that a beginner can edit by hand.
4. **Safe by default.** Section templates must escape all user/AI text with `esc()` and URLs with `safeUrl()`.
5. **Beginner-friendly UI.** Plain words, helpful hints, nothing hidden behind jargon.

## Development

```bash
python3 -m http.server 8080   # or npx serve .
node tests/run.mjs            # unit tests (Node 18+)
```

Code style: 2-space indent, single quotes, semicolons, small pure functions where possible.
Modules under `src/` (except `src/ui/`, `storage.js`, `media.js` and `ai/providers.js`) must stay DOM-free so they can be tested in Node.

## Good first contributions

- A new section (see [docs/ADDING_SECTIONS.md](docs/ADDING_SECTIONS.md)): team, stats, timeline, logo cloud, blog list, map embed
- New theme presets in `src/theme.js`
- New starter templates in `src/templates.js`
- More offline audit checks in `src/audit.js`
- Translations of the builder UI
- Multi-page sites (a larger project, so please open an issue first)

## Pull requests

- Keep PRs focused, and include a screenshot for UI changes.
- Add or update tests in `tests/run.mjs` for logic changes.
- Make sure `node tests/run.mjs` passes.
- By contributing, you agree that your work is licensed under the MIT License.
