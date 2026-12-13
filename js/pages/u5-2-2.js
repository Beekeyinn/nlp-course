// 5.2.2 GPT: decoder-only, the chain rule, teacher forcing, the generation loop, scale, against BERT, from base model to assistant.
import { fmt } from "../ui/format.js";
import { GPT3_PARAMS, gptFacts, gptFigure } from "../units/u5/figures/gpt.js";
import { million, mountU5, n, pc, theoryPart } from "../units/u5/kit.js";
import { nll } from "../core/foundation.js";
import { subject } from "../units/u5/text/u5-2-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = gptFacts();
  const D = subject.data;
  const [lossC, lossA] = [fmt(nll(f.create), 4), fmt(nll(f.analyze), 4)];
  const points = {
    2: () => [
      "The whole training text is known, so the model predicts every next token in parallel under the causal mask.",
      `After ${D.nextToken.context}, ${D.nextToken.probs[0][0]} has probability ${pc(f.create)}.`,
      `If the true word is ${D.nextToken.probs[0][0]} the loss is −ln ${fmt(f.create, 2)} = ${lossC}; if it is ${D.nextToken.probs[3][0]} (${pc(f.analyze)}), −ln ${fmt(f.analyze, 2)} = ${lossA}.`,
    ],
    4: () => [
      `GPT-2 small has about 124 million parameters; the core formula gives ${million(f.gpt2)}.`,
      `GPT-3 (2020) has ${n(GPT3_PARAMS / 1e9)} billion.`,
      "A large causal model can perform new tasks from a prompt alone, with examples or none; that behaviour is the basis of Unit 6.",
    ],
  };
  const pitfalls = { 2: { 0: () => `A probability of ${fmt(f.create, 2)} gives loss ${lossC}; ${fmt(f.analyze, 2)} gives ${lossA}. Do not use the raw probability as the loss.` } };
  mountU5(root, ctx, subject, "GPT is a stack of causal decoder blocks that predicts the next token from the tokens before it. Generating text is that one step, repeated.", [theoryPart(subject, gptFigure, { points, pitfalls })]);
}
