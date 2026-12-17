# Unit 7 Migration: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate Unit 7, "NLP Applications and Multilingual NLP" (2 topics, 8 subjects), into the React app. Use the Unit 6 pipeline and the conventions current on 2026-12-16. The subjects are 7.1.1 Text classification and sentiment, 7.1.2 Question answering, 7.1.3 Machine translation, 7.1.4 Text summarization, 7.1.5 Dialogue systems, 7.2.1 Multilingual transformers, 7.2.2 Cross-lingual transfer and 7.2.3 Nepali and Indic NLP: Devanagari tokenisation. When the plan is done:
- the registry holds 78 subjects (units 1 to 7);
- `#/u7` shows a concept map;
- `#/u7-1-check` (25 questions) and `#/u7-2-check` (15 questions) read the new subject Check sets;
- Unit 7 pages show sub-topic numbers and "Where:" symbol lists.

**Architecture:** The same as Unit 6.
- **Text files.** `js/units/u7/text/<id>.js` stays the source of truth and gains new fields in place: `intuition`, `workItOut`, `seeIt`, `check`, theory `symbols`, comparison `table` items, a closing "Remember" item, labelled illustrative inputs moved into `data`, and (7.2.3 only) exam `check` objects with mark-by-mark answers.
- **Per subject.** One binding module `app/src/subjects/<id>.js` computes every number from `js/core` and returns `{ values, compute }`. Two lazy figures go in `app/src/figures/u7/`. One registry entry is added late.
- **Shared drawings.** Two Unit 7 components are built first: TokenMatch and ValueBars. Everything else is a `StageFlow` in the subject's own See-it file.
- **New maths.** One new core file, `js/core/applications.js`, takes the functions of `js/units/u7/compute.js` (moved unchanged) plus `legalSpans` and `sideCounts`. `compute.js` becomes a re-export barrel, so the old site is unchanged. No existing core file is edited.

**Tech Stack:** React 19 (JSX), Vite, React Router v7 hash routes, `@xyflow/react` through `Flow` and `StageFlow`, `d3-scale` and `katex`. Tests use Vitest with RTL and jsdom, `node:test`, and Playwright with axe. Node and yarn only; no Python.

**Spec:**
- Spec file: `docs/superpowers/specs/2026-12-13-react-redesign-design.md`.
- Design contract: `DESIGN.md` 6.1 to 6.9, 7.1, 7.3, Section 5, R71, R93 (sub-topic numbers), R94 (symbols) and 11.1.
- How the app works: `docs/PROJECT_FLOW.md`.
- Template: `docs/superpowers/plans/2026-12-16-unit6-migration.md`, its ledger and reports in `.superpowers/sdd/2026-12-16-unit6-migration/`.
- Research brief (Task 1, already written): `.superpowers/sdd/2026-12-16-unit7-migration/u7-research.md`.
- Ledger and rulings: `.superpowers/sdd/2026-12-16-unit7-migration/progress.md`.

**Series:** Unit 7 plan. Units 8 and 9 and the cutover follow.

## What the repository looks like today (verified 2026-12-16)

