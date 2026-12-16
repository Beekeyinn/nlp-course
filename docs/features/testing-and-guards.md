# Testing and guards

## Purpose

This file lists every guard that protects the site, what each one catches, and which command runs it. Guards are the reason a broken subject cannot ship silently.

## Commands

| Command | Runs |
|---|---|
| `yarn test:unit` | `node --test "tests/**/*.test.js"`: core maths against the NumPy reference fixtures, the golden tests, the legacy and content tests. |
| `yarn test:vitest` | `vitest run` (jsdom, `app/src/**/*.test.{js,jsx}`, setup in `app/src/test/setup.js`). |
| `yarn test:e2e` | Playwright against the legacy site (`tests/e2e`, `scripts/serve-static.mjs`). |
| `yarn test:app-e2e` | Playwright against the Vite dev server (`tests/app-e2e`, `playwright.app.config.js`, port 5188). |
| `yarn test:bundle` | Builds, then `tests/scripts/bundle.test.js`. |
| `yarn test` | `yarn build`, then unit, vitest, e2e and app-e2e. It does not run `test:bundle`. |

A failing guard should be fixed before the next module, not worked around.

## Guards for the content

- `tests/content/validate.js` defines the schema: `validateSubject`, `validateCompute`, `validateLegacy` and `strayNumbers`.
- `tests/content/schema.test.js` applies it to every subject. It checks the Check question count (exactly five, exactly one compute question), the four options and four "why" entries, the digit rule in calc lines (no number longer than one character outside a placeholder), and the placeholders.
- `tests/content/curriculum-parts.test.js` checks each subject's text file against the parts the curriculum lists for it (one test per subject, named "curriculum parts vs text file").
- `tests/content/fill.test.js`: `fill` throws on missing, null, non-finite and non-scalar values.
- `tests/content/unitMaterials.test.js`: every unit file exists in `class_materials/`, every unit is a key, and the unit 4, 5, 7 and 9 rulings hold.
- `tests/content/topicMaterials.test.js`: every curriculum topic is a key, every file exists, locators use the fixed formats, at most four entries per topic, no duplicates, and PDF page numbers stay within the page count (needs `pdfinfo`; skipped without it).
- `app/src/pages/topicref.test.jsx`: the topic reference line, its place under each topic heading on the unit overview and the topic Check page, and its absence from subject pages. Class-material file names appear only on unit and topic pages.
- `tests/content/mathtext-core.test.js`: the maths renderer and the core helpers.
- `app/src/subjects/compute-options.test.js`: the compute options are correct once and distinct at four decimal places (the shared contract).
- `app/src/subjects/compute-labels.test.js`: the labels, and that a bad label throws at render.
- `app/src/subjects/option-length.test.js`: option lengths are close, so the correct option is not the longest.
- `app/src/subjects/math-render.test.jsx`: every `$...$` and formula goes through `renderTex`, and none of them yields a missing or error result. (The old error class `.katex-error` is never emitted, because `MathText` renders invalid TeX into a `code` element. The guard checks the result, not the class.)
- `app/src/subjects/u1-1-1.test.js` and the other subject test files: the subject's own numbers.

## Guards for the app

- `app/src/test/wiring.js` (`expectRegistryWired`) and `app/src/test/subjectContract.js`: every registry entry resolves, binds and renders its figures.
- `app/src/test/figure-numbers.js` and its test: the shared number format.
- `app/src/test/pointerAnnounce.js`: the shared drag suite every slider figure runs.
- `app/src/subject/subject.test.jsx`, `app/src/sections/*.test.jsx`, `app/src/pages/*.test.jsx`, `app/src/shell/*.test.jsx`: the components.
- `app/src/figures/*.test.jsx`: the figures and their helpers.
- `app/src/pages/focus/*.test.*`: the Exam focus pages (data, pages, routes, dialog); see `exam-focus.md`.
- `tests/design/contrast.test.js`: the contrast and colour-distance floors from `DESIGN.md` Appendix A.
- `tests/scripts/bundle.test.js`: the entry ceilings (700,000 bytes raw, 215,000 gzipped), the lazy-boundary checks (R89: no KaTeX, registry, sections or focus data in the entry) and the chunk checks. The Flow check (`sourceUsesFlow`) follows `./` sibling imports up to two hops, so a single-consumer wrapper such as `lora-flow` or `rlhf-flow`, which Rollup inlines into a See-it chunk, still counts as using Flow. When the only path to Flow runs through a sibling, either chunk result passes (`DECISIONS.md` D18).
- `tests/scripts/imports.test.js`, `serve-static.test.js`, `legacy-plugin.test.js`: the import rules, the static server (it listens on `127.0.0.1` and refuses paths outside the repo), and the legacy plugin's path guard.

## Real-browser guards

- `tests/app-e2e/sweep.spec.js`: opens every registry subject and checks that there is one `h1`, that the theme attribute is set, that no `role="alert"` is empty, that no `.math-error` is rendered, that no text shows `NaN`, `undefined` or `[object`, that the page does not scroll sideways, and that axe finds no violations.
- `tests/app-e2e/navigation.spec.js`: deep links and their section, back and forward, section jumps kept on reload, the not-found page, an unknown section falling back to the top, the skip link, and the mobile drawer (trap, background hidden, Escape returns focus).
- `tests/app-e2e/play.spec.js`: Play, Pause, Speed and reduced motion in See it.
- `tests/app-e2e/drag-announce.spec.js`: a real drag speaks once, on release.
- `tests/app-e2e/focus.spec.js`: every Exam focus page at four viewports with axe, overflow and leak checks, and the paper flow.
- `tests/e2e/*.spec.js` (legacy): the old site's focus, navigation, pedagogy, subject and smoke checks.

## Gaps to know about

- `yarn test` does not run `test:bundle`, so the size ceilings run only when `yarn test:bundle` is run.
- The sweep's axe and overflow checks run at the widths that `sweep.spec.js` uses. Check that file before claiming a width is covered; the design asks for 320, 375 and 1280 px (`DESIGN.md` 4.2 and 4.3).
- Many guards pin the implementation (source text, CSS patterns). When a string changes, its test changes in the same commit.

## Rules to keep

- Every new guard has a failing example that it catches. Check it by breaking the code once.
- A changed string that a test pins changes its test in the same change.
- Do not disable a guard to pass a build. Fix the content or the code.
