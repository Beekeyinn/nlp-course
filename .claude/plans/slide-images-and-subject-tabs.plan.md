# Plan: slide images + subject page tabs

## Goal

1. Show real images taken from the class slides on subject pages, so topics are easier to grasp.
2. Split the subject page into tabs instead of one long scroll:
   - Tab "Learn": Theory, Work it out / Walk through.
   - Tab "Understand": Intuition, See it, Check.
   - Tab "Exam": Exam, Practise.

## Findings (from research)

- `class_materials/` is gitignored, flat, 53 files (18 pdf, 17 pptx, 4 docx, 14 images). Mapping to topics exists (`js/topicMaterials.js`) but only per topic, not per subject.
- Local tools: `pdftoppm`, `magick`, `uv` present. No `soffice`, so pptx cannot render whole slides. Options: pdf pages via `pdftoppm`, or embedded pictures via `scripts/extract_pptx_images.py`.
- Vite has no `public/` dir. Images must live under `app/` and be imported, so Vite hashes and copies them. Offline-safe.
- Subject page is one scroll with seven sections, scroll-spy, link-style jump tabs (not `role=tab`). Contract lives in `DESIGN.md` 1.4 #4, 1.7, 6.1, 6.2.
- Heavy test coverage: `subject.test.jsx` (866 lines), `navigation.spec.js`, `subjectview.test.jsx`, `subjectroute.keyed.test.jsx`.
- Working tree is dirty. `subject.css` already modified.

## Conflicts with project rules (need your call)

| Rule | Conflict | Proposed handling |
|---|---|---|
| CLAUDE.md: no visible text refers to slides | Images come from slides | Image is allowed. Caption and alt never say slide, lecture, source. Origin goes in non-rendered `source` field. |
| DESIGN 1.4 #4: nothing in main flow hides behind a click | Tabs hide sections | You asked for tabs, so record a new decision in Section 11 and rewrite 1.7, 6.1, 6.2. |
| Every number computed from `js/core` | Slide image may bake in numbers | Pick images without worked numbers, or only conceptual diagrams. |
| Fixed concept colours (Q blue, K orange, ...) | Slide colours may clash | Prefer diagrams without Q/K/V colouring. Reviewer checks each image. |

## Part A: images

1. Add optional `images: [{ src, alt, caption, source }]` to the subject text module. `source` is author metadata, never rendered.
2. Add `scripts/extract_slide_images.py` (run with `uv run`). Reads a hand-written manifest (`scripts/slide-images.json`: file, page, subject id, output name). Uses `pdftoppm` or pymupdf for pdf pages, `extract_pptx_images.py` logic for pptx pictures. Writes WebP or PNG, max width 1200, to `app/src/assets/slides/<unit>/`. Output is committed because the source is gitignored.
3. New component `app/src/figures/SlideImage.jsx`: `<figure>` with `<img loading="lazy">`, `alt`, `<figcaption>`, `max-width:100%`, dark-theme safe (light panel behind image). Imported lazily from the subject chunk, never from the entry chunk.
4. Placement: Intuition section (below text, above the live figure). Subjects with no image render nothing.
5. `tests/content/validate.js`: add `validateImages`. Requires non-empty `alt` and `caption`, bans `SOURCE_WORDING`, applies digit rule to caption, checks `src` file exists.
6. Start with a pilot of about 10 high-value subjects (transformer, attention, LSTM, embeddings, BLEU). Then widen. See open question 2.

## Part B: tabs

1. New `app/src/subject/groups.js`: maps section ids to tab ids (`learn`, `understand`, `exam`). Sections inside a tab keep the fixed order.
2. Replace `JumpTabs` with a real tablist (`role=tablist`, roving tabindex, arrow keys, Home/End, `aria-selected`, `aria-controls`). Keep the "n of N" idea out; three tabs do not need it.
3. `SubjectPage` renders only the active tab's sections inside `role=tabpanel`. Inactive panels are not mounted, so lazy figures load on demand.
4. Inside a tab keep the section headings and numbering. Scroll-spy stays only if a tab has more than 2 sections; otherwise drop `useScrollSpy` for simplicity. Recommendation: keep jump links out, show the sections stacked.
5. Routes stay `#/<subject-id>/<section>`. A section id selects its tab and scrolls to that section. Bare `#/<subject-id>` opens `learn`. Legacy ids still map through `mapLegacySection`.
6. Active tab is remembered per subject for the session only if cheap. Otherwise not.
7. Tabs with no present sections are hidden (for example no Practise and no Exam).

## Work breakdown (task queue)

1. T1 research, done.
2. T2 docs: rewrite `DESIGN.md` 1.7, 6.1, 6.2, add decision to Section 11, update 11.1; update `docs/PROJECT_FLOW.md` and `docs/features/*`.
3. T3 impl A: image schema, validator, `SlideImage`, extraction script, pilot images.
4. T4 impl B: groups, tablist, `SubjectPage`, route mapping.
5. T5 tests: update `subject.test.jsx`, `navigation.spec.js`, route tests; add tablist keyboard tests, image schema tests.
6. T6 review: `global-memory:frontend-ux-reviewer` (sonnet, xhigh) plus code review (sonnet, xhigh).
7. T7 verify: `yarn test`, `yarn test:bundle`.

Impl is done by `global-memory:frontend-ux-designer` after you approve.

## Open questions

1. Tab split: is Learn (Theory + Work it out) / Understand (Intuition, See it, Check) / Exam (Exam, Practise) right, or do you want only two tabs with Theory and Work it out staying above them?
2. Images: pilot of about 10 subjects first, or all 61 at once? All 61 needs many hand-picked slide pages and will take several rounds.
3. Source images that contain baked-in numbers or Q/K/V colours: skip them, or allow them with a neutral caption?
4. Remember the last tab per subject, or always open on Learn?

## Risks

- Tab rewrite touches most of `subject.test.jsx`.
- Dirty tree: `subject.css` and `validate.js` may conflict with in-flight work.
- Image size: committed binaries grow the repo. Cap width 1200 and use WebP.
