# React Foundation and Unit 4 Pilot: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the new React + Vite app beside the old site, with the new "Dark studio" design system and the seven-section subject page. Prove it end to end on Unit 4 (13 subjects and 4 topic quizzes), with Python removed from the test path.

**Architecture:** A Vite app rooted at `app/` imports the existing pure maths (`js/core/`) and the per-subject content files (`js/units/*/text/`) directly. Each migrated subject adds new content fields (`intuition`, `workItOut`, `seeIt`, `check`) and a small binding module that computes live values from `js/core` and fills `{{key}}` placeholders. The old static site stays the default until a later cutover plan.

**Tech Stack:**
- Runtime and build: React 19 (JSX), Vite, React Router v7 (`createHashRouter`).
- Visuals: `motion`, `@xyflow/react`, `d3-scale`, `d3-shape`, `katex`.
- Tests: Vitest with `@testing-library/react` and jsdom, `node:test`, `@playwright/test`, `@axe-core/playwright`.

**Spec:** `docs/superpowers/specs/2026-12-13-react-redesign-design.md`

**Series:** this is plan 1 of several. Later plans, each written after this one lands:
- **Plans 2–5:** migrate units 1, 2, 3, 5, 6, 7, 8 and 9, grouped two units per plan.
- **Plan 6:** the Exam focus section and the mock exam.
- **Plan 7:** cutover. The React app becomes the default; remove the old UI (`index.html`, `js/ui`, `js/pages`, the UI files under `js/modules`, `css/`), `pyproject.toml` and `uv.lock`; update `CLAUDE.md` and `README.md`.

## Global Constraints

- Package managers: yarn for JS (`yarn add -D <pkg>`). Never npm. No Python in any script added by this plan.
- `js/core/` stays pure (no DOM) and is imported, never copied. The content files in `js/units/*/text/*.js` stay the source of truth; new fields are added to them in place.
- Every number displayed comes from `js/core` through a binding module. In `workItOut[].calc` and in a `check` "compute it" question's `options`, every digit sequence must come from a `{{key}}` placeholder.
- No visible text may match `SLIDE_REF` or `EXAM_REF` from `tests/lib/patterns.js`: no slides, lectures, class materials, sample paper, "Exam Qn", or source citations.
- Figures show only the process (live values, what happens now). No definitions or "why" inside figures.
- Theory: `points` bullets, at most 60 words per item. Intuition text at most 80 words. Every `formula` has `inWords`.
- Concept colours, fixed in both themes: Q blue, K orange, V green, attention weights purple, gates on a red-to-green scale.
- Dark theme is the default and light is optional. The choice persists in `localStorage` key `nlp.theme`, the same key the old site uses.
- Routing: hash routes. `#/<subject-id>` for subjects, `#/<subject-id>/<section>` for sections, `#/<unit>-<topic>-check` for topic quizzes.
- Section ids, in order: `theory`, `intuition`, `work`, `see`, `check`, `exam`, `practise`. Old part links map as follows: `theory` → `theory`; `dataflow` → `see`; `step` → `see`; `exam` → `exam`; `trainer` → `practise`.
- Check: exactly 5 questions per subject, each with exactly 4 options and one explanation per option. Exactly one question is the "compute it" question (`compute: true`), whose options are computed live from a fixed alternative input set.
- Golden values must render live:
  - **Q1** (attention): scores [2, 1]; scaled [1.4142, 0.7071]; weights [0.6698, 0.3302]. Show both the exact output [2.3395, 2.6605] and the hand-rounded output [2.3396, 2.6604].
  - **Q2** (positional encoding, pos = 2, d_model = 4): [0.9093, -0.4161, 0.0200, 0.9998].
  - **Q3** (multi-head): head1 = 3, head2 = 9, concat = [3, 9].
- Accessibility floors: WCAG 2.2 AA in both themes, full keyboard use, visible focus, focus management on every overlay, `prefers-reduced-motion` (no auto-play, end states shown), and loading, empty and error states on every data view.
- Code comments: terse ("caveman ULTRA"). Documents: full prose.

## Review Focus

1. **A live value that resolves to `undefined` or `NaN`, for example a binding key typo, must fail a test.** It must never print "undefined" on the page. Covered in Task 4 (`fill` throws on a missing key) and Task 13 (the e2e bad-text lint).
2. **Deep links from the old site** (`#/u4-2-3/dataflow`, `#/u4-2-3/trainer`) must land on the right section of the new page and not 404. Covered in Task 5.
3. **A KaTeX parse error in authored content** must show readable source text, not crash the page. Covered in Task 6.
4. **Scroll-spy at the page edges:** clicking the last tab (Practise) on a short page must highlight Practise, even though it can't reach the top of the viewport. Covered in Task 7.
5. **Reduced motion:** the See-it stepper must not auto-play, and the Back/Next controls must jump straight to end states. Covered in Task 8.

