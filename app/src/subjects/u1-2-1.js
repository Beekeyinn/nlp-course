// 1.2.1 bind(subject) -> values: raw numbers, f 4-dp strings, s display strings, list word arrays; plus compute data.
// Strings sit outside f on purpose (f = all 4-dp). No text import; counts from core + preprocessing calc.
import { bpeTokens, bpeTrain, initWords, isWord, parseCorpus, ruleTokenize, tokenStats, whitespaceTokenize } from "../../../js/core/preprocessing.js";
import { textStats } from "../../../js/modules/preprocessing/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Fixed givens: figures, worked example, exam asks read these.
export const LEVEL_TEXT = "I love NLP.";
export const COUNT_TEXT = "The dog saw the cat and the bird.";
const PRACTICE_TEXT = "The cats were running faster than the other animals.";
// Compute input: differs from worked example.
const ALT_TEXT = "A cat and a dog and a bird.";
// Toy corpus, 6 merges: subword row.
const SUB_CORPUS = "love*6 lover*2 lovely*2 NLP*5 I*8";
const MERGES = bpeTrain(initWords(parseCorpus(SUB_CORPUS)), 6).merges;

/** Max chars in Intuition box: rows stay short. */
export const MAX_LEN = 60;

/** Text cut at 5 levels. Pure: figure + bind share it. */
export function levelsOf(text) {
  const rule = ruleTokenize(text);
  return {
    chars: Array.from(text).filter((c) => c.trim()),
    subword: bpeTokens(rule, MERGES).flat(),
    rule,
    spaces: whitespaceTokenize(text),
    sentences: text.match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [],
  };
}

// Numbers -> 4-dp strings, same shape: fill() prints raw.
// Lower-case, no punctuation: subject convention.
const wordsOf = (t) => ruleTokenize(t).filter(isWord).map((w) => w.toLowerCase());
const grams = (ws, n) => ws.slice(0, Math.max(0, ws.length - n + 1)).map((_, i) => ws.slice(i, i + n).join(" "));
const countOf = (ws, w) => ws.filter((x) => x === w).length;

function statsOf(text) {
  const { words, all } = textStats(text);
  const ws = wordsOf(text);
  return { tokens: words.tokens, types: words.types, bigrams: words.bigrams, trigrams: words.trigrams, ttr: words.ttr, allTokens: all.tokens, the: countOf(ws, "the") };
}

export function bind(subject) {
  if (subject?.id !== "u1-2-1") throw new Error("bind(u1-2-1) needs the u1-2-1 subject");

  const lv = levelsOf(LEVEL_TEXT);
  const count = statsOf(COUNT_TEXT);
  const practice = statsOf(PRACTICE_TEXT);
  const alt = statsOf(ALT_TEXT);
  const countWords = wordsOf(COUNT_TEXT);
  const practiceWords = wordsOf(PRACTICE_TEXT);
  const altNoLower = tokenStats(ruleTokenize(ALT_TEXT), { lowercase: false, dropPunct: true });
  // <s>, </s> around words: n + 1 bigrams.
  const marked = tokenStats(["<s>", ...countWords, "</s>"]);

  // Numbers only: f is built from this.
  const nums = {
    level: { chars: lv.chars.length, subwords: lv.subword.length, rule: lv.rule.length, spaces: lv.spaces.length, sentences: lv.sentences.length },
    hard: { usa: ruleTokenize("U.S.A.").length, dont: ruleTokenize("don't").length, wellKnown: ruleTokenize("well-known").length },
    count: { ...count, inverse: count.tokens / count.types },
    practice,
    marks: { tokens: marked.tokens, bigrams: marked.bigrams },
    alt: {
      tokens: alt.tokens,
      types: alt.types,
      ttr: alt.ttr,
      allTokens: alt.allTokens,
      noLowerTypes: altNoLower.types,
      noLowerTtr: altNoLower.ttr,
      dotTtr: alt.types / alt.allTokens, // mistake: dot in tokens only
      inverse: alt.tokens / alt.types,
    },
    // Exam checker keys, ask order.
    practiceChain: [practice.tokens, practice.types, practice.bigrams, practice.trigrams, practice.ttr],
    dogChain: [count.tokens, count.allTokens, count.types, count.bigrams, count.trigrams, count.ttr],
  };

  // s = display text; list = chips for See figure.
  const s = {
    level: LEVEL_TEXT,
    count: COUNT_TEXT,
    practice: PRACTICE_TEXT,
    countWords: countWords.join(", "),
    practiceWords: practiceWords.join(", "),
    types: [...new Set(countWords)].join(", "),
  };
  const list = {
    count: countWords,
    types: [...new Set(countWords)],
    bigrams: grams(countWords, 2),
    trigrams: grams(countWords, 3),
  };

  // Right + 3 mistakes, ascending. Text why[] order: dot-as-token, right, no lower-case, inverted.
  const options = [nums.alt.dotTtr, nums.alt.ttr, nums.alt.noLowerTtr, nums.alt.inverse].sort((a, b) => a - b);

  return { values: { ...nums, s, list, f: fmtTree(nums, { plainIntegers: false }) }, compute: { input: { sentence: ALT_TEXT }, options, labels: { sentence: "text" } } };
}
