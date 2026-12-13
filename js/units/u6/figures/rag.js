// 6.2.2 figures: closed-book against RAG, the two pipelines, chunk windows, retrieved evidence, the augmented prompt, grounded sentences, per-stage meters, and the RAG data flow.
// Numbers: js/core/rag.js (chunkCount, rankOf, groundedness), retrieval.js (chunkSpans). Scores and texts come from the text file's data.
import { chunkCount, groundedness, rankOf } from "../../../core/rag.js";
import { chunkSpans } from "../../../core/retrieval.js";
import { T as TEX, s } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { B, E, M, pk } from "../../../modules/foundation-rag/kit.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-2-2.js";
import { PROMPT_LEGEND, bar, chip, f2, f4, grp } from "../kit.js";

const D = subject.data;
const C = D.chunking;
const HB = D.handbook;
const DIM = 768; // embedding width: 1 x 768
const stride = (o) => C.size - o;
const per = (o) => chunkCount(C.length, C.size, o);
const ANSWER = `You have 10 working days from the date the result is released to request a review. The request should include the assessment identifier and a written rationale. A late fee of 500 rupees applies.`;

/** Numbers the page text, pitfalls and exam checks quote. */
export function ragFacts() {
  const top = HB.chunks.slice(0, HB.topK);
  return {
    stride: stride(C.overlap),
    per: per(C.overlap),
    total: C.docs * per(C.overlap),
    strideAlt: stride(C.overlapAlt),
    perAlt: per(C.overlapAlt),
    ranks: rankOf(HB.chunks.map((c) => c.score)),
    top,
    scores: HB.chunks.map((c) => c.score),
  };
}

// chunk windows over one document: overlap shaded, last window clipped to the end. Windows slide in one after another.
function windowsEl(overlap) {
  return (ctx, info) => {
    const spans = chunkSpans(C.length, C.size, overlap);
    const [LW, LH, GAP, TOP, PX] = [560, 16, 5, 26, 8];
    const x = (w) => PX + (w / C.length) * (LW - 2 * PX);
    const H = TOP + spans.length * (LH + GAP) + 6;
    const svg = s("svg", { viewBox: `0 0 ${LW} ${H}`, class: "u1-svg u6-svg", role: "img", "aria-label": `A ${grp(C.length)}-word document in ${spans.length} chunks of ${C.size} words, each starting ${stride(overlap)} words after the last (overlap ${overlap}).` });
    svg.style.setProperty("--w", LW);
    svg.append(s("rect", { class: "u6-doc", x: x(0), y: 2, width: x(C.length) - x(0), height: 12 }), s("text", { class: "u6-sub", x: x(0) + 4, y: 12 }, `${grp(C.length)}-word document`));
    const wins = spans.map((sp, i) => {
      const y = TOP + i * (LH + GAP);
      const g = s("g", { class: "u6-win" }, s("rect", { class: "u6-win-r", x: x(sp.start), y, width: x(sp.end) - x(sp.start), height: LH, rx: 3 }));
      if (i > 0) g.append(s("rect", { class: "u6-overlap", x: x(sp.start), y, width: Math.max(0, x(spans[i - 1].end) - x(sp.start)), height: LH, rx: 3 }));
      g.append(s("text", { class: "u6-sub", x: x(sp.start) + 5, y: y + LH - 4 }, `chunk ${i + 1}: ${sp.start}–${sp.end}`));
      svg.append(g);
      return g;
    });
    if (info.animate) info.later(() => wins.forEach((g, i) => ctx.motion.animate(g, [{ transform: "scaleX(0)", opacity: 0 }], { dur: 360, ease: "--ease-out", delay: i * 110 })));
    return scrollRegion(`Chunk windows, overlap ${overlap}`, svg);
  };
}

