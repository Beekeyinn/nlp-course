// 6.2.3 Retrieval metrics: Recall@K and Precision@K with a top-K slider, MRR, DCG, nDCG (Step), variants.
import { metricsFacts, metricsFigure, ndcgSteps } from "../units/u6/figures/metrics.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { trainerPart } from "../units/u1/parts.js";
import { stepPart } from "../units/u1/kit.js";
import { examSection, f2, f4, legacyTheory, mountU6, trainerOf } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-2-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = metricsFacts();
  const D = subject.data;
  const [RC, ND, MS, L2] = [D.recallExample, D.ndcgExample, D.missedChunk, D.list2];
  const rels = RC.rels.map((r) => (r ? "yes" : "no"));
  const found = RC.rels.filter((r) => r > 0).length;
  const grades = `[${ND.rels.join(", ")}]`;
  const ideal = `[${[...ND.rels].sort((a, b) => b - a).join(", ")}]`;
  const tr = (x) => String(Number(x.toFixed(4))); // 7.0000 -> "7"
  const rrs = D.mrrExample.ranks.map((r) => 1 / r);
  const g3 = (x) => 2 ** x - 1;
  const points = {
    1: () => [
      "Recall@K is relevant chunks found in the top K divided by relevant chunks that exist.",
      `Take the ranking ${RC.chunkIds.map((c, i) => `Chunk ${c} ${rels[i]}`).join(", ")}, where ${RC.total} relevant chunks exist.`,
      `${found === RC.total ? "Both are" : `${found} are`} in the top ${RC.K}, so Recall@${RC.K} = ${found} / ${RC.total} = ${f2(f.recall)}. With one found, ${f2(1 / RC.total)}.`,
    ],
    2: () => [
      "Precision@K is the relevant chunks found in the top K divided by K.",
      `On the same list, ${found} of ${RC.K} are relevant, so Precision@${RC.K} = ${found} / ${RC.K} = ${f2(f.precision)}.`,
      `High recall can come with low precision: here ${Math.round(100 * (1 - f.precision))}% of the retrieved context is irrelevant, which can distract the generator and waste window space.`,
    ],
    3: () => [
      "Reciprocal rank is 1 divided by the rank of the first relevant result.",
      `For ${rrs.length} queries with first hits at ranks ${D.mrrExample.ranks.join(", ")}: ${rrs.map(tr).join(", ")}.`,
      `Their mean, the mean reciprocal rank, is (${rrs.join(" + ")}) / ${rrs.length} = ${f4(f.mrr)}.`,
      "MRR ignores everything after the first hit; 0 counts when nothing is found.",
    ],
    4: () => [
      "nDCG uses graded relevance: 3 highly relevant, 2 relevant, 1 somewhat, 0 not.",
      "Gain is $2^{rel}-1$ and the discount is $\\log_2(i+1)$.",
      `For grades ${grades} the terms are ${f.terms.map((x) => tr(x.term)).join(", ")}, so DCG@${ND.K} = ${f4(f.dcg)}.`,
    ],
    5: () => [
      `The ideal ranking sorts the same grades best first: ${ideal}.`,
      `Its terms are ${f.ideal.map((x) => tr(x.term)).join(", ")}, so IDCG@${ND.K} = ${f4(f.idcg)}.`,
      `nDCG@${ND.K} = ${f4(f.dcg)} / ${f4(f.idcg)} = ${f4(f.ndcg)}, about ${f2(f.ndcg)}: the highly relevant result is first, so the ranking is close to ideal.`,
    ],
    7: () => [
      "Hit rate counts a query as a success when at least one relevant chunk is in the top k.",
      "The standard IDCG uses every relevant chunk in the collection, not only the returned list.",
      `Add one missed grade-3 chunk and IDCG@${MS.K} becomes ${f4(f.idcgBook)}, so nDCG drops to ${f4(f.ndcgBook)}.`,
    ],
  };
  const pitfalls = {
    1: { 0: () => `Another common notation calls at least one relevant chunk in the top k Recall@k; this site calls that the hit rate. For relevance [${L2.rels.join(", ")}] with ${L2.total} relevant chunks existing, coverage recall is ${f.list2.recall * L2.total} / ${L2.total} = ${f2(f.list2.recall)} but the hit rate is ${f.hit}. Use the coverage form unless a question says otherwise.` },
    2: { 0: () => `Same list: Recall@${RC.K} = ${found} / ${RC.total} = ${f2(f.recall)}, Precision@${RC.K} = ${found} / ${RC.K} = ${f2(f.precision)}. Mixing the two denominators is the most common slip.` },
    4: { 0: () => `Grade 3 is worth ${g3(3)}, not 3. The discount is $\\log_2(i+1)$, so rank 1 has discount ${tr(f.terms[0].discount)} and rank 2 has ${f.terms[1].discount.toFixed(3)}.` },
    5: { 2: () => `Hand-rounded values are DCG@${ND.K} ≈ ${f.dcg.toFixed(2)}, IDCG@${ND.K} ≈ ${f.idcg.toFixed(2)} and nDCG ≈ ${f2(f.ndcg)}. Unrounded values are ${f4(f.dcg)}, ${f4(f.idcg)} and ${f4(f.ndcg)}; rounding the parts first gives ${f.dcg.toFixed(2)} / ${f.idcg.toFixed(2)} = ${(Number(f.dcg.toFixed(2)) / Number(f.idcg.toFixed(2))).toFixed(3)}, so both round to ${f2(f.ndcg)}.` },
  };
  const checks = {
    0: {
      0: () => ({ label: `Recall@${RC.K} (1 number)`, expected: f.recall, steps: [`${found} relevant found / ${RC.total} that exist = ${f2(f.recall)}.`] }),
      1: () => ({ label: `Precision@${RC.K} (1 number)`, expected: f.precision, steps: [`${found} / ${RC.K} = ${f2(f.precision)}.`] }),
    },
    1: {
      0: () => ({ label: "Recall@5 and Precision@5 (2 numbers)", expected: [f.list2.recall, f.list2.precision], steps: [`Recall = 3 / ${L2.total}; precision = 3 / ${L2.K}.`] }),
      1: () => ({ label: "MRR over the three queries (1 number, 4 decimals)", expected: f.list2.mrr, steps: [`Reciprocal ranks ${L2.ranks.map((r) => f2(1 / r)).join(", ")}, then their mean.`] }),
    },
    2: {
      0: () => ({ label: `DCG@${ND.K} (1 number, 4 decimals)`, expected: f.dcg, steps: [`Terms ${f.terms.map((x) => f4(x.term)).join(", ")}.`] }),
      1: () => ({ label: "IDCG and nDCG (2 numbers, 4 decimals)", expected: [f.idcg, f.ndcg], steps: [`IDCG@${ND.K} = ${f4(f.idcg)}; nDCG = ${f4(f.dcg)} / ${f4(f.idcg)}.`] }),
    },
    3: {
      0: () => ({ label: "DCG@5 (1 number, 4 decimals)", expected: f.list3.dcg, steps: [`Terms ${f.list3terms.map((x) => f4(x.term)).join(", ")}.`] }),
      1: () => ({ label: "IDCG@5 and nDCG@5 (2 numbers, 4 decimals)", expected: [f.list3.idcg, f.list3.ndcg], steps: [`${f4(f.list3.dcg)} / ${f4(f.list3.idcg)} = ${f4(f.list3.ndcg)}.`] }),
    },
  };
  mountU6(root, ctx, subject, "Retrieval metrics score the ranked list before the model writes anything. Recall asks what was missed, precision asks what was noise, MRR the first hit, nDCG the order.", [
    legacyTheory(subject, metricsFigure, { points, pitfalls }),
    stepPart("step", steppedFigure(ndcgSteps), ndcgSteps()),
    examSection(subject, { checks, cards: ["deck-rag-metrics-1", "deck-rag-metrics-2", "deck-rag-metrics-3", "var-evaluation-3"] }),
    trainerPart(trainerOf(subject)),
  ]);
}
