// 5.2.2 figure: GPT. Next-word bars use a fixed distribution; the chain rule and the loop use the toy bigram model in js/core/lm.js.
import { LM_CORPUS, MODEL_PRESETS, START, bigramProb, modelParams, predictAR, trainBigram } from "../../../core/lm.js";
import { nll } from "../../../core/foundation.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n } from "../kit.js";
import { subject } from "../text/u5-2-2.js";
import { HUE_LEGEND, archSvg, drawArrows, frame, gridPair } from "./common.js";
import { nextTokenBars } from "./objectives.js";

const D = subject.data;
/** Published, not computed: Brown et al. 2020. */
export const GPT3_PARAMS = 175e9;
const SENTENCE = ["the", "bank", "approved", "the", "loan", "."];
const START_WORD = "the";
const STEPS = 3;

export function gptFacts() {
  const model = trainBigram(LM_CORPUS);
  const factors = SENTENCE.map((w, i) => bigramProb(model, i ? SENTENCE[i - 1] : START, w, 0.1));
  const gen = [START_WORD];
  const ps = [];
  for (let i = 0; i < STEPS; i++) {
    const [best] = predictAR(model, gen.at(-1), 0.1);
    gen.push(best.word);
    ps.push(best.p);
  }
  const probs = D.nextToken.probs;
  const [create, analyze] = [probs[0][1], probs[3][1]];
  return { factors, product: factors.reduce((a, b) => a * b, 1), gen, ps, probs, create, analyze, gpt2: modelParams(MODEL_PRESETS.gpt2).total };
}

/** states for beats 0..6. */
export function gptStates() {
  const f = gptFacts();
  const leg = [HUE_LEGEND.ar];
  const word = (t, sub, cls = "is-on") => ({ t, sub, cls, hue: "ar" });
  return [
    {
      legend: leg,
      rows: [{ el: (ctx, info) => {
        const { svg, arrows } = archSvg(["dec"], "Decoder-only: stacked causal decoder blocks, then a softmax over the next token.");
        if (info.animate) info.later(() => drawArrows(ctx, arrows));
        return frame("Decoder-only model", svg);
      } }],
      note: "Prompt tokens pass up through the blocks; softmax gives next-token probabilities.",
    },
    {
      legend: leg,
      rows: [
        { label: "Each factor is P(word | words before it), from the toy bigram model", chips: SENTENCE.map((w, i) => word(w, `P = ${fmt(f.factors[i], 4)}`)) },
        { label: "Multiplied left to right", chips: [{ t: "P(sentence)", sub: fmt(f.product, 6), cls: "is-win", fx: "tag" }] },
      ],
      note: "Toy numbers: read the product of small factors, not the values.",
    },
    {
      legend: leg,
      rows: [
        nextTokenBars(D.nextToken.probs, "create", `After ${D.nextToken.context}`),
        {
          label: "Loss −ln p of the true word",
          bars: [
            { id: "l-create", label: `true word create (p = ${fmt(f.create, 2)})`, value: nll(f.create), max: 4, text: fmt(nll(f.create), 4), fmt: (x) => fmt(x, 4) },
            { id: "l-analyze", label: `true word analyze (p = ${fmt(f.analyze, 2)})`, value: nll(f.analyze), max: 4, text: fmt(nll(f.analyze), 4), fmt: (x) => fmt(x, 4) },
          ],
        },
      ],
      note: "Each position's loss is −ln p of its true word.",
    },
    {
      legend: leg,
      rows: f.gen.slice(1).map((_, i) => ({
        label: `Step ${i + 1}: pick a word, append it, run again`,
        chips: [...f.gen.slice(0, i + 1).map((w) => word(w, "")), { t: f.gen[i + 1], sub: `chosen, P = ${fmt(f.ps[i], 4)}`, cls: "is-win", hue: "ar", fx: "tag" }],
      })),
      note: "Toy greedy run on the bigram model.",
    },
    {
      rows: [
        {
          label: "Parameters, log scale",
          bars: [
            { id: "gpt2", label: "GPT-2 small (formula)", value: Math.log10(f.gpt2), max: Math.log10(GPT3_PARAMS), text: n(f.gpt2), fmt: (x) => n(10 ** x) },
            { id: "gpt3", label: "GPT-3 (published)", value: Math.log10(GPT3_PARAMS), max: Math.log10(GPT3_PARAMS), text: n(GPT3_PARAMS), fmt: (x) => n(10 ** x) },
          ],
        },
        { label: "What GPT-3 showed", chips: [{ t: "a prompt with examples, or none", sub: "no weight update", cls: "is-win", hue: "ar" }] },
      ],
    },
    {
      legend: [HUE_LEGEND.mlm, HUE_LEGEND.ar],
      rows: [
        { el: () => gridPair(4, ["w1", "w2", "w3", "w4"]).el },
        {
          table: {
            caption: "BERT against GPT",
            head: ["", "BERT", "GPT"],
            rows: [
              ["Family", "encoder-only", "decoder-only"],
              ["Trained to", "fill masked words", "predict the next word"],
              ["Attention", "full", "causal"],
              ["Learns from", "about 15% of positions", "every position"],
              ["Best at", "understanding", "generating"],
            ],
          },
        },
      ],
    },
    {
      legend: leg,
      rows: [
        { label: "From base model to assistant", chips: [word("pretrain", "continues text"), word("instruction-tune", "follows requests"), word("align", "human preferences"), word("deploy", "with retrieval and tools")] },
      ],
    },
  ];
}

export const gptFigure = rowsFigure(() => gptStates());
