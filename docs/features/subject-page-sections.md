# Subject page sections

## Purpose

Each subject is one page with three tabs (Learn, Understand, Exam). It has up to seven sections in a fixed order, split across the tabs, and the pinned tablist switches between the tabs. The sections are described in `DESIGN.md` 1.7 and 6.1 to 6.9. This file explains how the code builds them.

## Files

- `app/src/pages/SubjectView.jsx`: loads one subject (text and bind) and builds the nodes for See it, Check, Exam and Practise.
- `app/src/subject/SubjectPage.jsx`: the page body. Renders the title block, the tablist and one tab panel per tab, with its sections. Owns the selection, the routes and the scroll on select.
- `app/src/subject/sections.js`: the section ids, the titles and `presentSections`.
- `app/src/subject/groups.js`: which section sits in which tab (`TAB_OF`), the tab labels and `presentTabs`.
- `app/src/subject/SubjectTabs.jsx`: the pinned WAI-ARIA tablist, its keyboard model (manual activation, R101), the "In this tab" hint line and the `--tabs-h` publish.
- `JumpTabs.jsx` and `useScrollSpy.js` (under `app/src/subject/`): deleted in R97. Nothing imports them (`DESIGN.md` 6.2).
- `app/src/subject/SectionBoundary.jsx`: the per-section error boundary.
- `app/src/subject/subject.css`: the page, the tabs, callouts and the section error box.
- `app/src/sections/Theory.jsx`, `Intuition.jsx`, `WorkItOut.jsx`, `SeeIt.jsx`, `Check.jsx`, `Exam.jsx`, `Practise.jsx`: the section bodies.
- `app/src/sections/Callout.jsx`: the Pitfall and Note boxes.

## How it works

