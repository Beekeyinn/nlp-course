# Check, Exam and Practise

## Purpose

These three sections test recall. Check gives five multiple-choice questions per subject, one of which is a computed question. Exam gives the long questions with a numeric checker. Practise gives a space to write a full answer and compare it with a model answer and a marking scheme. `DESIGN.md` 6.7 to 6.9 has the full rules.

## Files

- `app/src/sections/Check.jsx`: the five questions, the verdicts and the summary.
- `app/src/sections/check.css`: the question boxes and verdict marks.
- `app/src/pages/TopicQuiz.jsx`: the topic Check page (all subjects in a topic, one result).
- `app/src/sections/Exam.jsx`, `Checker.jsx`, `exam.css`: the Exam problems and the numeric checker.
- `app/src/sections/Practise.jsx`: the writing area, the timer, the model answer and the marking scheme.
- `js/shared/fill.js`, `js/shared/compute-labels.js`: placeholders and compute labels used by Check.
- `js/core/answers.js` (with `answer-shared` tests): the checker's number parsing and tolerance.

## How Check works

- `prepare()` validates all five questions before anything renders. Each needs text, exactly four options and four "why" entries, an answer from 0 to 3, and a valid compute block when it is the compute question. A bad question throws at render, not on a click.
- The compute question shows its input in a monospace strip. The strip prints `label = value` for each input. Lists are bracketed. The four options are computed live. Each option prints as a whole number when it is whole, and otherwise at four decimal places (rule R69, `optionText`). A negative zero prints "0".
- **Selecting only selects** (R31). Native radio arrow keys move and select without locking, so a keyboard or screen-reader user can browse the options.
- **"Check answer" locks.** Each question has its own button. It is `aria-disabled` until an option is selected. Pressing it early shows "Choose an option first." Pressing it with a selection locks the question (the fieldset becomes disabled) and moves focus to the verdict.
- A locked question shows a verdict ("Correct. Your answer: option B." or "Not correct. Your answer: option B. Correct answer: option C.") and each option's "why" line. The correct option has a tick and "Correct"; a wrong pick has a cross and "Not correct"; the picked option is marked "Your answer".
- When all five are checked the summary reads "n of 5 correct" and "Start again" appears. "Start again" clears the five questions and focuses the first one.
- A per-question `role="status"` announces each result; the summary is also a status.
- Check never marks a subject studied.

## How the topic Check page works

`TopicQuiz` (`#/<unit>-<topic>-check`) loads every subject in the topic with the same registry entries. It shows one `<section>` per subject, each with a `Check` component and its own error boundary, and one combined "n of m correct" result once every subject is answered. It writes `nlp.checks[topicId] = { right, total }` through `progress.setCheck`. It never marks a subject studied. A subject without Check questions is listed with its message.

## How Exam works

- Each problem is a `<details>` disclosure with the heading "Problem N · title" and a marks pill ("10 marks"). The first problem is open, the rest are collapsed.
- A part with a numeric answer has a `Checker`. Each checker has a labelled input, a `role="status"` region of its own, and an "answer key" disclosure for the model answer.
- The checker's hint says to type each number without commas. When a wrong count comes from a token with thousands commas, the message adds the thousands note with the learner's own token.
- Success reads "Correct: within ±0.001." Failure says which numbers are off without giving their values ("Not yet: #2 is off by more than 0.001.").
- "Reveal next step" shows one working step at a time; "Reveal answer" shows the answer. The button says "All steps shown" at the end.
- A subject with no problems says "This subject has no exam problems yet."
- Units 8 and 9: 8.1.2, 8.1.3, 8.2.1, 8.3.2 and 9.1.2 each have two `reactOnly` problems, worth 10 marks. The old site that filtered them out was removed at the cutover, so the flag now filters nothing (`DESIGN.md` R107, R108). 8.3.1 and 9.3.1 to 9.3.3 have no exam problems (`DECISIONS.md` D55).

## How Practise works

- A labelled `textarea` for the student's answer, a timer (`role="timer"`, not live), and two buttons: the first reads "Start timer", "Pause timer" or "Resume timer" by state; the second resets. A time-up `role="alert"` exists only while it has its message. The page never holds an empty alert.
- The model answer and the marking scheme are each in a closed `<details>`. The scheme is a table with `aria-labelledby`.
- Starting or pausing the timer speaks a short status line ("Timer running. Model answer hidden." and similar).
- A subject with no trainer says "This subject has no practice question yet." Unit 8 has trainers on every subject except 8.3.1. Unit 9 has trainers on 9.1.2 and 9.2.1 only.
- All text goes through the maths renderer and never through an HTML sink.

## Rules to keep

- Check locks only on "Check answer". Do not make a selection lock.
- Options are never shuffled. The answer index points into the option list.
- Every compute option prints by the per-option rule (R69). Do not add a per-set rule.
- Exam checkers each keep their own status region; a message stays with the checker that produced it.
- Practise's alert exists only with a message.
- Do not write a new number into a page; every displayed value comes from `bind` and `js/core`.

## Tests that guard it

- `app/src/sections/check.test.jsx`: selection, the lock, the verdicts, the summary and Start again.
- `app/src/sections/exam.test.jsx`: the checker, the thousands note, the reveal steps and the names of the inputs.
- `app/src/sections/practise.test.jsx`: the timer, the alert, the disclosures and the scheme table.
- `app/src/pages/topicquiz.test.jsx`, `topicquiz.defaultload.test.jsx`: the topic page, its results and the default loader.
- `app/src/subjects/compute-options.test.js`: the compute options are distinct at four decimal places and correct once.
- `app/src/subjects/compute-labels.test.js`: the labels in the input strip.
- `app/src/subjects/option-length.test.js`: option lengths are close to one another.
- `app/src/subjects/math-render.test.jsx`: every `$...$` and formula renders through KaTeX (see `testing-and-guards.md`).
- `tests/core/answer-shared.test.js`: the checker's tolerance and parsing.
