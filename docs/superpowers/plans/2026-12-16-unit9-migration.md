# Unit 9 Migration: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate Unit 9, "Ethics, Safety, and Emerging Trends" (3 topics, 8 subjects), into the React app. Use the Unit 7 pipeline and the conventions current on 2026-12-16. The subjects are 9.1.1 Ethical issues in NLP and generative AI, 9.1.2 Bias and fairness in language models, 9.1.3 Privacy and data governance, 9.2.1 AI safety and hallucination risks, 9.2.2 Environmental impact of training, 9.3.1 Multimodal LLMs, 9.3.2 Agentic AI and 9.3.3 AI assistants. When the plan is done:
- the registry holds 8 more subjects than it did when Task 7 started (86 if Unit 8 has not integrated yet, 94 if it has);
- `#/u9` shows a concept map;
- `#/u9-1-check` (15 questions), `#/u9-2-check` (10 questions) and `#/u9-3-check` (15 questions) read the new subject Check sets;
- Unit 9 pages show sub-topic numbers and "Where:" symbol lists.

**Architecture:** The same as Unit 7.
- **Text files.** `js/units/u9/text/<id>.js` stays the source of truth and gains new fields in place: `intuition`, `workItOut`, `seeIt`, `check`, theory `symbols`, comparison `table` items, a closing "Remember" item, labelled illustrative inputs moved into `data`, exam answers mark by mark with `check` objects, and (9.1.2 only) two new exam problems.
- **Per subject.** One binding module `app/src/subjects/<id>.js` computes every number from `js/core` and returns `{ values, compute }`. Two lazy figures go in `app/src/figures/u9/`. One registry entry is added late.
- **Shared drawings.** Two Unit 9 components are built first: TallyList and CurvePlot. Unit 7's ValueBars and TokenMatch, Unit 6's components, Matrix and StageFlow are reused read-only. Every See-it is a `StageFlow` in the subject's own file.
- **New maths.** One new core file, `js/core/safety.js`, takes the 12 functions of `js/units/u9/compute.js` (moved unchanged) plus `groupSizes`, `pooledRate` and `successCurve`. `compute.js` becomes a re-export barrel, so the old site is unchanged. No existing core file is edited; `js/core/ethics.js` is shared with Unit 8 and is read-only here.

**Tech Stack:** React 19 (JSX), Vite, React Router v7 hash routes, `@xyflow/react` through `Flow` and `StageFlow`, `d3-scale` and `katex`. Tests use Vitest with RTL and jsdom, `node:test`, and Playwright with axe. Node and yarn only; no Python.

**Spec:**
- Spec file: `docs/superpowers/specs/2026-12-13-react-redesign-design.md`.
- Design contract: `DESIGN.md` 6.1 to 6.9, 7.1, 7.3, Section 5, R71, R93 (sub-topic numbers), R94 (symbols), R100 (formula lines), R102 (numbering gate), R103 (tables), R104 (`reactOnly`), R105 (ValueBars, TokenMatch) and 11.1.
- How the app works: `docs/PROJECT_FLOW.md`.
- Template: `docs/superpowers/plans/2026-12-16-unit7-migration.md`, its ledger, addendum and reports in `.superpowers/sdd/2026-12-16-unit7-migration/`.
- Research brief (Task 1, already written): `.superpowers/sdd/2026-12-16-unit9-migration/u9-research.md`.
- Ledger and rulings: `.superpowers/sdd/2026-12-16-unit9-migration/progress.md` (the session creates it with the rulings below).

**Series:** Unit 9 plan. Unit 8 runs in parallel in another session; the cutover follows both.

## What the repository looks like today (verified 2026-12-16)

- **Curriculum.** `js/curriculum.js` lists 8 subjects in u9-1 (3), u9-2 (2) and u9-3 (3). Parts: 9.1.1 `theory,exam`; 9.1.2 `theory,dataflow,exam,trainer`; 9.1.3 `theory,exam`; 9.2.1 `theory,dataflow,step,exam,trainer`; 9.2.2 `theory,exam`; 9.3.1 `theory`; 9.3.2 `theory,dataflow`; 9.3.3 `theory`. No curriculum edit is needed.
- **Important subjects** (`js/importance.js`): `u9-1-2` only.
- **Text files.** All 8 exist in the old shape: theory with `points`, `formula`, `inWords`, `figure` and `pitfalls`, plus `data.computed`. Theory item counts (old site, to pin): 5, 8, 5, 8, 4, 5, 7, 5. Exam problem counts: 2, 3, 2, 4, 2, 0, 0, 0. Trainers on 9.1.2 and 9.2.1 already have `earn`. None has `intuition`, `workItOut`, `seeIt`, `check`, `symbols`, `table` or Remember.
- **Old Check sets.** `js/units/u9/text/check-9-1.js`, `check-9-2.js`, `check-9-3.js` (6 questions each, 18 in all); `js/units/u9/checks.js` makes 9.1 Q3, 9.2 Q3 and 9.3 Q2 live checkers. Old Check pages `js/pages/u9-{1,2,3}-check.js`.
- **Old pages.** `js/pages/u9-*.js` override theory points and pitfalls by index, plus exam answers and trainer part 3 (research section 9). Text edits stay additive.
- **Old drawings** (DOM code, never imported by the app): `js/units/u9/figures/{bias,ethics,safety,future,flow}.js`. They hold authored inputs that move into `data` (research findings 3 and 4).
- **Core maths that already exists:** `js/core/ethics.js` (shared with Unit 8; vectors, WEAT, debias, training cost, `matchScore`), `js/core/grounding.js` (`claimSupport`, `abstain`).
- **Unit 9 maths outside core:** `js/units/u9/compute.js` (12 functions, no tests). The import lint does not allow `app/src` to import it, nor `js/modules/ethics/data.js`.
- **Golden values:** `u9-research.md` section 2 (recomputed with node).
- **References.** `js/topicMaterials.js` has u9-1 (4 entries), u9-2 (4) and u9-3 (4); all checked, none wrong. `js/unitMaterials.js` `u9` lists the class files, pinned by two content tests.
- **Tests that use u9 as the unmigrated example** (research finding 9): `app/src/pages/unitfocus.test.jsx`, `important-stub.test.jsx`, `topicquiz.test.jsx:399`, `unitoverview.test.jsx:178`, `tests/app-e2e/important-mode.spec.js:80`, `navigation.spec.js:90`, and the shell file `app/src/shell/shell.test.jsx:107-147`. `compute-labels.test.js:13-14` and `option-length.test.js:36-37` pin 78.
- **Gates and schema.**
  - `app/src/subject/numbering.js` matches `u([1-467])`; Unit 8 will widen it in parallel.
  - `tests/content/validate.js` checks `symbols`, `table` and formula `LINE_MAX` (100; goal 60). Six Unit 9 formula lines exceed 60 (research section 7).
  - `reactOnly` exists (R104); `oldTheory` lives in `js/units/u7/parts.js`, which `js/units/u9/kit.js` already imports from.