export function ragStates() {
  const f = ragFacts();
  const g = groundedness(ANSWER, HB.chunks);
  const evidence = f.top;
  const left = HB.chunks.slice(HB.topK);
  return [
    {
      legend: [{ t: "model weights", hue: "instr" }, { t: "retrieval and documents", hue: "ctx" }],
      rows: [
        { label: "Closed-book model", chips: [chip("parametric memory", "model weights, frozen", "instr", null, "pm"), chip("external memory", "documents, not used", null, "is-off", "em")] },
        { label: "RAG", chips: [chip("parametric memory", "model weights, frozen", "instr", null, "pm"), chip("retrieval", "searches before answering", "ctx", "is-new", "rt"), chip("external memory", "documents, can be refreshed", "ctx", null, "em")] },
      ],
    },
    {
      legend: [{ t: "offline", hue: "instr" }, { t: "online", hue: "ctx" }],
      rows: [
        { label: "Offline: build the index", chips: [chip("documents", `${C.docs} files`, "instr"), chip("chunks", `${f.per} per document`, "instr"), chip("vectors", `${grp(f.total)} × ${DIM}`, "instr"), chip("vector index", "with metadata", "instr")] },
        { label: "Online: answer one question", chips: [chip("query vector", `1 × ${DIM}`, "ctx"), chip("top-k chunks", `${HB.topK} with scores`, "ctx"), chip("prompt", "rule, chunks, question", "ctx"), chip("grounded answer", "with citations", "ctx")] },
      ],
    },
    {
      legend: [{ t: "chunk window", hue: "instr" }, { t: "overlap", hue: "demo" }],
      rows: [
        { label: `Overlap ${C.overlap}: each chunk starts ${f.stride} words after the last`, el: windowsEl(C.overlap) },
        { chips: [chip(`${f.per} chunks`, `1 + ceil((${C.length} − ${C.size}) / ${f.stride})`, null, "is-win", "n50")] },
        { label: `Overlap ${C.overlapAlt}: stride ${f.strideAlt}`, el: windowsEl(C.overlapAlt) },
        { chips: [chip(`${f.perAlt} chunks`, `1 + ceil((${C.length} − ${C.size}) / ${f.strideAlt})`, null, "is-on", "n100")] },
      ],
    },
    {
      legend: [{ t: "evidence", cls: "is-win" }, { t: "left out", cls: "is-off" }],
      rows: [
        { label: `Question: ${HB.question}`, bars: HB.chunks.map((c, i) => bar(`${c.id} (rank ${f.ranks[i]})`, c.score, 1, { id: c.id, fmt: f2 })) },
        { label: `Top ${HB.topK} go to the prompt as evidence`, chips: evidence.map((c) => chip(c.text, `${c.id}, cosine ${f2(c.score)}`, null, "is-win", `e${c.id}`)) },
        { label: "Left out", chips: left.map((c) => chip(c.text, `${c.id}, cosine ${f2(c.score)}`, null, "is-off", `e${c.id}`)) },
      ],
    },
    {
      legend: PROMPT_LEGEND.filter((l) => ["instr", "ctx", "query"].includes(l.hue)),
      rows: [
        {
          label: "The prompt, top to bottom",
          chips: [
            chip(D.prompt.system, "rule", "instr", null, "pr"),
            ...evidence.map((c) => chip(`[${c.id}] ${c.text}`, "evidence, labelled", "ctx", null, `pc${c.id}`)),
            chip(D.prompt.question, "question", "query", null, "pq"),
          ],
        },
      ],
    },
    {
      legend: [{ t: "supported", cls: "is-win" }, { t: "unsupported", cls: "is-miss" }],
      rows: [
        ...g.sentences.map((x, i) => ({ label: x.sentence, bars: [bar("support", x.support, 1, { id: `g${i}`, text: `${f4(x.support)} ${x.supported ? `supported by ${x.chunk}` : "no chunk supports it"}` })] })),
        { chips: g.sentences.map((x, i) => chip(x.supported ? `[${x.chunk}]` : "no citation", `sentence ${i + 1}`, null, x.supported ? "is-win" : "is-miss", `cite${i}`)) },
      ],
      note: `${g.supportedCount} of ${g.scoredCount} sentences are supported. The last sentence has no supporting chunk.`,
    },
    {
      legend: [{ t: "metric", cls: "is-on" }],
      rows: [
        { label: "Retrieval", chips: ["Recall@k", "Precision@k", "MRR", "nDCG"].map((m, i) => chip(m, "retrieval metric", null, "is-on", `m${i}`)) },
        { label: "Generation", chips: ["correct", "relevant", "complete"].map((m) => chip(m, "generation metric", null, "is-on")) },
        { label: "Grounding", chips: ["faithfulness", "citation correctness"].map((m) => chip(m, "grounding metric", null, "is-on")) },
      ],
    },
    {
      rows: [
        {
          table: {
            caption: "Three ways to give a model facts",
            head: ["approach", "update cost", "citations", "collection size"],
            rows: [
              ["RAG", "re-index the changed documents", "yes, chunk ids", "very large"],
              ["Fine-tuning", "train again; changes behaviour and style, a weak way to add facts", "no", "n/a: facts blur in the weights"],
              ["Long context", "paste again on every call", "only if you add ids", "limited by the window"],
            ],
          },
        },
      ],
    },
  ];
}

export const ragFigure = rowsFigure(() => ragStates());