- `SubjectView` calls the registry's `load()` (see `registry-and-lazy-bind.md`). It sets the page title from the curriculum, not from the subject file (rule R58). While loading it shows the title and "Loading…". On a failed load it shows "This subject could not be loaded." with "Try again" (and "Reload the page" for a load failure).
- `SubjectPage` builds the ordered list of present sections with `presentSections`. A section is present when its content exists: Theory when there are items, Intuition when the subject has an intuition, Work it out when there are work steps, and See it, Check, Exam and Practise when their nodes were built. A subject with no present sections shows "Nothing to show for this subject yet."
- The section title is "Work it out" for `kind: "calc"` and "Walk through" for `kind: "walk"`.
- Each section is `<section id aria-labelledby>` with an `<h2>`. The `<h2>` has `tabIndex={-1}`, so script can focus it; a tab switch does not move focus to it. The number before the title is `aria-hidden`. The number is the section's position in tab order across the page: Learn 1 and 2, Understand 3 to 5, Exam 6 and 7 when all are present (R101).
- Each section body is wrapped in `SectionBoundary`. A throw in one section shows "This section could not be drawn. The rest of the page still works." with the error message and "Try again" (R85), or "Reload the page" only for a load failure.
- Theory renders one `<article>` per item: an `<h3>`, a `<ul>` of points, an optional formula with its "In words:" line, and the item's callouts. Pitfalls and notes are `Callout` boxes with a visible tag word.
- A Theory item with a formula may carry `symbols: [{ sym, means }]`. `Formula` renders it under the "In words:" line as a "Where:" label and a `<dl>` (one `dt` symbol, one `dd` meaning per row, named by the label). `sym` is inline TeX in `$...$`; `means` is plain student language. Both go through `fill`, so `{{key}}` works and a missing value throws like any other field. An absent or empty list renders nothing, so Unit 5 is unchanged. Content rules (`tests/content/validate.js`): `symbols` needs a formula, each entry has a non-empty `sym` and `means`, `means` is at most 20 words (inline maths not counted), and no slide, lecture, class-material or sample-paper wording. Explain each symbol of the formula once.
- A Theory item may carry `table: { caption, cols, rows }`, a comparison table. `TheoryTable` draws a real `<table>` with a caption and column headers, inside a focusable region named "<caption>, scrolls sideways". Unit 7 puts one table on each of 7.1.2, 7.1.4, 7.1.5, 7.2.1 and 7.2.2 (`DESIGN.md` R103). Unit 8 puts one table on each of 8.1.1, 8.1.3, 8.2.1, 8.2.2, 8.2.3, 8.3.1 and 8.3.2. Unit 9 puts one table on each of 9.1.1, 9.1.2, 9.1.3, 9.2.1, 9.3.1, 9.3.2 and 9.3.3 (R107, R108).
- A Theory item may carry `reactOnly: true`, which means it renders only in the React app. The `oldTheory` filter that dropped those items for the old site was removed at the cutover (2026-12-17), so every item renders (`DESIGN.md` R104). Unit 7 marks its tables and its "Remember" recap this way. Units 8 and 9 do the same (`DESIGN.md` R107, R108).
- Numbering (Units 1-4 and 6-9; ids matched by `u([1-46-9])`): section numerals 1..n count only rendered sections; each Theory `<h3>` leads with a visible `.sub-no` numeral "section.item" (for example "1.2") that is part of the heading name. Numbers are derived at render time (`subject/numbering.js`), never stored in content. Unit 5 renders without them.
- Intuition renders the text, then the subject's `images` (one `SlideImage` each, R98; see `docs/features/slide-images.md`), then its live figure inside `<div role="figure" aria-label="Intuition figure">`. The figure has its own `FigureBoundary`, and a lazy figure is wrapped in `Suspense` with "Loading figure…". A canvas or 3D figure inside it is `hosted`, so its own root is a `div role="group"` (u2-5-1 uses `Rotate3D`; see `docs/features/three-figures.md`). See it hosts the u3-1-2 loss plot (a `Konva2D`) in its own `FigureBoundary`, after the network, and the u4-2-5 and u4-2-1 bar strips in theirs (R114).
- Work it out renders a question block, then an `<ol>` of steps. Every step is visible at once: the label, an optional formula with its "In words:" line, the calc line (monospace for `calc`, body text for `walk`) and the "why" line. There are no buttons in this section.
- Question block (`workItOut.question`, `DESIGN.md` R117): a `div.work-question` before the `ol`, not inside it, so the listitem count stays the step count. Tag "Question" (Check's `check-tag`), then the filled text. Required in every subject; the renderer still draws nothing if a draft has none. At most 70 words (inline maths not counted, counted again after the fill), digit rule, must fill against `bind`.
- Step formula (`step.formula`, `step.inWords`): rendered by `Formula` inside `.work-body`, between label and calc. `formula` is bare TeX, `inWords` at most 25 words, each needs the other. A step without them renders as before, with one `.work-calc` per step.
- Step ask (`step.ask`, R119, D82): optional part prompt for subjects with several parts. A `<p class="work-ask">` first in `.work-body`, inside the step `li`, above the label. At most 25 words, digit rule, fills against `bind`. Reading order: ask, label, formula, calc, why. No extra listitem, still one `.work-calc` per step. Small, muted, tokens only.
- `REQUIRE_QUESTION` (`tests/content/validate.js`) is `true`: every one of the 94 subjects has a `workItOut.question` (D88). `formula`, `inWords` and `ask` stay optional: 502 of 640 steps have a formula and 135 have an ask. The filled `question` (at most 70 words) and filled `ask` (at most 25) are checked by `app/src/subjects/workItOutQuestion.test.js`; its `KNOWN_LONG` list is empty (no ask is allow-listed).
- The tablist is named "Subject sections" and holds one `role="tab"` button per present tab (Learn, Understand, Exam). The selected tab has `aria-selected="true"` and `tabindex="0"`; the others have `tabindex="-1"`. It is drawn only with two or more tabs. Each tab has one `role="tabpanel"`; inactive panels are `hidden`. A panel with two or more sections opens with `p.subject-tab-hint` ("In this tab: <section titles>", `id="hint-<tab>"`), and the tab's `aria-describedby` points to it while the panel is mounted.
- A click on a tab (`select` in `SubjectPage`) selects the tab, scrolls to its first section only when that section is above the pinned bars, keeps focus on the tab, and replaces the URL with `#/<subject>/<first section>` (history replace, no new entry). Arrow Left and Right move focus between tabs and wrap; Home and End move focus to the ends. These keys do not select (manual activation, R101): Enter, Space or a click selects the focused tab. The tab stop follows focus while focus is in the tablist and returns to the selected tab when focus leaves it.
- A route section (`#/<subject>/<section>`) selects its tab and is scrolled to once, instantly, by a layout effect, after the tab has mounted. A bare `#/<subject>` opens Learn; after a tab or section was selected, a bare route returns to the first tab. The tab is not remembered between visits. Details: `DESIGN.md` 6.2.

## Rules to keep

- The section order is fixed: Theory, Intuition, Work it out (or Walk through), See it, Check, Exam, Practise. Empty sections are omitted, not shown empty.
- Section bodies are memoised elements, so a tab switch does not re-render them.
- A section that throws must not take the page down: keep the `SectionBoundary` around every body.
- Titles come from `sectionTitle` and the curriculum. Do not write a title inside a section body.
- Callouts follow the `Callout` component; do not write a separate box.
- No section may hide its steps or answers behind a button (Work it out has no controls).

## Tests that guard it

- `app/src/subject/subject.test.jsx`: the page and the tabs. Work it out cases W1 to W6, WQ1 to WQ7 and WQA1 to WQA3 cover the question block, step formula and step ask. Checks T3 and T4 (arrows and Home and End select) and test 6 (numbers 1 and 3, then 2, 4 and 5) predate R101 and the tab-order numbering. They need rewriting to focus-only keys and the tab-order numbers (`DESIGN.md` 11.1).
- `tests/content/schema.test.js`: the question and step formula rules.
- `app/src/subjects/workItOutQuestion.test.js`: the filled question and step asks of all 94 subjects stay within 70 and 25 rendered words (D88).
- `app/src/pages/subjectview.test.jsx`: loading, load errors and the curriculum title.
- `app/src/pages/subjectroute.keyed.test.jsx`: a new subject gets a fresh load.
- `app/src/pages/routeerror.test.jsx`: the route error view.
- `app/src/sections/*.test.jsx`: Check, Exam, Practise and See it.
- `tests/app-e2e/navigation.spec.js` and `tests/app-e2e/sweep.spec.js`: deep links, section routes and the sweep over every subject. `navigation.spec.js` asserts that `.jump-bar` and `.jump-tab` are absent (line 188).
