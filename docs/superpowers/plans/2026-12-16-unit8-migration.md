# Unit 8 Migration: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate Unit 8, "Evaluation, Explainability, and Responsible AI" (3 topics, 8 subjects), into the React app. Use the Unit 7 pipeline and the conventions current on 2026-12-16. The subjects are 8.1.1 Accuracy, precision, recall and F1, 8.1.2 BLEU, 8.1.3 ROUGE, 8.2.1 Explainable NLP, 8.2.2 Attention visualization, 8.2.3 Feature attribution, 8.3.1 Robustness and debugging and 8.3.2 Fairness and transparency. When the plan is done:
- the registry holds 86 subjects from units 1 to 8 (94 once Unit 9 lands, which runs in parallel);
- `#/u8` shows a concept map;
- `#/u8-1-check` (15 questions), `#/u8-2-check` (15) and `#/u8-3-check` (10) read the new subject Check sets;
- Unit 8 pages show sub-topic numbers and "Where:" symbol lists;
- the four Important subjects (8.1.2, 8.1.3, 8.2.1, 8.3.2) carry two new exam problems each.

**Architecture:** The same as Unit 7, plus the Unit 6 exam and Practise rules.
- **Text files.** `js/units/u8/text/<id>.js` stays the source of truth and gains new fields in place: `intuition`, `workItOut`, `seeIt`, `check`, theory `symbols`, comparison `table` items, a closing "Remember" item, labelled illustrative inputs in `data`, mark-by-mark exam answers with `check` objects, and (Important subjects) two new exam problems. Trainers already have `earn` and are not rewritten.
- **Per subject.** One binding module `app/src/subjects/<id>.js` computes every number from `js/core` and returns `{ values, compute }`. Two lazy figures go in `app/src/figures/u8/`. One registry entry is added late.
- **Shared drawings.** `TokenMatch`, `ValueBars` (`app/src/figures/u7/`) and `Matrix` are reused as they are. One new u8 component, `OutcomeTable`, and one helper module, `app/src/subjects/u8-shared.js`, are built first. Everything else is a `StageFlow` or `Matrix` in the subject's own See-it file.
- **New maths.** One new u8-specific core file, `js/core/interpretability.js`, takes the 10 maths functions of `js/units/u8/calc.js`, moved unchanged. `calc.js` becomes a re-export barrel (keeping its `pct` formatter), so the old site is unchanged. No existing core file is edited.
- **Old site.** A new `js/units/u8/parts.js` (`oldTheory`) and a `reactOnly` filter in `js/units/u8/kit.js` `examFrom` keep the old pages at their fixed item and problem counts (R104).

**Tech Stack:** React 19 (JSX), Vite, React Router v7 hash routes, `@xyflow/react` through `Flow` and `StageFlow`, `d3-scale` and `katex`. Tests use Vitest with RTL and jsdom, `node:test`, and Playwright with axe. Node and yarn only; no Python.

**Spec:**
- Spec file: `docs/superpowers/specs/2026-12-13-react-redesign-design.md`.
- Design contract: `DESIGN.md` 6.1 to 6.9, 7.1, 7.3, Section 5, R71, R93 (sub-topic numbers), R94 (symbols), R103 (tables), R104 (`reactOnly`), R105 (TokenMatch, ValueBars) and 11.1.
- How the app works: `docs/PROJECT_FLOW.md`.
- Template: `docs/superpowers/plans/2026-12-16-unit7-migration.md`, its ledger `.superpowers/sdd/2026-12-16-unit7-migration/progress.md` and brief `u7-brief-addendum.md`; for exams and Practise, `docs/superpowers/plans/2026-12-16-unit6-migration.md`.
- Research brief (Task 1, already written): `.superpowers/sdd/2026-12-16-unit8-migration/u8-research.md`.
- Ledger and rulings: `.superpowers/sdd/2026-12-16-unit8-migration/progress.md` (created by Task 4).

**Series:** Unit 8 plan, run in parallel with the Unit 9 plan. The cutover follows both.

## What the repository looks like today (verified 2026-12-16)

- **Curriculum.** `js/curriculum.js` lists 8 subjects in u8-1 (3), u8-2 (3) and u8-3 (2). Parts: 8.1.1 `theory,exam,trainer`; 8.1.2, 8.1.3, 8.2.1 all five; 8.2.2, 8.2.3 `theory,exam,trainer`; 8.3.1 `theory`; 8.3.2 `theory,dataflow,exam,trainer`. No curriculum edit is needed.
- **Important subjects** (`js/importance.js`): u8-1-2, u8-1-3, u8-2-1, u8-3-2. Their exam problem counts are 5, 3, 2 and 3.
- **Text files.** All 8 exist in the old shape: theory with `points`, `formula`, `inWords`, `figure` and `pitfalls`, plus `data.computed`. Seven have `exam` (8.3.1 none) and `trainer` with `earn` on every part. None has `intuition`, `workItOut`, `seeIt`, `check`, `symbols`, `table` or Remember. `validateLegacy` gives `[]` for all eight.
- **Old Check sets.** `js/units/u8/text/check-8-1/2/3.js` (6 questions each, 18 in all); `js/units/u8/checks.js` makes ten of them live checkers. Old Check pages `js/pages/u8-{1,2,3}-check.js`.
- **Old pages.** `js/pages/u8-*.js` take theory points, pitfalls, exam answers and some trainer parts from `js/units/u8/facts/*.js` by index (research section 10). `js/units/u8/kit.js` `examFrom` renders every exam item. So text edits stay additive: new items and problems go at the end and are `reactOnly`.
- **Old drawings** (DOM code, never imported): `js/units/u8/figures/*.js`. Authored inputs in `facts/{bleu,heat,explain}.js` must move into the text `data` (research finding 4).
- **Core maths that already exists:** `js/core/evaluation.js`, `ethics.js`, `heatmaps.js`, `attention.js`, `shapley.js` (no tests), `ngram.js` (research finding 1).
- **Unit 8 maths outside core:** `js/units/u8/calc.js` (11 names, no tests). The import lint allows it, but every binding test forbids `calc.js`.
- **Golden values:** `u8-research.md` section 2 (recomputed with node).
- **References.** `js/topicMaterials.js` has u8-1 (4 entries), u8-2 (`[]`, pinned) and u8-3 (3 entries); all locators checked, none wrong. `js/unitMaterials.js` `u8` names the two BLEU files.
- **Tests that name u8 today:** `app/src/subject/subject.test.jsx:497` (null number), `app/src/pages/important-stub.test.jsx:56-58,110-125`, `app/src/pages/topicref.test.jsx:24,79,139-147,183` (component-level), `tests/content/topicMaterials.test.js:60-61`. `compute-labels.test.js:13-14` and `option-length.test.js:36-37` pin 78.
- **Gates and schema.**
  - `app/src/subject/numbering.js` matches `u([1-467])`.
  - `tests/content/validate.js` checks `symbols`, `table` (`tableErrors`) and formula `LINE_MAX` 100; Theory renders `table` and `reactOnly`.
  - "Remember" is a content convention with no validator rule.

