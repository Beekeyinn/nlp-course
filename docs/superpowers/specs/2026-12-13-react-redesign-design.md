# React redesign of the NLP study site: design

Date: 2026-12-13. Status: draft, awaiting the user's approval.

## Intent and why

The site is a self-contained, offline study site for Kathmandu University AIAC 536 Natural Language Processing (MTech AI). Its one user studies for a 50-mark, 90-minute written exam in which most questions ask the student to explain a concept and then compute a small worked example by hand.

The user wants the site rebuilt in React, using only React and Node, with a new visual design. The new design should help the user take in and retain the material better. It does this in three ways: stronger visuals, a complete step-by-step calculation for every computable concept (placed in the theory flow, for intuition), and interactive flows that the user steps through.

## Goals

1. Rebuild the site as a React (JSX) application built with Vite and running on Node only. Python is removed from the project.
2. Replace the current visual design with a new one, "Dark studio":
   - Dark is the default, and a light theme is available.
   - The choice persists on the device.
3. Give every subject one scrolling page with pinned jump tabs. The sections run in this order:
   1. **Theory.** Bullet points, each formula with its "In words" line, and Pitfall and Note callouts inside the section they clarify.
   2. **Intuition.** One plain-language sentence, plus a live figure the user can manipulate, for example by dragging a vector.
   3. **Work it out.** One continuous worked solution with every step visible and never interrupted. Each step shows its calculation with real numbers and a one-line "why". Subjects with no calculation get the same format under the name **Walk through**, stepping through a process or a worked case.
   4. **See it.** The visual step-through. A figure animates one step at a time under Back and Next controls, with a one-sentence caption per step and live values or tensor shapes. Where the content is a pipeline, the boxes are clickable and open their maths with the current numbers.
   5. **Check.** Mock-test style questions, each with exactly four options, testing intuition. Each Check set includes one "compute it" question with fresh numbers, and every option shows an explanation once chosen.
   6. **Exam.** Exam-style long questions, kept from the current site.
   7. **Practise.** The answer trainer, kept from the current site.
4. Make the jump tabs a table of contents:
   - They stay pinned while the page scrolls.
   - The current section is highlighted.
   - Clicking a tab scrolls to its section.
5. Bring the learning-visualizer's five diagram types into the site as reusable React figure components, not as generated standalone HTML:
   - **Flow** for pipelines and algorithms.
   - **Network** for a per-unit concept map showing which concepts feed which.
   - **Timeline** for NLP history.
   - **Matrix** for comparisons such as model families and metrics.
   - **Hierarchy** for the unit and topic tree.
6. Keep the site fully offline after the dependency install. `yarn build` produces static files, and nothing is loaded from a CDN at runtime.

## Non-goals

- New syllabus content beyond what the current 94 subjects, the Exam focus section and the mock exam cover. The exceptions are the new per-subject data that the new sections need: the intuition sentence, the Work-it-out steps, the See-it steps and the Check questions.
- A backend, accounts or any network service. Progress stays in `localStorage`.
- TypeScript. The code is JavaScript with JSX.
- MDX or another content-authoring format. The existing content files stay the source.

## Anti-goals (a failure even if it technically works)

- Any number displayed on a page that is typed in rather than computed live from `js/core`.
- Any reference to class materials on the site: slides, lectures, "class materials", the sample exam paper, "Exam Qn" labels or source citations. The rule in DECISIONS.md D12 carries over unchanged.
- Theory or explanation inside a figure. Figures show only how the process runs; explanation lives in Theory, Intuition and Work it out.
- A Work-it-out section that hides steps behind buttons or breaks the solution into gated pieces.
- Decorative motion. Motion only animates what changes in the concept between states, and reduced motion shows end states with no auto-play.
- Losing the independent numeric check: `js/core` must still be verified against values produced by a separate implementation.
- Regressing accessibility. WCAG 2.2 AA, full keyboard use, visible focus, and focus management on every overlay all still hold.

## Constraints

- **Stack:**
  - React with JSX, built with Vite, managed with yarn.
  - Node is the only runtime, with no Python anywhere, including tests.
  - The site must work when served as static files.
- **Routing:** hash-based (`#/u4-2-3`), so that the static build opens offline without server rewrites.
- **Maths:** `js/core/` stays pure (no DOM) and is imported unchanged by the app and by Node tests.
- **Content source:** the per-subject content files in `js/units/<unit>/text/*.js` stay the source of truth. Their schema is described in DESIGN.md Section 7:
  - theory items with `points`, `formula`, `inWords` and item-level `pitfalls` (tags "Pitfall" and "Note");
  - exam items;
  - trainer items;
  - Check questions;
  - `data.computed` descriptions.