---

### Task 1: Freeze the Python references to JSON fixtures

**Files:**
- Create: `scripts/freeze-references.mjs`
- Create: `tests/fixtures/reference/<topic>.json` (13 files, one per `tests/reference/*.py`), `tests/fixtures/bridges.json`
- Modify: `tests/lib/reference.js` (all functions)
- Delete (last step): `tests/reference/*.py`

**Interfaces:**
- Produces:
  - `runReference(topic: string): Promise<object>`. Same signature as today, but reads `tests/fixtures/reference/<topic>.json`.
  - `runSnippet(code: string): Promise<any>`. Same signature, but looks up `tests/fixtures/bridges.json` keyed by the snippet's SHA-256 hex, and throws `no frozen result for snippet <first 60 chars>` when missing.
  - `assertClose` is unchanged.

- [ ] **Step 1: Write `scripts/freeze-references.mjs`.** It imports the current `runReference` and `runSnippet` (the uv-based ones) from a copy saved as `scripts/lib/uv-reference.mjs`. It runs every `tests/reference/*.py` and every `bridges[].numpy` snippet from `listModules({ includeRedirected: true })`, then writes the fixture files with stable key order and a trailing newline.
- [ ] **Step 2: Run it once.**
  Run: `node scripts/freeze-references.mjs`
  Expected: 13 reference JSON files plus `bridges.json` written. It prints the count of snippets.
- [ ] **Step 3: Switch `tests/lib/reference.js` to read the fixtures.** Delete the `execFile` and uv code paths.
- [ ] **Step 4: Prove it works without Python.**
  Run: `env PATH=/usr/bin:/bin:$(dirname $(which node)) node --test "tests/**/*.test.js"`
  Expected: the same pass count as before (1795 or more), 0 fail, with uv not on PATH.
- [ ] **Step 5: Delete the Python.** Delete `tests/reference/*.py`, `scripts/lib/uv-reference.mjs` and `scripts/freeze-references.mjs`. Replace the uv `webServer` command in `playwright.config.js` with `node scripts/serve-static.mjs <PORT>`, a new zero-dependency `node:http` static server that sets a listen backlog of 128.
- [ ] **Step 6: Verify.**
  Run: `yarn test`
  Expected: all unit and e2e tests pass, with no uv invocation in any script.
- [ ] **Step 7: Commit.**
  Run: `git add -A tests scripts playwright.config.js && git commit -m "test: freeze NumPy references to JSON fixtures and drop Python from tests"`

### Task 2: Vite + React scaffold with hash router

**Files:**
- Create:
  - `app/index.html`
  - `app/src/main.jsx`
  - `app/src/App.jsx`
  - `app/src/routes.jsx`
  - `vite.config.js`
  - `vitest.config.js`
  - `app/src/test/setup.js`
- Modify: `package.json` (dependencies and scripts)
- Test: `app/src/App.test.jsx`

**Interfaces:**
- Produces:
  - `router` (a `createHashRouter` instance) exported from `app/src/routes.jsx`.
  - `<App />` renders `<RouterProvider router={router} />`.
- Scripts:
  - `"dev": "vite"`
  - `"build": "vite build"`
  - `"preview": "vite preview"`
  - `"test:unit": "node --test \"tests/**/*.test.js\""` (unchanged)
  - `"test:vitest": "vitest run"`
  - `"test:app-e2e": "playwright test -c playwright.app.config.js"`
  - `"test": "yarn test:unit && yarn test:vitest && yarn test:e2e && yarn test:app-e2e"`

- [ ] **Step 1: Add the dependencies.**
  - `yarn add react react-dom react-router motion @xyflow/react d3-scale d3-shape`
  - `yarn add -D vite @vitejs/plugin-react vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @axe-core/playwright`
- [ ] **Step 2: Write `vite.config.js`.** Set `root: "app"`, `base: "./"`, `build.outDir: "../dist"`, `server.fs.allow: [".."]` (so `../js/core` and `../js/units` import), and the plugin `@vitejs/plugin-react`. Write `vitest.config.js` with `environment: "jsdom"`, `include: ["app/src/**/*.test.jsx", "app/src/**/*.test.js"]` and `setupFiles: ["app/src/test/setup.js"]`.
- [ ] **Step 3: Write the failing test** `App.test.jsx > "renders the shell landmark"`. Render `<App />` and assert `screen.getByRole("main")` exists, along with a skip link named "Skip to content".
- [ ] **Step 4: Run it.**
  Run: `yarn test:vitest`
  Expected: FAIL (`App` is not defined).