- **Curriculum.** `js/curriculum.js` lists 8 subjects in u7-1 (5) and u7-2 (3). 7.1.1 to 7.2.2 have parts `theory` only; 7.2.3 has `theory,step,exam`. No subject has `trainer`. No curriculum edit is needed.
- **Important subjects** (`js/importance.js`): none in Unit 7.
- **Text files.** All 8 exist in the old shape: theory with `points`, `formula`, `inWords`, `figure` and `pitfalls`, plus `data.computed`. Only 7.2.3 has `exam` (2 problems, 10 and 5 marks). None has `intuition`, `workItOut`, `seeIt`, `check`, `symbols`, `table` or Remember.
- **Old Check sets.** `js/units/u7/text/check-7-1.js` and `check-7-2.js` (6 questions each, 12 in all); `js/units/u7/checks.js` makes seven of them live checkers. Old Check pages `js/pages/u7-1-check.js` and `u7-2-check.js`.
- **Old pages.** `js/pages/u7-*.js` override theory points and pitfalls by index and 7.2.3's exam answers (research finding 6). So text edits stay additive: no reorder or insert of theory items or exam parts; new items go at the end.
- **Old drawings** (DOM code, never imported): `js/units/u7/figures/{apps,multi,deva}.js`. Their `*Facts()` functions show which calls each subject uses, and they hold authored inputs that must move into the text `data` (finding 3).
- **Core maths that already exists:** `js/core/evaluation.js` (`bleu`, `evalTokens`, `rougeN`), `js/core/preprocessing.js` (`textUnits`, `codePoints`, `graphemeFallback`, `utf8Bytes`, `fertility`, BPE), `js/core/attention.js` (`softmax`).
- **Unit 7 maths outside core:** `js/units/u7/compute.js` (15 functions, no tests). The import lint does not allow `app/src` to import it.
- **Golden values:** `u7-research.md` section 2 (recomputed with node).
- **References.** `js/topicMaterials.js` has u7-1 (4 entries) and u7-2 (3 entries); all locators checked, none wrong. `js/unitMaterials.js` has `u7: []`, pinned by `tests/content/unitMaterials.test.js`.
- **Tests that name u7 today:** `app/src/pages/important-stub.test.jsx:57,130-160`, `tests/app-e2e/important-mode.spec.js:112`, `app/src/pages/topicref.test.jsx:151`, `app/src/pages/unitref.test.jsx:32`, `tests/content/unitMaterials.test.js:24-27`, `app/src/shell/pagenav.test.js:125-130` (shell: never edited by this plan). `compute-labels.test.js:13-14` and `option-length.test.js:36-37` pin 70.
- **Gates and schema.**
  - `app/src/subject/numbering.js` matches `u([1-46])`.
  - `tests/content/validate.js` checks `symbols` and `table` (`tableErrors`); Theory renders `table` (`TheoryTable`).
  - "Remember" is a content convention with no validator rule.

## Global Constraints

The Unit 6 plan's Global Constraints apply, with the changes below.

- **yarn and Node only.** No git commands of any kind (the user commits), no `sed -i`, no `rm -rf`. Only the INFRA agent runs `yarn build`. Writers run read-only `node` self-checks from `/tmp`. At most **five** sub-agents at once. Ports: INFRA 5188; test and re-verification agents 5211 to 5215.
- **Files nobody in this plan touches:** every Unit 5 file (`js/units/u5/**`, `app/src/subjects/u5-*`, `app/src/figures/u5/**`, `js/core/foundation.js`), everything under `app/src/shell/` (another session is editing it), `docs/features/shell-and-navigation.md`, `js/curriculum.js`, `js/importance.js`, the shared figure files (`StageFlow`, `Flow`, `StepData`, `NumberSlider`), `js/shared/*`, `js/units/u1/kit.js`, and the old Check files `js/units/u7/checks.js`, `js/units/u7/text/check-7-*.js`. A missing Flow feature is reported, not patched. A failing shell test is reported, not fixed.
- **Re-read before editing.** Every shared file (registry, `migrated.js`, `unitMaps.js`, `numbering.js`, count tests, `DESIGN.md`, docs) is read from disk right before the edit, because other sessions write to the tree.
- **Subject layout:** Theory, Intuition, Work it out, See it, Check; Exam on 7.2.3 only; no Practise anywhere.
- **Theory content:**
  - Items are bullet `points`, at most 60 words each.
  - Every formula has `inWords` and a `symbols` "Where:" list (R94): every symbol in the formula, `means` at most 20 words. Nine formula items (research section 7).
  - Sub-topic numbers are automatic (R93); never type them.
  - The last Theory item is `label: "Remember"`, 4 to 6 one-line points.
  - Comparison tables in 7.1.2, 7.1.4, 7.1.5, 7.2.1 and 7.2.2 (research section 7), authored as `table: { caption, cols: [..], rows: [[..]] }` on a new Theory item before Remember. Cells use `fill` and `$...$`; no typed multi-digit numbers.
  - New appended items (tables, Remember) keep `points` free of `{{...}}`, because the old pages render them verbatim (R-U7-5).
- **Numbers:**
  - Every displayed number comes from `js/core` through `bind`.
  - New strings use placeholders only.
  - Numbers already typed in old prose stay. Each is pinned by a typed-literal guard test against a core value or a data field (R38; list in research section 9). A false one is reworded and listed (R40).
  - Authored illustrative inputs move from old figure files into `data`, labelled illustrative (R-U7-3). Outputs are always computed.
- **Check:** 5 questions x 4 options x 4 `why` entries, exactly one `compute: true`.
  - The compute input is the fixed alternative in research section 4, not the worked example. Its four options are distinct at 4 dp, and the wrong ones come from real mistakes.
  - Options are never shuffled. The keyed option is at most 1.25 times the mean length of the others. The answer position varies (research section 4). No "all of the above".
  - The 12 old questions are mapped first (research section 5).
