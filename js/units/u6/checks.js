// Check questions for Unit 6: text-file choices -> ctx.check specs; computed-numeric questions become live checkers (answers from js/core).
import { chunkCount, mrr, ndcgAt } from "../../core/rag.js";
import { labUsable, majorityVote, promptTokens, tempSoftmax } from "../../core/genai.js";
import { cosine } from "../../core/tfidf.js";
import { grp } from "./kit.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });

// topic -> { question index: () => checker spec }. Each replaces a multiple-choice item whose answer is a computed number.
const LIVE = {
  "6.1": {
    0() {
      const p = tempSoftmax([2.0, 1.0, 0.1], 0.5);
      return {
        type: "checker",
        label: "Logits are [2.0, 1.0, 0.1]. At temperature T = 1 the top token has probability 0.6590. What is it at T = 0.5? (1 number, 4 decimals)",
        expected: p[0],
        steps: ["Divide the logits by T: [4.0, 2.0, 0.2].", `Softmax: ${p.map((x) => x.toFixed(4)).join(", ")}. The top token is the first.`],
      };
    },
    1() {
      const t = { instructions: 30, example: 25, query: 20 };
      const [zero, few] = [promptTokens(t, 0), promptTokens(t, 4)];
      return {
        type: "checker",
        label: "A prompt has 30 instruction tokens, 4 examples of 25 tokens each and a 20-token query. How many tokens is it, and how many times longer than the zero-shot prompt (30 + 20)? (2 numbers)",
        expected: [few, few / zero],
        steps: [`30 + 4 × 25 + 20 = ${grp(few)} tokens.`, `Zero-shot is ${grp(zero)} tokens, so the ratio is ${grp(few)} / ${grp(zero)} = ${few / zero}.`],
      };
    },
    3() {
      const r = labUsable({ perBatch: 18, batches: 7, failed: 12 });
      return {
        type: "checker",
        label: "A lab runs 7 batches of 18 samples and 12 samples fail quality control. A chain-of-thought answer computes 18 × 7 and then subtracts the failures. What is the final answer? (1 number)",
        expected: r.usable,
        steps: [`18 × 7 = ${grp(r.total)}.`, `${grp(r.total)} − 12 = ${grp(r.usable)}.`],
      };
    },
    4() {
      const answers = [114, 114, 126, 114, 112];
      const v = majorityVote(answers);
      return {
        type: "checker",
        label: "Five sampled reasoning chains end with 114, 114, 126, 114 and 112. What answer does self-consistency return, and with what share of the votes? (2 numbers, the share as a decimal)",
        expected: [v.winner, v.share],
        steps: [`Count the votes: ${v.tally.map((t) => `${t.answer} has ${t.votes}`).join(", ")}.`, `The winner is ${v.winner}, with ${v.votes} / ${answers.length} = ${v.share}.`],
      };
    },
  },
  "6.2": {
    0() {
      const c = cosine([1, 1], [2, 1]);
      return {
        type: "checker",
        label: "A query vector is q = [1, 1] and a chunk vector is c = [2, 1]. What is the cosine similarity? (1 number, 4 decimals)",
        expected: c,
        steps: ["q·c = 1 × 2 + 1 × 1 = 3.", "|q| = √2 = 1.4142 and |c| = √5 = 2.2361.", `cos = 3 / (1.4142 × 2.2361) = ${c.toFixed(4)}.`],
      };
    },
    2() {
      const n = chunkCount(1000, 200, 50);
      return {
        type: "checker",
        label: "A 1,000-word document is cut into chunks of 200 words with an overlap of 50. How many chunks result? (1 number)",
        expected: n,
        steps: ["The stride is 200 − 50 = 150.", `chunks = 1 + ceil((1000 − 200) / 150) = 1 + ceil(5.33) = ${n}.`],
      };
    },
    3() {
      const m = mrr([1, 2, 4]);
      return {
        type: "checker",
        label: "For three queries the first relevant chunk appears at ranks 1, 2 and 4. What is the MRR? (1 number, 4 decimals)",
        expected: m,
        steps: ["Reciprocal ranks: 1, 0.5, 0.25.", `Mean: 1.75 / 3 = ${m.toFixed(4)}.`],
      };
    },
    5() {
      const n = ndcgAt([3, 0, 2, 1], 4);
      return {
        type: "checker",
        label: "Grades of the top four results are [3, 0, 2, 1]; DCG@4 = 8.9307 and the ideal order gives IDCG@4 = 9.3928. What is nDCG@4? (1 number, 4 decimals)",
        expected: n,
        steps: ["nDCG = DCG / IDCG.", `8.9307 / 9.3928 = ${n.toFixed(4)}.`],
      };
    },
  },
  "6.3": {
    1() {
      const scores = [1.0, 0.75, 0];
      const ok = scores.filter((s) => s >= 0.6).length;
      return {
        type: "checker",
        label: "A three-sentence answer has support scores 1.0, 0.75 and 0 against the evidence, with a threshold of 0.6. What fraction of sentences is supported? (1 number, 4 decimals)",
        expected: ok / scores.length,
        steps: [`Scores at or above 0.6: ${ok} of ${scores.length}.`, `Fraction = ${ok} / ${scores.length} = ${(ok / scores.length).toFixed(4)}.`],
      };
    },
  },
};

export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.() ?? choice(q));
