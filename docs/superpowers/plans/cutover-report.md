# Legacy cutover report

Date: 2026-12-17. Branch react-migration. No git used; the user commits.

## Status

Cutover done. `yarn build` no longer produces `dist/legacy` (dist holds `assets/` and `index.html` only).

## Moved files (step 1)

- `js/modules/preprocessing/data.js` -> `js/shared/preprocessing-data.js`
- `js/modules/preprocessing/calc.js` -> `js/shared/preprocessing-calc.js` (core import path changed to `../core/preprocessing.js`)
- Importers updated: `app/src/subjects/{u1-1-2,u1-2-1,u1-2-2,u1-2-3,u7-2-3,u7-shared}.js`, `u7-shared.test.js`, `u1-2-2.test.js`, plus `tests/core/u7-golden.test.js`.
- `tests/ui/stackqquad.test.js` -> `tests/content/stackqquad.test.js`, repointed to `js/shared/mathtext-core.js` (stackQquad lives there).

## Deleted paths (step 3)

Root and config:
- `index.html`, `css/`, `vite-legacy-plugin.js`, `scripts/serve-static.mjs`, `playwright.config.js`
- `js/app.js`, `js/pages/` (all), `js/modules/` (all)
- `tests/e2e/` (all), `tests/lib/e2e.js`

`js/ui/` (18 files): check, dataflow, dialog, dom, env, forms, glossary, katex, mathtext, motion, pagenav, pane, plots, scrolly, sections, stepper, subject, tree. Kept: `format.js`, `progress.js`.

`js/units/` per unit (u1 to u9): `figures/`, `checks.js`, and where present `kit.js`, `parts.js`. Also:
- `u3/bind.js`, `u3/calc.js`, `u3/maps.js`
- `u4/bind.js`
- `u7/compute.js`
- `u8/calc.js`, `u8/facts/`
- `u9/compute.js`
- `focus/overview.js`, `focus/paper.js`, `focus/store.js`, `focus/topic-page.js`, `focus/kit.js`

No `u8/text/check-*.js` was touched: the topic check text files are used by the app and the text barrels.

Tests:
- `tests/bridges.test.js` (only checked js/modules bridges)
- `tests/scripts/legacy-plugin.test.js`, `tests/scripts/serve-static.test.js`
- `tests/content/u7-old-theory.test.js`, `u8-old-theory.test.js`, `u9-old-theory.test.js` (no u1 to u6 equivalents existed)
- `tests/ui/mathtext.test.js` (and the now empty `tests/ui/`)

App:
- `app/src/pages/NotMigrated.jsx`

## Rewritten tests and code

- `tests/lib/modules.js`: exports `ROOT` only.
- `tests/core/mockexam.test.js`: dropped the js/modules cases (mock-exam problems, real pools); kept all js/core/mockexam checks.
- `tests/core/ethics.test.js`, `lstm.test.js`: fixtures inlined.
- `tests/core/applications.test.js`, `safety.test.js`, `interpretability.test.js`: barrel and re-export identity checks removed; import js/core directly (applications keeps a check that the 16 exports are functions).
- `tests/core/answer-shared.test.js`: removed the js/ui/sections.js re-export check.
- `tests/content/mathtext-core.test.js`: gained the splitMath (null, two segments, escaped dollar) and speakTex cases that only the deleted `tests/ui/mathtext.test.js` held.
- `tests/content/wording.test.js` (new): walks every subject and topic check text of units 1 to 9 and fails on slide, lecture, class-material or sample-paper wording (uses `tests/lib/patterns.js` `refHits`). This replaces the rendered-text wording check from `tests/e2e/pedagogy.spec.js`. The existing `unitMaterials.test.js`, `topicMaterials.test.js`, `validate.js` source-wording rules and the per-subject `SLIDE_REF`/`EXAM_REF` checks in app tests remain.
- `tests/scripts/imports.test.js`: removed the js/modules allow-list entry; added a test that `js/ui` holds only `format.js` and `progress.js`; kept the js/ui and vendor guards.
- `tests/scripts/bundle.test.js`: old-site comment reworded (it had no dist/legacy assertions).
- `app/src/pages/SubjectRoute.jsx`, `SubjectEntry.jsx`: unknown or unmigrated subject now renders the existing `NotFound` page.
- `app/src/shell/shell.test.jsx`, `tests/app-e2e/navigation.spec.js`: assert the not-found page (heading "Page not found", link home, no legacy link).
- `package.json`: removed `test:e2e` and its call in `test`. `vite.config.js`: removed `legacyPlugin` import and registration.
- Stale comments about deleted paths fixed in `app/src/subjects/{u2-4-3,u3-1-1,u3-1-2,u3-3-2,u3-4-2}.js`, `u6-1-1.test.js`, `tests/core/u9-golden.test.js`, `scripts/vendor.mjs`.

