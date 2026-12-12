# Review fix plan

This plan comes from the UX review (2026-12-12). The code-review findings are merged in when they arrive. The session owns this plan.

## Phase A: shared layer (one writer; touches js/ui, js/app.js, css/tokens.css, css/components.css, css/base.css)

1. **`js/ui/forms.js`**, exposed as `ctx.forms`. It replaces the 9–10 per-module `ui.js` copies with one canonical API: `numInput` (validates on change, shows a visible `.fld-err` linked by `aria-describedby`, honours min/max, keeps the focus ring, never announces mid-typing), `rangeField` (`aria-live="off"` on its `<output>`), `textField`, `areaField`, `selectField`, `checkField`, `matrixEditor`, `controls`, `scrollRegion` (`role=group`, named) and one toggle-button rule (constant label plus `aria-pressed`, or a changing label without `aria-pressed`, never both). Provide a compatibility shim that matches the most common existing signatures, so modules can be repointed mechanically.
2. **`js/ui/pagenav.js`**: the sticky "On this page" sections bar, built by `app.js` after `mount()` from `[data-section]` and the level-2 `[data-visual] > h3` and `details > summary` entries. Exam and Trainer quick links. An IntersectionObserver for the current section. `scroll-padding-top` includes the bar height.
3. **Router** (`js/app.js`): `#/<id>/<anchor>` scrolls without remounting when the module is already mounted, and mounts then jumps otherwise. Per-module scroll position is kept in sessionStorage for Back. Any nav-link click closes the drawer. After a second failure, offer a "Reload page" fallback, and run any collected cleanups if `mount()` throws. Add a shell footer with Mark studied, Previous/Next and Sections. The shell loads `css/modules/<id>.css` before `mount()`.
4. **`js/ui/sections.js`**: shared `choice()` (clears stale feedback on change), the answer-key toggle (**collapsed by default**) and the trainer tab strip. The trainer hides the model answer while the timer runs.
5. **`js/ui/dom.js`**: `setText(el, text)`, which does nothing when the text is unchanged.
6. **`js/ui/plots.js`**: a contrast floor in `cellPaint` (≥ 4.5:1 for every cell label; masked label on a solid chip over the hatch). `matrixView` as `role=table` with no roving tabindex. A plot min-width plus an overflow wrapper. `vectorPlot2D` gets a polite status line and handles pointercancel and lostpointercapture.
7. **`js/ui/glossary.js`**: only the first occurrence of a term in a section is a tab stop.
8. **`js/ui/katex.js`**: the formula wrapper is focusable and named when it overflows.
9. **`js/ui/dialog.js`**: promoted from `mock-exam/dialog.js`.
10. **CSS**:
    - `components.css` takes the field block (`.fld*`, `.rg-*`, `.ctl-row`, `[aria-invalid]` plus `.fld-err`, `.mat*`), plus `.choice`, `.problem`, `.answer-key`, `.seg-btn`, `pre`, `.lab-grid` and `.pagenav`.
    - `tokens.css` and DESIGN.md §2 take new tokens: `--c-scale-neg`, `--c-scale-pos`, `--c-cat-1..4`, `--c-cand`, `--c-ref`, `--c-match`, `--c-prob` and `--c-ctx`, with one negative/positive convention site-wide.
    - `base.css` renames the landing `.legend` to `.colour-key` and folds the sticky heights into `scroll-padding-top`.
11. **Landing**: a "Practise" list with Exam and Trainer deep links per module. The mock-exam weak-topic links point to `#/<id>/exam`.

## Phase B: per module (parallel; each writer owns only its module's files)

- Delete `ui.js`, the jump bar, the copied choice/trainer/answer-key code and `loadStyles()`, and repoint imports to `ctx.forms` and `ctx.sections`.
- Swap borrowed colours for the new tokens: heatmaps, evaluation, embeddings, ethics and tfidf-ngrams.
- Use `setText` for status notes that are rewritten on every render (attention position/maps, heatmaps apps).
- foundation-rag: `lab-rag.js:72` live region (debounce or `silently`); F22, where the duplicated inputs in the flows become read-only chips linked to the lab.
- mock-exam: F4 (a "Saved hh:mm" or "Not saved" status line, a `beforeunload` guard while saving fails, and a notice when a stale record is dropped); F5 (the word count and rule are not live per keystroke); F15 (rubric checkbox names); F17 (sticky clock and `--sticky-h`); F20 (warn before a new paper replaces the stored result, with "Back to my results").
- embeddings `sgns.js:117-134` toggle; tfidf-ngrams `ui.js:137-138` and mock-exam `setup.js:72-73` use `aria-disabled` rather than `disabled`.