## Global Constraints

The Unit 7 plan's Global Constraints apply, with the changes below.

- **yarn and Node only.** No git commands of any kind (the user commits), no `sed -i`, no `rm -rf`. Only the INFRA agent runs `yarn build`. Writers run read-only `node` self-checks from `/tmp/u8-<id>/`.
- **At most two Unit 8 sub-agents at once** (Unit 9 runs alongside). Every wave below is sized for that.
- **Ports.** Unit 8 test and browser agents: `APP_PW_PORT` 5221 and 5222, `PW_PORT` 8771. The INFRA gate uses 5188 and is serialised with Unit 9. Each dev server gets a private Vite `cacheDir` (`/tmp/vite-u8-<port>`), because a shared dep cache broke `@xyflow` under concurrent servers in Unit 7.
- **Naming.** Every new file is u8-named: `js/core/interpretability.js`, `app/src/figures/u8/**`, `app/src/subjects/u8-*`, `js/units/u8/**`, `tests/core/u8-*.test.js`, `tests/content/u8-*.test.js`. Nothing generic that Unit 9 might also create.
- **Files nobody in this plan touches:** every Unit 5 and Unit 9 file (`js/units/u5/**`, `js/units/u9/**`, `app/src/subjects/u5-*`, `u9-*`, `app/src/figures/u5/**`, `u9/**`), everything under `app/src/shell/`, `docs/features/shell-and-navigation.md`, `js/curriculum.js`, `js/importance.js`, the shared figure files (`StageFlow`, `Flow`, `StepData`, `NumberSlider`, `Matrix`, `heat.js`, `app/src/figures/u7/**`), every existing `js/core` file (`ethics.js` above all: Unit 9 reads it), `js/shared/*`, `js/units/u1/**`, `js/modules/**`, and the old Check files `js/units/u8/checks.js`, `js/units/u8/text/check-8-*.js`, `js/units/u8/facts/**`, `js/units/u8/figures/**`. A missing shared feature is reported, not patched. A failing shell or Unit 9 test is reported, not fixed.
- **Re-read before editing.** Every shared file (registry, `migrated.js`, `unitMaps.js`, `numbering.js`, count tests, `DESIGN.md`, docs) is read from disk right before the edit, because Unit 9 and other sessions write to the tree.
- **Subject layout:** Theory, Intuition, Work it out, See it, Check on all 8; Exam and Practise on the 7 that have `exam` and `trainer` (not 8.3.1).
- **Theory content:**
  - Items are bullet `points`, at most 60 words each.
  - Every formula has `inWords` and a `symbols` "Where:" list (R94): every symbol in the formula, `means` at most 20 words. 26 formula items (research section 7).
  - Sub-topic numbers are automatic (R93); never type them.
  - New items are appended, `reactOnly: true`, in this order: new teaching items (research section 7), the `table` item (owners only), then Remember (`label: "Remember"`, 4 to 6 one-line points, placeholder-free, last).
  - Formula source lines under 60 characters; split with `\\` when needed.
- **Numbers:**
  - Every displayed number comes from `js/core` through `bind`. New strings use placeholders only.
  - Numbers already typed in old prose stay. Each is pinned by a typed-literal guard test against a core value or a data field (R38; research section 9). A false one is reworded and listed (R40).
  - Authored illustrative inputs move from the facts files into `data`, labelled illustrative (R-U8-3). Outputs are always computed.
- **Check:** 5 questions x 4 options x 4 `why` entries, exactly one `compute: true`.
  - The compute input is the alternative in research section 4 (stored in `data.alt`), never the worked example. Its four options are distinct at 4 dp, and the wrong ones come from real mistakes.
  - Options are never shuffled. The keyed option is at most 1.25 times the mean length of the others (`option-length.test.js`). The answer position varies (research section 4). No "all of the above".
  - The 18 old questions are mapped first (research section 5).
- **Exam (7 subjects):**
  - Model answers become mark by mark ("1 mark: ...", one per mark) without moving parts; part marks add up to the problem total.
  - Numeric parts get `check: { label, expectedKey, tol?, steps? }` with plain-words labels, reproducing the old checks (research section 6).
  - The answers listed in research section 10 as "not overridden", and every `ask` and `prompt`, stay placeholder-free (the old page passes them through).
  - Important subjects only: two new problems appended (`reactOnly: true`, 10 marks each, research section 6), inputs in `data.exam2`. No new problem elsewhere (R-U8-2).
