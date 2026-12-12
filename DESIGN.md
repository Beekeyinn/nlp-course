---
version: 1.0
owner: foundations (AIAC 536 NLP study site)
last_verified: pending (contrast ratios hand-calculated 2026-12-12, including the tokens added in the shared-layer pass; browser, keyboard and axe checks routed to the verification stage)
tokens_source: css/tokens.css
---

# DESIGN.md

## 1. Identity

**Product.** An interactive, offline-capable exam-prep site for Kathmandu University AIAC 536 Natural Language Processing (MTech AI). It is a static site with no framework, no build step and no CDN.

**Audience and context.** One MTech student in Nepal who is fluent in Python and has intermediate ML knowledge. They study on a laptop, sometimes on a phone, often offline, in the weeks before a 90-minute written exam (50 marks, attempt any 5 of 6 questions).

**Primary jobs.**
- Build real intuition for a formula by changing its inputs and watching every dependent number move.
- Practise exam-style problems at the exam's numeric scale and check answers within a tolerance.
- Learn to write a 10-mark answer against a marking scheme and a timer.

**Concept.** A lab notebook where every formula is a live instrument.

**Feel.** Precise, calm, focused. **Anti-feel:** flashy, gamified, corporate-dashboard.

**References.** Loved: Distill.pub articles and 3Blue1Brown-style colour-coded maths. Hated: slide-deck clutter and stock-illustration edtech.

