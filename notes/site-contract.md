# Site contract

This file is the interface every builder and test agent follows. Change it only through the session that owns the build, and log the change in `DECISIONS.md`.

## File ownership (enables parallel module builds)

| Path | Owner | Notes |
|---|---|---|
| `index.html`, `css/`, `js/app.js`, `js/ui/*`, `js/modules/registry.js`, `DESIGN.md` | foundations | Modules never edit these. Need a new shared primitive? Report it instead of forking one. |
| `js/core/<topic>.js` | the module that introduces the topic | Pure ES module functions. No DOM, no `window`, no imports from `js/ui`. |
| `js/modules/<id>.js` (+ optional `js/modules/<id>/` helpers) | that module | |
| `tests/reference/<topic>.py` | that module | NumPy implementation, independent of the JS. |
| `tests/core/<topic>.test.js` | that module | `node:test`. |
| `tests/cases/<topic>.json` | that module | Shared inputs for JS and Python. |

Module ids, in nav order: `attention`, `lstm`, `embeddings`, `heatmaps`, `tfidf-ngrams`, `preprocessing`, `evaluation`, `foundation-rag`, `ethics`, `mock-exam`.

## Module API

`js/modules/<id>.js` must be importable in Node without a DOM; touch the DOM only inside `mount`.

```js
export const meta = { id, title, unit, hours, sources: ["class_materials/<file> p.N", ...] };
export const glossary = { term: "plain-words definition", ... };   // merged site-wide at runtime
export const bridges = [ { id, title, numpy: "<python source>", torch: "<python source>", expect: () => <JSON value from js/core> } ];
export const problems = [ ... ];   // exam-style items, reused by the mock exam
export function mount(root, ctx) { ... return cleanup; }
```

`ctx` provides `{ katex, glossary, stepper, dataflow, plots, theme, reducedMotion }` from `js/ui`.

## Required DOM markers (checked by tests)

| Marker | Meaning / rule |
|---|---|
| `[data-section="idea|lab|dataflow|stepper|theory|exam|trainer|pitfalls|cyu|python|research"]` | Template sections in this order. `dataflow` required when the topic is in the DATA-FLOW list. `python` and `research` start collapsed (`<details>`). |
| `[data-intuition]` | Intuition box: max 80 words. |
| `[data-prose]` | Visible explanatory prose. Words in non-collapsed `[data-prose]` count toward the 350-word budget. KaTeX, captions, labels and anything inside a closed `<details>` are excluded. |
| `[data-visual="<kind>"]` | Each distinct visual. At least 3 per module. |
| `.formula` + `.in-words` | Every `.formula` block's next element sibling is `.in-words` starting "In words:". |
| `[data-dataflow]` | DataFlow root. Contains `button[data-df-box]` (clickable boxes), `[data-shape]` labels on packets/arrows, and `[data-df-caption]` (current step caption). |
| `[data-stepper]` | Stepper root with Play/Pause/Step/Back/Reset buttons and a speed slider. |
| `input[data-live], select[data-live]` | Editable inputs. Changing any one must change at least one `[data-output]` in the same `[data-visual]` or section. |
| `[data-output]` | Live computed value. |
| `[data-golden="<key>"]` | Golden value text, e.g. `q1-weights`, `q1-output-exact`, `q1-output-hand`, `q2-pe`, `q3-concat`. |
| `[data-source]` | Source citation text in the Core Theory section. |

## Numbers

Every displayed number comes from `js/core` called with the current input values. No literal results in modules. Display with `fmt(x, 4)` from `js/ui/format.js`.

## Colour code (CSS custom properties defined in `css/tokens.css`)

`--c-q` query (blue), `--c-k` key (orange), `--c-v` value (green), `--c-attn` attention weights (purple), `--c-gate-lo`→`--c-gate-hi` gate values (red→green), `--c-pos` position, `--c-emb` embedding, `--c-cell` LSTM cell state, `--c-hidden` hidden state, `--c-grad` gradient, `--c-mask` masked entries. Use the same variable in formulas (KaTeX `\htmlClass`), matrices and diagrams.

## Golden-test core API (fixed so tests and Module 1 can be built in parallel)

`js/core/attention.js` must export:

```js
attention(Q, K, V, { mask = null, roundDigits = null } = {})
// Q: number[] (one query) or number[][]; K, V: number[][] (rows = tokens). d_k = Q row length.
// returns { scores, scaled, weights, output }, each shaped like the query input (vector for vector Q).
// roundDigits: when set, weights are rounded to that many decimals BEFORE multiplying by V (exam hand method).
positionalEncoding(pos, dModel, base = 10000)   // number[] of length dModel, interleaved sin/cos, radians
multiHeadScalar(x, heads)                        // heads: [{wq, wk, wv}] → { heads: [{q,k,v,score,weight,output}], concat }
```

Golden expectations: `attention([2,1], [[1,0],[0,1]], [[3,2],[1,4]])` → scores [2,1], scaled [1.4142,0.7071], weights [0.6698,0.3302], output [2.3395,2.6605]; with `roundDigits: 4` → output [2.3396,2.6604]. `positionalEncoding(2,4)` → [0.9093,-0.4161,0.0200,0.9998]. `multiHeadScalar(3,[{wq:2,wk:1,wv:1},{wq:1,wk:2,wv:3}])` → concat [3,9], every weight exactly 1.

## Test layout

- `yarn test` = `node --test "tests/**/*.test.js"` then `playwright test`.
- `tests/lib/` (harness-owned): helpers to run a module's NumPy reference via `uv run python tests/reference/<topic>.py` (prints JSON) and compare at tolerance 1e-9.
- `tests/golden.test.js`, `tests/bridges.test.js`, `tests/e2e/*.spec.js` (smoke, dynamic-input, pedagogy lint): harness-owned and module-agnostic; they iterate over every module file that exists.