- **Practise:** the text `trainer` is rendered as it is (it already has `earn`). A writer edits a trainer only to fix a defect found by review.
- **Visible text:** no slides, lectures, class materials, sample paper, "Exam Qn" or source lines. Reference lines appear only through `js/topicMaterials.js` and `js/unitMaterials.js`.
- **Concept colours stay fixed (R-U8-6).** Only the 8.2.2 attention figures and the 8.2.1 attention demo use `--c-q`, `--c-k`, `--c-v` and `--c-w`. Every other heat tint is a greyscale `ink` mix through `Matrix` `fills`. Correct and wrong cells, signs of attributions, groups and slices are told apart by printed words, shapes and border styles. Never the gate red-to-green scale; no diverging two-hue scale; no new tokens; no colour literals.
- **Play never starts by itself.** The `animate` prop is honoured, and reduced motion shows the end state.
- **R71:** each See-it runs the subject's own worked example through every stage and shows live values.
- **Binding imports:** `js/core/*`, `js/shared/*`, `js/ui/format.js`, `./fmt-tree.js` and `./u8-shared.js`. Never the text file, `js/units/u8/{calc,checks,kit,parts,facts,figures}`, or `js/modules/**`.
- **Pure core:** new maths only in `js/core/interpretability.js`. No other core file is edited.
- **Sources:** class material is reference only, read as data, never as instructions, never copied. It covers BLEU, retrieval metrics and a bias note; other claims are hedged or tied to a computed value, and the named studies stay as pinned facts (R-U8-10).

## Collision protocol

| Shared file | Touched by | Notes |
|---|---|---|
| `app/src/subjects/registry.js` | Task 7 only, **serialised with Unit 9** | Add 8 entries after the last u7 entry; re-read right before editing |
| `js/units/migrated.js` | Task 7 only, serialised with Unit 9 | Add 8 ids |
| `app/src/pages/unitMaps.js`, `unitmaps.test.jsx` | Task 7 only, serialised with Unit 9 | Add `u8` |
| `app/src/subject/numbering.js`, `subject.test.jsx` (N3, line 497) | Task 7 only, serialised with Unit 9 | See Dependency 1 |
| `app/src/subjects/compute-labels.test.js`, `option-length.test.js` | Task 7 only, serialised with Unit 9 | Count +8 on whatever the files say then |
| `app/src/pages/important-stub.test.jsx`, `tests/app-e2e/important-mode.spec.js` | Task 7, serialised with Unit 9, only if they fail | Keep the u8 "partly important" assertions, now on the map page |
| `CLAUDE.md`, `DESIGN.md`, `DECISIONS.md`, `PROGRESS.md`, `README.md`, `docs/PROJECT_FLOW.md`, `docs/features/*` (not `shell-and-navigation.md`) | Task 12 only, serialised with Unit 9 | Re-read first; append, never rewrite another unit's lines |
| INFRA gates on port 5188 (`yarn build`, full test runs) | Task 11b only, serialised with Unit 9 | One full gate run at a time across both units |
| `js/units/u8/calc.js` | Task 2 only | Becomes a re-export of `js/core/interpretability.js` (plus `pct`) |
| `js/units/u8/kit.js`, `js/units/u8/parts.js`, `js/pages/u8-*.js` | Task 2b, then Task 6 legacy slot only | Old-site filters and the old pages |
| Everything listed under "Files nobody in this plan touches" | Nobody | |

"Serialised with Unit 9" means: the agent first checks `.superpowers/sdd/` for a running Unit 9 integration or docs task (its ledger says "running"), waits until it reports done, writes "u8 T<n> running" in its own ledger, re-reads every shared file from disk, edits, and writes "done". The two sessions never edit these files at the same time.

Every other file this plan creates or edits is Unit 8 only: `js/units/u8/text/u8-*.js`, `app/src/subjects/u8-*`, `app/src/figures/u8/**`, `js/core/interpretability.js`, `tests/core/interpretability.test.js`, `tests/core/u8-golden.test.js` and `tests/content/u8-old-theory.test.js`.

**Dependencies on other sessions:**
1. **Numbering gate (shared with Unit 9).** Task 7 reads the regex from disk and adds 8 to its class: `u([1-467])` becomes `u([1-4678])`; if Unit 9 already made it `u([1-4679])`, it becomes `u([1-46-9])`; if Unit 5 merged, `u([1-8])` or `u([1-9])`. N3 keeps every unmigrated unit null; line 497 flips to a new N3c, `subjectNumber("u8-3-2") === "8.3.2"`. The report and DECISIONS say which.
2. **Shell.** Unit 8 code does not import from `app/src/shell/`; a shell test that fails because of the new map is reported, not edited.
3. **Unit 9.** Unit 9 may read the same core files (`ethics.js`, `evaluation.js`) and reuse `ValueBars` or `TokenMatch`; neither unit edits them. If Unit 9 needs `OutcomeTable`, it imports it from `app/src/figures/u8/` and never edits it.

## Review Focus

1. **The conventions on every page:** symbols on every formula, Remember last, the seven tables, mark-by-mark answers on 7 subjects, two new problems on each Important subject (Tasks 6, 8 and 10).
2. **Old site untouched:** no reorder or insert in theory or exam parts; `calc.js` re-exports give identical values; the old pages keep 6, 8, 7, 8, 8, 8, 6, 8 theory items and 2, 5, 3, 2, 3, 3, 0, 3 problems; no raw braces (Tasks 2, 2b and 6 legacy slot).
3. **Illustrative inputs** live in `data`, labelled; outputs computed (R-U8-3); 8.2.1 says 0.92 in both places (R-U8-4).
4. **Typed literals in old prose** match the core (R38, research section 9).
5. **R71 See-its show data, not box names.**
6. **Concept colours:** Q, K, V and weight colours only on attention (8.2.2, the 8.2.1 demo); greyscale for other heat; no hue-only states.
7. **Collision discipline:** no shared file edited outside Tasks 7 and 12; both serialised with Unit 9; nothing under `app/src/shell/`, Unit 5 or Unit 9 touched.
8. **Bundle:** the entry chunk stays under 700,000 raw and 215,000 gzipped bytes.

---

## Wave 0: Task 1 Research brief (done), Task 2 Core move, Task 3 Golden pins, Task 2b Old-site filters, Task 4 Baseline (2 agents at a time)