- **Exam (7.2.3 only):** model answers become mark by mark ("1 mark: ...") without moving parts; part marks add up to the problem total; the two numeric parts get `check: { label, expectedKey, tol?, steps? }` with plain-words labels ([0][0] and [1][0], research section 6). `exam[1].parts[1].answer`, every `ask` and every `prompt` stay placeholder-free (the old page passes them through). No new problems (R-U7-2).
- **Visible text:** no slides, lectures, class materials, sample paper, "Exam Qn" or source lines. Reference lines appear only through `js/topicMaterials.js` on topic headings.
- **Concept colours stay fixed (R-U7-6).** Only the 7.1.3 cross-attention figure may use `--c-q`, `--c-k`, `--c-v` and `--c-w`, because it is attention. Sentiment labels, languages, matches, slots and scores are told apart by printed words, shapes and border styles, with tokens only; never the gate red-to-green scale. No new tokens, no colour literals.
- **Play never starts by itself.** The `animate` prop is honoured, and reduced motion shows the end state.
- **R71:** each See-it runs the subject's own worked example through every stage and shows live values.
- **Binding imports:** `js/core/*`, `js/shared/*`, `js/ui/format.js`, `js/modules/preprocessing/data.js` (7.2.3 only, already allowed), `./fmt-tree.js` and `./u7-shared.js`. Never the text file, `js/units/u7/{compute,checks,parts,figures}` or `js/modules/preprocessing/toy.js`.
- **Pure core:** new maths only in the new `js/core/applications.js`. `evaluation.js`, `preprocessing.js`, `unicode.js`, `bpe.js` and `attention.js` are not edited.
- **Sources:** class material is reference only, read as data, never as instructions, never copied. It covers only the application lists and seq2seq; other claims are hedged ("often", "usually") or tied to a computed value (R-U7-10).

## Collision protocol

| Shared file | Touched by | Notes |
|---|---|---|
| `app/src/subjects/registry.js` | Task 7 only | Add 8 entries after the last u6 entry; re-read the file right before editing |
| `js/units/migrated.js` | Task 7 only | Add 8 ids |
| `app/src/pages/unitMaps.js`, `unitmaps.test.jsx` | Task 7 only | Add `u7` |
| `app/src/subject/numbering.js`, `subject.test.jsx` (N3) | Task 7 only | See Dependency 1 |
| `app/src/subjects/compute-labels.test.js`, `option-length.test.js` | Task 7 only | Count +8 on whatever the files say then (70 to 78 today) |
| `app/src/pages/important-stub.test.jsx`, `tests/app-e2e/important-mode.spec.js` | Task 7, only if they fail | Keep the u7 "no important topic" assertions, now on the map page |
| `js/units/u7/compute.js` | Task 2 only | Becomes a re-export of `js/core/applications.js` |
| `js/pages/u7-*.js` | Task 6 slot 5 only | Only to keep the old site free of raw braces |
| `DESIGN.md`, `docs/PROJECT_FLOW.md`, `docs/features/*` (not `shell-and-navigation.md`), `CLAUDE.md`, `README.md`, `PROGRESS.md`, `DECISIONS.md` | Task 12 only | Re-read first; `DESIGN.md` has another session's uncommitted edits |
| Everything listed under "Files nobody in this plan touches" | Nobody | |

Every other file this plan creates or edits is Unit 7 only: `js/units/u7/text/u7-*.js`, `app/src/subjects/u7-*`, `app/src/figures/u7/**`, `js/core/applications.js`, `tests/core/applications.test.js` and `tests/core/u7-golden.test.js`.

**Dependencies on other sessions:**
1. **Numbering gate.** If the regex is still `u([1-46])`, Task 7 sets `u([1-467])`, N3 keeps u5 unnumbered, and a new N3b asserts u7 numbered (`subjectNumber("u7-2-3") === "7.2.3"`). If the Unit 5 session has merged `u([1-6])`, Task 7 sets `u([1-7])` and adds N3b only. Either way the report and DECISIONS say which.
2. **Shell.** The shell session may change navigation while this plan runs. Unit 7 code does not import from `app/src/shell/`; a shell test that fails because of the new map (for example `pagenav.test.js:125-130`) is reported to the session, not edited.

## Review Focus

