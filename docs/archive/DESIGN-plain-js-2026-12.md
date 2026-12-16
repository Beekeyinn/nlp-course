> Archived 2026-12-13. This file documents the design of the old static plain-JS site (paper-warm, ink on paper). The React "Dark studio" redesign is specified in the repository root `DESIGN.md`. The old site keeps working from its own CSS (`css/tokens.css`).

---
version: 1.0
owner: foundations (AIAC 536 NLP study site)
last_verified: pending (contrast ratios hand-calculated 2026-12-12, including the tokens added in the shared-layer pass; the new page shell is built but not yet run in a browser, so layout, motion, keyboard and axe checks are routed to the verification stage)
tokens_source: css/tokens.css
status: Section 1 and the "Approved 2026-12-12" blocks in Sections 2 to 10 were approved by the user on 2026-12-12 (restructure to Unit > Topic > Subject, see DECISIONS.md D10). The page shell is built (Section 11, last row); Unit 1 content pages are built on top of it next.
---

# DESIGN.md

## 1. Identity

> **Approved 2026-12-12 by the user.** This Section 1 replaces the previous one, which is kept at the end of this section under "Superseded". The restructure is recorded in DECISIONS.md D10. Sections 2 to 10 carry matching additions, each marked "Approved 2026-12-12". The text beside those additions describes the ten current module pages and stays valid for them (Units 2 to 9 still use them) until each unit is rebuilt.

### 1.1 Purpose and audience

**Product.** An interactive, offline-capable exam-prep site for Kathmandu University AIAC 536 Natural Language Processing (MTech AI). It is a static site with no framework, no build step and no CDN.

**Why the structure changes.** The student found the ten long module pages overwhelming: each page held a lab, a data flow, a step-through, theory, exam problems, a trainer, pitfalls, questions, Python and research panels, all at once. The new direction keeps every instrument that teaches and removes the pile-up. The syllabus becomes the path, each page covers one subject, and the figure that explains the text stays beside it while the text is read.

**Audience and context.** One MTech student in Nepal who is fluent in Python and has intermediate ML knowledge. They study on a laptop, sometimes on a phone, often offline, in the weeks before a 90-minute written exam (50 marks, attempt any 5 of 6 questions). Sessions are short: one subject per sitting is the target.

**Primary jobs.**
- Follow the syllabus in its own order, basic to advanced, and always know where they are, what is behind them and what is next.
- Understand one subject in one sitting: read a few short passages while the figure beside them moves in step with the text.
- Watch real computation: data flows and step-throughs whose numbers come live from `js/core`.
- Practise exam-style problems at the exam's numeric scale and check answers within a tolerance.
- Learn to write a 10-mark answer against a marking scheme and a timer.
- Check understanding at the end of each topic, then rehearse a whole paper in the mock exam.

**Concept.** A guided lab notebook: one short page per syllabus subject, where the figure beside the text moves as you read and every number in it is computed live.

**Feel.** Precise, calm, focused, fluid. **Anti-feel:** flashy, gamified, corporate-dashboard, decorative. Motion belongs to the concept, not the page: the page is still, and the figure moves to show what changed in the idea.

**References.** Loved: Distill.pub articles (a sticky figure beside the text) and 3Blue1Brown-style colour-coded maths. Hated: slide-deck clutter and stock-illustration edtech.

**Visual direction (unchanged from the previous Section 1, see D4).** Paper-warm surfaces and ink text. Chrome is ink on paper with one accent colour per unit (Section 2.2); colour inside figures carries meaning and always sits beside a printed word. Headings use KaTeX_Main; body uses the system sans; numbers and code use the system monospace with tabular figures. Instruments sit on a slightly raised surface with a hairline rule. Light and dark themes are equal citizens.

**The world.** Lab notebook pages, graph paper, pencil annotations, calculator displays, marginal notes, tick marks on a ruler, chalk on a blackboard, a stopwatch, a marking scheme in red ink. New with this direction: a slide projector held beside the page, a ruler sliding along a line of text, tracing paper laid over a figure.

### 1.2 Information architecture: Unit > Topic > Subject

The content follows the nine syllabus units strictly in the syllabus order, and within each unit from basic to advanced. The tree has 9 units, 32 topics and 94 subjects (counted from `js/curriculum.js` on 2026-12-13; the user's brief of that date said 90, which the manifest does not match, see DECISIONS.md D12; Units 2 to 9 are a provisional outline that each unit's builder may reshape when it is rebuilt). One page exists per subject. Unit 1 has 4 topics and 11 subjects.

| Unit | Syllabus title | Hours |
|---|---|---|
| 1 | Foundations of NLP and Linguistics | 5 |
| 2 | Statistical NLP and Text Representation | 5 |
| 3 | Neural Networks for NLP | 5 |
| 4 | Attention Mechanisms and Transformers | 6 |
| 5 | Foundation Models and Large Language Models | 6 |
| 6 | Generative AI, Prompt Engineering, and RAG | 6 |
| 7 | NLP Applications and Multilingual NLP | 5 |
| 8 | Evaluation, Explainability, and Responsible AI | 4 |
| 9 | Ethics, Safety, and Emerging Trends | 3 |

