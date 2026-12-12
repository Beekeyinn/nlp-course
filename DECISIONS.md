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
