# Subject page sections

## Purpose

Each subject is one scrolling page. It has up to seven sections in a fixed order, and the pinned jump tabs act as a table of contents. The sections are described in `DESIGN.md` 1.7 and 6.1 to 6.9. This file explains how the code builds them.

## Files

- `app/src/pages/SubjectView.jsx`: loads one subject (text and bind) and builds the nodes for See it, Check, Exam and Practise.
- `app/src/subject/SubjectPage.jsx`: the page body. Renders the title block, the jump tabs and one section per present section.
- `app/src/subject/sections.js`: the section ids, the titles and `presentSections`.
- `app/src/subject/JumpTabs.jsx`: the pinned links.
- `app/src/subject/useScrollSpy.js`: the active-tab state (the reading line, R26).
- `app/src/subject/SectionBoundary.jsx`: the per-section error boundary.
- `app/src/subject/subject.css`: the page, the tabs, callouts and the section error box.
- `app/src/sections/Theory.jsx`, `Intuition.jsx`, `WorkItOut.jsx`, `SeeIt.jsx`, `Check.jsx`, `Exam.jsx`, `Practise.jsx`: the section bodies.
- `app/src/sections/Callout.jsx`: the Pitfall and Note boxes.

## How it works

- `SubjectView` calls the registry's `load()` (see `registry-and-lazy-bind.md`). It sets the page title from the curriculum, not from the subject file (rule R58). While loading it shows the title and "Loading…". On a failed load it shows "This subject could not be loaded." with "Try again" (and "Reload the page" for a load failure).
- `SubjectPage` builds the ordered list of present sections with `presentSections`. A section is present when its content exists: Theory when there are items, Intuition when the subject has an intuition, Work it out when there are work steps, and See it, Check, Exam and Practise when their nodes were built. A subject with no present sections shows "Nothing to show for this subject yet."
- The section title is "Work it out" for `kind: "calc"` and "Walk through" for `kind: "walk"`.
- Each section is `<section id aria-labelledby>` with an `<h2>`. The `<h2>` has `tabIndex={-1}` so a jump can move focus to it. The number before the title is `aria-hidden`.
- Each section body is wrapped in `SectionBoundary`. A throw in one section shows "This section could not be shown." with the error message, and "Reload the page" for a load failure. The rest of the page still works. There is no "Try again" for a section yet (`DESIGN.md` 11.1).
- Theory renders one `<article>` per item: an `<h3>`, a `<ul>` of points, an optional formula with its "In words:" line, and the item's callouts. Pitfalls and notes are `Callout` boxes with a visible tag word.
- A Theory item with a formula may carry `symbols: [{ sym, means }]`. `Formula` renders it under the "In words:" line as a "Where:" label and a `<dl>` (one `dt` symbol, one `dd` meaning per row, named by the label). `sym` is inline TeX in `$...$`; `means` is plain student language. Both go through `fill`, so `{{key}}` works and a missing value throws like any other field. An absent or empty list renders nothing, so Unit 5 is unchanged. Content rules (`tests/content/validate.js`): `symbols` needs a formula, each entry has a non-empty `sym` and `means`, `means` is at most 20 words (inline maths not counted), and no slide, lecture, class-material or sample-paper wording. Explain each symbol of the formula once.
- Numbering (Units 1-4 only, ids `u1`..`u4`): section numerals 1..n count only rendered sections; each Theory `<h3>` leads with a visible `.sub-no` numeral "section.item" (for example "1.2") that is part of the heading name. Numbers are derived at render time (`subject/numbering.js`), never stored in content. Unit 5 renders without them.
- Intuition renders the text and, when the subject has one, its live figure inside `<div role="figure" aria-label="Intuition figure">`. The figure has its own `FigureBoundary`, and a lazy figure is wrapped in `Suspense` with "Loading figure…".
- Work it out renders an `<ol>` of steps. Every step is visible at once: the label, the calc line (monospace for `calc`, body text for `walk`) and the "why" line. There are no buttons in this section.
- The jump tabs are a `<nav aria-label="Sections">` around a list of links, not `role="tab"`. The current link has `aria-current="true"`. A count "n of m" follows the list.
- A click on a tab (`select` in `SubjectPage`) pins the tab, scrolls to the section instantly, moves focus to its heading, and replaces the URL with `#/<subject>/<section>` (no history entry). A modified click keeps the browser's own behaviour.
- The active tab comes from the reading line in `useScrollSpy.js`. Its formula is in `DESIGN.md` 6.2. A route section (`#/<subject>/<section>`) is scrolled to once, on load, by a layout effect.

## Rules to keep

- The section order is fixed: Theory, Intuition, Work it out (or Walk through), See it, Check, Exam, Practise. Empty sections are omitted, not shown empty.
- Section bodies are memoised elements, so a scroll-spy change does not re-render them.
- A section that throws must not take the page down: keep the `SectionBoundary` around every body.
- Titles come from `sectionTitle` and the curriculum. Do not write a title inside a section body.
- Callouts follow the `Callout` component; do not write a separate box.
- No section may hide its steps or answers behind a button (Work it out has no controls).

## Tests that guard it

- `app/src/subject/subject.test.jsx`: the page, the tabs and the scroll-spy.
- `app/src/pages/subjectview.test.jsx`: loading, load errors and the curriculum title.
- `app/src/pages/subjectroute.keyed.test.jsx`: a new subject gets a fresh load.
- `app/src/pages/routeerror.test.jsx`: the route error view.
- `app/src/sections/*.test.jsx`: Check, Exam, Practise and See it.
- `tests/app-e2e/navigation.spec.js` and `tests/app-e2e/sweep.spec.js`: deep links, section jumps and the sweep over every subject.