Rules.
- A unit holds topics, a topic holds subjects, and each topic ends with a Check page of 5 to 6 understanding questions. The Check page is part of the path but is not a subject.
- Shared material is placed once and linked from elsewhere: perplexity sits at the end of Unit 2's language-model topic and Unit 8 links to it; Nepali and Devanagari tokenisation sits in Unit 7; retrieval metrics sit in Unit 6; agentic AI sits in Unit 9. The shared trainers (attention Q1, LSTM Q4, embeddings Q5) are split so each subject carries its own.
- One curriculum manifest (`js/curriculum.js`, Section 7) is the single source for the tree: ids, titles, syllabus wording, and which parts each subject has. The sidebar, Previous and Next, progress and the landing page all read it.
- The sidebar shows the tree as an outline. The current unit is open and the others are closed; topics list their subjects; the current subject carries `aria-current="page"`.
- Previous and Next run along the whole path (subject, subject, topic Check, next topic's first subject, and so on, across unit boundaries). The footer names what lies across a topic or unit boundary.
- Each subject has a "studied" mark that the student sets. Each unit shows progress as text ("3 of 11 subjects studied"), with a bar as a secondary cue. Nothing is locked: any subject can be opened at any time.
- The mock exam stays a standalone page outside the tree.

### 1.3 The subject page

A subject page holds, in this fixed order, only the parts that fit the subject. Theory appears on every subject. The others appear only where the subject has a computation or an exam use. Pitfalls are not a part: each one sits on the beat it clarifies (rule 3 below).

| Part | Job | Appears when |
|---|---|---|
| Theory | Explain the idea in short beats, each a label and a bulleted list of points, beside an animated concept figure. Formulas use the lecturer's notation with an "In words:" line. | Every subject |
| Data flow | Animate an architecture or pipeline: boxes, packets with live shape labels, a caption per step, clickable boxes that show their math. | The subject is a pipeline or an architecture |
| Step | Step through a small computation with real numbers, with the formula revealed alongside and the intermediate values visible. | The subject has a hand computation |
| Exam | Exam-style problems at sample-exam scale with a live checker, "reveal next step" and a closed answer key. | The subject can be examined by computation |
| Trainer | The 10-mark answer trainer: model answer, marking scheme, mistakes that lose marks, an 18-minute timer. | The subject is a likely long-answer question |

A Check page closes each topic: 5 to 6 questions (multiple choice, one numeric with the live checker, a "what breaks if" item), feedback on each answer, and a plain "n of m correct" summary with a retry.

Hidden for now, with the code kept: the free-play Interactive lab sections, the Python bridge panels and the Research depth panels. The concept visuals that lived in the labs (about 68, such as attention maps, the LSTM cell, the TF-IDF table and the BLEU chart) are kept and become the animated Theory figures.

Length budgets (proposed, enforced later by a new lint): Theory prose about 300 words per subject, each beat's points at most 60 words in total, the opening idea line at most 40 words. Derivations stay in collapsed "Show derivation" panels. Every formula keeps its "In words:" line.

**Content rules (user direction, 2026-12-13; DECISIONS.md D12).** These four rules override the earlier ones and apply to every subject.

1. **Self-contained.** The site never cites class materials. No "the slides say" or "slides call", no `Source: class_materials/<file> p.N` line and no "not covered in slides". `class_materials/` is reference for the author only. Old `js/modules` pages were scrubbed too (2026-12-13, DECISIONS.md D12 amendment): per-problem source spans removed from exam renderers, `source()` helper removed, about 130 visible strings reworded. Non-rendered `source:` data fields remain as author metadata. Tests forbid `[data-source]` and class-material wording on subject pages and old module pages, sharing the regex in `tests/lib/patterns.js`. Old module pages stay reachable until their unit is built.
2. **Figures show the process, not the theory.** A Theory figure, Data flow or Step shows live values and what happens at each step. Definitions, rules and reasons live only in the written beats.
3. **Pitfalls sit on the section they clarify.** A pitfall is an item-level field on a theory or step item and renders as a "Pitfall" callout inside that beat. There is no closing Pitfalls part. Add a pitfall only where the trap is real; do not pad to a count.
4. **Theory is bullets.** Each theory item carries `points: string[]`, rendered as a list (`ul.beat-points`). Every unit is migrated (R-11, 2026-12-13): no code path reads a theory item's `text` or a subject-level `pitfalls` array, and the `pitfalls` part is gone.

### 1.4 Layout: reading with a figure that follows

Each part is a short scrolling section, not a tab and not one part at a time. Its text is a column of beats (a beat is one short passage tied to one state of the figure).

- **Wide (content column of 50rem or more and a viewport at least 36rem tall).** Text on the left, the part's figure on the right. The figure is sticky: it stays on screen while its part's text scrolls, then is released at the end of the part and scrolls away while the next part's figure arrives. This applies to Theory figures, the Data flow animation, the Step stepper, and any Exam problem that has a visual. Parts with no figure (Pitfalls, most Exam statements, Trainer) use one column; the Trainer keeps its timer bar sticky instead.
- **The figure also follows the text.** When a beat reaches the reading band, the figure moves to that beat's state: the stepper or data flow goes to that step, a Theory figure plays that beat's motion. The figure always keeps its own controls (Back, Step, Play, Reset, Replay), and they work by keyboard. Using them takes control away from the scroll until the student presses "Follow text" again.
- **Narrow (below the threshold, which includes every viewport at or under 900px).** The figure sits above its text in normal flow, with no sticky behaviour. It is moved by its own controls, and its caption states the current beat in one sentence. Section 4 gives the exact threshold, which is set by the width of the content column, not the viewport, so a narrow window, a large zoom or a short viewport all stack safely. On subject pages the sidebar collapses to a thin rail above 900px (Section 4), so the two-column layout starts from about 900px.

### 1.5 Motion language

**Motion belongs to the concept, not the page (user direction, 2026-12-12, DECISIONS.md D11).** The page does not animate: no entrance or scroll-triggered effect on panes, sections or figures, and no page-change transition. What moves is what changes in the idea being taught, and only inside a figure.

- When a figure goes from one state to the next (a beat change by scroll, button or key; a stepper or data-flow step; Replay) it animates what changed, not its frame. A merged pair slides together and fuses, a sentence splits into tokens, a suffix strips off, a tag drops onto its word, a trellis cell fills and the best path draws, a tree grows from its root, a dependency arc is drawn from head to dependent, entity brackets close over their words, shared words light up and a score counts, a timeline era grows to its last year, a packet travels between boxes with its shape label. Each takes 200 to 700ms, eases out, never loops, and the newest state wins.
- Scroll still selects the figure's state (the beat in view). That is content. The figure then animates its own change, and nothing else on the page moves.
- Interface feedback stays: hover, focus and press colour, the drawer and rail, a disclosure chevron, at most 200ms.
- Page changes swap at once. The sticky figure simply sticks and releases.
- Browser-native tools only: the Web Animations API, and CSS transitions for feedback. No animation library, no new dependency, no network. No View Transitions API and no scroll-driven animation.
- `prefers-reduced-motion` (and the site switch) shows the end state of every change at once, with step-through controls. Section 5 holds the rules.

### 1.6 What stays invariant

- The colour-meaning code (Section 2): Q blue, K orange, V green, attention purple, gates on the red-to-green scale, and every other fixed colour. A new part or figure never invents a colour for an existing concept and never reuses a fixed concept colour for another meaning.
- WCAG 2.2 AA, keyboard and focus management on every overlay, feedback on every mutation, undo or confirm on every destructive action, and loading, empty and error states on every data view. Motion adds no exception to any of these.
- Every displayed number is computed live from `js/core` and formatted with `fmt`. No output is hardcoded, and figure motion is a function of state, so the same state always draws the same picture.
- Offline: no CDN, no web fonts, no new dependency. The site runs from `python -m http.server`.
- Light and dark themes, reflow down to 320px, and visible focus everywhere.

### 1.7 Decisions (resolved by the user, 2026-12-12)

1. **Motion budget.** First approved as drafted (L2 for figures and page changes). Narrowed by the user on 2026-12-12 (D11): L2 explanatory motion inside figures only, no page motion, L1 for feedback, L3 (decorative or ambient) still banned. See Section 5.
2. **Two-column threshold.** Decided: the desktop sidebar collapses to a thin rail on subject and Check pages above 900px, with a toggle (keyboard operable, `aria-expanded`, remembered on this device), so two columns work from about 900px. Below 900px the existing drawer applies and the figure stacks above its text. The two-column decision is a container query on the subject page at 50rem, not 56rem, because a 901px viewport minus the rail leaves about 50rem. See Section 4.
3. **Motion switch.** Decided: a "Reduced motion" switch in the top bar, remembered on this device, in addition to `prefers-reduced-motion`. Either one being on gives the reduced experience; `ctx.reducedMotion` reflects both live. Section 5.
4. **Check pages and progress.** Decided: a Check page records its own last result ("5 of 6") and does not count toward unit progress, which counts subjects only.
5. **Old links and marks.** Decided: old addresses `#/<module>/<anchor>` redirect to the first subject of the unit that replaces the module, once that unit is built (so only `#/preprocessing...` redirects while Unit 1 is the only rebuilt unit); modules not yet rebuilt keep their old pages. The old module-level "studied" marks are cleared once on upgrade, because a module covers several subjects; the mock exam's saved attempt is kept.

<details>
<summary>Superseded: previous Section 1 (approved by the build owner under D4, kept for reference)</summary>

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
- Paper-warm surfaces and ink text. (Superseded for subject pages by D11: one accent colour per unit, a colour per part and meaning colours in figures, Section 2.2. The old module pages keep the ink-on-paper rule.)
- Headings and the lede use KaTeX_Main (a Computer Modern face) that ships with KaTeX, so the headings match the maths and the site needs no extra font files. Body text and controls use the system sans. Numbers and code use the system monospace with tabular figures.
- Instruments (steppers, data-flow diagrams, plots, checkers) sit on a slightly raised surface with a hairline rule. They are the content; the surrounding page is quiet.
- Light and dark themes are equal citizens. The first load follows `prefers-color-scheme`; the toggle persists the choice.

**The world.** Lab notebook pages, graph paper, pencil annotations, calculator displays, marginal notes, tick marks on a ruler, chalk on a blackboard, a stopwatch, a marking scheme in red ink.

</details>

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
- Motion: `--dur-fast`, `--dur-base` (feedback), `--dur-packet`, `--dur-hold`, `--dur-step-hold`, `--ease-out`, and the concept set `--dur-beat`, `--stagger`, `--ease-in-out`. JavaScript reads durations through `tokenMs()`.
- Palette (Section 2.2): ten pigments `--p-*`; `--unit-1` to `--unit-9` and `--accent`; `--part-*`; `--tag-*`, `--ent-*`, `--rel-*`, `--node-*`, `--era-*`, `--st-*`, `--m-*`; `--success`, `--warning`, `--studied`.
- Subject page: `--w-subject`, `--w-beat`, `--w-rail`, `--beat-min-h`, `--figure-top`, `--figure-max-h`.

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

### 2.2 Palette (added 2026-12-12, DECISIONS.md D11: "use more colour, not only black and white")

Ten pigments sit in `css/tokens.css` (`--p-*`, light and dark). Every other new colour token is an alias of a pigment, so one hue is checked once. Each pigment was solved in OKLCH to at least 4.6:1 as text on a surface darker than any real light surface (`#e3dfd2`) and lighter than any real dark surface (`#2c3139`), so it also holds on tinted panes and chips. Ratios below are against the real worst surface (light `--surface-sunk` `#ebe8de`, dark `--surface-pop` `#262b33`), hand-calculated from WCAG relative luminance by script; an automated browser scan still has to confirm them (Section 11).

| Pigment | Token | Light | Dark | Worst text contrast, light / dark |
|---|---|---|---|---|
| Azure | `--p-azure` | `#0b66a0` | `#529fdd` | 5.01 / 4.99 |
| Teal | `--p-teal` | `#0f6d69` | `#4fa7a2` | 5.02 / 5.00 |
| Green | `--p-green` | `#1a7037` | `#59aa6d` | 5.01 / 5.01 |
| Olive | `--p-olive` | `#626614` | `#999e52` | 4.99 / 4.99 |
| Amber | `--p-amber` | `#825a0b` | `#bc924e` | 5.01 / 4.99 |
| Vermilion | `--p-vermilion` | `#aa3606` | `#f0764f` | 5.29 / 5.02 |
| Crimson | `--p-crimson` | `#a92e52` | `#f0708c` | 5.35 / 5.02 |
| Magenta | `--p-magenta` | `#993f89` | `#d778c4` | 5.00 / 5.00 |
| Violet | `--p-violet` | `#6d51ac` | `#a48aea` | 5.00 / 5.02 |
| Slate | `--p-slate` | `#546376` | `#8b9baf` | 5.00 / 5.02 |

All pairs are above the 4.5:1 text floor and the 3:1 non-text floor. Rules of use:

- A pigment is a border, a stroke, a fill, a bar or a short label. Running text on a tint (chip, pane, verdict box) is `--ink` or `--ink-muted`, so the tint never lowers a text ratio. A chip is a 12% tint of its colour over `--surface-pop` with a coloured border and left edge.
- Colour never stands alone. Every colour has its word (the tag under a word, the entity type in its bracket, the relation on its arc, the legend) and a shape cue where status is meant (bold, dashed, double, dotted, wavy underline). Each figure with meaning colours shows a small legend (`.u1-legend`).
- The fixed concept colours of the table above are unchanged and are not reused for another meaning. The pigments sit in hue families the concept colours already use (a blue, a teal, a green), so they are never shown beside the matching concept colour in one figure, and they are separate tokens with different values.
- Unit pages only. The old module pages stay ink on paper.

**Chrome.** `--unit-1` to `--unit-9` are aliases of azure, teal, green, olive, amber, vermilion, crimson, magenta and violet. `--accent` is the current unit's colour: `js/app.js` sets `<html data-unit="n">` on a unit page and `js/ui/tree.js` sets it on each unit in the contents tree; `css/base.css` maps it. It colours the unit's bar and name in the contents, the current-page dot, the progress fill, the breadcrumb links, the rule under the page title, the figure note's edge and bar fills. `--part-theory` (violet), `--part-dataflow` (teal), `--part-step` (amber), `--part-exam` (magenta), `--part-trainer` (olive) colours a small bar before each part heading, the active beat's rule, the figure's top edge and 6% of its surface, and (in a data flow) the active box, edge and plain packets. `--part-pitfalls` (vermilion) is not a part colour: it is the pitfall callout's tint (10% over `--surface-pop`) and its 1px border (45% mixed with `--rule`). `--studied` (green) is the studied tick and checkbox; `--success` (green) and `--warning` (amber) are the left edge and a 12% tint of a Check verdict, whose words "Correct." and "Not yet." stay in ink.

**Meaning colours in figures (Unit 1).** `data-hue` on a chip, bracket, arc or band sets `--h` in `css/pages/u1.css`; status classes set it too (`is-win` green, `is-miss` crimson, `is-new` azure, `is-merged` amber, `is-sub` teal), and a hue beats a status.

| Figure | Colour carries | Tokens |
|---|---|---|
| Timeline (1.1.1) | Era 1 to 4: band, event dots, event chips | `--era-1` amber, `--era-2` teal, `--era-3` azure, `--era-4` violet |
| Pipeline (1.1.2) | The stage the sentence is in (azure marker); tags in the last stage by class | `--st-new`, `--tag-*` |
| Tokenization (1.2.1) | Subword piece, punctuation split off, distinct type, n-gram | `--st-sub` teal, `--st-new` azure, `--st-win` green |
| BPE (1.2.2) | Base symbol (ink), merged symbol and the pair that just fused (amber) | `--st-merged` amber |
| Stemming (1.2.3) | Stem kept (teal), suffix removed (crimson, struck through), lemma (amber), not a word (crimson) | `--m-stem`, `--m-cut`, `--st-merged`, `--st-miss` |
| POS (1.3.1) | Tag class: noun, verb, determiner, adjective, adverb, preposition, other function word | `--tag-noun` azure, `--tag-verb` vermilion, `--tag-det` olive, `--tag-adj` green, `--tag-adv` teal, `--tag-prep` violet, `--tag-other` magenta |
| Viterbi (1.3.2) | Best path (azure), column being computed and its candidates (amber) | `--st-path`, `--st-now` |
| Parsing (1.3.3) | Node kind: phrase (violet) or word tag (teal), words in ink. Arc relation: subject, object (vermilion), modifier (green), function link (violet); the tag under each word by class | `--node-phrase`, `--node-pos`, `--rel-core`, `--rel-mod`, `--rel-fn` |
| NER and WSD (1.4.2) | Entity type PER azure, ORG violet, LOC green, DATE amber, other magenta; B outlined, I plain, O grey; Lesk word shared with the context (green) | `--ent-*`, `--st-win` |
| Semantics, rules (1.4.1, 1.4.3) | Status only: fired and right (green), wrong or missed (crimson), derived (teal), new (azure) | `--st-*` |

**Approved 2026-12-12 and built: tokens for the subject page and the motion language.** All of these are in `css/tokens.css` and mirrored here. The palette added later (D11) is in Section 2.2. The follow chip and the state chips still use ink, rules and `--surface-raised` and carry their meaning in words and shape.

| Token | Value | Reason |
|---|---|---|
| `--dur-beat` | `480ms` | A figure moves from one beat's state to the next (valve turns, bar grows, highlight slides). Middle of the 300 to 600ms range in Section 5. |
| `--stagger` | `60ms` | Delay between items of one sequence inside a figure (tags landing word by word, arcs drawn one after another). `stagger(i, cap)` in `js/ui/motion.js` caps a run, so a long list never drags. |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | State tweens inside a figure, where start and end are both at rest. |
| `--w-subject` | `78rem` | Subject-page content cap. `--w-content` (66rem) leaves the figure about 28rem, too narrow for a data-flow diagram. At a 1440px viewport the column is about 73rem, so the cap bites only on larger screens. |
| `--w-beat` | `34rem` | Text column width in the two-column layout. Shorter than `--w-prose`; beats are at most 60 words. |
| `--beat-min-h` | `clamp(14rem, 36svh, 24rem)` (stale) | Superseded 2026-12-13. Beat heights are now literal clamps in `css/components.css`: a driven beat (`[data-drives]`) is `clamp(7rem, 20svh, 11rem)`, a bare beat (`[data-bare]`) is `clamp(4rem, 11svh, 6.5rem)` (Section 7, shared helpers). No rule reads `--beat-min-h`; the token value is stale and is an open clean-up (retire it, or move the clamps back into the token). Beats without a driven figure use natural height. |
| `--figure-top` | `calc(var(--topbar-h) + var(--pagenav-h) + var(--sticky-h) + var(--sp-4))` | Derived, not new geometry. It equals the `scroll-padding-top` in `css/base.css`, so the pinned figure and a jump target sit on the same line and neither hides under a bar. |
| `--figure-max-h` | `calc(100dvh - var(--figure-top) - var(--sp-4))` | The pinned figure never exceeds the visible area. A taller figure scrolls inside itself (a named, focusable region). |
| `--w-rail` | `3.75rem` | Added in the build (user decision 2). Width of the collapsed contents rail: `--tap` plus `--sp-2` either side, so its toggle keeps a full-size target. |

Reduced motion: under `prefers-reduced-motion: reduce`, and when `<html data-motion="reduced">` is set by the site's Reduced switch, `--dur-beat` collapses to `0.01ms` and `--stagger` to `0ms`, together with `--dur-fast` and `--dur-base`. The block is written twice in `css/tokens.css` (and the global shortening rule twice in `css/base.css`) because a media query cannot join an attribute selector. JavaScript reads durations through `tokenMs()` and also checks `reducedMotion()`.

Structural constants (media and container queries cannot read custom properties), alongside the existing 900px and 40rem breakpoints: the two-column threshold is a container query on the subject page at `50rem` combined with `(min-height: 36rem)`; below either, the figure is not pinned and the layout stacks. The threshold is 50rem, not the 56rem first proposed, so that a 901px viewport with the contents rail collapsed still gets two columns (user decision 2). The rail default is `(min-width: 1280px)`: open at 1280px and wider, collapsed below, unless the student chose.

## 3. Constants and variables

**Approved 2026-12-12: constants and variables of the subject page.** These replace the "module page order", "visual-first" and word-budget constants below once Unit 1 ships. The constants below them that this block does not mention still apply.

Constants of every subject page:
- The part order and the `data-section` ids: `theory`, `dataflow`, `step`, `exam`, `trainer`, in that order (`PART_ORDER` in `js/curriculum.js`), each present only when the subject needs it. `theory` is always present. There is no `pitfalls` part; pitfalls render on their beats (Section 1.3, rule 3). (The current `stepper` id becomes `step`.)
- The part structure: a heading, then the figure (when the part has one), then the beats. Figure first in the document order, on the right in the wide layout, above the text in the narrow layout (Section 4 explains the order).
- The sticky figure behaviour, its follow and manual states and its controls (Section 7), and the motion catalogue (Section 5).
- Every formula has an "In words:" line. Every number comes from `js/core` through `fmt(x, 4)`.
- The length budgets and the content rules of Section 1.3 (no class-material citation anywhere on the site).
- The breadcrumb (unit, topic) above the title, the studied mark and the Previous and Next footer.

Variables of a subject page: which parts are present, which figure each part uses, the number and wording of beats, the toy inputs, which fixed colours the symbols use, and whether the Exam part has a visual of its own.

**Constants (every surface).**
- The colour-meaning code above. No module invents a colour for a concept, and no concept gets two colours.
- Chrome is ink on paper. Colour is an accent per unit, a colour per part and the meaning colours of figures (Section 2.2). Nothing decorative is coloured, and no colour stands without a printed word.
- The module page order and the `data-section` markers from `notes/site-contract.md`.
- Every formula is followed by an "In words:" line. Every displayed number comes from `js/core` through `fmt(x, 4)`.
- Focus ring: 2px ink ring over a surface-coloured halo, so it reads on every background including coloured chips.
- Visual-first: the interactive visual leads each module; prose stays within the 350-word budget and the Intuition box within 80 words.

**Variables (per module).** The topic, the visuals chosen, the toy numbers, which symbols use which colours from the fixed code, and whether a data-flow diagram is present.

## 4. Layout

**Approved 2026-12-12 and built: shell tree, subject page grid and stacking rules.** The paragraphs below this block describe the current module pages. Where they conflict with this block, this block applies to subject pages. The drawer behaviour, orientation rules and wide-content rules below are kept.

**Sidebar as a tree.**
- Order: Overview, then the nine units, then the Mock exam, then (until their units are rebuilt) a closed "Old module pages" disclosure. Each unit is a disclosure button with `aria-expanded` and its progress as text ("3 of 11 subjects studied", with a thin bar as a secondary cue). A unit that is not rebuilt reads "Old pages, not rebuilt yet" instead. The current unit is open on load; the student may open others. Opening a unit lists its topics; each topic lists its subjects and its Check page, which shows its last result ("5 of 6") once there is one. At most one topic of the open unit is expanded by default (the current one).
- A subject link shows its number and name ("1.2.2 Byte-pair encoding") and a check mark when studied. The current subject has `aria-current="page"`. A subject that is not written yet is still a link and shows its page's "Not written yet" state, with a button to the old module page that covers it, so nothing is locked.
- The tree is keyboard operable with ordinary Tab order and Enter or Space on disclosure buttons. It does not use the ARIA tree role, which would require arrow-key management for about 90 subjects and gives no benefit here. Below 900px the same tree lives in the drawer, with the existing modal behaviour.
- **Rail (above 900px, on subject and Check pages).** The contents collapse to a thin column holding one toggle button ("Contents", `aria-expanded`, `aria-controls` the tree body, with a tooltip). The choice is remembered on this device (`nlp.rail`); with no choice the rail is open at 1280px and wider and collapsed below. Landing, old module pages and the mock exam always show the full sidebar. A collapsed tree is `display: none`, so it leaves the tab order. From 901px to 1099px the opened rail is an overlay, not a re-flow: the page keeps the rail's width, and opening floats the tree over the text as a modal like the drawer (page behind `inert`, Tab stays inside, Escape or the scrim closes it, focus returns to the toggle). This choice is not remembered. After any rail change the scroll watchers re-read the reading band.

**Subject page structure.**

```
header      breadcrumb (Unit 1 > 1.2 Morphology)   h1 (1.2.2 Byte-pair encoding)   [Mark as studied]
parts bar   Theory | Data flow | Step | Exam | Trainer   (the existing sticky bar, now listing parts; no Pitfalls entry)
part        h2
            grid:  figure (sticky pane)  |  beats (text column)
            ...one part per section, in the fixed order...
footer      Mark as studied   Previous: <name>   Next: <name>   (names the topic or unit boundary when crossed)
```

**Two-column grid.** The subject page is a named inline-size container (`subject`), as the page nav already is. At a container width of 50rem or more (and a viewport 36rem tall or more) each part with a figure is a two-column grid: the beats in the left column (5 parts of 12, at most `--w-beat`), the figure in the right column (7 parts of 12), with `--sp-6` between them, inside `--w-subject`. The figure is `position: sticky` at `top: var(--figure-top)` with `max-block-size: var(--figure-max-h)`. Sticky positioning is contained by its own part's grid, so the figure releases when the part ends and the next part's figure arrives from below with no scripting. A taller figure scrolls inside itself; that region is named and focusable only while it overflows (the existing `watchOverflow` rule). A part without a figure is one column, `--w-prose` wide.

**Document order and focus order.** In the markup each part reads heading, figure, then beats. In the wide layout the grid places the figure in the right column, so the Tab order moves to the figure's controls before the text's links. This is chosen deliberately: it matches the narrow layout, where the figure is above the text, and it keeps one reading order everywhere, avoiding CSS reordering. A figure with more than three tab stops (a stepper or a data-flow transport) gets a "Skip to text" button as its first stop. The reviewer must confirm both orders in a keyboard walk.

**Narrow, zoomed or short (stacked).** Below the 50rem container width, or when the viewport is shorter than 36rem, the grid becomes one column: figure first in normal flow with no sticky behaviour, then the beats. This covers every viewport at or under 900px, a 200% or 400% zoom (reflow at 320 CSS pixels, WCAG 1.4.10), a viewport of 901px to about 990px with the contents open, and a short landscape phone. In this layout the figure is moved by its own controls only, its caption names the current beat in one sentence, and a part whose beats drive its figure (Theory, Data flow or Step) keeps every beat's heading visible but shows only the current beat's body under the figure, so the student is never reading text that no longer matches the figure and every beat stays reachable from its heading. (Built for every driven part, not only Step and Data flow as first drafted, because a Theory figure has the same mismatch problem.) The folded bodies use `hidden="until-found"`, so find-in-page opens one and the figure moves to that beat; a browser without it gets plain `hidden`. In a driven part every beat must have a `step` (`js/ui/subject.js` throws otherwise), so no beat is unreachable. The pane's caption is spoken only (it is the beat's label plus its first sentence, so a Previous or Next beat press announces the text), because the beat text is directly under or beside the figure and a visible caption would repeat it. If the figure fails to draw, all beats stay visible.

