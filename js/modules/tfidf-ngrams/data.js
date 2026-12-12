// Corpora and exam givens. Plain data, Node-safe. Wording and numbers follow notes/problem-bank.md.

// Embeddings_Fundamentals of NLP.pdf pp.23-26: IDF(cat) = 0.2218, IDF(the) = 0.0969 (log base 10).
export const LECTURER_DOCS = ["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."];

// Word Embeddings in NLP.pdf pp.6-8 (same output reprinted on Embeddings_Fundamentals p.28).
export const SLIDE28_DOCS = ["The quick brown fox jumps over the lazy dog.", "A journey of a thousand miles begins with a single step."];

// 2_exercises.pdf Ex 7.
export const EX7_DOCS = ["I like NLP", "I like AI", "AI is amazing"];

// 2_exercises.pdf Ex 11 (bigram counts I->like 3, like->coffee 2, ...).
export const EX11_SENTS = ["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"];

// 2_exercises.pdf Ex 6.
export const EX6_SENTS = ["I like NLP", "I like Python", "I like coffee", "I love NLP"];

// 2_exercises.pdf Ex 10.
export const EX10_SENTS = ["I love NLP", "I love AI", "AI loves Python", "Python loves data"];

export const DOC_PRESETS = [
  { id: "lecturer", label: "Lecturer's 5 documents", docs: LECTURER_DOCS, variant: "lecturer", query: "cat playful" },
  { id: "ex7", label: "Exercise 7 (I like NLP)", docs: EX7_DOCS, variant: "lecturer", query: "AI amazing" },
  { id: "slide28", label: "Slide p.28, scikit-learn output", docs: SLIDE28_DOCS, variant: "sklearn", query: "quick fox" },
];

export const SENT_PRESETS = [
  { id: "ex11", label: "Exercise 11 corpus", sents: EX11_SENTS, test: "You love NLP", ctx: "like" },
  { id: "ex6", label: "Exercise 6 corpus", sents: EX6_SENTS, test: "I love coffee", ctx: "like" },
  { id: "ex10", label: "Exercise 10 corpus", sents: EX10_SENTS, test: "I love Python", ctx: "love" },
];

// Exam-style items (sample exam wording and numeric scale). Used by problems.js and trainer.js.
export const EXAM_TFIDF = { docs: EX7_DOCS };
export const EXAM_PP = { sents: ["I like NLP", "I like AI", "I love NLP"], test: "I like NLP", boundary: true };
