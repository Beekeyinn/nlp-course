import { useMemo } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import { useReduced } from "../useReduced.js";
import "./rag-flow.css";

// RAG pipeline on StageFlow, one stage per step. data = ragData(subject.data) from subjects/u6-shared.js; every number printed comes from it.
// Lanes: ["index","query"] (also either alone) or ["closed","rag"]. Lane frames name the lane in words; no concept colour is used.

const NONE = {}; // StageFlow values: every string here is final, no {{ }}.
const LANES = { "index,query": 1, query: 1, index: 1, "closed,rag": 1 };
const LIFT = 44; // loop arc clears the row

// Only dialog lines go through MathText, so only they escape a literal dollar; box text and the data strip are plain (an escape there would print the backslash).
const dollar = (t) => String(t).replace(/\$/g, "\\$");
const io = (input, output) => ({ input: input.map(([name, value]) => ({ name, value })), output: output.map(([name, value]) => ({ name, value })) });
const ids = (list) => list.join(", ");
const probe = (s) => boxSize({ label: s.label, op: s.op, out: s.out, lines: s.body?.lines, grid: s.body?.grid, width: s.width });
const edge = (a, b, packet, extra) => ({ id: `${a.id}-${b.id}`, source: a.id, target: b.id, packet, ...extra });
// Loop edge lights with its source stage only when the answer abstains; at 999 no step reaches it.
const unlit = (d) => (d.abstain ? {} : { at: 999 });
const chain = (list, packets) => list.slice(1).map((s, i) => edge(list[i], s, packets[i]));

// Centre every box in its row so straight edges run level. Explicit y beats StageFlow's top-aligned rows.
function level(stages, rowGap) {
  const high = [];
  for (const s of stages) high[s.row] = Math.max(high[s.row] ?? 0, probe(s).h);
  const tops = high.reduce((t, h, i) => [...t, i === 0 ? 0 : t[i - 1] + high[i - 1] + rowGap], []);
  return stages.map((s) => ({ ...s, y: tops[s.row] + (high[s.row] - probe(s).h) / 2 }));
}

// Offline lane: documents, chunk windows, embed, store. Box ids carry the lane prefix of the caller.
function indexLane(d) {
  const c = d.chunking;
  const docsN = c.docCount ?? d.docs.length;
  const stored = c.total;
  // Windows of the first document (spans). Without spans the rows are one per chunk, two columns to match the header: no invented start.
  const winRows = c.spans ? c.spans.map((s) => [`window ${s.index + 1}`, String(s.start), String(s.end)]) : d.chunks.map((x) => [x.id, String(x.words)]);
  const per = c.perDoc;
  const same = !per || per.every((p) => p.count === per[0].count);
  const first = per && per.length > 1 ? `${per[0].id}: ` : "";
  const perLines = per && !same ? per.map((p) => `${p.id}: ${p.words} words, ${p.count} chunks.`) : [];
  return [
    {
      id: "docs",
      label: "Documents",
      op: "collect the sources",
      out: docsN ? `${docsN} documents` : "the corpus",
      body: { lines: c.length ? [`one document: ${c.length} words`] : [] },
      lines: [docsN ? `The corpus holds ${docsN} documents.` : "The corpus is the set of source passages.", ...(c.length ? [`One document has ${c.length} words.`] : [])],
      io: io([], [["Documents", docsN ? String(docsN) : "corpus"]]),
    },
    {
      id: "chunk",
      label: "Chunk",
      op: c.size ? `size ${c.size}, overlap ${c.overlap}` : "split into passages",
      out: same ? `${c.count} chunks per document` : `${stored} chunks in all`,
      body: { lines: [c.spans ? `${first}window · start · end (words)` : "chunk · words"], grid: winRows, gridLabel: c.spans ? `Chunk windows in words${first ? `, ${per[0].id}` : ""}` : "Words per chunk" },
      lines: [
        ...(c.size ? [`Stride = size - overlap = ${c.size} - ${c.overlap} = ${c.stride} words.`] : []),
        ...(perLines.length ? perLines : c.spans ? [`A ${c.length}-word document is cut into ${c.count} windows; the last is clipped.`] : []),
        ...(!c.spans ? [`The corpus is cut into ${c.count} chunks.`] : []),
        ...(c.spans ? [`${first}windows:`] : []),
        ...winRows.map(([n, s, e]) => (e === undefined ? `${n}: ${s} words` : `${n}: words ${s} to ${e}`)),
      ],
      io: io([["Documents", docsN ? String(docsN) : "corpus"]], same ? [["Chunks per document", String(c.count)]] : [["Chunks in all", String(stored)]]),
    },
    {
      id: "embed",
      label: "Embed chunks",
      op: "text to vector",
      out: `${stored} vectors`,
      body: { lines: ["one vector per chunk"] },
      lines: [`Each of the ${stored} chunks becomes one vector.`],
      io: io([["Chunks", String(stored)]], [["Vectors", String(stored)]]),
    },
    {
      id: "index",
      label: "Index",
      op: "store vectors and text",
      out: `${stored} chunks stored`,
      body: { lines: ["searchable by vector"] },
      lines: [`The ${stored} vectors are stored with their chunk text, ready to search.`],
      io: io([["Vectors", String(stored)]], [["Stored chunks", String(stored)]]),
    },
  ];
}