**Scroll sync.** In the wide layout the reading band is the strip from 35% to 65% of the height below the sticky bars. When a beat that drives a figure crosses it, the figure goes to that beat's state with `silent` set (no screen-reader announcement, since the beat text is the content). While the student has used the figure's own controls, sync is off and a chip reads "Controlling the figure yourself. Follow text" (Section 7). Scrolling never moves focus and never changes anything except the figure's state.

**Deep links.** Page ids are slash-free: unit `u1`, topic `u1-2`, subject `u1-2-2`, Check page `u1-2-check`. `#/<page-id>` opens a page and `#/<subject-id>/<part>` opens a part (`theory`, `dataflow`, `step`, `exam`, `trainer`; there is no `pitfalls` part, see Section 1.3). (The Check page is `#/u1-2-check`, not `#/check/<topic-id>` as first drafted, so every page is one id and the router needs no special case.) `#/mock-exam` opens the mock exam. Jumping to a part scrolls it under the sticky bars, opens any collapsed panel inside it and moves focus to its heading; when the page is already on screen nothing is re-mounted, so typed values stay. Old `#/<module>/<anchor>` links redirect (history entry replaced, anchor dropped) to the first subject of the unit that replaces the module, once that unit is built (`js/curriculum.js`: flip the unit's `built` flag). Scroll memory for Back and Forward is kept as it is today.

**Landing.** The overview lists the nine units with their progress text, a "Continue" link to the last page opened, the Mock exam, the exam facts, how to use the site and the colour key. It is a plain list with no card grid.

**Shell.** At 901px and wider: a fixed-width sticky sidebar (`--w-sidebar`) with the module list, and a sticky slim top bar that holds the theme toggle. The content column is at most `--w-content` wide and centred. Reading prose is limited to `--w-prose` (about 68 characters) while instruments may use the full column.

**Below 900px.** The sidebar becomes a drawer opened from a menu button in the top bar. While open it behaves as a modal: the rest of the page is `inert`, Tab cycles inside the drawer, Escape or the scrim or the close button closes it, and focus returns to the menu button. The drawer is `visibility: hidden` while closed so it leaves the tab order.

**Orientation.** The current module has `aria-current="page"` and a filled marker. A module marked studied shows a check mark. On every route change focus moves to the page's `h1`, and the document title updates.

**Sections bar and footer.** Under the module title a sticky "On this page" bar lists the module's sections (and, for the current section, its parts). When the bar is 40rem or wider it is one inline row of short links with the current section underlined and bold; below that it collapses to a button showing the current section, plus Exam and Trainer quick links, and opens a list that holds the current section's parts above all sections. Closing: Escape (focus returns to the button), a link, a click outside, or focus leaving. The bar sets `--pagenav-h`, so anchors scroll clear of it. A footer closes every module page: Mark as studied, Sections (opens the bar), and Previous and Next module links.

**Deep links.** `#/<id>/<anchor>` scrolls to a section or part inside the module, opens any closed disclosure around it and moves focus to its heading. When the module is already on screen nothing is re-mounted, so typed values stay. Back and Forward return to the scroll position the page had.

**Density.** Calm and generous around instruments, tight inside them. Sections are separated by large space above and small space below headings.

**Wide content.** Data-flow diagrams are inherently two-dimensional: below about 80% of their natural width they scroll sideways inside their frame instead of shrinking the text. Heatmap tables also scroll inside their wrapper. The rest of the page reflows at 320px.

**Representative reference screens.** `index.html#/` (landing, Read archetype) and `dev/primitives.html` (every primitive with toy data).

## 5. Motion

**Motion belongs to the concept, not the page (user direction 2026-12-12, DECISIONS.md D11).** This replaces the earlier L2 budget for subject pages, which also allowed a figure hand-over, a first reveal and a page transition. Those are removed. Only what changes inside a figure moves.

**Levels, as used on this site (local definitions).**

| Level | Meaning | Where it is allowed |
|---|---|---|
| L0 | No motion, instant change. | Everywhere; the reduced-motion result of every level. |
| L1 | Feedback on a control or chrome, 200ms or less. | Hover, focus, press, disclosure chevron, drawer and rail, studied mark. |
| L2 | Concept motion: shows how the idea changed from one state to the next. 200 to 700ms per move; one beat's whole sequence at most about 4 seconds. | Inside figures, on a state change or Replay. |
| L3 | Decorative or ambient motion: idle loops, parallax, scroll-jacking, attention pulses, entrance or scroll-triggered effects on the page, page transitions. | Nowhere. |

**Purpose test.** A motion is allowed only if, with the motion removed, the student would lose information about how the idea changed, and the end state is still shown as a static picture. Otherwise it is L3 and is removed. The page, its panes and its sections never animate on arrival or on scroll.

**Motion catalogue.**

| Moment | Level | Duration and easing | What moves |
|---|---|---|---|
| Hover, focus, press, disclosure, drawer | L1 | `--dur-fast` or `--dur-base`, `--ease-out` | Background, chevron, drawer slide. |
| Page change | none | none | The page swaps at once. No View Transition, no fade. |
| Pane and figure arriving | none | none | Nothing: the sticky figure sticks and releases with the layout. |
| State change inside a figure (scroll beat, button, key, stepper or data-flow step) | L2 | `--dur-beat` or per move 200 to 700ms, `--ease-out` or `--ease-in-out` | Only what changed: the table below. Items that did not change do not move. |
| Data-flow packets, step play | L2, functional | `--dur-packet`, `--dur-hold`, `--dur-step-hold` | A packet travels between boxes carrying its live shape label; unchanged. |
| Number that changed | L2 | 320ms to `--dur-beat`, ease-out | A highlighted stepper value and a bar's count tick from the old number to the new one (`tween`). |
| Replay | L2 | As the state it replays | Only when the student presses Replay. |

**What each figure animates (Unit 1).** All through `ctx.motion`; every number is still computed live from `js/core`, and the picture is a function of state.

| Figure | When it changes, this moves |
|---|---|
| BPE (1.2.2) | The two pieces of the merged pair slide together and fuse into one amber symbol; pair counts tick to their new values and their bars grow; the corpus words that did not change stay still. |
| Tokenization (1.2.1) | The text spreads into its tokens (chips squeezed toward the row's middle move apart); tokens that become types slide to their place; bars grow and tick. |
| Stemming (1.2.3) | The removed suffix falls out of the word and the tail closes the gap. |
| POS (1.3.1) | Each tag drops onto its word, left to right; a tag the rule changes drops again. |
| Viterbi (1.3.2) | New trellis cells fill column by column, their back-pointers draw, candidate lines fade in, and the best path is drawn from the last word back to the first. |
| Parsing (1.3.3) | The tree grows from S downward (each line draws, then its node drops in; words last); dependency arcs are drawn one after another from head to dependent, the arrowhead and the label arriving with the end of the stroke; a differing attachment pops. |
| NER (1.4.2) | BIO tags land on their tokens, then each entity's bracket closes over its words. |
| Lesk (1.4.2) | Words shared with the context light up one after another and the overlap score counts up. |
| Timeline (1.1.1) | The era band grows from its first year to its last, then its events land. Going backward shows the earlier state at once. |
| Pipeline (1.1.2) | The stage marker pops on the new stage; in the data flow a packet travels with its shape label. |
| Semantics, rules (1.4.1, 1.4.3) | New chips arrive with a short fade (a winning chip lands after the rest); changed ones pop. |

**Primitives (`js/ui/motion.js`, on `ctx.motion`).** `animate(el, keyframes, opts)`: start state as keyframes, the element's own styles are the end. `draw(el)`: stroke-dashoffset for a path, line or arc (falls back to a fade when the path has no length yet). `tween(el, from, to, { fmt })`: a number counts. `snap(root)` then `flip(root, before)`: FLIP for any `[data-k]` that moved. `stagger(i, cap)`: `--stagger` apart, capped. All of them finish the previous animation on the same element first and return a finished stub in Reduced motion.

**Within a part (scrub versus step).** Scroll position selects which beat is current. The figure then animates to that beat with a timed tween, not by scrubbing with the scroll position. Discrete beats are what the keyboard and the buttons produce, so there is one state machine and one rendering path for scroll, buttons and keys. The first state drawn on mount (`source: "init"`) is never animated.

**Interruption.** Every animation is interruptible and the latest state wins. A new state finishes the animations in flight on its figure (so measurements are never taken mid-slide) and starts its own; quick scrolling through five beats ends on the fifth without a queue. Going backward draws the earlier state at once, with no reverse animation. Pause freezes packets where they are; Step and Back cancel the current packet animation; Reset returns to the first state; Replay plays the current state's motion again.

**Auto-start, looping and pausing (WCAG 2.2.2).** A state change's motion lasts at most about 4 seconds in total and never loops. Anything that runs longer (Play on a stepper or data flow) has the existing transport with Pause. There is no idle or ambient loop.

**What may be animated.** `transform`, `opacity`, SVG presentation attributes (`stroke-dashoffset`), a background colour on a small element, and the text of a counting number. No animation of layout properties (width, height, margin, top), so scrolling and the pinned figure stay on the compositor. A bar grows with `scaleX`, not width.

**Browser support.** The Web Animations API and `Element.getAnimations` (Chromium, WebKit, Firefox current). Without `Element.animate` the end state appears at once. Container queries are not needed for motion; without them the stacked layout is shown, which is complete.

**Reduced motion and the motion switch.**
- Under `prefers-reduced-motion: reduce`, or when the student turns on the "Reduced motion" topbar switch (a constant-label toggle button with `aria-pressed`; stored as `nlp.motion`; it sets `data-motion="reduced"` on `<html>`; `reducedMotion()` is true when either is on, so the switch can only add reduction), the feedback tokens collapse to `0.01ms` and the JavaScript skips every WAAPI animation and number tween.
- Every figure draws the final state of each change at once. Autoplay is off and Play is hidden, leaving Back, Step, Replay (which re-shows the state instantly) and the step dots, as the stepper and data flow already do.
- Scroll sync stays, because it changes state and does not move anything.
- The static fallback is a requirement of the figure, not an afterthought: each state's end picture, its caption and the beat text must be enough to learn the subject. A figure that needs its animation to be understood fails review.
- A change of the preference, or of the switch, is applied live without a reload.

**Announcements.** Scroll-driven figure changes are silent. A change the student makes with the figure's own controls is announced politely through the caption region, as today. A beat that becomes active exposes `aria-current="step"` on its label. A number that is counting is not a live region.

**Interface motion (L1; also what the old module pages use).**

**Budget.** Product and study UI chrome: L0 and L1 only. Concept motion (L2) exists only inside figures, above.

**What moves.**
- L1 interface motion: hover and press background change (`--dur-fast`), drawer slide and disclosure chevron (`--dur-base` and `--dur-fast`). Nothing else.
- Jumps to a section or anchor are instant (no smooth scrolling), so there is nothing to switch off for reduced motion. The sections-bar chevron turns with `--dur-fast`.
- Functional motion: data-flow packets travel along edges and steppers advance because they show real computation (`--dur-packet`, `--dur-hold`, `--dur-step-hold`). They are never decorative, and each step has a one-sentence caption.

**Interruption.** Every animation is interruptible: Pause freezes packets where they are, Step and Back cancel the current packet animation and render the new step at once, Reset returns to step 1. Closing the tab or navigating away stops the loop.

**Reduced motion (`prefers-reduced-motion: reduce`).** Autoplay is disabled and the Play button is hidden, leaving Back and Step. Packets jump straight to their end positions, so each step is a static, labelled picture with its caption and numbers. The interface transition tokens collapse to near zero, and a global rule shortens any remaining transition or animation. Changes to the preference are applied live.

**Announcements.** Step captions sit in `aria-live="polite"` regions. When a caption is refreshed because an input changed (not because the user stepped), the region is muted briefly so dragging a slider does not flood a screen reader.

## 6. Surface patterns

**Approved 2026-12-12: surfaces of the new structure.** A new archetype, **Teach**, is added: a Read page whose text and figure move together. Motion budget for Teach is L2 inside figures only, L1 elsewhere, nothing on the page itself (Section 5).

- **Subject page (`#/<subject-id>`).** Archetype: Teach. Job: one subject understood in one sitting. Header with breadcrumb, title and studied mark; the parts bar; the fixed parts in order (Section 1.3); the footer with Previous and Next. Theory, Data flow and Step use the two-column sticky-figure layout; Exam may use it when a problem has a visual; Trainer keeps its timer bar sticky; Pitfalls is one column. Reference screens to build first: 1.2.2 Byte-pair encoding (all six parts) and 1.1.1 What NLP is (Theory and Pitfalls only).
- **Check page (`#/<topic-id>-check`, for example `#/u1-2-check`).** Archetype: Operate. Job: confirm a topic. 5 to 6 questions, one per block, each with its own Check button and feedback that names why; a summary "n of m correct" and "Try again". No timer, no motion beyond L1. Picks are kept until Try again. The last result (for example "5 of 6") is stored locally and shown beside the Check link in the sidebar; it does not count toward unit progress.
- **Not written yet.** While units are rolled out one by one, a subject that has no page shows a state box: its number and name, the syllabus line it covers, "This subject has not been written yet", and a link to the legacy module page that covers it, if one exists. Previous and Next still work, so a student can walk the whole path.
- **Landing.** Archetype: Read, updated as in Section 4. No motion.
- **Mock exam.** Unchanged, standalone, outside the tree (Operate, no motion).
- **Dev page.** `dev/subject.html` (not linked) shows every part type with placeholder figures; `?slow` holds the Theory figure for 1.5 s to show the loading state, `?fail` makes the Data flow figure throw once to show the error state and "Try again". Stacked, Reduced and Follow states are reached by resizing and by the switch in its top bar. `dev/primitives.html` is unchanged.

Current surfaces (observed, used until replaced):

- **Landing (`#/`).** Archetype: Read. Job: tell the student what the site is, the exam format, a "Practise" list with Exam and Trainer links for every module, where they are (progress checklist stored in `localStorage`), how to use it, and the colour code. Plain lists and rules, no card grid, no hero statistic. Motion: none.
- **Module page (`#/<id>` or `#/<id>/<anchor>`).** Archetype: Operate with Read sections. Job: build intuition, then drill. Starts with the shell header (title, unit, "Mark as studied"), then the sticky sections bar, then the module's sections in contract order, then the footer. Motion: L1 plus functional animations only.
- **Module loading states.** Loading (status text and static skeleton bars), Not built yet (empty state with a "Check again" button, because modules appear by adding `js/modules/<id>.js`), and Failed to load (alert with the error message and "Try again"; after a second failure also "Reload page"). Every route shows exactly one of these while content is not available. When a mount fails, everything it registered through `ctx.track` is cleaned up first.
- **Dev page (`dev/primitives.html`).** Not linked from the site. Exists so builders can see every primitive.

## 7. Components

**Approved 2026-12-12 and built: components for the subject page.** The shared primitives listed below stay (stepper, data flow, plots, forms, KaTeX, glossary, dialog, `checker`, `choice`, `answerKey`, `answerTrainer`, `tabs`). The Interactive lab, Python bridge and Research depth sections of `sections.js` stay in code and are not scaffolded for subject pages. The items here are new or changed. As the rule below requires, a builder reports a missing primitive rather than forking one.

**Page files.** A unit page is `js/pages/<page-id>.js` with the same contract as a module: `export function mount(root, ctx)`, optionally returning a cleanup function, plus optional `export const glossary` and `export const css = true` (loads `css/pages/<page-id>.css` before mount; omit it for no stylesheet, so no 404 is requested). The shell renders the breadcrumb, `h1`, studied mark, parts bar and footer; the page renders only the parts. `ctx.page` is the manifest entry (`null` for an old module).

**Curriculum manifest** (`js/curriculum.js`, data plus pure lookups, importable in Node). Exports `units`, `topics`, `pages` (every page in teaching order, subjects then the topic's Check page), `pageById`, `unitById`, `topicById`, `subjectsOf(unitId)`, `neighbours(id)`, `redirectFor(moduleId)`, `PART_ORDER`. A page is `{ id, kind: "subject" | "check", no, title, unitId, topicId, parts, legacy }`; a unit has a `built` flag; a topic holds its `syllabus` line. Nothing else holds the order. The sidebar tree, Previous and Next, unit progress, the landing page, redirects and the "Not written yet" state read it; the test that every subject appears exactly once reads it too.

**Subject scaffold** (`ctx.subject(root, spec)`, replaces `scaffold` for subject pages; code in `js/ui/subject.js`). `spec = { idea?, parts }`: `idea` is the opening line (at most 40 words, trusted HTML), `parts` is a list of `{ id, title?, figure?, beats?, render? }` in any order (sorted into the fixed part order; an unknown id throws). A `beat` is `{ label, points?, html | render(el, ctx)?, pitfalls?, step?, caption? }`: `points` renders as a bulleted list (`ul.beat-points`), `pitfalls` as callouts after the beat's text, and `step` is the figure state the beat drives (omit it and the beat does not move the figure). A beat with no text draws no `.beat-text` and carries `data-bare`, so the label alone shows. `render(textEl, ctx)` on a part adds its own content after the beats (Exam problems, the Trainer). It returns `{ el, parts: { [id]: { el, text, pane } } }`. Markers: `[data-section=<part>]` (with `data-nav-label`, id `<page-id>-<part>`, so the parts bar and `#/<page-id>/<part>` deep links work with the existing `pagenav.js`), `[data-beat]`, `[data-drives]`, `[data-idea]`, `[data-driven]` and `[data-live]` on the part, `[data-active]` on the beat the figure shows. A part with no figure is one column. A Check page uses `ctx.check(root, { questions })` instead.

```js
export function mount(root, ctx) {
  ctx.subject(root, {
    idea: "Byte-pair encoding builds a subword vocabulary by merging the most frequent pair, again and again.",
    parts: [
      { id: "theory", figure: bpeFigure, beats: [
        { label: "Count the pairs", points: ["Every adjacent pair of symbols is counted across the corpus."], step: 0 },
        { label: "Merge the most frequent pair", points: ["The winning pair becomes one new symbol."],
          pitfalls: [{ lead: "Forgetting the end-of-word mark", text: "Without it, 'est' at the end of a word and 'est' inside a longer word become the same token." }], step: 1 },
      ] },
      { id: "step", figure: ctx.figures.stepper(steps), beats: steps.map((s, i) => ({ label: s.label, step: i })) },
      { id: "exam", render: (el) => ctx.sections.checker(el, { label: "...", expected: () => value }) },
    ],
  });
}
const bpeFigure = (host, api) => ({ show(step, { source, silent }) { /* draw state `step`; animate only what changed, and nothing when source is "init" */ }, destroy() {} });
```

**Content item schema** (data files in `js/units/u<N>/text/`, read by `js/units/u1/kit.js`).
- Theory item: `{ label, points: string[], formula?, inWords?, pitfalls?: [{ lead, text }] }`. Each point is one plain sentence. `formula` is followed by its `inWords` line.
- Step item: `{ label, body?: string | (step, i) => string, pitfalls? }`. `body` is one procedural line (what is done at this step, not theory). Without `body` the step is label only.
- Pitfall callout: `div.pitfall` inside a `div.pitfalls` wrapper, with no `aria-label` (one landmark per callout would be noise). The visible tag (`span.pitfall-tag`) is the label: "Pitfall" by default (`pitfallBox(items, tag = "Pitfall")`), "Note" for notation and erratum notes; a per-item `tag` wins. Then the lead, then the text. It is drawn inside its beat after the beat's text. `.pitfalls` has `margin-block: var(--sp-3)`; `.pitfall` has a 1px tinted hairline border all round, with no thick side edge.
- `theoryBeats(items, { steps, points, inWords, pitfalls })` (`js/units/u1/kit.js`) builds theory beats. `points[i]` (string[] or `() => string[]`) overrides an item's bullets for live numbers; `buildPart` renders `points` for any beat. `pitfalls: { [itemIdx]: { [pitfallIdx]: string | () => string } }` overrides the text of an item's pitfall (lead kept), read when the beat is built. An override for a missing item or pitfall logs a `console.warn`.
- Legacy removed (2026-12-13, after R-11): the theory `text` string, the top-level subject `pitfalls` array, the `{ id: "pitfalls" }` part and the fold onto the last theory beat are gone from the renderer. `PART_ORDER` is `theory,dataflow,step,exam,trainer`.

**Shared helpers (current, 2026-12-13).** Used by every unit page; a unit imports them and does not copy them.
- **Inline maths** (`js/ui/mathtext.js`). A `$...$` pair in any content string renders as KaTeX; `\$` is a literal dollar. `splitMath(str)` is pure (pieces `{ math, text }`, Node-testable). `mathText(str)` returns a fragment for new text. `mathify(el)` converts existing text nodes. `watchMath(el)` converts text written after mount, with its observer disconnected while it writes, so it cannot loop. `spokenText(el)` and `speakTex(src)` give the spoken form of KaTeX for the pane caption. Used on bullets (`ul.beat-points`), pitfall leads and text, Check questions and stems, exam and trainer parts (converted by the `watchMath(section)` call in `js/ui/subject.js`), and focus pages (`js/pages/focus.js`). SVG figure labels do not use it: SVG text cannot host KaTeX, so they use Unicode subscripts and superscripts.
- **Exam card** (`examItem(ctx, el, { title, prompt, parts, marks, number, collapseFrom })` in `js/units/u1/parts.js`). The one exam-item builder for Units 1 and 3 to 9: Units 3, 4, 7, 8 and 9 re-export or call it, and no kit keeps its own copy. Heading "Problem N · title" with one marks pill (from `marks`, else the trailing "(N marks)" of the prompt, else the sum of the parts). Problem N from 2 on sits in a closed `details.collapsible`; its heading and pill are the summary, so the exam does not dwarf the theory. A numeric part gets the live checker; every part gets a closed answer key. Text goes in as text nodes; `$...$` is converted by the section's `watchMath`.
- **Check pages** (`js/ui/check.js`). A numeric (`checker`) question shows its stem as a regular-weight `p.chk-stem` sentence, with a short bold label for the input (`splitStem`). Target one live numeric question per Check page; the rest are choice questions. Each input is named by its stem and label (`aria-labelledby`).
- **Data flows** (`js/ui/dataflow.js`). `revealActive(active, instant)` centres the active box in `.df-scroll` when the stage is wider than its viewport. It sets `scrollLeft` only, never the page's scroll. Instant on first draw, on resize (`ResizeObserver`) and under Reduced motion; smooth only for a student's own step. `.dataflow` is held to its container. The swipe cue (`p.df-cue`, `aria-hidden`) shows only while the stage overflows (`.df-frame.is-wide`).
- **Formulas** (`stackQquad` in `js/units/u1/kit.js`; `.formula` in `css/components.css`). Top-level `\qquad` separators split TeX into one line per equation, so a narrow beat wraps by equation instead of scrolling. Input that is already multi-line or aligned (`\\`, `&`) or has one part is left unchanged. The edge fade is a scroll-driven animation inside `@supports (animation-timeline: scroll())`; elsewhere the formula still scrolls and takes focus through `watchOverflow`, with no fade.
- **Beat heights** (`css/components.css`). A driven beat (`[data-drives]`) has `min-block-size: clamp(7rem, 20svh, 11rem)`; a bare beat (`[data-bare]`) has `clamp(4rem, 11svh, 6.5rem)`. Both replace the 14 to 24rem clamp in the tokens table of Section 3.

**Pane (the sticky figure)** (`js/ui/pane.js`). The wrapper around one part's figure. It owns the figure's frame, caption, controls row, loading and error states, skip button and overflow region, and one state machine for scroll, buttons and keys. A `figure` is a factory `(host, api) => ctrl | Promise<ctrl>` with `ctrl = { show(step, { source, silent }), replay?(), own?, destroy?() }`; `source` is `init`, `scroll`, `control` or `keyboard`; `silent` is true for `init` and `scroll`. `api.stepped(step)` tells the pane the student moved the figure with its own control (follow turns off), `api.empty(message | null)` shows or clears the "nothing to show" note. `ctx.figures.stepper(steps, opts)` and `ctx.figures.dataflow(def)` wrap `createStepper` and `createDataFlow` into such factories (they set `own: true`, so the pane omits its own Back and Next beat; `ctrl.controller` is the underlying controller for `setSteps` and `update`). The Stepper and DataFlow `goTo(i)` gain `goTo(i, { silent })`, so scroll-driven changes use the existing silent rendering and are not announced; a render with `silent` is never taken as the student's own move. The pane controller is `{ el, show(i, source), go(i), setFollow(on), follow, current, figure, ready, wide(), destroy() }`.

| Pane state | Trigger | What the student sees | Announced |
|---|---|---|---|
| Loading | Figure code or data still loading | Static skeleton at the figure's final size, so nothing shifts | `role="status"`, "Loading figure" |
| Error | Figure failed to draw | State box with the caption text, the beat text intact and "Try again" | `role="alert"` once |
| Empty | Figure has no data for the current inputs | "Nothing to show for these inputs." plus what to change | Polite status |
| Entering | Part reaches the sticky line | The figure is simply there and sticks; nothing fades or rises | None |
| Pinned, following | Beat in the reading band, follow on | Figure at the beat's state; chip reads "Following the text" | None (silent) |
| Pinned, manual | Student used a figure control | Chip becomes a button "Controlling the figure yourself. Follow text"; scroll no longer changes the figure | The control's own result, polite |
| Playing | Play pressed (Step, Data flow) | Transport shows Pause; packets move | Captions polite per step, as today |
| Leaving | Part ends | Pane scrolls away with its part (native sticky release, no fade) | None |
| Stacked | Narrow, zoomed or short | In flow above its text, not sticky, follow chip hidden; every beat heading shown, only the current body (find-in-page opens another). Only here: `pane.js` sets the fold attribute in the stacked layout and removes it when a `ResizeObserver` on the pane sees the layout turn wide, because `[hidden]` is `display: none !important` and CSS cannot undo it | The caption (label plus first sentence) on a Previous or Next beat press |
| Reduced | Reduced preference or switch | Final state of each beat at once; no Play; Replay shows the state again | As above |

Controls row of a pane: Previous beat and Next beat (omitted when the figure has its own transport; in the pinned layout they also scroll that beat's text to mid-screen, with `behavior: "auto"` under Reduced, and never move focus), Replay, the beat counter ("Beat 3 of 7"), and the follow chip (pinned layout only). Targets are at least `--tap`. The follow chip is a toggle button with the constant label "Follow text" and `aria-pressed`, per the existing button rule; its state is also said in words beside it ("Following the text" or "Controlling the figure yourself."), never by colour. The first stop of a figure with more than three tab stops of its own is a "Skip to text" button (a button, not a link, because a hash link would hit the router); it is visible only while focused, and moves focus to the first beat's heading button. If the figure fails and "Try again" is pressed, focus first moves to the pane group so it is not lost when the button is replaced.

**Beat.** A passage of at most 60 words (the "In words:" line under a formula belongs to the formula and is not counted; the lint skips `.in-words`) with a short label ("Step 3: merge the most frequent pair"). The label of a beat that drives the figure is a button that shows that beat ("Show in figure" is added for screen readers, and following it turns follow off); the active beat's label carries `aria-current="step"` and the beat a heavy left rule (shape, not colour). A beat that drives a figure has `min-block-size: var(--beat-min-h)` in the wide layout, with its content centred in that box. A beat longer than its figure is tall is a sign to split it. On Data flow and Step parts a step beat is its label plus an optional one-line procedural `body` (what is done at this step, no theory). With no body it has no text block and carries `data-bare`, so the label alone shows. The figure's own caption is never repeated in the beat.

**Scroll sync** (`js/ui/scrolly.js`). A scroll listener (rAF-throttled, active only while the part is within a screen of the viewport, so not one IntersectionObserver per part as first drafted: the observer fires on band entry and exit, which switches the beat late) reads the driven beats' boxes against a band from 35% to 65% of the height below the sticky bars; the beat holding the band's centre is current, nearest wins otherwise. It calls `pane.show(beat, "scroll")` only when follow is on, only when the pane is pinned (the pane asks CSS: `position: sticky`), and never scrolls or focuses anything. It is created with the part and destroyed through `ctx.track`.

**Motion helper** (`js/ui/motion.js`; scoped copies on `ctx.motion`). `animate(el, keyframes, { dur: "--dur-beat", ease: "--ease-in-out", delay })` takes the start state as keyframes (the element's own styles are the end), reads tokens through `tokenMs()`, finishes the previous animation on the same element first (newest wins), and returns an already-finished stub when `reducedMotion()` is true. `ctx.motion.animate` also cancels what is still running on unmount. The concept-motion primitives `draw`, `tween`, `snap`, `flip` and `stagger` are listed in Section 5. There is no `reveal` and no `transition`: nothing animates on arrival or on a page change.

**Tree navigation** (`js/ui/tree.js`, built once by `js/app.js`). Renders the manifest; unit disclosures with progress text; topic groups; subject and Check links with `aria-current`; the studied mark; the last Check result; the old-pages list. Updates through `progress.onChange` and `setCurrent(id)` on each route. Progress, Check results and the last page live in `js/ui/progress.js` (`nlp.progress`, `nlp.checks`, `nlp.last`; `nlp.progress.v` = 2 marks the one-time clear of the old per-module marks).

**Check page** (`js/ui/check.js`, `ctx.check(root, { intro?, questions })`). Takes a topic's questions (`{ type: "choice", ... }` or `{ type: "checker", ... }`, the argument objects of `sections.choice` and `sections.checker`), shows them one block each, keeps the picks until "Try again" (which rebuilds the blocks and moves focus to the first), and renders the summary text with a button to each missed question. `choice` and `checker` now dispatch a bubbling `answered` event (`detail.ok`) that the page tallies; changing a pick or an answer withdraws that verdict. Reuses `ctx.sections.choice` and `ctx.sections.checker`; no new input widgets.

**Parts bar.** `pagenav.js` stays, listing parts (it already reads `[data-section]`). Its "Exam" and "Trainer" quick links remain.

**Current components (observed).**

All primitives live in `js/ui/`. Modules never edit them; a missing capability is reported to the session owner. Every module receives them on `ctx` as namespaces: `ctx.katex`, `ctx.glossary`, `ctx.stepper`, `ctx.dataflow`, `ctx.plots`, `ctx.format`, `ctx.sections`, `ctx.forms`, `ctx.dialog`, `ctx.dom`, plus `ctx.theme`, the live boolean `ctx.reducedMotion` (OS setting or the topbar switch), `ctx.page`, `ctx.motion`, `ctx.figures`, `ctx.subject(root, spec)`, `ctx.check(root, spec)`, `ctx.moduleId` (the page id for unit pages), `ctx.signal` (an `AbortSignal` aborted on unmount), `ctx.track(fn)` and `ctx.stickyHeight(px)`.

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

**Approved 2026-12-12: voice for the subject page.** A beat opens with its job in a few words and then gives one idea. Labels are verbs or short noun phrases: "Count the pairs", "Merge the most frequent pair". The vocabulary is the syllabus's: unit, topic, subject, part, beat, Check. The site never says "lesson", "level", "badge" or "score" for progress.
- Follow chip, following: "Following the text". Manual: "Controlling the figure yourself. Follow text".
- Beat counter: "Beat 3 of 7". Stepper counter stays "Step 3 of 7".
- Not written yet: "This subject has not been written yet. It covers: <syllabus line>."
- Progress: "3 of 11 subjects studied". Check summary: "5 of 6 correct. Open the answers you missed." Never "Great job" or any praise copy.
- Figure error: "The figure could not be drawn. The text beside it still explains this step." followed by "Try again".
- Reduced motion note, shown once beside the switch: "Reduced: every figure shows each step at once. Use Step and Back to move through it."

## 9. Rejected patterns

- **Coloured chrome.** Brand colour on buttons, links or navigation would blur the colour-meaning code. Chrome stays ink on paper.
- **Gamification** (streaks, badges, confetti, XP bars). Conflicts with the calm, focused feeling. Progress is a plain checklist.
- **Decorative motion and animated loading.** Every motion must show a real computation; the loading state is static.
- **Card grids and hero statistics.** The landing page uses lists and rules. Exam facts are a plain definition list, not big numerals.
- **CDN assets or web fonts.** The site works offline; fonts come from KaTeX and the system.
- **Emoji or glyphs as icons.** Icons are authored SVG at one stroke weight.
- **Hue-only distinctions.** Gradient is dashed, masked cells are hatched, active steps carry a thicker border, success and failure carry words.
- **A second colour for an existing concept** (for example a different blue for Q on one page).

**Approved 2026-12-12: changes to this list.**
- **Amended: "Decorative motion and animated loading".** Rewritten as: no decorative or ambient motion (L3) and no animated loading. Explanatory motion (L2, Section 5) is allowed because it passes the purpose test: remove it and the student loses information or orientation. The loading state stays static.
- **Tabs or one-part-at-a-time pages for a subject.** Rejected by the user: it hides the order of the material and makes the student click to see what comes next. Parts are one short scrolling page.
- **One page per topic.** Rejected: too long again, the problem being fixed (D10).
- **Animation libraries (GSAP, Lottie, Framer Motion, anime.js) and scroll-jacking libraries.** Rejected: a new dependency breaks the offline, no-build contract, and the browser-native tools cover every motion in Section 5.
- **Scroll-jacking and mandatory scroll snap.** The page always scrolls natively and at the student's speed. Scroll position only selects a beat; it never moves the page.
- **Parallax, idle loops, auto-advance of figures and any motion that continues without a user action for more than 5 seconds without a Pause.**
- **Locked or gated progress.** Any subject opens at any time; "studied" is the student's own mark, never earned by a score.
- **Hiding information in the animation.** A fact that is only visible while something moves (a value shown for a moment, a label that fades) fails review. Every beat ends at a static state that shows it.
- **Hover-only reveals** for beat text or figure controls; hover is never the only way (touch and keyboard).
- **Theory inside a figure.** A figure that explains why or what a rule is, instead of showing how the process runs with live values. Theory is written in bullet beats (Section 1.3, rule 2).

## 10. Workflow

**Approved 2026-12-12: additions for subject pages.** Step numbers refer to the list below.
- Step 1 also reads the curriculum manifest entry for the subject and the two reference screens named in Section 6.
- Step 2: the archetype is Teach for a subject page and Operate for a Check page, with the budgets of Section 5.
- Step 3: the plan adds a beat table: for each part, the beats (label, one idea, the figure state it drives) and the static end state of each beat.
- Step 6: screenshot at 1440px (two columns, mid-part, to show the pinned figure), at 1024px (two columns with the rail collapsed, stacked with the contents open, since a 17rem sidebar leaves under 50rem), and at 375px, in both themes. Then run three behaviours, not only screenshots: scroll through the whole subject at 1440px and watch hand-over and sync; walk the page by keyboard only (Tab, Enter, Space, arrows) in both layouts; and repeat both with Reduced motion on. Record which of these were run.
- The reviewer (`global-memory:frontend-ux-reviewer`) additionally checks: no state is visible only while moving, focus is never obscured by a pinned figure or bar (WCAG 2.4.11), the figure keeps working when scroll sync is off, and the stacked layout at 320px has no sideways scroll outside the allowed two-dimensional figures.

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
| 2026-12-12 | Whole site: restructure to Unit > Topic > Subject (proposal, not built) | Proposed: new Section 1 (kept the old one under "Superseded"); a subject page template (Theory, Data flow, Step, Exam, Trainer, Pitfalls) with Check pages per topic; a sticky-right "scrollytelling" figure that follows the text beat by beat, stacked above the text in narrow, zoomed and short viewports; a motion language with budget L2 inside figures and for page changes (L3 still banned) using only browser-native APIs; reduced-motion contract and an optional Reduced switch; proposed tokens `--dur-handover`, `--dur-beat`, `--dur-page`, `--stagger`, `--ease-in`, `--ease-in-out`, `--w-subject`, `--w-beat`, `--beat-min-h`, `--figure-top`, `--figure-max-h`; new components (curriculum manifest, subject scaffold, pane, scroll sync, motion helper, tree nav, Check page); Section 9 additions. Interactive lab, Python bridge and Research depth are hidden, not deleted. | The user found the ten long module pages overwhelming and decided the structure and motion direction on 2026-12-12 (DECISIONS.md D10). Evidence so far is the user's decision plus a read of `js/ui` and `js/app.js` for feasibility: `onStep(step, i, {silent})`, `ctx.track`, the pagenav IntersectionObserver and the named container query already exist. Not yet checked: browser support for same-document View Transitions and `animation-timeline` in the browsers in use, the 1024px stacking decision, a keyboard walk of the figure-first document order, performance of scroll-linked effects. Awaiting the approvals in Section 1.7. | Sections 1 to 10 (proposed blocks) |
| 2026-12-12 | Page shell for the restructure: `js/curriculum.js`, `js/ui/{motion,progress,tree,pane,scrolly,subject,check}.js`, router and shell in `js/app.js`, `index.html`, tokens, base and component CSS, `dev/subject.html` | User approved Section 1 and every "Proposed" block on 2026-12-12 and decided 1.7: L2 motion exception kept; contents collapse to a rail above 900px (toggle, `aria-expanded`, remembered) so two columns work from about 900px; "Reduced motion" topbar switch added to `prefers-reduced-motion`; Check results do not count toward progress; old module links redirect to the first subject of a built unit and old per-module marks are cleared once. Built as drafted except: container threshold 50rem not 56rem (rail); `--w-rail` added; Check page id is `<topic-id>-check` (no slash); stacked layout shows the current beat only for every driven part, not just Step and Data flow; scroll sync is an rAF scroll listener, not one IntersectionObserver per part (the observer switches the beat late); "Skip to text" is a button (a hash link would hit the router); unit pages live in `js/pages/<id>.js` with an optional `css/pages/<id>.css`; the 31-topic, 89-subject manifest replaces the estimated 33 and 94 (Units 2 to 9 provisional). Evidence: `node --check` on every changed file and `yarn test:unit` 1758 of 1758. **Not run in any browser**: the layout at 1440px, 1024px and 375px in both themes, the pinned figure and follow and manual states, scroll-driven hand-over and its timed fallback, View Transitions (and the cost of snapshotting a page-tall `<main>`), the rail toggle, the drawer, the Reduced switch live, the keyboard walk of both layouts (figure first, then text) and axe are all unverified and routed to the verification stage. | Sections 1 to 10 |
| 2026-12-12 | Subject shell and Unit 1 pages, review fixes: `js/ui/{pane,scrolly,subject,check,dom}.js`, `js/app.js`, `index.html`, `css/{tokens,base,components}.css`, `css/pages/u1.css`, `js/units/u1/`, `js/core/{parsing,wsd}.js`, exam step texts in `js/modules/{preprocessing,heatmaps,tfidf-ngrams}/exam.js` | WCAG 1.4.10: the figure stage is a single `minmax(0, 1fr)` column and wide SVGs (timeline, trees, arcs) sit in their own scroll region. Stacked layout keeps every beat heading and folds only inactive bodies with `hidden="until-found"` (find-in-page opens one and moves the pane); driven parts must give every beat a `step` (build-time error). Pane caption is spoken only and carries the beat's first sentence. Previous beat and Next beat (renamed from Back) scroll the beat to mid-screen in the pinned layout. Hand-over is scroll-linked entry only (`entry 0% entry 30svh`), the exit fade and the timed fallback are removed. `--beat-min-h` is `clamp(14rem, 36svh, 24rem)` and beat content is centred. Below 1100px an opened rail overlays the text as a modal; rail toggles and scroll restore refresh the scroll watchers. Pane overflow focus reuses `watchOverflow` (new `tall` option). Router: every route takes a ticket and a swap queued earlier is dropped, so Back within one frame ends on the right page; `dispose()` is idempotent and clears `--sticky-h` only for the page that set it. Check buttons get "Check question N" names. Typed values in exam step texts go through `esc()` (self-XSS). Motion switch has a title and its note is visible beside it while on. Data flow and Step beats are label-only (the caption stays in the figure). Beat word budget excludes the "In words:" line (owner decision). | Review of the page shell (UX findings B1, S1 to S8 and nits; code findings 1 to 15). Not run in a browser: 320px, 375px and 1024px reflow of the figure stages, until-found folding and `beforematch`, the 901 to 1099px rail overlay with its focus return, the scroll-linked range at the part's top, View Transitions under a fast Back, and the keyboard walk. | Sections 2, 4, 5, 7 |
| 2026-12-12 | Concept motion and colour for unit pages: `js/ui/{motion,pane,stepper,dataflow,tree}.js`, `js/app.js`, `js/units/u1/figures/*` (new `hues.js`), `js/modules/preprocessing/trellis.js` (data attributes only), `css/{tokens,base,components}.css`, `css/pages/u1.css`, `dev/subject.html` | Motion belongs to the concept, not the page (user direction, D11). Removed: the scroll-linked pane hand-over (`pane-in`, `animation-timeline`), the pane's first-reveal IntersectionObserver and `ctrl.reveal`, `motion.reveal`, the View Transition on page changes (`motion.transition`, `data-vt` CSS, the route ticket and direction in `app.js`), and tokens `--dur-handover`, `--dur-page`, `--ease-in`. Added in `motion.js`: `draw`, `tween`, `snap` and `flip`, `stagger`, `scoped`. Figures diff the previous state and animate only the change: BPE fuse and counts, tokens split, suffix strip, tags drop, trellis fill and path draw, tree growth, arc drawing, NER brackets, Lesk light-up and count, era growth. Stepper values tick when a highlighted number changes. Palette: ten pigments (>= 4.9:1 on the worst real surface, >= 4.6:1 on a darker reference), a unit accent (`data-unit`), part colours, tag, entity, relation, node, era and status colours, legends in the figures, Check verdicts in success and warning. Also fixed: in the wide layout `pane.js` no longer folds beat bodies (`[hidden]` is `!important`); `replaceChildren(null)` no longer prints "null" in a row figure. | User asked for motion on the concept and more colour. Not run in a browser: every animation, both layouts, rapid stepping, Reduced motion, contrast on rendered tints (an automated scan), the fuse and strip geometry, arc and path lengths in WebKit and Firefox, number ticks under Playwright timing. | Sections 1, 2, 5, 7 |
| 2026-12-13 | Whole site: content rules (user direction, DECISIONS.md D12) and subject count | Four rules: (1) no citation of class materials anywhere on the site (no "slides say", no `Source:` line, no "not covered in slides"); (2) figures show only the process with live values, theory lives in written beats; (3) pitfalls are item-level `pitfalls` on the beat they clarify, with no closing Pitfalls part; (4) theory items carry `points: string[]`, rendered as `ul.beat-points`. Section 1.3 gains the content rules and the item schema; Section 1.2 count corrected to 9 units, 32 topics, 94 subjects (the manifest); the Pitfalls part row, the `source` spec field and the `[data-source]` marker are removed; Section 3 part order drops `pitfalls`; Section 9 rejects theory inside figures. The renderer keeps the legacy `text`, top-level pitfalls and `pitfalls` part until R-11. | User direction of 2026-12-13 for exam study: complete standalone content, explanation separated from demonstration, pitfalls where they matter. Count read from `js/curriculum.js` by loading the manifest: 94 subjects, 32 topics (the brief said 90). Code evidence: `js/ui/subject.js` (`.pitfall`, `.pitfall-tag`, `ul.beat-points`, `data-bare`) and `js/units/u1/kit.js` (`points`, legacy `text`). Not yet run in a browser or checked against the unit text files, which still carry `source` and `text` until R-11. | Sections 1.2, 1.3, 3, 7, 9, 11 |
| 2026-12-13 | Subject page renderer: `js/ui/subject.js`, `js/units/u1/kit.js`, `css/components.css` | Pitfall callout is `div.pitfall` (no `aria-label`; visible tag is the label: "Pitfall" or "Note"). `theoryBeats` takes `points` and `pitfalls` overrides for live values. Step beats may carry a one-line `body`; with none the beat is bare (`data-bare`). `--part-pitfalls` is the callout colour, not a part bar. The `pitfalls` deep link is removed. | Renderer and kit read on 2026-12-13; review found DESIGN.md still described `aside`, the removed `pitfalls` link and "label only" steps. Owning sections 1.3, 3, 4, 7 and 11. |
| 2026-12-13 | All nine units built; content migration (R-10 to R-12); inline maths (R-13); shared helpers and clean-up | `js/curriculum.js` `built: true` for u1 to u9 (94 subjects, 32 Check pages). Content rule 4 now states full migration: the legacy theory `text`, the subject-level `pitfalls` array and the `pitfalls` part were removed from the renderer; the Section 7 legacy bullet is replaced by the removal note. Added the shared-helper block in Section 7: `$...$` inline maths (`js/ui/mathtext.js`), the shared `examItem` card (`js/units/u1/parts.js`), numeric Check stems (`.chk-stem`, one live numeric question per Check page), data-flow centring and swipe cue, `stackQquad` formula stacking with the scroll-driven fade, and the current beat-height clamps. Section 3 `--beat-min-h` row marked stale. | Read from code on 2026-12-13: `js/curriculum.js` (built flags, 9 units, 32 topics, 94 subjects by page count excluding focus pages), `js/ui/mathtext.js` exports, `js/units/u1/parts.js` `examItem`, `js/ui/check.js` (`splitStem`, `.chk-stem`), `js/ui/dataflow.js` (`revealActive`, `.df-cue`), `js/units/u1/kit.js` (`stackQquad`, `theoryBeats` options), `css/components.css` (`@supports` fade, beat clamps at the `[data-drives]` and `[data-bare]` rules). Not run in a browser by this pass; no tests were run. Open: `--beat-min-h` token stale and unused; `trainerPart` duplicated in `js/units/u1/parts.js` and `js/units/u5/kit.js`; `bind.js` copies in `js/units/u3` and `u4`. | Sections 1.3, 3, 7 and 11 |
