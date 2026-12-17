# Project flow

This file explains how the study site works from start to finish: the curriculum, the subject registry, the lazy loading of each subject, the page that shows it, the state the app keeps, and the build and test pipeline. It describes the code as it is now. The design rules are in `DESIGN.md`. Each feature has its own file in `docs/features/`.

## 1. What the project is

A static study site for AIAC 536 Natural Language Processing. It is one React 19 app in `app/`, built by Vite into `dist/`. It works offline: KaTeX is copied into `vendor/katex` at install time, and no CDN is used. The old plain-JavaScript site was removed at the legacy cutover (2026-12-17); its paths are listed in `docs/superpowers/plans/cutover-report.md`. Only `js/ui/format.js` and `js/ui/progress.js` remain of its `js/ui/` folder.

## 2. Shared code

| Path | What it holds | Used by |
|---|---|---|
| `js/core/*.js` | Pure maths: attention, embeddings, n-grams, the LSTM, evaluation and so on. No DOM. | `bind` modules and tests |
| `js/units/<unit>/text/<id>.js` | One file per subject: the text, the Work it out steps, the See-it captions, the Check questions, the Exam problems and the Practise trainer. Exports `subject`. | The registry (`load()`) |
| `js/units/focus/text/` | Focus topic groups (`topics.js`) and papers (`papers.js`). The focus pages are not built yet, so the app does not render them. | The curriculum (focus page ids) |
| `js/curriculum.js` | The single manifest of units, topics, subjects and pages, with ids and titles. No DOM. | Sidebar, routes, unit pages, topic quizzes |
| `js/importance.js` | The exam-priority list: the important subject ids, and the topic ids that hold one, derived from the curriculum. Data and two checks, no DOM. | Sidebar, unit overviews, Home, the Important pills |
| `js/shared/fill.js` | Placeholder filler: `{{key}}` and `{{a.b.0}}` read the subject's values. It throws on a missing or non-finite value. | Every section that shows text |
| `js/shared/compute-labels.js` | The plain-words labels for compute inputs, and the validator for them. | The Check section, the content tests |
| `js/shared/preprocessing-data.js`, `js/shared/preprocessing-calc.js` | The preprocessing maths and data for Unit 1 and 7 subjects, moved from the old `js/modules/preprocessing/` at the cutover. `preprocessing-calc.js` imports `js/core/preprocessing.js`. | The Unit 1 and 7 bind modules and their tests |
| `js/ui/format.js` | Number formatting (`fmt`, `fmtAny`). Its own bundle group (`vite.config.js`). | About 170 app imports |
| `js/ui/progress.js` | Local progress: Topic quiz results (`nlp.checks`) and studied marks (`nlp.progress`). | `TopicQuiz.jsx` (writes `nlp.checks`) |

Subject ids are positional and have no slashes: `u4-2-2` is unit 4, topic 2, subject 2. A topic quiz id is `<unit>-<topic>-check`, for example `u1-2-check`.

## 3. The curriculum

`js/curriculum.js` is the one source of order. It holds 9 units, 32 topics and 94 subjects. Each subject has a page, and each topic has a Check page. The page table (`pageById`) also holds the focus pages: 1 overview, 20 focus topics and 3 focus papers. The sidebar, the breadcrumb, the unit pages, the topic quizzes and the page titles all read from it. The title of a page comes from here, so the page `<h1>` matches the sidebar.

The Previous and Next links at the foot of each page use a second, flat order, built in `app/src/shell/pageNav.js` from the same curriculum walk. It holds 169 entries: Home, then each unit overview, its topics' subjects and Check pages, then the Exam focus pages and the mock exam last. It reads the priority list in `js/importance.js` too, through `isInImportantView(pageId)`, the one predicate the sidebar also reads, so the Important only switch skips the same pages in both places. The `neighbours()` helper in `js/curriculum.js` has no caller now. It walks the page list without the unit overviews or the mock exam, and its only caller, the old site's `js/app.js`, was removed at the cutover.

## 4. Routes

