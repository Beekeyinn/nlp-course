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
        "Open-domain QA first retrieves passages from a large collection, then answers from them, which is often the RAG pattern.",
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
      formula: T`\text{span}=\arg\max_{i\le j}\,(s_i+e_j)\qquad N=\dfrac{L\,(L+1)}{2}`,
      inWords: "choose the span whose start token and end token have the best combined score, with the start before the end. A passage of L tokens has L times (L plus 1), divided by 2, legal pairs.",
      symbols: [
        { sym: "$\\text{span}$", means: "the chosen answer span, from token i to token j" },
        { sym: "$s_i$", means: "start score of token i: how strongly the answer is judged to begin there" },
        { sym: "$e_j$", means: "end score of token j: how strongly the answer is judged to end there" },
        { sym: "$i,\\ j$", means: "start and end positions, counted from 0, with i at most j" },
        { sym: "$\\arg\\max$", means: "pick the pair of positions whose sum is largest" },
        { sym: "$L$", means: "the number of tokens in the passage" },
        { sym: "$N$", means: "the number of legal pairs: pairs of start and end positions with the start not after the end" },
      ],
      figure: "A passage with two score rows above its tokens, start scores and end scores, and the best span bracketed with its total.",
      pitfalls: [
        { lead: "A span needs start before end.", text: "Only pairs with start index at most end index are legal. Check the order before taking the best sum." },
      ],
    },
    {
      label: "Scoring an answer",
      points: [
        "Exact match (EM) is 1 only if the predicted string equals a gold answer after normalising the text, for example case and punctuation.",
        "Token F1 gives partial credit for overlapping words.",
        "Gold Mount Everest, prediction Everest: precision 1/1 = 1 and recall 1/2 = 0.5.",
        "F1 = 2 × 1 × 0.5 / 1.5 = 0.6667, while EM = 0.",
      ],
      formula: T`F_1=\dfrac{2PR}{P+R},\qquad P=\dfrac{m}{n_{\text{pred}}},\qquad R=\dfrac{m}{n_{\text{gold}}}`,
      inWords: "compare the words of the predicted answer with the words of the gold answer, rewarding overlap in both directions.",
      symbols: [
        { sym: "$F_1$", means: "token F1: the harmonic mean of precision and recall, from 0 to 1" },
        { sym: "$P$", means: "precision: the share of predicted words that also appear in the gold answer" },
        { sym: "$R$", means: "recall: the share of gold words that the prediction found" },
        { sym: "$m$", means: "number of shared words, each gold word counted once" },
        { sym: "$n_{\\text{pred}},\\ n_{\\text{gold}}$", means: "number of words in the predicted answer and in the gold answer" },
      ],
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
    {
      label: "Three kinds of question answering compared",
      reactOnly: true,
      points: [
        "Each kind of question answering suits different inputs and fails in its own way.",
        "The table sets them side by side; treat it as a guide, since real systems often mix the kinds.",
      ],
      table: {
        caption: "Extractive, generative and open-domain question answering",
        cols: ["Feature", "Extractive QA", "Generative QA", "Open-domain QA"],
        rows: [
          ["Input", "A question and one given passage", "A question, with or without a passage", "A question and a large collection of passages"],
          ["Output", "A span copied from the passage", "A newly written answer", "An answer built from retrieved passages"],
          ["Traceable to the source", "Yes: the span has a position in the passage", "Not by default; citations help", "Yes, if the answer cites the passage it used"],
          ["Usual metric", "Exact match and token F1", "Often a judgement of faithfulness, plus overlap scores", "Retrieval quality plus the answer metric"],
          ["Typical failure", "A wrong span when the passage lacks the answer", "A fluent answer the source does not support", "The retriever returns the wrong passages"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Extractive QA picks a span of the passage; generative QA writes new words.",
        "A span needs its start before its end; the best legal sum wins.",
        "Exact match is strict; token F1 gives partial credit.",
        "Retrieval-augmented QA answers from retrieved passages and should cite them.",
        "Say I do not know when the passage has no answer.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  data: {
    span: { startScore: 3.1, endScore: 2.2 },
    answerMatch: { pred: "Everest", gold: "Mount Everest" },
    // Illustrative inputs (R-U7-3): scores a trained reader might give, not measured. Only the two printed in the text (start of 8849, end of metres) are quoted there.
    qa: {
      label: "Illustrative reader scores for one toy passage",
      question: "How high is the mountain?",
      passage: ["The", "mountain", "is", "8849", "metres", "high"],
      starts: [0.1, 0.2, 0, 3.1, 0.4, 0],
      ends: [0, 0.1, 0, 0.5, 2.2, 0.3],
      // Words the Intuition toggles can add to the prediction, in the order they are joined.
      guessWords: ["highest", "Mount", "Everest", "peak"],
      guessStart: ["Everest"],
    },
    // Compute question input (Check): not the worked example.
    altMatch: { pred: "Bagmati river bank", gold: "Bagmati river" },
    computed: {
      "span.score": "3.1 + 2.2 = 5.3",
      "match.precision": "|{everest}| / |pred| = 1 / 1 = 1",
      "match.recall": "|{everest}| / |gold| = 1 / 2 = 0.5",
      "match.f1": "2 * 1 * 0.5 / (1 + 0.5) = 0.6667",
      "match.em": "'everest' == 'mount everest' is false, EM = 0",
    },
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-1-2.js.
  intuition: {
    text: "A reader gives every passage token a start score and an end score, then keeps the legal pair with the best sum. For the passage {{s.passage}}, start {{s.bestStart}} and end {{s.bestEnd}} give {{n.best.score}}. A separate guess is marked by shared words, after lowercasing and dropping punctuation: the prediction {{s.pred}} against the gold {{s.gold}} shares {{match.common}} word, so token F1 is {{n.match.f1}} while exact match is {{match.em}}.",
    figure: "Two controls. Pick a start token and an end token (two radio groups over the passage tokens, each with its score): the span, its start plus end sum or the words not allowed when the start is after the end, and whether it is the best legal span. Toggle words of a prediction (four checkboxes): token rows for prediction and gold with matched words marked, and precision, recall, F1 and exact match.",
  },
  workItOut: {
    kind: "calc",
    question: T`A reader reads the passage "{{s.passage}}" for the question "{{s.question}}" It gives the start scores {{m.starts}} and the end scores {{m.ends}}, one per token, with positions counted from 0. Find the best legal span (start at or before end), its score, and the number of legal pairs. A second part follows.`,
    steps: [
      {
        label: "Score every token as a start and as an end",
        calc: T`tokens: {{s.passage}}
start scores: {{m.starts}}
end scores: {{m.ends}}`,
        why: "A reader gives each token one number for beginning the answer and one for ending it. These scores are illustrative inputs.",
      },
      {
        label: "Keep only the legal pairs",
        formula: T`i\le j\qquad N=\dfrac{L\,(L+1)}{2}`,
        inWords: "a pair is legal when the start is not after the end; L tokens give L times (L plus 1), divided by 2, such pairs.",
        calc: T`pairs: {{nTokens}} starts × {{nTokens}} ends = {{pairCount}}
legal (start index ≤ end index): {{nTokens}} × ({{nTokens}} + 1) / 2 = {{legalCount}}
not allowed: {{pairCount}} − {{legalCount}} = {{illegalCount}}, for example start index {{best.j}} with end index {{best.i}}`,
        why: "A span reads left to right, so the end cannot come before the start.",
      },
      {
        label: "Add the start and end score of each candidate",
        formula: T`s_i+e_j`,
        inWords: "add the start score of token i to the end score of token j.",
        calc: T`{{pair.a}} to {{pair.a}}: {{n.pair.as}} + {{n.pair.ae}} = {{n.pair.aa}}
{{pair.a}} to {{pair.b}}: {{n.pair.as}} + {{n.pair.be}} = {{n.pair.ab}}
{{pair.b}} to {{pair.b}}: {{n.pair.bs}} + {{n.pair.be}} = {{n.pair.bb}}
{{pair.b}} to {{pair.a}}: not allowed ({{n.pair.bs}} + {{n.pair.ae}} would give {{n.pair.ba}})`,
        why: "Three of the {{legalCount}} legal spans are shown. The reversed pair is skipped, whatever its sum.",
      },
      {
        label: "Take the best legal sum",
        formula: T`\arg\max_{i\le j}\,(s_i+e_j)`,
        inWords: "among the legal pairs, take the one whose start-plus-end sum is largest.",
        calc: T`best span: {{s.bestSpan}}
score: {{n.pair.as}} + {{n.pair.be}} = {{n.best.score}}`,
        why: "The reader answers with the highest-scoring legal span.",
      },
      {
        ask: T`Second part: score the prediction {{s.pred}} against the gold {{s.gold}} after lowercasing: precision, recall, token F1 (four decimals) and exact match.`,
        label: "Normalise the prediction and the gold answer",
        calc: T`prediction: {{s.pred}} → {{s.predNorm}}
gold: {{s.gold}} → {{s.goldNorm}}
shared words: {{match.common}}`,
        why: "Both strings are lowercased and stripped of punctuation before any comparison.",
      },
      {
        label: "Precision, recall and F1",
        formula: T`P=\dfrac{m}{n_{\text{pred}}}\qquad R=\dfrac{m}{n_{\text{gold}}}\qquad F_1=\dfrac{2PR}{P+R}`,
        inWords: "precision and recall divide the shared words by each answer's length; F1 combines them so that a low one pulls it down.",
        calc: T`P = {{match.common}} / {{match.predLen}} = {{n.match.precision}}
R = {{match.common}} / {{match.goldLen}} = {{n.match.recall}}
F1 = 2 × {{n.match.precision}} × {{n.match.recall}} / {{n.sumPR}} = {{n.match.f1}}`,
        why: "Precision asks how much of the prediction is right; recall asks how much of the gold answer was found.",
      },
      {
        label: "Exact match",
        calc: T`compare the whole strings: {{s.predNorm}} against {{s.goldNorm}}
EM = {{match.em}}`,
        why: "Exact match gives 1 only for identical strings, so one missing word scores 0 although F1 still gives credit.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Split the passage {{s.passage}} into {{nTokens}} tokens and read it with the question." },
      { caption: "Score every token as a start: the highest is {{peak.start.token}} with {{n.peak.start.score}}." },
      { caption: "Score every token as an end: the highest is {{peak.end.token}} with {{n.peak.end.score}}." },
      { caption: "Keep the legal pairs, start at or before end: {{legalCount}} of {{pairCount}} remain." },
      { caption: "Add the two scores of each legal pair: the best is {{s.bestSpan}} with {{n.best.score}}." },
      { caption: "A separate guess: normalise the prediction {{s.pred}} and the gold {{s.gold}} into lowercase words." },
      { caption: "Count the words the two answers share: {{match.common}}." },
      { caption: "Precision is {{n.match.precision}}, recall {{n.match.recall}} and F1 {{n.match.f1}}, and exact match is {{match.em}}." },
    ],
  },
  check: [
    {
      q: "The gold answer is {{s.gold}} and the prediction is {{s.pred}}. Exact match gives {{match.em}} but token F1 gives {{n.match.f1}}. Why do the two metrics disagree?",
      options: [
        "Both measure the same overlap, so one of the two numbers must have been miscalculated.",
        "Exact match needs identical whole strings, while F1 credits the shared word.",
        "F1 ignores the gold answer and rewards how fluent the prediction sounds to a reader.",
        "Exact match gives partial credit for each shared word, which F1 never does at all.",
      ],
      answer: 1,
      why: [
        "Not correct: the two metrics are built differently on purpose. Exact match is all or nothing, F1 grows with overlap, so a gap like this is normal.",
        "Correct: the strings differ, so exact match is {{match.em}}. The word {{s.pred}} is shared, giving precision {{n.match.precision}} and recall {{n.match.recall}}, so F1 is {{n.match.f1}}.",
        "Not correct: F1 compares the words of the prediction with the words of the gold answer. It never judges fluency.",
        "Not correct: the roles are swapped. Partial credit for shared words is what F1 adds and exact match refuses.",
      ],
    },
    {
      q: "Start scores: {{pair.a}} {{n.pair.as}}, {{pair.b}} {{n.pair.bs}}. End scores: {{pair.a}} {{n.pair.ae}}, {{pair.b}} {{n.pair.be}}. Among these two tokens, which span does an extractive reader pick, and with what score?",
      options: [
        "Just {{pair.b}}, with a score of {{n.pair.bb}}",
        "Just {{pair.a}}, with a score of {{n.pair.aa}}",
        "{{pair.a}} {{pair.b}}, with a score of {{n.pair.ab}}",
        "{{pair.b}} {{pair.a}}, with a score of {{n.pair.ba}}",
      ],
      answer: 2,
      why: [
        "Not correct: {{pair.b}} alone scores {{n.pair.bs}} + {{n.pair.be}} = {{n.pair.bb}}, below the best legal pair.",
        "Not correct: {{pair.a}} alone scores {{n.pair.as}} + {{n.pair.ae}} = {{n.pair.aa}}. Ending later, at {{pair.b}}, adds more.",
        "Correct: start {{pair.a}} and end {{pair.b}} is legal and scores {{n.pair.as}} + {{n.pair.be}} = {{n.pair.ab}}, the best of the legal pairs.",
        "Not correct: here the start comes after the end, which is not allowed. Its sum would be only {{n.pair.bs}} + {{n.pair.ae}} = {{n.pair.ba}}.",
      ],
    },
    {
      q: "A reader predicts {{input.pred}} and the gold answer is {{input.gold}}. What is the token F1?",
      compute: true,
      options: [
        "Precision alone, the share of predicted words that are right",
        "Recall alone, the share of gold words that were found",
        "The plain average of precision and recall",
        "Twice precision times recall, divided by their sum",
      ],
      answer: 3,
      why: [
        "Not correct: this is precision alone, {{f.alt.precision}} ({{alt.common}} of {{alt.predLen}} predicted words). It ignores how much of the gold answer was found.",
        "Not correct: this is recall alone, {{n.alt.recall}}. Every gold word was found, but the extra predicted word costs nothing in recall.",
        "Not correct: this is the plain average of precision and recall, {{f.alt.mean}}. F1 is lower whenever the two differ.",
        "Correct: {{alt.common}} words are shared, so P = {{alt.common}} / {{alt.predLen}} = {{n.alt.precision}} and R = {{alt.common}} / {{alt.goldLen}} = {{n.alt.recall}}. F1 = 2 × P × R / (P + R) = {{f.alt.f1}}.",
      ],
    },
    {
      q: "A generative reader writes a smooth, confident answer to a question about a passage. Why can the answer still be wrong?",
      options: [
        "Fluency measures natural wording, not whether the passage supports the answer.",
        "A fluent answer is always copied word for word from the passage, so it is right.",
        "Generative readers score spans, and the best span is sometimes not legal.",
        "Fluent answers automatically lower token F1, which is what makes them wrong.",
      ],
      answer: 0,
      why: [
        "Correct: a model can write a natural sentence the source does not support. Judge faithfulness to the passage, and cite where the answer comes from.",
        "Not correct: copying a span is what extractive readers do. A generative reader writes new words, which can drift from the text.",
        "Not correct: span scoring belongs to extractive readers. A generative reader writes its answer word by word.",
        "Not correct: F1 only counts shared words. Fluency does not lower it, and a low score does not by itself show an answer is unsupported.",
      ],
    },
    {
      q: "A question answering system has no way to say I do not know. It is asked something its passage does not answer. What happens?",
      options: [
        "It reports an error and stops, so no answer is ever scored at all.",
        "It still has to answer, so it invents one that sounds plausible.",
        "Every span score falls to zero, so the system abstains by itself.",
        "The retriever removes the question before it reaches the reader.",
      ],
      answer: 1,
      why: [
        "Not correct: a system built to always answer returns something. That answer is then scored, and it is wrong.",
        "Correct: with no abstain option the best-scoring span, or the best-sounding sentence, is returned anyway. Test sets should include unanswerable questions.",
        "Not correct: scores do not fall to zero because an answer is missing. The reader still ranks spans and returns the best one.",
        "Not correct: a retriever fetches passages for a question. It does not delete questions that lack an answer.",
      ],
    },
  ],
};