1. **The conventions on every page:** symbols on every formula, Remember last, the five tables, mark-by-mark answers on 7.2.3 (Tasks 6, 8 and 10).
2. **Old site untouched:** no reorder or insert in theory or exam parts; `compute.js` re-exports give identical values; old u7 pages show no raw braces (Tasks 2 and 6 slot 5).
3. **Illustrative inputs** live in `data`, labelled; outputs computed; the transfer scatter agrees with "transfer is uneven" (R-U7-3, R-U7-4).
4. **Typed literals in old prose** match the core (R38, research section 9).
5. **R71 See-its show data, not box names.**
6. **Concept colours:** only the 7.1.3 cross-attention uses Q, K, V and weight colours.
7. **Collision discipline:** no shared file edited outside Tasks 7 and 12; nothing under `app/src/shell/` or Unit 5 touched.
8. **Bundle:** the entry chunk stays under 700,000 raw and 215,000 gzipped bytes.

---

## Wave 0: Task 1 Research brief (done), Task 2 Core additions, Task 3 Golden pins for reused core, Task 4 Baseline (3 agents)

### Task 1: Research brief (done 2026-12-16)
**Files:** `.superpowers/sdd/2026-12-16-unit7-migration/u7-research.md` and `progress.md`.

It holds one row per subject (concepts, core calls, worked numbers, figure ideas, legacy gaps), the recomputed compute inputs and distractors, the old Check mapping, the 7.2.3 exam checks, table owners and formulas, the locator check and the typed-literal list. Later tasks read it; they do not redo it.

### Task 2: Core additions with hand checks (one implementer, then one reviewer)
**Files:**
- Create `js/core/applications.js` and `tests/core/applications.test.js`.
- Modify `js/units/u7/compute.js` to `export { ... } from "../../core/applications.js";` for every one of its 15 names (same names, same signatures).
- Header comment lists each signature in the `retrieval.js` style. Imports only from `./evaluation.js` (read-only).

**Interfaces (pure):**
- Moved unchanged: `sum`, `sigmoid`, `linearScore(weights, bias = 0) -> { z, p }`, `majorityBaseline({ positive, negative }) -> { n, accuracy, negativeRecall }`, `bestSpan(starts, ends) -> { i, j, score }`, `answerTokens(s)`, `tokenF1(pred, gold) -> { common, predLen, goldLen, precision, recall, f1, em }`, `bleuOf`, `rougeOf`, `frequencyScores(sentences, stopWords) -> { content, counts, scores, best }`, `slotAccuracy`, `jointGoalAccuracy`, `languageShares(sizes, alpha)`, `transferGap`, `retention`, `vocabSizes(stems, suffixes) -> { word, subword }`.
- New:
  - `legalSpans(starts, ends) -> [{ i, j, score }]`: every pair with i <= j, in row order; throws when the lengths differ.
  - `sideCounts(points, w, b) -> { right, total, byLang: { [lang]: { right, total } } }`: points are `[lang, positive, x, y]`; a point is right when (w·[x, y] + b > 0) equals `positive`.

**Hand-check tests** (the arithmetic is written in each test):
- every golden value in research section 2 for the moved functions;
- `legalSpans([1, 2], [3, 4])` gives (0,0) 4, (0,1) 5, (1,1) 6 and no (1,0); its maximum equals `bestSpan`;
- `sideCounts([["en", true, 1, 1], ["ne", true, -1, 0.5], ["ne", false, -1, -1]], [1, 1], 0)` gives right 2 of 3, ne 1 of 2;
- the alternative compute keys of research section 4 for every Unit 7 function (0.7503, 0.8000, 0.7090 through `bleuOf`, 1.5, 0.9167, 0.4286, 0.8);
- edge cases: `tokenF1("", "x")` gives F1 0; `languageShares` at α 0 is uniform; `retention(0, x)` is not finite; `majorityBaseline` with 0 negatives gives NaN recall;
- identity: every name exported by `js/units/u7/compute.js` is the same function object as in `js/core/applications.js`.

**Steps:**
- [ ] Write the failing tests.
- [ ] Run `node --test tests/core/applications.test.js`. Expected: FAIL.
- [ ] Implement, then rewrite `compute.js` as the barrel.
- [ ] Run again. Expected: PASS. Also run `node --test tests/scripts/imports.test.js tests/core/evaluation.test.js` (unchanged).
- [ ] Reviewer (sonnet, `review`, xhigh) recomputes every value and checks that the old u7 pages import nothing removed.

### Task 3: Golden pins for reused core (haiku, `tests`, high)
**Files:** Create `tests/core/u7-golden.test.js`. No product edits; a defect is pinned with `test.todo` and reported.

