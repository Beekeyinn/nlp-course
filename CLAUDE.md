# CLAUDE.md

This file gives guidance to Claude Code when working in this repository.

## What this repo is

An offline study website for Kathmandu University AIAC 536 Natural Language Processing (MTech AI). The goal is full marks on exam questions in the style of the sample exam: each subject teaches the explanation and the hand calculation with real numbers. `DESIGN.md` is the design contract, and `docs/PROJECT_FLOW.md` explains how the app works end to end. Read both before structural work.

## Current state

- The site is a React 19 + Vite app in `app/`, built to `dist/`. Node and yarn only.
- Units 1 to 9 are migrated: 94 subjects with a registry entry (`app/src/subjects/registry.js`), the same 94 ids as `js/units/migrated.js`.
- The app has the subject page (Theory, Intuition, Work it out or Walk through, See it, Check, Exam, Practise), topic Check pages, unit pages with a concept map, and the shell.
- Built since: the Exam focus pages, the mock exam (`#/focus-mock`, R88) and the Home overview. The visualisation stack (2026-12-17): canvas figures (Konva, `app/src/figures/canvas/`), one 3D figure (`Rotate3D`, `app/src/figures/three/`) and the lazy `motion` wrapper, on the pilot figures of u2-5-1, u3-1-2, u4-2-1 and u4-2-5 (R110 to R114). `DESIGN.md` 11.1 lists what is still open.
- After a context reset, re-read this file and `docs/PROJECT_FLOW.md`, then check `DESIGN.md` 11.1 for open items.

## Commands

Package manager: **yarn** (not npm). Only the class-material scripts in `scripts/` use Python, through `uv`; the app does not need Python.

```bash
yarn install                 # installs dependencies, then copies KaTeX to vendor/katex (postinstall)
yarn dev                     # Vite dev server for app/
yarn build                   # production build to dist/ (assets and index.html only)
yarn preview                 # serve dist/
yarn test                    # build, then test:unit, test:vitest and test:app-e2e
yarn test:unit               # node --test "tests/**/*.test.js": core maths, golden values, content
yarn test:vitest             # vitest run for app/src (jsdom)
yarn test:app-e2e            # Playwright against the Vite dev server (port 5188), including tests/app-e2e/viz-foundation.spec.js (3D and canvas pilots)
yarn test:bundle             # build, then the bundle-size and chunk guard
```

`yarn test` does not include `test:bundle`; run it on its own after a change that touches the entry chunk. Fix every failure before the next module.

For a single test file, use the runner directly, for example `yarn vitest run app/src/sections/check.test.jsx` or `node --test --test-name-pattern="Q1" tests/golden.test.js`.

## Architecture

- `app/`: the React app. `app/src/routes.jsx` (hash router), `shell/` (top bar, sidebar, theme and motion), `pages/` (Home, SubjectRoute, SubjectView, TopicQuiz, UnitOverview, errors), `subject/` (the subject page and its tabs), `sections/` (Theory, Intuition, Work it out, See it, Check, Exam, Practise, Callout), `figures/` (Flow, StageFlow, MathPanel, Matrix, Network, Timeline, NumberSlider and the unit figures; `canvas/` for Konva 2D figures, the only importer of konva; `three/` for the 3D figure `Rotate3D`, the only importer of three and fiber; `motion.js`, the lazy `motion` wrapper), `math/` (KaTeX), `subjects/` (the registry and one binding module per subject), `styles/` (tokens), `test/` (shared contract suites).
- `js/core/`: pure maths with no DOM. It is the only source of displayed numbers: every value on a page is computed live from `bind` and `js/core`, and nothing is typed in.
- `js/units/<unit>/text/<id>.js`: one text module per subject, exporting `subject`. `js/units/focus/` holds the focus topic and paper text (not yet rendered).
- `js/curriculum.js`: the one manifest of units, topics, subjects and page ids. Ids are positional: `u4-2-2` is unit 4, topic 2, subject 2; a topic Check page is `u1-2-check`.
- `js/shared/`: `fill.js` (placeholders; throws on a missing value), `compute-labels.js`, `katex-config.js`, `mathtext-core.js`, `answer.js`, and `preprocessing-data.js` and `preprocessing-calc.js` (the preprocessing maths, moved from the old `js/modules/`).
- `js/ui/format.js` and `js/ui/progress.js` are the only files left in `js/ui/` (number formatting and the local progress store). The rest of the old site was removed at the cutover; see "Cutover".
- `tests/`: `core/`, `content/` (schema and text rules), `design/` (contrast), `scripts/` (bundle and import guards), `app-e2e/` (real-browser checks of the app), `fixtures/` and `cases/` (shared numbers).
- `vendor/`: KaTeX copied from `node_modules` at install time. The site never loads assets from a CDN.
- Every page supports light and dark themes, is responsive, keyboard accessible, and honours reduced motion. Motion is only used to show a concept's change, and playback never starts by itself.