// Query stages; p = box id prefix so two lanes never share an id.
const queryStage = (d, p) => ({
  id: `${p}query`,
  label: "Query",
  op: "the question",
  out: "question asked",
  body: { lines: [d.question] },
  lines: [dollar(d.question)],
  io: io([], [["Question", d.question]]),
});
const embedStage = (p) => ({
  id: `${p}embed-q`,
  label: "Embed query",
  op: "same model as the chunks",
  out: "query vector",
  body: { lines: ["question to vector"] },
  lines: ["The question is embedded with the same model as the chunks, so the two can be compared."],
  io: io([["Question", "text"]], [["Query vector", "built"]]),
});
const retrieveStage = (d, p) => {
  const names = d.retrieved.map((t) => t.id);
  return {
    id: `${p}retrieve`,
    label: `Retrieve top ${d.topK}`,
    op: "score every chunk",
    out: `top ${d.topK}: ${ids(names)}`,
    body: { lines: ["chunk · score"], grid: d.retrieved.map((t) => [t.id, fmt(t.score)]), hi: { row: 0 }, gridLabel: "Retrieval score per chunk" },
    lines: [
      "Each chunk is scored against the query; the best k are kept.",
      ...d.retrieved.map((t) => `${t.rank}. ${t.id}: score ${fmt(t.score)}`),
      `After rerank by coverage: ${ids(d.reranked.map((x) => x.id))}.`,
    ],
    io: io([["Query vector", "built"]], [[`Top ${d.topK}`, d.retrieved.map((t) => `${t.id} ${fmt(t.score)}`).join(", ")]]),
  };
};
const promptStage = (d, p) => {
  const segs = d.prompt.segments;
  return {
    id: `${p}prompt`,
    label: "Build prompt",
    op: "rule + context + question",
    out: `${d.prompt.total} tokens`,
    body: { lines: ["part · tokens"], grid: [...segs.map((s) => [s.label, String(s.tokens)]), ["Total", String(d.prompt.total)]], hi: { row: segs.length }, gridLabel: "Prompt tokens per part" },
    lines: [`A token here is one word. The prompt has ${d.prompt.total} tokens in all.`, ...segs.map((s) => `${s.label}: ${s.tokens} tokens`)],
    io: io([[`Top ${d.topK} chunks`, ids(d.retrieved.map((t) => t.id))]], [["Prompt tokens", String(d.prompt.total)]]),
  };
};
const generateStage = (d, p, closed) => {
  const text = closed ? d.closed.text : d.answer.text;
  const abstained = !closed && d.answer.abstain;
  return {
    id: `${p}generate`,
    label: "Generate",
    op: closed ? "write from memory alone" : "write from the context",
    out: closed ? "closed-book answer" : abstained ? "abstains" : `cites ${ids(d.answer.cites)}`,
    body: { lines: [text] },
    lines: [dollar(text)],
    io: io([[closed ? "Context" : "Prompt", closed ? "none" : `${d.prompt.total} tokens`]], [["Answer", text]]),
  };
};
const checkStage = (d, p, closed) => {
  const g = closed ? d.closed.grounded : d.grounded;
  const rows = g.sentences.map((s, i) => [`S${i + 1}`, s.noContent ? "none" : fmt(s.support), s.noContent ? "n/a" : s.supported ? "yes" : "no"]);
  const out = g.scoredCount ? `${g.supportedCount} of ${g.scoredCount} supported` : "nothing to check";
  return {
    id: `${p}check`,
    label: closed ? "Check against the corpus" : "Cite and check",
    op: `supported at ${fmt(g.threshold)} or more`,
    out,
    body: { lines: ["sentence · support · supported"], grid: rows, gridLabel: "Support per answer sentence" },
    lines: [
      `Threshold: ${fmt(g.threshold)}.`,
      ...g.sentences.map((s, i) => `S${i + 1}: ${s.noContent ? "no content words" : `support ${fmt(s.support)}${s.chunk ? ` in ${s.chunk}` : ""}, ${s.supported ? "supported" : "not supported"}`}`),
      ...(g.scoredCount ? [`${g.supportedCount} of ${g.scoredCount} sentences supported: ${fmt(g.fraction)}.`] : []),
    ],
    io: io([["Answer", closed ? d.closed.text : d.answer.text]], [["Supported", g.scoredCount ? `${g.supportedCount} of ${g.scoredCount}` : "none"], ["Rate", g.scoredCount ? fmt(g.fraction) : "none"]]),
  };
};

