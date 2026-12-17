# Decisions

Each entry records what was decided, why, and the alternatives considered.

## D1. Package managers: yarn and uv instead of npm and pip
- What: JS dependencies use yarn (`yarn test` is the one-command runner). Python uses uv (`uv run`, `uv add`).
- Why: the user directed this after `PROMPT.md` was written, and the repo's permission allowlist only covers yarn and uv.
- Alternatives: npm/pip as `PROMPT.md` states. Rejected because a later user direction overrides it.

## D2. Q1 golden output: exact versus hand-rounded value
- What: `js/core` computes attention exactly, giving output [2.3395, 2.6605]. The spec's golden [2.3396, 2.6604] comes from rounding the weights to 4 decimals before multiplying by V, as a student does by hand. The page shows both values: the exact output and the "exam hand method" output. Both are computed live by `js/core` (the latter with a `roundDigits` option), never hardcoded. Golden tests assert both.
- Why: keeps the core math correct, satisfies the golden-values-in-DOM requirement, and teaches that intermediate rounding moves the last digit.
- Alternatives: (a) force 2.3396 by fudging the core, which breaks the NumPy 1e-9 comparison; (b) show only exact values, which fails the golden DOM check and confuses students checking their hand answers.

## D3. Sample exam source
- What: `class_materials/sample questions.jpg` is the exam (KU AIAC 536, 21.11.2025, 50 marks, 90 min, attempt any 5 of 6). It matches the typed fallback in `PROMPT.md` word for word in substance, so no differences are logged. `class_materials/question_answer.jpg` is an AI-ethics matching quiz (bias, data leakage, hallucination, misinformation), used in Module 9.

## D4. Design approval
- What: the user's global UI rules ask for user approval of `DESIGN.md` Section 1 before building. `PROMPT.md`'s autonomy contract (no questions) takes precedence for this run; `DESIGN.md` is still written first and the site is built against it.

## D5. Syllabus weighting and Unit 7
- What: module weights use unit hours with a ×1.5 boost for units containing exam-observed topics (`notes/syllabus-map.md`). Unit 7 (applications, multilingual NLP) has no dedicated module; its 5 hours are split across foundation-rag, preprocessing (Nepali/Indic tokenization) and evaluation.
- Why: `PROMPT.md` lists ten modules and no Unit 7 module; the topics fit naturally into those three.
- Alternatives: an eleventh "applications" module. Rejected to keep to the specified module list; gaps are reported in `REPORT.md`.
- Note: the syllabus states no assessment split or textbooks; 19 syllabus topics lack slide coverage (listed in the syllabus map). Those modules state "not covered in slides" and use standard forms.