## Golden tests (must pass in Node and appear live in the pages)

- Q1 attention, with Q=[2,1], K=[[1,0],[0,1]], V=[[3,2],[1,4]] and d_k=2: scores [2,1]; scaled [1.4142,0.7071]; weights [0.6698,0.3302]; output [2.3396,2.6604]. Caveat: exact arithmetic gives [2.3395,2.6605]. The spec's output comes from rounding the weights to 4 decimals before multiplying by V. Compare the golden output at tolerance 1e-3, or show both values (the exact value and the hand-rounded exam value); never fake the core math to match. Log the choice in `DECISIONS.md`.
- Q2 positional encoding, with pos=2 and d_model=4: [0.9093,-0.4161,0.0200,0.9998]. Arguments are in radians.
- Q3 multi-head, with x=3. Head 1 uses Wq=2, Wk=1, Wv=1; head 2 uses Wq=1, Wk=2, Wv=3. Result: head1=3, head2=9, concat=[3,9]. Softmax over a single score is exactly 1, so the scores 18 and 18 are irrelevant. Teach this trap.

## Exam format

The exam is 50 marks in 90 minutes: attempt any 5 of 6 questions, about 10 marks and 18 minutes each. A question is either "explain why + compute a hand-sized example" or a theory essay. Numerics use 1–2 tokens, dimensions 1–4, 3–4 decimals and radians. The sample exam image overrides the typed fallback in `PROMPT.md`; log any differences.

## Content and pedagogy rules (enforced by tests)

- Each subject has Theory as bullet lists (`points`, at most 60 words per item). A formula has its "In words:" line directly beneath it. Pitfalls attach to the item they clarify; there is no closing Pitfalls section.
- Intuition text is at most 80 words, excluding inline maths. Work it out has every step visible, no buttons; it may open with a `question` block (<=70 words, complete: givens, what is asked, format) a step may carry a `formula` with its "In words:" line (<=25 words), and a step of a several-part Work it out may carry an `ask` (the part prompt, <=25 words excluding inline maths); the question is required in every subject (REQUIRE_QUESTION is `true` in tests/content/validate.js), and its filled text is held to the word limits by `app/src/subjects/workItOutQuestion.test.js`. See it steps have a one-sentence caption each.
- Check has exactly five questions, each with four options and four "why" entries; exactly one is the compute question. Options are never shuffled.
- The digit rule: a `calc` string, a Work it out `question`, a step `ask` and a step `formula` may not contain a number longer than one character unless it comes from a placeholder. Numbers come from `bind`, never from the page text.
- Every displayed number is computed from `js/core`. A figure shows how a process runs with live values and never states a rule or a definition; those belong in the text sections.
- Concept colours are fixed site-wide: Q blue, K orange, V green, attention weights purple, gates on a red-to-green scale. Never reuse one for another meaning.
- Class materials (`class_materials/`) are author reference only. No visible text in the app refers to slides, lectures, class materials, the sample paper, "Exam Qn" labels or a source line. The one exception is the reference lines on unit and topic pages: the unit overview names the mapped class-material files (`js/unitMaterials.js`), and each topic heading (unit overview topic list, topic Check page) carries "Reference: <file>, <locator>; ..." with page or slide numbers (`js/topicMaterials.js`). Tests forbid the wording elsewhere (`tests/content/unitMaterials.test.js`, `tests/content/topicMaterials.test.js`, `tests/content/wording.test.js`). Non-rendered `source:` fields stay as author metadata.
- Inline maths is `$...$`; a literal dollar sign is `\$` (DECISIONS.md D13).
- No gamification: no streaks, badges, scores for progress or praise. Progress is the student's own studied mark and a plain count, once it is built (`DESIGN.md` 11.1).

## Workflow contract

- Ambiguity: choose the most defensible option and record it in `DECISIONS.md` (what, why, alternatives).
- A UI change follows `DESIGN.md`: read the design rules for the surface, build with the existing tokens and components, and record any new token or decision in `DESIGN.md` Section 11.
- Done means the relevant tests pass (`yarn test`, and `yarn test:bundle` after changes to the entry chunk), the docs in `docs/` match the code, and the open items in `DESIGN.md` 11.1 are updated.

## Cutover

The legacy cutover is done (2026-12-17): the old site and its tests are removed, and `docs/superpowers/plans/cutover-report.md` lists every path. `DECISIONS.md` and `PROGRESS.md` describe the old site and are history; append to them, do not rewrite them.
