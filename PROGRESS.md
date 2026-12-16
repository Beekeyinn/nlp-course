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