## Phase C: verification

- Full `yarn test`.
- New e2e checks:
  - Every module's sections bar has at least as many links as `[data-section]`.
  - A deep link keeps a typed value (no remount).
  - An axe scan per module in both themes, if `@axe-core/playwright` can be added as a dev dependency (ask the user first if it needs a download that the classifier blocks).
  - A tab-stop count per module.

## Code-review findings merged (2026-12-12)

Phase A is split into three writers that never share files:

- **A1 core (`js/core/` only, plus the matching `tests/reference`, `tests/cases` and `tests/core` updates by a haiku agent afterwards):**
  - CR1: a new `js/core/answers.js` exports `parseNumbers(text)`. It handles thousands separators `65,536`, fractions `a/b`, a trailing period, `%`, the Unicode minus, and lists separated by `, ; space`; when a comma is ambiguous it tries both readings. `mockexam.js` re-exports it.
  - CR2/3: a new `js/core/text.js` exports `WORD` and `words(text)`: `[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*`, lower-cased. tfidf, lm, heatmaps, embeddings and preprocessing (where it is a word tokenizer) use it.
  - CR6: a new `minMax(arr)` / `maxOf` / `minOf` using a loop, replacing every `Math.max(...arr)` in js/core and js/ui.
  - CR11: `rag.chunkWords` and `chunkCount` guard against non-finite or <1 size and stride.
- **A2 shared UI and shell (`js/ui/`, `js/app.js`, `index.html`, `css/tokens.css`, `css/components.css`, `css/base.css`, `DESIGN.md`):** everything in Phase A above, plus:
  - CR1: `sections.checkAnswer` uses `parseNumbers` from `js/core/answers.js`.
  - CR6/9: plots use `minMax`; guard empty input in `update([])` and `linePlot`; skip or clamp non-finite values.
  - CR7: the shell owns module CSS loading and a `ctx.track(fn)` cleanup registry. It runs every cleanup in try/catch on unmount and on a failed mount. Modules then drop their local `link` and `cleanups` in Phase B.
  - CR12: `vectorPlot2D` handles pointercancel.
  - CR13: the stepper clears on `setSteps([])`; `silently()` no longer swallows user-initiated Step announcements; cache `tokenMs`.
  - CR14: `forms.numInput` shows the error and marks the outputs stale; it does not silently keep old results.
- **A3 harness (`tests/` only, haiku):**
  - CR4: smoke flags `—`, `∞` and `.nan` inside `[data-output]` and `[data-golden]` at the default state, and uses the `.grid td` selector.
  - CR5: dynamic compares within the input's `[data-visual]` (falling back to `[data-section]`), and asserts at least one input was exercised per module.
  - CR8: the pedagogy check opens every data-flow box in every data-flow and fails on "In words: —"; visual counting requires non-empty content.

Phase B additions per module: CR7 (drop local link and cleanups, use `ctx.track`); CR10 (clamp attention exam `d` to ≤ 64); cap the foundation-rag MLM lab at 40 tokens; and a general cap on the size of every free-text box that feeds an n×n visual.

## Harness findings to fix in Phase B (from the stricter A3 harness)

- attention: mark the causal-mask outputs that legitimately show −∞ with `data-allow-na`, and give them an "(masked)" note. The multihead-maps selects 2 and 3 and the data-flow selects in details 3 and 5 must change a `[data-output]` inside their own visual: add a live readout of the selected head, layer or setting and of the value it changes.
- tfidf-ngrams: the perplexity visual legitimately shows ±∞ for unseen n-grams. Mark it `data-allow-na` and add the wording "∞ (unseen n-gram, P = 0)".
- preprocessing: the `#sl-27` prob/log select in pos-lab changes only the trellis. Add a readout such as "best path score: 0.0012 (prob)" vs "−6.72 (log)".
- foundation-rag: the data-flow controls (#tx-55, #rg-56/57, #sl-61, #rg-62/63, #sl-71) change no readout in their visual at the current step. Add a live state summary inside each flow (this overlaps with UX F22: the duplicated inputs become read-only chips plus a live summary).
