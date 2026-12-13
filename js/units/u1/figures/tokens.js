// 1.2.1 figure states and Step data: levels of tokens, counts, types, n-grams, TTR. Numbers come from js/core.
import { bpeTokens, bpeTrain, initWords, isWord, parseCorpus, ruleTokenize, tokenStats, whitespaceTokenize } from "../../../core/preprocessing.js";
import { fmt } from "../../../ui/format.js";
import { textStats } from "../../../modules/preprocessing/calc.js";
import { rowsFigure } from "./rows.js";

export const LEVEL_TEXT = "I love NLP.";
export const COUNT_TEXT = "The dog saw the cat and the bird.";
export const HARD = ["don't", "well-known", "U.S.A.", "ram@ku.edu"];
const SUB_CORPUS = "love*6 lover*2 lovely*2 NLP*5 I*8";
const SIZE_CORPUS = "low*5 lower*2 newest*6 widest*3";
const TWO = "I love NLP. NLP loves me.";
const int = (x) => fmt(x, 0);

const lowerWords = (text) => ruleTokenize(text).filter(isWord).map((w) => w.toLowerCase());
const grams = (ws, n) => ws.slice(0, Math.max(0, ws.length - n + 1)).map((_, i) => ws.slice(i, i + n).join(" "));

/** Numbers that beat text and pitfalls quote. */
export function tokenFacts() {
  const ws = whitespaceTokenize(LEVEL_TEXT);
  const rule = ruleTokenize(LEVEL_TEXT);
  const s = textStats(COUNT_TEXT);
  const practice = textStats("The cats were running faster than the other animals.");
  return {
    ws: ws.length,
    rule: rule.length,
    usa: ruleTokenize("U.S.A.").length,
    stats: s.words,
    practice,
    types: [...new Set(lowerWords(COUNT_TEXT))],
  };
}

function sizes() {
  const corpus = parseCorpus(SIZE_CORPUS);
  const total = (f) => corpus.reduce((a, w) => a + w.count * f(w), 0);
  const sub = bpeTrain(initWords(corpus), 10);
  return {
    vocab: [corpus.length, sub.vocabSize, new Set(corpus.flatMap((w) => Array.from(w.word))).size],
    length: [total(() => 1), sub.words.reduce((a, w) => a + w.count * w.symbols.length, 0), total((w) => Array.from(w.word).length)],
  };
}

export function tokenStates() {
  const merges = bpeTrain(initWords(parseCorpus(SUB_CORPUS)), 6).merges;
  const chars = Array.from(LEVEL_TEXT).filter((c) => c.trim());
  const rule = ruleTokenize(LEVEL_TEXT);
  const ws = whitespaceTokenize(LEVEL_TEXT);
  const sub = bpeTokens(rule, merges).flat();
  const sent = (t) => ({ t, cls: "is-on" });
  const sentences = LEVEL_TEXT.match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? []; // count shown in the label is this one
  const st = textStats(COUNT_TEXT).words;
  const words = lowerWords(COUNT_TEXT);
  const types = [...new Set(words)];
  const sz = sizes();
  const bars = (vals, max) => ["word", "subword", "character"].map((label, i) => ({ label, value: vals[i], max, text: int(vals[i]), fmt: int }));
  const two = [["Whitespace", tokenStats(whitespaceTokenize(TWO))], ["Rule-based, punctuation dropped", tokenStats(ruleTokenize(TWO), { dropPunct: true })]];
  return [
    {
      legend: [{ t: "subword piece", cls: "is-sub" }],
      rows: [
        { label: `Character (${chars.length})`, chips: chars.map(sent), fx: "split" },
        { label: `Subword (${sub.length})`, chips: sub.map((t) => ({ t, cls: "is-sub" })), hint: "</w> marks the end of a word.", fx: "split" },
        { label: `Word (${rule.length})`, chips: rule.map(sent), fx: "split" },
        { label: `Sentence (${sentences.length})`, chips: sentences.map(sent) },
      ],
      note: "The same text cut at four levels.",
    },
    {
      legend: [{ t: "punctuation split off as its own token", cls: "is-new" }],
      rows: [
        { label: `Whitespace (${ws.length})`, chips: ws.map(sent), fx: "split" },
        { label: `Rule-based (${rule.length})`, chips: rule.map((t) => ({ t, cls: isWord(t) ? "is-on" : "is-new" })), fx: "split" },
      ],
      note: "The dot stays glued to NLP in the first row and is its own token in the second.",
    },
    { rows: HARD.map((w) => ({ label: w, chips: ruleTokenize(w).map(sent), hint: `${ruleTokenize(w).length} token${ruleTokenize(w).length === 1 ? "" : "s"} by the rule tokenizer` })), note: "Each string cut by the rule tokenizer." },
    {
      legend: [{ t: "distinct word (type)", cls: "is-win" }, { t: "n-gram", cls: "is-sub" }],
      rows: [
        { label: `Tokens (${st.tokens})`, chips: words.map(sent), fx: "split" },
        { label: `Types (${st.types})`, chips: types.map((t) => ({ t, cls: "is-win" })) },
        { label: `Bigrams, n − 1 (${st.bigrams})`, chips: grams(words, 2).map((t) => ({ t, cls: "is-sub" })) },
        { label: `Trigrams, n − 2 (${st.trigrams})`, chips: grams(words, 3).map((t) => ({ t, cls: "is-sub" })) },
      ],
    },
    {
      rows: [
        { label: `Types (${st.types})`, chips: types.map((t) => ({ t, cls: "is-win" })) },
        { label: "Types over tokens", bars: [{ label: "TTR", value: st.types, max: st.tokens, text: `${st.types} / ${st.tokens} = ${fmt(st.ttr, 2)}` }] },
      ],
    },
    {
      rows: [
        { label: "Vocabulary size", bars: bars(sz.vocab, Math.max(...sz.vocab)) },
        { label: "Sequence length for the whole corpus", bars: bars(sz.length, Math.max(...sz.length)) },
      ],
      note: "Vocabulary size and sequence length for each unit.",
    },
    {
      rows: [
        { label: TWO, table: { caption: "What the tokenizer choice does downstream", head: ["Tokenizer", "tokens (counts)", "bigrams (n-grams)", "types (embedding rows)"], rows: two.map(([n, s]) => [n, int(s.tokens), int(s.bigrams), int(s.types)]) } },
      ],
      note: "NLP. and NLP are two types under whitespace splitting.",
    },
  ];
}