// ---- data flow ----
export function ragFlowSpec() {
  const st = { docs: C.docs, len: C.length, size: C.size, overlap: C.overlap, stride: stride(C.overlap), per: per(C.overlap), dim: DIM, k: HB.topK };
  const F = D.flow.steps;
  const total = (x) => x.docs * x.per;
  const topText = () => HB.chunks.slice(0, HB.topK).map((c) => `${c.id} ${f2(c.score)}`).join(", ");
  const boxes = [
    B("docs", "Documents", 0, 0, null, (x) => M(TEX`D=\{d_1,\dots,d_m\}`, "the knowledge to use, collected and cleaned once.", { documents: grp(x.docs) })),
    B("chunker", "Chunker", 1, 0, null, (x) => M(TEX`n_{\text{chunks}}=1+\left\lceil\dfrac{L-s}{s-o}\right\rceil`, "move a window of s words forward by s − o words and count the windows.", { "stride s − o": String(x.stride), "chunks per document": String(x.per), "chunks in all": grp(total(x)) })),
    B("embed", "Embedding model", 2, 0, null, (x) => M(TEX`c_i\mapsto\mathbf{v}_i\in\mathbb{R}^{d}`, "each chunk becomes one vector of d numbers.", { "vector length d": String(x.dim) })),
    B("index", "Vector index", 3, 0, null, (x) => M(TEX`\text{store }(\mathbf{v}_i,\ \text{text}_i,\ \text{metadata}_i)`, "vectors are stored with the chunk text and metadata so they can be searched, filtered and cited.", { rows: grp(total(x)) })),
    B("qemb", "Query embedding", 0, 1, null, (x) => M(TEX`\mathbf{q}=f_{\text{embed}}(\text{question})`, "the same model embeds the question, so the vectors share one space.", { "vector length d": String(x.dim) })),
    B("retr", "Retriever", 1, 1, null, (x) => M(TEX`\cos(\mathbf{q},\mathbf{v}_i)=\dfrac{\mathbf{q}\cdot\mathbf{v}_i}{\lVert \mathbf{q}\rVert\,\lVert \mathbf{v}_i\rVert}`, "score every chunk against the question and keep the k best.", { k: String(x.k), "top scores": topText() })),
    B("prompt", "Prompt builder", 2, 1, null, () => M(TEX`\text{prompt}=\text{rule}\,\Vert\,[C_1]\,\Vert\cdots\Vert\,\text{question}`, "separate instructions, labelled evidence and the question, so the model can cite.", { rule: D.prompt.system })),
    B("gen", "Generator", 3, 1, null, () => M(TEX`a\sim p(\cdot\mid\text{prompt})`, "the language model writes an answer conditioned on the prompt.", {})),
    B("answer", "Answer with citations", 3, 2, null, () => M(TEX`\text{claim}\to[C_i]`, "each claim is linked to the chunk that supports it; no support means abstain.", { cites: "[C17; C08]" })),
  ];
  const edges = [
    E("docs", "chunker", (x) => `${grp(x.docs)} documents`),
    E("chunker", "embed", (x) => `${x.per} chunks each`),
    E("embed", "index", (x) => `${grp(total(x))} × ${x.dim}`),
    E("qemb", "retr", (x) => `1 × ${x.dim}`),
    E("index", "retr", (x) => `${grp(total(x))} vectors`),
    E("retr", "prompt", (x) => `top-${x.k} chunks`),
    E("prompt", "gen", (x) => `rule + ${x.k} chunks + question`),
    E("gen", "answer", () => "answer tokens"),
  ];
  const steps = (x) => [
    { caption: `Offline: collect and clean ${grp(x.docs)} source documents.`, active: ["docs"], packets: [pk("docs>chunker", "documents")], values: { documents: grp(x.docs) } },
    { caption: `Split into overlapping passages of ${x.size} words with a ${x.stride}-word stride: ${x.per} chunks per ${grp(x.len)}-word document.`, active: ["chunker"], packets: [pk("chunker>embed", "chunks")], values: { "chunks per document": String(x.per), "chunks in all": grp(total(x)) } },
    { caption: "Each chunk becomes one vector.", active: ["embed"], packets: [pk("embed>index", "vectors")], values: { "vector shape": `1 × ${x.dim}` } },
    { caption: "Store vectors with chunk text and metadata.", active: ["index"], packets: [], values: { rows: grp(total(x)) } },
    { caption: "Online: embed the question with the same model.", active: ["qemb"], packets: [pk("qemb>retr", "question vector")], values: { "vector shape": `1 × ${x.dim}` } },
    { caption: `Cosine against the index returns ${topText()}.`, active: ["retr"], packets: [pk("index>retr", "vectors"), pk("retr>prompt", `top-${x.k}`)], values: { "top scores": topText() } },
    { caption: "Instructions, labelled evidence and the question are assembled.", active: ["prompt"], packets: [pk("prompt>gen", "augmented prompt")], values: { rule: D.prompt.system } },
    { caption: "The language model writes an answer conditioned on the context.", active: ["gen"], packets: [pk("gen>answer", "answer")], values: {} },
    { caption: "Claims are linked to the chunks that support them.", active: ["answer"], packets: [], values: { cites: "[C17; C08]" } },
  ];
  return { boxes, edges, steps, state: st };
}

export const ragFlow = dataflowFigure(ragFlowSpec());
export const ragSteps = () => ragFlowSpec().steps(ragFlowSpec().state);
export const RAG_LABELS = D.flow.steps.map((x) => x.box);