The app uses a hash router (`createHashRouter` in `app/src/routes.jsx`). Every URL is `index.html#/...`. The tree is:

- `Layout` (`app/src/shell/Layout.jsx`) is the root. Its child is a pathless route with `errorElement: <RouteError />`, so a throw in any page shows the error inside the shell.
- `#/` is `Home`, the overview (unit cards, progress, Continue link, Exam focus entry).
- `#/<unit>` is `UnitOverview`, loaded lazily (it pulls in `@xyflow/react`). Its concept map reads the nodes and edges of each unit from `app/src/pages/unitMaps.js` (units 1 to 9; `unitmaps.test.jsx` checks the map). Unit 5's map at `#/u5` has ten nodes and eleven edges. Unit 7's map at `#/u7` has eight nodes and seven edges. Unit 8's map at `#/u8` has eight nodes and nine edges, and Unit 9's at `#/u9` has eight nodes and eight edges. When Important only is on (section 8), the topic and subject lists on the unit overview show only the important ones, for units 1 to 9. The concept map does not change; it carries a note.
- `#/<topic>` or `#/<unit>-<topic>-check` is `TopicQuiz`. A topic without a Check page shows its plain title.
- `#/<subject>` is `SubjectRoute`, which picks the view in this order: a focus id goes to the focus pages; a unit id goes to `UnitOverview`; a topic or Check page goes to `TopicQuiz`; a page that is a registered subject (in `MIGRATED_SUBJECTS`) goes to `SubjectEntry`, which renders `SubjectView` only when the registry holds the id; anything else, including an id with no registry entry, goes to `NotFound` ("Page not found", with a link home). There is no separate not-migrated view.
- `#/<subject>/<section>` is the same route with a section. A legacy section name (for example `dataflow`, `step` or `trainer`) is replaced with its new name (`see`, `practise`). An unknown section keeps the page at the top.
- Every page has a Previous and Next nav at the foot of `main`, rendered by `PageNav` inside `Layout` after the route's outlet. It links to the neighbours in one flat order (section 3). Home has a Next link to Unit 1 and no Previous link. The mock exam (`#/focus-mock`) has a Previous link and no Next link. The old ids `#/mock-exam` and `#/focus-start` resolve to the same neighbours as their new pages. A route with no neighbour (the 404 route, or an unknown id) shows no nav at all. With Important only on, the links skip every page the sidebar hides, including when the current page is hidden (DECISIONS.md D23). The nav also renders under the "Loading…" fallback and on the `RouteError` page (DECISIONS.md D25).

## 5. The subject registry and lazy load

`app/src/subjects/registry.js` has one entry per migrated subject: 94 subjects, all in units 1 to 9. Each entry is:

```js
"u4-2-2": {
  load: () => Promise.all([import("../../../js/units/u4/text/u4-2-2.js"), import("./u4-2-2.js")]).then(pair),
  figures: {
    intuition: lazy(() => import("../figures/u4/u4-2-2-intuition.jsx")),
    see: lazy(() => import("../figures/u4/u4-2-2-see.jsx")),
  },
},
```

- `load()` imports the subject text and its binding module together. It resolves `{ subject, bind }` (`pair`). So the calculation code (the `bind` module and the `js/core` modules it uses) loads when the subject opens, not when the app starts. This is R72. Since R89 the registry itself, `SubjectView`, the sections and KaTeX are also lazy: `SubjectRoute` loads them as one chunk family when a subject or a topic Check page opens, and shows the page's h1 and "Loading…" meanwhile.
- `figures.intuition` and `figures.see` are `React.lazy` imports. They load when their section renders.
- A failed text or bind import rejects `load()`. `SubjectView` catches it and shows the subject error (`DESIGN.md` 6.1).

The bind module (`app/src/subjects/<id>.js`) exports `bind(subject)`. It returns `{ values, compute }`: `values` feeds `fill` and the figures, and `compute` is `null` or the data for the one compute question in Check.

## 6. Opening a subject

