# Progress

Resume rule: after a context reset, re-read `CLAUDE.md` and this file, then continue at the first unticked item. Run `yarn test` and commit after every module.

## Phase 0: ingest
- [x] Read sample exam image; write `notes/exam-analysis.md`
- [x] Extract text from every file in `class_materials/` into `notes/raw/`
- [x] `notes/syllabus-map.md` (units, hours, weights, uncovered topics)
- [x] `notes/slide-index.md` and `notes/notation.md`
- [x] `notes/problem-bank.md`

## Foundations
- [x] Tooling: `package.json` (yarn), `pyproject.toml` (uv), KaTeX vendored
- [x] `DESIGN.md` (colour code, layout, components)
- [x] Site shell: `index.html`, sidebar, theme, glossary, router
- [x] `js/ui`: Stepper, DataFlow engine, plots, KaTeX helpers
- [x] Test harness: `tests/reference.py`, `tests/core.test.js`, Playwright smoke, dynamic-input, pedagogy lint, Python Bridge runner; `yarn test` runs all

## Modules (each: 11 template sections, >=3 visuals, tests green, commit)
- [x] 1 Attention core (QKV, sqrt(d_k), heatmaps, multi-head, PE, masking, cross-attention, encoder/decoder flow, model families)
- [x] 2 LSTM
- [x] 3 Embeddings and similarity
- [x] 4 Heatmaps and attention visualisation
- [x] 5 TF-IDF, N-grams, perplexity
- [x] 6 Preprocessing (tokenization/BPE, stemming/lemmatization, POS/Viterbi)
- [x] 7 Evaluation (P/R/F1, BLEU, ROUGE, perplexity)
- [x] 8 Foundation models, prompting, RAG
- [x] 9 Ethics, fairness, safety, environmental cost
- [x] 10 Mock exam

## Finish
- [x] Independent code review and UX review; fixes applied (2026-12-12: final code review approved; 1 medium + 6 low fixed)
- [x] `README.md`, `REPORT.md` (test results, coverage matrix, data-flow list, simplifications, gaps)
- [x] First git commit (2026-12-12, made by the user: one baseline commit, not one per module, because commits were deferred per DECISIONS.md D8; `class_materials/` is git-ignored and kept out of history)

## Consolidation backlog (do in the finish phase)
- Hoist the duplicated form helpers (`js/modules/attention/ui.js`, `js/modules/heatmaps/ui.js`, and any later copies) into one `js/ui` module; repoint the modules.
- Add dedicated heatmap scale tokens (sequential, diverging, categorical) to `css/tokens.css` instead of borrowing the Q/K/V colours.
- Absorb the generic field and input styles from `css/modules/*.css` into `css/components.css`.
- Add a `scatter2D` primitive (embeddings has a local SVG scatter) and a `--c-ctx` token for context vectors.
- Attention page is ~25k px tall: add in-module sub-navigation or group the sub-labs.
- Watch for a flaky `toHaveCount` in e2e (seen once on lstm, then 2 clean runs); harden the wait in `tests/lib/e2e.js` if it recurs.
- `brevityPenalty(0, 0)` returns 1 but the header says c = 0 gives 0 (no visible effect, because BLEU is 0 via p_n). Align the header or code during code review.
- Transient 'Failed to fetch dynamically imported module' was seen once under parallel load (python http.server listen backlog). Watch for it in the full `yarn test`; if it recurs, add Playwright `retries: 1` for e2e only.
- Baseline before review fixes (2026-12-12): yarn test = 1690/1690 unit (node:test) + 30/30 Playwright (1.4 min).
- After review fixes (2026-12-12): 1758/1758 unit + 60 Playwright (59 pass, 1 skipped by precondition, 0 fail; 1.9 min). Done: form-helper hoist, scale tokens, field CSS absorption, --c-ctx, import-burst fix (server queue 128). Still open: scatter2D primitive, attention sub-pages, brevityPenalty(0,0) header, axe scan (needs approval for @axe-core/playwright).

## Rebuild 2026-12-13: units, content, inline maths
Source of truth for task state: `.claude/task-queue/tasks.json` (not edited here). Items below are what the code shows on 2026-12-13.

