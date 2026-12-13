// 7.1.2 Question answering. Theory and pitfalls depth. Numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u7-1-2",
  title: "Question answering",
  theory: [
    {
      label: "Three kinds of question answering",
      points: [
        "Extractive QA finds the answer as a span of a given passage.",
        "Generative QA writes the answer in new words.",
        "Open-domain QA first retrieves passages from a large collection, then answers from them, which is the RAG pattern.",
        "Extractive answers can always be traced to the text; generative answers can drift from it.",
      ],
      figure: "Three paths from a question: to a highlighted span in a passage, to a freshly written sentence, and to a retriever followed by a reader.",
    },
    {
      label: "Extractive QA scores spans",
      points: [
        "A model reads question and passage together and scores each token as a possible start and end.",
        "The answer is the span with the best sum of start and end score.",
        "In The mountain is 8849 metres high, token 8849 has start score 3.1 and metres has end score 2.2.",
        "The span 8849 metres scores 3.1 + 2.2 = 5.3.",
      ],
      formula: T`\hat{a}=\arg\max_{i\le j}\ \big(s_i^{\text{start}}+s_j^{\text{end}}\big)`,
      inWords: "choose the span whose start token and end token have the best combined score, with the start before the end.",
      figure: "A passage with two score rows above its tokens, start scores and end scores, and the best span bracketed with its total.",
      pitfalls: [
        { lead: "A span needs start before end.", text: "Only pairs with start index at most end index are legal. Check the order before taking the best sum." },
      ],
    },
    {
      label: "Scoring an answer",
      points: [
        "Exact match (EM) is 1 only if the predicted string equals a gold answer after normalising case and punctuation.",
        "Token F1 gives partial credit for overlapping words.",
        "Gold Mount Everest, prediction Everest: precision 1/1 = 1 and recall 1/2 = 0.5.",
        "F1 = 2 × 1 × 0.5 / 1.5 = 0.6667, while EM = 0.",
      ],
      formula: T`F_1=\dfrac{2PR}{P+R},\quad P=\dfrac{|\text{pred}\cap\text{gold}|}{|\text{pred}|},\quad R=\dfrac{|\text{pred}\cap\text{gold}|}{|\text{gold}|}`,
      inWords: "compare the words of the predicted answer with the words of the gold answer, rewarding overlap in both directions.",
      figure: "Two token rows, prediction and gold, with the shared word linked; P, R and F1 shown below and the EM flag at 0.",
      pitfalls: [
        { lead: "EM is strict.", text: "Everest and Mount Everest are both right in practice but EM scores the first 0. Report token F1 as well." },
      ],
    },
    {
      label: "Answering from retrieved context",
      points: [
        "Retrieval-augmented QA fetches passages and instructs the model to answer only from them.",
        "This reduces made-up facts but cannot guarantee truth if retrieval returns poor or wrong sources.",
        "Add citations so readers can check the answer.",
        "Let the system say I do not know when the context has no answer.",
      ],
      figure: "A question, a retriever returning three passages, a reader producing an answer with a citation marker, and an abstain branch.",
      pitfalls: [
        { lead: "Unanswerable questions exist.", text: "A system with no abstain option must invent an answer. Include such questions in the test set." },
      ],
    },
    {
      label: "Why QA is hard",
      points: [
        "Questions may need several passages, arithmetic, or facts that changed since training.",
        "Unanswerable questions need a refusal, not a guess.",
        "Fluent answers can still be wrong, so evaluate on held-out questions with gold answers.",
        "Check faithfulness to the source (see hallucination in Unit 9).",
      ],
      figure: "Four hard cases as cards: multi-hop, numeric, outdated, unanswerable, each with the safe behaviour beneath it.",
      pitfalls: [
        { lead: "A fluent answer may be unsupported.", text: "Judge faithfulness to the passage, not only how natural the sentence sounds." },
      ],
    },
  ],
  data: {
    span: { startScore: 3.1, endScore: 2.2 },
    answerMatch: { pred: "Everest", gold: "Mount Everest" },
    computed: {
      "span.score": "3.1 + 2.2 = 5.3",
      "match.precision": "|{everest}| / |pred| = 1 / 1 = 1",
      "match.recall": "|{everest}| / |gold| = 1 / 2 = 0.5",
      "match.f1": "2 * 1 * 0.5 / (1 + 0.5) = 0.6667",
      "match.em": "'everest' == 'mount everest' is false, EM = 0",
    },
  },
};
