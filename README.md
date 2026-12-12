# NLP Study Site: Kathmandu University AIAC 536

An offline, visual-first study website for the AIAC 536 Natural Language Processing course (MTech AI, Kathmandu University). It is built for one goal: answering the exam questions in the style of the sample exam with full marks and with a real grasp of the mathematics behind each answer.

The site is for an MTech AI student who writes Python well, has intermediate machine learning knowledge, and needs to master the NLP topics that the exam tests. It has no framework and no build step. It is a set of static HTML, CSS and ES module files that a local HTTP server serves.

## What the site does

Each module opens with an interactive visual, not with text. You change an input such as a token vector, a weight or a gate value, and the picture and the numbers update at once. Every number on a page is computed live from those inputs by the pure math in `js/core/`. No output is typed in by hand, so a change to an input always reaches every result that depends on it.

The site uses one fixed colour for each concept across all pages. Q is blue, K is orange, V is green, attention weights are purple, and gate values run on a red-to-green scale. The same colours appear in formulas, matrices and diagrams, so a symbol links to its picture.

## Requirements

- Node.js 18 or newer, and yarn. The JavaScript side uses yarn, not npm.
- Python 3.12 or newer, and uv. The Python side uses uv, not pip.
- Chromium, for the Playwright end-to-end tests. Playwright installs it (see Troubleshooting).

## Install

```bash
yarn install    # installs JavaScript dependencies, then runs scripts/vendor.mjs
uv sync         # creates .venv and installs numpy, pymupdf, python-docx and python-pptx
```

`yarn install` runs a postinstall step, `scripts/vendor.mjs`. It copies the KaTeX math renderer from `node_modules/katex/dist` into `vendor/katex/`. The site loads KaTeX from that local copy and never from a CDN. You only need a network connection for the two install commands above. After that the site runs offline.

## Run

```bash
uv run python -m http.server
```

Then open http://localhost:8000 in a browser. To use another port, pass it as an argument, for example `uv run python -m http.server 9000`.

The site must be served over HTTP. It uses ES modules, and browsers block those when a page is opened from `file://`. If you double-click `index.html`, the modules will not load. Stop the server with Ctrl+C.

## Tests

| Command | What it runs |
|---|---|
| `yarn test` | Unit tests, then end-to-end tests. Run this before you commit. |
| `yarn test:unit` | `node --test "tests/**/*.test.js"`: core math against NumPy, golden values, and Python bridge snippets. |
| `yarn test:e2e` | Playwright tests in `tests/e2e/`, in Chromium. Playwright starts its own static server on port 8765. |
| `node --test --test-name-pattern="Q1" tests/golden.test.js` | Only the golden tests whose names match `Q1`. |
| `yarn playwright test tests/e2e/smoke.spec.js` | One end-to-end spec file. |
| `uv run python tests/reference/attention.py` | Prints the NumPy reference JSON for one core module (here `attention`). |

The NumPy references are one file per core module in `tests/reference/`. The JavaScript test harness runs them through `uv` and compares their numbers with `js/core` at a tight tolerance. The end-to-end tests load every module in a browser and fail on console errors, on `NaN` or `undefined` text, or when a golden value is missing from the page. They also change each editable input and check that the dependent outputs change. The pedagogy checks enforce the prose budget, the "In words:" line under each formula, and the minimum of three visuals per module.

To run the end-to-end tests on another port, set `PW_PORT`, for example `PW_PORT=9000 yarn test:e2e`.

## Modules

The sidebar lists the ten modules below in this order. Each module loads on its own, and each entry names the syllabus unit it covers.

1. **Attention and transformers** (Unit 4): Q, K and V, scaled dot-product attention, why the score is divided by the square root of d_k, multi-head attention, sinusoidal positional encoding, masked and causal attention, cross-attention, and the encoder and decoder data flow.
2. **LSTM and sequence memory** (Unit 3): forget, input and output gates, the candidate state, cell and hidden updates, unrolled steps, backpropagation through time, and a GRU comparison.
3. **Embeddings and similarity** (Unit 2): Word2Vec skip-gram, GloVe, FastText, cosine versus dot product versus Euclidean distance, and analogy arithmetic.
4. **Heatmaps and attention maps** (Unit 8): what a heatmap encodes, colour scales, the main uses of heatmaps, and why attention is not the same as explanation.
5. **TF-IDF, n-grams and perplexity** (Units 2, 8): TF-IDF weighting, n-gram models with Laplace smoothing, and perplexity.
6. **Text preprocessing** (Unit 1): tokenisation and byte-pair encoding, fragmentation of Devanagari text, stemming versus lemmatisation, and POS tagging with a Viterbi trellis.
7. **Evaluation metrics** (Unit 8): precision, recall and F1, BLEU with clipping and the brevity penalty, ROUGE, and perplexity.
8. **Foundation models, prompting and RAG** (Units 5-6): masked versus autoregressive models, a BERT, GPT and T5 comparison, zero-shot, few-shot and chain-of-thought prompting, the retrieval-augmented generation pipeline, and vector search.
9. **Ethics, fairness and safety** (Unit 9): embedding-association bias, fairness metrics, and the limits of each metric.
10. **Mock exam** (all units): six generated questions across the modules, a 90-minute timer, and the attempt-any-five rule, with self-marking against the marking schemes.