- [x] All nine units built: `built: true` for u1 to u9 in `js/curriculum.js`. Counts from the manifest: 9 units, 32 topics, 94 subjects, 32 Check pages. (Earlier 89 and 90 are superseded.)
- [x] R-7 Pages for Units 2 to 9: `js/pages/u<N>-*.js` for every subject and Check page; `css/pages/u<N>.css` per unit. Queue status still `in_progress`.
- [x] R-10 renderer: bullet theory (`points`), item-level pitfalls, no Source line, no empty step beats.
- [x] R-11 content pass u1 to u9: bullets, per-item pitfalls, slide references scrubbed, procedural step captions. Legacy paths gone: no `pitfallsPart`, `foldLegacyPitfalls` or `pitfallBeats` in `js/`.
- [x] R-12 docs and lint: DECISIONS D12 (amended), DESIGN Sections 1.3, 3, 7, 11, `notes/page-brief.md` rewritten to the current contract.
- [x] R-13 inline maths: `$...$` through `js/ui/mathtext.js` in bullets, pitfalls, Check questions, exam and trainer parts, focus pages (DECISIONS D13).
- [x] Clean-up (R-9 scope, checked in code): `watchMath` lives in `js/ui/mathtext.js`; no dead `.q-src`, `.source`, `.u3-prob*`, `.u8-prob-h` or `.u6-item*` CSS left under `css/`; no local `tableRow` copy in `js/units`; one `examItem` definition, in `js/units/u1/parts.js`.
- [ ] Open, R-8 Exam focus and sample papers: pages exist (`focus-overview`, topic pages, `focus-paper-1` to `-3` from `js/units/focus/text/papers.js`). Queue status is `pending`; it needs a verification run and sign-off.
- [ ] Open, verification: last recorded test run is unit 1793 of 1793 (after R-13) and e2e 327 of 328 before the final clean-up agent. No run is recorded after that clean-up. Run `yarn test` before sign-off.
- [ ] Open, visible class-material wording: `js/units/focus/topic-page.js:16` and `js/units/focus/text/topics.js:79`, `:93` still cite the sample paper (DECISIONS D12 amendment).
- [ ] Open, consolidation: `pitfalls: "Pitfalls"` title entries in `js/ui/sections.js` (lines 15 and 33) are unused; `trainerPart` is defined in `js/units/u1/parts.js` and `js/units/u5/kit.js`; `js/units/u3/bind.js` and `js/units/u4/bind.js` are copies; `--beat-min-h` token is stale and unused.
- [ ] Open, browser check of the rebuilt behaviour: data-flow centring and swipe cue, formula edge fade, beat heights, at 375px and 1440px in both themes. R-9 notes record a data-flow check at three viewports and one stacked-formula check; the rest is not recorded.

## Note on the React app (2026-12-15)

The checklist above tracks the old static site. For units 1 to 5 the React app in `app/` is the current site: 61 subjects are registered, and the state of the app is in `docs/PROJECT_FLOW.md`. The open items for the React app are listed in `DESIGN.md` 11.1 and in `CLAUDE.md` under "Pending cutover". The checklist above is kept as history and is not updated for the React app.

## Unit 5 migration (2026-12-15 to 2026-12-16)

Unit 5, Foundation Models and Large Language Models, is on the React app. It has ten subjects (5.1.1 to 5.3.3), each with its text, bind module, intuition figure, See-it figure, Check, and tests. The registry holds 61 subjects, all in units 1 to 5. Units 6 to 9 (33 subjects) still open on the old site. The concept map at `#/u5` has ten nodes and eleven edges. Three topic quizzes load: `u5-1-check` (20 questions), `u5-2-check` (15) and `u5-3-check` (15).

The work followed `docs/superpowers/plans/2026-12-15-unit5-migration.md`. The ledger of dispatches, reviews and rulings is `.superpowers/sdd/2026-12-15-unit5-migration/progress.md`. Four shared figure components were built first in `app/src/figures/u5/`: `MaskGrid`, `LoraFlow`, `FamilyFlow` and `RlhfFlow`. The subjects were then written and checked against their sources, with every number recomputed from `js/core`. Each was then tested, and the set was checked in a real browser at 1280, 375 and 320 pixels in both themes, with reduced motion.

Final gates: the build passed. The bundle test passed with the entry at 361,000 bytes raw and 113,743 gzipped, under the ceilings of 700,000 and 215,000. Node tests: 2111 passed, 0 failed, 1 skipped. Vitest: 199 of 199 files and 7289 tests passed, with 2 expected failures (`it.fails` pins). App Playwright: 438 passed, 0 failed. Legacy Playwright passed earlier (481), and no legacy file has changed since. Axe found no violation in any browser run.

