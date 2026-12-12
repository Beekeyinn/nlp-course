# Module builder brief

This is the shared brief for every module builder. Your dispatch prompt names the module id and its scope.

## Read completely first
`CLAUDE.md`; `PROMPT.md` (PEDAGOGY RULES, DATA-FLOW ANIMATION SPEC, MODULE TEMPLATE, your MODULES item); `notes/site-contract.md` (binding: module API, DOM markers, file ownership); `DESIGN.md` (follow Section 10; tokens only); `DECISIONS.md`; and the sections of `notes/notation.md`, `notes/problem-bank.md`, `notes/slide-index.md` and `notes/syllabus-map.md` that concern your module. Then study the finished reference module, `js/modules/attention.js` with `js/modules/attention/` and `css/modules/attention.css`, and match its structure, quality and conventions. Use the `js/ui/*` primitives; never fork them. If a primitive has a bug or lacks something you need, work around it locally and report it; do not edit `js/ui/*`, `css/base.css`, `css/components.css`, `css/tokens.css`, `index.html` or `js/app.js`.

Skills: `frontend-ux-principles` (read ~/.claude/memory/frontend-ux-principles.md and ~/.claude/memory/frontend-accessibility.md), `impeccable` (shape, then polish), `ponytail`. Code comments: terse caveman ULTRA.

## You own
`js/core/<topic>.js` (pure functions, no DOM); `js/modules/<id>.js`, plus `js/modules/<id>/` helpers and `css/modules/<id>.css` if needed; and your module's Section 11 entry in `DESIGN.md` (append only). A separate test agent writes the NumPy reference and tests from your core file's exports, so start `js/core/<topic>.js` with a header comment listing every export, its signature and its semantics.

## Must have
- The 11 template sections in contract order, with all contract markers. The interactive lab comes first. At least 3 distinct `[data-visual]`s. A data-flow animation when your module's topics appear in the DATA-FLOW list (with live shape labels, captions, clickable boxes showing math from js/core, and an editable toy input).
- Visible prose ≤350 words and Intuition ≤80. Extra depth goes in `<details>` ("Show derivation"). Every `.formula` is followed by an `.in-words` line. Numbers come before symbols. Colour = meaning, via the KaTeX macros.
- Every displayed number comes from js/core with the current inputs; no literal results. Every `[data-live]` input must change some `[data-output]` in its section. Two traps caught in Module 1: (1) a control that only redraws a plot or heatmap is inert to the test, so pair every plot with numeric `[data-output]` readouts; (2) a practice card whose answer is hidden must still restate its given inputs as live `[data-output]` values. The dynamic test changes one input at a time and restores it, so each control must have a visible effect from the default state.
- Exam-style problems in the sample exam's wording and numeric scale, at least `problems_min` from the syllabus map. Use problem-bank items with their original numbers, a reveal-next-step control and a live checker (tolerance 1e-3). Export them as `problems` (the mock exam reuses them, so each needs `id`, `prompt`, `answer()` computed from js/core, `marks`, `type: 'numeric'|'theory'`, and for theory items a `modelAnswer` with a marking scheme).
- A 10-Mark Answer Trainer for the module's exam-style theory question(s): Definition → Formula → Why → Worked numeric → Conclusion, a marking scheme, mistakes that lose marks, and an 18-minute timer.
- Pitfalls; Check Your Understanding (3 questions: conceptual, numeric with live checker, "what breaks if…?"); Python Bridge (collapsed; NumPy plus a PyTorch variant; exported `bridges` whose `numpy` code prints one final JSON line equal to `expect()`); Research Depth (collapsed; flag toy-scale caveats).
- Use the lecturer's notation, with "Variant note"s where it differs from the textbook form and "Erratum note"s where the slides are wrong (DECISIONS D6, D7). Cite sources as `Source: class_materials/<file> p.N`, or "not covered in slides".
- Note boxes (Variant, Erratum, tips) use a 1px `--rule` border on a `--surface-sunk` background, never a thick coloured side border (DESIGN.md rejected pattern).
- Any tokenizer regex must keep combining marks: use `[\p{L}\p{M}\p{N}]`, never `\p{L}` alone (Devanagari vowel signs are category M). Never write the word "undefined" in visible text (the smoke test bans it); say "not defined".
- Add glossary entries for every technical term at first use.

## Report (≤300 words)
Files; exported core API; visible prose word count; data-flow animations built; problems count; primitive gaps or bugs; open risks. You cannot run commands: say so, and the session will route testing. Do not commit.
