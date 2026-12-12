# Phase B brief: repoint one module to the shared layer

Your dispatch prompt names your module ids. You own ONLY `js/modules/<id>.js`, `js/modules/<id>/**` and `css/modules/<id>.css` for those ids, plus append-only rows in DESIGN.md §11. Never edit `js/ui/*`, `js/core/*`, `js/app.js`, the shared CSS or `tests/*`. Other writers are repointing the other modules at the same time. If the shared layer has a real bug, report it with file:line; don't patch it.

Read first: DESIGN.md §2 (tokens and the negative/positive convention), §4 and §7 (the shell contract, `ctx.forms`, `ctx.dialog`, `ctx.track`, `ctx.sections.{choice,tabs,answerKey,answerTrainer}`, pagenav), then `notes/review-fix-plan.md` (Phase B, the code-review additions and the harness findings), then your module's files.

For each of your modules:
1. **Delete the local `ui.js`.** Repoint imports to `ctx.forms` (or `js/ui/forms.js`) and `js/ui/dom.js` (`T`, `dfn`, `store`, `setText`). Wide text fields now need `{wide:true}`.
2. **Drop the local `loadStyles()`, `<link>` and `cleanups` array.** Register every listener, timer, subscription, stepper and dataflow `destroy` with `ctx.track(fn)`. The shell loads your CSS.
3. **Delete the local jump bar.** The shell's page nav replaces it. Replace the local `choice()` in `cyu.js`, the copied trainer tabs and the answer-key toggles with `ctx.sections.choice`, `tabs`, `answerKey` (collapsed by default) and `answerTrainer` (which hides the model answer while timing).
4. **Remove duplicated generic CSS** (`.fld*`, `.rg-*`, `.ctl-row`, `.choice`, `.problem`, `.answer-key`, `.seg-btn`, `pre`, `.lab-grid`) from your module CSS. It now lives in `css/components.css`. Keep only genuinely module-specific rules.
5. **Colours:** never borrow `--c-q`, `--c-k`, `--c-v`, `--c-emb`, `--c-mask`, `--c-grad` or `--c-attn` for a concept that isn't Q, K, V, an embedding, a mask, a gradient or attention. Use the new tokens (`--c-scale-neg/pos`, `--c-cat-1..4`, `--c-cand`, `--c-ref`, `--c-match`, `--c-prob`, `--c-ctx`). Use `paintCell` for custom coloured cells.
6. **Status lines** rewritten on every render use `setText`. Never put `aria-live` on an element that updates per keystroke.
7. **Bound every free input** that feeds an allocation: cap free-text boxes that feed n×n visuals at 40 tokens and say so in the UI, and clamp numeric editors to sane maxima.
8. **Keep the live-input contract.** Every `input[data-live]`/`select[data-live]` must change a `[data-output]` inside its own `[data-visual]` (else its own `[data-section]`). Outputs that legitimately show −∞, ∞ or "—" get `data-allow-na` plus wording that explains why.
9. **Keep all `data-*` markers** the tests rely on (`data-section`, `data-visual`, `data-output`, `data-golden`, `data-live`, `data-dataflow`, `data-df-box`, `data-shape`, `data-df-caption`, `data-stepper`, `data-intuition`, `data-prose`, `.formula` + `.in-words`).

Verify with `PW_PORT=<your port> yarn playwright test -g "<id>"` and `node --test "tests/**/*.test.js"`. You may run these if your tools allow it. If you cannot, say so; the session will run them.

Report in under 250 words per module: the files deleted and changed, the module-specific fixes done, the test results if run, and anything you could not do.