1. `SubjectRoute` sees a registry entry and renders `<SubjectView key={id} id={id} entry={registry[id]} />`. The `key` stops one subject's load state reaching the next one.
2. `SubjectView` calls `entry.load()` inside an effect. It checks that the module has `subject` and a `bind` function. It sets the title from the curriculum (`pageById[id].title`, rule R58) and calls `bind(subject)`.
3. While the load runs, it shows the page title and "Loading…". On success it builds the nodes for See it, Check, Exam and Practise. Each is only built if the subject has that content. `SubjectView` does not render the text sections itself.
4. It renders `SubjectPage` with `subject`, `bound`, the lazy Intuition figure (wrapped in its own `Suspense`) and the four built nodes.
5. `SubjectPage` (`app/src/subject/SubjectPage.jsx`) lists the present sections in fixed order (`sections.js`): Theory, Intuition, Work it out (or Walk through), See it, Check, Exam, Practise. It groups them into the tabs of `groups.js`: Learn (Theory, Work it out), Understand (Intuition, See it, Check) and Exam (Exam, Practise). `SubjectTabs.jsx` draws the pinned tablist (only with two or more tabs), and each tab is one `role="tabpanel"` with its `<section>` elements. A visited tab stays mounted and `hidden` when inactive; a tab never visited is not mounted. Each section body sits in its own `SectionBoundary`.
6. Routing. `#/<subject-id>` opens Learn. `#/<subject-id>/<section>` selects the tab that holds the section and scrolls to it instantly. A tab click, or Enter or Space on a focused tab, selects it and replaces the URL with that tab's first section (no history entry). Arrow keys only move focus between tabs (R101). `SubjectRoute` maps legacy part ids first (`mapLegacySection`).

## 7. Data flow of one subject

Take `u4-2-2` as the example.

1. The text file `js/units/u4/text/u4-2-2.js` holds `theory`, `intuition`, `workItOut`, `seeIt`, `check`, `exam` and `trainer`. Its text uses `{{placeholders}}` and `$...$` maths.
2. `bind` in `app/src/subjects/u4-2-2.js` computes every number from `js/core`, puts the displayed values into `values`, and builds `compute` for the compute question.
3. Theory, Intuition text and Work it out read `values` through `fill`. Intuition also shows the subject's `images` (slide images, R98) between its text and its live figure. Maths goes through `MathText`, which uses KaTeX. A formula first goes through `stackFormula` (`js/shared/mathtext-core.js`), so a formula written on several lines becomes aligned rows before it is rendered (R100). A bad placeholder throws, and the section boundary shows the error instead of a blank.
4. See it renders the subject's figure (`figures.see`, lazy) inside `SeeIt`, which passes `step`, `values` and `animate` to it. The figure is inside `FigureBoundary`. A Flow wider than its column is fitted inside the figure: scaled to no less than 0.85, then cut into bands, and only then given a sideways scroll region, with its cue above the canvas. A Network lists its stages instead when it cannot scale or wrap. On a viewport at least 40rem tall, the Back, Next and Play bar sticks to the bottom of the viewport inside the See it card (R109, D63). The fit is measured from the column width at run time (`docs/features/figures-and-flow.md`, "Fitting a wide diagram").
5. Check reads `questions` and `compute`. `prepare()` validates everything up front, so a bad question throws at render.
6. Exam and Practise read their own content in the same way.

Unit 5 uses four shared figure components from `app/src/figures/u5/`, in addition to `Flow`, `StageFlow` and `StepData`. `MaskGrid` is a static attention table (5.1.2, 5.2.1 and 5.2.2). `LoraFlow` draws the LoRA forward pass (5.1.4 See it). `FamilyFlow` draws one toy forward pass per family kind: `bert` (5.2.1), `gpt` (5.2.2) and `llama` (5.2.3). `RlhfFlow` draws the RLHF loop (5.3.2 See it). Each subject's own files still hold its text, its `bind` module and its figures; the components take their `data` from the subject's `values`. `DESIGN.md` 7.3 lists their accessibility contract.