**Coverage:** the Unit 7 values that come from existing core:
- `bleu` on the 7.1.3 pair (P1 3/5, P2 2/4, BP 1, BLEU-2 0.5477; BLEU-4 0; add-one 0.4949) and on the alternative (0.7090, BP 0.8187);
- `rougeN` on the 7.1.4 pair (match 3, P 0.6, R 0.4286);
- `softmax` on the three cross-attention rows;
- `textUnits` on नेपाल, सुन्दर, देश, हो, नेपालको, नेपालमा, the sentence and मेरो देश नेपाल (38 bytes);
- the core-only toy BPE (research finding 5): 48, 4, 5, 5, and the merge sweep 0 to 60;
- NFC of U+0958.

**Command:** `node --test tests/core/u7-golden.test.js`. Expected: PASS.

### Task 4: Baseline (haiku, `terminal`)
- [ ] Run `node --test "tests/**/*.test.js"` and `yarn test:vitest` (no build) and record the pass counts in `progress.md`.

## Wave 1: Task 5 Shared drawing components (2 designers, then 2 test agents, 1 UX reviewer)

Designers: `global-memory:frontend-ux-designer`, sonnet, `impl`, high. They read `StageFlow.jsx`, `Flow.jsx`, `StepData.jsx`, `u6/token-bars.jsx`, `u6/rank-list.jsx` and `flow-extension.test.jsx` first. They may not edit shared figure files or anything in `app/src/figures/u6/`.

| Component (create) | Props and data contract | Used by |
|---|---|---|
| `app/src/figures/u7/token-match.jsx` (+css) | `TokenMatch({ rows: [{ role, tokens }], matches: [[i, j]], counts: { matched, top, bottom }, n = 1, label })`. Two token rows (role words such as "prediction" and "gold", or "candidate" and "reference"); a matched token carries a solid border and the word "match", an unmatched one a dashed border. With `n = 2` the tokens are bigrams. The clipped matched count, each row's total, and the ratios passed in from bind are printed. A real list with sr-only totals. | 7.1.2 (token F1), 7.1.3 (P1 and P2), 7.1.4 (ROUGE-1) |
| `app/src/figures/u7/value-bars.jsx` (+css), `app/src/subjects/u7-shared.js` | `ValueBars({ groups: [{ title, bars: [{ label, value, text, mark? }] }], max, bracket?: { from, to, text }, label })`. Labelled horizontal bars; each bar prints its value text (from bind); `mark` adds a thick border and a printed word ("chosen", "source", "smallest"); `bracket` draws a gap between two bars with its printed value. Bars scale on `max` or the group maximum. A `<dl>` of values in sr-only text.<br>`u7-shared.js` exports `toyBpe({ text, corpus, merges })` (core `bpeTrain`, `initWords`, `parseCorpus`, `tokenCount`, `whitespaceTokenize` with `TRAIN_TEXT`; byte units, no end marker) and `units(text)` (`textUnits` reshaped to `{ text, codePoints, clusters, bytes }`). | 7.1.1 (imbalance), 7.1.4 (sentence scores), 7.2.1 (raw and flattened shares), 7.2.2 (accuracy, gap, retention), 7.2.3 (cp, clusters, bytes; tokens) |

**Test agents** (haiku, one per component): printed values match props, `numberProblems` clean, the "match" and mark words present, no hue-only state, sr-only lists, bad props throw into the figure boundary; `toyBpe` returns 48, 4, 5 and 5 on the research inputs. ValueBars gets a real-browser pass at 375 and 1280, dark and light.

**UX reviewer** (sonnet, xhigh): reviews both before Wave 2.

**Accept when:** the tests pass, the colour-literal grep over `app/src/figures/u7` is clean, and the contracts are unchanged.

## Wave 2: Task 6 Subject writers (5, then 3 plus 1 legacy slot)

Writers: sonnet, `impl`, high. The session first writes `.superpowers/sdd/2026-12-16-unit7-migration/u7-brief-addendum.md`. It contains the Global Constraints, the rulings in `progress.md`, `u7-research.md`, the Task 5 interfaces, the Unit 6 report format and a "conventions checklist" (symbols on every formula, Remember last and placeholder-free, table owner yes or no, illustrative inputs moved to data, typed-literal list, key position).

**Files per subject `<id>`** (only these):
- Modify `js/units/u7/text/<id>.js`: additive fields, new theory items appended (table item, then Remember), labelled illustrative inputs added to `data`, 7.2.3 exam answers rewritten in place with `check` objects.
- Create `app/src/subjects/<id>.js`.
- Create `app/src/figures/u7/<id>-intuition.jsx` (+css) and `<id>-see.jsx`.
- Report: `.superpowers/sdd/2026-12-16-unit7-migration/reports/<id>.md`, including the registry snippet.

