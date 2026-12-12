# Report

Project: NLP study site for Kathmandu University AIAC 536 (MTech AI). The test and review results are dated 2026-12-12 and were taken after the review fixes.

This file records the test results, the syllabus and slide coverage, the data-flow animations, the simplifications made, the review outcome, and the known gaps. Decisions and their reasons are in `DECISIONS.md`. The build history is in `DESIGN.md` Section 11. Working notes are in `notes/`.

## 1. Test results

The commands are documented in `README.md` (section "Tests").

| Suite | Command | Result |
|---|---|---|
| Unit | `yarn test:unit` (`node --test "tests/**/*.test.js"`) | 1758 passed, 0 failed |
| End to end | `yarn test:e2e` (Playwright, Chromium, one worker) | 60 tests: 59 passed, 1 skipped, 0 failed, about 1.9 minutes |

The unit suite compares `js/core` against independent NumPy references (`tests/reference/*.py`) at a tolerance of 1e-9. It also runs the golden tests (`tests/golden.test.js`) and the Python Bridge snippets (`tests/bridges.test.js`).

The end-to-end suite has four specs:

- `smoke.spec.js` checks that every module loads with no console errors, that no output shows NaN, undefined or ∞ at the default state, that the golden values are present, and that KaTeX renders.
- `dynamic.spec.js` checks that each editable input changes at least one output in its own visual.
- `pedagogy.spec.js` checks that the visual comes first, that visible prose stays within the word budget, that every formula has an "In words:" line, and that every data-flow box opens with content.
- `navigation.spec.js` checks that the sections bar links resolve, that a deep link keeps the mounted module and a typed value without remounting, and that the number of tab stops stays within a budget.

The one skipped test is not a missing module: all ten modules are built. The skip comes from a per-test precondition in `navigation.spec.js`, such as a module with no enabled number input or no in-range alternative value.

### Golden tests

| Golden | Values | Status |
|---|---|---|
| Q1 attention | scores [2, 1]; scaled [1.4142, 0.7071]; weights [0.6698, 0.3302]; output [2.3396, 2.6604] | Passes in Node and appears live on the attention page. The exact output is [2.3395, 2.6605]; the page shows both (`DECISIONS.md` D2). |
| Q2 positional encoding | [0.9093, -0.4161, 0.0200, 0.9998] for pos 2 and d_model 4 | Passes in Node and on the page. |
| Q3 multi-head | head1 = 3, head2 = 9, concat [3, 9]; softmax over a single score is 1 | Passes in Node and on the page. |

### Tab stops per module

These are the keyboard-reachable controls per module, counted on 2026-12-12. The test ceiling of 600 is a guard against runaway regressions, not a design target.

| Module | Tab stops |
|---|---|
| attention | 400 |
| embeddings | 328 |
| lstm | 319 |
| foundation-rag | 291 |
| preprocessing | 281 |
| evaluation | 279 |
| heatmaps | 251 |
| ethics | 224 |
| tfidf-ngrams | 206 |
| mock-exam | 65 |

## 2. Review summary

An independent UX review and an independent code review were run on 2026-12-12. The fixes were made in three phases:

1. Shared layer: one forms API (`js/ui/forms.js`), the sections bar (`js/ui/pagenav.js`), `js/ui/sections.js`, `js/ui/dom.js`, `js/ui/dialog.js`, shell and router changes in `js/app.js`, tokens and component CSS, and the core additions `parseNumbers`, `words` and `minMax`.
2. Per-module migration: the per-module copies of the form helpers were removed, and every module now uses the shared layer.
3. Verification: the full suite plus the new navigation and tab-stop checks.

A final code review of these fixes approved them with one medium and six low findings, and all seven were fixed. The medium finding was in the mock exam: the saved exam clock could reset to 0 if the student navigated away while the module was still loading.

One infrastructure fix was also needed. The e2e web server's connection queue was raised from 5 to 128 in `playwright.config.js`. With the default queue, bursts of module imports were reset, so modules failed to mount intermittently.

