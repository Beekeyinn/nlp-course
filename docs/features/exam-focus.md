# Exam focus pages

## Purpose

The Exam focus pages tell the student which topics the exam is most likely to ask, what they must be able to do for each, where to learn it, and let them practise with sample questions, three timed papers and a mock exam (a drawn paper on the same sheet). `DESIGN.md` 6.10 (R87 and R88) has the rules.

## Routes

- `#/focus` (and `#/focus-start`): the overview.
- `#/focus-fg-u1` and the other group ids: one group with its topic cards.
- `#/focus-<topic>`, for example `#/focus-qkv`: one topic page with its sample questions. There are twenty.
- `#/focus-papers`: the three papers.
- `#/focus-paper-1` to `#/focus-paper-3`: one timed paper.
- `#/focus-mock`: the mock exam. `#/mock-exam` (the old address) redirects to it.
- A part after the id (`#/focus-qkv/q2`) scrolls to the element with that id.

`SubjectRoute.jsx` sends every focus id to the lazy `FocusRoute` before the unit and topic rules, because the curriculum also lists "focus" as a section and its groups as topics. Any other id is untouched. `ids.js` also knows the two mock exam ids (kept in `js/focus/mockIds.js`, small on purpose: the entry chunk imports it, never the question bank).

## Files

- `js/focus/index.js`: pure re-exports of the topics, questions and papers (`js/units/focus/text`) and of the live-value code (`js/units/focus/compute.js`). The originals stay in `js/units/focus`, which the cutover kept.
- `js/focus/mock.js`: the mock exam. `drawMock(seed)` draws six question ids with the old core's `buildPaper` (one pool per focus topic, three explain-and-compute then three theory, topic weights 2 for Important topics and 1 otherwise); `parseSeed`, `randomSeed`, `mockPaper` (a paper object like a practice paper plus `seed`) and `restoreMock` (the saved paper, or null).
- `js/focus/format.js`: labels, plurals, live-value names and number formatting. `js/focus/score.js`: the marks of a question, the score of a paper and `lostTopics` (the old core's `scorePaper` and `weakTopics` over a paper). `js/focus/storage.js`: skill ticks, written drafts and paper attempts under the same keys and shapes as the old site (`nlp.focus.skills`, `nlp.focus.drafts`, `nlp.focus.paper.<id>`).
- `app/src/pages/focus/FocusRoute.jsx`: picks the view from the id (`ids.js`), carries focus from the Loading heading, and scrolls to a section id. `FocusLoading.jsx` is the Loading state.
- `FocusIndex.jsx`: the overview, group and papers pages. `FocusTopic.jsx`: the topic page. `FocusPaper.jsx`: `FocusPaper` (a fixed paper by id), `PaperSheet` (the sheet itself, shared with the mock exam) and `PaperRules`. `FocusMock.jsx`: the mock exam page (Setup, then the sheet). `QuestionCard.jsx`: one question (also the model answer, scheme and mistakes shared with the paper review). `parts.jsx`: breadcrumb, skill ticks, Learn it links, topic card and paper list. `ConfirmDialog.jsx`: the modal question used by the paper.
- `app/src/pages/focus/focus.css`: tokens only. It reuses `.ctl`, `.disc`, `.marks-pill`, `.exam-*`, `.pr-text`, `.pr-table` and `.ck-input`.

## How it works

- The page chunk is lazy because it holds about 2,600 lines of question text and the `js/core` modules that compute the live values. The entry chunk gains only `ids.js`, `FocusLoading.jsx` and `js/focus/mockIds.js`. KaTeX is not in the entry either: since R89 it loads with the first page that renders maths.
- Numeric parts build one `Checker` per check from `partSpec`. The expected numbers are read from `computeQuestion` at render, flattened in order, so the checker behaves as in the Exam section. Written parts get a text box saved 400 ms after the last key and when the page is left.
- Every question is inside a `SectionBoundary`, so one failing question hides only itself and offers "Try again".
- Skill ticks are read from storage once per page and written at each tick. When the browser refuses the write, a status line says so and the ticks stay on the page.
- The paper keeps the clock as "time before this run plus time since it began" and reads `Date.now`, so it does not drift. It saves after every edit (debounced), every five seconds while running, on pause, on time up and on leaving. It rebuilds a saved record against the current questions, so a changed question bank cannot break it; a damaged record is ignored.
- Time up stops the clock, locks the sheet, raises one alert, and moves focus to "Finish and review". A reload of a saved attempt comes back paused.
- A phase change (ready, in progress, review) moves focus to the phase heading, except on the first draw.
- Slot guide: every paper shows a pace line from `pacing` (slot number, minutes, minutes left, ahead, on pace or behind). When a clock tick finds a new slot boundary (every 18 minutes, the last one excluded) it shows one note with the DESIGN time-up message and announces it once. A resume mid-paper starts counting from the elapsed time, so nothing is announced for slots already passed.
- The mock exam's record is `nlp.focus.paper.mock` with `seed` and `questionIds` added; a record that does not rebuild six valid, distinct questions is ignored. Discard and Retake clear it and the sheet does not write it back while it leaves (`gone` ref in `PaperSheet`).

## Rules to keep

- No visible text may name slides, lectures, class files, the sample exam or a source. The live-value panel is headed "Computed live from the question's numbers".
- Every `$...$` goes through `MathText`, including a topic's reason and skills.
- Answers stay behind a labelled disclosure on topic pages and out of the page entirely until the paper is finished.
- Finishing, discarding and retaking a paper ask first. The dialog gives Cancel the first focus, wraps Tab, closes on Escape and returns focus to its opener.
- Do not add a number to a page by hand; values come from `computeQuestion`.
- A question added to `js/units/focus/text` needs an entry in `js/units/focus/compute.js`; the data test fails otherwise.

## Not built yet

These pages have no subject tabs. Not carried over from the old mock exam: the forced attention and LSTM questions, the weak-topic retry paper, and the step-through of the draw (see R88).

## Tests that guard it

- `app/src/pages/focus/focus.data.test.js`: every focus id resolves to a view, every link target exists, every question computes, every shown and checked value is finite, mark totals add up, and no text names a class file or the sample exam.
- `app/src/pages/focus/focus.test.jsx`: the overview, group and papers pages, skill ticks and the storage-refused message, the reveals, the checker, drafts, the Important pills, every topic page for wording and raw maths, and the paper (start, pause, skip rule, finish dialog, review marks, retake, resume, time up).
- `app/src/pages/focus/focus.route.test.jsx`: `#/focus` and `#/focus-paper-1` load, every focus id loads one h1, an unknown focus id is not found, the page is keyed by id, the sidebar link, and every paper in review for wording.
- `app/src/pages/focus/confirm.test.jsx`: the confirm dialog's focus, Tab wrap and Escape.
- `app/src/pages/focus/mock.data.test.js` and `mock.test.jsx`: the draw (same seed, same paper; three explain-and-compute then three theory; six topics), the saved record, the lost-marks ranking, setup and paper-number errors, saved state, discard and retake, slot note once, time up once, pause, the old address, the links and the sidebar link.
- `tests/app-e2e/mock.spec.js`: the mock exam in a real browser on a fake clock (`page.clock`), axe and overflow at 320, 375 and 1280.
- `tests/app-e2e/focus.spec.js`: every focus id at 320, 375 and 1280 (dark) and 1280 (light) with axe, overflow and leak checks, and the paper flow in a real browser.