- [ ] **Step 5: Implement `App.jsx`, `routes.jsx` and `main.jsx`.** Use a placeholder home route (`/`) that renders `<main>` and the skip link.
- [ ] **Step 6: Verify.**
  - `yarn test:vitest`: expected PASS.
  - `yarn build`: expected `dist/index.html` produced.
  - `yarn preview --port 4173` serves it; Ctrl+C to stop.
- [ ] **Step 7: Commit.**
  Run: `git commit -am "feat(app): scaffold Vite + React app with hash router"` (add the new files first).

### Task 3: New DESIGN.md and theme tokens (approval gate)

**Files:**
- Move: `DESIGN.md` → `docs/archive/DESIGN-plain-js-2026-12.md`
- Create: `DESIGN.md` (new; follow `~/.claude/memory/design-document-maintenance.md`), `app/src/styles/tokens.css`, `app/src/styles/base.css`
- Test: `tests/design/contrast.test.js`

**Interfaces:**
- Produces CSS custom properties on `:root` (dark, the default) and on `[data-theme="light"]`:
  - `--bg`, `--surface`, `--surface-2`, `--line`, `--ink`, `--ink-muted`, `--accent`, `--focus`;
  - `--c-q`, `--c-k`, `--c-v`, `--c-w`, `--c-gate-lo`, `--c-gate-hi`;
  - `--c-pitfall`, `--c-note`, `--c-ok`, `--c-bad`;
  - spacing `--sp-1`…`--sp-6`; type `--fs-xs`…`--fs-xl`; radius `--r-s`, `--r-m`, `--r-l`.
- Produces `export const THEMES = { dark: {...}, light: {...} }` in `app/src/styles/tokens.js`, the hex values that mirror `tokens.css`, used by the contrast test and by SVG figures.

- [ ] **Step 1: Write the new `DESIGN.md`.**
  - Section 1 holds the direction, audience and principles for "Dark studio" from the spec.
  - The palette, type and spacing go in Section 2.
  - The subject-page anatomy goes in its own section: the seven sections, the jump tabs, Work it out, See it and Check.
  - The content schema goes in a schema section (copy the shapes from Task 4).
  - Use the mockup `.superpowers/brainstorm/84027-1797145578/content/design-v2.html` as the visual reference, with the changes the spec records.
- [ ] **Step 2: STOP. The user approves `DESIGN.md` Section 1 before any UI task (5–13) starts.** Tasks 1, 2 and 4 may run in parallel with this wait.
- [ ] **Step 3: Write the failing test** `contrast.test.js`. For each theme in `THEMES`:
  - `ink` on `bg`, `surface` and `surface-2` is at least 4.5;
  - `ink-muted` on `bg` and `surface` is at least 4.5;
  - each of `c-q`, `c-k`, `c-v`, `c-w`, `c-pitfall` and `c-note` on `surface` is at least 3.0 (graphical objects, WCAG 1.4.11);
  - `focus` on `bg` is at least 3.0;
  - each pair among `c-q`, `c-k`, `c-v` and `c-w` has a CIEDE2000 ΔE of at least 20.

  Implement `contrastRatio(hexA, hexB)` and `deltaE2000(hexA, hexB)` in `app/src/styles/color.js`, pure.
- [ ] **Step 4: Run it.**
  Run: `node --test tests/design/contrast.test.js`
  Expected: FAIL until the tokens exist.
- [ ] **Step 5: Write `tokens.css`, `tokens.js` and `base.css`.** `base.css` covers the reset, focus-visible ring, reduced-motion rule and body typography.
- [ ] **Step 6: Verify.**
  Run: `node --test tests/design/contrast.test.js`
  Expected: PASS.
- [ ] **Step 7: Commit.**
  Run: `git add DESIGN.md docs/archive app/src/styles tests/design && git commit -m "docs(design): new Dark studio design system with tokens and contrast tests"`

### Task 4: Content schema, placeholder binding and validation

**Files:**
- Create: `js/shared/fill.js`, `js/shared/katex-config.js`
- Modify: `js/ui/katex.js` (import `MACROS` and `trust` from `js/shared/katex-config.js` instead of defining them)
- Create: `js/units/migrated.js`
- Test: `tests/content/schema.test.js`, `tests/content/fill.test.js`

**Interfaces:**
- Produces:
  - `fill(str: string, values: Record<string, string|number>): string`. Replaces `{{key}}` and `{{key.path}}` (dot paths into nested objects or arrays). Throws `Error("missing value for {{key}} in: <str start>")` when a key is absent or resolves to `undefined` or `NaN`. Numbers are inserted as given; binding modules format them.
  - `placeholders(str: string): string[]`.
  - `MIGRATED_UNITS: string[]`, starting as `["u4"]`, in `js/units/migrated.js`.
  - `MACROS: Record<string,string>`, `trust(ctx): boolean` and `KATEX_OPTIONS: object` from `js/shared/katex-config.js`, pure.