Two figure kinds draw on a canvas instead of in the DOM. The u3-1-2 loss plot is a `Konva2D` (`app/src/figures/canvas/`, Konva), and the u2-5-1 Intuition view is a `Rotate3D` (`app/src/figures/three/`, three.js through React Three Fiber). Both are lazy: they load only when the figure is near the view (`useNear`, 200px), and each has a DOM twin that carries its values. `app/src/figures/motion.js` wraps the `motion` library for the two bar strips (u4-2-5 weights, u4-2-1 Blend). The chunk rules are in `docs/features/three-figures.md`, the figure rules in `DESIGN.md` R110 to R114.

Unit 7 (NLP Applications and Multilingual NLP) is served by the React app, with 8 subjects (7.1.1 to 7.1.5 and 7.2.1 to 7.2.3). Its maths lives in `js/core/applications.js` (for example `bestSpan`, `tokenF1`, `rougeOf`, `bleuOf` and `transferGap`). `js/units/u7/compute.js` is now a re-export barrel: it re-exports those functions so the old Unit 7 pages keep their imports. Bind modules import from `js/core/applications.js`, never from the barrel. Unit 7 uses two shared components from `app/src/figures/u7/`: `TokenMatch` (the token overlap between two rows) and `ValueBars` (labelled bars on one shared scale). `DESIGN.md` 7.3 lists their contracts.

Unit 8 (Evaluation, Explainability, and Responsible AI) and Unit 9 (Ethics, Safety, and Emerging Trends) are served by the React app, with 8 subjects each (8.1.1 to 8.3.2 and 9.1.1 to 9.3.3). Their maths lives in `js/core/interpretability.js` (Unit 8, for example `sigmoid`, `deletion`, `logit` and `dropStats`) and `js/core/safety.js` (Unit 9, for example `effectSize`, `kAnonymity`, `laplaceScale`, `pooledRate` and `successCurve`). `js/units/u8/calc.js` and `js/units/u9/compute.js` are re-export barrels, as Unit 7's is. Unit 8 uses `OutcomeTable` from `app/src/figures/u8/` for its confusion counts (8.1.1 and 8.3.2). Unit 9 uses `TallyList`, `CurvePlot` and `Rows` from `app/src/figures/u9/`. `DESIGN.md` 7.3 lists their contracts (R107 and R108).

Content rules are checked before the page is shipped: `tests/content/validate.js` (the schema), `tests/content/schema.test.js`, `app/src/subjects/option-length.test.js`, `app/src/subjects/compute-options.test.js` and `app/src/subjects/compute-labels.test.js`. See `docs/features/testing-and-guards.md`.

## 8. State

The app keeps state in `localStorage`. Every read and write is wrapped, and a blocked store falls back to memory for the page.

| Key | Written by | Meaning |
|---|---|---|
| `nlp.theme` | `useTheme` (`dark` or `light`) | The colour theme. Dark is the default. |
| `nlp.motion` | `useMotion` (`full` or `reduced`) | The site's own reduced-motion switch. It can only add reduction. |
| `nlp.rail` | `Layout` (`open` or `rail`) | Wide-screen shell state (above 768px). `open` (the default) shows the full sidebar. `rail` shows the 3.5rem unit rail of the nine unit numbers (`app/src/shell/UnitRail.jsx`) instead. Before 2026-12-16, `rail` meant the sidebar was hidden; a stored `rail` now shows the rail (DECISIONS.md D22). Not synced across tabs. |
| `nlp.important` | `Layout` through `useImportantMode` (`full` or `important`, default `full`) | The Important only switch in the Settings footer at the end of the sidebar and the drawer. When `important`, the sidebar and the unit overviews show important topics and subjects only, and the current page's unit, topic and subject stay. The concept map, Home, the Check pages and the subject pages are not filtered. Changes are announced in the status region. Not synced across tabs. |
| `nlp.checks` | `progress.setCheck` from `TopicQuiz` | Topic quiz results, shape `{ [topicId]: { right, total } }`. |
| `nlp.progress` (+ `nlp.progress.v`, `nlp.last`) | `app/src/state/progress.js` (`StudiedMark`, `SubjectPage`) | Studied marks `{ subjectId: true }` and the last opened subject, in the old site's keys and shape so marks carry over (`DESIGN.md` R81). |