## Kept files and reasons

- `js/ui/format.js` (about 171 app imports; vite manualChunks names it), `js/ui/progress.js` (TopicQuiz, state tests; `app/src/state/progress.test.js` also imports it as the old-site shape reference).
- `js/units/u4/calc.js` (imported by 14 app subject and test files), `js/units/focus/compute.js`, `js/focus/`, `js/importance.js`, `js/curriculum.js`, `js/unitMaterials.js`, `js/topicMaterials.js`, `js/units/migrated.js`, `js/shared/*`, `js/core/*`, `js/units/*/text/`.
- `scripts/vendor.mjs`, `vendor/` (out of scope). `playwright.app.config.js`, `playwright.audit.config.js` (app configs).
- `app/src/shell/legacy.js` and its test: maps old section ids in URLs to new sections (not the old site). Kept on purpose.
- `tests/lib/patterns.js`, `tests/lib/reference.js` (used by app tests and core tests).
- Nothing was kept unexpectedly: every path in the plan whose importers were all deleted or rewritten was removed.

## Test counts

- `yarn build`: passes, no `dist/legacy`.
- `node --test "tests/**/*.test.js"`: 2457 tests, 2454 pass, 0 fail, 1 skipped, 2 todo (before: 2076+ in a partial run; baseline suite included legacy bridges, old-theory and plugin tests, now removed).
- `yarn test:bundle` (`tests/scripts/bundle.test.js`): 20 tests, 19 pass, 1 skipped, 0 fail.
- `yarn test:vitest`: first run 312 files, 11321 pass, 1 timeout fail that passed alone. Final full run: 312 files, 11330 pass, 2 expected fail, 0 fail (run at 12:46).
- `yarn test:app-e2e --workers=1` on port 5205: 672 passed.
- `yarn test` (full chain): first run, node 2448 pass; vitest 312 files pass; app e2e 671 passed, 1 failed (`unit-rail.spec.js:392`, a 1280x400 scroll geometry test); that spec passed 29 of 29 when re-run alone. The second full run failed only in vitest (see below).

## Open item: concurrent edits by another session

While the final `yarn test` ran, files outside this task changed under me (modified after 12:30: `app/src/sections/WorkItOut.jsx`, `app/src/math/*`, `app/src/figures/u1/u1-2-3-see.jsx`, `app/src/figures/flowGeometry.js`, `app/src/subject/subject.css`, `js/units/u4/text/*`, `tests/content/validate.js`, others). Later vitest runs fail in tests tied to those files (`u1-2-3-figures.test.jsx` expects the old "kept stem has m = 3" lines but the figure now prints "m = 3 (needs > 0)"; `subject.test.jsx` W4/W4b whitespace in ` = 2·1`; `u4-2-1-mix.test.jsx`, plus load-sensitive 5 s timeouts in `topicquiz` and `u1-4-2-figures`). None import deleted code. The last full vitest pass (312 of 312) was before those edits. A green `yarn test` needs that other session's work finished.

## Final grep

No file under `app/`, `tests/`, `scripts/` or root configs references `js/pages`, `js/modules`, `js/app.js`, `serve-static`, `vite-legacy-plugin`, the old `css/` directory or `legacy/` URLs. Remaining hits are intentional: `app/index.html` and `dist/index.html` (the React entry), `legacy.js` section mapper, `validateLegacy` rule names, and the navigation e2e assertion that no legacy link exists. Remaining prose mentions of "old site" in test descriptions refer to stored-data shape compatibility, not deleted code.