// Index lane above the query lane; index box sits over the retrieve box so the store edge drops straight down.
function indexQuery(d, lanes) {
  const hasIdx = lanes.includes("index");
  const hasQ = lanes.includes("query");
  const idx = hasIdx ? indexLane(d).map((s, i) => ({ ...s, col: i, row: 0 })) : [];
  const off = hasIdx ? 1 : 0;
  const q = hasQ
    ? [queryStage(d, ""), embedStage(""), retrieveStage(d, ""), promptStage(d, ""), generateStage(d, "", false), checkStage(d, "", false)].map((s, i) => ({ ...s, col: i + off, row: hasIdx ? 1 : 0 }))
    : [];
  if (hasIdx && hasQ) {
    const w = Math.max(probe(idx[3]).w, probe(q[2]).w);
    idx[3].width = w;
    q[2].width = w;
  }
  const edges = [...chain(idx, ["documents", `${d.chunking.total} chunks`, `${d.chunking.total} vectors`])];
  if (hasQ) {
    edges.push(...chain(q, ["question", "query vector", `top ${d.topK} chunks`, `${d.prompt.total} tokens`, "answer"]));
    if (hasIdx) edges.push(edge(idx[3], q[2], "chunk vectors", { fromSide: "bottom", toSide: "top" }));
    edges.push({ id: "abstain", source: "check", target: "query", route: "loop", packet: "insufficient: abstain", lift: LIFT, ...unlit(d) });
  }
  const groups = [
    ...(hasIdx ? [{ id: "lane-index", label: "Index lane (offline)", nodeIds: idx.map((s) => s.id) }] : []),
    ...(hasQ ? [{ id: "lane-query", label: "Query lane (online)", nodeIds: q.map((s) => s.id) }] : []),
  ];
  return { stages: [...idx, ...q], edges, groups };
}