- New content fields on each migrated subject, documented in the new DESIGN.md schema section:

  ```js
  intuition: { text: string, figure: string }          // text ≤ 80 words; figure = description only
  workItOut: { kind: "calc" | "walk", steps: [{ label: string, calc: string, why: string }] }  // ≥ 2 steps
  seeIt: { steps: [{ caption: string }] }               // ≥ 2 steps, one sentence each
  check: [{ q: string, options: [string,string,string,string], answer: 0|1|2|3,
            why: [string,string,string,string], compute?: true }]  // exactly 5, exactly one compute
  ```

- Binding module contract: `app/src/subjects/<id>.js` exports `bind(): { values: object, compute: { input: object, options: [number,number,number,number] } | null }`. Task 11 consumes it.

- [ ] **Step 1: Write the failing tests** in `fill.test.js`:
  - `fill("{{a}} and {{b.1}}", {a: 2, b: [0, 1.4142]})` returns `"2 and 1.4142"`;
  - a missing key throws a message containing `{{c}}`;
  - a value of `NaN` throws;
  - `placeholders("x {{a.b}} y {{c}}")` returns `["a.b", "c"]`.
- [ ] **Step 2: Run them.**
  Run: `node --test tests/content/fill.test.js`
  Expected: FAIL.
- [ ] **Step 3: Implement `fill.js`. Extract `katex-config.js`** from `js/ui/katex.js` with behaviour unchanged.
- [ ] **Step 4: Write `schema.test.js`.** For every subject whose `unitId` is in `MIGRATED_UNITS`, assert:
  - the field shapes above;
  - intuition is at most 80 words;
  - `check.length === 5`, each `options.length === 4` and each `why.length === 4`, and exactly one `compute`;
  - every digit sequence in `workItOut.steps[].calc` lies inside a `{{…}}`;
  - every subject in `MIGRATED_UNITS` has a binding module file `app/src/subjects/<id>.js`.

  For every subject in every unit, keep today's rules: theory `points` at most 60 words, and `formula` implies `inWords`.
- [ ] **Step 5: Run it.**
  Run: `node --test tests/content/schema.test.js`
  Expected: FAIL for u4 (no new fields yet). Mark the u4 assertions `todo` until Task 11, then flip them to required in Task 11.
- [ ] **Step 6: Verify the old site is unaffected.**
  Run: `yarn test:unit && yarn test:e2e`
  Expected: PASS (the `katex.js` refactor changes no behaviour).
- [ ] **Step 7: Commit.**
  Run: `git commit -m "feat(content): placeholder binding, shared KaTeX config and content schema tests"`

### Task 5: App shell (sidebar, theme, routes, legacy links)

**Files:**
- Create:
  - `app/src/shell/Layout.jsx`
  - `app/src/shell/Sidebar.jsx`
  - `app/src/shell/ThemeToggle.jsx`
  - `app/src/shell/useTheme.js`
  - `app/src/shell/legacy.js`
  - `app/src/pages/NotMigrated.jsx`
  - `app/src/shell/shell.css`
- Modify: `app/src/routes.jsx`
- Test: `app/src/shell/shell.test.jsx`, `app/src/shell/legacy.test.js`

**Interfaces:**
- Consumes: `units`, `topics`, `pages`, `pageById` and `subjectsOf` from `js/curriculum.js`; `MIGRATED_UNITS` from Task 4.
- Produces:
  - `mapLegacySection(part: string): "theory"|"intuition"|"work"|"see"|"check"|"exam"|"practise"|null`.
  - `useTheme(): [theme: "dark"|"light", setTheme]`. It reads and writes `localStorage["nlp.theme"]` and sets `document.documentElement.dataset.theme`.
  - Routes:
    - `/` (overview);
    - `/:pageId` (a subject or topic quiz);
    - `/:pageId/:section` (the subject, scrolled to the section);
    - `*` (not found).
  - The route element `<SubjectRoute>` renders `<SubjectPage>` (Task 7) when the subject's unit is migrated. Otherwise it renders `<NotMigrated id>`, which links to `../index.html#/<id>` with the text "Open this subject in the current site".