- **Inline maths:** `$…$` TeX in content strings renders with KaTeX. SVG labels use Unicode sub- and superscripts. The current helpers in `js/ui/mathtext.js` (`splitMath`, `speakTex` and friends) define the behaviour to keep.
- **Concept colours stay fixed site-wide:**
  - Q blue;
  - K orange;
  - V green;
  - attention weights purple;
  - gates on a red-to-green scale.
  The new palette must keep each concept distinct, and each pair legible, in both themes.
- **Pedagogy rules that carry over from CLAUDE.md:**
  - every formula has an "In words:" line;
  - concrete small numbers come before symbols;
  - theory beats stay within the prose budget (currently at most 60 words per theory item's bullets).
- **Golden values must appear live on their pages:**
  - Q1 attention;
  - Q2 positional encoding;
  - Q3 multi-head.
  The values are listed in CLAUDE.md. For Q1, show both the exact output and the exam's rounded output.
- **Packages (decided):**
  - `react` and `react-dom`;
  - `react-router` in hash mode;
  - `motion` (formerly Framer Motion) for See-it step animation;
  - `@xyflow/react` for draggable Flow and Network diagrams;
  - `d3-scale` and `d3-shape` for charts;
  - `katex`;
  - Vitest with `@testing-library/react` for component tests;
  - the existing `@playwright/test` for end-to-end tests.

## Approaches

Three ways were considered. The user picked A.

- **A · Vite + React, reusing the current content and maths (chosen).** Import `js/core` and the per-subject content files as they are, and rebuild pages, figures and the new sections as React components.
  - It is the fastest route and re-authors nothing.
  - Every number stays live from the same tested maths.
  - The cost is adding the new section data (Work-it-out steps, See-it steps, four-option Check questions, the intuition sentence) to each of the 94 subjects' content files.
- **B · Vite + React with MDX content.** Rewrite every subject as an MDX file with components inline.
  - It is pleasant to author.
  - It was rejected because it re-authors all 94 subjects and discards the current content files and their tests, with a high risk of accuracy loss.
- **C · Astro with React islands.** Static rendering with interactive islands.
  - It was rejected because it adds a second framework, against "React and Node only", and nearly every section here is interactive, so the islands model buys little.

## Decided by the user

| Decision | Choice |
|---|---|
| Commit current work first | Done by the user before this branch |
| Migration style | Incremental |
| Language | JavaScript (JSX) |
| Number checks without Python | Run the NumPy references one last time and commit their outputs as JSON fixtures; Node tests compare `js/core` against those fixtures; delete the Python afterwards |
| Visual direction | B, "Dark studio": dark canvas, glowing concept colours, a live manipulable model, step scrubber |
| Theme | Dark by default, light available |
| Page structure | One scrolling page with pinned jump tabs (table of contents with scroll-spy), not tab panels |
| Section order | Theory → Intuition → Work it out → See it → Check, then Exam and Practise |
| Work it out | A continuous full worked solution, all steps visible, never interrupted |
| See it | Step-by-step visual with Back and Next |
| Check | Mock-test style, 4 options per question, intuition-focused |
| Approach | A (above) |

Mockups of the chosen direction are in `.superpowers/brainstorm/84027-1797145578/content/design-v2.html`. That mockup is a draft:
- the user later moved Theory before Intuition;
- Work it out became a non-interactive full solution;
- the "try the last step" interaction moved into Check as a four-option "compute it" question.

## Calls made by Claude (correctable)

- **Exam and Practise are kept** as sections 6 and 7, because they are the exam practice the site already has.
- **"Walk through" replaces "Work it out"** for subjects with no calculation, for example ethics and NLP history.
- **The learning-visualizer skill's generator is not used at runtime.** Its output loads Vis.js, D3 and Mermaid from CDNs, which breaks offline use. Its five diagram types are reimplemented as React components with the packages above, and the skill is used as a design vocabulary.
- **DESIGN.md is rewritten** for the new direction, bootstrapped through `~/.claude/memory/design-document-maintenance.md`. The user approves its Section 1 before any UI is built, as the global UI rules require. The current DESIGN.md is archived, not edited in place.
- **Live values bind per subject.** Each subject keeps a small binding module, in the spirit of today's `js/pages/<id>.js` page builders, that maps the subject's computed values (from `js/core`) into the Work-it-out steps, the See-it steps, the theory overrides and the Check "compute it" options.
- **The old site stays runnable until the new one reaches parity.**
  - The React app lives in its own source tree.
  - The old static site keeps working until every subject, the Exam focus pages and the mock exam are on React.
  - Then the old `js/ui`, `js/pages`, `js/modules/*` UI code, `index.html` and `css/` are removed in one cleanup step.
- **A branch is needed.** Git commands are blocked in this session, so the user creates the working branch (for example `react-redesign`).

## Resolved after the builder check

Decided by the user:

- **Check content.** Each subject has 5 four-option questions, about 470 in all. One of them is a "compute it" question that uses a fixed alternative set of numbers (not random per load); its four options are computed live from `js/core`, the correct one plus three distractors built from common mistakes. Today's topic Check bank is converted and expanded to four options with a per-option explanation, and new questions are written to reach 5 per subject.

Calls made by Claude, correctable. The user said "go with your pick"; the first two are recorded as calls because the user's reply named only the Check volume:

- **Figures are redrawn.** Every figure is redrawn as a new React visual in the new design. See it replaces today's data-flow and stepper parts. Old imperative figures are not wrapped and reused.
- **Topic quizzes.** Today's topic Check pages (`#/<unit>-<topic>-check`) become a Topic quiz that pulls together the Check questions of every subject in the topic. Topic quizzes keep their routes and their "n of m" result, and still do not count toward subject progress.
- **New content is authored by Claude.** That covers `intuition`, `workItOut`/`walkThrough`, `seeIt` and the Check questions for all 94 subjects. Class materials are read only to check accuracy and are never cited.
- **"Computable" means** the subject has `js/core`-backed values in `data.computed`. Those subjects get Work it out; the others get Walk through. Every subject gets See it; non-computable subjects step through a process or a worked case.
- **Exam, Practise, the Exam focus pages and the mock exam are rebuilt** as React components with the same behaviour in the new design: the live checker, reveal-next-step, the closed answer key, and the mock-exam timer and saved state.
- **Fixtures.** Every test that runs Python today, including `tests/bridges.test.js` and the `tests/reference/*.py` references, is frozen to committed JSON fixtures, including the Q1 rounded-weights variant. After Python is removed, the fixtures cannot be regenerated; that loss is accepted.
- **Switch-over:**
  - The React app is built as its own Vite entry beside the old static site, and the old site stays the default until parity.
  - Subject routes keep the `#/<subject-id>` form.
  - Old part deep links map onto the new sections: theory → Theory; dataflow and step → See it; exam → Exam; trainer → Practise.
  - New section anchors are `#/<subject-id>/<section>`.
  - `localStorage` progress keys (studied state, rail state, theme) are reused so progress carries over.
- **Stack details:**
  - `yarn test` runs `node:test` (core against fixtures and content validation), Vitest, and Playwright with `vite preview` as its web server.
  - Routing uses React Router v7 `createHashRouter`.
  - KaTeX CSS and fonts come from the `katex` package through Vite; `vendor/` is dropped.
- **Order and the design gate.** No UI is built before the user approves the new DESIGN.md Section 1. Scaffolding, the fixture freeze, the content schema and its validation test, and content authoring may start before that. The `design-v2.html` mockup, with the changes noted above, is the visual reference.
- **Prose budgets:** at most 60 words per theory item's bullets, and at most 80 words for the Intuition text. The old 350-words-per-module total is dropped, because a page now has seven sections.

## Left to the builder

- The Vite configuration and source layout (for example `src/` with `app/`, `components/`, `figures/`, `sections/`, `subjects/`), as long as `js/core` and the content files are imported, not copied.
- The exact data shapes for the new section fields in the content files:
  - `intuition`;
  - `workItOut` (or a `walkThrough` variant);
  - `seeIt` steps;
  - `check` questions with four options, the answer, and a per-option explanation.
  The shapes must be documented in the new DESIGN.md, and validated by a Node test that every subject has them.
- How the See-it figures are factored: a shared stepper shell plus per-concept figure components, reusing the `@xyflow/react` Flow component where the content is a pipeline.
- The palette values and type scale. They must meet WCAG 2.2 AA in both themes, keep the fixed concept colours distinct, and be recorded as tokens in the new DESIGN.md.
- The order in which units are migrated. Unit 4 (attention) is a sensible pilot, because it holds two of the three golden questions.
- The test migration:
  - port the Playwright specs (content-rule lints, raw-TeX lint, golden values, per-page error checks) to the new app;
  - add a Vitest test for each section component;
  - keep `node:test` for `js/core` against the frozen fixtures.

## Success looks like

- `yarn dev` and `yarn build` work, and `yarn test` passes, with no Python on the machine.
- Every one of the 94 subject pages, the Exam focus pages and the mock exam run in the React app in the new dark design, with a working light theme.
- Every computable subject shows a complete Work-it-out solution and a See-it step-through, with live numbers and four-option Check questions.
- The content-rule, raw-TeX, golden-value and accessibility checks all pass in the end-to-end suite.