Decisions and rulings are in `DECISIONS.md` D14 to D20. The design changes are in `DESIGN.md`: the four component rows in 7.3, the reworded blocked-cell sentence in 7.3, the Unit 5 entry in Section 11 (R95), and the open items in 11.1.

Open items, also listed in `DESIGN.md` 11.1:
- The React Flow attribution notice logs in development. The owner must confirm the licence route.
- The Exam and Practise reveal prints whole numbers at four decimals (`fmtAny`). Two `it.fails` pins (5.1.2 and 5.1.4) wait for the fix.
- `MaskGrid` has no width limit. Unit 5 patches the two subjects that place it in an auto track.
- Unit 5 pages show no sub-topic numbers and no "Where:" lists, because the numbering gate matches units 1 to 4 only and the Unit 5 text has no `symbols` fields.
- The keyed Check answer sits in position B or C in most sets, and in a few questions it is the longest option by a few percent. Both were left for a later pass, because moving options shifts every "why" index.
- Some concepts repeat across Check sets, and the Chinchilla ratio and power law are covered by one question only. Swapping questions would need full re-pins and re-reviews, so this stays.

Exam additions were deferred (D20). Outside Unit 5, two unit tests (`u1-4-2-figures` entity count, `subjectview` softmax) failed only under load and passed alone. They were not changed.

## Unit 7 migration (2026-12-16)

Unit 7, NLP Applications and Multilingual NLP, is on the React app. It has eight subjects (7.1.1 to 7.1.5 and 7.2.1 to 7.2.3), each with its text, bind module, intuition figure, See-it figure, Check, and tests. Topic 7.1 has a Check page with 25 questions, and topic 7.2 has one with 15. The registry holds 78 subjects, all in units 1 to 7. Units 8 and 9 (16 subjects) still open on the old site. The concept map at `#/u7` has eight nodes and seven edges. The maths moved to `js/core/applications.js`, and `js/units/u7/compute.js` is now a re-export barrel for the old site.

The work followed `docs/superpowers/plans/2026-12-16-unit7-migration.md`. The ledger of dispatches, reviews and rulings is `.superpowers/sdd/2026-12-16-unit7-migration/progress.md`. Two shared figure components were built first in `app/src/figures/u7/`: `TokenMatch` and `ValueBars`. The research pass recomputed every compute key and distractor with node, and checked every Unit 7 locator against `class_materials/`. Every displayed number comes from `js/core` through `bind`.

Final gates:
- Build: ok.
- `test:bundle`: 12 passed.
- Node (`node --test "tests/**/*.test.js"`): 2396 passed.
- Vitest: 9278 passed.
- `test:e2e`: passed on rerun. The first run had 12 failures caused by a dropped server. The rerun passed 348 of 348.
- `test:app-e2e`: 582 passed. Two contrast items under 4-worker load did not reproduce on a single-worker rerun (78/78 twice), judged flaky (DECISIONS D40).

Decisions and rulings are in `DECISIONS.md` D32 to D40. The design changes are in `DESIGN.md`: R102 (the numbering gate now covers units 1 to 4, 6 and 7), R103 (the Theory `table` field), R104 (the `reactOnly` flag), R105 (the TokenMatch and ValueBars components), the two 7.3 rows, and the open items in 11.1.

Open items, also listed in `DESIGN.md` 11.1:
- Unit 5 pages still show no sub-topic numbers and no "Where:" lists, because the gate excludes Unit 5.
- `PageNav.jsx` fails axe `label-content-name-mismatch`. The shell session owns that file, so it is not changed here.
- Units 8 and 9 (16 subjects) are not migrated. The old site still serves them until cutover.

## Units 8 and 9 (2026-12-17)

Unit 8 (Evaluation, Explainability, and Responsible AI) and Unit 9 (Ethics, Safety, and Emerging Trends) are on the React app. Each has eight subjects: 8.1.1 to 8.3.2 and 9.1.1 to 9.3.3. The registry holds 94 subjects, all in units 1 to 9, and `js/units/migrated.js` lists the same 94 ids. The concept maps at `#/u8` (8 nodes, 9 edges) and `#/u9` (8 nodes, 8 edges) are built. The maths moved to `js/core/interpretability.js` and `js/core/safety.js`. `js/units/u8/calc.js` and `js/units/u9/compute.js` are now barrels for the old site.