- [ ] **Step 1: Write the failing tests:**
  - `legacy.test.js`: `mapLegacySection("dataflow")` returns `"see"`; `"step"` returns `"see"`; `"trainer"` returns `"practise"`; `"exam"` returns `"exam"`; `"theory"` returns `"theory"`; `"bogus"` returns `null`.
  - `shell.test.jsx`, "theme persists": the default is dark; clicking the toggle sets `data-theme="light"` and `localStorage["nlp.theme"]` to `"light"`.
  - `shell.test.jsx`, "sidebar marks current page": the current link has `aria-current="page"`.
  - `shell.test.jsx`, "unmigrated subject shows link to current site".
- [ ] **Step 2: Run them.**
  Run: `yarn test:vitest`
  Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The sidebar is the Hierarchy figure: units, then topics, then subjects. It is collapsible, keyboard operable, and scrolls the current item into view without scrolling the page.
  - Unknown sections fall back to scrolling to `theory`.
  - A legacy part in the URL is replaced with its mapped section (`navigate(..., { replace: true })`).
- [ ] **Step 4: Run them.**
  Run: `yarn test:vitest`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(app): shell with sidebar, theme toggle and legacy deep-link mapping"`

### Task 6: Maths rendering components

**Files:**
- Create: `app/src/math/MathText.jsx`, `app/src/math/Formula.jsx`, `app/src/math/math.css`
- Test: `app/src/math/math.test.jsx`

**Interfaces:**
- Consumes: `splitMath` and `speakTex` from `js/ui/mathtext.js` (pure exports); `KATEX_OPTIONS` from `js/shared/katex-config.js`; `katex` and `katex/dist/katex.min.css`.
- Produces:
  - `<MathText text={string} />`: inline text with `$…$` rendered by KaTeX.
  - `<Formula tex={string} inWords={string} />`: display maths plus an "In words:" line. Overflowing formulas get a focusable, named scroll region.

- [ ] **Step 1: Write the failing tests:**
  - `MathText` with `"a $x^2$ b"` renders one `.katex` element and the text "a " and " b";
  - `Formula` renders "In words:" followed by the given text;
  - with invalid TeX `"$\\frac{$"`, `MathText` renders the source text in a `code` element and does not throw (Review Focus 3);
  - the screen-reader label of the inline maths contains `speakTex("x^2")`.
- [ ] **Step 2: Run them.**
  Run: `yarn test:vitest -t math`
  Expected: FAIL.
- [ ] **Step 3: Implement.** Use `katex.renderToString` with `KATEX_OPTIONS` and `throwOnError: true`, and catch errors into the source fallback.
- [ ] **Step 4: Run them.**
  Run: `yarn test:vitest -t math`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(app): KaTeX MathText and Formula components"`

### Task 7: Subject page, jump tabs, Theory, Intuition and Work it out

**Files:**
- Create:
  - `app/src/subject/SubjectPage.jsx`
  - `app/src/subject/JumpTabs.jsx`
  - `app/src/subject/useScrollSpy.js`
  - `app/src/sections/Theory.jsx`
  - `app/src/sections/Intuition.jsx`
  - `app/src/sections/WorkItOut.jsx`
  - `app/src/sections/Callout.jsx`
  - `app/src/subject/subject.css`
- Test: `app/src/subject/subject.test.jsx`

**Interfaces:**
- Consumes:
  - the subject object from `js/units/<unit>/text/<id>.js`;
  - `bind()` from `app/src/subjects/<id>.js` (Task 4 contract);
  - `fill`;
  - `MathText` and `Formula`.
- Produces:
  - `<SubjectPage subject bind figures />`. `figures` is `{ intuition: Component, see: Component }`, supplied per subject by its registry entry (Task 11).
  - Sections render in the order of `SECTION_IDS = ["theory","intuition","work","see","check","exam","practise"]`, skipping absent ones. Each section is a `<section id={id} aria-labelledby>`.
  - `useScrollSpy(ids: string[]): string`. It returns the active id and uses IntersectionObserver. When the page is scrolled to the bottom, it returns the last id (Review Focus 4).
  - `<Callout tag="Pitfall"|"Note" lead text />`. The visible tag is the label.
  - Work it out shows every step at once, numbered, each with its filled `calc` (via `MathText`) and its `why`. It has no buttons. A heading reads "Work it out" for `kind: "calc"` and "Walk through" for `kind: "walk"`.

- [ ] **Step 1: Write the failing tests** against a fixture subject in `app/src/test/fixtures/subject.js` with a stub `bind`:
  - the sections appear in `SECTION_IDS` order;
  - the jump tabs list only the present sections, and clicking a tab calls `scrollIntoView` on that section;
  - Work it out renders all N steps with filled values, and has no `button` inside it;
  - a pitfall renders as a callout with the visible text "Pitfall";
  - when scrolled to the bottom, the last tab has `aria-current="true"` (Review Focus 4; mock `scrollY` and `innerHeight`).