## 3. Coverage matrix

Syllabus units, hours and topics come from `notes/syllabus-map.md`, and exam questions from `notes/exam-analysis.md`. Problem-bank counts are the `PB-<module>-NN` items in `notes/problem-bank.md`; they are counted per module, not per unit.

### 3.1 Syllabus unit to module

| Unit | Title | Hours | Module(s) | Sample exam items | Problem-bank items |
|---|---|---|---|---|---|
| 1 | Foundations of NLP and linguistics | 5 | preprocessing | none | 6 (preprocessing) |
| 2 | Statistical NLP and text representation | 5 | tfidf-ngrams (2.5 h), embeddings (2.5 h) | Q5 (embeddings) | 13 (tfidf-ngrams), 14 (embeddings) |
| 3 | Neural networks for NLP | 5 | lstm | Q4 (LSTM gates) | 8 (lstm) |
| 4 | Attention mechanisms and transformers | 6 | attention | Q1, Q2, Q3 | 7 (attention) |
| 5 | Foundation models and LLMs | 6 | foundation-rag | none | 7 (foundation-rag) |
| 6 | Generative AI, prompting and RAG | 6 | foundation-rag | none | shared with Unit 5 |
| 7 | Applications and multilingual NLP | 5 | foundation-rag (2.5 h), preprocessing (1 h, Nepali and Indic tokenisation), evaluation (1.5 h, MT and summarisation metrics) | none | none listed |
| 8 | Evaluation, explainability, responsible AI | 4 | evaluation (2 h), heatmaps (1.5 h), tfidf-ngrams (perplexity), ethics (0.5 h, fairness) | Q6 (heatmaps) | 9 (evaluation), 2 (heatmaps) |
| 9 | Ethics, safety, emerging trends | 3 | ethics, foundation-rag (emerging trends) | none | 10 (ethics) |
| (cross-module) | Mock exam | 0 | mock-exam | samples from the other modules | none of its own |

The hour split for units that feed several modules is a judgement recorded in `notes/syllabus-map.md` Section 3. Unit 7 has no module of its own (`DECISIONS.md` D5).

### 3.2 Sample exam question to module

| Question | Command words | Topic | Module |
|---|---|---|---|
| Q1 | explain, discuss, compute | scaled dot-product attention, sqrt(d_k) | attention |
| Q2 | explain, highlight, compute | sinusoidal positional encoding | attention |
| Q3 | why, explain, compute | multi-head attention with 2 heads | attention |
| Q4 | describe, explain | LSTM gates and long-term dependencies | lstm |
| Q5 | define, explain | embeddings and cosine similarity | embeddings |
| Q6 | describe | heatmaps | heatmaps |

### 3.3 Syllabus topics with no slide coverage

A keyword search of the extracted slide text found 19 syllabus topics with no slide coverage. Some of them appear only in image files that were not extracted into text. Modules that cover these topics say "not covered in slides" and use standard forms. The planned home of each topic comes from `notes/syllabus-map.md` Section 5.2; this report does not re-verify how each module treats it.

| # | Topic | Unit | Planned home | Coverage note |
|---|---|---|---|---|
| 1 | Pragmatics | 1 | preprocessing | no linguistics slide |
| 2 | RoBERTa | 5 | foundation-rag | no hits |
| 3 | Alignment (RLHF and similar) | 5 | foundation-rag | weak or none |
| 4 | Hallucination as a concept | 6 | foundation-rag | image only (`AI_Hallunication.jpg`, not extracted) |
| 5 | mBERT, XLM-R | 7 | foundation-rag | no hits |
| 6 | Cross-lingual transfer learning | 7 | foundation-rag | no hits |
| 7 | Nepali and Indic case studies | 7 | preprocessing | only incidental strings |
| 8 | ROUGE | 8 | evaluation | no hits; written from the standard form |
| 9 | Perplexity | 8 | evaluation, tfidf-ngrams | no hits; standard form |
| 10 | Explainable NLP | 8 | heatmaps | weak |
| 11 | Attention visualisation and heatmaps | 8 | heatmaps, attention | no visualisation text in the slides |
| 12 | Feature attribution methods | 8 | heatmaps | no real hits |
| 13 | Model robustness and debugging | 8 | none identified | no hits for NLP model robustness |
| 14 | Fairness and transparency | 8 | ethics | text absent; image `bias.jpg` not extracted |
| 15 | Ethical issues in NLP and GenAI | 9 | ethics | text absent; images only |
| 16 | Bias and fairness in language models | 9 | ethics | images only |
| 17 | Privacy and data governance | 9 | ethics | images only |
| 18 | AI safety and hallucination risks | 9 | ethics | images only |
| 19 | Environmental impact of large-scale training | 9 | ethics | no hits |

