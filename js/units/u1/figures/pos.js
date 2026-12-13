// 1.3.1 figure states: tagged sentence, tag set, ambiguity, rules, HMM tables, worked paths. Numbers come from the toy HMM in js/core.
import { DEFAULT_HMM, jointProb, obsIndex, ruleTag, viterbi } from "../../../core/preprocessing.js";
import { fmt } from "../../../ui/format.js";
import { plain } from "../kit.js";
import { POS_LEGEND, tagHue } from "./hues.js";
import { rowsFigure } from "./rows.js";

export const SAMPLE_WORDS = ["The", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"];
export const SAMPLE_TAGS = ["DT", "JJ", "JJ", "NN", "VBZ", "IN", "DT", "JJ", "NN"];
export const TAGSET = [
  ["NN", "noun", "fox"], ["NNP", "proper noun", "Nepal"], ["NNS", "plural noun", "cats"], ["VB", "base verb", "run"], ["VBD", "past tense", "ran"],
  ["VBG", "-ing form", "running"], ["VBZ", "third-person present", "jumps"], ["JJ", "adjective", "quick"], ["RB", "adverb", "quickly"], ["DT", "determiner", "the"],
  ["IN", "preposition", "over"], ["PRP", "pronoun", "they"], ["MD", "modal", "can"], ["CC", "conjunction", "and"], ["CD", "number", "2"],
];
const WORDS = ["they", "can", "fish"];
const CAN = { words: ["Can", "you", "can", "the", "can"], tags: ["MD", "PRP", "VB", "DT", "NN"], options: { can: "MD, VB, NN" } };
const RULE_WORDS = ["I", "want", "to", "fish", "quickly"];
const brill = (tags) => tags.map((t, i) => (t === "NN" && tags[i - 1] === "TO" ? "VB" : t));

/** Product of the factors of one tag path for they can fish, with the factor names. */
export function pathFactors(tags, hmm = DEFAULT_HMM) {
  const obs = obsIndex(hmm, WORDS);
  const idx = tags.map((t) => hmm.states.indexOf(t));
  const factors = [{ name: `π(${tags[0]})`, v: hmm.pi[idx[0]] }, { name: `b(${WORDS[0]})`, v: hmm.B[idx[0]][obs[0]] }];
  for (let t = 1; t < tags.length; t++) factors.push({ name: `a(${tags[t - 1]}→${tags[t]})`, v: hmm.A[idx[t - 1]][idx[t]] }, { name: `b(${WORDS[t]})`, v: hmm.B[idx[t]][obs[t]] });
  return { tags, factors, product: factors.reduce((a, f) => a * f.v, 1), joint: jointProb(hmm, obs, idx) };
}

/** The two readings of they can fish: the verb path and the noun path. */
export const workedPaths = () => [pathFactors(["PRP", "VB", "VB"]), pathFactors(["PRP", "VB", "NN"])];

const matrix = (caption, corner, rows, cols, M) => ({ caption, head: [corner, ...cols], rows: M.map((r, i) => [rows[i], ...r.map((x) => plain(x, 2))]) });

export function posStates() {
  const hmm = DEFAULT_HMM;
  const best = viterbi(hmm, obsIndex(hmm, WORDS));
  const used = new Set(SAMPLE_TAGS);
  const lex = RULE_WORDS.map((w, i) => ruleTag(w, i === 0));
  const afterRule = brill(lex.map((x) => x.tag));
  const [verb, noun] = workedPaths();
  const path = (p, win) => ({
    label: `${p.tags.join(" ")}`,
    chips: [...p.factors.map((f) => ({ t: plain(f.v), sub: f.name, cls: "is-on" })), { t: fmt(p.product, 4), sub: "product", cls: win ? "is-win" : "is-sub" }],
  });
  return [
    { legend: POS_LEGEND, rows: [{ label: "The sample sentence", fx: "tag", chips: SAMPLE_WORDS.map((t, i) => ({ t, sub: SAMPLE_TAGS[i], hue: tagHue(SAMPLE_TAGS[i]), cls: "is-on" })) }], note: "Each word gets one tag." },
    {
      rows: [{ label: "Penn Treebank tags", table: { caption: "Tag set", head: ["Tag", "Meaning", "Example", "In the sentence"], rows: TAGSET.map(([t, n, e]) => [t, n, e, used.has(t) ? "yes" : ""]) } }],
      note: `${TAGSET.length} tags listed; ${TAGSET.filter(([t]) => used.has(t)).length} appear in the sample sentence.`,
    },
    {
      legend: POS_LEGEND,
      rows: [
        { label: "Possible tags", chips: CAN.words.map((w) => ({ t: w, sub: CAN.options[w.toLowerCase()] ?? "", cls: CAN.options[w.toLowerCase()] ? "is-miss" : "is-on" })) },
        { label: "Chosen from the neighbours", fx: "tag", chips: CAN.words.map((w, i) => ({ t: w, sub: CAN.tags[i], hue: tagHue(CAN.tags[i]), cls: "is-win" })) },
      ],
      note: "Each can shows its candidate tags, then the one chosen.",
    },
    {
      legend: POS_LEGEND,
      rows: [
        { label: "Lexicon and suffix rules", fx: "tag", chips: RULE_WORDS.map((w, i) => ({ t: w, id: `r${i}`, sub: `${lex[i].tag}, ${lex[i].rule}`, hue: tagHue(lex[i].tag), cls: "is-on" })) }, // rule is visible text, not a hover-only title (touch, keyboard)
        { label: "After the rule: change NN to VB when the previous tag is TO", fx: "tag", chips: RULE_WORDS.map((w, i) => ({ t: w, id: `b${i}`, sub: afterRule[i], hue: tagHue(afterRule[i]), cls: afterRule[i] !== lex[i].tag ? "is-new" : "is-on" })) },
      ],
      note: "One rule fires and changes one tag.",
    },
    {
      rows: [
        { label: "Transition table: P(next tag | previous tag)", table: matrix("Transitions a", "from \\ to", hmm.states, hmm.states, hmm.A) },
        { label: "Emission table: P(word | tag)", table: matrix("Emissions b", "tag \\ word", hmm.states, hmm.vocab, hmm.B) },
        { label: "Best tag chain", fx: "tag", chips: WORDS.map((w, i) => ({ t: w, sub: best.tags[i], hue: tagHue(best.tags[i]), cls: "is-win" })) },
      ],
      legend: POS_LEGEND,
    },
    { rows: [path(verb, verb.product > noun.product), path(noun, noun.product > verb.product)], note: `The larger product wins: ${fmt(Math.max(verb.product, noun.product), 4)}.` },
    {
      rows: [
        { label: "CRF", chips: ["suffix", "capital letter", "previous tag"].map((t) => ({ t, sub: "feature", cls: "is-on" })) },
        { label: "BiLSTM", chips: [{ t: "left to right", cls: "is-on" }, { t: "right to left", cls: "is-on" }] },
        { label: "BERT", chips: [{ t: "attention over the whole sentence", cls: "is-on" }] },
      ],
      note: "Three neural and feature-based taggers.",
    },
  ];
}

export const posFigure = rowsFigure(() => posStates());