- [ ] **Step 2: Run them.**
  Run: `yarn test:vitest -t subject`
  Expected: FAIL.
- [ ] **Step 3: Implement.** The jump tabs are sticky, horizontally scrollable on narrow screens, and keyboard operable. Clicking a tab updates the URL to `#/<id>/<section>` with `replace`. When the route has a section, `SubjectPage` scrolls to it on load (instantly under reduced motion).
- [ ] **Step 4: Run them.**
  Run: `yarn test:vitest -t subject`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(app): subject page with jump tabs, Theory, Intuition and Work it out"`

### Task 8: See it stepper and Flow figure

**Files:**
- Create:
  - `app/src/sections/SeeIt.jsx`
  - `app/src/figures/Flow.jsx` (an `@xyflow/react` wrapper)
  - `app/src/figures/MathPanel.jsx`
  - `app/src/figures/figures.css`
- Test: `app/src/sections/seeit.test.jsx`, `app/src/figures/flow.test.jsx`

**Interfaces:**
- Produces:
  - `<SeeIt steps={[{caption}]} Figure={Component} values />`. It renders `<Figure step={i} values />` and a polite live-region caption, with Back/Next buttons and the text "Step i of n". Arrow keys move steps while focus is inside the figure region. There is no auto-play under any setting.
  - `<Flow nodes edges activeIds step onOpen />`. Nodes are labelled boxes; edges can carry a packet label (a tensor shape string). Clicking a node, or pressing Enter on it, opens `<MathPanel>`, a dialog with a focus trap, Escape to close, and focus returned to the node.
  - `useReducedMotion()` from `motion/react` decides between animating and jumping to the end state (Review Focus 5).

- [ ] **Step 1: Write the failing tests:**
  - Next advances the step and updates the caption, and Back is disabled on step 1;
  - the caption region has `aria-live="polite"`;
  - with reduced motion, no animation runs (assert the figure receives `animate={false}`, or check with a motion mock);
  - Flow: Enter on a node opens a dialog with `role="dialog"` and its name; Escape closes it; the node regains focus.
- [ ] **Step 2: Run them.**
  Run: `yarn test:vitest -t "see|flow"`
  Expected: FAIL.
- [ ] **Step 3: Implement.** Turn off React Flow's interactive pan and zoom by default (`panOnDrag={false}`, `zoomOnScroll={false}`), because nodes are clicked, not dragged. Give each node an accessible name.
- [ ] **Step 4: Run them.**
  Run: `yarn test:vitest -t "see|flow"`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(app): See it stepper and accessible Flow figure"`

### Task 9: Check section and topic quiz

**Files:**
- Create: `app/src/sections/Check.jsx`, `app/src/pages/TopicQuiz.jsx`
- Modify: `app/src/routes.jsx` (topic-quiz route)
- Test: `app/src/sections/check.test.jsx`

**Interfaces:**
- Consumes: `subject.check`; `bind().compute`; `topicById` and `subjectsOf` from the curriculum.
- Produces:
  - `<Check questions compute />`. Each question is a radio group of 4 options. Choosing an option locks the question and shows that option's `why`, plus the correct answer's `why` if they differ. A running "n of m correct" shows at the end. For the `compute: true` question, the option texts are `compute.options` formatted to 4 decimal places, with `{{input…}}` placeholders in `q` filled from `compute.input`.
  - `<TopicQuiz topicId />`. It concatenates the `check` arrays of the topic's subjects, in subject order, with a heading per subject. Its result is stored in `localStorage["nlp.checks"]` in the same shape the old site uses, and it does not mark subjects studied.

- [ ] **Step 1: Write the failing tests:**
  - choosing a wrong option shows its `why` and marks the correct option;
  - the score reads "1 of 2 correct" after one right and one wrong answer;
  - the compute question shows the 4 numeric options from `compute.options`;
  - all controls are reachable with Tab and Arrow keys (the radio group).
- [ ] **Step 2: Run them.**
  Run: `yarn test:vitest -t check`
  Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.**
  Run: `yarn test:vitest -t check`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(app): four-option Check section and topic quiz"`

### Task 10: Exam and Practise sections

**Files:**
- Create:
  - `app/src/sections/Exam.jsx`
  - `app/src/sections/Practise.jsx`
  - `app/src/sections/Checker.jsx`
  - `app/src/sections/answer.js`
- Test: `app/src/sections/exam.test.jsx`

**Interfaces:**
- Consumes:
  - `subject.exam` and `subject.trainer`, the shapes used by today's `examItem` in `js/units/u1/parts.js` and the trainer in `js/ui/sections.js`;
  - `checkAnswer`, which today lives in `js/ui/sections.js`. Move its pure logic into `app/src/sections/answer.js` and keep the old file importing it.