Topic 13 has no owning module. Topics 10 to 12 are only partly covered, by the heatmaps and attention modules.

The slide-to-module mapping for covered topics is in `notes/syllabus-map.md` Section 5.1 and `notes/slide-index.md`. The lecturer's notation is in `notes/notation.md`.

## 4. Data-flow animations

`PROMPT.md` requires a data-flow animation for each listed architecture or pipeline. Twenty animations are built across seven modules. Each one is a labelled-box diagram with packets that carry tensor-shape labels, play, pause, step and reset controls, one caption per step, and clickable boxes that show their math from `js/core`.

| Module | File | Animations |
|---|---|---|
| attention | `js/modules/attention/flows.js` | 1. Attention block (one head); 2. Multi-head attention; 3. Masked self-attention and cross-attention; 4. Transformer encoder layer; 5. Transformer decoder layer |
| lstm | `js/modules/lstm/flows.js` | 1. One LSTM cell; 2. An RNN unrolled through time |
| embeddings | `js/modules/embeddings/flow.js` | Skip-gram network, one training pair |
| tfidf-ngrams | `js/modules/tfidf-ngrams/flow.js` | 1. TF-IDF pipeline; 2. Perplexity pipeline |
| preprocessing | `js/modules/preprocessing/flows.js` | 1. The NLP pipeline; 2. BPE merge loop |
| evaluation | `js/modules/evaluation/flow.js` | The BLEU pipeline, end to end |
| foundation-rag | `js/modules/foundation-rag/flows.js`, `flows-families.js` | 1. RAG pipeline (chunk, embed, index, search, rerank, generate); 2. Vector search, exact and IVF; 3. BERT, an encoder with masked LM; 4. GPT, a decoder with next-word prediction; 5. T5, encoder-decoder; 6. LLaMA, a modern decoder; 7. Agent loop (plan, act, observe) |

Notes:

- BERT, GPT, T5 and LLaMA are four separate animations on the same three-token input. There is no single side-by-side comparison animation.
- The heatmaps, ethics and mock-exam modules have no data-flow animation. `PROMPT.md` does not require one for them.
- The ROUGE LCS table (`js/modules/evaluation/lcs.js`) and the Viterbi trellis in the preprocessing module are step-through visuals outside this list.

## 5. Simplifications

Each entry below is recorded in `DECISIONS.md`.

