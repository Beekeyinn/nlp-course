# NLP Study Site: Kathmandu University AIAC 536

An offline study website for the AIAC 536 Natural Language Processing course (MTech AI, Kathmandu University). It is built for one goal: answering the exam questions in the style of the sample exam with full marks, and with a real grasp of the mathematics behind each answer.

The site is a React 19 app built with Vite. It works without a network connection once it is installed. Every number on a subject page is computed live from editable inputs by the pure maths in `js/core/`, so nothing is typed in by hand.

## What the site does

Each subject is one scrolling page with up to seven sections, in this order:

1. **Theory**: the facts and formulas to write in an answer, with "In words:" lines under each formula.
2. **Intuition**: one short explanation and a live figure you can drag.
3. **Work it out** (or **Walk through** for subjects with no calculation): the full hand calculation with real numbers, every step visible.
4. **See it**: a figure you step through one move at a time, with Back, Next, Play and Speed.
5. **Check**: five multiple-choice questions, one of which asks you to compute a value.
6. **Exam**: the long exam-style problems, with a numeric checker for the parts that have a number.
7. **Practise**: a space to write a full answer under a timer, then compare it with the model answer and the marking scheme.

The jump tabs under the page title keep the sections in view as a table of contents.

The site uses one fixed colour for each concept across all pages. Q is blue, K is orange, V is green, attention weights are purple, and gate values run on a red-to-green scale. The same colours appear in formulas, matrices and diagrams.

## Status

- Units 1 to 9 are on the new site: 94 subjects. The old static site is still in the repository until the cutover is done.
- Built: the subject page and its sections, topic Check pages, unit pages with a concept map, the theme and reduced-motion switches, and the sidebar.
- Built since: the Exam focus pages, the mock exam (`#/focus-mock`) and the Home overview. Four pilot figures use the visualisation stack: a 3D view in unit 2.5.1, a canvas loss plot and a longer See it in unit 3.1.2, and two bar strips with motion (4.2.5 and 4.2.1); see `docs/features/three-figures.md`. `DESIGN.md` section 11.1 lists what is still open.

## Requirements

- A current Node.js release, and yarn. The JavaScript side uses yarn, not npm.
- Chromium, for the Playwright tests. Playwright can install it (see Troubleshooting).
- Python with uv is needed only for the course-material scripts in `scripts/`. The app and its tests do not use Python.

## Install

```bash
yarn install
```

The install runs a postinstall step, `scripts/vendor.mjs`. It copies the KaTeX math renderer from `node_modules/katex/dist` into `vendor/katex/`. The site loads KaTeX from that local copy and never from a CDN.

## Run

```bash
yarn dev        # development server; open the address Vite prints, then add a hash route such as #/u4-2-2
yarn build      # production build into dist/
yarn preview    # serve the production build
```

The production build also contains the old site under `dist/legacy/`. Every subject is on the React app now, so the old site is kept only until the cutover is done.

Open the site through HTTP, not by double-clicking `index.html`. The app uses ES modules, and browsers block those from `file://`.

## Tests

| Command | What it runs |
|---|---|
| `yarn test` | Builds, then the unit, Vitest, legacy end-to-end and app end-to-end tests. Run this before you commit. |
| `yarn test:unit` | `node --test "tests/**/*.test.js"`: core maths against reference values, golden values and content rules. |
| `yarn test:vitest` | Component and hook tests in `app/src` (jsdom). |
| `yarn test:app-e2e` | Real-browser checks of the app in Chromium: every subject, navigation, Play, and drag announcements. |
| `yarn test:e2e` | Real-browser checks of the old site, in `tests/e2e/`. |
| `yarn test:bundle` | Builds, then checks the entry-chunk size ceilings and the chunk layout. It is not part of `yarn test`. |
| `yarn vitest run app/src/sections/check.test.jsx` | One component test file. |
| `node --test --test-name-pattern="Q1" tests/golden.test.js` | Only the golden tests whose names match `Q1`. |

`docs/features/testing-and-guards.md` lists every guard and what it catches.

## Project layout

```
app/                  the React app: routes, shell, pages, subject page, sections, figures, math, subjects
app/src/subjects/     the registry (one entry per migrated subject) and one binding module per subject
js/core/              pure maths, no DOM; the only source of displayed numbers
js/units/<unit>/text/ one text module per subject
js/curriculum.js      the manifest of units, topics, subjects and pages
js/shared/            placeholder filling and shared helpers
tests/                core, content, design, scripts, app-e2e and legacy e2e tests
docs/                 PROJECT_FLOW.md and one file per feature in docs/features/
vendor/katex/         the local KaTeX copy, made by the postinstall step
scripts/              vendor.mjs, the static server for the legacy tests, and the course-material extraction scripts
class_materials/      course inputs (syllabus, sample exam, slides); author reference only (unit and topic pages show file names, with page numbers on topics)
```

`docs/PROJECT_FLOW.md` explains the whole app: how a subject is loaded, how its text, calculation and figures fit together, the state it keeps, and the build pipeline.

## How to study with it

Start a subject at Theory, then read Intuition and work through Work it out with a pencil. Use See it to step through the same numbers one move at a time: Back and Next move one step, Play runs the steps for you (it never starts by itself), and Speed sets how long each step stays on screen.

In Check, select an option, then press "Check answer" for that question. Until you press it, you can change your choice. The verdict explains why each option is right or wrong.

In Practise, write your answer under the timer, then open the model answer and the marking scheme.

Check your hand answers against the page. The live checker accepts a difference of up to 1e-3. Where a hand calculation rounds an intermediate value, the page shows the exam hand method as well as the exact result. For example, the Q1 output is [2.3395, 2.6605] exactly and [2.3396, 2.6604] when the weights are rounded to four decimals first, as in the exam. Expect that last-digit difference and know where it comes from.

The exam is 50 marks in 90 minutes. You attempt any five of six questions, so each question carries about 10 marks and about 18 minutes.

## Project documents

- `DESIGN.md` is the design contract: the colour code, the layout, the components and the decision log. Section 11.1 lists the features that are specified but not yet built.
- `docs/PROJECT_FLOW.md` explains how the app works, end to end.
- `docs/features/` has one file for each feature: the shell, the subject page sections, the figures, the recall sections, announcements and accessibility, the registry, and testing.
- `DECISIONS.md` records each choice the project made, with the reason and the alternatives. Read it when a result looks unexpected. It describes the old site as well as the decisions that still hold.
- `PROGRESS.md` and `REPORT.md` are the earlier status and report files for the old site.

## Troubleshooting

- **Math does not render.** Run `yarn install` again. The vendor step stops with "node_modules/katex/dist missing" when the dependencies were never installed.
- **The page is blank or a module fails to load.** The site was opened from `file://`. Run `yarn dev` or `yarn preview` and open the address it prints.
- **Playwright reports a missing browser.** Run `yarn playwright install chromium` once.
- **A port is in use.** Pass another port to Vite, for example `yarn dev --port 5180`. For the legacy tests, set `PW_PORT`, for example `PW_PORT=9000 yarn test:e2e`.
- **The bundle test says `dist/` is missing.** Run `yarn test:bundle`, which builds first.
