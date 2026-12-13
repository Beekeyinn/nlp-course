# R-11 content pass brief

This brief applies to every unit agent. Each agent owns only the files of its assigned unit or units.

## User rules (2026-12-13)

1. The site must be self-contained. No visible text may refer to slides, lectures, the course materials, "class materials", "not covered in slides", "the lecturer", or "Source: …". `class_materials/` is your reference for facts and notation only; read it when you need to check a fact, but never mention it.
2. Visualizations show only how the process is done: what happens at this step, with live values. Any "why" or definitional explanation that sits in a figure caption, step caption, pane caption, figure label, or stepper caption moves into the matching theory item's `points` (unless it is already there), and the caption becomes procedural.
3. Pitfalls belong to the section they clarify. Move every top-level `subject.pitfalls` entry into the `pitfalls: [{lead, text}]` array of the most relevant theory item (or of a step item, if it is about the procedure), then delete the top-level `pitfalls` array. Do the same for `variantNotes`: rewrite each one neutrally (for example "Another common notation writes …"), and attach it as a pitfall on the relevant item, or as a point if it is a plain fact. Then delete `variantNotes`.
4. Theory is written as bullets. Replace each theory item's `text` string with `points: string[]`:
   - 2 to 6 bullets.
   - One idea per bullet.
   - Each bullet is a complete, self-contained, technically correct statement of at most about 25 words.
   - At most about 60 words in total per item, not counting pitfalls, formula, or inWords.
   - Keep concrete small numbers where the old text had them.
   - Keep the meaning and accuracy of the original text, and add nothing speculative.

## Schema (renderer already supports it)

- Theory item: `{label, points: string[], formula?, inWords?, pitfalls?: [{lead, text}], figure?}`.
- Step item: `{label, body?: string | (step, i) => string, pitfalls?}`. The `body` is one procedural line, and is optional.
- Delete the `source` field from every subject.
- Scrub slide wording from `figure:` description strings too.

## Where to look in your unit

- `js/units/uN/text/*.js` holds the subject data: theory, pitfalls, variantNotes, exam items, `data.computed` strings, and source.
- `js/units/uN/figures/*.js` holds visible labels and captions. Internal identifiers such as `slideDocs` or the helper file `figures/slide.js` (a sliding animation helper) may stay; rename only the strings that are visible on the page.
- `js/pages/uN-*.js` holds the page builders: step captions, step bodies, and hand-built parts. Convert any hand-built `{id: "pitfalls", beats}` part into item-level pitfalls, and remove the part.
- `js/units/uN/checks.js` and any exam or check text: scrub slide references from these too.

## Do not

- Change any number produced by `js/core`, or any core math.
- Edit `js/ui/*`, `js/units/u1/kit.js` (it is shared), `js/curriculum.js`, tests, docs, CSS, or another unit's files.
- Revert anyone else's changes.

## Verify before reporting

1. Run `node --check` on every changed file.
2. Run `grep -rniE "slide|lecture|class.?material|not covered|Source:" js/units/uN js/pages/uN-*`. Every remaining hit must be a code identifier or an import path; list them.
3. Run `grep -rn "text:" js/units/uN/text` to confirm that no theory item still uses `text` (exam or pitfall `text` fields are fine).
4. Confirm that no top-level `pitfalls:`, `variantNotes:`, or `source:` remains in the subject objects.

## Report (under 250 words)

- Files changed.
- Counts: theory items converted, and pitfalls moved.
- Remaining grep hits, with the reason each one is acceptable.
- Captions changed from theory to procedure: a few examples.
- Anything uncertain.