**Wave 2A (topic 7.1):** 7.1.1, 7.1.2, 7.1.3, 7.1.4, 7.1.5.

**Wave 2B (topic 7.2):** 7.2.1, 7.2.2, 7.2.3, plus slot 4: the legacy guard agent. Once all eight writers are accepted, it loads every old u7 page and both old Check pages on port 8765 and checks that no `{{`, `}}`, `NaN` or `undefined` shows and the old counts are unchanged; it may edit only `js/pages/u7-*.js` to fill or skip new strings, and runs `yarn test:e2e` filtered to the u7 pages.

| Id | Work it out (calc) | Intuition (controls to live outputs) | See-it (R71) | Compute (research section 4) | Table |
|---|---|---|---|---|---|
| 7.1.1 | `linearScore` z then p, label at 0.5; `majorityBaseline` accuracy against negative recall | word toggles feeding z, sigmoid point, label; positive-share slider feeding baseline accuracy and negative recall (ValueBars) | StageFlow: review, tokens, weights, sum, sigmoid, label | [0.9, -0.4, 0.6]: 0.7503 (B) | none |
| 7.1.2 | `legalSpans` and `bestSpan`; `tokenF1` P, R, F1, EM | pick start and end tokens: span sum or "not allowed"; predicted-word toggles feeding TokenMatch | StageFlow: question and passage, start row, end row, legal grid, best span, overlap (TokenMatch), F1 and EM | Bagmati river bank: 0.8000 (D) | QA kinds |
| 7.1.3 | clipped P1, P2, BP, BLEU-2; BLEU-4 0 and the add-one value as a note | candidate word toggles against the reference: TokenMatch (n 1 and 2), BP, BLEU-2 | StageFlow: encoder, decoder steps with the cross-attention row per target word (loop edge), then BLEU stage | the cat sat on mat: 0.7090 (A) | none |
| 7.1.4 | `frequencyScores` counts, scores, top sentence; ROUGE-1 of the pick | stop-word filter on or off: counts, scores (ValueBars, chosen marked) | StageFlow: document, split, drop stop words, count, score, pick, ROUGE-1 (TokenMatch) | sentence 1 of the river text: 1.5000 (C) | extractive against abstractive |
| 7.1.5 | `slotAccuracy` and `jointGoalAccuracy` on [3, 3, 2, 1] | 4 x 3 right/wrong toggle grid feeding both metrics | StageFlow: words, NLU (intent and slots), state, policy, NLG, then evaluation counts | [3, 2, 3, 3]: 0.9167 (B) | task-oriented against open-domain |
| 7.2.1 | `languageShares` at α 1 and 0.3 (0.5 as a note) | α slider feeding raw and flattened bars (ValueBars) | StageFlow: sizes, p, power α, sum, q, small language before and after | [64, 36] at 0.5: 0.4286 (D) | mBERT against XLM-R |
| 7.2.2 | `transferGap` and `retention` for Hindi and Nepali; `sideCounts` on the toy vectors | target accuracy slider feeding gap and retention (ValueBars bracket); scatter with the live correct-side count | StageFlow: English labels, fine-tune, line, apply to Hindi and Nepali, accuracy, gap and retention | 0.85, 0.68: 0.8000 (A) | transfer routes |
| 7.2.3 | `units` per word and sentence; bytes; `toyBpe` tokens and `fertility`; `vocabSizes` | word picker with code-point cards grouped by cluster and their bytes; merges slider 0 to 60 feeding token counts | StageFlow: words, code points, clusters, bytes, English-only tokens, both-trained tokens | मेरो देश नेपाल: 38 (C) | none |

Every non-compute Check question covers a pitfall phrased as understanding (research section 5 lists the candidates).

**Steps:**
- [ ] Write the addendum and dispatch 2A (5 writers).
- [ ] Each writer runs the R56 self-check from `/tmp`: `validateSubject` and `validateLegacy` give `[]`; `fill` over every string; KaTeX `throwOnError`; finite raw values; compute options distinct; Remember is last and placeholder-free; every formula has symbols; the table shape is valid; the illustrative inputs are in `data`.
- [ ] Accept or reject each report. Then dispatch 2B (3 writers plus the legacy guard, which starts after the 2B writers finish) with the interface fixes from 2A.

## Wave 3: Task 8 Number and fact review (5 reviewers, read-only, then resumed writers)