**Visual direction (approved by the build owner under the user's autonomy contract; see DECISIONS.md D4).**
- Paper-warm surfaces and ink text. The page chrome is monochrome on purpose: colour is reserved for meaning, so a coloured thing on screen is always a concept (Query, Key, a gate value), never decoration.
- Headings and the lede use KaTeX_Main (a Computer Modern face) that ships with KaTeX, so the headings match the maths and the site needs no extra font files. Body text and controls use the system sans. Numbers and code use the system monospace with tabular figures.
- Instruments (steppers, data-flow diagrams, plots, checkers) sit on a slightly raised surface with a hairline rule. They are the content; the surrounding page is quiet.
- Light and dark themes are equal citizens. The first load follows `prefers-color-scheme`; the toggle persists the choice.

**The world.** Lab notebook pages, graph paper, pencil annotations, calculator displays, marginal notes, tick marks on a ruler, chalk on a blackboard, a stopwatch, a marking scheme in red ink.

## 2. Tokens

Source of truth: `css/tokens.css`. Nothing outside that file may contain a colour literal, a duration or a size that has a token. This section documents roles and the colour-meaning code; the file owns the values (the hex table below mirrors it for review and must be updated in the same change).

**Role names.**
- Surfaces: `--surface` (page), `--surface-raised` (instruments, sidebar), `--surface-sunk` (inputs, hover, code), `--surface-pop` (popovers, tooltips, chips).
- Ink: `--ink` (text, icons, active state), `--ink-muted` (secondary text), `--rule` (decorative hairlines), `--rule-strong` (control borders, at least 3:1), `--focus` (focus ring).
- Feedback: `--ok`, `--bad`. Always paired with words or a shape, never colour alone.
- Type: `--font-display`, `--font-body`, `--font-mono`; sizes `--fs-xs` to `--fs-2xl`; `--lh-tight`, `--lh-body`.
- Space `--sp-1` to `--sp-8`; radius `--r-s`, `--r-m`, `--r-pill`; `--ring-w`.
- Sizes: `--tap` (2.75rem comfortable target), `--tap-min` (1.5rem, the WCAG 2.5.8 floor, used for dots and checkboxes), `--topbar-h`, `--w-sidebar`, `--w-content`, `--w-prose`, `--w-pop`, `--df-font`.
- Layers: `--z-topbar`, `--z-nav`, `--z-scrim`, `--z-drawer`, `--z-pop`.
- Sticky offsets: `--pagenav-h` and `--sticky-h`. JavaScript sets both on `<html>` (the page nav bar publishes its own height; a module may publish a sticky bar of its own through `ctx.stickyHeight(px)`). Both default to `0px`, and `scroll-padding-top` in `css/base.css` adds them to the top bar height, so a jump never lands under a sticky bar.
- Motion: `--dur-fast`, `--dur-base`, `--dur-packet`, `--dur-hold`, `--dur-step-hold`, `--ease-out`. JavaScript reads the packet and hold durations through `tokenMs()`.

**Colour-meaning code.** One concept, one colour, site-wide, used identically in KaTeX formulas (`\q{}`, `\k{}`, and so on, which emit `c-*` classes), matrices, plots and diagrams.

| Meaning | Token | Light | Dark | Worst-case text contrast, light / dark |
|---|---|---|---|---|
| Query (Q) | `--c-q` | `#1f5fbf` | `#6ea2f2` | 4.97 / 5.50 |
| Key (K) | `--c-k` | `#a64a07` | `#f0913f` | 4.76 / 5.97 |
| Value (V) | `--c-v` | `#1b6b3a` | `#5cc47e` | 5.34 / 6.54 |
| Attention weights | `--c-attn` | `#6a3fb0` | `#a98bf0` | 5.83 / 5.17 |
| Gate low (closed, red end) | `--c-gate-lo` | `#b3261e` | `#f2766a` | 5.33 / 5.13 |
| Gate high (open, green end) | `--c-gate-hi` | `#3a6e12` | `#8fd14f` | 5.01 / 7.70 |
| Position | `--c-pos` | `#0b6b73` | `#4fc3d0` | 5.10 / 6.80 |
| Embedding | `--c-emb` | `#a3246b` | `#ec7fb4` | 5.67 / 5.60 |
| LSTM cell state | `--c-cell` | `#756000` | `#d9b43c` | 4.99 / 7.10 |
| Hidden state | `--c-hidden` | `#475a73` | `#94a3b8` | 5.75 / 5.55 |
| Gradient | `--c-grad` | `#9a2b17` | `#d98a73` | 6.29 / 5.30 |
| Masked entry | `--c-mask` | `#5f636b` | `#9aa0aa` | 4.92 / 5.40 |
| Scale, below zero | `--c-scale-neg` | `#1c6a9a` | `#54aee3` | 4.79 / 5.79 |
| Scale, above zero | `--c-scale-pos` | `#b4400f` | `#f2845a` | 4.66 / 5.57 |
| Group 1 (categorical) | `--c-cat-1` | `#3f4fb0` | `#8d9bf0` | 5.79 / 5.47 |
| Group 2 (categorical) | `--c-cat-2` | `#9a3fa6` | `#d58be0` | 4.71 / 5.82 |
| Group 3 (categorical) | `--c-cat-3` | `#566b0a` | `#b6cf5a` | 4.89 / 8.18 |
| Group 4 (categorical) | `--c-cat-4` | `#0d7059` | `#4cc9a4` | 4.93 / 6.91 |
| Candidate text | `--c-cand` | `#4a4aa8` | `#a2a2f0` | 6.04 / 6.07 |
| Reference text | `--c-ref` | `#7d5a12` | `#dcae55` | 5.13 / 6.93 |
| Match (counted n-gram, matched word) | `--c-match` | `#0f6e46` | `#4fcf8a` | 5.13 / 7.20 |
| Probability (shares of one whole) | `--c-prob` | `#a53a58` | `#f09ab0` | 5.12 / 6.74 |
| Context vector | `--c-ctx` | `#8e3a9b` | `#dc92e6` | 5.31 / 6.30 |

How to read the contrast column: the ratio is for the colour used as text on the least favourable surface of its theme (light: `--surface-sunk` `#ebe8de`; dark: `--surface-pop` `#262b33`). All entries are at least 4.5:1, so every colour is safe as body-size text on every surface. Values are hand-calculated from WCAG relative luminance and still need an automated confirmation (see Section 11). Supporting pairs: `--ink-muted` on `--surface-sunk` is about 6.7:1 (light) and on `--surface-pop` about 6.3:1 (dark); `--rule-strong` against `--surface` is about 3.4:1 (light) and 3.7:1 (dark).

**Negative and positive convention (site-wide).** Below zero is `--c-scale-neg` (cool blue), above zero is `--c-scale-pos` (warm vermilion), and zero is the blank page surface. A diverging scale is always drawn with these two tokens and never borrows `--c-q`, `--c-k` or any concept colour; `plots.SCALE` exposes the two names and `heatmap(..., { diverging: true })` applies them. The blue and warm pair is chosen because it survives the common colour-vision deficiencies, and a negative value always prints its minus sign, so hue is never the only carrier. Every diverging legend says which end is negative.

**Scope of the newer tokens.** `--c-cat-1` to `--c-cat-4` label groups and only ever appear with a printed letter. `--c-cand`, `--c-ref` and `--c-match` belong to the evaluation module, `--c-prob` marks probabilities that add up to one whole (tables, perplexity), and `--c-ctx` marks context vectors beside embedding vectors (`--c-emb`). These tokens sit in hue families that already exist (indigo, bronze, jade, rose, orchid); they are given the same text-contrast floor as the concept colours, and a module must never show two of them side by side as the only distinction.

**Cell labels.** `plots.cellPaint(var, t)` returns `{ bg, fg, ratio, chip }`. When neither ink nor surface reaches 4.5:1 on a mid-tone fill, `chip` is true and the label sits on a solid `--surface-pop` chip (`.cell-chip`, ink text). Masked entries always use the chip over the hatch. `plots.paintCell(el, var, t, label)` does this for any cell.

**Gate scale.** Gate values run from `--c-gate-lo` through to `--c-gate-hi`. Intermediate values are interpolated with `color-mix(in oklch, ...)` so the midpoint passes through amber rather than mud. The gate green is deliberately a yellow-green so it stays distinct from the Value green.

**Gradient convention.** Gradient red sits close to gate-low red, so gradients are always drawn dashed and always point backward in a diagram. The shape carries the meaning where hue alone could blur it.

**Heatmap and matrix cell labels.** Cell fills are a mix of the surface and the concept colour, so label colour is chosen per cell at draw time: whichever of `--ink` or `--surface` has the higher contrast against the resolved fill. Plots redraw when the theme flips.

**Extension policy.** A missing token is proposed by the builder (name, value, reason) and approved by the session owner. It is then added to `css/tokens.css` and this section, with a Section 11 entry. Inline values are never invented. Structural constants allowed in CSS: `1px` hairlines, `0`, `100%`, the 900px and 40rem breakpoints (media queries cannot read custom properties), and SVG user-unit geometry inside plots and diagrams.

## 3. Constants and variables

**Constants (every surface).**
- The colour-meaning code above. No module invents a colour for a concept, and no concept gets two colours.
- Chrome is monochrome: ink on paper. Nothing decorative is coloured.
- The module page order and the `data-section` markers from `notes/site-contract.md`.
- Every formula is followed by an "In words:" line. Every displayed number comes from `js/core` through `fmt(x, 4)`.
- Focus ring: 2px ink ring over a surface-coloured halo, so it reads on every background including coloured chips.
- Visual-first: the interactive visual leads each module; prose stays within the 350-word budget and the Intuition box within 80 words.

**Variables (per module).** The topic, the visuals chosen, the toy numbers, which symbols use which colours from the fixed code, and whether a data-flow diagram is present.

## 4. Layout

**Shell.** At 901px and wider: a fixed-width sticky sidebar (`--w-sidebar`) with the module list, and a sticky slim top bar that holds the theme toggle. The content column is at most `--w-content` wide and centred. Reading prose is limited to `--w-prose` (about 68 characters) while instruments may use the full column.

**Below 900px.** The sidebar becomes a drawer opened from a menu button in the top bar. While open it behaves as a modal: the rest of the page is `inert`, Tab cycles inside the drawer, Escape or the scrim or the close button closes it, and focus returns to the menu button. The drawer is `visibility: hidden` while closed so it leaves the tab order.

**Orientation.** The current module has `aria-current="page"` and a filled marker. A module marked studied shows a check mark. On every route change focus moves to the page's `h1`, and the document title updates.

**Sections bar and footer.** Under the module title a sticky "On this page" bar lists the module's sections (and, for the current section, its parts). When the bar is 40rem or wider it is one inline row of short links with the current section underlined and bold; below that it collapses to a button showing the current section, plus Exam and Trainer quick links, and opens a list that holds the current section's parts above all sections. Closing: Escape (focus returns to the button), a link, a click outside, or focus leaving. The bar sets `--pagenav-h`, so anchors scroll clear of it. A footer closes every module page: Mark as studied, Sections (opens the bar), and Previous and Next module links.

**Deep links.** `#/<id>/<anchor>` scrolls to a section or part inside the module, opens any closed disclosure around it and moves focus to its heading. When the module is already on screen nothing is re-mounted, so typed values stay. Back and Forward return to the scroll position the page had.

**Density.** Calm and generous around instruments, tight inside them. Sections are separated by large space above and small space below headings.

**Wide content.** Data-flow diagrams are inherently two-dimensional: below about 80% of their natural width they scroll sideways inside their frame instead of shrinking the text. Heatmap tables also scroll inside their wrapper. The rest of the page reflows at 320px.

**Representative reference screens.** `index.html#/` (landing, Read archetype) and `dev/primitives.html` (every primitive with toy data).

## 5. Motion

**Budget.** Product and study UI: L0 and L1 only. L2 and L3 do not exist on this site.

**What moves.**
- L1 interface motion: hover and press background change (`--dur-fast`), drawer slide and disclosure chevron (`--dur-base` and `--dur-fast`). Nothing else.
- Jumps to a section or anchor are instant (no smooth scrolling), so there is nothing to switch off for reduced motion. The sections-bar chevron turns with `--dur-fast`.
- Functional motion: data-flow packets travel along edges and steppers advance because they show real computation (`--dur-packet`, `--dur-hold`, `--dur-step-hold`). They are never decorative, and each step has a one-sentence caption.

**Interruption.** Every animation is interruptible: Pause freezes packets where they are, Step and Back cancel the current packet animation and render the new step at once, Reset returns to step 1. Closing the tab or navigating away stops the loop.

**Reduced motion (`prefers-reduced-motion: reduce`).** Autoplay is disabled and the Play button is hidden, leaving Back and Step. Packets jump straight to their end positions, so each step is a static, labelled picture with its caption and numbers. The interface transition tokens collapse to near zero, and a global rule shortens any remaining transition or animation. Changes to the preference are applied live.

**Announcements.** Step captions sit in `aria-live="polite"` regions. When a caption is refreshed because an input changed (not because the user stepped), the region is muted briefly so dragging a slider does not flood a screen reader.

## 6. Surface patterns

- **Landing (`#/`).** Archetype: Read. Job: tell the student what the site is, the exam format, a "Practise" list with Exam and Trainer links for every module, where they are (progress checklist stored in `localStorage`), how to use it, and the colour code. Plain lists and rules, no card grid, no hero statistic. Motion: none.
- **Module page (`#/<id>` or `#/<id>/<anchor>`).** Archetype: Operate with Read sections. Job: build intuition, then drill. Starts with the shell header (title, unit, "Mark as studied"), then the sticky sections bar, then the module's sections in contract order, then the footer. Motion: L1 plus functional animations only.
- **Module loading states.** Loading (status text and static skeleton bars), Not built yet (empty state with a "Check again" button, because modules appear by adding `js/modules/<id>.js`), and Failed to load (alert with the error message and "Try again"; after a second failure also "Reload page"). Every route shows exactly one of these while content is not available. When a mount fails, everything it registered through `ctx.track` is cleaned up first.
- **Dev page (`dev/primitives.html`).** Not linked from the site. Exists so builders can see every primitive.

## 7. Components

All primitives live in `js/ui/`. Modules never edit them; a missing capability is reported to the session owner. Every module receives them on `ctx` as namespaces: `ctx.katex`, `ctx.glossary`, `ctx.stepper`, `ctx.dataflow`, `ctx.plots`, `ctx.format`, `ctx.sections`, `ctx.forms`, `ctx.dialog`, `ctx.dom`, plus `ctx.theme`, the live boolean `ctx.reducedMotion`, `ctx.moduleId`, `ctx.signal` (an `AbortSignal` aborted on unmount), `ctx.track(fn)` and `ctx.stickyHeight(px)`.

**Shell contract.**
- `ctx.track(fn)` is the cleanup registry. Every registered function runs once, newest first, each in its own try/catch, when the module unmounts and also when `mount()` throws. A function registered after that point runs at once.
- The shell loads `css/modules/<id>.css` before `mount()` and removes it on unmount. It reuses a link that already has the same address, so a module that still adds its own link does not create a duplicate and is never styled late.
- A module that renders `[data-section]` blocks gets the sections bar for free. The shell reads `[data-section]` (label from `data-nav-label`, else the h2), the parts `[data-visual] > h3` and `details.collapsible > summary`, and gives each an id in the form `<module>-<section>` or `<module>-<section>-<n>`. The bar and the footer never use `data-section`, `data-visual` or `data-live`.

**DOM helpers (`dom.js`).** `h`, `s`, `uid`, `cssColor`, plus the helpers that every module used to copy: `T` (`String.raw`), `dfn(term, label)`, `store(init)`, `setText(el, text)` (writes only when the text changed, so a status line rewritten on every render does not re-announce), `silently(liveEl, fn)` and `speak(liveEl, fn)` (a user's own action is announced even inside a mute window), `watchOverflow(el, name)` and `recheckOverflow(el)` (a region that overflows sideways becomes focusable and named, and stays out of the tab order when it fits).

**Forms (`forms.js`, on `ctx.forms`).** Every signature below also accepts the older per-module call styles.
- `numInput(value, aria, onInput, { step = "any", min, max, integer, err, ...attrs })` returns the input. `onInput` fires per input event for a valid, in-range number only. An invalid or out-of-range value shows a written `.fld-err` message (linked with `aria-describedby`, announced once when the field is committed, never while typing) that says which value the results still use; the enclosing `[data-visual]` (else `[data-section]`) gets `data-stale`, which greys its `[data-output]` values. `setNum(input, v)` sets a value from code.
- `numField(label, value, onInput, opts)` returns `{ el, input, sync }`. `field(label, value, onInput, attrs)` is the older wrapped label.
- `textInput(value, aria, onInput, attrs)`; `textField(label, value, onInput, { wide = false, lang, placeholder, maxLength, hint } | wide)` returns `{ el, input, sync }`; `areaField(label, value, onInput, rows | { rows, maxLength, hint })` returns `{ el, input, sync }`; a `maxLength` adds a visible "Up to N characters" hint.
- `rangeField(label, { min, max, step, value, show, hint }, onInput)` returns `{ el, input, out, sync, set, setValue, show, setMax, setMin }`. The `<output>` is `aria-live="off"` and the slider carries `aria-valuetext`.
- `selectField(label, options, value, onChange)` returns `{ el, select, setOptions, sync }`; `checkField(label, checked, onChange)` returns `{ el, input, sync }`.
- `matrixEditor(label, M, { cls, name, onChange, rowLabels, min, max, step, integer })` returns the wrapper (`.inputs`, `.sync(M)`); one shared error line serves every entry.
- `controls(...kids)`; `scrollRegion(label, ...kids)` (alias `tableWrap`): a named `role="group"` that becomes focusable only while it overflows.
- Buttons: `button(label, onclick, { primary, cls, aria } | cls)`, `setDisabled(btn, on)` (uses `aria-disabled`, so the button keeps keyboard focus) and `toggleButton(label | [off, on], onChange, { pressed })`. One rule: a constant label carries `aria-pressed`; a label that changes carries no `aria-pressed`. Never both.

**Dialog (`dialog.js`).** `confirmDialog(parent, { title, body, confirm, cancel, danger })` resolves to a boolean. Native modal `<dialog>`: Cancel holds first focus, Escape and a click outside cancel, focus returns to the opener.

**Page nav (`pagenav.js`, used by the shell).** `buildPageNav({ moduleId, root, host, before })` and `jumpTo(root, moduleId, anchor)`.

**Format (`format.js`).**
- `fmt(x, d = 4)`: fixed decimals; never `-0.0000`; NaN, null and undefined give an em dash; infinities give `∞` or `−∞`.
- `fmtHtml(x, d)`: as `fmt`, but a missing value is wrapped in `<span class="nan">` with a title.
- `fmtVec(v, d)`, `fmtMat(M, d)`, `fmtAny(value, d)` (picks by shape).

**KaTeX (`katex.js`).**
- `tex(el, src, { display })`, `texString(src, { display })`.
- `formula(el, src, inWords)`: appends a `.formula` block and a following `.in-words` paragraph beginning "In words:".
- `texVec(v, d, cls)`, `texRow(v, d, cls)`, `texMat(M, d, cls)`: bracketed matrices with every entry wrapped in a colour class such as `"c-q"`. `texGiven(M, cls, { flat: "row" | "column" })` does the same for given inputs with the shortest decimals (0.5, not 0.5000).
- A `.formula` that overflows sideways becomes keyboard-focusable and named "Formula (scrolls sideways)"; when it fits it stays out of the tab order.
- Colour macros usable in any source string: `\q{}`, `\k{}`, `\v{}`, `\attn{}`, `\pos{}`, `\emb{}`, `\cell{}`, `\hid{}`, `\grad{}`, `\mask{}`, `\gatelo{}`, `\gatehi{}`. Trust is limited to `\htmlClass` with a `c-` or `is-` class.

**Glossary (`glossary.js`).** `registerGlossary({ term: "plain-words definition" })`; markup `<dfn data-term="softmax">softmax</dfn>`. Shows on hover and on keyboard focus, Escape dismisses it, only the first occurrence of a term in a section is a tab stop (later ones still show on hover) so the tab order stays short, the pointer may move onto the tooltip, and the term carries `aria-describedby`. The shell attaches glossaries to each module automatically and watches for later changes, so modules only need to register terms (export `glossary`).

**Stepper (`stepper.js`).** `createStepper(root, steps, { onStep })` with steps `{ label, caption, latex, values, highlight }`; controller `setSteps(steps, { keepIndex })`, `goTo`, `next`, `back`, `reset`, `play`, `pause`, `destroy`, `index`, `steps`. Marker `[data-stepper]`. Buttons carry `data-ctl="reset|back|play|step"`; Play is one toggle button that changes its text to "Pause". Arrow keys step inside the component. `values` entries are `[data-output]`.

**DataFlow (`dataflow.js`).** `createDataFlow(root, { boxes, edges, steps, state, onStep })`.
- Box: `{ id, label, x, y, w, h, math(state) -> { tex, inWords, values }, colorVar? }` with x, y the top-left corner in SVG units.
- Edge: `{ from, to, id?, shape(state), via?: [[x, y], ...] }`; the id defaults to `"from>to"`. Keep edges at least 120 units long so packet chips do not collide with boxes.
- Steps: an array or `(state) => array`; step `{ caption, packets: [{ edge, label, shape?, colorVar? }], active: [boxId], values }`. Several packets in one step may share an edge or sit on different edges (split and merge).
- Controller: `update(state)` (recomputes shapes, captions, numbers and the open panel; keeps the step), `setSteps`, `goTo`, `next`, `back`, `reset`, `play`, `pause`, `closePanel`, `destroy`, `index`.
- Markers: `[data-dataflow]`, `button[data-df-box]`, `[data-shape]` on edge labels and packets, `[data-df-caption]`.
- A box opens a non-modal panel (formula, "In words", numbers). Focus moves into the panel; Escape or Close returns focus to the box; pressing the box again toggles it; a pointer press outside closes it. Below 40rem the panel sits in the flow under the diagram.

**Plots (`plots.js`).**
- `heatmap(el, M, { rowLabels, colLabels, colorVar, negVar, diverging, domain, decimals, caption, maxTint, onHover(i, j, v) })` returns `{ update(M, opts), destroy() }`. It is a real `<table role="grid">` (so it is its own accessible table) with roving tabindex and arrow-key navigation; `onHover` fires on pointer and on focus. Cells equal to `null` or `-Infinity` render as masked (hatched, "−∞" on a solid chip); `NaN` and `+Infinity` print as text and are never painted. `diverging: true` (or `negVar: true`) applies the site-wide negative/positive convention. Empty input shows "No data to show." instead of throwing. Wide grids scroll inside their wrapper, which becomes keyboard-focusable only while it overflows.
- `matrixView(el, M, { colorVar, decimals = 4, ... })`: bracketed matrix with lightly tinted entries. A static `role="table"` readout: no roving tabindex, no tab stops.
- `barChart(el, values, { labels, colorVar, colorVars, domain, decimals, title })` returns `{ update(values, opts) }`. A non-finite value draws a zero-height bar labelled with a dash; an empty list shows the empty note.
- `linePlot(el, series, { xDomain, yDomain, xLabel, yLabel, title, marks })` with series `{ name, points, colorVar, dash }`; returns `{ update(series, opts) }`. Non-finite points are dropped; with none left it shows the empty note.
- `vectorPlot2D(el, vectors, { domain, step, onChange(id, { x, y }, all), size })` returns `{ setVectors, vectors, destroy }`. Drag a tip, click the plot to move the active tip (single-pointer alternative to dragging), or focus a tip and use arrow keys (Shift for ten times the step). A polite status line says where the tip ended up (after a drag ends, a click or a key press, never per pointer move). A drag also ends on `pointercancel` and `lostpointercapture`.
- SVG plots have a minimum width of 80% of their natural width and sit in a `.plot-scroll` frame, so on a narrow screen they scroll sideways instead of shrinking their text.
- `cellPaint(cssVar, t)` returns `{ bg, fg, ratio, chip }`; `paintCell(el, cssVar, t, label)` paints a cell and keeps its label at 4.5:1 or better. `SCALE` is `{ neg, pos }`, the two variable names of the diverging convention.

**Sections (`sections.js`).**
- `scaffold(root, { skip, titles })` returns `{ idea, lab, dataflow, stepper, theory, exam, trainer, pitfalls, cyu, python, research }` section bodies in contract order. `python` and `research` are closed `<details>`.
- `section`, `intuition`, `prose`, `source`, `visual(parent, kind, { title, caption })`, `collapsible(parent, summary)` produce the contract markers.
- Each `[data-section]` carries `data-nav-label` (a short name for the sections bar; a custom section title replaces it). `SECTION_TITLES` exports the default titles.
- `checkAnswer(input, expected, tol = 1e-3)` is DOM-free and testable in Node. A text answer is parsed with `parseNumbersAll` from `js/core/answers.js` (thousands commas, fractions, a trailing period or `%`, the Unicode minus; the reading with the expected count wins). `checker(root, { label, expected, tol, steps })` is the answer box with "Reveal next step"; `expected` may be a function so the answer stays live. Editing the box clears an old verdict.
- `choice(parent, { q, options: [{ text, ok?, why? }], why })` is a radio question with a Check button; changing the pick clears the old feedback.
- `answerKey(parent, { title, hint, open = false })` returns `{ el, body }`: a native `<details class="answer-key">` that starts closed, so practising is not spoiled. Put the live key in `body`.
- `tabs(parent, { label, tabs: [{ label, panel }], initial, onSelect })` returns `{ el, select, index }`: ARIA tabs with arrow keys, Home and End, and a roving tabindex.
- `answerTrainer(root, { modelAnswer: [{ part, text, marks, tex?, inWords?, earn? }], mistakes, minutes = 18, hideWhileTiming = true })`: model answer and marking-scheme tabs, a countdown with start, pause and reset, and a time-up message in a `role="alert"` region. While the timer runs the model answer is replaced by a note (write first, compare after); pause, reset or time-up shows it again, and a polite status line announces each change.

**Shared behaviour.** Buttons and inputs use `--tap` as the minimum size; icon-only buttons have an accessible name; focus is always visible. Plot helpers draw text in SVG user units and cap their width so text never exceeds its design size.

## 8. Voice

Short sentences, everyday words, one idea per paragraph. Define a term on first use in a plain phrase and add it to the glossary. Controls name their action ("Reveal next step", "Check", "Start timer"). Numbers before symbols.

- Empty: "This module has no content yet. It will appear here as soon as `js/modules/<id>.js` exists."
- Error: "<Module> failed to load. Something went wrong while loading this module. Your progress is safe." followed by the real error text and "Try again".
- Checker success: "Correct: within ±0.001." Checker failure names which numbers are off, not their values: "Not yet: #2 is off by more than 0.001."
- Time up: "Time is up: 18 minutes used. Stop writing and check your marks."

## 9. Rejected patterns

- **Coloured chrome.** Brand colour on buttons, links or navigation would blur the colour-meaning code. Chrome stays ink on paper.
- **Gamification** (streaks, badges, confetti, XP bars). Conflicts with the calm, focused feeling. Progress is a plain checklist.
- **Decorative motion and animated loading.** Every motion must show a real computation; the loading state is static.
- **Card grids and hero statistics.** The landing page uses lists and rules. Exam facts are a plain definition list, not big numerals.
- **CDN assets or web fonts.** The site works offline; fonts come from KaTeX and the system.
- **Emoji or glyphs as icons.** Icons are authored SVG at one stroke weight.
- **Hue-only distinctions.** Gradient is dashed, masked cells are hatched, active steps carry a thicker border, success and failure carry words.
- **A second colour for an existing concept** (for example a different blue for Q on one page).

## 10. Workflow

1. Read this file and the golden pages: `index.html` at `#/`, `dev/primitives.html`, and `notes/site-contract.md`.
2. Identify the archetype (Read for landing and theory, Operate for labs and exam tools) and apply its motion budget from Section 5.
3. Write a short plan: the page's job, real content, wireframe, which visual leads, which colours from the fixed code, and where functional motion occurs.
4. Check the plan against Sections 3, 5 and 9; revise anything generic.
5. Build using tokens and the shared `js/ui` primitives only. Report a missing primitive instead of forking one.
6. Screenshot at 1440px and 375px (and 768px if a layout changes there), in both themes; critique the three weakest moments; fix.
7. Append a log entry to Section 11.

## 11. Decision log

| Date | Surface | Decision | Reason and evidence | Owning section |
|---|---|---|---|---|
| 2026-12-12 | Foundations (shell, tokens, `js/ui`, dev page) | First DESIGN.md. Monochrome chrome, fixed colour-meaning code with hand-calculated AA contrast in both themes, KaTeX_Main for display type, HTML-table heatmap, foreignObject buttons for data-flow boxes, drawer-as-modal below 900px. | Build owner, acting under the user's autonomy contract (DECISIONS.md D4), answered the bootstrap questions from the brief. Contrast ratios calculated by hand from relative luminance; a browser check, keyboard walk-through, 1440px and 375px screenshots in both themes, and an automated contrast scan are still to be run by the verification stages. | Sections 1, 2, 4, 7 |
| 2026-12-12 | Module 4 (heatmaps), `css/modules/heatmaps.css` | Generic data heatmaps use a neutral ink ramp (`--ink` over `--surface`), not a concept colour; attention maps keep `--c-attn`, embedding similarity `--c-emb`. Diverging scales use `--c-scale-neg` and `--c-scale-pos`, not `--c-q` and `--c-k`. Every heatmap carries a stepped legend built with `cellPaint`. A colour-vision viewer (SVG `feColorMatrix` filters from `CVD_MATRICES`, plus greyscale) lets the student check scales; numbers are printed as well, so hue is never the only carrier. Categorical swatches use `--c-cat-1..4` with a printed letter, not `--c-q`, `--c-k`, `--c-v` and `--c-emb`. | Build owner brief; DESIGN.md Section 9 (hue-only distinctions rejected). Open question for foundations: add dedicated `--c-scale-neg` and `--c-scale-pos` tokens so the diverging pair is not borrowed from Q and K, and a `--c-cat-1..4` set for categorical labels. Contrast of the legend swatches, the filter output and both themes are unverified (no browser run by the builder). | Sections 2, 7, 9 |
| 2026-12-12 | Module 3 (embeddings), `css/modules/embeddings.css`, `js/modules/embeddings/` | Embedding vectors use `--c-emb` everywhere. Centre vector e (table E) is a filled dot, context vector u (table U) is a ring: shape carries the difference, not hue. Pull (label 1) is a solid ink line, push (label 0) a dashed ink line. Diverging heatmaps use `--c-scale-neg` and `--c-scale-pos` (not `--c-emb` and `--c-mask`). The context table is `--c-ctx`. Training trails are faint `--c-emb` lines; the loss curve is ink. Hand-made vectors and the two vectors a, b in the cosine lab share `--c-emb` and are told apart by tip labels. Reduced motion hides "Run" (autoplay), leaving Step, Train 1 epoch and Train 10 epochs. | Builder, following Section 10. Section 9 forbids hue-only distinctions and a second colour for an existing concept, so the context table is not given a new colour. Open question for foundations: a dedicated `--c-ctx` token, and a negative-side token for diverging scales, would remove the `--c-mask` borrow. Contrast, 320px reflow, keyboard walk of the scatter, the draggable plots (arrow keys exist on tips) and both themes are unverified: the builder could not run a browser. | Sections 2, 3, 9 |
| 2026-12-12 | Module 2 (LSTM), `css/modules/lstm.css`, `js/modules/lstm/` | Gates are valves: a butterfly valve whose bar is across the flow when the gate is 0 and along it when 1, filled on the red to green gate scale (`--c-gate-lo` to `--c-gate-hi`, mixed in oklch) with the number printed beside it, so hue is never the only carrier. The cell state is a belt in `--c-cell`, the hidden state `--c-hidden`, candidate and crates carry their value as text. Gradients (BPTT, gradient-path plot) are dashed `--c-grad`/series lines. The cell diagram is a custom SVG because DataFlow boxes cannot take a live gate colour; the DataFlow animations (one cell, RNN unrolled) keep the shared look. Diagrams keep a 40rem minimum width and scroll sideways rather than shrink text. The gradient plot shows log10 of the products because `linePlot` has no log axis. | Builder, following Section 10 and Section 9 (no hue-only meaning, no second colour for an existing concept). Open questions for foundations: DataFlow box colour from live state, a log-axis option in `linePlot`, and moving the duplicated generic form CSS and helpers (`.fld`, `.ctl-row`, `.mat`, `rangeField`, `gateTable`-style tables) out of module files. Unverified: `color-mix(in oklch)` rendering, 375px and 1440px layout, keyboard and screen-reader walk, contrast of valve bars against `--surface-pop` in both themes; the builder could not run a browser. | Sections 2, 7, 9 |
| 2026-12-12 | Module 5 (TF-IDF, n-grams, perplexity), `css/modules/tfidf-ngrams.css`, `js/modules/tfidf-ngrams/` | Raw and intermediate quantities (count matrix, TF, IDF, bigram counts, MLE bars) use a neutral `--ink-muted` tint; only the final document vectors and TF-IDF weights use `--c-emb`, and probabilities that add up to 1 (smoothed table, P(next given previous), the perplexity pipeline) use `--c-attn`, because they are shares of one whole just as attention weights are. The query vector in the vector-space plot uses `--c-q`. Document vectors are drawn with `vectorPlot2D` as non-draggable arrows in a two-word slice; labels round to one decimal, so exact coordinates are always listed as numbers beside the plot. Perplexity is shown beside a die (bars of face probabilities) as the branching-factor intuition. Controls that cannot act in the current state are `disabled` (log base and sort under the scikit-learn formula, the loaded-die slider while the die is fair). | Built from the Module 1 reference without a browser: layout at 1440px and 375px, both themes, keyboard walk through the document and sentence editors, the sideways scroll of wide count matrices and axe contrast are still to be checked by the verification stages. | Sections 2, 4, 7 |
| 2026-12-12 | Module 7 (evaluation), `css/modules/evaluation.css`, `js/modules/evaluation/` | Candidate and reference have no colour of their own in the fixed code, so the module borrows `--c-q` for the candidate and `--c-k` for the reference, as plain "this side" hues and never as Query or Key (same precedent as the heatmaps module). They appear only as a 4px left bar on n-gram chips, as dot and packet colours in the BLEU data flow, and in a few formula spans; chip text stays `--ink` so contrast never depends on a tinted fill. Credit is carried by words and shape, not hue: each candidate n-gram chip says "counted", "clipped" or "no match", clipped chips have a dashed border, a hatch and a line-through, counted chips a light `--c-v` tint. LCS table: the cell being filled has a heavy inset frame and names its source ("diagonal + 1", "from above", "from left"); its source cell has a dashed frame; after the fill the traceback path is framed and matched words are tinted `--c-v` and bold. Confusion-matrix diagonal: a `--c-v` tint plus a thicker input border, and the caption says the diagonal is correct. Score bars and the F-beta curve use `--ink`; precision and recall are dashed `--ink-muted` lines labelled at their ends. The brevity-penalty node of the pipeline uses `--c-grad`. Open question for foundations: dedicated `--c-cand` and `--c-ref` tokens (and a "match" token) so the Q and K borrow can go. Unverified: 375px and 1440px layout, both themes, keyboard walk through the editors, the LCS table and the data-flow panel, hatch contrast, axe scan; the builder could not run a browser. | Built from the Module 1 reference and DESIGN.md Section 10 without a browser; Section 9 (no hue-only distinctions, no second colour for an existing concept) is the reason credit is carried by text and shape. | Sections 2, 3, 7, 9 |
| 2026-12-12 | Module 9 (ethics), `css/modules/ethics.css`, `js/modules/ethics/` | Group A and group B in fairness bars use `--ink` and `--ink-muted` (no colour code exists for groups; shape and the printed letters carry identity, not hue). The WEAT embedding heatmap borrows `--c-emb` for positive and `--c-mask` for negative, per the embeddings precedent. The impossibility demo uses one shared slider whose label and range follow a "hold equal" select, so no live input is ever hidden. Fairness tolerance is a visible slider and every verdict prints "holds", "does not hold" or "not defined" as words. Grid-intensity presets (hydro, world, coal) are labelled illustrative with assumptions listed. Wide tables sit in a focusable scroll region (`tabindex="0"`, `role="region"`). Open: a dedicated group token is a foundations decision. Not verified in a browser or by contrast tooling by the builder; routed to the test and review stages. | 6, 9 |
| 2026-12-12 | Module 6 (preprocessing), `css/modules/preprocessing.css`, `js/modules/preprocessing/` | No colour is added and none of the fixed concept colours is borrowed: the whole module is ink on paper. Symbol chips carry status by weight and border (merged = bold, subword = dashed border, newest merge = heavy outline) and every table row prints its own words. The Viterbi trellis is an SVG in monochrome: a node being computed has a thick border, nodes not yet computed are dashed and show a dot, unreachable nodes are dashed and say "no path", back-pointers are thin lines and the final best path is the heaviest stroke with bold values; candidate lines being compared are dashed. Every node prints its number and its back-pointer as text, and the trellis `aria-label` says the numbers are repeated in the readout below. Devanagari code points sit in one bordered card per grapheme cluster; a virama has a dashed underline and a vowel sign a dotted one, and each card prints code point, UTF-8 bytes and kind, so the picture needs no colour. Nepali text carries `lang="ne"`. The trellis, the editable HMM tables and wide data tables sit in focusable scroll regions (`tabindex="0"`, `role="group"`, labelled) and keep a minimum width instead of shrinking text. Grapheme counts show both the browser's `Intl.Segmenter` and the pure rule set so a mismatch is visible. Open question for foundations: a primitive for a small trellis or lattice diagram, DataFlow box colour from live state, and moving the duplicated generic form CSS out of module files. | Built from DESIGN.md Sections 9 and 10 without a browser. Unverified: 375px and 1440px layout, both themes, the keyboard walk through the three HMM tables, the trellis stepper and the problem cards, contrast of the dashed strokes and muted pointer text, how `Intl.Segmenter` splits the Nepali sentence in each engine, axe scan; the builder could not run a browser or any command. | Sections 2, 7, 9 |
| 2026-12-12 | Module 8 (foundation models, prompting, RAG), `css/modules/foundation-rag.css`, `js/modules/foundation-rag/` | Reuses existing meaning, adds no colour: embedding and TF-IDF vectors use `--c-emb`, attention and mask visibility grids use `--c-attn` (every cell prints 1 or a masked hatch), the search query marker borrows `--c-q` as a plain "this is the query" hue and never as Query. Probabilities and recall use a neutral `--ink` ramp. Visible-versus-hidden words are carried by border style (solid tint, dashed outline, heavy outline for the masked slot) plus a screen-reader prefix, not hue alone. In the vector-search scatter, scanned versus skipped is filled versus hollow, true neighbour found versus missed is a solid versus a dashed ring (missed also takes `--bad`), and probed cells are filled squares. Variant and Erratum notes use a 1px `--rule` border on `--surface-sunk`. Unverified (no browser run by the builder): all layouts at 375px and 1440px in both themes, keyboard order in the labs and flows, screen-reader announcement of the sentence strip and tables. | Section 3 colour code, Section 7 components, Section 9 rejected patterns |
| 2026-12-12 | Module 10 (mock exam), `css/modules/mock-exam.css`, `js/modules/mock-exam/` | Archetype Operate; no colour added and no concept colour borrowed: the module is ink on paper. Charts are HTML tables with CSS bars, not SVG text, so labels reflow at 320px: coverage uses an outline bar (syllabus weight) against a solid bar (this paper), pacing is a five-slot track whose fill is time used, the results bar is solid for marks earned and hatched for marks lost. Every bar prints its number and every status is a word (counted, not counted, skipped, ahead, behind), never hue alone. No motion at all (no pulsing clock, no animated bars); the clock updates as text. The clock is a `role="timer"` output with `aria-live="off"`; a separate polite region announces slot changes and the 10, 5 and 1 minute marks. Confirmations (finish, discard attempt, discard result) use the native `<dialog>` with `showModal()`, Cancel holds initial focus, Escape cancels and focus returns to the opener. Marking is a fieldset of checkboxes (24px targets, labelled rows), numbers are marked automatically. Wide tables sit in focusable scroll regions. The sticky status bar is sticky only from 40rem up. Open question for foundations: a shared native-dialog confirmation primitive, a shared bar-table primitive, and a native-form (`.fld`, number, textarea) stylesheet so modules stop copying them. | Built from DESIGN.md Sections 9 and 10 without a browser. Unverified: 320px and 1440px layout in both themes, keyboard walk through the exam and marking phases, dialog focus return, screen-reader behaviour of the timer and live region, hatch contrast of the results bar; routed to the test and review stages. | Section 3 constants, Section 5 motion (none), Section 9 rejected patterns; `frontend-ux-principles` and accessibility floors: feedback, confirmation on destructive action, keyboard and focus on overlay |
| 2026-12-12 | Shared layer (`js/ui/forms.js`, `pagenav.js`, `dialog.js`, `sections.js`, `plots.js`, `js/app.js`, tokens, base and component CSS) | Answers the "open question for foundations" items in the rows above: one forms API (`ctx.forms`) replaces the ten per-module `ui.js` copies; a sticky sections bar, deep links `#/<id>/<anchor>`, scroll memory and a module footer in the shell; `ctx.track` cleanup registry and shell-owned module CSS; `choice`, a closed-by-default answer key, tabs and a trainer that hides the model answer while the timer runs; one dialog; the diverging convention `--c-scale-neg` / `--c-scale-pos`, plus `--c-cat-1..4`, `--c-cand`, `--c-ref`, `--c-match`, `--c-prob`, `--c-ctx`; label contrast floor in `cellPaint` through a solid chip; empty and non-finite input guards in every plot; first occurrence of a glossary term is the only tab stop. | UX and code review of 2026-12-12 (`notes/review-fix-plan.md`, Phase A). New-token contrast is hand-calculated (Section 2 table); the sections bar layout (inline row at 40rem and wider, dropdown below), its sticky height, the focus and Escape behaviour, the stale-output styling, chip legibility at mid tints, 320px reflow, both themes and a screen-reader pass have not been run in a browser. Modules still carry their own `ui.js` and local CSS links until Phase B. | Sections 2, 4, 6, 7 |
| 2026-12-12 | Module 7 (evaluation), `css/modules/evaluation.css`, `js/modules/evaluation/` | Phase B repoint. Supersedes the row that borrowed `--c-q` and `--c-k`: candidate uses `--c-cand`, reference `--c-ref`, counted or matched n-grams, matrix diagonal and LCS matches `--c-match`; the brevity-penalty node and packets carry no colour (was `--c-grad`). Formula candidate and reference terms use `\htmlClass{c-cand}` and `\htmlClass{c-ref}`. The clipped-chip hatch is neutral ink, not `--c-mask`. Hue is never the only carrier: chips keep the status word, a dashed border and a struck-through gram. Local `ui.js`, jump bar, `choice`, trainer tabs and answer-key toggle replaced by `ctx.forms` and `ctx.sections`. Free text capped at 300 characters (120 in exam editors, ROUGE keeps 8 words). Not yet checked in a browser. | Sections 2, 7 |
| 2026-12-12 | Module 9 (ethics), `css/modules/ethics.css`, `js/modules/ethics/` | Phase B repoint. The WEAT word-vector heatmap uses the diverging convention (`diverging: true`: `--c-scale-neg` below zero, `--c-scale-pos` above), and the association-score bars take the same two colours by sign; the caption says which end is negative. Group A and group B bars use `--c-cat-1` and `--c-cat-2` (chosen over ink and ink-muted because the printed "A" and "B" labels still carry identity, so hue is a second cue; titles do not name colours). Local `tableWrap` became `forms.scrollRegion`; the debias button is a constant-label `toggleButton`; lean inputs honour min -1 and max 1; energy and FLOPs inputs gained sane maxima. Not yet checked in a browser. | Sections 2, 7 |
| 2026-12-12 | Module 1 (attention), `js/modules/attention.js`, `js/modules/attention/`, `css/modules/attention.css` | Phase B repoint to the shared layer: local `ui.js`, jump bar, `loadStyles()`, copied choice, trainer tabs and answer-key toggle removed; forms, `ctx.sections.choice/tabs/answerKey` and `ctx.track` used instead; generic CSS deleted. Answer keys on the exam cards now start closed. The causal-mask readouts that print −∞ carry `data-allow-na` and say "(masked)". Multi-head and decoder-flow token selects now drive a labelled readout in their own figure. Exam `d` is capped at 64, the position and trap status notes use `setText`. | `notes/phase-b-brief.md`, `notes/review-fix-plan.md` (harness findings, CR7, CR10). Not run in a browser by the builder: tab order of the nested trainer tabs, closed answer key with golden values inside `<details>`, page-nav entries for the five data-flow panels. | Sections 4, 7 |
| 2026-12-12 | Module 2 (LSTM), `js/modules/lstm.js`, `js/modules/lstm/`, `css/modules/lstm.css` | Phase B standard repoint: `ui.js` split into `util.js` (LSTM-only: gate colour, gate table, TeX lines) plus `js/ui/forms.js` and `js/ui/dom.js`; jump bar, `loadStyles()`, copied choice, trainer tabs and answer-key toggle removed; `ctx.track` and shell CSS loading; generic CSS deleted. | `notes/phase-b-brief.md`. Not run in a browser by the builder. | Sections 4, 7 |
| 2026-12-12 | Module 5 (TF-IDF, n-grams, perplexity), `js/modules/tfidf-ngrams.js`, `js/modules/tfidf-ngrams/`, `css/modules/tfidf-ngrams.css` | Phase B repoint. Colours: n-gram, smoothed and perplexity probabilities (bars, tables, curve, flow boxes, `\htmlClass{c-prob}`) move from `--c-attn` to `--c-prob`. TF-IDF weight and document vectors, cosine bars and tables, and the data-flow boxes for them move from `--c-emb` to `--c-cat-1`, with the query point in the vector plot on `--c-cat-2` (was `--c-q`). Reason: a TF-IDF vector is a sparse count-based vector, not a learned embedding, and the query is not an attention Query; `--c-cat-1` and `--c-cat-2` are group colours and are used only beside the printed labels D1, D2 and q, per the scope rule in Section 2. Also: local `ui.js` deleted (list editor and word-cap helper kept in `lists.js`), add/remove buttons use `aria-disabled`, every free-text box feeding a table is capped at 40 words and says so, perplexity outputs carry `data-allow-na` with the wording "∞ (unseen n-gram, P = 0)", answer keys are collapsed by default. | `notes/phase-b-brief.md`. Not run in a browser by the builder. | Sections 2, 7 |
| 2026-12-12 | Module 6 (preprocessing), `js/modules/preprocessing.js`, `js/modules/preprocessing/`, `css/modules/preprocessing.css` | Phase B repoint. No colour change (module stays ink on paper). Local `ui.js` deleted (chips, matrix table, capped text field in `parts.js`); jump bar, `loadStyles()`, copied choice, trainer tabs and answer-key toggle replaced by the shared ones; free-text boxes capped at 40 space-separated tokens with a visible hint; the POS lab Arithmetic select now changes a "best path score" readout ("0.0012 (probability)" or "−6.72 (log)") and the lab values carry `data-allow-na` for a zero-probability path. | `notes/phase-b-brief.md`. Not run in a browser by the builder. | Sections 4, 7 |
| 2026-12-12 | Module 3 (embeddings), `js/modules/embeddings/` | Cosine and similarity bars use neutral `--ink`, not `--c-emb`. The "True context word o" box and packet and the "Loss J" box carry no colour. `--c-emb` stays on the vectors themselves. The cosine status note uses `setText`. | Review fix pass (notes/review-fix-plan.md, Phase B) | Sections 2, 7 |
| 2026-12-12 | Module 4 (heatmaps), `js/modules/heatmaps/` | The co-occurrence sentence and the confusion label boxes are capped at 40 words or labels, with a visible hint (previously 200 and 160 characters). The empty-vocabulary state destroys the old map first. The exam number field uses `forms.field`. | Review fix pass (notes/review-fix-plan.md, Phase B) | Section 7 |
| 2026-12-12 | Module 5 (TF-IDF and n-grams), `js/modules/tfidf-ngrams/` | Probability inputs in the practice cards step by 0.05 instead of 1. The n-gram lab sentence list is capped at 80 words in total, with a visible note and an inline error that keeps the last valid corpus. | Review fix pass (notes/review-fix-plan.md, Phase B) | Section 7 |
| 2026-12-12 | Module 7 (evaluation), `js/modules/evaluation/` | Store subscriptions are registered for cleanup. The perplexity readout words a zero probability as "∞ (P = 0)". | Review fix pass (notes/review-fix-plan.md, Phase B) | Section 7 |
| 2026-12-12 | Module 8 (foundation models, prompting, RAG), `js/modules/foundation-rag/` | Cosine bars and the MLM visibility grid use neutral `--ink`. The "seen" token is a 12% `--ink` tint with an `--ink-muted` border, replacing borrowed `--c-emb` and `--c-attn`. Real attention and embedding packets keep their colours. The orphaned local `ui.js` is deleted. | Review fix pass (notes/review-fix-plan.md, Phase B) | Sections 2, 7 |
| 2026-12-12 | Module 9 (ethics), `js/modules/ethics/` | Store subscriptions are registered for cleanup. The risk-match select uses `forms.selectField`. | Review fix pass (notes/review-fix-plan.md, Phase B) | Section 7 |
| 2026-12-12 | Module 10 (mock exam), `js/modules/mock-exam/` | The module moves onto the shared layer: `ctx.track`, the shared confirm dialog, `sections.choice`, `forms.js` helpers and `dom.store`, with `setText` for output. A visible notice appears when an out-of-date saved attempt is discarded. A "Saved hh:mm" or "Not saved" line is not a live region; only failure and recovery are announced. A leave-page guard is active only while saving fails. The word count and rule line are not live. Rubric checkboxes are named with the question number and part. The exam clock bar sticks below the sections bar and publishes its height. New paper, Retake and Retry weak topics confirm with "Back to my results" before replacing a stored result. Unavailable buttons use `aria-disabled` and say why. The essay box is capped at 6000 characters. Weak-topic links go to each module's exam problems. | Review fix pass (notes/review-fix-plan.md, Phase B) | Sections 4, 7 |
| 2026-12-12 | Test harness, `playwright.config.js` | The e2e web server raises the connection queue to 128. The default of 5 reset connections when a page's module imports arrived in a burst, which made modules fail to mount. | Review fix pass (notes/review-fix-plan.md, Phase B) | — |