The work followed `docs/superpowers/plans/2026-12-16-unit8-migration.md` and `docs/superpowers/plans/2026-12-16-unit9-migration.md`. The ledgers are `.superpowers/sdd/2026-12-16-unit8-migration/progress.md` and `.superpowers/sdd/2026-12-16-unit9-migration/progress.md`. Decisions are D46 to D62 in `DECISIONS.md`. The design rows are R107 (Unit 8) and R108 (Unit 9) in `DESIGN.md`. Four Important subjects in Unit 8 and one in Unit 9 gained two `reactOnly` exam problems each.

Gate, from the read-only run recorded in `.superpowers/sdd/2026-12-16-unit9-migration/reports/gate.md`:
- Build: ok. Rolldown warned about a `use no memo` directive in `react-compiler-runtime`. The warning is harmless.
- `yarn test:bundle`: 18 pass, 0 fail, 2 skipped.
- Node (`node --test "tests/**/*.test.js"`): 2539 tests, 2535 pass, 0 fail, 2 skipped, 2 todo.
- Vitest: 11102 pass, 3 fail, 2 expected fail. The 3 failures are in `app/src/shell/shell.test.jsx` (lines 106, 114 and 144), which the shell session owns (D59).
- Legacy e2e (`PW_PORT=8777 yarn test:e2e`): 481 pass, 0 fail.
- App e2e (`APP_PW_PORT=5203 yarn test:app-e2e`): 646 pass, 16 fail. Fourteen `viz-foundation` items failed because their spec changed during the run, so a rerun of that file is needed. Two sweep items (`u8-2-1` and `u8-2-2`, `#theory-h` not found) are open and need a single-worker rerun (D40).
- Focused See-it check on `#/u9-3-2` and `#/u9-2-2`: Next worked from step 1 to the last step, with no hook error.

Per-task counts in the ledgers (the last recorded for each unit): Unit 8 at its T11b review had 1142 vitest tests and 381 node tests. Unit 9 at its T11b review had 970 vitest tests and 362 node tests. Unit 9's golden pins (T3) are 14 tests in `tests/core/u9-golden.test.js`. The Unit 8 shared pieces (task T5, including OutcomeTable) passed 48 of 48 tests.

Open items, also listed in `DESIGN.md` 11.1:
- The two `u8` sweep items and the `viz-foundation` rerun above.
- The three failing `shell.test.jsx` tests, for the shell session.
- The superscript helper, duplicated in `u9-2-2.js` and `u9-3-2.js` after a denied shared edit (D56).
- The `use no memo` build warning.

## Visualisation stack (2026-12-17)

The subject figures now use three libraries besides xyflow, under the plan `.claude/plans/subject-visualisation-stack.plan.md` (option B delivered as C first). Packages: `motion` 15 (lazy, `LazyMotion` in `app/src/figures/motion.js`), `konva` and `react-konva` (tree-shaken, `app/src/figures/canvas/`), `three` pinned at `^0.182.0` and `@react-three/fiber` 9.8.2 (`app/src/figures/three/`). Pilot figures: u2-5-1 Intuition 3D view, u3-1-2 See it loss plot and its 13-step See it, u4-2-5 weight bars and u4-2-1 Blend strip (motion). 3D is drag-or-keyboard only; the 3D view for u4-2-1 is rejected (D68).

Docs: `DECISIONS.md` D67 to D77; `DESIGN.md` R110 to R114 (R110 reverses R35), the 7.3 rows for Rotate3D, Konva2D and the bar strips, the Section 5 Tooling note, and the 11.1 items; new `docs/features/three-figures.md`; `figures-and-flow.md`, `testing-and-guards.md`, `shell-and-navigation.md` and `subject-page-sections.md` updated; `CLAUDE.md`, `README.md` and `docs/PROJECT_FLOW.md` updated.

Open items, also listed in `DESIGN.md` 11.1: a screen-reader, touch, real-GPU, Windows High Contrast and 400% zoom pass; the `three` revert to `^0.187` once fiber uses `Timer`; the Flow chunk pulled in by `net/layers.jsx` (pre-existing); the Flow motion upgrade; the untracked visualisation files, to commit together.