| `nlp.focus.skills`, `nlp.focus.drafts`, `nlp.focus.paper.<id>` | `js/focus/storage.js` (Exam focus pages and the mock exam) | Skill ticks, written drafts and paper attempts, in the old site's keys so saved work carries over. |

The React app's first-paint script in `app/index.html` sets `data-theme` and `data-motion` before the app loads, so there is no flash of the wrong theme.

Subject answers (the Check selections, the Exam checker inputs and the Practise text) live in component state and are not saved.

## 9. Build and test pipeline

Package manager: yarn. Scripts in `package.json`:

| Script | What it does |
|---|---|
| `yarn dev` | Vite dev server for `app/` (root `app`). |
| `yarn build` | `vite build` into `dist/`, which holds `assets/` and `index.html` only. The build aliases `react-router` to its production build. A report of which module is in which chunk is written to `test-results/bundle-modules.json`. The `codeSplitting` groups in `vite.config.js` give `js/ui/format.js`, `flowGeometry.js` and `useWidth.js` their own chunks, so canvas and 3D figures do not load xyflow. |
| `yarn preview` | Serves `dist/`. |
| `yarn test` | `yarn build`, then `test:unit`, `test:vitest` and `test:app-e2e`. |
| `yarn test:unit` | `node --test "tests/**/*.test.js"`: the core maths, the golden tests and the content and script checks. |
| `yarn test:vitest` | `vitest run` (jsdom) for `app/src/**/*.test.{js,jsx}`. |
| `yarn test:app-e2e` | Playwright against the Vite dev server on port 5188 (`playwright.app.config.js`, `tests/app-e2e`). Files named `_*.spec.js` are ignored here. |
| `yarn playwright test --config playwright.audit.config.js tests/app-e2e/_<name>.spec.js` | Runs the kept audit spec `tests/app-e2e/_figure-audit.spec.js`, which the default config ignores. Not a guard; see `docs/features/testing-and-guards.md`. |
| `yarn test:bundle` | `yarn build`, then `tests/scripts/bundle.test.js`. |
| `postinstall` | `scripts/vendor.mjs` copies KaTeX's `dist` into `vendor/katex`. |

Bundle ceilings are in `tests/scripts/bundle.test.js`: the entry chunk may not exceed 700,000 bytes raw or 215,000 bytes gzipped. With Unit 5 in place the entry measures 361,000 bytes raw and 113,743 gzipped (the Task 10 gate run), still under both ceilings. It measured 358,268 bytes raw and 112,978 gzipped after R89 (698,046 and 213,440 before it); re-measure before raising a ceiling. The test also keeps KaTeX, the registry, the sections and the focus data out of the entry. The test skips when `dist/` is missing, and it is part of `yarn test:bundle`, not of `yarn test`.

## 10. Where to read next

- `docs/features/shell-and-navigation.md`: the top bar, the sidebar, the collapsed unit rail and its Settings card, the Important only switch, the drawer and the skip link.
- `docs/features/subject-page-sections.md`: the subject page and each section.
- `docs/features/figures-and-flow.md`: the figures, Flow and the See-it controls.
- `docs/features/three-figures.md`: the canvas and 3D figures (Konva 2D, Rotate3D), their props, the accessibility contract, the chunk rules and the test recipe.
- `docs/features/check-exam-practise.md`: the three recall sections.
- `docs/features/exam-focus.md`: the Exam focus pages (overview, topics, timed papers).
- `docs/features/announcements-and-a11y.md`: announcements and the shared controls.
- `docs/features/registry-and-lazy-bind.md`: the registry and the load path in detail.
- `docs/features/testing-and-guards.md`: every guard and what it catches.
