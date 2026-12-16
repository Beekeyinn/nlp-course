// 1.1.2 bind: raw ints top level, numbers from core. No decimals, so no values.f.
// Strings = display text (values.s.*, compute.input.sentence); tests skip them.
import { isWord, lemmatize, pipelineRun, ruleTokenize } from "../../../js/core/preprocessing.js";
import { DEFAULT_SENTENCE } from "../../../js/modules/preprocessing/data.js";

// List copied from the old pipeline figure (DOM-tied file, cannot be imported).
export const STOP_WORDS = ["a", "an", "and", "are", "be", "in", "is", "of", "on", "other", "than", "the", "to", "was", "were"];
const NEGATIONS = ["not", "no"];
export const NEGATED = "The movie is not good";

// Compute-question input: not the worked sentence, so the answer cannot be recalled.
const ALT = { sentence: "The old dogs were chasing the other cats quickly." };

/** Intuition-figure model: switch each step on or off; a token carries the step that removed it. */
export function normalise(text, { lower = false, dropDot = false, stop = false, notStop = false } = {}) {
  const list = new Set(notStop ? [...STOP_WORDS, ...NEGATIONS] : STOP_WORDS);
  const tokens = ruleTokenize(text).map((raw) => ({
    raw,
    shown: lower ? raw.toLowerCase() : raw,
    gone: dropDot && !isWord(raw) ? "punctuation" : stop && list.has(raw.toLowerCase()) ? "stop word" : null,
  }));
  const left = tokens.filter((t) => !t.gone);
  return { tokens, left, distinct: new Set(left.map((t) => t.shown)).size };
}

const join = (xs) => xs.join(", ");

export function bind() {
  const stop = new Set(STOP_WORDS);
  const low = (r) => r.token.toLowerCase();

  const run = pipelineRun(DEFAULT_SENTENCE);
  const words = run.rows.filter((r) => r.word);
  const found = words.filter((r) => stop.has(low(r)));
  const keptRows = words.filter((r) => !stop.has(low(r)));
  const stopTypes = new Set(found.map(low));
  const row = (w) => run.rows.find((r) => r.token === w);

  const neg = normalise(NEGATED, { lower: true, dropDot: true, stop: true, notStop: true });

  // Same steps as the worked sentence, on the compute input.
  const altRun = pipelineRun(ALT.sentence);
  const altWords = altRun.rows.filter((r) => r.word);
  const altFound = altWords.filter((r) => stop.has(low(r)));
  const altLeft = normalise(ALT.sentence, { lower: true, dropDot: true, stop: true }).left.length;
  const alt = {
    words: altWords.length,
    removed: altFound.length,
    right: altLeft,
    // Mistakes: remove each stop word once; count distinct words; count every token.
    once: altWords.length - new Set(altFound.map(low)).size,
    types: altRun.types,
    tokens: altRun.tokens,
  };

  const values = {
    chars: run.chars,
    tokens: run.tokens,
    words: words.length,
    punct: run.tokens - words.length,
    types: run.types,
    kept: keptRows.length,
    removed: found.length,
    onceLeft: words.length - stopTypes.size, // mistake: each stop word removed once
    tokensLower: ruleTokenize(DEFAULT_SENTENCE.toLowerCase()).length,
    alt,
    s: {
      sentence: DEFAULT_SENTENCE,
      stopFound: join(found.map(low)),
      stopTypes: join([...stopTypes]),
      kept: join(keptRows.map((r) => r.token)),
      stems: join(keptRows.map((r) => r.stem)),
      lemmas: join(keptRows.map((r) => r.lemma)),
      tagsKept: join(keptRows.map((r) => `${r.token}/${r.tag}`)),
      tagCats: row("cats").tag,
      tagRunning: row("running").tag,
      lemVerb: lemmatize("running", "v").lemma,
      lemNoun: lemmatize("running", "n").lemma,
      tokens: run.rows.map((r) => r.token).join(" | "),
      // One string per cell for the See-it boxes: tokens, then word -> stem, token/tag and word -> lemma pairs.
      tokenCells: run.rows.map((r) => r.token),
      stemCells: words.map((r) => `${r.token} → ${r.stem}`),
      tagCells: run.rows.map((r) => `${r.token}/${r.tag}`),
      lemmaCells: words.map((r) => `${r.token} → ${r.lemma}`),
      stemPairs: join(words.map((r) => `${r.token} → ${r.stem}`)),
      tags: join(run.rows.map((r) => `${r.token}/${r.tag}`)),
      lemmaPairs: join(words.map((r) => `${r.token} → ${r.lemma}`)),
      negSentence: NEGATED,
      negKept: neg.left.map((t) => t.shown).join(" "),
    },
  };

  // Order matches the text's why[]: right, remove once, distinct words, every token. Ascending for this input.
  return { values, compute: { input: { ...ALT }, options: [alt.right, alt.once, alt.types, alt.tokens], labels: { sentence: "sentence" } } };
}