- Produces:
  - `<Exam items />`. Each problem has a heading "Problem N · title" and one marks pill (plural "marks", singular "mark"). Problems 2 and later sit in closed `<details>`. Numeric parts use `<Checker expected tol />`, which offers "Reveal next step" then "Reveal answer" and flattens mixed arrays (today's behaviour).
  - `<Practise items />`. It reproduces the current answer trainer's behaviour: write, compare with the model answer, and see the marking scheme and common mistakes. All text goes through `MathText` and nothing goes into an HTML sink.

- [ ] **Step 1: Write the failing tests:**
  - "Problem 2" is collapsed by default;
  - the marks pill reads "1 mark" and "10 marks";
  - `Checker` accepts `[2.3395, 2.6605]` at tolerance 1e-3 and rejects `[2.0, 3.0]`;
  - the reveal shows a mixed array `[[1,2],3]` without throwing.
- [ ] **Step 2: Run them.**
  Run: `yarn test:vitest -t exam`
  Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.**
  Run: `yarn test:vitest -t exam`
  Expected: PASS. Also run `yarn test:e2e`: the old site still passes after the `checkAnswer` move.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(app): Exam and Practise sections with live checker"`

### Task 11: Unit 4 pilot, topics 4.1 and 4.2 (7 subjects)

**Files:**
- Modify: `js/units/u4/text/u4-1-1.js`, `u4-1-2.js`, `u4-2-1.js`, `u4-2-2.js`, `u4-2-3.js`, `u4-2-4.js`, `u4-2-5.js` (add `intuition`, `workItOut`, `seeIt`, `check`)
- Create:
  - `app/src/subjects/<id>.js` (7 binding modules);
  - `app/src/figures/u4/*.jsx` (redrawn Intuition and See-it figures);
  - `app/src/subjects/registry.js` (`{ [id]: { load: () => import(text file), bind, figures } }`).
- Test: extend `tests/content/schema.test.js` (u4 assertions required for these 7), plus `app/src/subjects/u4.test.js`.

**Interfaces:**
- Consumes: `js/core/attention.js` and the other u4 cores via the existing calc helpers in `js/units/u4/` (`calc.js`/`bind.js`), imported, not copied; the Task 4 binding contract; `SubjectPage`, `SeeIt` and `Flow`.
- Produces: `registry` entries for the 7 subjects. `SubjectRoute` (Task 5) renders `SubjectPage` for any registry id.

- [ ] **Step 1: Write the failing tests** in `u4.test.js`:
  - `bind()` for `u4-2-2` gives `values.scores = [2, 1]`, `values.scaled ≈ [1.4142, 0.7071]`, `values.weights ≈ [0.6698, 0.3302]`, `values.out ≈ [2.3395, 2.6605]` and `values.outRounded ≈ [2.3396, 2.6604]` (Q1);
  - the Q2 subject's `values.pe ≈ [0.9093, -0.4161, 0.0200, 0.9998]`;
  - `u4-2-3` gives `values.head1 = 3`, `values.head2 = 9` and `values.concat = [3, 9]` (Q3);
  - every compute question's `options` contains the correct value exactly once;
  - `fill` succeeds for every string field of all 7 subjects with that subject's `values`.
- [ ] **Step 2: Run them.**
  Run: `node --test tests/content/schema.test.js && yarn test:vitest -t u4`
  Expected: FAIL.
- [ ] **Step 3: Author the content** for the 7 subjects, following the spec and the Global Constraints. Write the binding modules, then redraw the figures in the new design. The figures show process only, use the concept colour tokens, animate concept change with `motion`, and honour reduced motion. Use `Flow` for pipeline See-its.
- [ ] **Step 4: Run them.**
  Run: `node --test tests/content/schema.test.js && yarn test:vitest`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(u4): React pages for topics 4.1–4.2 with Work it out, See it and Check"`

### Task 12: Unit 4 pilot, topics 4.3 and 4.4 (6 subjects) and the u4 topic quizzes

Same steps and interfaces as Task 11, for `u4-3-1`, `u4-3-2`, `u4-3-3`, `u4-4-1`, `u4-4-2` and `u4-4-3`.

- [ ] **Step 1: Extend the tests.** Add to `u4.test.js`: the binding values for each subject match the numbers its theory overrides use today (cross-check against the current `js/pages/u4-*.js` outputs); `fill` succeeds for every string field; compute options contain the correct value exactly once.
- [ ] **Step 2: Run them.**
  Run: `node --test tests/content/schema.test.js && yarn test:vitest -t u4`
  Expected: FAIL.
- [ ] **Step 3: Author the content, binding modules and figures.** Convert `js/units/u4/text/check-4-*.js` into each subject's 5 four-option questions: each question gets 4 options with 4 explanations, and new questions are written to reach 5. The topic quizzes `#/u4-1-check` … `#/u4-4-check` then render through `TopicQuiz`.
- [ ] **Step 3b: Add the Matrix and Network figure components** (learning-visualizer types):
  - `app/src/figures/Matrix.jsx`, `<Matrix columns rows highlight />`. It renders a real `<table>` with a caption, row and column headers, and cells that use the concept tokens. It is used for the encoder/decoder/encoder-decoder comparison in `u4-4-1`.
  - `app/src/figures/Network.jsx`, `<Network nodes edges currentId />`. It uses `@xyflow/react`, with each node linking to its subject route. It is used for the Unit 4 concept map on the unit overview route `#/u4`, a new `UnitOverview` page added to `routes.jsx`.
  - Tests in `app/src/figures/viz.test.jsx`:
    - Matrix exposes `role="table"` with its caption and the correct header cells;
    - Network nodes are links with accessible names;
    - the current subject's node has `aria-current="page"`.

  Timeline arrives in plan 2, with Unit 1 history. Hierarchy is the sidebar (Task 5), and Flow is Task 8.
- [ ] **Step 4: Run them.**
  Run: `node --test tests/content/schema.test.js && yarn test:vitest`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "feat(u4): React pages for topics 4.3–4.4 and topic quizzes"`

### Task 13: App end-to-end tests

**Files:**
- Create:
  - `playwright.app.config.js` (`testDir: "tests/app-e2e"`, `webServer: "yarn build && yarn preview --port 4173 --strictPort"`, baseURL `http://localhost:4173`)
  - `tests/app-e2e/subjects.spec.js`
  - `tests/app-e2e/a11y.spec.js`
  - `tests/app-e2e/golden.spec.js`
  - `tests/app-e2e/navigation.spec.js`
- Consumes: `SLIDE_REF`, `EXAM_REF`, `RAW_TEX`, `visibleText` and `expandReveals` from `tests/lib/patterns.js`; `subjectsOf("u4")`.

- [ ] **Step 1: Write the specs.** For each u4 subject and each u4 topic quiz:
  - no console errors or page errors;
  - no `NaN`, `undefined` or `[object Object]` in `main` (Review Focus 1);
  - no `SLIDE_REF` or `EXAM_REF` match, and no raw TeX `$`;
  - the jump tabs scroll to each section, and the last tab highlights at the bottom (Review Focus 4);
  - See it advances with Next and with the arrow keys, and under `reducedMotion: "reduce"` it still steps with no errors (Review Focus 5);
  - the Check score updates;
  - axe reports no `serious` or `critical` violations in either theme.

  `golden.spec.js` asserts the Q1, Q2 and Q3 values from the Global Constraints are visible on their pages. `navigation.spec.js` asserts `#/u4-2-3/dataflow` lands on `#/u4-2-3/see`, that the See-it section is in view (Review Focus 2), and that an unmigrated subject shows the "Open this subject in the current site" link.
- [ ] **Step 2: Run them.**
  Run: `yarn test:app-e2e`
  Expected: PASS. Fix any failures in the owning task's files.
- [ ] **Step 3: Run the full suite.**
  Run: `yarn test`
  Expected: PASS.
- [ ] **Step 4: Commit.**
  Run: `git commit -m "test(app): e2e for u4 pages, golden values, navigation and accessibility"`

### Task 14: Reviews, decision record and progress

**Files:**
- Modify: `DECISIONS.md` (new D14), `PROGRESS.md`, `CLAUDE.md` (Commands and Architecture sections for the dual app during migration)

- [ ] **Step 1: Run the reviews and fix every accepted finding.** Run the UI review (`global-memory:frontend-ux-reviewer`) and the code review on the branch diff.
- [ ] **Step 2: Write D14.** React + Vite + JSX, Node only, frozen fixtures and hash routing. It reverses D10's plain-JS choice. Record the why, the alternatives (B: MDX; C: Astro) and the migration path (plans 2–7).
- [ ] **Step 3: Update `PROGRESS.md` and `CLAUDE.md`.**
  - `PROGRESS.md`: u4 is on React, and the remaining plans are listed.
  - `CLAUDE.md`: `yarn dev` and `yarn build`, `app/` layout, the content schema fields, the binding modules, and Python gone from tests.
- [ ] **Step 4: Verify.**
  Run: `yarn test`
  Expected: PASS.
- [ ] **Step 5: Commit.**
  Run: `git commit -m "docs: record React migration decision and pilot status"`