export const tokenFigure = rowsFigure(() => tokenStates());

/** Stepper steps for the Step part: count the sentence's tokens, types, n-grams and ratio. */
export function tokenSteps() {
  const words = lowerWords(COUNT_TEXT);
  const types = [...new Set(words)];
  const st = textStats(COUNT_TEXT).words;
  // id = the word: tokens, then types, move to their place, so "the" three times becomes one chip that stays
  const uniq = (xs) => xs.map((t, i) => ({ t, id: xs.indexOf(t) === i ? t : `${t}#${i}` }));
  const chips = (xs, cls = "is-on") => uniq(xs).map(({ t, id }) => ({ t, id, cls }));
  return [
    { label: "Tokens", caption: `Cut into words and leave out punctuation: ${st.tokens} tokens.`, latex: String.raw`n=${st.tokens}`, values: { tokens: int(st.tokens) }, highlight: "tokens", rows: [{ label: COUNT_TEXT, chips: chips(words) }] },
    { label: "Types", caption: `Lower-case, then count different words: ${st.types}.`, latex: String.raw`\#\text{types}=${st.types}`, values: { tokens: int(st.tokens), types: int(st.types) }, highlight: "types", rows: [{ label: "Distinct words", chips: chips(types, "is-win") }] },
    { label: "Bigrams", caption: `${st.tokens} tokens give n − 1 = ${st.bigrams} neighbouring pairs.`, latex: String.raw`n-1=${st.tokens}-1=${st.bigrams}`, values: { bigrams: int(st.bigrams) }, highlight: "bigrams", rows: [{ label: "Pairs", chips: chips(grams(words, 2), "is-sub") }] },
    { label: "Trigrams", caption: `${st.tokens} tokens give n − 2 = ${st.trigrams} triples.`, latex: String.raw`n-2=${st.tokens}-2=${st.trigrams}`, values: { trigrams: int(st.trigrams) }, highlight: "trigrams", rows: [{ label: "Triples", chips: chips(grams(words, 3), "is-sub") }] },
    { label: "Type-token ratio", caption: `Types divided by tokens: ${st.types} / ${st.tokens}.`, latex: String.raw`\text{TTR}=\dfrac{${st.types}}{${st.tokens}}=${fmt(st.ttr, 4)}`, values: { "type-token ratio": st.ttr }, highlight: "type-token ratio", rows: [{ label: "Types over tokens", bars: [{ label: "TTR", value: st.types, max: st.tokens, text: `${st.types} / ${st.tokens} = ${fmt(st.ttr, 2)}` }] }] },
  ];
}