// Closed-book lane above the RAG lane: same question, same check; the only change is whether retrieval feeds the prompt.
function closedRag(d) {
  const c = [queryStage(d, "c-"), generateStage(d, "c-", true), checkStage(d, "c-", true)].map((s, i) => ({ ...s, col: [0, 3, 4][i], row: 0 }));
  const r = [queryStage(d, "r-"), retrieveStage(d, "r-"), promptStage(d, "r-"), generateStage(d, "r-", false), checkStage(d, "r-", false)].map((s, i) => ({ ...s, col: i, row: 1 }));
  const edges = [
    ...chain(c, ["question only", "closed-book answer"]),
    ...chain(r, ["question", `top ${d.topK} chunks`, `${d.prompt.total} tokens`, "answer"]),
    { id: "abstain", source: "r-check", target: "r-query", route: "loop", packet: "insufficient: abstain", lift: LIFT, ...unlit(d) },
  ];
  const groups = [
    { id: "lane-closed", label: "Closed book (no retrieval)", nodeIds: c.map((s) => s.id) },
    { id: "lane-rag", label: "RAG (retrieve first)", nodeIds: r.map((s) => s.id) },
  ];
  return { stages: [...c, ...r], edges, groups };
}

function build(d, lanes) {
  const key = lanes.join(",");
  if (!Object.hasOwn(LANES, key)) throw new Error(`RagFlow: lanes must be ["index","query"], ["index"], ["query"] or ["closed","rag"], got ${JSON.stringify(lanes)}`);
  if (!d?.retrieved || !d?.prompt || !d?.grounded || !d?.chunking) throw new Error("RagFlow: data must come from ragData()");
  const out = key === "closed,rag" ? closedRag(d) : indexQuery(d, lanes);
  return { ...out, stages: level(out.stages, 72) };
}

// Support result in words for one answer. Abstain and "nothing to score" never print "0 of 0".
const verdict = (g, who, abstained) => {
  if (abstained) return `${who} abstains, so no sentence is scored`;
  if (!g.scoredCount) return `${who} has no sentence with content words to check`;
  return `${g.supportedCount} of ${g.scoredCount} ${who} sentences supported`;
};

// sr-only totals per lane set: only the figures that lane set actually shows.
function totals(name, d, key) {
  const parts = [];
  if (key === "index") {
    parts.push(`${d.chunking.total} chunks stored`);
    if (d.chunking.docCount) parts.push(`from ${d.chunking.docCount} documents`);
  } else if (key === "closed,rag") {
    parts.push(`closed book: ${verdict(d.closed.grounded, "the closed-book answer", false)}`);
    parts.push(`top ${d.topK} retrieved, prompt of ${d.prompt.total} tokens`);
    parts.push(`RAG: ${verdict(d.grounded, "the RAG answer", d.abstain)}`);
  } else {
    if (key === "index,query") parts.push(`${d.chunking.total} chunks stored`);
    parts.push(`top ${d.topK} retrieved`, `prompt of ${d.prompt.total} tokens`);
    parts.push(d.abstain ? "the answer abstains, so no sentence is scored" : verdict(d.grounded, "answer", false));
  }
  return `${name} totals: ${parts.join(", ")}.`;
}

/**
 * RAG pipeline, one stage per step. Without `step`: the end state when animate is false or motion is reduced, the first stage otherwise.
 * `lanes` picks the stages shown; a bad lane list or data not from ragData() throws for the enclosing boundary.
 */
export default function RagFlow({ step, animate = true, data, lanes = ["index", "query"], label }) {
  const reduced = useReduced();
  const key = lanes.join(",");
  const spec = useMemo(() => build(data, key.split(",")), [data, key]);
  const last = spec.stages.length - 1;
  const shown = step ?? (animate && !reduced ? 0 : last);
  const at = Math.min(Math.max(shown, 0), last);
  const name = label ?? (key === "closed,rag" ? "Closed book against RAG" : "RAG pipeline");
  const summary = totals(name, data, key);
  return (
    <div className="rag">
      <StageFlow stages={spec.stages} edges={spec.edges} groups={spec.groups} step={shown} values={NONE} rowGap={72} animate={animate} label={name} />
      <StepData label={`${name}: data at this step`} {...spec.stages[at].io} />
      <p className="sr-only">
        {summary}
      </p>
    </div>
  );
}