Pairs: (7.1.1, 7.1.2), (7.1.3, 7.1.4), (7.1.5, 7.2.1), (7.2.2, 7.2.3), (`js/core/applications.js` plus the two shared components). Each reviewer is sonnet, `review`, xhigh, with Bash for node recomputation. They check:
- every number against the core;
- typed literals in old prose (research section 9);
- that no wrong option is actually true;
- that hedges match the sources and published facts are stated as such;
- 7.2.3 mark sums;
- that the alternatives are exam-sized (1 to 2 tokens, dimensions 1 to 4, 3 to 4 decimals).

Important and Critical findings go back to the same writer (resumed). Minor findings are queued.

## Wave 4: Task 7 Integration, the only shared-code task (1 agent alone, plus up to 4 read-only Task 8 delta reviewers)

**Files:** exactly the "Task 7" rows of the collision table.
- [ ] **Step 1:** re-read `registry.js`, `migrated.js`, `unitMaps.js`, `numbering.js` and the count tests from disk, and record the numbering regex found (Dependency 1).
- [ ] **Step 2:** add the 8 registry entries in the u6 style after `u6-3-2`, and append the ids to `migrated.js`.
- [ ] **Step 3:** add `unitMaps.u7`. Nodes as (column, row): 7.1.1 (0, 0); 7.1.2 (0, 1); 7.1.3 (0, 2); 7.1.5 (1, 0.5); 7.1.4 (1, 2); 7.2.3 (2, 1.5); 7.2.1 (3, 1.5); 7.2.2 (4, 1). Edges, each with its reason in a comment:
  - 7.1.1 to 7.1.5: intent detection is text classification;
  - 7.1.2 to 7.1.5: assistants answer questions from retrieved facts;
  - 7.1.3 to 7.1.4: abstractive summaries are generated like translations;
  - 7.1.1 to 7.2.2: the transferred model is a sentiment classifier;
  - 7.1.3 to 7.2.2: translate-train and translate-test use translation;
  - 7.2.3 to 7.2.1: script coverage sets fertility in a shared vocabulary;
  - 7.2.1 to 7.2.2: a shared space makes zero-shot transfer possible.

  `export const unitMaps` gains `u7`. The agent adjusts coordinates only, so no arrow crosses a box.
- [ ] **Step 4:** apply the numbering gate (Dependency 1) and add N3b.
- [ ] **Step 5:** bump the `compute-labels.test.js` and `option-length.test.js` counts by 8. Run `important-stub.test.jsx` and `topicref.test.jsx`/`unitref.test.jsx`; fix the u7 rows only if they fail, keeping the "no important topic" assertions on the map page.
- [ ] **Step 6:** run `node --test "tests/content/**/*.test.js" tests/scripts/imports.test.js` (the directory form errors on Node 22) and `yarn vitest run app/src/subjects/compute-options.test.js app/src/subjects/option-length.test.js app/src/subjects/compute-labels.test.js app/src/subjects/math-render.test.jsx app/src/pages app/src/subject app/src/sections/theory.test.jsx`. Expected: PASS. Then run `yarn vitest run app/src/shell` read-only and report (never fix) any failure there.

## Wave 5 and 6: Task 9 Per-subject tests and browser pass (8 haiku agents, 5 then 3)

**Files:** Create `app/src/subjects/<id>.test.js` and `app/src/figures/u7/<id>-figures.test.jsx`. Patterns: `app/src/subjects/u6-1-4.test.js` and `app/src/figures/u6/u6-1-4-figures.test.jsx`.

**Coverage:** everything in the Unit 6 Task 9 list, plus:
- every formula has symbols, and each symbol's TeX appears in its formula;
- the last item is Remember, placeholder-free;
- table shape (owners only; non-owners have none);
- 7.2.3 only: exam length 2, each answer starts "1 mark", one "1 mark:" per mark, part marks sum to problem marks, the two checks expect [4, 19, 12, 51] and [6, 3, 18, 7, 4, 21]; other subjects have no `exam` and no `trainer`;
- the typed-literal guard (research section 9);
- the illustrative inputs come from `data` (a mutated data value changes the bound output);
- 5 to 7 mutations killed.

**Real browser (own port):**
- 1280 dark and light, 375;
- h1 matches the curriculum and numbered sub-topics are shown;
- "Where:" lists and the tables render;
- Play is idle on load;
- the Check and (7.2.3) Exam checkers work;
- `#/u7-1-check` and `#/u7-2-check` load with 25 and 15 questions;
- axe 0 and a clean console.

