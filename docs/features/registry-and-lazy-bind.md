# Registry and lazy bind

## Purpose

The registry is the list of migrated subjects and the one way the app loads a subject's text, its calculation and its figures. Keeping the calculation out of the entry chunk is what R72 changed: a subject's text and its `bind` module now load together when the subject opens.

## Files

- `app/src/subjects/registry.js`: one entry per migrated subject (94 entries, units 1 to 9).
- `app/src/subjects/<id>.js`: one binding module per subject, exporting `bind(subject)`.
- `app/src/pages/SubjectRoute.jsx`: routes an id to the lazy subject page or `NotFound`, and maps legacy section names. It decides which ids are subjects from `MIGRATED_SUBJECTS` (`js/units/migrated.js`), not from the registry. The `NotMigrated` view was removed at the cutover (2026-12-17); an id with no registry entry shows `NotFound`.
- `app/src/pages/SubjectEntry.jsx`: the lazy boundary. It imports the registry and `SubjectView`, so the registry, the sections and KaTeX load with the first subject (R89).
- `app/src/pages/PageLoading.jsx`: the fallback shown while that chunk (or the topic Check chunk) loads: the page's h1 and a status line.
- `app/src/pages/SubjectView.jsx`: loads an entry and builds the nodes for the page.
- `app/src/pages/TopicQuiz.jsx`: `defaultLoad` loads several entries for a topic Check page; lazy, in the same chunk family as `SubjectEntry`.
- `app/src/pages/UnitOverview.jsx`: lazy; loaded with `React.lazy`.
- `js/units/<unit>/text/<id>.js`: the subject text.
- `tests/scripts/bundle.test.js`: the entry-size ceilings and the chunk checks.
- `app/src/test/wiring.js` (`expectRegistryWired`) and `app/src/test/subjectContract.js` (`loadSubject`, the text walkers).

## How an entry is shaped

```js
"u1-1-1": {
  load: () => Promise.all([import("../../../js/units/u1/text/u1-1-1.js"), import("./u1-1-1.js")]).then(pair),
  figures: {
    intuition: lazy(() => import("../figures/u1/u1-1-1-intuition.jsx")),
    see: lazy(() => import("../figures/u1/u1-1-1-see.jsx")),
  },
},
```

- `load()` returns a promise of `{ subject, bind }`. `pair` maps the text module's `subject` and the binding module's `bind`.
- `figures.intuition` and `figures.see` are `React.lazy` components. A subject without a figure omits the key.
- The registry has no static import of a binding module. Earlier, the registry imported every `bind` at once, which put all the calculation code in the entry chunk. The change is R72.

## How it works

1. `SubjectRoute` checks the id against the curriculum and the migrated list. A migrated id renders the lazy `SubjectEntry` inside `Suspense` (fallback `PageLoading`: the page's h1 and "Loading…"). `SubjectEntry` finds `registry[id]` with `Object.hasOwn` and renders `<SubjectView key={id} ...>`; an id the registry lacks gets `NotFound`. If the fallback h1 held keyboard focus, `SubjectView` (and `TopicQuiz`) move focus to their own h1 on mount (`takeCarry`).
2. `SubjectView` calls `load()`. It checks that `subject` and `bind` exist, sets the title from the curriculum (R58), and calls `bind(subject)`.
3. The result is `{ subject, bound: { values, compute } }`. `values` feeds every section; `compute` feeds Check.
4. An import failure rejects `load()`. `SubjectView` shows the subject error and a "Try again" button, and "Reload the page" when the failure is a load failure (`loadFailure.js`).
5. Figures load on their own: the Intuition figure is wrapped in `Suspense` inside `SubjectView`, and the See-it figure is wrapped in `Suspense` and `FigureBoundary` inside `SeeIt`.
6. `TopicQuiz` uses the same entries, with `defaultLoad`. Each subject in the topic is loaded in parallel. An absent entry resolves to `subject: null`, and that subject's heading shows the line "Questions for this subject are not on the new site yet." in place of its Check. No page reaches this now, since all 94 subjects are registered.

## Size and ceilings

`tests/scripts/bundle.test.js` enforces two ceilings on the entry chunk: 700,000 bytes raw and 215,000 bytes gzipped. It also checks that no `js/core` module is in the entry chunk, that the entry holds no KaTeX, registry, section code, `SubjectView`, `TopicQuiz`, Exam focus page or `js/focus` data (R89), that KaTeX appears once in `dist/` in a lazy chunk, and that each subject's text, bind and figures are in their own chunks. The test skips when `dist/` is missing, so run `yarn test:bundle`, which builds first.

Measured sizes of the entry chunk: after R72, 679,116 raw / 205,796 gzip; before R89, 698,046 / 213,440; after R89, 358,268 / 112,978; with Unit 5 (ten more subjects, all lazy), 361,000 / 113,743. The R89 saving came from moving the registry, `SubjectView`, the sections, `js/core/answers.js` and KaTeX (about 340 kB) out of the entry. The build writes `test-results/bundle-modules.json` with a `sizes` map (rendered bytes per source module, before minifying) for each chunk; use it to see what a change moved. Large additions for new units (subjects, figures) are lazy, so they do not count against the ceilings. Units 8 and 9 added only lazy chunks, and `yarn test:bundle` passed in the 2026-12-17 gate.

## Rules to keep

- Add a subject by adding one registry entry, one text module and one bind module. Do not import a bind module from anywhere else.
- Never import a figure or a bind module statically in a page. Use `lazy` or `load()`.
- Never import the registry, `SubjectView`, `TopicQuiz`, a section or `MathText` from a file the entry chunk reaches (the shell, Home, the sidebar, `SubjectRoute`). `bundle.test.js` fails if KaTeX lands in the entry.
- A new migrated subject id also goes into `MIGRATED_SUBJECTS` (`js/units/migrated.js`); `subjectview.test.jsx` checks that it equals the registry keys.
- The registry key must be the subject id; `SubjectRoute` looks it up by the URL.
- A text module must export `subject`, and a bind module must export `bind`. A missing export is an error, not a blank page.
- `bind` formats numbers before they reach a page; `fill` throws on a missing value.

## Tests that guard it

- `app/src/test/wiring.js` (`expectRegistryWired(id)`): one call per subject checks that `load()` resolves, that `bind` returns `{ values, compute }`, and that its figures load. It replaces the old source-text checks.
- `app/src/test/subjectContract.js`: the shared contract for text walks.
- `app/src/pages/subjectroute.keyed.test.jsx`: switching subjects gives a fresh load.
- `app/src/pages/topicquiz.defaultload.test.jsx`: the topic page's default loader.
- `app/src/pages/lazyfocus.test.jsx`: the fallback of the lazy subject and Check pages, and the focus hand-over.
- `tests/scripts/bundle.test.js`: the entry ceilings and the chunk checks.
- `tests/app-e2e/sweep.spec.js`: opens every registry subject in a real browser.
