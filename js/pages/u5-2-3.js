// 5.2.3 T5 and LLaMA: three families, text-to-text, span corruption, LLaMA's parts, a LLaMA-7B count, exam items.
import { mean, variance } from "../core/attention.js";
import { MODEL_PRESETS } from "../core/lm.js";
import { fmt, fmtVec } from "../ui/format.js";
import { llamaFacts, t5llamaFigure } from "../units/u5/figures/t5llama.js";
import { examItem, examPart, mountU5, n, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-2-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = llamaFacts();
  const { p } = f;
  const D = subject.data;
  const L = MODEL_PRESETS.llama7b;
  const points = {
    4: () => [
      "RMSNorm divides a vector by its root-mean-square and does not subtract the mean.",
      `For x = ${fmtVec(D.rmsExample, 0)} the root-mean-square is ${fmt(f.rms, 4)}, so RMSNorm gives ${fmtVec(f.rmsOut)}.`,
      `LayerNorm subtracts the mean ${fmt(mean(D.rmsExample), 1)} first and divides by the standard deviation ${fmt(Math.sqrt(variance(D.rmsExample)), 1)}, giving ${fmtVec(f.lnOut, 0)}.`,
    ],
    5: () => [
      "RoPE rotates each pair of query and key numbers by an angle proportional to the position.",
      `For the pair ${fmtVec(D.ropePair, 0)} at position ${n(D.ropePosition)} with unit frequency, the rotation by ${n(D.ropePosition)} radian gives [cos ${n(D.ropePosition)}, sin ${n(D.ropePosition)}] = ${fmtVec(f.ropeOut)}.`,
      "The query-key dot product then depends only on the distance m − n.",
    ],
    6: () => [
      `With ${n(L.layers)} layers, width ${n(L.dModel)}, feed-forward width ${n(L.dff)} and vocabulary ${n(L.vocab)}, attention holds 4d² = ${n(p.attn)} numbers.`,
      `SwiGLU holds 3·d·$d_{ff}$ = ${n(p.ff)}, so a layer has ${n(p.perLayer)} and ${n(L.layers)} layers have ${n(p.body)}.`,
      `Untied input and output tables add 2 × ${n(p.emb)}, so the total is ${n(p.total)}.`,
    ],
  };

  const [a, b] = subject.exam;
  const choose = (el, c) => examItem(c, el, { ...a, parts: a.parts.map((q) => ({ ...q })) });
  const count = (el, c) =>
    examItem(c, el, {
      ...b,
      prompt: `A decoder has ${n(L.layers)} layers, d = ${n(L.dModel)}, feed-forward width ${n(L.dff)} with a gated (SwiGLU) block of 3 matrices, vocabulary ${n(L.vocab)} and untied input and output embeddings. Ignore biases and norms.`,
      parts: b.parts.map((q, i) => ({
        ...q,
        answer: [
          `Attention 4·d² = 4 × ${n(L.dModel)}² = ${n(p.attn)}. Feed-forward 3·d·$d_{\\text{ff}}$ = 3 × ${n(L.dModel)} × ${n(L.dff)} = ${n(p.ff)}. Per layer: ${n(p.perLayer)}.`,
          `${n(L.layers)} × ${n(p.perLayer)} = ${n(p.body)}.`,
          `Input table ${n(L.vocab)} × ${n(L.dModel)} = ${n(p.emb)} and the same for the output table, so ${n(p.emb + p.head)}. Total: ${n(p.body)} + ${n(p.emb + p.head)} = ${n(p.total)}, about ${(p.total / 1e9).toFixed(2)} billion.`,
        ][i],
        check: [
          { label: "Attention numbers, then feed-forward numbers in one layer (2 numbers)", expected: [p.attn, p.ff], steps: ["Attention: 4 matrices of d × d.", "SwiGLU: 3 matrices of d × $d_{\\text{ff}}$."] },
          { label: "Numbers in all layers (1 number)", expected: p.body, steps: ["Layers × (attention + feed-forward)."] },
          { label: "Both embedding tables together, then the total (2 numbers)", expected: [p.emb + p.head, p.total], steps: ["Each table is V × d; untied, so there are two.", "Total = all layers + both tables."] },
        ][i],
      })),
    });
  mountU5(root, ctx, subject, "T5 treats every task as text in, text out with an encoder and a decoder. LLaMA is an open decoder-only model with three updated parts.", [theoryPart(subject, t5llamaFigure, { points }), examPart(choose, count)]);
}