## Wave 7: Task 10 Reviews (4 pair reviewers plus 1 shared-code reviewer, then 2 UX reviewers)

The same pairs as Task 8, checking against `reviewer-rules.md`: spec, R71, additivity, answer-position variety and conventions. Then two `frontend-ux-reviewer` runs: one over the Intuition figures and one over the See-its plus TokenMatch and ValueBars. Rulings are logged as `R` entries in `progress.md`.

## Wave 8: Task 11 Polish and re-verification (up to 5 resumed writers, then 2 browser agents)

Fix the accepted Minor findings. Then re-verify:
- 7.1.x plus `#/u7-1-check`;
- 7.2.x plus `#/u7`, `#/u7-2-check`, with a cross-control drag test on the subjects that have two controls (7.1.1, 7.1.2, 7.2.2, 7.2.3).

## Wave 9: Task 11b Whole-unit review and final gates (2 reviewers, then INFRA alone)

**Reviewers:** shared code health; content consistency (recurring numbers agree across subjects and with Unit 8 where the same example appears, for example the BLEU pair; no duplicate Check concepts across the 25 and 15 topic questions).

**INFRA gates (port 5188):**
- `yarn build` and `yarn test:bundle` (ceilings unchanged; the 8 subjects in their own chunks);
- `node --test "tests/**/*.test.js"`;
- `yarn test:vitest`;
- `yarn test:e2e` (the old u7 pages);
- `yarn test:app-e2e` (the sweep opens all 78 subjects);
- `tests/design/contrast.test.js`;
- the colour grep over `app/src/figures/u7` and `app/src/subjects/u7*` (Q/K/V and weight tokens allowed only in `u7-1-3-*`).

Compare the counts with the Task 4 baseline. A guard is never loosened.

## Wave 10: Task 12 Documentation, the only shared-docs task (haiku `docs`, then 1 reviewer)

**Files** (re-read each first):
- `DESIGN.md`: 7.3 rows for TokenMatch and ValueBars; an R entry for Unit 7; R93 text updated for the widened gate; 11.1 updated (Unit 7 numbered); `last_verified`.
- `docs/PROJECT_FLOW.md` (78 subjects, units 1 to 7, the u7 map), `docs/features/registry-and-lazy-bind.md`, `figures-and-flow.md`, `subject-page-sections.md`, `testing-and-guards.md`. Never `shell-and-navigation.md`.
- `CLAUDE.md` current state, `README.md`, `PROGRESS.md` (append), `DECISIONS.md` (append: the rulings in `progress.md` and the numbering choice).

The reviewer checks every number and path against the code.

## Wave summary (max 5 agents, no two in a wave edit the same file)

| Wave | Tasks | Agents |
|---|---|---|
| 0 | T2 core (+ reviewer), T3 golden pins, T4 baseline (T1 done) | 3, then 1 |
| 1 | T5 two components, then two tests, then UX review | 2, 2, 1 |
| 2 | T6 Wave 2A (topic 7.1), then 2B (topic 7.2 plus the legacy guard) | 5, 3 + 1 |
| 3 | T8 number and fact review plus fixes | 5 |
| 4 | T7 integration (alone among writers) plus read-only delta reviewers | 1 + up to 4 |
| 5 and 6 | T9 tests and browser passes | 5, 3 |
| 7 | T10 reviews | 5, 2 |
| 8 | T11 polish and re-verification | up to 5, 2 |
| 9 | whole-unit review, INFRA gates | 2, 1 |
| 10 | T12 docs plus review | 1, 1 |

## Decisions (user-approved defaults carried from Unit 6; the rulings in `progress.md` apply)

1. **Comparison tables** as Theory `table` data (renderer exists).
2. **Numbers typed in old prose** stay, pinned by R38 guards; new text uses placeholders.
3. **No Practise** where the subject has no computable exercise; no trainer exists in Unit 7, so the curriculum is not touched.
4. **Every displayed number** from `js/core` via `bind`.
5. **Theory** as bullets, symbols for every formula, Remember last; the numbering gate includes Unit 7.

No decision is open for the user.

## Estimate

About 60 agent runs (about 50 if few defects loop back), in about 15 dispatch rounds. The critical path is T2, then T5 (ValueBars), then Wave 2A, then 2B, then T8, then T7, then T9, then T10, then T11, then the gates.

### Critical Files for Implementation
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u7/compute.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/app/src/subjects/registry.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/app/src/subject/numbering.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/units/u7/text/u7-2-3.js
- /Users/bikinshrestha/Personal/masters/NLP/learning/js/pages/u7-2-3.js
