# Testing and guards

## Purpose

This file lists every guard that protects the site, what each one catches, and which command runs it. Guards are the reason a broken subject cannot ship silently.

## Commands

| Command | Runs |
|---|---|
| `yarn test:unit` | `node --test "tests/**/*.test.js"`: core maths against the NumPy reference fixtures, the golden tests, and the content and script tests. |
| `yarn test:vitest` | `vitest run` (jsdom, `app/src/**/*.test.{js,jsx}`, setup in `app/src/test/setup.js`). |
| `yarn test:app-e2e` | Playwright against the Vite dev server (`tests/app-e2e`, `playwright.app.config.js`, port 5188). |
| `yarn test:bundle` | Builds, then `tests/scripts/bundle.test.js`. |
| `yarn test` | `yarn build`, then unit, vitest and app-e2e. It does not run `test:bundle`. The legacy e2e command was removed at the cutover (2026-12-17). |

A failing guard should be fixed before the next module, not worked around.

Audit spec. A file named `tests/app-e2e/_<name>.spec.js` (the leading underscore) is ignored by the default app config, because `playwright.app.config.js` sets `testIgnore: "**/_*.spec.js"`. `playwright.audit.config.js` extends that config and clears `testIgnore`, so only the audit config runs them. The one kept audit tool is `tests/app-e2e/_figure-audit.spec.js`, which measures every figure root at three laptop widths:

```bash
yarn playwright test --config playwright.audit.config.js tests/app-e2e/_figure-audit.spec.js
```

It is not a guard: it is not part of `yarn test:app-e2e`, and a result that must stay true needs a real spec under a name without the underscore.

## Guards for the content

- `tests/content/validate.js` defines the schema: `validateSubject`, `validateCompute`, `validateLegacy` and `strayNumbers`.
- `tests/content/schema.test.js` applies it to every subject. It checks the Check question count (exactly five, exactly one compute question), the four options and four "why" entries, the digit rule in calc lines (no number longer than one character outside a placeholder), and the placeholders. Also checks the required Work it out `question` (non-empty, at most 70 words excluding inline maths, digit rule), each step's `formula` and `inWords` (paired, `inWords` at most 25 words), each step's optional `ask` (non-empty string, at most 25 words excluding inline maths, digit rule; `stepAskErrors`), and the `REQUIRE_QUESTION` flag (`validate.js`, `true`: every subject needs a non-empty question). `app/src/subject/subject.test.jsx` covers the render: WQ1 to WQ7 (question block, no question, walk subject, formula order, no formula, CSS tokens, borderless formula) and WQA1 to WQA3 (step ask present and absent, filled, order ask-label-formula-calc-why, one calc per step, CSS tokens) and W5 relaxed to allow a `.formula-block` only inside a step that authored one.
- `app/src/subjects/workItOutQuestion.test.js` (vitest, not Node): fills each subject's Work it out `question` and step `ask` through its `bind`, strips `$...$`, counts words, and requires at most 70 for the question and 25 for an ask. This closes the placeholder loophole, where a long vector fills one `{{placeholder}}` and passes the authored-text count in `validate.js`. Its `KNOWN_LONG` list is empty (the 7 long asks were shortened by moving their values into a given line of the step's calc); a second test fails if an entry is added that is no longer over its limit (D88).
- `tests/content/curriculum-parts.test.js` checks each subject's text file against the parts the curriculum lists for it (one test per subject, named "curriculum parts vs text file").
- `tests/content/fill.test.js`: `fill` throws on missing, null, non-finite and non-scalar values.
- `tests/content/unitMaterials.test.js`: every unit file exists in `class_materials/`, every unit is a key, and the unit 4, 5, 7 and 9 rulings hold.
- `tests/content/topicMaterials.test.js`: every curriculum topic is a key, every file exists, locators use the fixed formats, at most four entries per topic, no duplicates, and PDF page numbers stay within the page count (needs `pdfinfo`; skipped without it).
- `tests/content/wording.test.js`: walks every subject and Check text of units 1 to 9 and fails on slide, lecture, class-material or sample-paper wording (`refHits` in `tests/lib/patterns.js`). It replaces the rendered-text wording check that the legacy Playwright spec held. The source-wording rules in `validate.js` and the per-subject `SLIDE_REF` and `EXAM_REF` checks in the app tests still apply.
- `app/src/pages/topicref.test.jsx`: the topic reference line, its place under each topic heading on the unit overview and the topic Check page, and its absence from subject pages. Class-material file names appear only on unit and topic pages.
- `tests/content/mathtext-core.test.js`: the maths renderer and the core helpers, including `stackFormula` (R100: newline rows, `\qquad` pieces, the leading-sign alignment and the unchanged sources). `tests/content/stackqquad.test.js` covers the `\qquad` stacking on its own.
- `tests/content/validate.js`, `validateLegacy`: every formula line is at most `LINE_MAX` (100) TeX characters after the top-level split (R100). `KNOWN_LONG` exempts five Unit 6 subject ids until another session splits them. The goal of 60 characters is not enforced by a test.
- `app/src/subjects/compute-options.test.js`: the compute options are correct once and distinct at four decimal places (the shared contract).
- `app/src/subjects/compute-labels.test.js`: the labels, and that a bad label throws at render. It also asserts 94 migrated subjects (Units 1 to 9); `option-length.test.js` asserts the same count.
- `tests/core/applications.test.js` and `tests/core/u7-golden.test.js`: the Unit 7 maths in `js/core/applications.js` and its golden values.
- `tests/core/interpretability.test.js`, `tests/core/u8-golden.test.js`, `tests/core/safety.test.js` and `tests/core/u9-golden.test.js`: the Unit 8 and Unit 9 maths in `js/core` and their golden values. The old re-export barrels and their identity checks were removed at the cutover; the bind modules import `js/core` directly.
- The `oldTheory` and `oldExam` filters, and their `u7`, `u8` and `u9` old-theory tests, were removed at the cutover (`DESIGN.md` R104, R107, R108). `reactOnly` items stay in the text, and the old item-count checks no longer exist.
- `app/src/subject/subject.test.jsx`, numbering tests N3a (Unit 6 numbered), N3 (Unit 5 not numbered), N3b (Unit 7 numbered), N3c (Unit 9 numbered) and N3d (Unit 8 numbered): the gate in `numbering.js` (R102, R107, R108).
- `app/src/subjects/option-length.test.js`: option lengths are close, so the correct option is not the longest.
- `app/src/subjects/math-render.test.jsx`: every `$...$` and formula goes through `renderTex`, and none of them yields a missing or error result. (The old error class `.katex-error` is never emitted, because `MathText` renders invalid TeX into a `code` element. The guard checks the result, not the class.)
- `app/src/subjects/u1-1-1.test.js` and the other subject test files: the subject's own numbers.

