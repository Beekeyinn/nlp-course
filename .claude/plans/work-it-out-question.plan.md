# Plan: a complete question at the top of every Work it out

## What you asked

"Ensure that for the Work it out section, the question we are working for is complete and ensure that the question is separated for all the units."

## What I found (audit of all 94 subjects, all 9 units)

- **No subject has a question.** `workItOut` is exactly `{ kind, steps }` in every module. Step 1 is the nearest thing, and it never says what is asked.
- **Givens are patchy.** 70 of 94 open step 1 with two or more numbers. 24 have fewer than two, and 8 have none. 23 start mid-calculation (u1-3-3, u2-2-1, u4-2-1, u4-3-1, u5-1-1, u8-2-2, u9-2-2, u9-3-1 and others).
- **Nobody states the ask, the rounding or the units.** Radians appear in 2 subjects. "Four decimals" appears only inside `why` lines, never as an instruction.
- **Every unit uses the same schema and renderer.** There is no unit-specific model to "separate". Only `kind` varies (`calc` 90, `walk` 4).
- **The renderer shows only a list of steps.** `WorkItOut.jsx` is one `<ol>`. There is no heading, intro or question.

Worst cases today: u5-1-1 "Attention numbers in one layer" starts at `4·d² = 4·768·768` with nothing saying what is counted. u9-3-1 never states the image or patch size. u4-2-1 never lists W_q. u4-2-2, the exam's Q1, gives d_k only in step 3 and never says to round the weights first.

| Unit | Subjects | Steps start with 2+ numbers | Start mid-calculation |
|---|---|---|---|
| u1 | 11 | 3 | 2 |
| u2 | 18 | 12 | 5 |
| u3 | 9 | 9 | 0 |
| u4 | 13 | 13 | 5 |
| u5 | 10 | 7 | 2 |
| u6 | 9 | 9 | 2 |
| u7 | 8 | 6 | 0 |
| u8 | 8 | 5 | 4 |
| u9 | 8 | 6 | 3 |

## The question for you

"Separated for all the units" can mean two things. The audit costed both.

- **A. A separate question block in every subject** (recommended). Each Work it out opens with its own self-contained question, visually separate from the steps. It covers all nine units because every subject gets one. Cost: about 94 text edits and a schema change.
- **B. A per-unit list of all questions** on each unit overview page, with links. Cost is higher and it is only a navigation view. It needs a generated manifest or it loads 8 to 18 text modules per unit page. It also depends on A existing first.
- **C. Both.** The sum of the two.

**Default if you do not answer: A.** B can follow later.

## Proposed design (option A)

**The block.** A new `workItOut.question` field, rendered as a distinct block above the numbered steps, outside the `<ol>` so the existing list tests stay valid. It reads like the sample exam: "Compute the attention output, given: Q = ..., K = ..., V = ..., d_k = 2. Give the weights, then the output, to four decimals. Round the weights first."

A complete question contains:
1. the objects with every number, including d_k or d_model when the exam would give it;
2. a command word and exactly what to produce, and how many results;
3. the format: decimals, radians, rounding order when hand and exact differ;
4. a stated trap where one exists (the Q3 single-score softmax, the Q1 rounding).

**Same numbers as the worked example.** The Check compute question deliberately uses different numbers so it cannot be recalled, so it cannot be reused here.

**Schema and rules.**
- `workItOut.question`: a string, placeholders `{{...}}` and `$...$` allowed, at most 70 words, digit rule applies (numbers come from `bind`, never typed).
- Required for all 94 once the last unit is done. Optional while the passes are in progress, so the build stays green unit by unit.
- A test checks it is non-empty, within the word limit, fills against the bound values, contains a command word, and has no slide or lecture wording (covered already by the whole-subject wording check).
- The four `walk` subjects (u1-1-1, u1-4-1, u6-1-4, u9-1-1) get a scenario statement and the thing to find, not "compute".

**Formula in each step (your feedback).** Every step that computes something names its formula and explains it, like Theory does ("In words:" directly beneath).
- New optional step fields: `formula` (symbolic TeX, no numbers, e.g. `$\alpha = \mathrm{softmax}(QK^T/\sqrt{d_k})$`) and `inWords` (one plain sentence, at most 25 words).
- Rendered inside the step, between the label and the numbers: label, formula, "In words: ...", the calculation with the real numbers, then why. The student sees the rule, then the rule filled in.
- Steps that only read givens or pick a value (no formula) skip both fields. The test requires them on every step whose `calc` contains an operator.
- Symbols used in a formula must match the Theory symbol list of that subject (the symbol-list rule already exists); a test checks each symbol is defined there.
- Digit rule is untouched: `formula` has no numbers, `calc` keeps placeholders.
- Cost: about 641 steps, roughly 450 need a formula line (about 8 to 10 thousand words). That is the bigger part of the content pass, so it runs in the same unit-by-unit passes.
- The existing step tests count `.work-calc` per step and the listitems; the new lines are extra elements inside each `li`, so W1 to W6 stay valid. W5 ("no formula blocks in #work") must be changed to allow the formula line, with a decision row in DESIGN.md.

**Steps.** Where step 1 now restates the givens, it stays. Where a subject starts mid-calculation (the 23 above), step 1 is adjusted so the steps follow from the question. Per-subject tests that pin exact step strings are updated with the edit.

## Build order

1. **Foundation (one change):** schema field, validator and its tests, `WorkItOut.jsx` block, CSS with existing tokens, fixture, `subject.test.jsx` cases, `DESIGN.md` 6.5 and 7.1 rows, feature doc.
2. **Pilot unit: u4** (13 subjects, includes the exam's Q1, Q2 and Q3 shapes). Author, review against the sample exam style, fix.
3. **Units 1, 2, 3, 5, 6, 7, 8, 9** one unit at a time. Each pass: author, content review (numbers match the steps, wording, no typed numbers), tests, a real-browser check.
4. **Make the field required** and run the full gate.
5. **Docs:** `DESIGN.md` decision row, `DECISIONS.md`, `docs/features/subject-page-sections.md`, and correct CLAUDE.md "Current state", which still says 78 subjects and Units 8 and 9 not migrated (the code has all 94).

## Risks and limits

- **Shared tree.** Another session may have uncommitted edits. The last commit (96d02ef) cleared the earlier ones, but I will check `git status` before each unit and re-read the shared docs before editing.
- **Givens that are not bound yet.** Some given may not be a `bind` value. Those subjects need a `bind` addition. Not all 94 were checked.
- **Authoring volume.** About 25 to 60 words each, roughly 3 to 5 thousand words overall. Each unit is reviewed by a separate agent before the next starts.
- **Not changing:** Check questions, Exam questions, Practise, the See it figures.

## Verification

Per unit: content tests, per-subject tests, the subject-page tests, and a real-browser look at one subject per unit at 320 px and 1280 px. At the end: `yarn test`, `yarn test:bundle`, and a final scan that all 94 subjects have a question.

## Out of scope

- Per-unit question lists (option B), unless you choose B or C above.
- Rewriting the worked steps beyond what a complete question needs.
- Any visualisation work.
