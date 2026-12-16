// 6.2.1 Vector databases and semantic search: embeddings, cosine, worked search, exact against ANN, memory, data flow.
import { searchFlow, searchSteps, SEARCH_LABELS, vectorFacts, vectorFigure } from "../units/u6/figures/vector.js";
import { trainerPart } from "../units/u1/parts.js";
import { stepPart } from "../units/u1/kit.js";
import { bytes, examSection, f4, grp, legacyTheory, mountU6, pct, trainerOf } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-2-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = vectorFacts();
  const D = subject.data;
  const { dn, ab, ac, parallel, one, two, mem, work } = f;
  const num = (xs) => xs.map(f4).join(", ");
  const names = (xs) => xs.map((i) => `chunk ${i + 1}`).join(" and ");
  const [cs, qs] = [D.dense.C.map((c) => `[${c.join(", ")}]`), D.dense.q];
  const points = {
    0: () => [
      `An embedding model maps a text to one fixed-length vector, for example ${D.memory.dim} numbers per chunk.`,
      "Related meanings get nearby vectors even with different words: appeal my grade lands near request an assessment review, far from renew a parking permit.",
      `On four illustrative numbers the cosines are ${f4(ab.cos)} and ${f4(ac.cos)}. Real embeddings have hundreds of unnamed dimensions.`,
    ],
    1: () => [
      "To score closeness, compare the angle between the query vector q and a chunk vector c.",
      "Cosine is 1 for the same direction, 0 for unrelated and negative for opposed.",
      `Dividing by the lengths means it ignores size: cos([1, 1], [2, 2]) = ${parallel.cos}.`,
      "Euclidean distance on unit-length vectors ranks like cosine, so a 2-D scatter can use distance.",
    ],
    2: () => [
      `Query q = [${qs.join(", ")}]; chunks ${cs.map((c, i) => `c${i + 1} = ${c}`).join(", ")}.`,
      `Dot products: ${dn.dots.join(", ")}. Lengths: |q| = ${f4(dn.qNorm)}; |c| = ${dn.norms.map(f4).join(", ")}.`,
      `Cosines: ${num(dn.cosines)}. Ranked: ${dn.order.map((i) => `c${i + 1}`).join(", ")}, so the top-${D.dense.k} are ${names(dn.top)}.`,
    ],
    5: () => [
      `In this ${f.n}-point toy with ${D.toyIndex.cells} cells and k = ${D.toyIndex.k}, probing 1 cell scans ${one.scanned} points (${pct(one.scanned / f.n)}) and finds ${one.found} of the ${D.toyIndex.k} true neighbours: recall ${one.recall}.`,
      `Probing 2 cells scans ${two.scanned} points (${pct(two.scanned / f.n)}) and recall is ${two.recall}.`,
      `At scale, ${grp(D.scale.n)} vectors in ${D.scale.cells} equal cells with nprobe = ${D.scale.nprobe} scan about ${grp(work)} comparisons, roughly ${Math.round(D.scale.n / work)} times fewer.`,
    ],
    6: () => [
      `A flat index of ${grp(D.memory.n)} ${D.memory.dim}-dimensional float32 vectors takes ${grp(D.memory.n)} × ${D.memory.dim} × 4 = ${grp(mem.flat)} bytes, about ${bytes(mem.flat)}.`,
      `Product quantisation stores each vector as ${D.memory.pqBytes} bytes: ${grp(mem.pq)} bytes, about ${bytes(mem.pq)}.`,
      `That is ${mem.ratio} times smaller, at a small cost in accuracy.`,
    ],
  };
  const pitfalls = { 1: { 0: () => `cos([1, 1], [2, 2]) = ${parallel.cos} although the dot product is ${parallel.dot} and the vectors differ in length. State that cosine compares direction.` } };
  const checks = {
    0: {
      1: () => ({ label: "Dot products q·c1, q·c2, q·c3 (3 numbers)", expected: dn.dots, steps: [`q·c1 = ${dn.dots[0]}, q·c2 = ${dn.dots[1]}, q·c3 = ${dn.dots[2]}.`] }),
      2: () => ({ label: "Cosines with c1, c2, c3 (3 numbers, 4 decimals)", expected: dn.cosines, steps: [`Divide each dot product by |q| × |c|: ${num(dn.cosines)}.`] }),
    },
    1: {
      0: () => ({ label: "a·b and a·c (2 numbers, 4 decimals)", expected: [ab.dot, ac.dot], steps: ["Multiply the matching components and add."] }),
      1: () => ({ label: "cos(a, b) and cos(a, c) (2 numbers, 4 decimals)", expected: [ab.cos, ac.cos], steps: [`|a| = ${f4(f.norms4[0])}, |b| = ${f4(f.norms4[1])}, |c| = ${f4(f.norms4[2])}.`, `cos(a, b) = ${f4(ab.cos)}; cos(a, c) = ${f4(ac.cos)}.`] }),
    },
    2: {
      1: () => ({ label: "Comparisons with IVF: cells + nprobe × cell size (1 number)", expected: work, steps: [`${D.scale.nprobe} × ${grp(D.scale.n / D.scale.cells)} + ${D.scale.cells} = ${grp(work)}.`] }),
      3: () => ({ label: "Flat bytes, PQ bytes and the ratio (3 numbers)", expected: [f.small.flat, f.small.pq, f.small.ratio], steps: [`${grp(D.scale.n)} × ${D.scale.dim} × 4 = ${grp(f.small.flat)}.`, `${grp(D.scale.n)} × ${D.scale.pqBytes} = ${grp(f.small.pq)}; ratio ${f.small.ratio}.`] }),
    },
  };
  mountU6(root, ctx, subject, "Semantic search turns text into vectors and finds the nearest ones. An index makes that fast by checking only likely regions, trading a little recall for speed.", [
    legacyTheory(subject, vectorFigure, { points, pitfalls }),
    stepPart("dataflow", searchFlow, searchSteps(), (_, i) => SEARCH_LABELS[i]),
    examSection(subject, { checks, cards: ["var-foundation-rag-1"] }),
    trainerPart(trainerOf(subject)),
  ]);
}