Follow-up, same day (2026-12-17):
- Blend strips on u4-2-1 and u4-2-2 (`u4-2-2-mix.jsx`, D79, R116). u4-2-2 is a copy of the 4.2.1 strip with a second foot row: the paper sum (weights rounded to 4 dp) and the exact sum. The two are never made equal.
- Pixel checks in `tests/app-e2e/viz-foundation.spec.js` (24 tests): 3D ink in dark and light, and recolour after a theme flip; the Konva accent dot drawn at Step 10 and moved at Step 11. Closes the "No pixel check" row in `DESIGN.md` 11.1.
- Shell test fix: the three unmigrated-fallback tests in `app/src/shell/shell.test.jsx` delete `registry["u9-1-1"]` and `unitMaps.u9` in `beforeEach` and restore them in `afterEach`.
- Licence: the fiber line is closed. `THIRD-PARTY-LICENSES.md` reads "Copyright (c) 2019-2025 Poimandres" (MIT), taken from the upstream LICENSE at v9.8.2.
- Motion dev notice, checked in `node_modules/motion-dom/dist/es/render/VisualElement.mjs`: `warnOnce` runs when `process.env.NODE_ENV !== "production"`, and it fires whenever `shouldReduceMotion` is true, which includes `reducedMotion: "always"`. Dev only; production is silent.
- Clock: `@react-three/fiber` 9.8.2 dist builds call `new THREE.Clock()` and never `Timer`. The deprecation ("Clock has been deprecated. Please use Timer instead") is in the three r183 migration guide, as cited for this entry; the guide was not re-fetched. No fiber release is confirmed to use `Timer`. A v10 beta is reported and not checked.
- Full `yarn test:app-e2e` passed twice, 672 each, with `viz-foundation.spec.js` at 24 tests. Isolated flakes seen by another session during concurrent builds were not reproduced.
- Open: the u4-2-2 strip at 320px (bars stack under the table) and the contrast of its bars on `--surface-2` in both themes, both unmeasured in a browser.

## Legacy cutover (2026-12-17)

The old plain-JavaScript site is removed from the working tree, and the React app is the only site. Record: `docs/superpowers/plans/cutover-report.md`; decision: `DECISIONS.md` D84. Branch react-migration, uncommitted (the user commits).

- Removed: the old site's root files (`index.html`, `css/`, `vite-legacy-plugin.js`, `scripts/serve-static.mjs`, `playwright.config.js`), `js/app.js`, `js/pages/`, `js/modules/`, `tests/e2e/` and `tests/lib/e2e.js`. Of `js/ui/` (18 files) only `format.js` and `progress.js` remain. Per-unit figure, check and kit files, the unit barrels, the focus helper files, and `app/src/pages/NotMigrated.jsx` are gone too.
- Moved: the two preprocessing modules to `js/shared/preprocessing-data.js` and `preprocessing-calc.js` (six app subject modules, two app tests and `tests/core/u7-golden.test.js` repointed); `tests/ui/stackqquad.test.js` to `tests/content/`.
- Rewritten: `tests/content/wording.test.js` (new) replaces the rendered wording check of the deleted `pedagogy.spec.js`; `mathtext-core.test.js` gained the splitMath and speakTex cases; `imports.test.js` has a `js/ui` allow-list test. An unknown or unmigrated subject now renders `NotFound`, and `shell.test.jsx` and `navigation.spec.js` assert that. `package.json` lost `test:e2e`; `vite.config.js` lost the legacy plugin.
- Counts (from the cutover report): `yarn build` passes with no `dist/legacy`. `node --test "tests/**/*.test.js"`: 2457 tests, 2454 pass, 0 fail, 1 skipped, 2 todo. `yarn test:bundle`: 20 tests, 19 pass, 1 skipped, 0 fail. `yarn test:vitest`: 312 files, 11330 pass, 2 expected fail, 0 fail, in the last full run. `yarn test:app-e2e --workers=1` on port 5205: 672 passed.
- Open: a green `yarn test` needs the other session's uncommitted edits to settle. Later vitest runs failed in `u1-2-3-figures.test.jsx`, `subject.test.jsx` (W4 and W4b), `u4-2-1-mix.test.jsx`, and two load-sensitive 5 s timeouts (`topicquiz`, `u1-4-2-figures`). None imports deleted code. `TopicQuiz.jsx` still shows "Questions for this subject are not on the new site yet." (DESIGN.md 11.1).
- Docs updated to match: `CLAUDE.md`, `README.md`, `docs/PROJECT_FLOW.md`, `docs/features/` (testing, shell, registry, check and exam, subject sections, exam focus), `DESIGN.md` (intro, R104 note, the "not migrated" copy, 11.1). `DECISIONS.md` and this file were appended to, not rewritten.
