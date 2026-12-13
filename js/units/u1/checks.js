// Check questions for Unit 1: text-file choices -> ctx.check specs; computed-numeric questions become live checkers (answers from js/core).
import { dependencyStats } from "../../core/parsing.js";
import { pairCounts, initWords, parseCorpus } from "../../core/preprocessing.js";
import { contextWords, lesk } from "../../core/wsd.js";
import { nounVerbCounts, textStats } from "../../modules/preprocessing/calc.js";
import { subject as parsing } from "./text/u1-3-3.js";
import { subject as ner } from "./text/u1-4-2.js";
import { pipelineFacts } from "./figures/pipeline.js";
import { int } from "./kit.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });

const TAGGED = "She/PRP reads/VBZ long/JJ reports/NNS quickly/RB";
const BPE_CORPUS = "hug*10 pug*5 pun*12 bun*4 hugs*5";
const VIT = { T: 10, N: 3 };

// topic -> { question index: () => checker spec }. Each one replaces a multiple-choice item whose answer is a computed number.
const LIVE = {
  "1.1": {
    4() {
      const f = pipelineFacts();
      const kept = f.kept.map((r) => r.token.toLowerCase());
      return {
        type: "checker",
        label: `${f.sentence} is tokenized, the full stop dropped, then the stop words the, were, than and other removed. How many tokens remain? (1 number)`,
        expected: kept.length,
        steps: [`Count the words: ${int(f.words.length)}.`, `Remove the, were, than, the and other: ${kept.join(", ")} remain.`],
      };
    },
  },
  "1.2": {
    1() {
      const c = pairCounts(initWords(parseCorpus(BPE_CORPUS)));
      return {
        type: "checker",
        label: `A BPE corpus is ${BPE_CORPUS} (word*count, each word ending with the end-of-word marker). Count every neighbouring pair. What are the two largest counts? (2 numbers)`,
        expected: [c[0].count, c[1].count],
        steps: [`Each pair counts once per occurrence, weighted by its word's count. The most frequent is (${c[0].pair.join(", ")}).`, `The runner-up is (${c[1].pair.join(", ")}).`],
      };
    },
    3() {
      const s = textStats("The dog saw the cat and the bird.").words;
      return {
        type: "checker",
        label: `After lower-casing, a text has ${int(s.tokens)} tokens and ${int(s.types)} distinct words. What are its type-token ratio and its number of bigrams? (2 numbers)`,
        expected: [s.types / s.tokens, s.tokens - 1],
        tol: 0.01,
        steps: [`TTR = types / tokens = ${int(s.types)} / ${int(s.tokens)}.`, `n tokens give n − 1 = ${int(s.tokens - 1)} neighbouring pairs.`],
      };
    },
  },
  "1.3": {
    0() {
      const [n, v] = nounVerbCounts(TAGGED);
      return { type: "checker", label: `In ${TAGGED}, how many nouns and verbs are there (tags starting with NN and VB)? (2 numbers: nouns, then verbs)`, expected: [n, v], steps: ["Nouns have tags starting with NN.", "Verbs have tags starting with VB. PRP, JJ and RB are neither."] };
    },
    2() {
      const { T, N } = VIT;
      return {
        type: "checker",
        label: `A sentence has T = ${int(T)} words and the tagger has N = ${int(N)} tags. About how many steps does Viterbi take, and how many paths would brute force check? (2 numbers)`,
        expected: [T * N * N, N ** T],
        steps: [`Viterbi: T × N² = ${int(T)} × ${int(N * N)}.`, `Brute force: $N^{T} = ${int(N)}^{${int(T)}}$.`],
      };
    },
    4() {
      const ex = parsing.data.examples[0];
      const n = ex.tokens.length;
      return {
        type: "checker",
        label: `A dependency parse of a ${int(n)}-word sentence has how many head-to-dependent arcs, not counting the root marker? (1 number)`,
        expected: dependencyStats(ex.dependency, n).arcs,
        steps: ["Every word except the root has exactly one head.", `So there are n − 1 arcs.`],
      };
    },
  },
  "1.4": {
    4() {
      const D = ner.data.lesk;
      const river = D.examples.find((e) => e.id === "exam-river");
      const ctx = contextWords(river.sentence, river.target, D.stopWords);
      const [s1, s2] = D.senses;
      const r = lesk(ctx, D.senses);
      return {
        type: "checker",
        label: `Simplified Lesk: the context words are ${ctx.join(", ")}. Gloss 1 holds ${s1.content.join(", ")}. Gloss 2 holds ${s2.content.join(", ")}. What is the overlap of sense 1, then of sense 2? (2 numbers)`,
        expected: [r.scores[s1.id], r.scores[s2.id]],
        steps: ["Count the context words that also appear in each gloss.", `The larger overlap wins the sense.`],
      };
    },
  },
};

/** Questions of a topic's Check: the text file's choices, with the computed-numeric ones swapped for live checkers. */
export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.() ?? choice(q));
