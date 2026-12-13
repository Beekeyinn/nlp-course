// 1.1.2 figure states: the pipeline on one sentence, step by step. Numbers come from js/core.
import { pipelineRun, ruleTokenize, isWord } from "../../../core/preprocessing.js";
import { DEFAULT_SENTENCE } from "../../../modules/preprocessing/data.js";
import { POS_LEGEND, tagHue } from "./hues.js";
import { rowsFigure } from "./rows.js";

export const STAGES = ["Sentences", "Tokens", "Normalise", "Stop words", "Base forms", "Tags"];
export const PARAGRAPH = "Dr. Rao paid 3.5 rupees. The cats were running faster than the other animals.";
export const STOP_WORDS = ["a", "an", "and", "are", "be", "in", "is", "of", "on", "other", "than", "the", "to", "was", "were"];
const NEGATIONS = ["not", "no"];
const ABBREVIATIONS = new Set(["dr", "mr", "mrs", "ms", "prof"]);
const NEGATED = "The movie is not good";

/** Every dot with its verdict: boundary only if a capital follows (or the text ends) and it is not an abbreviation or a decimal point. */
export function dotDecisions(text) {
  return [...text.matchAll(/\./g)].map((m) => {
    const head = text.slice(0, m.index);
    const tail = text.slice(m.index + 1);
    const digits = /\d$/.test(head) && /^\d/.test(tail);
    const abbr = ABBREVIATIONS.has((head.match(/[A-Za-z]*$/)?.[0] ?? "").toLowerCase());
    const boundary = !digits && !abbr && (tail.trim() === "" || /^\s+\p{Lu}/u.test(tail));
    const around = `${head.match(/\S*$/)?.[0] ?? ""}.${tail.match(/^\S*/)?.[0] ?? ""}`;
    return { at: m.index, around, boundary, why: digits ? "inside a number" : abbr ? "abbreviation" : boundary ? "ends a sentence" : "no capital after it" };
  });
}

export function sentencesOf(text) {
  const cuts = dotDecisions(text).filter((d) => d.boundary).map((d) => d.at + 1);
  const out = [];
  let from = 0;
  for (const c of [...cuts, text.length]) {
    const part = text.slice(from, c).trim();
    if (part) out.push(part);
    from = c;
  }
  return out;
}

const stopSet = (extra = []) => new Set([...STOP_WORDS, ...extra]);

/** Facts that beat text quotes, all computed. */
export function pipelineFacts(sentence = DEFAULT_SENTENCE) {
  const run = pipelineRun(sentence);
  const words = run.rows.filter((r) => r.word);
  const stop = stopSet();
  const kept = words.filter((r) => !stop.has(r.token.toLowerCase()));
  const neg = ruleTokenize(NEGATED).filter(isWord);
  const negKept = neg.filter((w) => !stopSet(NEGATIONS).has(w.toLowerCase()));
  return { sentence, run, words, kept, neg, negKept, dots: dotDecisions(PARAGRAPH), sentences: sentencesOf(PARAGRAPH) };
}

// id = the stage name: the marker moves along the chain (the new stage pops) instead of the row being redrawn
const stage = (i) => ({ label: "Where we are", chips: STAGES.map((t, k) => ({ t, id: `s${k}`, cls: k === i ? "is-new" : k < i ? "is-on" : "is-off" })) });
const TASKS = [
  ["Search or classification", [0, 1, 2, 3, 4], "stems words and drops stop words"],
  ["Sentiment", [0, 1, 2, 4], "keeps not, so no stop-word removal"],
  ["Neural or large language model", [1], "a subword tokenizer; the model learns the rest"],
];

export function pipelineStates() {
  const f = pipelineFacts();
  const { run, words, kept } = f;
  const stop = stopSet();
  const eg = { label: "Example", chips: [{ t: f.sentence, cls: "is-on" }] };
  return [
    { rows: [{ label: "The chain", chips: STAGES.map((t) => ({ t, sub: "→", cls: "is-on" })) }, eg], note: "The chain, shown on one example sentence." },
    {
      rows: [stage(0), { label: `Every dot in the paragraph (${f.dots.length})`, chips: f.dots.map((d) => ({ t: d.around, sub: d.why, cls: d.boundary ? "is-win" : "is-off" })) }, { label: `Sentences found (${f.sentences.length})`, chips: f.sentences.map((t) => ({ t, cls: "is-on" })) }],
      note: `Splitting at every dot would give ${f.dots.length} pieces; the rules keep ${f.sentences.length}.`,
    },
    { rows: [stage(1), { label: `Tokens (${run.tokens})`, chips: run.rows.map((r) => ({ t: r.token, sub: r.word ? "" : "optional", cls: r.word ? "is-on" : "is-off" })) }], note: `${words.length} words and ${run.tokens - words.length} punctuation mark${run.tokens - words.length === 1 ? "" : "s"}: ${run.tokens} tokens.` },
    {
      rows: [
        stage(2),
        { label: `Lower-cased words (${words.length})`, chips: words.map((r) => ({ t: r.token.toLowerCase(), cls: "is-on" })) },
        { label: "Case folding merges forms", chips: [{ t: "US", cls: "is-off" }, { t: "us", cls: "is-off" }, { t: "us", sub: "one type", cls: "is-miss" }] },
      ],
      note: "Punctuation is dropped and every word is lower-cased.",
    },
    {
      rows: [
        stage(3),
        { label: `Words (${words.length})`, chips: words.map((r) => ({ t: r.token, sub: stop.has(r.token.toLowerCase()) ? "stop" : "", cls: stop.has(r.token.toLowerCase()) ? "is-off" : "is-on" })) },
        { label: `Kept (${kept.length} of ${words.length})`, chips: kept.map((r) => ({ t: r.token.toLowerCase(), cls: "is-win" })) },
        { label: `${NEGATED} with a list that holds not`, chips: f.neg.map((w) => ({ t: w, sub: f.negKept.includes(w) ? "" : "dropped", cls: f.negKept.includes(w) ? "is-win" : "is-off" })), hint: `Left: ${f.negKept.join(" ")}. The negation is gone.` },
      ],
      note: `${kept.length} of ${words.length} words survive.`,
    },
    {
      rows: [
        stage(4),
        { label: "Word", chips: kept.map((r) => ({ t: r.token.toLowerCase(), cls: "is-on" })) },
        { label: "Stem (rules, no tag)", chips: kept.map((r) => ({ t: r.stem, cls: "is-sub" })) },
        { label: "Lemma (lexicon, needs the tag)", chips: kept.map((r) => ({ t: r.lemma, sub: r.pos, cls: "is-merged" })) },
      ],
      note: "Each kept word gets a stem and a lemma.",
    },
    {
      legend: POS_LEGEND,
      rows: [
        stage(5),
        { label: "Part of speech of each token", fx: "tag", chips: run.rows.map((r) => ({ t: r.token, sub: r.tag, hue: tagHue(r.tag), cls: "is-on" })) },
        { label: "Built on the tags", chips: ["NER", "parsing", "WSD"].map((t) => ({ t, sub: "needs tags", cls: "is-win" })) },
      ],
      note: "Tags feed NER, parsing and WSD.",
    },
    {
      rows: TASKS.map(([label, use, hint]) => ({ label, hint, chips: STAGES.map((t, k) => ({ t, cls: use.includes(k) ? "is-on" : "is-off" })) })),
      note: "Greyed steps are skipped for that task.",
    },
  ];
}

export const pipelineFigure = rowsFigure(() => pipelineStates());