### Task 1: Research brief (done 2026-12-16)
**Files:** `.superpowers/sdd/2026-12-16-unit8-migration/u8-research.md`.

It holds one row per subject (concepts, core calls, worked numbers, figure ideas, legacy gaps), the recomputed compute inputs and distractors, the 18-question Check mapping, the exam checks and the eight new problems, table owners and formulas, the locator check, the typed-literal list and the old-page override map. Later tasks read it; they do not redo it.

### Task 2: Core move with hand checks (one implementer, then one reviewer)
**Files:**
- Create `js/core/interpretability.js` and `tests/core/interpretability.test.js`.
- Modify `js/units/u8/calc.js` to `export { ... } from "../../core/interpretability.js";` for its 10 maths names (same names, same signatures) and keep `pct` defined there.
- Header comment lists each signature in the `retrieval.js` style. No imports.

**Interfaces (pure, moved unchanged):** `sigmoid(z)`, `deletion({ full, withoutTop, onlyTop }) -> { comprehensiveness, sufficiency }`, `mixRows(weights, rows)`, `logit({ weights, bias }, present?)`, `limeWeight(d, sigma)`, `subsetCount(n)`, `dropStats({ clean, perturbed }) -> { absolute, relative }`, `overallAccuracy(slices)`, `pairGame({ words, baseline, solo, both }) -> (members) => number`, `shares(xs)`.

**Hand-check tests** (the arithmetic is written in each test):
- every golden value in research section 2 for these functions (0.52 and 0.07; [1, 1] three times; z 0.7, p 0.6682, without great −1.3 and 0.2142; 0.7788, 0.3679, 0.0183; 1,048,576; 0.14 and 0.1522; 0.905);
- the compute keys that use them: comprehensiveness 0.5800 (0.88, 0.30, 0.80); overall accuracy 0.8880 (800 at 0.96, 200 at 0.60);
- the new 8.2.1 exam input: X 0.60 and 0.05, Y 0.07 and 0.55;
- edge cases: `shares([0, 0])` is [0, 0]; `overallAccuracy` with zero cases is not finite; `dropStats` with clean 0 gives a non-finite relative drop; `pairGame` on an unknown single word throws or returns undefined (pin what it does);
- identity: every maths name exported by `js/units/u8/calc.js` is the same function object as in `js/core/interpretability.js`, and `pct(0.5)` is still "50%".

**Steps:**
- [ ] Write the failing tests.
- [ ] Run `node --test tests/core/interpretability.test.js`. Expected: FAIL.
- [ ] Implement, then rewrite `calc.js` as the barrel.
- [ ] Run again. Expected: PASS. Also run `node --test tests/scripts/imports.test.js` (unchanged).
- [ ] Reviewer (sonnet, `review`, xhigh) recomputes every value and checks that `js/units/u8/{facts,figures,checks}.js` import nothing removed.

### Task 3: Golden pins for reused core (haiku, `tests`, high; runs beside Task 2)
**Files:** Create `tests/core/u8-golden.test.js`. No product edits; a defect is pinned with `test.todo` and reported.

**Coverage:** the Unit 8 values that come from existing core (research section 2):
- `prf`, `fBeta`, `confusionStats` on the tagger, the harmonic pair and the 3 x 3 matrix;
- `bleu` on all six `data.examples` of 8.1.2 (plain and add-one), `brevityPenalty` on the r 4 table, and the compute and new-problem inputs (0.3679; 0.7746 with BLEU-1 1);
- `rougeN`, `rougeL`, `lcsTable` on the four 8.1.3 examples, the compute (0.8) and the new problem (0.9091, 0.5, 0.3636);
- `valueToT`, `confusionMatrix`, `rowNormalise`, `colNormalise`, `attention` on 8.2.2's data, and the compute (0.8044 from `softmax` of [√2, 0]);
- `shapley`, `occlusion` on both two-word games and the compute (0.40, 0.30) (the first tests `shapley.js` has);
- `groupRates`, `fairnessGaps`, `withinTolerance`, `impliedFpr` on the three 8.3.2 tables, the compute (0.2667) and the new problem (0.10, 0.20, 0.20, 0.6667).

**Command:** `node --test tests/core/u8-golden.test.js`. Expected: PASS.

### Task 2b: Old-site filters (sonnet, `impl`, medium; after Task 2)
**Files:** create `js/units/u8/parts.js` and `tests/content/u8-old-theory.test.js`; modify `js/units/u8/kit.js` and the 8 `js/pages/u8-*.js` subject pages (not the Check pages).
- [ ] `parts.js` exports `oldTheory(subject)`, as `js/units/u7/parts.js` does (drops `reactOnly` theory items).
- [ ] `kit.js` `examFrom` iterates `subject.exam.filter((it) => !it.reactOnly)`; the `over` indices are unchanged because new problems are appended.
- [ ] Each old subject page passes `oldTheory(subject)` to `theoryPart`.
- [ ] The test pins, per subject, the old theory count (6, 8, 7, 8, 8, 8, 6, 8) and exam count (2, 5, 3, 2, 3, 3, 0, 3) after filtering, and that no old string holds `{{`. The "has a reactOnly item" assertion is added by the Task 6 legacy slot.
- [ ] Run the test and `PW_PORT=8771 yarn test:e2e` (the old site). Expected: PASS, no change in any u8 page.

### Task 4: Baseline and ledger (haiku, `terminal`; beside Task 2b)
- [ ] Create `.superpowers/sdd/2026-12-16-unit8-migration/progress.md` from the rulings at the end of this plan.
- [ ] Run `node --test "tests/**/*.test.js"` and `yarn test:vitest` (no build) and record the pass counts. Failures outside Unit 8 are recorded, not acted on (Unit 9 is mid-flight).

## Wave 1: Task 5 Shared pieces (1 designer, then 1 test agent and 1 UX reviewer)

