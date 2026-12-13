// 1.2.3 figure states and Step data: stemmer against lemmatizer, one Porter trace. Teaching subsets from js/core, not NLTK.
import { LEMMAS, lemmatize, measure, porterStem } from "../../../core/preprocessing.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "./rows.js";

const LEGEND = [{ t: "stem kept", hue: "stem" }, { t: "suffix removed", hue: "cut" }];
export const PAIRS = [["studies", "v"], ["running", "v"], ["flying", "v"], ["better", "a"], ["goes", "v"], ["cats", "n"]];
export const TRACE_WORD = "generalization";
const int = (x) => fmt(x, 0);

export const stemOf = (w) => porterStem(w).stem;
const inLexicon = (w) => Object.values(LEMMAS).some((set) => set.has(w));
const looksWord = (w, stem) => stem === w.toLowerCase() || inLexicon(stem);

/** Short text of one fired rule: "1a: -ies → -i". */
export function ruleText(t) {
  const body = t.suffix && t.repl ? `-${t.suffix} → -${t.repl}` : t.suffix ? `-${t.suffix} dropped` : `+${t.repl} added`;
  return `${t.step}: ${body}`;
}

/** Trace rows with m of the stem each rule kept. */
export function traceRows(word = TRACE_WORD) {
  return porterStem(word).trace.map((t) => ({ ...t, m: measure(t.to.slice(0, t.to.length - t.repl.length)), rule: ruleText(t) }));
}

export function morphStates() {
  const rows = PAIRS.map(([w, pos]) => ({ w, pos, stem: stemOf(w), lemma: lemmatize(w, pos).lemma }));
  const badStems = rows.filter((r) => !looksWord(r.w, r.stem)).length;
  const goodLemmas = rows.filter((r) => inLexicon(r.lemma)).length;
  const tr = traceRows();
  return [
    {
      legend: [{ t: "stem (rules, no tag)", cls: "is-sub" }, { t: "lemma (lexicon and tag)", cls: "is-merged" }, { t: "not a word", cls: "is-miss" }],
      rows: [
        { label: "Word and part of speech", chips: rows.map((r) => ({ t: r.w, sub: r.pos, cls: "is-on" })) },
        { label: "Stemmer: rules, no tag", chips: rows.map((r) => (looksWord(r.w, r.stem) ? { t: r.stem, cls: "is-sub" } : { t: r.stem, sub: "not a word", cls: "is-miss" })) },
        { label: "Lemmatizer: lexicon and tag", chips: rows.map((r) => ({ t: r.lemma, cls: "is-merged" })) },
      ],
      note: `${int(badStems)} of ${int(rows.length)} stems are not words. ${int(goodLemmas)} of ${int(rows.length)} lemmas are in the lexicon.`,
    },
    {
      rows: [
        { label: `Porter trace for ${TRACE_WORD}`, table: { caption: `Rules that fired on ${TRACE_WORD}`, head: ["Rule", "Before", "After", "m of the kept stem"], rows: tr.map((t) => [t.rule, t.from, t.to, int(t.m)]), mark: tr.length - 1 } },
      ],
      note: `${TRACE_WORD} ends as ${stemOf(TRACE_WORD)} after ${int(tr.length)} rule${tr.length === 1 ? "" : "s"}.`,
    },
  ];
}

export const morphFigure = rowsFigure(() => morphStates());

/** Stepper steps: one per fired rule, then the lemma for contrast. */
export function morphSteps() {
  const tr = traceRows();
  const path = [TRACE_WORD, ...tr.map((t) => t.to)];
  const steps = tr.map((t, i) => ({
    label: `Rule ${t.step}`,
    caption: `${t.rule}. ${t.from} becomes ${t.to}.`,
    latex: String.raw`m=${t.m}`,
    values: { before: t.from, after: t.to, "m of the kept stem": int(t.m) },
    highlight: "after",
    legend: LEGEND,
    // the newest word shows the rule at work: the suffix drops out and the tail closes up (rows.js strip)
    rows: [{ label: "Word so far", chips: path.slice(0, i + 2).map((w, k, a) => ({ id: k, t: w, cls: k === a.length - 1 ? "is-new" : "is-on", cut: k === a.length - 1 && t.suffix ? { stem: t.to.slice(0, t.to.length - t.repl.length), tail: t.repl, gone: t.suffix } : undefined })) }],
  }));
  const lem = lemmatize(TRACE_WORD, "n");
  steps.push({
    label: "Lemma for contrast",
    caption: `A lemmatizer looks ${TRACE_WORD} up instead: ${lem.lemma} (${lem.how}). The stem is ${stemOf(TRACE_WORD)}.`,
    latex: String.raw`\text{lemma}=\text{lexicon}(w,\text{pos})`,
    values: { stem: stemOf(TRACE_WORD), lemma: lem.lemma },
    highlight: "lemma",
    rows: [{ label: "Stem against lemma", chips: [{ t: stemOf(TRACE_WORD), sub: "stem", cls: "is-sub" }, { t: lem.lemma, sub: "lemma", cls: "is-merged" }] }],
  });
  return steps;
}
