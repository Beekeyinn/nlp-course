// Three full practice papers: 6 questions, attempt any 5, 50 marks, 90 minutes.

const instructions = [
  "Attempt any five of the six questions; each question carries 10 marks.",
  "Show every step of a calculation; use 3 to 4 decimal places and radians for angles.",
  "State any assumption you make about notation or conventions.",
];

const timePlan = {
  reading: 2,
  perQuestion: 17,
  checking: 3,
  note: "2 minutes choosing five questions, 17 minutes on each, 3 minutes checking.",
};

const paper = (id, title, questionIds) => ({
  id,
  title,
  durationMinutes: 90,
  totalMarks: 50,
  attempt: 5,
  instructions,
  timePlan,
  questions: questionIds,
});

export const papers = [
  paper("fp-1", "Practice paper 1: attention first", [
    "fq-qkv-1",
    "fq-pe-1",
    "fq-mha-1",
    "fq-lstm-1",
    "fq-cos-2",
    "fq-maps-1",
  ]),
  paper("fp-2", "Practice paper 2: decoder and retrieval", [
    "fq-causal-1",
    "fq-cross-1",
    "fq-lstm-2",
    "fq-pe-3",
    "fq-rag-3",
    "fq-bleu-3",
  ]),
  paper("fp-3", "Practice paper 3: masking and evaluation", [
    "fq-mask-1",
    "fq-qkv-2",
    "fq-lstm-3",
    "fq-mha-3",
    "fq-ng-3",
    "fq-expl-1",
  ]),
];

export const paperById = Object.fromEntries(papers.map((p) => [p.id, p]));