## D6. Errors found in the course materials
- What: `notes/problem-bank.md` recomputed every numeric example. Where a slide's stated answer is wrong (2_exercises Ex 3, 5, 6; Embeddings_Fundamentals p.28 TF-IDF output; small rounding slips), modules use the recomputed value and show an "Erratum note" naming the source and the stated value.
- Why: students compare against slides; a silent mismatch looks like a site bug, and copying the error would cost exam marks.
- Alternatives: reproduce slide values as given (rejected: wrong maths), or omit those examples (rejected: they are the lecturer's own problems).

## D7. Notation baseline (from `notes/notation.md`)
- LSTM: the lecturer's form (`LSTM.pptx` slides 26–30): one weight matrix per gate acting on the stacked vector [h_{t-1}, x_t], biases b, candidate C̃_t, cell C_t, `*` for the elementwise product, no peepholes. Separate W/U, peepholes and GRU appear only as Variant notes.
- Attention: row convention, softmax over the key axis, additive mask (0 keep, −∞ block); multi-head = Concat(head_1..head_h) W_O; PE interleaved, pos and i start at 0.
- TF-IDF: tf = count / total terms in the document; idf = log10(N / df), unsmoothed (verified against the lecturer's 0.2218 and 0.0969). The sklearn smoothed form is a Variant note.
- BLEU: clipped p_n, BP = 1 if c ≥ r else exp(1 − r/c), uniform weights 1/N. nDCG: gain 2^rel − 1, discount log2(i+1). Laplace: (count + 1) / (total + V).
- Not in slides, standard forms used: perplexity, ROUGE, P/R/F1, SGNS loss with unigram^0.75, GloVe, BPE, Viterbi, add-k.
- `LSTM.pptx` slide 27's assumed f_t does not follow from its own W_f and b_f; the module recomputes it and adds an Erratum note (see D6).

## D8. Commits deferred
- What: the per-module `git commit` was blocked by the user's permission settings on its first attempt, so the work stays uncommitted. The session asks the user how to handle commits at the end rather than retrying.
- Why: a denied tool call is a user decision; retrying would override it.

## D9. N-gram vocabulary size V and sentence boundaries
- **What:** When sentence boundaries are on, `buildModel` counts `</s>` in V (Laplace denominator C(prev) + V), because `</s>` is a predictable next token. `<s>` is not counted, because it is never predicted. With boundaries off, V is the number of distinct words, which reproduces the lecturer's 2_exercises Ex 5 (0.4545/0.3636/0.1818) and Ex 6 (1/3 each).
- **Why:** Add-one smoothing must give every possible next token a share, and `</s>` is one. The exam questions do not use boundaries, so their answers are unaffected.
- **Alternatives:** Always use V = unique words, which is wrong as soon as `</s>` is a possible outcome.
- Also: tokenizers accept both ' and ’ inside words, so "Don’t" pasted from a word processor stays one token.

## D10. Restructure to Unit > Topic > Subject with scrollytelling pages (approved by the user 2026-12-12; page shell built, Unit 1 content next)
- **Approval and settled decisions (2026-12-12):** design direction approved as drafted, including the L2 explanatory-motion exception. Mid-width: the desktop sidebar collapses to a thin rail with a toggle on subject pages, so two columns work from about 900px (the earlier "content width 56rem" alternative is dropped; the container threshold is 50rem). A "Reduced motion" switch in the top bar joins `prefers-reduced-motion`. Check results do not count toward progress. Old module links redirect to the first subject of the matching unit once that unit is built (only `#/preprocessing...` now); old per-module studied marks are cleared once on upgrade; the mock exam's saved attempt is kept. Page ids are slash-free (`u1-2-2`, Check `u1-2-check`). The manifest has 31 topics and 89 subjects (Units 2 to 9 provisional), not the 33 and 94 first estimated. Implementation notes and deviations: DESIGN.md Section 11 (last row).
- **What:** The ten module pages are replaced, unit by unit, by one short page per syllabus subject (94 subjects in 33 topics in 9 units, in strict syllabus order, basic to advanced). A subject page holds only the parts that fit it, in this order: Theory, Data flow, Step, Exam, Trainer, Pitfalls. Theory and Pitfalls are on every subject. Each topic ends with a Check page of 5 to 6 questions. The mock exam stays a standalone page. The sidebar becomes a Unit > Topic > Subject tree, Previous and Next run along the whole path, each subject has a studied mark and each unit shows progress as text. Nothing is locked.
- **Layout and motion:** each part is a short scrolling section. Text is a column of beats on the left; the part's figure is sticky on the right, follows the beat in view, hands over to the next part's figure at the part's end, and always keeps its own keyboard-operable controls. Below a 56rem content width (every viewport at or under 900px, large zoom and short viewports) the figure stacks above its text with no sticky behaviour. Motion is rich and browser-native only: View Transitions API for page changes, Web Animations API and CSS for figure motion, scroll-driven animation with IntersectionObserver as the baseline for hand-over. `prefers-reduced-motion` (and an optional Reduced switch) gives instant, labelled state changes with step-through controls. WCAG 2.2 AA, keyboard and focus rules, and the fixed colour code are unchanged. Details are in DESIGN.md Sections 1 to 10 (marked "Proposed 2026-12-12").
- **Hidden, code kept:** the free-play "Interactive lab" sections, the "Python bridge" panels and the "Research depth" panels. The concept visuals that lived in the labs (about 68) are kept and become animated Theory figures. The Python bridge tests that execute those snippets are paused with the panels (see "Tests" below).
- **Placement:** perplexity sits at the end of Unit 2's language-model topic and Unit 8 links to it. Nepali and Devanagari tokenisation sits in Unit 7. Retrieval metrics sit in Unit 6. Agentic AI sits in Unit 9. The shared trainers (attention Q1, LSTM Q4, embeddings Q5) are split so each subject has its own.
- **Why:** the user found the ten long module pages overwhelming. Each page stacked every section at once (lab, data flow, stepper, theory, exam, trainer, pitfalls, questions, Python, research). A path that follows the syllabus, with one short page per subject and a figure that moves with the text, shows the student where they are, what comes next and one idea at a time, while keeping every instrument that teaches.
- **Alternatives considered:**
  - Tabs per part: rejected because tabs hide the order and the amount of material, and the student must click to find the next thing.
  - Guided, one-part-at-a-time pages: rejected for the same reason plus extra navigation; the student asked for a short scrolling page.
  - One page per topic (33 pages): rejected because topics would again be long pages, the problem being fixed.
  - GSAP or another animation library (and scroll-jacking libraries): rejected because a dependency conflicts with the offline, no-build contract and the browser-native APIs cover every motion needed.
  - A hybrid where the figure scrubs continuously with scroll position: rejected for the main figure state; scroll selects a discrete beat and the figure tweens to it, so scroll, buttons and keys share one state path. Only the hand-over opacity and travel are scroll-linked.
- **Superseded for the new pages:** the 11-section module template in `PROMPT.md` (idea, lab, data flow, stepper, theory, exam, trainer, pitfalls, check, Python, research); the per-module pedagogy lint (module word budget of about 350, Intuition box of 80 words, "at least 3 visuals", every module has every template section); and the "one commit per module" contract in `CLAUDE.md` and `PROMPT.md`, which becomes one commit per unit, after the user reviews Unit 1. `DESIGN.md` Section 3 constants for the module page order and the word budgets are replaced by the subject page constants once approved. Old module pages stay reachable until their unit is rewritten.
- **Tests to rework in the build** (not done now): `tests/e2e/pedagogy.spec.js` (new lint: part order and presence, Theory prose budget, beat length, "In words:" lines, source line, hidden sections absent); `tests/e2e/smoke.spec.js` (iterate over the curriculum manifest instead of module ids; no console errors, no NaN or undefined text, golden values present, mutating each input changes its outputs); `tests/e2e/dynamic.spec.js` (same iteration, inputs now live inside panes); `tests/e2e/navigation.spec.js` (tree sidebar, Previous and Next across topic and unit boundaries, deep links `#/<subject>/<part>`, legacy redirects, studied marks, drawer below 900px, stacked layout, Reduced motion); and the mock-exam pool test, which imports each module's `problems` and must instead read problems from the subject manifests. New checks to add: pinned figure never overlaps the text column or hides focus, follow and manual states, keyboard-only walk of both layouts, reduced-motion run, and a test that every curriculum subject appears once. The Python bridge tests (`tests/bridges.test.js`) keep their code and are excluded from `yarn test` while the panels are hidden. `CLAUDE.md`, `README.md`, `PROGRESS.md` and `PROMPT.md` references to the module template are updated after approval, not now.
- **Rollout:** new shell, design, motion and all of Unit 1 first (including writing its missing subjects), then the user reviews, then Units 2 to 9 in order, one commit per unit.
- **Motion later narrowed (D11):** the View Transitions page change, the scroll-linked figure hand-over and the first reveal described above were removed on the user's direction the same day; only concept motion inside figures remains.
- **Former open items (DESIGN.md Section 1.7), all resolved on 2026-12-12:** the L2 motion exception (granted); the two-column threshold (rail instead); the Reduced switch (added); Check results and progress (not counted); old module-level "studied" marks (cleared once).

## D11. Motion belongs to the concept, not the page; more colour; stay vanilla (user direction 2026-12-12)
- **User words (verbatim):** "I like the design but don't use the more animation on onscroll show or anything simple animation on the design is ok, Animation should be more focused on the visual concept rather than the web design." Then: "also use more color not only black and white."
- **What:** The page no longer animates. Removed: the scroll-linked fade and rise of the pinned figure (`animation-timeline: view()`), the first-reveal of figures and rows (IntersectionObserver in `pane.js`, `ctrl.reveal`, `motion.reveal` with its stagger of whole rows), and the View Transition on page changes (`motion.transition`, its CSS, the route ticket and direction bookkeeping in `app.js`). Page changes swap at once. Kept: hover, focus and press feedback, the drawer and rail, scroll sync (the beat in view selects the figure's state), the Reduced motion switch, data-flow packets. Inside figures every state change animates only what changed in the concept (DESIGN.md Section 5 table): BPE pair fuses and counts tick, a sentence splits into tokens, a suffix strips, tags drop onto words, trellis cells fill and the best path draws, a tree grows from S, dependency arcs draw head to dependent, entity brackets close, Lesk overlaps light up and count, an era band grows, a packet carries its shape label. Primitives live in `js/ui/motion.js` (`draw`, `tween`, `snap` and `flip`, `stagger`); rows are diffed by chip key so kept chips slide and new chips arrive.
- **Colour:** ten pigments with hand-calculated AA contrast in both themes, one accent per unit, a colour per part, meaning colours in figures (tag class, entity type, relation, node kind, era, status), a small legend wherever colour carries meaning, Check verdicts in success and warning with the words kept. Chrome on unit pages is no longer monochrome; the old module pages are unchanged. The fixed concept colours are untouched. DESIGN.md Section 2.2.
- **React (offered by the user): not adopted.** The site stays vanilla ES modules. Reasons: the contract is static, offline and no build step (`python -m http.server`); React would add a dependency and a toolchain (or a vendored runtime plus a JSX build) to a site where nothing was blocked; every motion above is done with the Web Animations API, which React would not simplify. Revisit only if a feature needs it and can be vendored without a build.
- **Alternatives considered:** keep the page-change cross-fade at 150ms (rejected: the user asked for no page motion, and deleting it removed the route ticket and the View Transition CSS); keep the first-reveal but shorter (rejected: it is the "onscroll show" the user named); colour through a CSS-only theme switch of the whole chrome (rejected: colour must carry meaning, so it sits on data and on a few chrome markers).
- **Known gaps:** nothing here was run in a browser. A hue family of a few pigments is close to a fixed concept colour (a blue, a teal, a green); they are separate tokens, never shown beside their twin in one figure, and always printed with a word. Unit accents are defined for all nine units; only Unit 1 shows one today.

## D12. Self-contained content, pitfalls on their beats, theory as bullets (user direction 2026-12-13)
- **User rules (2026-12-13), which override earlier rules:** (1) no reference to class materials anywhere on the website: no "the slides say" or "slides call", no `Source: class materials/<file> p.N` line, no "not covered in slides". `class_materials/` is reference for the authors only. (2) Visualisations (data flow, steppers, figures, scrolly panes) show only how the process is done, with live values and what happens at each step; theory lives only in written sections. (3) Pitfalls are attached to the section they clarify, as item-level `pitfalls: [{lead, text}]` on theory or step items, rendered as a "Pitfall" callout inside that beat; there is no final Pitfalls part. (4) Theory is written as bullet lists: theory item field `points: string[]`.
- **Why:** the user is studying for a standalone written exam. Each subject must teach on its own page without pointing at the lecture slides, the figure must not carry the explanation, and a pitfall is useful only next to the idea it breaks.
- **What changes:** theory item `{label, points: string[], formula?, inWords?, pitfalls?: [{lead, text}]}`; step item `{label, body?: string | (step, i) => string, pitfalls?}`, where `body` is one procedural line and no `body` means the label alone. The `source` field is removed from subject data. `PART_ORDER` is `theory,dataflow,step,exam,trainer`. Subject count: the manifest (`js/curriculum.js`, loaded in Node on 2026-12-13) gives 94 subjects in 32 topics across 9 units (Unit 1: 4 topics, 11 subjects). The brief said 90, which does not match; DESIGN.md Section 1.2 records 94 and this is flagged for the user to confirm. Earlier entries D10 (33 topics and 94 subjects first, then 31 and 89) are historical and left as written.
- **Legacy fallback until R-11:** the renderer still draws a theory item's legacy `text` string, the top-level subject `pitfalls` array and a `{ id: "pitfalls" }` part (folded onto the last theory beat). Only the content pass in task R-11 (bullets, item-level pitfalls, no slide references, procedural-only step captions, per unit u1 to u9) removes them. Unit 1 text still carries `source` and `text` and is migrated in that pass, not now.
- **Amendment (2026-12-13): old modules scrubbed too.** Subject pages reuse old-module exam cards, trainers and answers, and old module pages stay reachable until each unit is built, so the old `js/modules` pages were scrubbed as well. Changes: per-problem source spans removed from every exam renderer; the `source()` helper removed from `js/ui/sections.js` and every `js/modules/*/text.js`; about 130 visible strings reworded. Non-rendered `source:` and `sources:` data fields in `js/modules` remain as author metadata and are never shown. Tests forbid `[data-source]` and slide, lecture or class-material wording on subject pages (`tests/e2e/subjects.spec.js`) and old module pages (`tests/e2e/pedagogy.spec.js`), both using the regex in `tests/lib/patterns.js`. The earlier statement that old pages are not scrubbed is superseded.
- **Alternatives considered:**
  - Keep the citations (`Source: class_materials/<file> p.N` or "not covered in slides"): rejected, it breaks rule 1, and the site must work without the class folder in view.
  - Replace each `Source` line with a topic list (for example "Covers: tokenisation, stemming"): rejected as a half-measure; it still points at an outside document and adds a line that teaches nothing.
  - Split prose into sentences in the renderer so each sentence becomes a bullet: rejected, because sentence splitting breaks on "Dr.", "3.5" and "e.g.". Authors write bullets as data instead.
  - A closing Pitfalls part: rejected by rule 3; a trap read far from its idea is forgotten.
- **Review evidence:** the renderer (`js/ui/subject.js`) already draws `aside.pitfall` with a visible "Pitfall" tag, `ul.beat-points` and `data-bare` on beats without text; the Unit 1 kit (`js/units/u1/kit.js`) accepts `points` and the legacy `text`. Nothing was run in a browser, and no unit text file was changed by this entry.
- **Amendment (2026-12-13, later): labels, legacy removal, count.** "Exam Q1"-style labels and "sample exam" mentions counted as class-material references under rule (1). They were replaced with neutral titles ("Worked example: ..."; 21 files under `js/units` carry the title; no `Exam Q<n>` label remains in `js/units` or `js/pages`). Old card tags no longer render: a card shows its title only. The legacy fallback paragraph above is superseded: R-11 removed the theory `text`, the subject-level `pitfalls` array and the `pitfalls` part. The count is 94 subjects, read from the manifest (the brief's 90 and the 89 of the 2026-12-12 log are superseded; DESIGN.md Section 1.2 records 94). **Open under rule (1):** visible wording still cites the sample paper in `js/units/focus/topic-page.js:16` ("A question on this topic is in the sample paper") and in the `why` lines at `js/units/focus/text/topics.js:79` and `:93` ("sample paper's Q5", "Q5 in the sample paper"). Code comments that mention "sample exam Q6" are not shown to students. Decide and reword before sign-off.

## D13. Inline maths in content strings (2026-12-13)
- **What:** a `$...$` pair in any content string renders as KaTeX through `js/ui/mathtext.js` (`mathText`, `mathify`, `watchMath`, `splitMath`, `speakTex`, `spokenText`). Used on theory bullets, pitfalls, Check questions, exam and trainer parts, and focus pages. `\$` is a literal dollar. SVG figure labels keep Unicode sub- and superscripts, because SVG text cannot host KaTeX.
- **Why:** the notation needs real subscripts and fractions (W_hh, d_k, C_{t-1}). A Check input was set with `textContent`, so TeX written into a Check question never rendered (R-13 finding). Raw notation in plain text read badly and differed from figure to figure.
- **Rules of the helper:** a string with no `$` comes back as one text node, so old plain strings render as before. The helper writes text nodes and KaTeX spans only, never HTML, so content and typed values never reach an `innerHTML` sink. `watchMath` converts text written after mount and disconnects its observer while it writes, so its own output cannot loop.
- **Alternatives considered:**
  - Unicode everywhere: rejected; it cannot express W_{hh}, stacked fractions or a subscript on a subscript.
  - Render every string as KaTeX: rejected; heavy, and it turns prose into maths.
  - A markup tag such as `<tex>` in the data: rejected; authors would write markup in content, and `$` is the familiar TeX delimiter.
- **Known limit:** `$` must pair inside one string. A literal dollar sign in visible text needs `\$`.

## Note on the React app (2026-12-15)

The entries above describe the old static site. The React app in `app/` replaced it for units 1 to 4 and keeps its own decisions in `DESIGN.md` Section 11 (the decision log) and `DESIGN.md` 11.1 (features specified but not yet built). Current structure: `docs/PROJECT_FLOW.md` and `docs/features/`. The D13 rule still holds in the React app: `$...$` renders through `app/src/math/MathText.jsx`, and `\$` is a literal dollar sign.

## Unit 5 decisions (React app, 2026-12-15 and 2026-12-16)

These entries record the choices made while migrating Unit 5 (Foundation Models and Large Language Models). The plan's defaults are in `docs/superpowers/plans/2026-12-15-unit5-migration.md`, section "Decisions needed from the user". The ledger is `.superpowers/sdd/2026-12-15-unit5-migration/progress.md`.

## D14. Unit 5 loss values: printed probabilities, except the RLHF step (2026-12-16)
- **What:** In 5.1.1, 5.1.2 and 5.2.2, each loss is computed from its probability as printed to four decimals, so a hand calculation with the printed values reproduces the printed loss. In 5.2.2 the four losses are 0.2487, 1.6592, 1.4330 and 0.5060, with sum 3.8469. In 5.3.2 step 5 the loss is written as -ln sigma(-gap) and taken from the unrounded sigmoid, so the page shows 1.7014. The printed-rounded route (-ln 0.1824) gives 1.7016.
- **Why:** Review found that the printed losses in 5.1.1, 5.1.2 and 5.2.2 could not be reproduced from the printed probabilities. In 5.3.2 the step is written in terms of the gap, so its value is the unrounded one, and the step says so.
- **Alternatives considered:** Round the sigmoid in 5.3.2 as well (rejected: the page would show 1.7016, which is not the formula's value). Print the rounded and the exact loss side by side (rejected: clutter in a step that already shows the formula).

## D15. Counted parameter figures beside published figures (2026-12-15)
- **What:** The size of each model is the counted worked answer, and the published figure sits beside it in its own sentence: BERT-base 108,375,552 and "about 110 million"; GPT-2 123,532,032 and "about 124 million"; T5-base 222,855,168 and "about 220 million"; LLaMA-7B 6,738,149,376 and "about 6.7 billion". The 124 million figure comes from the GPT-2 model card, not from the paper. Counts for LoRA and full fine-tuning leave out the new classification head, and the bind comment and the step say so.
- **Why:** The exam asks for a hand count, which the architecture gives exactly. A published round figure cannot be recomputed from the architecture. Separate sentences stop a reader from taking one figure for the other. Review found counted and published numbers in one sentence in 5.1.3, 5.2.1 and 5.2.2, and each was split.
- **Alternatives considered:** Make the published figure the headline (plan decision 3's alternative; the user can switch to it, and each subject's sentence would change). Show only the counted figure (rejected: the student will meet the published figures in other sources).

## D16. Compute options print whole numbers plain (2026-12-16)
- **What:** A whole number in a Check compute option prints plain, without separators, even above 10,000 (for example 34234368). This is the R69 rule for every Check option. Running text, captions and figure labels use separators from 10,000 up (`groupCount`). The compute "why" lines print plain as well.
- **Why:** The shared option contract (R69, `Check.jsx` `optionText`) and the option-length and option-print tests read the raw option text. A separator inside an option would break those tests. Units 1 to 4 already print whole numbers this way, so Unit 5 is consistent with them.
- **Alternatives considered:** Add separators to options (rejected: it breaks the shared tests and would change the rule for Units 1 to 4, which needs its own decision). Keep bare numbers in running text too (rejected: 34234368 reads badly in prose).

## D17. The 5.2.2 compute question uses p = 0.3 (2026-12-15)
- **What:** The compute question in 5.2.2 asks for the loss at p = 0.3. The plan's table gave p = 0.2.
- **Why:** 0.2 is already a worked probability in the subject, so a student could copy a worked value instead of computing one.
- **Alternatives considered:** Keep 0.2 as the plan table gave it (rejected for the reason above).

## D18. The Flow guard follows sibling imports (2026-12-16)
- **What:** `sourceUsesFlow` in `tests/scripts/bundle.test.js` follows `./` sibling imports up to two hops. The single-consumer wrappers `lora-flow` (5.1.4) and `rlhf-flow` (5.3.2) import Flow through a sibling, and Rollup inlines them into the See-it chunks. When the only path to Flow runs through a sibling, the test accepts either chunk result. The entry-chunk check is unchanged, and it was mutation-checked so that it still fails when Flow reaches the entry.
- **Why:** The check "xyflow only in non-entry chunks" failed for those two subjects, although the Flow code sat in a See-it chunk and never in the entry. The purpose of the guard, keeping Flow out of the entry, is unchanged.
- **Alternatives considered:** Add a direct Flow import to each See file (rejected: an import that exists only to satisfy the test is contrived). Accept Flow in any chunk (rejected: it would let Flow reach the entry).

## D19. Plan defaults for the Unit 5 scope (2026-12-15)
- **What:** No `dpoLoss` in the core. 5.3.2 gives the DPO loss formula in Theory with its "In words:" line and no worked numbers, and PPO is described in words only. 5.3.3 covers the Chinchilla budget (D = 20N, C = 6ND) and the MoE share; the Kaplan power law is a sentence with no fitted exponents. No Unit 5 subject carries an Important tag. Exam and Practise appear only where the curriculum already lists them (Exam for 5.1.2, 5.1.4 and 5.2.3; Practise for 5.1.2).
- **Why:** These are the plan's defaults for the five decisions the user had not answered. The plan says the session proceeds on the default when no answer arrives.
- **Alternatives considered:** A `dpoLoss` with a worked example and a Check question (about two extra writer hours in the plan's estimate). A power-law curve with the paper's exponents as `facts`. Important tags on 5.3.2 and 5.2.1, with an Exam problem for each. The user can choose any of these later.

## D20. Exam additions deferred (2026-12-16)
- **What:** Not built in Unit 5: an inverse-scaling exam example (C = 120N^2), a power-law loss example, the DPO numbers (see D19), PPO in numbers, the BERT [CLS] head forward pass with the next-sentence example, adapter, prefix and prompt tuning, and an Exam tab for seven of the ten subjects.
- **Why:** These were outside the plan's scope. The whole-unit review found them. Adding them means new Check and Exam content with its own review round.
- **Cost if wrong:** Weaker exam preparation for RLHF, DPO and scaling. A follow-up task can add them.
- **Alternatives considered:** Add them in the migration (rejected: the migration's scope was the ten subjects as planned).

## D21. Important only mode (2026-12-16)
- **What:** A switch named "Important only" sits at the top of the sidebar, and the narrow-screen drawer shows the same switch, because it renders the same sidebar. It is a toggle button with `aria-pressed`, stored under `nlp.important` (`full` by default, or `important`). When it is on, the sidebar shows only the topics that hold an important subject, and under them only the important subjects; the current page's unit, topic and subject always stay. Every unit overview (units 1 to 9) lists only important topics and subjects, with a count line under the Topics heading and an empty state with a "Show all topics" button. The concept map, Home, the topic Check pages and the subject pages are not filtered, and the concept map carries a note. Each change is announced once through the polite status region, with the topic count in the text.
- **Why:** The switch first sat in the top bar. The sticky top bar then measured 169px tall at a 320px viewport, which took too much of a small screen, so the switch moved into the sidebar. Filtering the tree is the quickest way to reach the exam-priority topics. The concept map and the subject pages stay whole, because a map with dropped nodes would misstate which subject feeds which. Home already has its own important strip, so it needs no filter. Keeping the current page's ancestors means a student is never left in a tree that does not hold the page they are reading.
- **Alternatives considered:** Keep the switch in the top bar (rejected: the 320px measurement). Filter every surface, including the map and the subject pages (rejected for the reason above). A separate page for important topics (rejected: a second way to navigate the same curriculum). Sync the choice across tabs (not built: it has no `storage` listener, which the studied marks have. Logged as open in DESIGN.md 11.1).
- **Cost if wrong:** A student may expect the concept map to shrink as well; the note on the map says it shows every subject. The drawer's `aside` takes `role="dialog"` when modal, which is a minor `aria-allowed-role` risk, also logged as open in DESIGN.md 11.1.
- **Later change:** the switch moved from the top of the sidebar to a Settings footer at the end of it, and the tree is now the only scroll region. See D24.

## D22. Collapsed unit rail on wide screens (2026-12-16)
- **What:** On screens above 768px the Contents button toggles between the full sidebar and a 3.5rem rail of the nine unit numbers. The rail is a `nav` named "Units", or "Units, important only" when the Important only switch is on. In that mode a 44px "Show all" button (gold dot, named "Show all units, turn off Important only") shows under Expand contents; it turns the mode off through the announcing setter and moves focus to Expand contents first. Each unit is a link named "Unit N, Title" at 44px, in plain tab order after an Expand contents button. Exam focus is not in the rail. `nlp.rail` keeps its key and changes meaning on purpose: `rail` now shows the rail (it meant hidden before), `open` still shows the full sidebar, and stored values from before keep working. Expand moves focus to the Contents button before the rail unmounts. Only Expand is sticky; Show all scrolls away on a short screen, and Expand is the always-reachable way back. The rail refits through a `ResizeObserver` on the nav, not a window resize listener, so a top bar height change (such as the Reduce motion note wrapping) refits it too.
- **Why:** The sidebar is 17rem wide, and hiding it entirely left no unit list on screen. A 3.5rem rail keeps the nine unit links visible for a small width cost, and Expand returns to the full tree in one press. Reusing the existing key avoids a second stored choice for the same layout decision, and old values still load without a migration. The "Key" label was replaced because "Key" already means the attention K matrix, and the rail had no way back to all units; the Show all button gives that way back.
- **Alternatives considered:** Keep `rail` as "hidden" and add a new key for the rail (rejected: two keys for one layout choice, and a second stored value to explain). Flyout menus opened from each unit number (rejected: a flyout needs its own focus, Escape and touch handling, and it hides the list it is meant to show). Roving focus across the rail, as the sidebar tree uses (not built: nine links fit plain tab order, and a roving model would need its own arrow-key tests; logged as open in DESIGN.md 11.1). `useLayoutEffect` for the refit (rejected: layout effects run before the top bar height is published, so the first fit would measure a stale top; the refit uses `useEffect` and accepts a one-frame flash, logged in DESIGN.md 11.1).
- **Cost if wrong:** A student who wanted no side column at all on wide screens now gets the 3.5rem rail, and the toggle no longer hides everything there. A student who stored `rail` before this change now sees the rail. On classic Windows scrollbars (up to about 17px, not measured; the rail requests `scrollbar-width: thin`) the rail's content box narrows, which is logged as open in DESIGN.md 11.1. Forced-colours styling is not browser-checked yet, also logged there.

## D23. Previous and Next navigation (2026-12-16)
- **What:** Every page ends with a Previous and Next nav (`app/src/shell/PageNav.jsx`), in one flat reading order of 169 entries built in `app/src/shell/pageNav.js` from the curriculum walk: Home, then each unit overview, its topics' subjects and Check pages, then the Exam focus pages, the sample papers and their three papers, then the mock exam. Home has a Next link only, and the mock exam has a Previous link only. Home and the Exam focus pages are in the order, so Home links to Unit 1 and Practice paper 3, the last entry before the mock exam, links to the mock exam. Under Important only, the links skip the pages the sidebar hides: a subject that is not on the priority list, a Check page whose topic is not important, and a unit overview whose unit has no important topic (units 5 and 7 today). Home, the Exam focus pages and the mock exam are never skipped. When the current page is itself hidden, the neighbours are the raw ones, so the student is not stranded. Links are plain router links, and focus follows the existing page-change rule in `Layout`.
- **Why:** The student reads the site in curriculum order, so a Previous and Next pair that follows that order lets them move through a unit without going back to the sidebar. One flat list has one place to maintain, and it reuses the curriculum walk and the priority list, so a new page joins the order without a second edit. Home and the focus pages are kept under Important only because they are not curriculum pages that the switch hides, and the mock exam is the end of the exam path. Skipping on the sidebar's own rule means a link never leads to a page the switch has hidden.
- **Alternatives considered:** Leave Home and the Exam focus pages out of the order, so the nav covers only the nine units (rejected: the Exam focus pages are part of the study path and a student reaching the end of Unit 9 should be able to go on to them). Filter the order with the sidebar's own `importantTree` instead of a per-entry flag (rejected: the tree is built for rendering and its groups are nested, so a flat filter would need a second walk of the same rules; a flag on each entry keeps one list and one rule). Use `neighbours()` from `js/curriculum.js` (rejected: it walks the page list only, so it has no unit overviews, no mock exam, and no aliases; the legacy site is its only caller).
- **Cost if wrong:** A student who expects Next to take them to the very next line of the sidebar will see a jump when the Important only switch is on, over the pages it hides; they can turn the switch off, and the sidebar still shows everything. If the Exam focus pages are not wanted in the order, the nav gets longer than the study path and the sample papers sit inside it; removing them is one line in `pageNav.js`. If a future page is added outside the curriculum walk, it gets no links until it is added to the walk.

**Superseded (2026-12-16).** The exception in the What above, under which a hidden current page got the raw neighbours, is removed. With Important only on, Previous and Next always skip the pages the sidebar hides, even when the current page is hidden. From `u4-4-check` Next is now Unit 6, not Unit 5, and from 1.1.1 the neighbours are Unit 1 and 1.2.1. The exception broke the mode for about half the pages and contradicted this entry's own reason: the student must never be led to a page the switch hides. Every hidden page lies between Home and the always-visible Exam focus pages, so a walk that skips hidden pages in either direction always finds a visible neighbour. A student who wants to read on in sequence turns Important only off. The sidebar and `pageNav` now share one predicate, `isInImportantView(pageId)` in `js/importance.js`.

## D24. Important only switch in a Settings footer; fixed-height sidebar (2026-12-16)
- **What:** The "Important only" switch moved from the top of the sidebar and the drawer to a Settings footer at the end of the sidebar. The footer is a `div` with `role="group"`, named by a visible "Settings" paragraph, and it holds the switch. While the mode is on, it also shows "Showing important topics only.". The sidebar is a fixed-height column, `calc(100dvh - var(--topbar-h))` with a `100vh` fallback. The unit tree (`nav` named "Contents") is the only scroll region. Its `min-height` is two rows, and `.sidebar` keeps `overflow-y: auto` only as a safety net. The drawer's Tab order is now Close contents, the tree (one stop), then the switch. The switch's name, `aria-pressed` and announcements are unchanged. The theme and motion toggles stay in the top bar. The request's word "flags" was read as the Important only switch.
- **Why:** The switch is a setting, so it sits with the other settings at the foot of the column. The unit tree then gets the column's full height, which matters on a short drawer. A group, not a `section` or a heading, avoids an extra landmark and a heading before the page `h1`.
- **Alternatives considered:** Keep the switch at the top of the sidebar (rejected: it takes a row from the tree on short screens). A `section` or an `h2` "Settings" (rejected: an extra landmark or a heading before the page `h1`). Moving the theme and motion toggles into the footer as well (not done: they stay in the top bar, where they were).
- **Cost if wrong:** Small. The switch is one component, `ImportantToggle`, rendered in one place in `Sidebar.jsx`, so it moves back by changing that place and removing the footer CSS (`.nav-settings`). The docs in `DESIGN.md` 4.1 and 7.2 and `docs/features/shell-and-navigation.md` change with it. The drawer height at 320 by 256 is still unmeasured after the move, and it is logged as pending in DESIGN.md 11.1.

## D25. Previous and Next stay under the Loading fallback and on RouteError (2026-12-16)
- **What:** `PageNav` keeps rendering under a lazy page's "Loading…" fallback and on the `RouteError` page. It sits inside `main` after the `Outlet` and is mounted once by `Layout` (`app/src/shell/PageNav.jsx`), so it shows on every route that has a neighbour. This closes the open 11.1 item "Previous and Next under the Loading fallback and on RouteError", which is removed from the table.
- **Why:** On `RouteError` the shell stays up, and the nav is then the easiest way on from a broken page. Under the Loading fallback both neighbours are valid, so the nav does no harm there, and hiding it would take away a way out of a slow page. One rule for both states is simpler than two.
- **Alternatives considered:** Hide the nav in both states (rejected: it removes the way out of a broken page). Hide it only on RouteError (rejected: it adds a second rule for a case that already works).
- **Cost if wrong:** Small. The nav is one component, so hiding it in one state takes one condition in `PageNav.jsx`, and a student who sees the nav under a slow page can follow a link.

## D26. Compact design pass: one rhythm scale, capped main, one card style (2026-12-16)
- **What:** The spacing and layout values are set as one compact scale (R96, DESIGN.md 2.4, 2.5 and 4.1). New tokens in `tokens.css`: `--w-content` (88rem), `--gap-x` (`--sp-3`, `--sp-5` from 48rem, `--sp-6` from 64rem), `--gap-block` (`--sp-4`), `--gap-section` (`--sp-5`), `--pad-card` (`--sp-3 --sp-4`), `--pad-fig` (`--sp-3`) and `--z-pop` (15). `--fs-xl` is 1.625rem and `--lh-body` is 1.5. `--w-page` has no rule left. `main` is centred and capped at `--w-content`, sections are separated by `--gap-section`, and Intuition, Work it out, See it, Home and the unit cards share one card style. Theory stays flat. Prose text children are capped at `--w-prose`. The heading letter-spacing is removed, and `html` reserves the scrollbar gutter.
- **Why:** The pages were wide and loose at laptop sizes, and each page used its own numbers. One scale of aliases of the existing spacing tokens means no new raw value is added, and a later change happens in one place.
- **Alternatives considered:** Keep `--w-page` and the `--sp-6` section gap (rejected: the page stayed loose). A card on Theory items (rejected: cards inside cards, DESIGN.md 9). Per-page values (rejected: they drift).
- **Cost if wrong:** Small. The values are in `tokens.css` and the CSS files that use them, so one token change reverts a value. The contrast tests are unaffected, because no colour changed.

## D27. Settings card in the collapsed rail, and its Tab order (2026-12-16)
- **What:** On a wide screen with the collapsed rail, a gear button at the bottom of the rail opens a card with three icon-only tools: Reduce motion, the theme (the target glyph) and Important only. The card is `role="group"` named "Settings" (`app/src/shell/RailSettings.jsx`). A click, Enter or Space opens and pins it. Hover opens it after 120 ms and it closes 250 ms after leave unless pinned or focus is inside. Focus alone never opens it. Escape closes it and returns focus to the gear. The Settings button is last in the DOM and also at the visual bottom, so Tab order is Expand contents, Show all (while on), the unit links, Settings, then the tools while the card is open. The request's words "important notes" were read as the Important only switch, as D24 read "flags".
- **Why:** In rail mode the sidebar is hidden, so its Important only switch is not on screen, and the card is the rail's own way to turn the mode on. The top bar keeps theme and motion too. Putting the gear last in the DOM keeps Tab order equal to the visual order, which WCAG 2.4.3 asks for.
- **Alternatives considered:** The order first asked for, Expand, Show all, Settings, then the units (not used: the gear would sit at the top of the rail, away from the footer it belongs to, and an open card would cover the unit list). Reordering with CSS only, so the DOM order differs from the visual order (rejected: Tab would follow the DOM, not the screen). Hover-only opening (rejected: 9).
- **Cost if wrong:** Small. The card is one component in `UnitRail.jsx`, so moving the gear above the units is one change in that file and in the footer CSS (`shell.css`, `.rail-settings`). The DESIGN.md 4.1 and 11 rows and `docs/features/shell-and-navigation.md` change with it.

## D28. Several lines per formula, and the formula line limits (2026-12-16)
- **What:** A formula may run to several lines, one equation or step per line. `stackFormula` in `js/shared/mathtext-core.js` turns top-level newlines into rows of one `aligned` environment, aligns a leading `=`, `\approx`, `\to` or `\Rightarrow` under the first relation of line 1, and turns top-level `\qquad` pieces into left-aligned rows. A source that already has `\\`, `&`, `aligned`, `array` or `cases` is left unchanged. `Formula.jsx` uses it for every formula, Theory and Practise answers alike. The authoring goal is 60 TeX characters a line, and the checked limit is 100 (`LINE_MAX` in `tests/content/validate.js`). A fraction too long for one line is a headline equation plus one line per named quantity. `KNOWN_LONG` holds only five Unit 6 ids now, which another session owns.
- **Why:** The user asked for several lines per formula instead of one long equation, so chains such as the attention steps read top to bottom.
- **Alternatives considered:** Hand-aligned `aligned` TeX in every source (rejected: the sources become hard to read, and a hand-split pass is what the function replaces). Scrolling a long line (kept only as a fallback: a formula wider than its panel still scrolls inside a named region, DESIGN.md 6.3).
- **Cost if wrong:** Small. The rules are one function and one validator constant, so a change is local. The `KNOWN_LONG` ids come back when a split is undone.

## D29. Subject page tabs: Learn, Understand, Exam (2026-12-16)
- **What:** The subject page splits its sections into three tabs. Learn holds Theory and Work it out. Understand holds Intuition, See it and Check. Exam holds Exam and Practise. A visited tab stays mounted, so Check and Exam state survive a tab switch. Arrow keys move between tabs and focus follows, but a tab activates only on Enter, Space or click (manual activation). Section numbers follow the tab order. Every subject opens on Learn. This overrides DESIGN 1.4 #4 for the sections (DESIGN R97 and R101).
- **Why:** The user asked to separate Intuition, See it and Check from the rest, and Exam and Practise from the rest. Three tabs is the smallest split that does this and keeps Theory next to its worked example, so a student reads the rule and its hand calculation together.
- **Alternatives considered:** Two tabs, with Theory and Work it out left above the tabs (rejected: it splits the page in a way the request did not ask for). Keep one scroll with no tabs (rejected: it is the layout the user asked to change).
- **Cost if wrong:** A student who wants Theory on the same tab as Intuition needs one click more. The tab list is one component, so the grouping changes in one place.

## D30. Slide images pilot in Intuition (2026-12-16)
- **What:** A pilot adds real slide diagrams to the Intuition section. Seven images go on six subjects: u2-4-1, u2-4-2 (two images), u2-5-2, u3-3-2, u3-3-3 and u4-4-1. Rules: conceptual diagrams only, with no worked numbers baked into the image; no clash with the fixed concept colours (Q blue, K orange, V green, attention purple, gates red-to-green); captions never mention slides; the source is kept in a non-rendered field; the images are committed under `app/src/assets/slides`, because `class_materials/` is gitignored; sizes are recorded in `sizes.json` so the layout reserves space. Units 1 and 5 have no image, because no slide there was a usable diagram. Three candidates were dropped: u3-2-1 (its counts start from 0, which contradicts the text), u3-4-2 (Q, K and V-like colours), and u4-4-2 (dark artwork, text too small to read, and a duplicate of a live figure).
- **Why:** Real slide diagrams help a student who reads the lecture material, but a baked-in number or a colour that means something else would break the site's rules (every number comes from `js/core`, and concept colours are fixed). The pilot tests the rules on a small set before the rest of the site is touched.
- **Alternatives considered:** All 61 subjects at once (rejected: too many images to review for the rules at once). Allow images with numbers in them (rejected: the numbers would not come from `js/core` and could disagree with the page). DESIGN R98 records the rules.
- **Cost if wrong:** The images add repository weight and need a licence check before wider use. Each image is a separate file, so one can be removed without touching the rest.

## D31. Open questions defaulted to the plan's recommendation (2026-12-16)
- **What:** Four questions the user did not answer in the canvas were settled with the plan's recommendation: three tabs (see D29); a pilot of about ten images, which shipped seven (see D30), because three candidates failed the rules; skip numbered or Q/K/V-coloured images; and always open a subject on Learn.
- **Why:** The plan says the session proceeds on the default when no answer arrives, so work was not blocked on a reply.
- **Alternatives considered:** Hold the work until the user answers each question (rejected: it would stop a pilot the plan already scoped). The user can change any default later.
- **Cost if wrong:** Each default is small and reversible: the tab grouping, the image list and the opening tab are each one place in the code.

## Unit 7 decisions (React app, 2026-12-16)

These entries record the choices made while migrating Unit 7 (NLP Applications and Multilingual NLP). The plan's defaults are in `docs/superpowers/plans/2026-12-16-unit7-migration.md`. The rulings and the task ledger are in `.superpowers/sdd/2026-12-16-unit7-migration/progress.md`.

## D32. 7.1.2 formulas rewritten in place (2026-12-16)
- **What:** Two formulas in 7.1.2 are rewritten where they stand, not added as new items. The span formula is now `\text{span}=\arg\max_{i\le j}\,(s_i+e_j)`, a shorter plain TeX form. The F1 formula drops `\cap` for a shared-word count `c`. The old site renders the same text, so both sites show the rewritten formulas.
- **Why:** The shorter forms fit the formula line limit (R100) and read more easily on one line. A second copy of each formula would drift from the first.
- **Alternatives considered:** Keep the longer original TeX, which still renders. Split it over several lines, which R100 allows, at the cost of more lines for one formula.
- **Cost if wrong:** One text edit per formula. Each symbols list still matches its formula.

## D33. 7.1.3 See-it keeps two examples, labelled "a separate English pair" (2026-12-16)
- **What:** The 7.1.3 See-it figure shows two examples. The second is labelled "a separate English pair", so a student does not take it for the pair the Check uses.
- **Why:** The plan asks for both examples. The label keeps the second pair from being read as the scored pair.
- **Alternatives considered:** Rebuild the attention example on the scored pair, so that one example remains (not done: the plan asks for both).
- **Cost if wrong:** The attention example is rebuilt on the scored pair. That is one figure change.

## D34. "(release notes)" removed from 7.2.1 (2026-12-16)
- **What:** The words "(release notes)" are removed from the 7.2.1 text. The phrase reads as a source line.
- **Why:** No visible text may refer to a source (`CLAUDE.md`, DECISIONS D12). The phrase named a source document, so it breaks that rule.
- **Alternatives considered:** Keep the phrase as a note on where the model facts come from (rejected: it is a source reference).
- **Cost if wrong:** None. This is a text change only.

## D35. `reactOnly` flag replaces label matching for React-only Theory items (2026-12-16)
- **What:** Theory items that were never on the old pages carry `reactOnly: true`. These are the table items, the "Remember" recap and the late additions. `oldTheory` in `js/units/u7/parts.js` drops every such item for the old site. `tests/content/u7-old-theory.test.js` pins the old item count for each subject, and it checks that no `reactOnly` item or table survives the filter.
- **Why:** The flag is explicit in the content, so the old pages keep their fixed item counts without matching items by label. A label edit can no longer change what the old pages show.
- **Alternatives considered:** Match items by label on the old pages. That works until a heading is reworded, and then the old pages change without any test failing.
- **Cost if wrong:** The old pages show more or fewer items than intended until cutover. Each change is one flag on one item.

## D36. Plain and show helpers left duplicated (2026-12-16)
- **What:** The `plain` and `show` number helpers are defined inside each Unit 7 binding and figure file. They are not moved to one shared module.
- **Why:** Moving them touches all eight subjects again. That costs more than the duplication does.
- **Alternatives considered:** Move both helpers into a shared module now. Not done in this pass, because it would need a second review of eight files.
- **Cost if wrong:** A small cleanup later.

## D37. Answer-position runs left (2026-12-16)
- **What:** In the Check sets, the correct answer for Q1 and Q5 is never option A or D. The run of positions was left as written.
- **Why:** Positions already vary from subject to subject, so no single pattern runs through the unit. Moving answers would also shift every index in the "why" lists.
- **Alternatives considered:** Reshuffle the answers for Q1 and Q5. Not done: it needs new "why" indexes and new pins.
- **Cost if wrong:** A careful student may notice a minor position cue.

## D38. Out-of-range distractors kept as forgot-a-step traps (2026-12-16)
- **What:** Two distractors lie outside the valid range on purpose. In 1.1 one option gives a "probability" of 1.1. In 1.5 one option gives 2.75. Both stay.
- **Why:** Each is a trap for a student who skips a step, such as normalising, and lands on an impossible value.
- **Alternatives considered:** Replace them with in-range wrong answers. Not done: each new wrong answer needs its own "why" text, and the forgotten-step trap is lost.
- **Cost if wrong:** Two distractors and their "why" text change.

## D39. Axe target-size after a Check lock judged a transient scroll overlap (2026-12-16)
- **What:** After a Check answer locks, axe reports `target-size` (WCAG 2.5.8) on the 7.1.3 Check at 1280 px and on the 7.1.5 and 7.2.1 Checks at 375 px. The cause is the sticky subject tabs, which cover a control while the page scrolls. The overlap is gone once the control is in view. The browser test scrolls the control into view before axe runs. This is not treated as a defect.
- **Why:** `scroll-padding-top` keeps a focused control clear of the pinned bars. The overlap happens only mid-scroll, and the sticky bar is shared with the other units.
- **Alternatives considered:** Treat it as a defect and change the sticky bar or the Check layout now. Not done: the bar is shared across units, so the change would reach beyond Unit 7.
- **Cost if wrong:** A real overlap on tall, wrapped diagrams could go unseen, because the test checks only after the control is in view.

## D40. App Playwright sweep runs with four workers; a single-worker rerun is the tiebreak (2026-12-16)
- **What:** `playwright.app.config.js` runs the app sweep with 4 workers (`APP_PW_WORKERS`, default 4). Under that load, axe sometimes samples a colour while a transition is still running, so a contrast check can fail on a page that passes alone. When a contrast item fails in the sweep, rerun it with one worker (`--workers=1` or `APP_PW_WORKERS=1`). The single-worker result decides.
- **Why:** The app sweep flagged two dark-theme contrast items, on u1-2-1 and u2-2-1 (Unit 1 and Unit 2 pages, not Unit 7). A dark-theme, 375 px sweep then passed 78 of 78 twice with `--workers=1`, so both items were judged flaky under load.
- **Alternatives considered:** Force `--workers=1` on every run. Not chosen: every run would be slower, and the flake is rare.
- **Cost if wrong:** A real contrast failure could be hidden if the single-worker rerun passes by chance. Repeat the single-worker run before closing an item.

## D41. Wide diagrams scale no lower than FIT_MIN 0.85 (2026-12-17)
- **What:** A Flow or Network wider than its column is scaled down only to `FIT_MIN` (0.85, `app/src/figures/flowGeometry.js`). A scale below that is refused, and the next step applies: the diagram is cut into bands, or it scrolls. A diagram that already fits at a scale of 1 or more is drawn at 1.
- **Why:** At 0.85, 14px text prints at 11.9px and 12px figure text at 10.2px. A smaller scale would take 12px figure text under 10px, which is too small to read comfortably on a laptop or phone.
- **Alternatives considered:** Scale to whatever fits the column. Not chosen: the figure text would fall under 10px on wide diagrams. A lower floor such as 0.75 was not chosen for the same reason.
- **Cost if wrong:** Some wide diagrams wrap or scroll where a smaller scale would have kept them on one screen. This is an accepted trade-off.

## D42. LSTM, GRU and u7-1-5 stay sideways-scroll regions at laptop width (2026-12-17)
- **What:** u3-3-2 (LSTM), u3-3-3 (GRU) and u7-1-5 are not cut into bands at laptop width. They keep their natural size and scroll sideways inside their named region, with the cue text "The diagram scrolls sideways."
- **Why:** Each figure's single canonical shape is the lesson. A band cut would show a different picture of the same cell, so the figure stays whole and the student scrolls it.
- **Alternatives considered:** Wrap them like other diagrams. Not chosen: a cut changes the shape the lesson depends on.
- **Cost if wrong:** At a narrow width the student must scroll to see the whole cell, and the cue text is the only prompt. The cue has not been checked in a browser (DESIGN 11.1).

## D43. Height budget for wrapped diagrams with three or more parallel channels (2026-12-17)
- **What:** A cut is used only when it stays within `WRAP_H_MIN` (1500px, about two laptop screens) or 1.5 times the height of its tallest band, whichever is larger. The limit applies only when the cut has `WRAP_LANES` (3) or more parallel channels. A chain with fewer channels wraps at any height.
- **Why:** A tangled cell diagram wrapped very tall reads worse than the same diagram scrolled. A chain reads like text however tall it is, so a height limit would only refuse it for no reason.
- **Alternatives considered:** One fixed height limit for every cut. Not chosen: it would refuse tall chains. No limit at all. Not chosen: it would wrap tangled diagrams into very tall stacks.
- **Cost if wrong:** Some tangled diagrams scroll instead of wrapping at their natural height.

## D44. No coloured side stripe on figure cards (2026-12-17)
- **What:** A wrapped figure, its scroll cue and its lit edges add no coloured side stripe to the figure card. The card keeps its full 1px border (`.seeit` in `app/src/figures/figures.css`). The lit state is shown by the accent border of the active box and the accent stroke of the active edge, both thicker, and never by a side stripe.
- **Why:** DESIGN 9 rejects coloured side stripes on callouts and cards. A lit state must also not rest on colour alone (DESIGN 7.3).
- **Alternatives considered:** A left accent bar to mark a wrapped figure. Not chosen: it is the pattern DESIGN 9 rejects.
- **Cost if wrong:** A wrapped figure is marked only by its shape and its cue text, which is enough for the design but gives no colour signal.

## D45. useWidth keeps the last non-zero width (2026-12-17)
- **What:** `useWidth` (`app/src/figures/useFit.js`) keeps the last non-zero width when an element reads zero, as a hidden tab panel does, and takes the next non-zero reading.
- **Why:** Without this, a figure in a hidden tab measured zero when its tab was shown again, so it re-wrapped or re-scaled. That re-wrap moved the page, and it was the cause of the scroll jump on Back. The navigation spec (`tests/app-e2e/navigation.spec.js`, "deep links and history") covers Back and forward.
- **Alternatives considered:** Re-measure on every render, or reset to null on a zero read. Not chosen: the figure would then flash at natural size on every tab change.
- **Cost if wrong:** A figure whose column really shrinks to zero keeps its last width until it is next visible. A hidden figure is not drawn, so the stale width is never seen.

## Unit 8 and 9 decisions (React app, 2026-12-17)

These entries record the choices made while migrating Units 8 (Evaluation, Explainability, and Responsible AI) and 9 (Ethics, Safety, and Emerging Trends). The plans are `docs/superpowers/plans/2026-12-16-unit8-migration.md` and `docs/superpowers/plans/2026-12-16-unit9-migration.md`. The rulings (R-U8-1 to R-U8-11 and R-U9-1 to R-U9-13) and the task ledger are in `.superpowers/sdd/2026-12-16-unit8-migration/progress.md` and `.superpowers/sdd/2026-12-16-unit9-migration/progress.md`. The "Cost if wrong" line of each ruling is copied into the entries below.

## D46. Unit 8 and 9 maths in new core files; the old modules become barrels (2026-12-17)
- **What:** Unit 8 maths moved to `js/core/interpretability.js` and Unit 9 maths to `js/core/safety.js`. `js/units/u8/calc.js` and `js/units/u9/compute.js` now re-export the same names with the same signatures, so the old pages keep their imports. `calc.js` keeps `pct`. `safety.js` also adds `groupSizes`, `pooledRate` and `successCurve`. Some `interpretability.js` helpers are exported only for tests, because the old site shares that core file.
- **Why:** This follows the Unit 7 pattern (`js/core/applications.js`, see `docs/PROJECT_FLOW.md`). Bind modules import from core, never from a barrel.
- **Alternatives considered:** Keep the maths in the unit folders. Not chosen: the React app and the old site would then hold two copies.
- **Cost if wrong:** One extra core file per unit (R-U8-1, R-U9-1).

## D47. Units 8 and 9 reuse the `reactOnly` flag and the old-page filters (2026-12-17)
- **What:** New Theory items, the table items and the "Remember" recaps carry `reactOnly: true`. `oldTheory` in `js/units/u8/parts.js` drops them for the old site. Unit 9 re-exports `oldTheory` from `js/units/u7/parts.js`. `oldExam` in `js/units/u9/parts.js` and `kit.js` `examFrom` drop the new exam problems. A `reactOnly` item may use placeholders (`{{key}}`), because the old site never shows it. Only strings that the old pages override or filter need checking for raw braces.
- **Why:** The same flag and filters as Unit 7 (D35). The old pages keep their fixed item counts: Unit 8 theory 6, 8, 7, 8, 8, 8, 6, 8 and Unit 9 theory 5, 8, 5, 8, 4, 5, 7, 5; the exam problem counts also hold.
- **Alternatives considered:** Match items by label, as D35 rejected.
- **Cost if wrong:** Raw braces or extra items on the old site until cutover (R-U8-5, R-U9-6). `tests/content/u8-old-theory.test.js` and `tests/content/u9-old-theory.test.js` pin the counts.

## D48. Two new exam problems on each Important subject (2026-12-17)
- **What:** The Important subjects get two new exam problems each, marked `reactOnly` and worth 10 marks: 8.1.2, 8.1.3, 8.2.1 and 8.3.2 in Unit 8, and 9.1.2 in Unit 9. The other subjects get none. `js/curriculum.js` is not edited.
- **Why:** The rule from Unit 6. The two problems are an explain-and-compute and a theory essay.
- **Alternatives considered:** Add problems to all sixteen subjects, or to none. Not chosen: the plan's rule applies to the Important subjects only.
- **Cost if wrong:** Eight problems to drop or add in Unit 8, and two in Unit 9 (R-U8-2, R-U9-7).

## D49. Multi-line formulas put `\qquad` between lines (2026-12-17)
- **What:** A formula that runs to several lines puts `\qquad` at the end of each line except the last. The new `stackFormula` path (R100) then stacks it. The old site's `stackQquad` in `js/shared/mathtext-core.js` does the same on the old pages. A run-together line with no `\qquad` fails the review.
- **Why:** The old site joins split lines with no break, so a line with no `\qquad` ran together there. The fault was found in review of 8.1.2, 8.1.3, 8.2.3 and 9.1.2.
- **Alternatives considered:** Split every formula into one entry per line. Not chosen: the Theory item would then have more labels than the old page had items.
- **Cost if wrong:** A formula reads as one line on the old site, and the review must catch it again.

## D50. Illustrative inputs are labelled, and 8.2.1 uses a review probability of 0.92 (2026-12-17)
- **What:** Authored inputs (the BLEU and heat sets, the explain set, the scored and per-word data for the figures) live in each text's `data`, labelled illustrative. Every output is computed by `bind` from `js/core`. The review probability in 8.2.1 is 0.92 in the data and in the text, so the two agree.
- **Why:** A figure or calculation can then be checked against its own inputs. The value was unified during the 8.2.1 review.
- **Alternatives considered:** Keep the inputs in the figure files. Not chosen: the text and the figure could drift apart.
- **Cost if wrong:** One number, or a relabelled input (R-U8-3, R-U8-4, R-U9-3).

## D51. Published facts outside the class material are pinned; other claims are hedged or computed (2026-12-17)
- **What:** Named studies and published figures that are not in the class material stay as stated facts. Each is pinned by a guard test. Any other claim is hedged or replaced with a value computed from `js/core`. For Unit 8, the class material covers BLEU, retrieval metrics and a bias note only (R-U8-10).
- **Why:** A pinned fact can be found and changed in one place, and a guard shows when it changes.
- **Alternatives considered:** Drop every published fact. Not chosen: the Unit 8 and 9 teaching depends on some of them.
- **Cost if wrong:** One reworded sentence per claim (R-U8-10, R-U9-9).

## D52. The 9.2.2 Check compute input changed; key 30.7125 (2026-12-17)
- **What:** The compute question in 9.2.2 now uses 3 GPUs, 300 W, 50 hours, a PUE of 1.5 and 455 g CO2 per kWh. The key is 30.7125 (it was 40.5 in the plan). The four options print at four decimal places, so they share one format. The key is computed by `js/core`.
- **Why:** The old input gave a key that did not share the four-decimal format of the other options. The new input is exam-sized.
- **Alternatives considered:** Keep the plan's input and its key of 40.5. Not chosen: the four options then do not share one format.
- **Cost if wrong:** The plan's key value is out of date. This entry is the record of the change.

## D53. The 8.1.2 BLEU formula line is 65 characters (2026-12-17)
- **What:** One formula line in 8.1.2 (the BLEU line) is 65 characters long. It is kept as one line.
- **Why:** The line cannot be split without losing the meaning. It is under the 100-character limit of R100 (`LINE_MAX`).
- **Alternatives considered:** Split the line. Not chosen: the ledger records it as unsplittable without changing the formula.
- **Cost if wrong:** A later check on a 60-character goal would flag this line. That goal is not enforced by a test.

## D54. Symbol overloads kept, and each subject defines its own symbols (2026-12-17)
- **What:** Some symbols mean different things in different subjects: `r` in 8.1.2, 8.2.1 and 8.3.1, and `x_i`, `g`, `n` and `N` across 8.1.x. Each subject defines its own symbols where they appear, in its `symbols` lists and its formulas.
- **Why:** Standard notation differs by source, and the subjects are taught separately.
- **Alternatives considered:** Rename the overloaded symbols. Not done: the ledger accepted the overloads as a mild ambiguity.
- **Cost if wrong:** A mild ambiguity for a student who moves between subjects (R-U8 ledger, T8 and T11b rulings).

## D55. No exam and no Practise for 9.3.x (2026-12-17)
- **What:** Subjects 9.3.1, 9.3.2 and 9.3.3 have no exam problems and no Practise trainer. The other Unit 9 subjects keep their exam problems as planned.
- **Why:** This is the plan's default for Unit 9, and it matches Unit 7. The curriculum is not edited.
- **Alternatives considered:** Write three exam problems for 9.3.x. Not chosen: the plan does not ask for them.
- **Cost if wrong:** Thinner exam preparation for topic 9.3.

## D56. Superscript helper duplicated after a denied shared edit (2026-12-17)
- **What:** The `SUP` superscript helper is defined in `app/src/subjects/u9-2-2.js` and again in `app/src/subjects/u9-3-2.js`. The move into `u9-shared.js` was refused by the permission check. The agent did not work around the refusal.
- **Why:** The helper is small, and both files are in Unit 9 only.
- **Alternatives considered:** Move the helper into `u9-shared.js` by another route. Not done: that would get around a refused edit.
- **Cost if wrong:** The duplicate can drift. It has a latent gap: a negative exponent prints no sign. No Unit 8 or 9 exponent is negative, so no page shows it today. Surfaced to the user.

## D57. CurvePlot: pure label layout and a fixed SVG font (2026-12-17)
- **What:** `CurvePlot` (`app/src/figures/u9/curve-plot.jsx`) computes its label positions in `labelLayout`, a pure exported function. Its text is 12 user units, set by the component's own `--cplot-fs` property (a component property in `curve-plot.css`, not a design token). The font no longer scales with `rem`.
- **Why:** A pure layout can be tested over every case in 9.1.3 and 9.3.2 without a browser. A fixed SVG font keeps the labels the same size inside the viewBox, so the name does not overprint the axis tick.
- **Alternatives considered:** Position labels inside the component and test them only in the browser. Not chosen: a pure function is easier to test over every case.
- **Cost if wrong:** A label can overlap a tick at a narrow width. Tested by geometry, not in every browser.

## D58. One live region per control, and an opt-in `every` option for the pointer suite (2026-12-17)
- **What:** A figure with several controls gives each control its own live region. The shared helper `pointerAnnounceSuite` in `app/src/test/pointerAnnounce.js` takes an option `{ every: true }`. With it, the suite reads and watches every region, not only the first. The Unit 8 figure tests for 8.2.2 and 8.3.2 use it. The default is unchanged.
- **Why:** Each slider needs its own live region, so the suite must watch all of them. The option is opt-in, so no other figure changes.
- **Alternatives considered:** One shared region per figure. Not chosen: the two controls then speak over each other.
- **Cost if wrong:** One change to a shared test helper outside the brief. The full vitest run must stay green (ledger, T10 r1 ruling).

## D59. The shell test is left to the shell session (2026-12-17)
- **What:** `app/src/shell/shell.test.jsx` lines 106, 114 and 144 still use a not-yet-migrated unit as their example. They now fail, because every unit is migrated. The file is not edited. The lines were reported to the user and to the session that owns the shell.
- **Why:** The shell is owned by another session (R-U9-8). Editing it here would overlap that session's work.
- **Alternatives considered:** Rewrite the three tests here. Not done: the file belongs to the shell session.
- **Cost if wrong:** Three failing shell tests until that session updates them. The gate run on 2026-12-17 shows the same three.

## D60. Stub tests moved to migrated ids (2026-12-17)
- **What:** Tests that used Unit 9 or Unit 8 as the unmigrated example were rewritten to need no unmigrated subject. Unit 9 first switched its own tests from `u9` to `u8` ids, and Unit 8 then rewrote them again. Registry delete and restore, a `unitMaps` delete and a stub `freshApp` now stand in for the unmigrated case.
- **Why:** The suite stays green between the two integrations, and no test depends on a unit that no longer lacks a page.
- **Alternatives considered:** Keep one unit unmigrated for the tests. Not chosen: the site has no unmigrated unit now.
- **Cost if wrong:** A second edit pass for each test. The assertions are kept.

## D61. Colour: attention keeps Q, K, V and weight hues; other heat is greyscale (2026-12-17)
- **What:** The concept colours `--c-q`, `--c-k`, `--c-v` and `--c-w` appear only on attention (8.2.2 and the 8.2.1 demo). Other heat maps, such as the OutcomeTable fill, use a greyscale `ink` mix with a printed count. Unit 9 uses no Q, K, V or weight hue, and no red-to-green gate scale.
- **Why:** Concept colours have one meaning site-wide (CLAUDE.md). A hue on a non-attention map would reuse that meaning.
- **Alternatives considered:** A diverging hue scale for the confusion matrix. Not chosen: it would add a colour meaning the site does not have.
- **Cost if wrong:** A colour defect that a reviewer would reject (R-U8-6, R-U9-12).

## D62. Numbering covers Units 1 to 4 and 6 to 9 (2026-12-17)
- **What:** The numbering gate in `app/src/subject/numbering.js` matches `^u([1-46-9])-(\d+)-(\d+)$`. Unit 5 is still unnumbered. Tests N3c (Unit 9 numbered) and N3d (Unit 8 numbered) sit beside N3b (Unit 7 numbered).
- **Why:** Every unit except Unit 5 now has sub-topic numbers. Unit 5 needs its text to have `symbols` fields first.
- **Alternatives considered:** Number Unit 5 now. Not done: its text has no `symbols` fields yet.
- **Cost if wrong:** Unit 5 pages keep their current look until its session widens the gate.

## D63. The See it control bar is sticky only on tall viewports (2026-12-17)
- **What:** The Back, Next, Play, Speed, counter and caption bar (`.seeit-bar`) sticks to the bottom of the viewport inside its card when the viewport is at least 40rem tall (`app/src/figures/figures.css`). Below that height it scrolls with the page. It sits above the figure and below the tabs and the top bar. `SeeIt.jsx` publishes its height as `--seeit-bar-h`, and a scoped `scroll-margin-bottom` on the focusable elements inside the figure uses it, so a focused control and a lit-box reveal are not hidden behind the bar. The page has no global `scroll-padding-bottom`.
- **Why:** With the controls below a tall figure, they sat 900 to 1700px below it, so a student stepping through a diagram had to scroll for every Next. Sticky keeps them in reach. The 40rem floor stops a short screen from losing most of its height to the bar.
- **Alternatives considered:** Controls above the figure. Not chosen: the student would scroll back to the top to step, away from the lit boxes. A global `scroll-padding-bottom` on the page. Not chosen: it would also offset every anchor and focus on the page, not only the figure.
- **Cost if wrong:** The bar covers about 113px of the viewport (137px with a long caption, about 193px at 375 by 667). A figure's lower part is hidden behind it while it is pinned. This is an accepted trade-off.

## D64. The scroll cue sits above the diagram, and the edge fade is drawn outside the scroller (2026-12-17)
- **What:** The "The diagram scrolls sideways." cue (a Network says "The map scrolls sideways.") sits above the canvas at the top right, in `--fs-s` muted ink with an arrow. The right-edge fade is a pseudo-element of the wrapper, in the row beside the scroller, not inside it. It shows while `data-more` is set by `useScrollEnd.js`, and it is hidden at the right end and under forced colours.
- **Why:** A cue above the canvas is seen before the scrollbar is, and a cue below a tall diagram can sit off screen. Overlay scrollbars (0px in headless Chromium) give no signal of their own. A fade drawn inside the scroller would clip the region's focus ring, because the scroller clips its content.
- **Alternatives considered:** A cue below the diagram, as DESIGN 6.6 had it before this pass. Not chosen: on a tall figure it sits below the fold. A fade as a background gradient on the scroller. Not chosen: it is clipped with the focus ring, and it cannot follow the scroll position.
- **Cost if wrong:** Each wide diagram gains one line above it. The fade must match the surface under it (`--fade-bg`: the surface in a Flow, the page background in a Network). Its colour on the light theme and on the unit map is not yet checked in a browser (DESIGN 11.1).

## D65. Arrowheads on one side of one box are 16px apart (2026-12-17)
- **What:** `LAND_STEP` in `app/src/figures/flowGeometry.js` is 16. Arrowheads that land on one side of one box are spread at least 16px apart, in lane order.
- **Why:** At 12px two arrowheads on one side read as one doubled arrow. The spacing has to be wide enough for each arrow to read as its own edge.
- **Alternatives considered:** Keep 12px. Not chosen: it is the doubled-arrow case that the constant's comment records.
- **Cost if wrong:** A crowded side uses more of its length, so its arrowheads reach further along the box. Some test titles still say 12 px (DESIGN 11.1).

## D66. equalLanes levels only boxes within 24px of the tallest (2026-12-17)
- **What:** `EQUAL_SLACK` in `app/src/figures/flowGeometry.js` is 24. Auto-height boxes on one centre line take the height of the tallest box in their cluster when they differ from it by 24px or less. A box more than 24px shorter than the tallest keeps its own height. A box far taller, one that holds a grid, stretches nobody.
- **Why:** Boxes of one row differ by a line or two of text, and they should read as one row. A box that holds a grid is much taller, and levelling its neighbours to it would bloat the whole lane.
- **Alternatives considered:** Level every box in a lane. Not chosen: a grid box would stretch its neighbours. No levelling. Not chosen: boxes of one row would look uneven.
- **Cost if wrong:** A lane can still show two heights when its boxes differ by more than 24px. This is intended.

## D67. Motion allowed again, through LazyMotion in lazy figure chunks (reverses R35) (2026-12-17)
- **What:** `motion` ^15.0.3 is a dependency again. Only `app/src/figures/motion.js` imports it: `LazyMotion` with `domAnimation`, `m` elements, `still` and the `Motion` wrapper. Used so far by the u4-2-5 weight bars and the u4-2-1 and u4-2-2 Blend strips (D79). It animates `transform` and `opacity` only, for one step (`--dur-step`, `--ease-out`). Reduced motion sets duration 0 through `MotionConfig`.
- **Why:** The R35 dev-console warning did not reproduce on motion 15 with React 19.3 (per the foundation session: the dev server logs a reduced-motion notice, production is silent). A bar growing to its weight is a single concept change, which DESIGN 5 allows. The owner approved it in `.claude/plans/subject-visualisation-stack.plan.md` (decision 2).
- **Alternatives considered:** Keep CSS only (R35). Not chosen: the owner approved motion for these strips. Import motion into the entry chunk. Not chosen: every page would pay for it; the bundle guard keeps it out.
- **Cost if wrong:** One more dependency in the figure chunks that use it. If the dev notice blocks work, drop the package and move the two strips back to CSS (R110).

## D68. 3D rejected for the u4-2-1 Blend step (2026-12-17)
- **What:** The u4-2-1 See it Blend step stays a 2D strip (`app/src/figures/u4/u4-2-1-mix.jsx`). The Q, K and V vectors of the worked example are not drawn in 3D.
- **Why:** With d_k = 2 each vector has two numbers. A 3D view would need a third axis the example does not have, so it would show a space the calculation never uses. The Blend step is a sum of weighted rows, which a table and a strip show exactly.
- **Alternatives considered:** `Rotate3D` over the Q, K and V vectors (plan candidate `u4-2-1`). Not chosen: no third dimension to turn into.
- **Cost if wrong:** A larger d_k later could justify a 3D view; it would be a new figure, reviewed on its own.
- **u4-2-2 (D79):** Same rule. The u4-2-2 Blend strip is 2D too, with d_k = 2 again.

## D69. The Blend strip uses hand-rounded weights (2026-12-17)
- **What:** `app/src/subjects/u4-2-1.js` rounds each weight to 4 dp (`roundTo`) before it multiplies the value rows. Each product and the row sums are rounded to 4 dp. The strip and the printed table show these numbers.
- **Why:** The exam hand calculation rounds the weights first. The printed numbers are the ones a student writes (CLAUDE.md, Q1 caveat: hand-rounded 2.3396 against exact 2.3395).
- **Alternatives considered:** Exact weights. Not chosen: the strip would print 2.3395 where the exam scheme gives 2.3396.
- **Cost if wrong:** The printed Blend row can differ from the exact attention output in the last digit. The caveat in CLAUDE.md applies.
- **u4-2-2 (D79):** The u4-2-2 Blend strip uses the same hand-rounded weights for its paper sum (`c.q1OutputHand`). Its exact sum sits beside it and is never fixed to match (D79).

## D70. Canvas and 3D figures load only near the view (2026-12-17)
- **What:** `useNear` (`app/src/figures/canvas/useNear.js`) keeps `KonvaStage` and `SceneCanvas` out until the figure is within 200px of the viewport (an IntersectionObserver `rootMargin`). Focus inside opens it at once. With no IntersectionObserver it opens at once. With `navigator.connection.saveData` it never opens, and the plain twin stays. Until then the plain twin fills the same box, so nothing shifts.
- **Why:** three is about 170 kB gzip (plan, risks), and a subject page can hold a figure far below the fold. saveData is the reader's request to load less.
- **Alternatives considered:** Load on route. Not chosen: a figure far below the fold would still download its chunk on arrival.
- **Cost if wrong:** A figure that scrolls in shows its plain twin until the chunk loads. Tests: `app/src/figures/gate.test.jsx`, `tests/app-e2e/viz-foundation.spec.js` (near gate, saveData).

## D71. One boundary per add-on figure; data errors are never swapped (2026-12-17)
- **What:** Each canvas or 3D figure sits in its own `FigureBoundary`: the u2-5-1 Intuition in the Intuition section, the u3-1-2 loss plot (`where="above"`), and the u4-2-1 and u4-2-5 bar strips. `SwapBoundary` (`app/src/figures/canvas/Swap.jsx`) swaps to the plain twin only on a rendering failure. It rethrows a chunk-load failure and a `FigureDataError` (`app/src/figures/canvas/tokens.js`) to the figure boundary. Props are validated in the parent (`validate()` in `Konva2D.jsx` and `Rotate3D.jsx`), outside every boundary.
- **Why:** A bad number or a missing colour token must show as an authoring error. If it became the plain picture, it would look like a missing WebGL. One failing add-on must not blank its subject page.
- **Alternatives considered:** One boundary per subject. Not chosen: one bad add-on hides the figures beside it.
- **Cost if wrong:** An authoring error shows the figure's error box, not the plain picture. Tests: `app/src/figures/canvas/swap.test.jsx`, `app/src/figures/three/scene.test.jsx`.

## D72. three stays on ^0.182 (2026-12-17)
- **What:** `three` is `^0.182.0` in `package.json`. `@react-three/fiber` 9.8.2 calls `new THREE.Clock()` (its dist build). three 0.183 and later log a Clock deprecation warning with it (`THIRD-PARTY-LICENSES.md`).
- **Why:** The warning would appear in the console of every 3D figure. The pin avoids it until fiber moves to `THREE.Timer`.
- **Alternatives considered:** Accept 0.183 and the warning. Not chosen: a console warning in every 3D view. Use three without fiber. Not chosen: fiber carries the React renderer in use.
- **Cost if wrong:** three misses later fixes until the pin moves. Revert condition: fiber moves to `Timer`, then move to `^0.187` (DESIGN 11.1).

## D73. Konva is imported tree-shaken (2026-12-17)
- **What:** `app/src/figures/canvas/KonvaStage.jsx` is the only importer of konva. It imports `konva/lib/Core.js`, four shapes (Circle, Line, Rect, Text) and `react-konva/lib/ReactKonvaCore`, and nothing else. `tests/scripts/bundle.test.js` fails on any other konva shape, on `filters`, on the full index in dist, and on a drawn tag whose shape is not imported.
- **Why:** The full konva package bundles every shape and filter. The owner added Konva for the live loss plot (plan, decision 6), so the import list is the one place the size is decided.
- **Alternatives considered:** The full package. Not chosen: size. SVG with `d3-shape` only. Not chosen by the owner's decision 6.
- **Cost if wrong:** A figure that needs another shape adds it to `KONVA_SHAPES` in the bundle test and to the import list in one change.

## D74. Every motion element starts still (2026-12-17)
- **What:** Each `m.*` element takes `{...still}` (`initial: false`) from `app/src/figures/motion.js`. The first paint is the end state, and nothing animates on arrival.
- **Why:** DESIGN 5 forbids motion on arrival. motion animates from `initial` on mount unless it is set, and the wrapper cannot default it.
- **Alternatives considered:** Rely on `MotionConfig`. Not chosen: it does not set `initial`.
- **Cost if wrong:** A new `m.*` element without `still` animates on mount. `app/src/figures/motion.test.jsx` (the `still` block) pins the value and the mounted end state.

## D75. Forced colours and no WebGL show the table; a lost context stays plain (2026-12-17)
- **What:** Under forced colours (`useForcedColors`), a canvas or 3D figure shows its plain twin and a note, and draws nothing. With no WebGL2 (`webglOk`), a 3D figure shows its table. A WebGL context lost later swaps to the table for good: there is no restore path and no `preventDefault`. Focus moves to the note if it was inside the figure (`useNoteFocus`). Otherwise the note is spoken.
- **Why:** Forced colours ignore canvas paint, so a drawing would be unreadable. The table already carries every value.
- **Alternatives considered:** Restore the context after loss. Not chosen: no restore path is built or tested.
- **Cost if wrong:** A reader whose GPU context is lost must reload the page to see the drawing again.

## D76. u3-1-2 See it runs 13 steps; the network follows the train arrays (2026-12-17)
- **What:** `seeIt.steps` in `js/units/u3/text/u3-1-2.js` has 13 captions. Steps 1 to 9 are as before. Four repeat steps follow: code steps 9 to 12 (0-based), shown as "Step 10 of 13" to "Step 13 of 13". `data.train.steps` is 4. `bind` gives `train.losses` 0.8571, 0.1567, 0.1130, 0.0924, 0.0793, 0.0700. The loss plot shows at code steps 9 to 12, and the network prints the state after each update from the train arrays.
- **Why:** The student sees the same update repeat and the loss fall by smaller steps, which is the point of caption 13. The old See it stopped after one update.
- **Alternatives considered:** Keep 9 steps. Not chosen: the plot then shows one update.
- **Cost if wrong:** If `data.train.steps` changes, the caption count must change with it. The text file's comment says so, and a test checks the match.

## D77. The loss plot uses a linear axis and prints the value over the big dot (2026-12-17)
- **What:** `app/src/figures/u3/u3-1-2-loss.jsx` plots loss against the update number on a linear y axis from 0 to the largest loss. The large dot is the update just taken, and its 4-dp loss is printed above it. The legend gives the same value. The plot is a `Konva2D` with a plain table as its fallback.
- **Why:** A linear axis shows each drop at its true size, which is what caption 13 says. The printed value is the exact number the student writes.
- **Alternatives considered:** A log axis. Not chosen: it changes how the shrinking drops look, and the caption is about their size.
- **Cost if wrong:** The late, small drops are hard to see on a linear axis. The printed values carry them.

## D78. Unit 3.2.2 See it uses a fixed two-row grid with elbow edges (2026-12-17)
- **What:** `app/src/figures/u3/u3-2-2-see.jsx` lays the figure out on a fixed grid: boxes 152 by 108px, the weight box 190px wide, a 140px column gap and a 60px row gap. The forward steps f1 to f3 sit on the top row, the backward steps b1 to b3 sit on the row below with Loss at the right end, and the shared weight box is centred under b2. Every edge is straight or one `elbow` route, which `flowGeometry.js` draws as one bend between perpendicular sides. The layout is the same at all eight steps.
- **Why:** The earlier layout wrapped in bands at 902 and 988px, with 32 crossings, 12px lanes and chips 15 to 30px from their lines. A fixed grid with no crossings shows the backward sweep the caption describes, and the figure scales to 0.854 at 902px instead of wrapping.
- **Alternatives considered:** Keep the wrapped bands with the R109 spacing and lanes. Not chosen: the 32 crossings and the chips 15 to 30px from their lines remained.
- **Cost if wrong:** The weight box is placed by hand (`x`). It stays centred under b2 only while no forward chip is wider than the column gap (a forward chip is about 88px). A wider chip would move the box off b2. The code comment in `u3-2-2-see.jsx` records this limit. Below 902px the figure scrolls sideways in its named region, as other figures do (6.6).
- **Follow-up (2026-12-17, code review):** The limit above is corrected. The real rule is `labelGap` (chip width plus 24px) against the 132px StageFlow gap, so a forward chip may be at most about 108px, roughly 13 characters. The "88px" figure is the old one. The widest forward chip today is 12 characters, and a 14-character chip would move the weight box off b2. The figure passes `wrap={false}`, so it scrolls below 902px and is not cut into bands. Its tab and edge-list order is Loss, b3, b2, b1 (data-flow order), while the layout comes from `col` and `row`. The headroom is thin: 1056 × 0.85 = 897.6 against 902, so a classic 15px scrollbar at 1280px (about 887px available) makes the figure scroll in its region, which is the documented fallback.

## D79. u4-2-2 Blend strip is a copy of u4-2-1-mix, and it prints two sums (2026-12-17)
- **What:** `app/src/figures/u4/u4-2-2-mix.jsx` and `u4-2-2-mix.css` draw the Blend step of 4.2.2 (exam Q1: Q=[2,1], K=I, V=[[3,2],[1,4]], d_k=2). `u4-2-2-see.jsx` mounts it at step index 4 (step 5, Aggregate) in its own `FigureBoundary`. `app/src/subjects/u4-2-2.js` adds `values.mix` and `values.m.mix`. The table has two foot rows, each labelled: the sum with weights rounded to 4 dp (`c.q1OutputHand`, [2.3396, 2.6604]) and the sum with exact weights (`c.q1OutputExact`, [2.3395, 2.6605]). Key bars draw the exact weights and products. The rounded-sum bar draws the paper numbers. The exact-sum bar draws the exact sum.
- **Why a copy:** `u4-2-1-mix.test.jsx` pins the 4.2.1 markup (one foot row). A shared component would move that pinned DOM. The 4.2.2 table needs the second foot row, so the two shapes differ.
- **Two sums rule:** Both sums are printed and never made equal. The paper sum is the exam's hand value (D69). The exact sum is the unrounded value (CLAUDE.md Q1 caveat). `u4-2-2-mix.test.jsx` pins that they differ at 4 dp (2.3396 against 2.3395) and that no entry differs by more than one unit in the fourth decimal. Do not change either number to match the other.
- **Alternatives considered:** One shared `WeightedMix` with a prop for the foot rows. Not chosen: it moves the pinned 4.2.1 markup. Exact sum only. Not chosen: the exam scheme gives 2.3396, and a student's hand sum would not match. Paper sum only. Not chosen: it hides the exact value the caveat names.
- **Cost if wrong:** Two copies of the strip markup and CSS to keep in step. A style fix to one needs the same fix in the other.

## D80. Work it out gets a question block and step formulas, optional until all subjects have them (2026-12-17)
- **What:** `workItOut.question` (string, at most 70 words, digit rule, placeholders) renders as a block above the step list, outside the `ol`. A step may carry `formula` (bare symbolic TeX, rendered by `Formula`) and `inWords` (at most 25 words), shown between the label and the `calc` strip. Validator: `tests/content/validate.js`. Renderer: `app/src/sections/WorkItOut.jsx`. Proof subject: u4-2-2 (exam Q1).
- **Why:** No subject said what was asked, the rounding order or the format, and steps showed numbers without the rule behind them. See `.claude/plans/work-it-out-question.plan.md` (option A, approved).
- **Flag:** `REQUIRE_QUESTION` in `tests/content/validate.js` is `false`, so the build stays green while the content passes run unit by unit. It flips to `true` when all 94 subjects have a question.
- **Formula shape:** Bare TeX like a Theory formula, not `$...$`. `formula` and `inWords` need each other, like Theory. Reuses `Formula` so the scroll region, speech label and "In words:" line match Theory. The "Where:" symbol list is not shown in a step.
- **Test change:** W5 ("no formula block inside a step") now allows the formula block inside a step that authored one, and nowhere else.
- **Alternatives considered:** A per-unit list of questions (option B), later if wanted. Formula as `$...$` inline: not chosen, it loses display sizing and the scroll region. A new tag style for "Question": not chosen, reuses `check-tag`.
- **Cost if wrong:** About 94 questions and 450 formula lines to author. If the formula line is too heavy in a step, hide it in CSS and keep the data.

## D81. Step formula symbols must be in Theory; step formula borderless; calc strip keeps groups whole (2026-12-17)
- **What:** (1) `validateSubject` checks every symbol of a Work it out step `formula` against the symbols of all Theory `symbols[].sym` entries of the same subject. Parser: `tests/content/tex-symbols.js` (`texSymbols`). Runs only for steps with `formula`, so 93 subjects are unaffected. (2) `.work-body .formula` has no border, fill or radius inside the steps card. (3) `MathText` gets `glue`; `WorkItOut` uses it. `[...]` groups and `= value` become nowrap `.math-glue` spans. `.work-calc` is `overflow-x: auto`. A scrolling strip gets `tabindex=0`, `role=group`, `aria-label` through `useOverflow`.
- **Why:** The steps showed symbols Theory never defined. A formula box over a filled calc strip was a card in a card (DESIGN 9). At 320px `overflow-wrap: anywhere` plus plain spaces split `[0, 1]` and left `= 0.6698` alone on a line.
- **Matching rule:** Key = letter or Greek name, with subscript letters (`d_k` = `d_{k}`; `h_{t-1}` = `h_t`; `a_{12}` = `a`; `d_{\mathrm{model}}` = `d_model`). Dropped: commands, digits, operators, `\mathrm`, `\operatorname`, `\text` words, bold and vec wrappers (`\mathbf`, `\vec`, colour macros `\q`, `\k`, `\v`), superscript marks. Kept: hat, bar, tilde, dot, `\mathcal`, `\mathbb` (they change meaning). Sum limits and exponents are read as symbols (`\sum_j` needs `j`, `e^{s_j}` needs `s_j`). Index letters are not interchangeable: `s_i` and `s_j` are two keys, listed together as `$s_i, s_j$`.
- **Content:** u4-2-2 Theory gained `s_i, s_j` (scores item), `k_j` (scores item), `v_j` and `\sum_j` (output item). Nothing else changed.
- **Alternatives considered:** Treat all index letters as one (looser; hides a real gap). Drop accents so `\hat{y}` = `y` (wrong: prediction is not label). NBSP glue instead of spans (copy gives NBSP, and a wide group would break mid-number, not scroll). Hide the formula instead of removing its border: no, the formula teaches.
- **Cost if wrong:** Authors must list each step symbol in Theory, including index letters under `\sum`. If it is too strict, widen `subKey` in `tex-symbols.js`. The strip may show a vertical scrollbar if a tall KaTeX group overflows: check in a real browser.
- **Follow-up (browser check at 320px):** the first `glue` still left lines starting with `=` and split nested groups. Now `glueRanges` (`MathText.jsx`) is a balanced-bracket scan (outer group up to 64 characters, else its inner groups), and a `= value` span takes the word before `=` and the spaces around it; when maths precedes, `MathText` moves that maths inside the same nowrap span. A break right before a span that starts with a space is allowed in Chrome, and KaTeX ends in a zero-width space, so gluing only `= value` could not work. Touching spans merge. Cost: more calc strips scroll sideways (a long `[a] = [b]` chain no longer wraps).

## D82. Work it out step gets an optional `ask` line (2026-12-17)
- **What:** A step may carry `ask`, a string of at most 25 words (inline maths not counted), placeholders and `$...$` allowed, digit rule via `strayNumbers`, non-empty when present. `WorkItOut.jsx` renders it as `<p class="work-ask">` first in `.work-body`, inside the step `li`, above the label. Validator: `stepAskErrors` in `tests/content/validate.js`. CSS: `.work-ask` in `app/src/subject/subject.css` (`--fs-s`, `--fw-strong`, `--ink-muted`).
- **Why:** Subjects with several parts (u4-4-1 steps 8 to 12, u4-4-2 steps 7 to 9, u4-4-3 steps 7, 9, 10) need a cue for which part a step answers. The `question` block is one block above the list and cannot name each part.
- **Order and counts:** ask, label, formula, calc, why. Listitem count and one `.work-calc` per step are unchanged.
- **Alternatives considered:** A `check-tag` "Part" chip: not chosen, it competes with the number marker and the label. A heading per part (`h3`): not chosen, it adds a heading level inside a list item and breaks the flat step list. Part prompt put in the label: not chosen, labels stay short, and the prompt needs its own maths and fill.
- **Cost if wrong:** One optional field and one CSS rule. Remove the field and the rule; no subject depends on it until the content pass lands.

## D83. Concept maps use 16px lanes and small hops; Flow stays at 12px (2026-12-17)
- **What:** `flowGeometry.js` exports `MAP_PITCH = 16`, passed to `wrapBands` by `Network.jsx` as the lane pitch. `hopsOf` finds, for each edge, the horizontal runs that cross another edge's line, and `hopPath` cuts a hop into each such run: half-width `HOP = 3`, height `BUMP = 4`. Only maps draw hops; a Flow keeps `PITCH = 12` and draws none. A diagonal straight crossing is not hopped. The "Show as list" summary of a map is styled in `figures.css` (`.net-list > summary`, R120). `unitMaps.js` rows for u3 and u6 are tightened, which lowers their heights (R120).
- **Why:** At 12px, two parallel routes in a map read as one doubled line, and some crossings had no hop, so a reader could not tell which line turned. A 16px pitch separates the routes, and a hop of 6px width fits between lanes 16px apart (16 minus the 10px corner radius). A Flow at 13px, 14px or 16px made u6-2-2 scroll at 902px, so a Flow keeps 12px. The row tightening removes empty band areas in the u3 and u6 maps.
- **Measured:** 23 of 26 horizontal crossings hop. Three stay plain, near a corner or an arrowhead: u3 at 902px (u3-4-1 to u3-4-2), and u7 at 902px and 988px (u7-1-1 to u7-2-2). Heights: u3 from 432px to 324px (756px to 540px at 902px); u6 from 540px to 432px (648px to 486px at 902px).
- **Alternatives considered:** Space the maps further but draw no hops (more height at each width, and crossings still look like joins). Draw hops in a Flow too (not chosen: the Flow pitch stays 12px for the scroll reason above, and no Flow needs them yet). Hop diagonal crossings (not chosen: a diagonal is a steep line, and a bump on it reads as a corner). Leave the three plain crossings hopped by hand (not chosen: a hop near a corner or an arrowhead would sit on the bend).
- **Also:** the u1-2-3 dialog keeps three full-wording lines, and only the box bodies are shortened ("generalization -> generalize", "m = 3 (needs > 0)"). Boxes go from 139px to 103px wide (Step 4 is 87px). The change line still wraps in a 160px width.
- **Cost if wrong:** Two constants (`MAP_PITCH`, `HOP`, `BUMP`) and one pass of `hopsOf`. Set `MAP_PITCH` back to 12 to drop the map spacing; remove the hop call in `Network.jsx` to draw the old straight crossings. The browser checks in DESIGN 11.1 are open (DPR 1 and 2, 200% zoom, forced colours, the list summary's focus ring and chevron contrast).


## D84. Legacy cutover: the old site is removed, NotMigrated becomes NotFound, and the kept files stay (2026-12-17)
- **What:** The old plain-JavaScript site is deleted from the working tree: root `index.html`, `css/`, `vite-legacy-plugin.js`, `scripts/serve-static.mjs`, `playwright.config.js`, `js/app.js`, `js/pages/`, `js/modules/`, `tests/e2e/`, `tests/lib/e2e.js`, the 18 files of `js/ui/` except `format.js` and `progress.js`, the per-unit `figures/`, `checks.js`, `kit.js` and `parts.js` folders, the unit barrels `u3/bind.js`, `u3/calc.js`, `u3/maps.js`, `u4/bind.js`, `u7/compute.js`, `u8/calc.js`, `u8/facts/` and `u9/compute.js`, the `js/units/focus/` overview, paper, store, topic-page and kit files, and `app/src/pages/NotMigrated.jsx`. Moved: `js/modules/preprocessing/data.js` and `calc.js` to `js/shared/preprocessing-data.js` and `preprocessing-calc.js`, and `tests/ui/stackqquad.test.js` to `tests/content/stackqquad.test.js`. The `test:e2e` script and the `legacyPlugin` in `vite.config.js` are removed. `yarn build` writes `dist/` with `assets/` and `index.html` only.
- **Why:** All 94 subjects, the Exam focus pages and the mock exam are on the React app. The old site was a second copy to keep in step, and its tests guarded code that no longer runs. The full path list is in `docs/superpowers/plans/cutover-report.md`.
- **NotMigrated becomes NotFound:** A subject with no registry entry, and any id that is not a subject, now renders the existing `NotFound` page ("Page not found", with a link home). The "Open this subject in the current site" link would point at the deleted site, and with no unmigrated subjects left there is nothing for it to show. `shell.test.jsx` and `tests/app-e2e/navigation.spec.js` assert the new behaviour.
- **Kept, and why:** `js/ui/format.js` (about 171 app imports, and `vite.config.js` names its chunk group) and `js/ui/progress.js` (TopicQuiz and the state tests). `js/units/u4/calc.js` (14 app subject and test files), `js/units/focus/compute.js`, `js/focus/`, `js/importance.js`, `js/curriculum.js`, `js/unitMaterials.js`, `js/topicMaterials.js`, `js/units/migrated.js`, `js/shared/*`, `js/core/*` and `js/units/*/text/`, because the app imports them. `app/src/shell/legacy.js` maps old section ids in URLs and is not the old site. `tests/lib/patterns.js` and `tests/lib/reference.js` are used by app and core tests. `scripts/vendor.mjs` and `vendor/` stay, since the postinstall step copies KaTeX and the site never loads a CDN. `playwright.app.config.js` and `playwright.audit.config.js` are app configs.
- **Rewritten tests:** `tests/lib/modules.js` exports `ROOT` only. `tests/core/mockexam.test.js` keeps the `js/core` checks and drops the `js/modules` cases. `ethics` and `lstm` fixtures are inlined. The barrel and re-export identity checks in `applications`, `safety` and `interpretability` are removed, and `applications` keeps a check that its 16 exports are functions. `tests/content/mathtext-core.test.js` gained the `splitMath` and `speakTex` cases that only the deleted `tests/ui/mathtext.test.js` held. `tests/content/wording.test.js` is new and replaces the rendered-text wording check of `tests/e2e/pedagogy.spec.js`. `tests/scripts/imports.test.js` lost its `js/modules` allow-list entry and gained a test that `js/ui` holds only `format.js` and `progress.js`.
- **Alternatives considered:** (1) Keep the old site in `dist/legacy` behind a flag until the user confirms. Not chosen: it is a second build target to keep green, and the cutover was the goal. (2) Move `format.js` and `progress.js` into `app/src/` now. Not chosen: about 171 imports and the chunk group in `vite.config.js` would change in the same step. It can be a later, separate move. (3) Keep `NotMigrated` as a stub. Rejected: dead code with a link to a removed site. (4) Keep the Playwright wording check. Replaced by `wording.test.js`, which reads the source text in Node and needs no browser.
- **Cost if wrong:** The cutover is uncommitted, but every deleted path exists in the last commit (96d02ef). Restore the paths from there. The `NotFound` behaviour is one route in `SubjectRoute.jsx` and `SubjectEntry.jsx`.
- **Open:** A green `yarn test` needs the other session's uncommitted edits to settle; see `cutover-report.md`, "Open item". `TopicQuiz.jsx` still says "Questions for this subject are not on the new site yet." for an absent entry, which is listed in `DESIGN.md` 11.1.

## D85. Concept map hops and list summary: corrections to D83 (2026-12-17)
- **What:** Straight in-band edges hop too, and a hopped straight edge is drawn as a path (`Network.jsx`, `straightPts`). A slanted straight edge does not hop. `stretch()` in `flowGeometry.js` guards the arrowhead end with `HOP + ARROW - 1` (12px), not `HOP + 1`, so u3-3-2 to u3-3-3 can hop: its corridor sits exactly 12px (`LANE_START`) before the target. The cost is that the hop's end touches the arrowhead base by 1px, and the arrow's fill hides it. `rounded()` drops a duplicate consecutive point before it routes, and re-keys that point's hops to the segment kept. The old skip also lost the corner.
- **Why:** A crossing that cannot hop reads as a join, which is the reason D83 added hops. The arrowhead guard and the duplicate point were the two places where a valid hop was dropped.
- **Corrections to D83 (the entry above is not rewritten):** Across the six widths, 24 of 27 horizontal crossings hop, not 23 of 26. The three plain ones are u3-4-1 to u3-4-2 (1.3px from a corner on its last stub), u7-1-1 to u7-2-2 (0.5px from a corner), and u7-1-2 to u7-1-5 (the line slants about 8px from its landing offset, so it has no horizontal run; hopping slanted lines would be a separate change). The u1-2-3 change is a height change: boxes go from 139px to 103px tall, and Step 4 is 87px tall, not wide. The list summary is 44px tall (`--tap`), not 37px.
- **Browser checks:** The new ones (the u3-3-2 to u3-3-3 hop end at 902px and 928px, and the 44px summary's focus ring and chevron states) are in `DESIGN.md` 11.1.

## D86. Concept map arrivals, level edges and chevron: 23 of 23 hops, superseding the plain-crossing counts of D83 and D85 (2026-12-17)
- **What:** `flowGeometry.js` holds the map landing rules, shared by `Network.jsx` and the probes. A mid-band left lane sits `LANE_HOP = 28` off the boxes (maps only). `spreadArrivals` takes an optional `lean`, so arrowhead bases, not only tips, are at least `BASE_AIR = 12` apart. A straight map edge whose ends are within `LEVEL = 10` in height is drawn exactly level. Arrivals on one side are ordered by approach angle. `mapGeometry` and `mapLandOffsets` replace the landing code that sat in `Network.jsx`. The disclosure chevron is an 8px box with `translate(-25%, -25%)` in both states.
- **Why:** On u3 3.4.2, a steep diagonal passing through a horizontal arrowhead's base clustered the arrowheads, so tips alone were not enough. The 3.4.1 to 3.4.2 edge dropped 8px over 585px and read as sloped. A lane under a slanted in-band edge lands below it, so the slanted edge crosses its stem and not its corner. The chevron turns about its ink centre only with a fixed box.
- **Measured:** 23 of 23 horizontal wrap crossings hop across the six widths, and the nearest hop to an arrowhead tip is 28px. The 24 of 27 count in D83, D85 and R120 could not be reproduced. This entry supersedes the "three plain crossings" counts in D83 and D85 (u3-4-1 to u3-4-2, u7-1-1 to u7-2-2 and u7-1-2 to u7-1-5). D83 and D85 are not rewritten. Still exactly three scrollers (u3-3-2, u3-3-3 and u7-1-5), arrival spacing 0, edge-hug 0, and no map in list mode. The 1280px u3 map lane moves 16px on every map that wraps.
- **Alternatives considered:** Hop size 5px wide and 5px high (HOP 5, BUMP 5): tried in a throwaway copy, still 23 of 23 hops, nearest tip distance 28px. Not applied; the owner chooses (open in `DESIGN.md` 11.1). A filled `clip-path` triangle for the chevron fixes the left ink gap exactly, but it breaks forced colours, so it is not used.
- **Cost if wrong:** `LANE_HOP`, `BASE_AIR`, `LEVEL`, `HOP` and `BUMP` are single constants. Setting `LANE_HOP` back to `LANE_START` restores the 12px lane off the boxes. The browser checks are in `DESIGN.md` 11.1 (the u3 map at 1280px and 1366px at 1x and 2x, the chevron, and a pass over the other unit maps at 902px).

## D87. Concept map landing search cleaned up; output unchanged (2026-12-17)

- **What:** `spreadArrivals` (`flowGeometry.js`) now takes a fixed item's slots centre out. Each slot is tested against the lean of the arrival that takes it: bases are at least 12px apart (`BASE_AIR`) and tips at least 16px (`LAND_STEP`). A slot must also diverge from the fixed line going back, so a line from below cannot land above a level edge and cross it. If the strict search finds nothing, it falls back to the `LAND_STEP`-only check. In `mapLandOffsets`, a level edge is released to free (with its lean) when another fixed item on its target side is within `LAND_STEP`. The lean guard is `run === 0 && along === 0`, so only an edge with no direction has no lean. A Flow has no lean, so its result is unchanged.
- **Why:** Arrowheads on a shared side must stay apart by their bases as well as their tips, and a line from below must not land above a level edge and cross it. Without the divergence rule, u7 changed.
- **Measured:** `mapLandOffsets` output is byte-identical for every `unitMaps` at the six widths. The 566 flowGeometry-set tests pass.
- **Cost if wrong:** The fallback and the release rule are the only paths that differ from D86 when a slot is crowded. Revert `spreadArrivals` to the D86 version if a map's arrowheads cluster again.

## D88. Work it out question required in every subject; rendered-word guard (2026-12-17)
- **What:** (1) `REQUIRE_QUESTION` in `tests/content/validate.js` is `true`. `validateSubject` returns "workItOut needs a question" when the field is missing, and the old checks (non-empty string, at most 70 words, digit rule) stay. `schema.test.js` has a question in its good fixture and a case for the missing question. (2) New guard `app/src/subjects/workItOutQuestion.test.js` (vitest): for each of the 94 subjects it loads text and `bind` from the registry, fills `workItOut.question` and every step `ask` with `fill` and `bound.values` (as `WorkItOut.jsx` does), strips `$...$`, and counts words. Question at most 70, ask at most 25.
- **Why:** All 94 subjects have a question (WQ-1 to WQ-8), so the flag has no job. The validator counts the authored text, where `{{vec}}` is one word, and the digit rule forces every number into a placeholder. A placeholder that fills with a vector or matrix therefore hid length: the rule could pass a question that reads as 100 words. This is the placeholder loophole. The guard counts what the student reads.
- **Result:** All 94 questions pass at 70 rendered words. 7 asks do not: u7-1-4 step 7 (30 words), u8-1-1 step 7 (32), u8-2-1 step 8 (28), u8-2-2 steps 5 (30) and 9 (26), u9-1-2 step 7 (26) and u9-2-2 step 7 (26). The limits were not loosened. These 7 first sat on `KNOWN_LONG` in the test, with a test that each entry is still over its limit. Follow-up (2026-12-17): each ask was shortened below 26 filled words by moving its vector, matrix or text values into a given line at the top of the step's calc (the pattern of u9-2-1 step 1) and pointing the ask at it ("listed in this step"); no number was typed. `KNOWN_LONG` is now empty, none remain, and a new long ask still fails.
- **Counting rule:** A word is a run of non-space characters outside `$...$`. A filled vector such as `[1, 0]` counts as two words. An escaped `\$` is dropped first. This is stricter than the authored count and is meant to be.
- **Not changed:** the authored-text limits in `validate.js` stay (they run in Node with no `bind`). Formula and `inWords` stay optional: 502 of 640 steps have them, and no test forces one on a step that computes. A step that only reads givens has none.
- **Alternatives considered:** Fill the text inside `tests/content` (node test): not chosen, `bind` modules import app code and `js/core` through app paths, and the vitest side already loops the registry (`option-length.test.js`). Count a vector placeholder as one word: not chosen, it is the loophole. Loosen the ask limit to 32: not chosen, the limit is the design (R117, R119).
- **Cost if wrong:** One flag and one test file. Set `REQUIRE_QUESTION` back to `false` to make the question optional again; delete the test file to drop the rendered-word guard.