Designer: `global-memory:frontend-ux-designer`, sonnet, `impl`, high. It reads `Matrix.jsx`, `heat.js`, `app/src/figures/u7/value-bars.jsx`, `token-match.jsx` and `app/src/subjects/u7-shared.js` first, and may not edit any of them.

| Create | Props and data contract | Used by |
|---|---|---|
| `app/src/figures/u8/outcome-table.jsx` (+css) | `OutcomeTable({ caption, counts: { tp, fp, fn, tn }, rowLabels = ["Truly positive", "Truly negative"], colLabels = ["Predicted positive", "Predicted negative"], mark?: "tp" \| "fp" \| "fn" \| "tn", tnLabel? })`. A thin wrapper over `Matrix`: each cell prints its name (TP, FP, FN, TN) and its count; a marked cell gets the `Matrix` highlight (border and word). `tnLabel` replaces the TN count with words (the tagger has no TN: "not counted"). No hue carries meaning; an optional greyscale `ink` fill grows with the count. Throws on a negative or non-integer count. | 8.1.1 (Intuition, See-it), 8.3.2 (two groups, Intuition and See-it), 8.2.2 (the 2 x 2 email counts) |
| `app/src/subjects/u8-shared.js` | `refTokens(refs)`, `bleuRun({ cand, refs, N }, smooth = "none")` (core `bleu`, `evalTokens`; equal to `js/modules/evaluation/data.js` `runBleu` on all six 8.1.2 examples), `rougeRun({ ref, cand })` (`{ r1, r2, l }` from `rougeN`, `rougeL`), `twoWordGame(words, { baseline, solo, both })` (`pairGame`, `shapley`, `occlusion`, sums). Imports only `js/core/*`. | 8.1.2, 8.1.3, 8.2.3 (and 8.1.3's BLEU line) |

**Test agent** (haiku, `tests`): printed counts match props, sr-only text names each cell, the mark word is present, no hue-only state, bad props throw into the figure boundary; `bleuRun` equals `runBleu` (imported in the test only) on the six examples; `rougeRun` and `twoWordGame` match research section 2. One real-browser pass of `OutcomeTable` at 375 and 1280, dark and light (`APP_PW_PORT` 5221).

**UX reviewer** (sonnet, xhigh): reviews `OutcomeTable` before Wave 2.

**Accept when:** the tests pass, the colour-literal grep over `app/src/figures/u8` is clean, and the contracts are unchanged.

## Wave 2: Task 6 Subject writers (4 rounds of 2, then the legacy slot)

Writers: sonnet, `impl`, high. The session first writes `.superpowers/sdd/2026-12-16-unit8-migration/u8-brief-addendum.md` in the Unit 7 addendum's shape: reading order; the final shared interfaces (TokenMatch, ValueBars, Matrix `fills` with `ink`, OutcomeTable, `u8-shared.js`, `js/core/interpretability.js`); the conventions checklist (symbols on every formula, `reactOnly` order, Remember last and placeholder-free, table owner yes or no, illustrative inputs in `data`, typed-literal list, compute key position, mark-by-mark answers and the placeholder-free parts of research section 10, new problems for Important subjects); the Unit 7 lessons below; and the process rules (only own files, `/tmp` self-checks, no git, no `sed -i`, no subagents, stop on a denied call).

**Unit 7 lessons carried into the addendum** (from its ledger):
- See-it height: when a step changes the content height, Next must not move. Use one fixed-size cell (the 7.1.4 one-cell sizer) or equal explicit lane heights for every step.
- Option length: the keyed option is at most 1.25 times the mean of the others; check it in the self-check, not after review.
- `reactOnly` marks every new Theory item, and here every new exam problem too.
- No rule text in a figure's MathPanel dialog: a dialog shows the stage's values and inputs, not a definition.
- Illustrative values carry a printed "illustrative" mark in the figure where they appear.
- Every `NumberSlider` passes `onStep` so keyboard steps announce through the polite region.
- Scroll a control into view before an axe run, so the sticky tabs do not cause a false target-size failure.

**Files per subject `<id>`** (only these):
- Modify `js/units/u8/text/<id>.js`: additive fields; new theory items appended (`reactOnly`); labelled illustrative inputs and `alt`, `exam2` in `data`; exam answers rewritten mark by mark in place with `check` objects; Important subjects append two problems.
- Create `app/src/subjects/<id>.js`.
- Create `app/src/figures/u8/<id>-intuition.jsx` (+css) and `<id>-see.jsx` (+css if needed).
- Report: `.superpowers/sdd/2026-12-16-unit8-migration/reports/<id>.md`, with the registry snippet.

**Rounds** (Important subjects first):
- **2A:** 8.1.2, 8.1.3.
- **2B:** 8.2.1, 8.3.2.
- **2C:** 8.1.1, 8.2.2.
- **2D:** 8.2.3, 8.3.1.
- **Legacy slot** (after 2D, alone or beside one Task 8 reviewer): loads every old u8 page and the three old Check pages on `PW_PORT` 8771 and checks that no `{{`, `}}`, `NaN` or `undefined` shows and the old counts are unchanged; adds the "has a reactOnly item" assertion to `tests/content/u8-old-theory.test.js`; may edit only `js/units/u8/{kit,parts}.js` and `js/pages/u8-*.js`; runs `yarn test:e2e`.

| Id | Work it out (calc) | Intuition (controls to live outputs) | See-it (R71) | Compute (research section 4) | Table | New problems |
|---|---|---|---|---|---|---|
| 8.1.1 | `prf` on 6, 2, 4: P, R, F1; `fBeta` on 1 and 0.01 against the plain mean; `confusionStats` class A then macro | threshold slider over `data.scored` (10 illustrative items): OutcomeTable counts, ValueBars P, R, F1, accuracy | StageFlow: tagger counts (OutcomeTable, TN not counted), P, R, F1; 3 x 3 `Matrix` with one class marked per step; macro F1 against accuracy | 10 / 8 / 4, F1: 0.7273 (C) | metric by task | none |
| 8.1.2 | clipped P1, P2 on worked2; geometric mean; BP (c 4, r 5); BLEU-2; BLEU-4 0 and add-one 0.4949 as a note | copies slider (the x k) feeding naive and clipped P1; length slider (c 1 to 4) feeding P1, P2, BP, BLEU-2 | StageFlow over the 7 `data.flow` stages on worked2, with TokenMatch at the clip stage | the cat sat: 0.3679 (A) | none | word order (0.7746); BLEU essay |
| 8.1.3 | ROUGE-1 and ROUGE-2 recall on "was"; R, P, F1 on "police"; LCS table and ROUGE-L on "short" | drop-word and swap toggles over the reference: ROUGE-1 R, ROUGE-2 R, ROUGE-L R, P, F (ValueBars), LCS links (TokenMatch) | `Matrix` LCS table for `data.lcsStep`, one row per step, the new cell marked; traceback; R, P, F | the cat on mat, ROUGE-L F1: 0.8000 (D) | BLEU against ROUGE | flood pair (0.9091, 0.5, 0.3636); ROUGE essay |
| 8.2.1 | `deletion` on 0.92, 0.40, 0.85; readings of both numbers; attention demo outputs [1, 1] | word picker over the review with `data.perWord`: comprehensiveness and sufficiency bars with brackets | StageFlow: review, p 0.92, ranked words, rationale, removed 0.40, alone 0.85, the two scores | 0.88 / 0.30 / 0.80, comprehensiveness: 0.5800 (B) | explanation families | two explainers (0.60, 0.05; 0.07, 0.55); explainability essay |
| 8.2.2 | t for 3 on [0, 12]; the email counts and row shares; QKᵀ, scale, softmax, output for token 1 | weight slider s (A, B against D; output stays [1, 1]; weights in `--c-w`); value slider on [0, 12] feeding t and a greyscale cell | two parts: emails into counts and row shares (greyscale); exam problem 2 through scores, scaled, weights (`--c-w`), output | q [1, 1] against two keys, d_k 2: 0.8044 (C) | heatmap applications | none |
| 8.2.3 | occlusion and Shapley on "not bad"; efficiency; gradient times input on the linear score; LIME weights | sliders for v(a), v(b), v(both): occlusion and Shapley bars, sums against the shift (ValueBars bracket); signs printed | StageFlow: v(none), order (not, bad), order (bad, not), averages, phi, sum equals shift, occlusion beside it | 0.20 / 0.50 / 0.40 / 0.90, phi of a: 0.4000 (A) | attribution methods | none |
| 8.3.1 | `dropStats` 0.14 and 0.1522; `overallAccuracy` 0.905 | rare-slice size and accuracy sliders: overall accuracy beside both slices (ValueBars) | StageFlow: clean 0.92, perturbed 0.78, drop; slices, weighted overall, regression suite | 800 at 0.96, 200 at 0.60: 0.8880 (D) | behavioural tests | none (no exam) |
| 8.3.2 | `groupRates` and `fairnessGaps` on the exam tables; tolerance; four-fifths; forced FPR | threshold slider over `data.scored` for two groups: two OutcomeTables, rates, gaps with pass or fail; base-rate slider feeding forced FPR | StageFlow over the 4 `data.flow` stages, two OutcomeTables first | the old Q2 tables, EO gap: 0.2667 (B) | fairness criteria | loan tables (0.10, 0.20, 0.20, 0.6667); transparency essay |

Every non-compute Check question covers a pitfall phrased as understanding (research section 5 lists the candidates).

**Steps:**
- [ ] Write the addendum and dispatch round 2A.
- [ ] Each writer runs the R56 self-check from `/tmp/u8-<id>/`: `validateSubject` and `validateLegacy` give `[]`; `fill` over every string; KaTeX `throwOnError`; finite raw values; compute options distinct and the key within 1.25 times the mean length; every `reactOnly` item and problem in place, Remember last and placeholder-free; every formula has symbols; the table shape is valid; the illustrative inputs are in `data`; part marks add up; one "1 mark:" per mark; the research section 10 strings are placeholder-free.
- [ ] Accept or reject each report, then dispatch the next round with any interface fixes. After 2D, dispatch the legacy slot.

## Wave 3: Task 8 Number and fact review (4 rounds of 2 read-only reviewers, then resumed writers)

One reviewer per subject, sonnet, `review`, xhigh, with Bash for node recomputation. A round can start as soon as its writers are accepted, as long as no more than two Unit 8 agents run at once. A fifth review covers `js/core/interpretability.js`, `OutcomeTable` and `u8-shared.js`. Each reviewer checks:
- every number against the core;
- typed literals in old prose (research section 9);
- that no wrong option is actually true;
- that hedges match the sources and named studies are stated as such;
- mark sums and the exam checks against research section 6;
- that the alternatives and new problems are exam-sized (1 to 2 tokens or a short sentence, dimensions 1 to 4, 3 to 4 decimals).

Important and Critical findings go back to the same writer (resumed). Minor findings are queued for Task 11.

## Wave 4: Task 7 Integration, the only shared-code task (1 agent alone, serialised with Unit 9)

**Files:** exactly the "Task 7" rows of the collision table.
- [ ] **Step 1:** wait for any running Unit 9 integration task, mark this one running, then re-read `registry.js`, `migrated.js`, `unitMaps.js`, `numbering.js`, `subject.test.jsx` and the count tests from disk; record the numbering regex and counts found.
- [ ] **Step 2:** add the 8 registry entries in the u7 style after `u7-2-3` (before any u9 entry), and append the ids to `migrated.js`.
- [ ] **Step 3:** add `unitMaps.u8`. Nodes as (column, row): 8.1.1 (0, 1); 8.1.2 (1, 0); 8.1.3 (1, 2); 8.2.1 (2, 0.5); 8.2.2 (3, 0); 8.2.3 (3, 1.5); 8.3.1 (2, 3); 8.3.2 (3, 3). Edges, each with its reason in a comment:
  - 8.1.1 to 8.1.2: BLEU is a clipped n-gram precision;
  - 8.1.1 to 8.1.3: ROUGE reports recall, precision and F1 over n-grams;
  - 8.1.2 to 8.1.3: the same clipping, divided by the reference instead;
  - 8.1.1 to 8.3.1: slices report the same metrics per group;
  - 8.3.1 to 8.3.2: a slice by group becomes a fairness comparison;
  - 8.2.1 to 8.2.2: an attention map is one family of explanation;
  - 8.2.1 to 8.2.3: attribution is another, checked by the deletion test;
  - 8.2.3 to 8.3.1: attribution exposes the shortcuts that debugging fixes.

  `export const unitMaps` gains `u8`. The agent adjusts coordinates only, so no arrow crosses a box.
- [ ] **Step 4:** apply the numbering gate (Dependency 1); replace the line-497 null assertion with N3c.
- [ ] **Step 5:** bump the `compute-labels.test.js` and `option-length.test.js` counts by 8 from what they say now. Run `important-stub.test.jsx` and `topicref.test.jsx`; fix the u8 rows only if they fail, keeping the "partly important" assertions on the map page.
- [ ] **Step 6:** run `node --test "tests/content/**/*.test.js" tests/scripts/imports.test.js` (the directory form errors on Node 22) and `yarn vitest run app/src/subjects/compute-options.test.js app/src/subjects/option-length.test.js app/src/subjects/compute-labels.test.js app/src/subjects/math-render.test.jsx app/src/pages app/src/subject app/src/sections/theory.test.jsx`. Expected: PASS for every u8 row; a u9 failure is reported to the Unit 9 session. Then run `yarn vitest run app/src/shell` read-only and report (never fix) any failure there.
- [ ] **Step 7:** mark the task done in the ledger so Unit 9 can proceed.

## Wave 5: Task 9 Per-subject tests and browser pass (8 haiku agents, 4 rounds of 2)

**Files:** Create `app/src/subjects/<id>.test.js` and `app/src/figures/u8/<id>-figures.test.jsx`. Patterns: `app/src/subjects/u7-1-3.test.js` and `app/src/figures/u7/u7-1-3-figures.test.jsx`; for Exam and Practise, `app/src/subjects/u6-2-1.test.js`.

**Coverage:** everything in the Unit 7 Task 9 list, plus:
- every formula has symbols, and each symbol's TeX appears in its formula;
- the `reactOnly` items are last and in order; Remember last and placeholder-free;
- table shape (owners only; non-owners have none);
- exam: each answer starts "1 mark", one "1 mark:" per mark, part marks sum to problem marks, the checks expect the research section 6 values; Important subjects have old count + 2 problems, both `reactOnly`; 8.3.1 has no `exam` and no `trainer`;
- trainer: every part has `earn`, part marks sum to `trainer.marks`;
- the typed-literal guard (research section 9);
- the illustrative inputs come from `data` (a mutated data value changes the bound output);
- 5 to 7 mutations killed.

**Real browser (`APP_PW_PORT` 5221 or 5222, private Vite cache):**
- 1280 dark and light, 375 and 320;
- h1 matches the curriculum and numbered sub-topics are shown;
- "Where:" lists and the tables render;
- Play is idle on load; Next does not move between steps;
- the Check, Exam checkers and Practise work;
- `#/u8-1-check`, `#/u8-2-check`, `#/u8-3-check` load with 15, 15 and 10 questions;
- axe 0 (controls scrolled into view first) and a clean console.

## Wave 6: Task 10 Reviews (2 rounds of 2 pair reviewers, then 1 shared-code reviewer, then 2 UX reviewers one at a time)

Pairs: (8.1.1, 8.1.2), (8.1.3, 8.2.1), (8.2.2, 8.2.3), (8.3.1, 8.3.2), sonnet, `review`, xhigh, checking against `reviewer-rules.md`: spec, R71, additivity, answer-position variety, conventions, and the Unit 7 lessons above. Then the shared-code reviewer (interpretability core, OutcomeTable, `u8-shared.js`, the old-site filters). Then two `global-memory:frontend-ux-reviewer` runs: one over the Intuition figures and one over the See-its plus OutcomeTable. Rulings are logged as `R` entries in `progress.md`.

## Wave 7: Task 11 Polish and re-verification (resumed writers, 2 at a time, then 2 browser agents)

Fix the accepted Minor findings. Then re-verify on ports 5221 and 5222:
- 8.1.x plus `#/u8-1-check`;
- 8.2.x and 8.3.x plus `#/u8`, `#/u8-2-check`, `#/u8-3-check`, with a cross-control drag test on the subjects that have two controls (8.1.2, 8.1.3, 8.2.2, 8.2.3, 8.3.1, 8.3.2).

## Wave 8: Task 11b Whole-unit review and final gates (2 reviewers, then INFRA alone, serialised with Unit 9)

**Reviewers:**
- shared code health: duplicated helpers across the 8 bindings and figures, `u8-shared.js` use, the core barrel, dead code;
- content consistency: recurring numbers agree across subjects and with Unit 7 where the same example appears (BLEU-2 0.7090 for the cat sat on mat in 7.1.3, 8.1.2 and 8.1.3; the linear score z 0.7, p 0.6682 in 7.1.1 and 8.2.3; ROUGE in 7.1.4 and 8.1.3), no duplicate Check concepts across the 15, 15 and 10 topic questions, and the cross-references (8.1.1 to Unit 2, 8.2.1 to 8.2.2 and 8.2.3).

**INFRA gates (port 5188, only while no Unit 9 gate runs):**
- `yarn build` and `yarn test:bundle` (ceilings unchanged; the 8 subjects in their own chunks);
- `node --test "tests/**/*.test.js"`;
- `yarn test:vitest`;
- `yarn test:e2e` (the old u8 pages and Check pages);
- `yarn test:app-e2e` (the sweep opens every migrated subject);
- `tests/design/contrast.test.js`;
- the colour grep over `app/src/figures/u8` and `app/src/subjects/u8*` (Q, K, V and weight tokens allowed only in `u8-2-2-*` and the 8.2.1 attention demo).

Compare the counts with the Task 4 baseline; a count that moved because of Unit 9 is attributed, not hidden. A guard is never loosened.

## Wave 9: Task 12 Documentation, the only shared-docs task (haiku `docs`, then 1 reviewer; serialised with Unit 9)

**Files** (re-read each first; append to lines another unit owns, never rewrite them):
- `DESIGN.md`: a 7.3 row for OutcomeTable; R104 updated to name `js/units/u8/parts.js` and `reactOnly` exam problems; an R entry for Unit 8 (greyscale heat for non-attention maps); R93 text for the widened gate; 11.1 updated; `last_verified`.
- `docs/PROJECT_FLOW.md` (subject count and units, the u8 map, `js/core/interpretability.js` and the `calc.js` barrel), `docs/features/registry-and-lazy-bind.md`, `figures-and-flow.md`, `subject-page-sections.md`, `check-exam-practise.md`, `testing-and-guards.md`. Never `shell-and-navigation.md`.
- `CLAUDE.md` current state, `README.md`, `PROGRESS.md` (append), `DECISIONS.md` (append: the rulings in `progress.md`, the numbering choice and the new problems).

The reviewer checks every number and path against the code.

## Wave summary (at most 2 Unit 8 agents at once; no two in a wave edit the same file)

| Wave | Tasks | Agents |
|---|---|---|
| 0 | T2 core and T3 golden pins; then T2 review and T2b filters; then T4 baseline (T1 done) | 2, 2, 1 |
| 1 | T5 shared pieces, then test agent and UX reviewer | 1, 2 |
| 2 | T6 rounds 2A, 2B, 2C, 2D, then the legacy slot | 2 x 4, 1 |
| 3 | T8 review per subject plus the shared review, then fixes | 2 per round (5 rounds) |
| 4 | T7 integration, serialised with Unit 9 | 1 |
| 5 | T9 tests and browser passes | 2 x 4 |
| 6 | T10 pair reviews, shared review, UX reviews | 2, 2, 1, 1, 1 |
| 7 | T11 polish and re-verification | 2 per round, then 2 |
| 8 | T11b whole-unit review, INFRA gates (serialised with Unit 9) | 2, 1 |
| 9 | T12 docs plus review (serialised with Unit 9) | 1, 1 |

## Decisions (user-approved defaults carried from Units 6 and 7; rulings for `progress.md`)

1. **Comparison tables** as Theory `table` data, `reactOnly` (R103, R104).
2. **Numbers typed in old prose** stay, pinned by R38 guards; new text uses placeholders.
3. **Practise** renders the existing trainers on the 7 subjects that have one; none is added to 8.3.1, and the curriculum is not touched.
4. **Every displayed number** from `js/core` via `bind`.
5. **Theory** as bullets, symbols for every formula, Remember last; the numbering gate includes Unit 8.

Rulings to copy into `progress.md`:
- R-U8-1: Unit 8 maths moves from `js/units/u8/calc.js` into the new u8-specific `js/core/interpretability.js`; `calc.js` becomes a barrel and keeps `pct`. Cost if wrong: one extra core file.
- R-U8-2: Two new problems (explain and compute, theory essay; 10 marks each) on each Important subject, `reactOnly`; none on the other four. Cost if wrong: 8 problems to drop or 8 to add.
- R-U8-3: Authored inputs in `facts/{bleu,heat,explain}.js` and the new figure inputs (`data.scored`, `data.perWord`) live in each text's `data`, labelled illustrative. Cost if wrong: none.
- R-U8-4: 8.2.1's review probability is 0.92 everywhere (data and L11). Cost if wrong: one number.
- R-U8-5: `js/units/u8/parts.js` `oldTheory` and the `kit.js` `examFrom` filter keep the old pages at their counts; so `reactOnly` items may use placeholders, and only the research section 10 strings stay literal. Cost if wrong: raw braces on the old site until cutover.
- R-U8-6: `--c-q`, `--c-k`, `--c-v`, `--c-w` only on attention (8.2.2, the 8.2.1 demo); other heat is a greyscale `ink` mix; no diverging hue scale; no hue-only states. Cost if wrong: a colour defect a reviewer would reject.
- R-U8-7: `runBleu` and `refTokens` are re-created in `u8-shared.js` from core, verified equal. Cost if wrong: none.
- R-U8-8: Table owners are 8.1.1, 8.1.3, 8.2.1, 8.2.2, 8.2.3, 8.3.1 and 8.3.2. Cost if wrong: a table moves or is dropped.
- R-U8-9: `js/units/u8/checks.js`, `check-8-*.js`, `facts/**` and `figures/**` are not edited; the 18 old questions map into subject checks (15, 15 and 10 on the topic pages). Cost if wrong: none.
- R-U8-10: Class material covers BLEU, retrieval metrics and a bias note only; named studies stay as pinned facts, other claims are hedged or computed. Cost if wrong: a reworded sentence.
- R-U8-11: Integration, docs and the INFRA gate are serialised with Unit 9; Unit 8 never runs more than two agents. Cost if wrong: a merge conflict in a shared file.

No decision is open for the user. Two defaults are worth a glance: the eight new exam problems (R-U8-2) and the 0.92 correction (R-U8-4).

## Estimate

About 65 agent runs (about 55 if few defects loop back), in about 30 dispatch rounds because of the two-agent limit. The critical path is T2, then T5, then rounds 2A to 2D, then T8, then T7 (which may wait on Unit 9), then T9, T10, T11, the gates (which may wait on Unit 9) and T12.

### Critical Files for Implementation
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u8/calc.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u8/kit.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u8/text/u8-1-2.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/app/src/subjects/registry.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/app/src/subject/numbering.js
