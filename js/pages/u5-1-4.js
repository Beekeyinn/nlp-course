// 5.1.4 PEFT and LoRA: the low-rank update with counts, exam items with live checkers, the earlier worked problem with editable numbers.
import { loraSummary } from "../core/lm.js";
import { card } from "../modules/foundation-rag/exam.js";
import { problems } from "../modules/foundation-rag/problems.js";
import { loraFacts, loraFigure } from "../units/u5/figures/lora.js";
import { examItem, examPart, mountU5, n, pct, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-1-4.js";

export { glossary } from "../modules/foundation-rag/content.js";

export const css = true;

export function mount(root, ctx) {
  const { slide, whole } = loraFacts();
  const D = subject.data;
  const sl = D.matrixSlide;
  const [e1, e2] = [D.exam1, D.exam2];
  const a = loraSummary(e1);
  const b = loraSummary(e2);
  const half = loraSummary({ ...e2, r: e2.r / 2 });

  const W = D.wholeModelSlide;
  const points = {
    2: () => [
      `A ${n(sl.d)} × ${n(sl.k)} matrix holds ${n(slide.frozen)} numbers.`,
      `With r = ${n(sl.r)}, B has ${n(sl.d)} × ${n(sl.r)} and A has ${n(sl.r)} × ${n(sl.k)}, so LoRA trains ${n(slide.perMatrix)} numbers.`,
      `That is ${pct(slide.fraction)} of the matrix, about 0.39%.`,
    ],
    3: () => [
      "LoRA is commonly inserted into the attention projections $\\texttt{q\\_proj}$ and $\\texttt{v\\_proj}$.",
      `A ${n(W.layers)}-layer model with d = ${n(W.d)}, both projections adapted at r = ${n(W.r)}, trains ${n(W.layers)} × ${n(W.targets)} × ${n(slide.perMatrix)} = ${n(whole.total)} numbers.`,
      `Those matrices hold ${n(whole.adapted)} numbers.`,
    ],
  };
  const pitfalls = { 2: { 0: () => `For ${n(sl.d)} × ${n(sl.k)} and r = ${n(sl.r)} that is ${n(slide.perMatrix)} of ${n(slide.frozen)} numbers, ${pct(slide.fraction, 2)}. Writing r² or d·k loses the marks.` } };

  const [x, y] = subject.exam;
  const first = (el, c) =>
    examItem(c, el, {
      ...x,
      prompt: `LoRA freezes W0 (d × k) and trains B (d × r) and A (r × k). Describe LoRA and why it needs fewer trainable parameters. Then compute for d = k = ${n(e1.d)} and r = ${n(e1.r)}.`,
      parts: x.parts.map((p, i) => ({
        ...p,
        answer: [p.answer, `W0: ${n(e1.d)} × ${n(e1.k)} = ${n(a.frozen)}. LoRA: d·r + r·k = ${n(e1.d)}·${n(e1.r)} + ${n(e1.r)}·${n(e1.k)} = ${n(e1.d * e1.r)} + ${n(e1.r * e1.k)} = ${n(a.perMatrix)}.`, `${n(a.perMatrix)} / ${n(a.frozen)} = ${a.fraction}, which is ${pct(a.fraction, 5)}.`][i],
        check: [
          null,
          { label: "Numbers in W0, then numbers LoRA trains (2 numbers)", expected: [a.frozen, a.perMatrix], steps: ["W0 is d × k.", "B and A together: d·r + r·k."] },
          { label: "Share of W0 trained, in percent (1 number)", expected: 100 * a.fraction, steps: ["Divide the trained count by the numbers in W0.", "Multiply by 100 for percent."] },
        ][i],
      })),
    });
  const second = (el, c) =>
    examItem(c, el, {
      ...y,
      prompt: `A model has ${n(e2.layers)} layers with d = k = ${n(e2.d)}. LoRA with r = ${n(e2.r)} is added to the query and value projections of every layer.`,
      parts: y.parts.map((p, i) => ({
        ...p,
        answer: [
          `One matrix: ${n(e2.d)}·${n(e2.r)} + ${n(e2.r)}·${n(e2.d)} = ${n(e2.d * e2.r)} + ${n(e2.r * e2.d)} = ${n(b.perMatrix)}. One layer has two adapted matrices: 2 × ${n(b.perMatrix)} = ${n(b.perLayer)}.`,
          `Trainable: ${n(e2.layers)} × ${n(b.perLayer)} = ${n(b.total)}. Adapted matrices: ${n(e2.layers)} × 2 × ${n(e2.d)} × ${n(e2.d)} = ${n(b.adapted)}.`,
          `${n(b.total)} / ${n(b.adapted)} = ${(b.total / b.adapted).toFixed(6)}, about ${pct(b.total / b.adapted, 2)}. Halving r to ${n(e2.r / 2)} halves the trainable count to ${n(half.total)}, about ${pct(half.total / half.adapted, 2)}.`,
        ][i],
        check: [
          { label: "Numbers trained in one matrix, then in one layer (2 numbers)", expected: [b.perMatrix, b.perLayer], steps: ["One matrix: d·r + r·k.", "A layer adapts two matrices (query and value)."] },
          { label: "Total trainable numbers, then numbers in the adapted matrices (2 numbers)", expected: [b.total, b.adapted], steps: [`Trainable: ${n(e2.layers)} layers × one layer's count.`, `Adapted: ${n(e2.layers)} × 2 × d × k.`] },
          { label: "Share of the adapted matrices trained in percent, then the trainable count when r is halved (2 numbers)", expected: [100 * (b.total / b.adapted), half.total], steps: ["Trainable / adapted, times 100.", "The count is linear in r, so half r gives half the count."] },
        ][i],
      })),
    });
  const slideCard = (el, c) => card(el, { ctx: c }, problems.find((p) => p.id === "pb-foundation-rag-03"));

  mountU5(
    root,
    ctx,
    subject,
    "LoRA freezes a pretrained matrix and trains a small low-rank update beside it, so each task costs a thin adapter instead of a full copy of the model.",
    [theoryPart(subject, loraFigure, { points, pitfalls }), examPart(first, second, slideCard)],
    { frag: true },
  );
}
