// 6.2.2 Retrieval-augmented generation: two pipelines, chunking, evidence, prompt, grounded answer, the RAG data flow.
import { RAG_LABELS, ragFacts, ragFigure, ragFlow, ragSteps } from "../units/u6/figures/rag.js";
import { trainerPart } from "../units/u1/parts.js";
import { stepPart } from "../units/u1/kit.js";
import { examSection, f2, grp, legacyTheory, mountU6, trainerOf } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-2-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = ragFacts();
  const D = subject.data;
  const C = D.chunking;
  const HB = D.handbook;
  const scores = HB.chunks.map((c) => `${c.id} ${f2(c.score)}`).join(", ");
  const points = {
    2: () => [
      "Retrieval works on passages, not whole files.",
      "Large chunks hold more context but make retrieval less precise; small chunks are precise but may split a fact.",
      "Overlap keeps continuity at the cost of a bigger index.",
      `A ${grp(C.length)}-word document with chunks of ${C.size} words and overlap ${C.overlap} moves ${f.stride} words each time and gives ${f.per} chunks.`,
    ],
    3: () => [
      `The question ${HB.question} is embedded and compared by cosine with every chunk vector.`,
      `Toy scores: ${scores}.`,
      `The top ${HB.topK} become evidence; ${HB.chunks.at(-1).id}, a parking-permit chunk, is left out.`,
      "A high score is a signal, not proof the chunk is correct.",
    ],
  };
  const pitfalls = {
    2: { 0: () => `Dividing the length by the size gives ${C.length / C.size}, which is wrong. The size minus the overlap is the step, and the ceiling counts the short last window, so the answer is ${f.per}.` },
    3: { 0: () => `${HB.chunks[2].id} scores ${f2(HB.chunks[2].score)} and enters only because k is ${HB.topK}. With k = ${HB.topK - 1} it is left out, and with a large k a poor chunk would enter too. Choose k deliberately.` },
  };
  const checks = {
    1: {
      1: () => ({ label: "Stride and number of chunks, overlap 50 (2 numbers)", expected: [f.stride, f.per], steps: [`${C.size} − ${C.overlap} = ${f.stride}.`, `1 + ceil((${C.length} − ${C.size}) / ${f.stride}) = ${f.per}.`] }),
      2: () => ({ label: `Number of chunks, overlap ${C.overlapAlt} (1 number)`, expected: f.perAlt, steps: [`Stride ${f.strideAlt}; 1 + ceil(${C.length - C.size} / ${f.strideAlt}) = ${f.perAlt}.`] }),
    },
  };
  mountU6(root, ctx, subject, "RAG answers from evidence: search a document collection first, then have the model write from what was found. The weights never change; the prompt does.", [
    legacyTheory(subject, ragFigure, { points, pitfalls }),
    stepPart("dataflow", ragFlow, ragSteps(), (_, i) => RAG_LABELS[i]),
    examSection(subject, { checks, cards: ["var-foundation-rag-3"] }),
    trainerPart(trainerOf(subject)),
  ]);
}