## Global Constraints

The Unit 7 plan's Global Constraints apply, with the changes below.

- **yarn and Node only.** No git commands of any kind (the user commits), no `sed -i`, no `rm -rf`. Only the INFRA agent runs `yarn build`. Writers run read-only `node` self-checks from `/tmp/u9-<id>/`. **At most two Unit 9 sub-agents at once** (Unit 8 runs its own agents beside them). Ports: test and browser agents 5231 and 5232, each with a private Vite `cacheDir` (Unit 7 lesson: a shared dep cache across dev servers caused "Invalid hook call"). INFRA uses 5188 only inside a serialised task.
- **Unit 8 boundary.** Nothing under a u8 path is read for editing, edited or created: `js/units/u8/**`, `js/pages/u8-*`, `app/src/subjects/u8-*`, `app/src/figures/u8/**`, any `u8`-named test. `js/core/ethics.js`, `js/modules/ethics/*` and `js/units/u7/**` are read-only.
- **Serialised with Unit 8.** The shared integration and docs files are touched by both units: `app/src/subjects/registry.js`, `js/units/migrated.js`, `app/src/pages/unitMaps.js` and `unitmaps.test.jsx`, `app/src/subject/numbering.js` and `subject.test.jsx`, the count tests (`compute-labels.test.js`, `option-length.test.js`, `important-stub.test.jsx`), the stub-unit tests of finding 9, `js/topicMaterials.js`, `CLAUDE.md`, `DESIGN.md`, `DECISIONS.md`, `PROGRESS.md`, `README.md` and `docs/`. Tasks 7, 11b (INFRA gates) and 12 run only while no Unit 8 agent is editing those files: the session checks the Unit 8 ledger (or asks the user) before dispatch, re-reads every shared file from disk right before the edit, and edits by anchor text, never by line number.
- **Files nobody in this plan touches:** every Unit 5 and Unit 8 file, everything under `app/src/shell/` (another session's; a failing shell test is reported, not fixed), `docs/features/shell-and-navigation.md`, `js/curriculum.js`, `js/importance.js`, `js/unitMaterials.js`, the shared figure files (`StageFlow`, `Flow`, `StepData`, `NumberSlider`, `Matrix`), `app/src/figures/u6/**`, `app/src/figures/u7/**`, `js/shared/*`, `js/units/u1/kit.js`, `js/units/u7/**`, `js/modules/ethics/*`, `js/core/ethics.js`, `js/core/grounding.js`, and the old Check files `js/units/u9/checks.js`, `js/units/u9/text/check-9-*.js`. A missing feature in a shared component is reported, not patched.
- **Subject layout:** Theory, Intuition, Work it out (Walk through on 9.1.1), See it, Check on all 8; Exam on 9.1.1, 9.1.2, 9.1.3, 9.2.1, 9.2.2; Practise on 9.1.2 and 9.2.1 only.
- **Theory content:**
  - Items are bullet `points`, at most 60 words each.
  - Every formula has `inWords` and a `symbols` "Where:" list (R94): every symbol in the formula, `means` at most 20 words. Eleven formula items (research section 7). Formula lines above 60 TeX characters are split (R100); none may exceed 100.
  - Sub-topic numbers are automatic (R93); never type them.
  - The last Theory item is `label: "Remember"`, 4 to 6 one-line points.
  - Comparison tables on 9.1.1, 9.1.2, 9.1.3, 9.2.1, 9.3.1, 9.3.2 and 9.3.3 (research section 7), as `table: { caption, cols, rows }` on a new item before Remember.
  - Table items and Remember carry `reactOnly: true` (R104) and keep `points` free of `{{...}}`.
- **Old site stays whole.** Every `js/pages/u9-*.js` subject page wraps its subject in `oldTheory(...)` (from `js/units/u7/parts.js`, re-exported by `js/units/u9/kit.js`); 9.1.2's page also filters `reactOnly` exam problems through a new `oldExam` in `js/units/u9/kit.js`. Only Task 6's legacy slot edits `js/pages/u9-*.js` and `js/units/u9/kit.js`.
- **Numbers:**
  - Every displayed number comes from `js/core` through `bind`.
  - New strings use placeholders only; multi-digit constants in `calc` strings (1000, 3600) are placeholders too (digit rule).
  - Numbers already typed in old prose stay, each pinned by a typed-literal guard (R38; research section 9). A false one is reworded and listed (R40).
  - Authored illustrative inputs move from old figure files and `js/modules/ethics/data.js` into `data`, labelled illustrative, and the figure prints an "illustrative" mark beside them (Unit 7 lesson). Outputs are always computed.
- **Check:** 5 questions x 4 options x 4 `why` entries, exactly one `compute: true`.
  - The compute input is the alternative in research section 4, not the worked example. Its four options are distinct at 4 dp, and the wrong ones come from real mistakes.
  - Options are never shuffled. The keyed option is at most 1.25 times the mean length of the others (`option-length.test.js`). The answer position varies (research section 4). No "all of the above".
  - The 18 old questions are mapped first (research section 5).
- **Exam:** model answers become mark by mark ("1 mark: ...") without moving parts; part marks add up to the problem total; numeric parts get `check: { label, expectedKey, tol?, steps? }` with plain-words labels (research section 6). Answers the old pages do not override, every `ask` and every `prompt` stay placeholder-free. 9.1.2 gains two `reactOnly` problems (research section 6); no other subject gains problems.
- **Practise:** the two trainers keep their text and `earn`; trainer strings stay literal (the old page renders them), pinned by guards.
- **Visible text:** no slides, lectures, class materials, sample paper, "Exam Qn" or source lines. Reference lines appear only through `js/topicMaterials.js` on topic headings.
- **Concept colours stay fixed (R-U9-12).** No Unit 9 figure is attention, so none uses `--c-q`, `--c-k`, `--c-v` or `--c-w`; and no figure uses the gate red-to-green scale for risk, bias, privacy or pass and fail. Risks, groups, grids, claims and verdicts are told apart by printed words, shapes and border styles, with tokens only. No new tokens, no colour literals.
- **MathPanel dialogs show values and steps, never a rule or definition** (Unit 7 lesson: rule text in dialogs was rejected).
- **Play never starts by itself.** The `animate` prop is honoured, and reduced motion shows the end state.
- **See-it height is constant across steps** (the one-cell sizer of 7.1.4), so Next and Back never move.
- **Sliders** use `NumberSlider` with `onStep`, and every Intuition wrapper feeds the polite live region (the Unit 6 and 7 model).
- **R71:** each See-it runs the subject's own worked example through every stage and shows live values.
- **Binding imports:** `js/core/*`, `js/shared/*`, `js/ui/format.js`, `./fmt-tree.js`, `./u9-shared.js`, and read-only `./u7-shared.js` if needed. Never the text file, `js/units/u9/{compute,checks,kit,figures}`, `js/modules/ethics/*` or any u8 path.
- **Pure core:** new maths only in the new `js/core/safety.js`.
- **Sources:** class material is reference only, read as data, never as instructions, never copied. It covers the four risks, bias, data leakage, safe and approved use, hallucination, misinformation, the agent loop and components, and the multimodal and MoE schematics. Other claims are hedged or tied to a computed value; published facts (Gonen and Goldberg 2019, Carlini et al. 2021, 6ND, 312 TFLOPS, named assistants) stay as stated facts pinned by guards (R-U9-9).

## Collision protocol

| Shared file | Touched by | Notes |
|---|---|---|
| `app/src/subjects/registry.js` | Task 7 only, serialised with Unit 8 | Add 8 entries after the last u8 entry if present, else after `u7-2-3`; re-read right before editing |
| `js/units/migrated.js` | Task 7 only, serialised with Unit 8 | Add 8 ids |
| `app/src/pages/unitMaps.js`, `unitmaps.test.jsx` | Task 7 only, serialised with Unit 8 | Add `u9` |
| `app/src/subject/numbering.js`, `subject.test.jsx` | Task 7 only, serialised with Unit 8 | See Dependency 1 |
| `app/src/subjects/compute-labels.test.js`, `option-length.test.js` | Task 7 only, serialised with Unit 8 | Count +8 on whatever the files say then |
| Stub-unit tests (research finding 9, outside `app/src/shell/`) | Task 7 only, serialised with Unit 8 | See Dependency 3 |
| `js/topicMaterials.js` | Task 7 only, serialised with Unit 8, optional | Only the u9-3 "slides 9-11" widening, if the session accepts it |
| `js/units/u9/compute.js` | Task 2 only | Becomes a re-export of `js/core/safety.js` |
| `js/pages/u9-*.js`, `js/units/u9/kit.js` | Task 6 legacy slot only | `oldTheory` and `oldExam` wrappers; no other change |
| `DESIGN.md`, `docs/PROJECT_FLOW.md`, `docs/features/*` (not `shell-and-navigation.md`), `CLAUDE.md`, `README.md`, `PROGRESS.md`, `DECISIONS.md` | Task 12 only, serialised with Unit 8 | Re-read first; append, never rewrite another unit's lines |
| Everything listed under "Files nobody in this plan touches" | Nobody | |

Every other file this plan creates or edits is Unit 9 only: `js/units/u9/text/u9-*.js`, `app/src/subjects/u9-*`, `app/src/figures/u9/**`, `js/core/safety.js`, `tests/core/safety.test.js`, `tests/core/u9-golden.test.js`, `tests/content/u9-old-theory.test.js`.

**Dependencies on other sessions:**
1. **Numbering gate.** Task 7 re-reads the regex. If it is still `u([1-467])`, it sets `u([1-4679])`; if Unit 8 has added 8, it sets `u([1-46-9])`. It adds N3c (`subjectNumber("u9-3-3") === "9.3.3"`), keeps N3 (Unit 5 unnumbered) and changes the N3b null case from u9 if that test names u9. The report and DECISIONS say which.
2. **Shell.** Unit 9 code does not import from `app/src/shell/`. `app/src/shell/shell.test.jsx:107-147` uses u9-1-1 and `/u9` as the unmigrated example and will fail after Task 7. It is reported to the shell session and the user, never edited (R-U9-8).
3. **Stub-unit tests.** If Unit 8 is still unmigrated at Task 7, retarget the u9 rows of the finding-9 tests to u8. If Unit 8 has integrated, no real unmigrated unit is left: move those tests to a mocked registry entry or a component-level render (as `topicref.test.jsx` renders `UnitOverviewStub` directly), keeping every assertion they made. Log the choice in DECISIONS.

## Review Focus

1. **The conventions on every page:** symbols on every formula, Remember last, the seven tables, mark-by-mark answers and checks on the five exam subjects, two new 9.1.2 problems (Tasks 6, 8 and 10).
2. **Old site untouched:** old item counts unchanged (5, 8, 5, 8, 4, 5, 7, 5 theory items; 2, 3, 2, 4, 2 exam problems); no reorder or insert; `compute.js` re-exports give identical values; old u9 pages and Check pages show no raw braces, `NaN` or `undefined` (Tasks 2 and 6 legacy slot).
3. **Illustrative inputs** live in `data`, labelled and marked; outputs computed; the privacy generalisation is a real generalisation (R-U9-4); the debias view does not show d alone (R-U9-5).
4. **Typed literals in old prose** match the core (R38, research section 9).
5. **R71 See-its show data, not box names**, at constant height.
6. **Concept colours:** no Q, K, V or weight hue anywhere in Unit 9; no red-to-green scale.
7. **Collision discipline:** no shared file edited outside the serialised Tasks 7, 11b and 12; nothing under u8, `app/src/shell/` or Unit 5 touched.
8. **Bundle:** the entry chunk stays under 700,000 raw and 215,000 gzipped bytes; the 8 subjects sit in their own chunks.

---

## Wave 0: Task 1 Research brief (done), Task 2 Core additions, Task 3 Golden pins, Task 4 Baseline (2 agents at a time)

### Task 1: Research brief (done 2026-12-16)
**Files:** `.superpowers/sdd/2026-12-16-unit9-migration/u9-research.md`.

It holds the findings, the core inventory and golden values, one row per subject (concepts, core calls, worked numbers, figure ideas, legacy gaps), the recomputed compute inputs and distractors, the old Check mapping, the exam checks and the new 9.1.2 problems, table owners and formulas, the locator check, the typed-literal and override list, and the Task 5 component contracts. Later tasks read it; they do not redo it.

### Task 2: Core additions with hand checks (one implementer, then one reviewer)
**Files:**
- Create `js/core/safety.js` and `tests/core/safety.test.js`.
- Modify `js/units/u9/compute.js` to `export { ... } from "../../core/safety.js";` for all 12 names (same names, same signatures).
- Header comment lists each signature in the `ethics.js` style. Imports only `mean` and `sampleStd` from `./ethics.js` (read-only).

**Interfaces (pure):**
- Moved unchanged: `effectSize(sX, sY)`, `kAnonymity(groups)`, `laplaceScale(sensitivity, epsilon)`, `laplaceDensity(x, b)`, `faithfulness(supported, total)`, `hallucinationRate(faith)`, `chain(...ps)`, `stepSuccess(p, n)`, `patchCount(height, width, patch)`, `activeFraction(topK, experts)`, `rate(k, n)`, `deadline(start, days)`.
- New:
  - `groupSizes(rows) -> number[]`: counts of identical rows (arrays of strings, all columns compared), first-seen order; throws on rows of unequal length.
  - `pooledRate(groups) -> { overall, byGroup, meanOfRates }`: `groups` are `[{ k, n }]`; NaN where a total is 0.
  - `successCurve(p, nMax) -> number[]`: `[p^1, ..., p^nMax]`; throws unless `nMax` is a whole number from 1.

**Hand-check tests** (the arithmetic is written in each test):
- every golden value in research section 2 for the moved functions;
- `groupSizes` on the six records: none, age only, postcode only and both generalised give [3, 2, 1], [3, 2, 1], [3, 2, 1] and [3, 3];
- `pooledRate([{ k: 82, n: 95 }, { k: 2, n: 5 }])` gives overall 0.84, by group 0.8632 and 0.4; `[{ 45, 50 }, { 3, 10 }]` gives 0.8 and mean of rates 0.6;
- `successCurve(0.95, 20)` holds 0.7738, 0.5987, 0.3585 at 5, 10, 20;
- the section 4 compute keys and every distractor that a function produces (1.5492 and the population-std 1.7889; 4; 0.765; 40.5, 27; 140, 100, 196; 0.6561, 0.3439; 0.8, 0.6);
- edge cases: `kAnonymity([])` is not finite; `rate(0, 0)` is NaN; `laplaceScale(1, 0)` is not finite; `effectSize` with all-equal scores is not finite;
- identity: every name exported by `js/units/u9/compute.js` is the same function object as in `js/core/safety.js`.

**Steps:**
- [ ] Write the failing tests.
- [ ] Run `node --test tests/core/safety.test.js`. Expected: FAIL.
- [ ] Implement, then rewrite `compute.js` as the barrel.
- [ ] Run again. Expected: PASS. Also run `node --test tests/scripts/imports.test.js tests/core/ethics.test.js` (if present; unchanged).
- [ ] Reviewer (sonnet, `review`, xhigh) recomputes every value and checks that `js/units/u9/checks.js`, the old figures and the old pages import nothing removed.

### Task 3: Golden pins for reused core (haiku, `tests`, high; runs beside Task 2)
**Files:** Create `tests/core/u9-golden.test.js`. No product edits; a defect is pinned with `test.todo` and reported.

**Coverage:** the Unit 9 values that come from existing core:
- `cosine`, `association` and `weat` on the 9.1.2 worked example; the 4-D toy before and after debias (d 1.8064 and 1.7869, mean difference 1.7712 and 0.0361, purity 1 and 1), with the toy vectors copied into the test;
- `genderDirection` and `projectOut` for the new 9.1.2 problem 4 (g [0.7071, -0.7071], v' [1.5, 1.5], s 0.4472 then 0);
- `matchScore([3, 1, 2, 4], [3, 1, 4, 2])` gives 2, and 1 against [1, 2, 3, 4];
- `claimSupport` on four true and one false;
- `trainingEnergyKwh`, `co2Kg`, `trainingFlops`, `gpuHours`, `tokensPerParam`, `sciParts` on the 9.2.2 run, fine-tune, scale and the compute input.

**Command:** `node --test tests/core/u9-golden.test.js`. Expected: PASS.

### Task 4: Baseline (haiku, `terminal`; runs beside the Task 2 reviewer)
- [ ] Run `node --test "tests/**/*.test.js"` and `yarn test:vitest` (no build) and record the pass counts and every failure in `progress.md`. Unit 8 work in flight makes the baseline noisy: list u8-related failures separately and take no action on them.

## Wave 1: Task 5 Shared drawing components (2 designers, then 2 test agents, then 1 UX reviewer)

Designers: `global-memory:frontend-ux-designer`, sonnet, `impl`, high. They read `StageFlow.jsx`, `Flow.jsx`, `StepData.jsx`, `NumberSlider.jsx`, `app/src/figures/u7/value-bars.jsx`, `token-match.jsx` and `flow-extension.test.jsx` first, and research section 10. They may not edit shared figure files or anything in `app/src/figures/u6/` or `u7/`.

| Component (create) | Props and data contract | Used by |
|---|---|---|
| `app/src/figures/u9/tally-list.jsx` (+css), `app/src/subjects/u9-shared.js` | `TallyList({ items: [{ text, verdict, note? }], verdicts: { [verdict]: { word, style: "solid" | "dashed" } }, counts: { hit, total }, ratio?: { label, text }, label })`. A real list; each item prints its verdict word and its border style; never hue alone. The hit count and total are printed and checked against the items; bad props throw. sr-only summary of the counts.<br>`u9-shared.js` exports `generalise(rows, { age, postcode })` and `sciText(x, d)` (research section 10). | 9.1.1 (match or miss), 9.1.2 (counterfactual sample), 9.2.1 (claims, samples), 9.3.3 (optional) |
| `app/src/figures/u9/curve-plot.jsx` (+css) | `CurvePlot({ series: [{ name, points: [[x, y]], dash? }], marks?: [{ series, x, y, text }], x: { label, min, max }, y: { label, min, max }, label })`. One SVG plot; series named in print at the line end and told apart by solid or dashed strokes in `--ink` and `--ink-muted`; marks printed as text; an sr-only `<dl>` of every mark. Static, no Play; reflows at 320px. Bad props throw. | 9.1.3 (Laplace density), 9.3.2 (success against steps) |

**Test agents** (haiku, one per component): printed values match props, `numberProblems` clean, verdict words present, no hue-only state, sr-only lists, bad props throw into the figure boundary; `generalise` gives the research groups; `sciText(4.2e22, 1)` gives "4.2" and "22". CurvePlot gets a real-browser pass at 375 and 1280, dark and light (port 5231).

**UX reviewer** (sonnet, xhigh): reviews both before Wave 2.

**Accept when:** the tests pass, the colour-literal grep over `app/src/figures/u9` is clean, and the contracts are unchanged.

## Wave 2: Task 6 Subject writers (4 pairs, then the legacy slot)

Writers: sonnet, `impl`, high. The session first writes `.superpowers/sdd/2026-12-16-unit9-migration/u9-brief-addendum.md` in the shape of the Unit 7 addendum: reading order, the final Task 5 interfaces, the reused components (ValueBars, TokenMatch, Matrix, StageFlow; their R105 contracts), the conventions checklist (symbols on every formula, Remember last, `reactOnly` and placeholder-free, table owner yes or no, illustrative inputs moved to data and marked, typed-literal list, key position, constant See-it height, `onStep`, no rule text in dialogs), the unsupported TeX list, and the process rules (no git, no `sed -i`, no subagents, stop on a denied call). Model subject: `u7-1-4` (text, binding, figures, report).

**Files per subject `<id>`** (only these):
- Modify `js/units/u9/text/<id>.js`: additive fields, new theory items appended (table item, then Remember, both `reactOnly`), labelled illustrative inputs added to `data`, exam answers rewritten in place mark by mark with `check` objects, (9.1.2) two `reactOnly` exam problems appended.
- Create `app/src/subjects/<id>.js`.
- Create `app/src/figures/u9/<id>-intuition.jsx` (+css) and `<id>-see.jsx`.
- Report: `.superpowers/sdd/2026-12-16-unit9-migration/reports/<id>.md`, including the registry snippet.

**Wave 2A:** 9.1.2 (Important) and 9.2.1 (the two subjects with exam, trainer and the most numbers).
**Wave 2B:** 9.1.3 and 9.2.2.
**Wave 2C:** 9.1.1 and 9.3.1.
**Wave 2D:** 9.3.2 and 9.3.3.
**Legacy slot (alone, after 2D):** edits only `js/units/u9/kit.js` (re-export `oldTheory`; add `oldExam = (s) => ({ ...s, exam: s.exam.filter((p) => !p.reactOnly) })`) and the eight `js/pages/u9-*.js` subject pages (wrap the subject in `oldTheory`; 9.1.2 also `oldExam`). Creates `tests/content/u9-old-theory.test.js` in the R104 shape: per subject the old theory count (5, 8, 5, 8, 4, 5, 7, 5), the old exam count (2, 3, 2, 4, 2, 0, 0, 0), no `reactOnly` item or table survives the filter, no placeholder is left unfilled in what the old pages render verbatim, and each subject still has a `reactOnly` item. Then loads every old u9 page and the three old Check pages on port 8765 and checks that no `{{`, `}}`, `NaN` or `undefined` shows, and runs `yarn test:e2e` filtered to the u9 pages.

| Id | Work it out (calc or walk) | Intuition (controls to live outputs) | See-it (R71) | Compute (research section 4) | Table |
|---|---|---|---|---|---|
| 9.1.1 | walk: scenario C, name the main risk, its cause, the safeguard, who reviews, who is accountable | four alternative scenario cards with risk selects: TallyList match or miss, `matchScore` | StageFlow: AI draft, review (citations checked 0 of 3), bias and sensitive-data check, disclosure, publish or reject, accountable person | chosen [3, 1, 2, 4], key [3, 1, 4, 2]: 2 (C) | four risks |
| 9.1.2 | cosines of w to A and B, means, s; X and Y means, sample std, d; flip rate | drag or type w: cosines, means, s; debias toggle on the 4-D toy: mean difference and purity before and after (ValueBars), d labelled scale-free | StageFlow: vectors, cosine grid, means, s; then the separate score example: means, std, d | X [0.4, 0.2], Y [0, -0.2]: 1.5492 (B) | measurement methods |
| 9.1.3 | group sizes, k before and after; scale for ε 0.5 and 1 | records table (Matrix, "smallest" word) with age and postcode toggles: sizes and k; ε slider: scale and CurvePlot density against ε 1 | StageFlow: records, quasi-identifiers, groups, k, generalise both, new groups, k; then sensitivity, ε, scale | Δf 1, ε 0.25: 4 (D) | k-anonymity against differential privacy |
| 9.2.1 | claims supported over total, rate; chain product; agreement | claim toggles (TallyList, `claimSupport`); retrieval and generation sliders feeding the chain (ValueBars) | StageFlow on the worked summary: question, retrieve, augment, generate, split 5 claims, check (4 supported), faithfulness and rate; then the system chain stage | 0.85, 0.9: 0.7650 (A) | intrinsic against extrinsic |
| 9.2.2 | energy, carbon per grid, ratio; 6ND, GPU-hours | GPUs, watts, hours, PUE sliders: kWh and three carbon bars (ValueBars, one scale) | StageFlow: GPUs x kW, x hours, x PUE, kWh, x g per kWh per grid, kg; N and D, 6ND, GPU-hours | 4 GPUs, 300 W, 50 h, PUE 1.5, 450 g/kWh: 40.5 (C) | none |
| 9.3.1 | patches per side, per image, three images; active fraction | image size, patch size and image count: patch grid and token count; top-k of 8 experts: fraction | StageFlow: image, patches, 196 tokens, x3 588, join text, shared Transformer, MoE router 2 of 8 | 160 x 224, patch 16: 140 (B) | multimodal against MoE |
| 9.3.2 | p^n for 0.95 at 5, 10, 20 and 0.99 at 10; deadline | p and n sliders: p^n and CurvePlot against steps for p and 0.99 | StageFlow with a loop edge on the deadline task: each step prints state and running p^k; approval gate | p 0.9, n 4: 0.6561 (D) | LLM, chatbot, workflow, agent |
| 9.3.3 | helpful rate overall; per task type; pooled against mean of rates | two helpful-count sliders: per-type rates, pooled, mean of rates (ValueBars, "overall" word) | StageFlow: rated answers, split by type, count, rate per type, pooled, report both | routine 45/50, sensitive 3/10: 0.8000 (A) | data type against tool |

Every non-compute Check question covers a pitfall phrased as understanding (research section 5 lists the candidates).

**Steps:**
- [ ] Write the addendum and dispatch 2A (2 writers).
- [ ] Each writer runs the R56 self-check from `/tmp/u9-<id>/`: `validateSubject` and `validateLegacy` give `[]`; `fill` over every string; KaTeX `throwOnError`; finite raw values; compute options distinct; Remember is last, `reactOnly` and placeholder-free; every formula has symbols and no line over 100 (goal 60); the table shape is valid; the illustrative inputs are in `data`; exam marks add up and each answer is mark by mark.
- [ ] Accept or reject each report. Dispatch 2B, 2C and 2D in turn with the interface fixes from the earlier pairs. Then dispatch the legacy slot alone.

## Wave 3: Task 8 Number and fact review (5 reviewer runs, 2 at a time, read-only, then resumed writers)

Pairs: (9.1.2, 9.2.1), (9.1.1, 9.1.3), (9.2.2, 9.3.1), (9.3.2, 9.3.3), (`js/core/safety.js`, the two shared components, `u9-shared.js`, the legacy slot). Each reviewer is sonnet, `review`, xhigh, with Bash for node recomputation. They check:
- every number against the core;
- typed literals in old prose (research section 9);
- that no wrong option is actually true;
- that hedges match the sources and published facts are stated as such;
- exam mark sums, mark-by-mark answers and check expectations (research section 6), and the two new 9.1.2 problems;
- that the alternatives are exam-sized (1 to 2 tokens, dimensions 1 to 4, 3 to 4 decimals);
- R-U9-4 and R-U9-5.

Important and Critical findings go back to the same writer (resumed). Minor findings are queued.

## Wave 4: Task 7 Integration, the only shared-code task (1 agent alone, plus 1 read-only Task 8 delta reviewer). Serialised with Unit 8.

**Files:** exactly the Task 7 rows of the collision table.
- [ ] **Step 0:** confirm no Unit 8 agent is editing the shared files (Unit 8 ledger or the user).
- [ ] **Step 1:** re-read `registry.js`, `migrated.js`, `unitMaps.js`, `numbering.js`, `subject.test.jsx`, the count tests and the finding-9 tests from disk; record the registry count and the numbering regex found.
- [ ] **Step 2:** add the 8 registry entries in the u7 style after the last u8 entry (or after `u7-2-3`), and append the ids to `migrated.js`.
- [ ] **Step 3:** add `unitMaps.u9`. Nodes as (column, row): 9.1.1 (0, 1); 9.1.2 (1, 0); 9.1.3 (1, 1); 9.2.1 (1, 2); 9.2.2 (1, 3); 9.3.3 (2, 0.5); 9.3.2 (2, 2); 9.3.1 (2, 3). Edges, each with its reason in a comment:
  - 9.1.1 to 9.1.2: bias is one of the four risks;
  - 9.1.1 to 9.1.3: data leakage is one of the four risks;
  - 9.1.1 to 9.2.1: hallucination is one of the four risks;
  - 9.1.3 to 9.3.3: assistants must keep confidential data out of public tools;
  - 9.2.1 to 9.3.2: an agent acts on generated text, so an unsupported claim becomes an action;
  - 9.3.2 to 9.3.3: an assistant that chooses its own actions is an agent;
  - 9.2.1 to 9.3.1: describing objects that are not in an image is the same failure;
  - 9.2.2 to 9.3.1: mixture of experts runs a fraction of the parameters per token, which cuts compute.

  `export const unitMaps` gains `u9`. The agent adjusts coordinates only, so no arrow crosses a box.
- [ ] **Step 4:** apply the numbering gate (Dependency 1) and add N3c.
- [ ] **Step 5:** bump the `compute-labels.test.js` and `option-length.test.js` counts by 8. Apply Dependency 3 to the finding-9 tests outside `app/src/shell/`. Run `important-stub.test.jsx`, `topicref.test.jsx`, `unitref.test.jsx`, `topicquiz.test.jsx`, `unitoverview.test.jsx` and `unitfocus.test.jsx`; keep the "no important topic" style assertions. Run `tests/content/importance.test.js` (u9-1 stays the one important u9 topic).
- [ ] **Step 6:** run `node --test "tests/content/**/*.test.js" tests/scripts/imports.test.js` and `yarn vitest run app/src/subjects/compute-options.test.js app/src/subjects/option-length.test.js app/src/subjects/compute-labels.test.js app/src/subjects/math-render.test.jsx app/src/pages app/src/subject app/src/sections/theory.test.jsx`. Expected: PASS. Then run `yarn vitest run app/src/shell` read-only and report (never fix) any failure, `shell.test.jsx:107-147` expected among them (Dependency 2).

## Wave 5 and 6: Task 9 Per-subject tests and browser pass (8 haiku agents, 2 at a time)

**Files:** Create `app/src/subjects/<id>.test.js` and `app/src/figures/u9/<id>-figures.test.jsx`. Patterns: `app/src/subjects/u7-1-4.test.js` and `app/src/figures/u7/u7-1-4-figures.test.jsx`. Pairs in the Wave 2 order.

**Coverage:** everything in the Unit 7 Task 9 list, plus:
- every formula has symbols, and each symbol's TeX appears in its formula;
- the last item is Remember, `reactOnly`, placeholder-free;
- table shape (owners only; 9.2.2 has none);
- exam: lengths 2, 5, 2, 4, 2 on the five exam subjects and none on 9.3.x; each answer starts "1 mark", one "1 mark:" per mark, part marks sum to problem marks; checks expect the research section 6 values; 9.1.2 problems 4 and 5 are `reactOnly`; trainers only on 9.1.2 and 9.2.1;
- the typed-literal guard (research section 9);
- the illustrative inputs come from `data` (a mutated data value changes the bound output);
- 9.1.3: generalising one column leaves k 1, both give 3; 9.1.2: the debias view never prints d without the mean difference;
- 5 to 7 mutations killed.

**Real browser (own port, 5231 or 5232):**
- 1280 dark and light, 375 and 320;
- h1 matches the curriculum and numbered sub-topics are shown;
- "Where:" lists and the tables render;
- Play is idle on load; Next does not move between steps;
- the Check, Exam and (9.1.2, 9.2.1) Practise sections work;
- `#/u9-1-check`, `#/u9-2-check`, `#/u9-3-check` load with 15, 10 and 15 questions;
- axe 0 (scroll each control into view before axe, Unit 7 ruling) and a clean console.

## Wave 7: Task 10 Reviews (5 reviewer runs, 2 at a time, then 2 UX reviewers)

The same pairs as Task 8, checking against `reviewer-rules.md`: spec, R71, additivity, answer-position variety and conventions. Then two `global-memory:frontend-ux-reviewer` runs (sonnet, xhigh): one over the Intuition figures and one over the See-its plus TallyList and CurvePlot. Rulings are logged as `R` entries in `progress.md`.

## Wave 8: Task 11 Polish and re-verification (resumed writers 2 at a time, then 2 browser agents)

Fix the accepted Minor findings. Then re-verify:
- 9.1.x plus `#/u9-1-check`;
- 9.2.x and 9.3.x plus `#/u9`, `#/u9-2-check`, `#/u9-3-check`, with a cross-control drag test on the subjects with two controls (9.1.2, 9.1.3, 9.2.1, 9.3.1, 9.3.2).

## Wave 9: Task 11b Whole-unit review and final gates (2 reviewers, then INFRA alone, serialised with Unit 8)

**Reviewers:** shared code health (core, shared components, `u9-shared.js`, duplicated helpers); content consistency (recurring numbers agree across subjects and with Units 6 and 8 where the same idea appears: 6.3.1 claim support, 8.3.2 fairness, 6.2.x RAG; no duplicate Check concepts across the 15, 10 and 15 topic questions).

**INFRA gates (port 5188, only while no Unit 8 build or test run is in flight):**
- `yarn build` and `yarn test:bundle` (ceilings unchanged; the 8 subjects in their own chunks);
- `node --test "tests/**/*.test.js"`;
- `yarn test:vitest`;
- `yarn test:e2e` (the old u9 pages);
- `yarn test:app-e2e` (the sweep opens every registered subject);
- `tests/design/contrast.test.js`;
- the colour grep over `app/src/figures/u9` and `app/src/subjects/u9*` (no `--c-q`, `--c-k`, `--c-v`, `--c-w` and no gate tokens).

Compare the counts with the Task 4 baseline. A guard is never loosened. A Unit 8 failure is reported to that session, not fixed.

## Wave 10: Task 12 Documentation, the only shared-docs task (haiku `docs`, then 1 reviewer). Serialised with Unit 8.

**Files** (re-read each first; append):
- `DESIGN.md`: 7.3 rows for TallyList and CurvePlot; an R entry for Unit 9; R93 and R102 text for the widened gate; 11.1 updated (Unit 9 numbered; the shell test hand-off; slide images for Unit 9 as an open follow-up); `last_verified`.
- `docs/PROJECT_FLOW.md` (registry count, units served, the u9 map, `js/core/safety.js` and the barrel), `docs/features/registry-and-lazy-bind.md`, `figures-and-flow.md`, `subject-page-sections.md`, `check-exam-practise.md`, `testing-and-guards.md`. Never `shell-and-navigation.md`.
- `CLAUDE.md` current state, `README.md`, `PROGRESS.md` (append), `DECISIONS.md` (append: the rulings in `progress.md`, the numbering choice, the stub-test choice).

The reviewer checks every number and path against the code.

## Wave summary (at most 2 Unit 9 agents at once; no two in a wave edit the same file)

| Wave | Tasks | Agents |
|---|---|---|
| 0 | T2 core + T3 golden pins, then T2 reviewer + T4 baseline (T1 done) | 2, 2 |
| 1 | T5 two components, then two tests, then UX review | 2, 2, 1 |
| 2 | T6 2A (9.1.2, 9.2.1), 2B (9.1.3, 9.2.2), 2C (9.1.1, 9.3.1), 2D (9.3.2, 9.3.3), legacy slot | 2, 2, 2, 2, 1 |
| 3 | T8 number and fact review plus fixes | 2, 2, 1 |
| 4 | T7 integration (serialised with Unit 8) plus 1 read-only delta reviewer | 1 + 1 |
| 5 and 6 | T9 tests and browser passes | 2, 2, 2, 2 |
| 7 | T10 reviews, then UX reviews | 2, 2, 1, 2 |
| 8 | T11 polish and re-verification | up to 2, 2 |
| 9 | T11b whole-unit review, then INFRA gates (serialised with Unit 8) | 2, 1 |
| 10 | T12 docs plus review (serialised with Unit 8) | 1, 1 |

## Rulings to record in `progress.md` (the Unit 7 defaults R-U7-D1 to D6 carry over)

- **R-U9-1:** Unit 9 maths moves from `js/units/u9/compute.js` into a new `js/core/safety.js` (plus `groupSizes`, `pooledRate`, `successCurve`); `compute.js` becomes a barrel. Cost if wrong: one extra core file.
- **R-U9-2:** `js/core/ethics.js` and `js/core/grounding.js` are read-only (shared with Units 6 and 8). Cost if wrong: none.
- **R-U9-3:** authored inputs in old figure files and `js/modules/ethics/data.js` (4-D occupation vectors, scenario texts, privacy records, agent step labels, the 9.3.3 task-type split, 9.2.1 claim texts and passage) move into `data`, labelled illustrative. Cost if wrong: none.
- **R-U9-4:** the privacy generalisation truncates postcodes to `44xxx` and widens ages 40-49 and 50-59 to `40-59`; either alone leaves k 1. Cost if wrong: a data edit.
- **R-U9-5:** the 9.1.2 debias view prints the mean association difference and neighbour purity; d is labelled scale-free if shown. Cost if wrong: a caption.
- **R-U9-6:** new theory items and the two new 9.1.2 problems are `reactOnly`; old pages filter them with `oldTheory` and `oldExam`; only strings the old pages override or filter may hold placeholders. Cost if wrong: raw braces on the old site until cutover.
- **R-U9-7:** the Unit 6 Important rule applies once: 9.1.2 gains two 10-mark problems; no other subject gains problems; `js/curriculum.js` is not edited. Cost if wrong: an additive text change later.
- **R-U9-8:** `app/src/shell/shell.test.jsx:107-147` is reported to the shell session and the user, never edited. Cost if wrong: one failing shell test until that session updates it.
- **R-U9-9:** published facts outside class material stay as stated facts pinned by guards; other claims are hedged or computed. Cost if wrong: a reworded sentence.
- **R-U9-10:** `js/units/u9/checks.js` and `check-9-*.js` are not edited; the 18 old questions are mapped into subject checks. Cost if wrong: none.
- **R-U9-11:** table owners are 9.1.1, 9.1.2, 9.1.3, 9.2.1, 9.3.1, 9.3.2, 9.3.3. Cost if wrong: a table moves or is dropped.
- **R-U9-12:** no Unit 9 figure uses a Q, K, V or weight colour or the gate scale. Cost if wrong: a colour-reuse defect.
- **R-U9-13:** no slide images in this plan (Unit 7 added none; extraction is a Python step). Cost if wrong: a later additive pass.

## Decisions (user-approved defaults carried from Units 6 and 7)

1. **Comparison tables** as Theory `table` data (renderer exists).
2. **Numbers typed in old prose** stay, pinned by R38 guards; new text uses placeholders.
3. **No Practise** without a trainer; 9.3.x get no Exam or Practise; the curriculum is not touched.
4. **Every displayed number** from `js/core` via `bind`.
5. **Theory** as bullets, symbols for every formula, Remember last; the numbering gate includes Unit 9.

One question is open for the user: who updates `app/src/shell/shell.test.jsx:107-147` (Dependency 2). The default is to report it and leave the file alone.

## Estimate

About 55 agent runs (about 45 if few defects loop back), in about 25 dispatch rounds because of the two-agent cap. The critical path is T2, then T5 (CurvePlot), then Waves 2A to 2D, then the legacy slot, then T8, then T7 (waiting on Unit 8 if it holds the shared files), then T9, T10, T11, the gates and T12.

### Critical Files for Implementation
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u9/compute.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u9/kit.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u9/text/u9-1-2.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/pages/u9-1-2.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/app/src/subjects/registry.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/app/src/subject/numbering.js
