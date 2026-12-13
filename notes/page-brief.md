# Page-builder brief (current contract, 2026-12-13)

Hand-off for anyone who writes or changes a subject page, a Check page or a unit's text data. All nine units are built (`built: true` in `js/curriculum.js`). Unit 1 is the reference; the other units follow the same contract.

## Read first

- `DESIGN.md` Section 1.3 (the four content rules and the item schema), Section 1.4 to 1.6 (layout, motion, invariants), Section 2.2 (palette and colour meaning), Section 3 (tokens), Section 7 (components and the shared helpers block), Section 5 (motion belongs to the concept, never the page).
- `DECISIONS.md` D10 to D13. D12 holds the content rules; D13 holds the inline-maths rule.
- `CLAUDE.md`: every displayed number is computed live from `js/core`; `js/core` is pure, with no DOM; every formula has an "In words:" line; fixed concept colours (Q blue, K orange, V green, attention weights purple, gates red to green).

## Content rules

1. No class-material reference on the site: no "the slides say", no `Source:` line, no "not covered in slides", no "Exam Q<n>" label. Use a neutral title ("Worked example: ...").
2. Figures show the process only: live values and what happens at each step. Definitions, rules and reasons go in the written beats.
3. Pitfalls are item-level: `pitfalls: [{ lead, text }]` on a theory or step item. They render as a "Pitfall" callout inside that beat. There is no Pitfalls part.
4. Theory is bullets: `points: string[]`, one plain sentence each, rendered as `ul.beat-points`.

## Item schema (`js/units/u<N>/text/`)

- Theory item: `{ label, points: string[], formula?, inWords?, pitfalls?: [{ lead, text }] }`.
- Step item: `{ label, body?: string | (step, i) => string, pitfalls? }`. `body` is one procedural line, not theory. No `body`: label only, and the beat is bare.
- Data-flow and Step beats do not repeat the figure's caption.
- Subject part order is fixed: `theory,dataflow,step,exam,trainer`.

## Build helpers (import, do not copy)

- `theoryBeats(items, { steps, points, inWords, pitfalls })` in `js/units/u1/kit.js`. `points[i]` and `inWords[i]` take a string or a function, for live numbers. `pitfalls[i][j]` overrides the text of item i's pitfall j (lead kept). An override with no target logs a `console.warn`.
- `stepBeats(steps, labelOf)` in `js/units/u1/kit.js`, for step parts.
- `examItem(ctx, el, { title, prompt, parts, marks, number, collapseFrom })` in `js/units/u1/parts.js`: the only exam-card builder. Parts: `{ ask, marks, answer, check? }`. Numeric parts get the live checker; every part gets a closed answer key.
- `trainerPart` (`js/units/u1/parts.js`, also `js/units/u5/kit.js`, see the consolidation note in PROGRESS.md) for the 10-mark trainer.
- Checks: `ctx.check(root, { questions })` in `js/ui/check.js`. A numeric question uses `{ type: "checker", label }`; its stem is split into a regular-weight `.chk-stem` sentence and a short bold input label. Target one live numeric question per Check page.
- Figures: SVG, colour tokens only, animate only what changed between states (Section 5). Reduced motion shows the end state at once. Nothing loops; nothing runs over 5 s without Pause.
- Shell API: `js/ui/subject.js` (`ctx.subject`), `js/ui/pane.js`, `js/ui/check.js`, `js/ui/motion.js` (`ctx.motion`: `animate`, `draw`, `tween`, `snap`/`flip`, `stagger`), `js/ui/dataflow.js`, `js/ui/stepper.js`.

## Inline maths

- A `$...$` pair in any content string renders as KaTeX through `js/ui/mathtext.js` (`mathText`, `mathify`, `watchMath`, `splitMath`, `speakTex`, `spokenText`). Use it for bullets, pitfalls, Check questions and stems, exam and trainer text, and focus pages.
- `\$` is a literal dollar sign.
- SVG figure labels cannot host KaTeX. Write subscripts and superscripts as Unicode there.
- Never write user-typed or content text into an `html` sink without `esc` (`js/ui/dom.js`).

## Verify

- `node --check` every changed file; `yarn test:unit` for `js/core` and the helpers.
- Pages: `uv run python -m http.server <port>` in the background, then load each page at 1440x900 and 375x812 and check for console errors, page errors, failed requests, and the text "NaN", "undefined" or "[object Object]" in `main`. Use a throwaway script outside the repo.
- Wide data flows: the active box stays centred; the swipe cue shows only when the stage overflows.
- Do not edit `js/ui/`, `css/tokens.css`, `css/base.css` or `css/components.css` from a unit task. A missing shared capability is reported to the session owner.

## Report

List the files changed, the parts built per page, any `js/core` additions with their tests, consolidation candidates, the verification run, and anything left open. Code comments are terse.