Each module follows the same eleven-section template. It cites its source in the course materials, or it states "not covered in slides" where the slides say nothing on the topic. Some syllabus topics have no slide coverage. The syllabus map lists them.

## Folder layout

```
index.html              site shell: sidebar, theme, router
css/                    stylesheets, shared tokens and components
js/app.js               startup script
js/core/                pure math, no DOM; imported by the browser and by Node
js/ui/                  shared UI: Stepper, DataFlow engine, plots, KaTeX helpers,
                        glossary tooltips, forms, dialogs
js/modules/             one file per module, plus a folder for each module's helpers
js/modules/registry.js  module list and titles
vendor/katex/           local KaTeX copy, created by scripts/vendor.mjs
tests/core/             node:test tests, one file per core module
tests/reference/        NumPy reference implementations, one file per core module
tests/cases/            JSON cases shared by the JavaScript and Python sides
tests/lib/              test helpers: module loader, reference runner, e2e helpers
tests/e2e/              Playwright end-to-end specs
tests/golden.test.js    golden values for Q1, Q2 and Q3
tests/bridges.test.js   runs each module's Python snippets and compares them with the page
notes/                  study notes: exam analysis, syllabus map, slide index, notation, problem bank
class_materials/        course inputs (syllabus, sample exam images, slides); source only
scripts/                extract_materials.py, extract_pptx_images.py, vendor.mjs
test-results/           Playwright output from each run
```

The extraction scripts in `scripts/` read the course files in `class_materials/` and produce the text used in `notes/`. You do not need to run them to use the site.

## How to study with it

Start each module at the top, where the interactive visual is. Change an input and watch what moves. Then use the Stepper (Play, Pause, Step, Back, Reset, and a speed control) to walk through one computation with real numbers. Read each step's caption before you move on. Click a box in a data-flow animation to see its formula, its "In words" version, and the values it uses for the current input.

Derivations and the Python bridge snippets are in collapsed panels. Open them when you want more depth. Each module also has a 10-mark answer trainer. It shows a model answer in the order Definition, Formula, Intuition, Worked numeric and Conclusion, with the marks for each part and a list of mistakes that lose marks. Use the trainer's timer to practise under exam conditions.

Check your hand answers against the page. The live checker accepts a difference of up to 1e-3. Where a hand calculation rounds an intermediate value, the page shows the exam hand method as well as the exact result. For example, the Q1 output is [2.3395, 2.6605] exactly and [2.3396, 2.6604] when the weights are rounded to four decimals first, as in the exam. Expect that last-digit difference and know where it comes from.

The exam is 50 marks in 90 minutes. You attempt any five of six questions, so each question carries about 10 marks and about 18 minutes. When you are ready for timed practice, open the Mock exam module.

## Project documents

- `DECISIONS.md` records each choice the project made, with the reason and the alternatives. Read it when a result looks unexpected. It explains, for example, why the Q1 output has two values, why yarn and uv replace npm and pip, and where the course slides contain errors that the modules correct.
- `DESIGN.md` describes the colour code, the layout and the components.
- `REPORT.md` is being written. It will record the test results, the slide coverage matrix, the list of data-flow animations, the simplifications made, and the known gaps.
- `notes/` holds the working files behind the site: `exam-analysis.md` (the sample exam, transcribed), `syllabus-map.md` (units, hours and topics without slide coverage), `slide-index.md`, `notation.md` (the lecturer's exact notation and variants), and `problem-bank.md` (every worked example, recomputed).

## Troubleshooting

- **Blank page or module errors in the console.** The site was opened from `file://`. Start the server with `uv run python -m http.server` and open http://localhost:8000.
- **Port 8000 is in use.** Pass another port, for example `uv run python -m http.server 8001`.
- **Math does not render.** Run `yarn install` again. The vendor script stops with "node_modules/katex/dist missing" if the dependencies were never installed.
- **Playwright reports a missing browser.** Run `yarn playwright install chromium` once.
- **The end-to-end run fails to start its server.** Set a free port with `PW_PORT`, for example `PW_PORT=9000 yarn test:e2e`.