- Package managers (D1): yarn and uv replace npm and pip, as the user directed after `PROMPT.md` was written.
- Q1 golden value (D2): the core computes the exact output [2.3395, 2.6605]. The page also shows the exam hand-method output [2.3396, 2.6604], which comes from rounding the weights to 4 decimals first. Both are computed live; no value is hardcoded.
- Exam source (D3): `class_materials/sample questions.jpg` matches the typed fallback in `PROMPT.md`, so there are no differences to log. `question_answer.jpg` is an AI-ethics quiz, used in the ethics module.
- Design approval (D4): the user's UI rules ask for approval of `DESIGN.md` Section 1 before building. The `PROMPT.md` autonomy contract applied, so the site was built against `DESIGN.md` without a pause.
- Weights and Unit 7 (D5): module weights use unit hours, with a ×1.5 boost for units that hold exam-observed topics. Unit 7 has no module; its hours are split over three modules.
- Source errors (D6): where a slide's stated answer is wrong, the module uses the recomputed value and shows an "Erratum note" naming the source. Affected: `2_exercises` Ex 3, 5 and 6; `Embeddings_Fundamentals` p.28 (the TF-IDF output); `LSTM.pptx` slide 27 (f_t does not follow from its own W_f and b_f).
- Notation (D7): the LSTM uses the lecturer's stacked-vector form (one weight matrix per gate on [h_{t-1}, x_t], biases b, no peepholes). The separate W and U forms, peepholes and the GRU appear only as Variant notes. TF-IDF is unsmoothed (idf = log10(N / df)); the sklearn smoothed form is a Variant note. Perplexity, ROUGE, P/R/F1, SGNS with unigram^0.75, GloVe, BPE, Viterbi and add-k smoothing are not in the slides, so standard forms are used.
- N-gram vocabulary (D9): with sentence boundaries on, V counts `</s>`; with boundaries off, V is the number of distinct words. Tokenisers accept straight and curly apostrophes inside words.

## 6. Known gaps and limitations

### 6.1 Build and process

- No per-module commits. Per-module git commits were blocked by the user's permission settings during the build (`DECISIONS.md` D8). The user made one baseline commit of the finished work on 2026-12-12, so the spec's "one commit per module" item is not met. The course slides in `class_materials/` are git-ignored and are not in the history.
- No automated accessibility scan. An axe scan (`@axe-core/playwright`) needs a new dev dependency, which has not been approved.

### 6.2 Accessibility and behaviour not covered by automated tests

- The site has not been checked with a real screen reader.
- The contrast of the neutral `--ink` similarity bars has not been measured in both themes.
- In the mock exam, behaviour when browser storage is full, focus return after the confirm dialog, and the sticky clock offset were checked by reading the code only.

### 6.3 Content

- Nineteen syllabus topics have no slide coverage (Section 3.3). Several rest on general knowledge, and the module text says so.
- Unit 9 and some Unit 8 coverage depend on image files in `class_materials/` that were not extracted into text, so the keyword search does not reach them.
- Topic 13 in Section 3.3 (model robustness and debugging) has no owning module.

### 6.4 Scale

- The attention page is about 25,000 px tall, with 400 tab stops. The sections bar (`js/ui/pagenav.js`) gives in-module navigation, but the sub-labs have not been split into sub-pages.

### 6.5 Consolidation backlog (`PROGRESS.md`)

| Item | Status |
|---|---|
| Hoist the duplicated form helpers into `js/ui` | Done. `js/ui/forms.js` replaces the per-module copies. |
| Heatmap scale tokens in `css/tokens.css` | Done. `--c-scale-neg`, `--c-scale-pos` and `--c-cat-1` to `--c-cat-4` exist. |
| Move the field and input styles into `css/components.css` | Done. |
| `--c-ctx` token | Done. |
| `scatter2D` primitive in `js/ui/plots.js` | Open. The embeddings module still has its own SVG scatter plot. |
| Attention page sub-navigation | Partly done. The sections bar exists, but the page is still about 25,000 px tall (Section 6.4). |
| Flaky `toHaveCount` in e2e | Watch item. It was not seen in the 2026-12-12 runs; `playwright.config.js` has no retries. |
| Transient "Failed to fetch dynamically imported module" | Fixed by raising the server's connection queue to 128. |
| `brevityPenalty(0, 0)` header mismatch | Open. The header comment in `js/core/evaluation.js` says c = 0 gives 0, but the code returns 1 when c = r = 0. BLEU is still 0 through p_n, so there is no visible effect. |

## 7. Change log

`DESIGN.md` Section 11 records every module and shared-layer change by date. The 2026-12-12 entries cover all ten modules, the shared layer (forms, page navigation, dialog, sections, plots, the app shell, tokens and component CSS), the review fix pass, and the e2e connection-queue change in `playwright.config.js`.