## Guards for the app

- `app/src/test/wiring.js` (`expectRegistryWired`) and `app/src/test/subjectContract.js`: every registry entry resolves, binds and renders its figures.
- `app/src/test/figure-numbers.js` and its test: the shared number format.
- `app/src/test/pointerAnnounce.js`: the shared drag suite every slider figure runs.
- `app/src/subject/subject.test.jsx`, `app/src/sections/*.test.jsx`, `app/src/pages/*.test.jsx`, `app/src/shell/*.test.jsx`: the components. `shell.test.jsx` has three not-found tests (around lines 121 to 165). They delete `registry["u9-1-1"]` and `unitMaps.u9` in `beforeEach` and restore them in `afterEach`, so the subject is absent from the registry and the page shows NotFound ("Page not found").
- `app/src/figures/*.test.jsx`: the figures and their helpers.
- `app/src/figures/flowWrap.test.js`, `flowWrap.property.test.js`, `useFit.test.js`: the fit of a wide diagram (scale floor, band cut, height budget, sticky width). The routing rules and the test list are in `figures-and-flow.md`.
- `app/src/figures/flowGeometry.test.js`: the R109 geometry of label gaps (`widenGaps`), lane heights (`equalLanes`), arrowhead spacing (`spreadArrivals`, `spreadLandings`) and the label slot.
- `app/src/figures/flowWrapOption.test.jsx`: `wrap={false}` on a Flow, and the lane badge corner.
- `app/src/figures/useScrollEnd.test.js`: the nine cases of `useScrollEnd.js` (the right-end test with 1px of rounding, the scroll and resize updates, re-reading on `dep`, cleanup, and no element). `flow.test.jsx` ("Flow viewport wrapper") and `viz.test.jsx` ("Network scrolling state") check that `data-more` is set while more lies right and removed at the end.
- `app/src/sections/seeit.test.jsx`: the See it stepper, Play and the arrow keys. The "See it bar" block checks that `.seeit-bar` holds the controls, the caption and the progress, that `--seeit-bar-h` is published and republished on resize, and the CSS rules: sticky at `min-height: 40rem`, an opaque surface, and `isolation` on the stage. The sticky position is still checked only in a browser (`DESIGN.md` 11.1).
- `app/src/figures/u5/mask-grid.test.jsx`, "row header alignment": the row headers are vertically centred on their row.
- `app/src/figures/canvas/*.test.*`, `app/src/figures/three/*.test.*`, `app/src/figures/motion.test.jsx`: the canvas and 3D figures and the motion wrapper. jsdom has no canvas or WebGL, so the libraries are mocked (`vi.mock`) or `HTMLCanvasElement.prototype.getContext` is spied. Recipe in `three-figures.md`.
- `app/src/test/intersection.js`: a controllable IntersectionObserver. `setup.js` installs it open, so figure gates open on observe. `installIO({ open: false })` keeps a figure pending for the gate tests (`app/src/figures/gate.test.jsx`, which covers the near gate of R112 and the saved-data case).
- `app/src/figures/chunk-boundary.test.jsx`: each add-on has its own boundary. A failed 3D or Konva chunk, or failed weight bars, shows its own message, and the 2D plot, network and strip keep working.
- `app/src/figures/u4/u4-2-1-mix.test.jsx` and `u4-2-2-mix.test.jsx`: the two Blend strips. The 4.2.1 test pins its own markup. The 4.2.2 test pins the paper sum `[2.3396, 2.6604]` and the exact sum `[2.3395, 2.6605]`, and that they differ at 4 dp. Neither sum may be changed to match the other (D79).
- `app/src/pages/focus/*.test.*`: the Exam focus pages (data, pages, routes, dialog); see `exam-focus.md`.
- `tests/design/contrast.test.js`: the contrast and colour-distance floors from `DESIGN.md` Appendix A.
- `tests/scripts/bundle.test.js`: the entry ceilings (700,000 bytes raw, 215,000 gzipped), the lazy-boundary checks (R89: no KaTeX, registry, sections or focus data in the entry) and the chunk checks. The Flow check (`sourceUsesFlow`) follows `./` sibling imports up to two hops, so a single-consumer wrapper such as `lora-flow` or `rlhf-flow`, which Rollup inlines into a See-it chunk, still counts as using Flow. When the only path to Flow runs through a sibling, either chunk result passes (`DECISIONS.md` D18). The figure libraries have their own guards (R112, R113): `three`, `@react-three/fiber`, `konva`, `react-konva` and `motion` must not be in the entry chunk, and must be in some dynamic chunk when the app reaches them (the reach check walks the app's own imports from `app/src/main.jsx`, so it cannot pass on nothing). `KonvaStage.jsx` may import only `konva/lib/Core.js`, `react-konva/lib/ReactKonvaCore` and the four tree-shaken shapes, and every drawn Konva tag needs its shape imported.
- `tests/scripts/imports.test.js`: the import rules, and that `js/ui` holds only `format.js` and `progress.js`. The static-server and legacy-plugin guards went with the old site at the cutover.

## Real-browser guards

- `tests/app-e2e/sweep.spec.js`: opens every registry subject and checks that there is one `h1`, that the theme attribute is set, that no `role="alert"` is empty, that no `.math-error` is rendered, that no text shows `NaN`, `undefined` or `[object`, that the page does not scroll sideways, and that axe finds no violations.
- `tests/app-e2e/navigation.spec.js`: deep links and their section, back and forward, tab and section routes kept on reload, the not-found page, an unknown section falling back to the top, the skip link, and the mobile drawer (trap, background hidden, Escape returns focus).
- `tests/app-e2e/play.spec.js`: Play, Pause, Speed and reduced motion in See it.
- `tests/app-e2e/viz-foundation.spec.js` (runs in `yarn test:app-e2e`): the 3D view on u2-5-1 (the canvas exists, arrow keys turn it and say so once, a drag is silent until release, a lost context swaps to the table, no idle animation frames, the chunk waits for the gate, saved data keeps it off, a blocked chunk shows the boundary message, forced colours show the table), the loss plot on u3-1-2 (steps 9 to 12, no console error, forced colours), and the bar strips on u4-2-5, u4-2-1 and u4-2-2 (grow with motion, jump under reduced motion). Pixel checks read the canvases: the 3D view has ink in dark and light and its colours change after a theme flip, and the loss-plot accent dot is drawn at Step 10 and moves at Step 11. Chromium uses SwiftShader WebGL flags from `playwright.app.config.js`.
- `tests/app-e2e/drag-announce.spec.js`: a real drag speaks once, on release.
- `tests/app-e2e/focus.spec.js`: every Exam focus page at four viewports with axe, overflow and leak checks, and the paper flow.

## Gaps to know about

- `yarn test` does not run `test:bundle`, so the size ceilings run only when `yarn test:bundle` is run.
- The viz spec reads canvas pixels (3D ink in both themes and recolour after a flip; the loss-plot dot). It runs on SwiftShader, so a real GPU is not covered. See `three-figures.md` and `DESIGN.md` 11.1.
- The sweep's axe and overflow checks run at the widths that `sweep.spec.js` uses. Check that file before claiming a width is covered; the design asks for 320, 375 and 1280 px (`DESIGN.md` 4.2 and 4.3).
- The wrapped-diagram layout has no browser check yet at device pixel ratios 1 and 2, at 200% zoom, under forced colours, or for the scroll cue on the LSTM, GRU and u7-1-5 figures. The See it control bar (sticky on tall viewports) and its focus ring, and the scroll fade's colour and look, have no browser check either. The fade's logic (`data-more`) is unit-tested (see the guards for the app). See `DESIGN.md` 11.1 and `figures-and-flow.md`.
- Many guards pin the implementation (source text, CSS patterns). When a string changes, its test changes in the same commit.

## Rules to keep

- Every new guard has a failing example that it catches. Check it by breaking the code once.
- A changed string that a test pins changes its test in the same change.
- Do not disable a guard to pass a build. Fix the content or the code.
