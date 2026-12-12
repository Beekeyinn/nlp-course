// Data-flow animations: RAG pipeline, vector search, agent loop. Numbers: js/core/rag.js via derive(). Slides: RAG deck p.4-5, Agentic deck p.13.
import { chunkCount, deadlineCheck } from "../../core/rag.js";
import { T, dfn, h, setText, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, numField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { buildFamilyFlows } from "./flows-families.js";
import { B, E, M, pk, sh } from "./kit.js";
import { POINTS, deriveVector } from "./lab-vector.js";
import { derive } from "./rag-state.js";

// Non-zero terms of a TF-IDF row as "word weight" text; keeps long vectors readable.
const terms = (vocab, row, n = 6) =>
  row
    .map((w, j) => [vocab[j], w])
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([t, w]) => `${t} ${fmt(w, 3)}`)
    .join(", ") || "no known words";

function ragSpec() {
  const D = derive;
  const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;
  const boxes = [
    B("docs", "Documents", 0, 0, null, (s) => M(T`D=\{d_1,\dots,d_m\}`, "the knowledge you want the model to use, split by blank lines.", { documents: D(s).docs.map((d) => `${d.id}: ${words(d.text)} words`).join("; ") })),
    B("chunk", "Chunk", 1, 0, null, (s) => M(T`n_{\text{chunks}}=1+\left\lceil\dfrac{L-c}{c-o}\right\rceil`, "slide a window of c words forward by c − o words; o words repeat so a sentence cut at the edge still appears whole in the next chunk.", { "chunks per document": D(s).docs.map((d) => `${d.id}: ${chunkCount(words(d.text), s.size, Math.min(s.overlap, s.size - 1))}`).join("; "), "chunks N": String(D(s).chunks.length) })),
    B("embed", "Embed: TF-IDF", 2, 0, "--c-emb", (s) => M(T`w_{t,c}=\mathrm{tf}_{t,c}\cdot\log_{10}\dfrac{N}{\mathrm{df}_t}`, "weight a word up when it is frequent in this chunk and rare across chunks. A toy stand-in for a neural embedding.", { "vector length V": String(D(s).r.model?.V ?? 0), "first chunk, top terms": D(s).r.model ? terms(D(s).r.model.vocab, D(s).r.model.tfidf[0]) : "no chunks" })),
    B("index", "Index", 3, 0, null, (s) => M(T`E\in\mathbb{R}^{N\times V}`, "one row per chunk. A vector database stores these rows so they can be searched quickly.", { shape: sh(D(s).chunks.length, D(s).r.model?.V ?? 0), "chunk ids": D(s).chunks.map((c) => c.id).join(", ") })),
    B("query", "Question", 0, 1, null, (s) => M(T`q=\text{the user's question}`, "the question arrives as plain text.", { question: s.query })),
    B("qemb", "Embed question", 1, 1, "--c-q", (s) => M(T`\q{q}=\text{tf-idf of the question, in the same vocabulary}`, "turn the question into a vector with the same recipe as the chunks, so the two can be compared. Words not in the index are dropped.", { "words kept": D(s).r.tokens.join(" ") || "none", "words dropped": D(s).r.unknown.join(" ") || "none" })),
    B("search", "Search: cosine, top-k", 2, 1, null, (s) => M(T`\cos(\q{q},c_i)=\dfrac{\q{q}\cdot c_i}{\lVert \q{q}\rVert\,\lVert c_i\rVert}`, "the angle between the question and each chunk; 1 means the same direction, 0 means no shared words.", { "cosine per chunk": D(s).r.scores, "top-k": D(s).r.top.map((t) => `${t.id} ${fmt(t.score, 4)}`).join(", ") || "none" })),
    B("rerank", "Rerank", 3, 1, null, (s) => M(T`\text{score}=\tfrac12\cos+\tfrac12\,\text{coverage}`, "a second look at only the top-k: coverage is the share of the question's content words found in the chunk. It can reorder the list.", { order: s.rerank ? D(s).rr.map((r) => `${r.id} ${fmt(r.rerankScore, 4)}`).join(", ") || "none" : "rerank is off", "order changed": s.rerank ? (D(s).moved ? "yes" : "no") : "rerank is off" })),
    B("gen", "Generate with citations", 4, 1, null, (s) => M(T`\text{answer}=f(\text{instructions},\text{chunks},q)`, "the model is told to answer only from the chunks and to cite them. This toy copies the best-matching sentences.", { answer: D(s).answer.text, cites: D(s).answer.cites.join(", ") || "none (abstains)" })),
  ];
  const edges = [
    E("docs", "chunk", (s) => `${D(s).docs.length} docs`),
    E("chunk", "embed", (s) => `${D(s).chunks.length} chunks`),
    E("embed", "index", (s) => sh(D(s).chunks.length, D(s).r.model?.V ?? 0)),
    E("query", "qemb", () => "1 string"),
    E("qemb", "search", (s) => sh(D(s).r.model?.V ?? 0)),
    E("index", "search", (s) => sh(D(s).chunks.length, D(s).r.model?.V ?? 0)),
    E("search", "rerank", (s) => sh(D(s).r.top.length, 2)),
    E("rerank", "gen", (s) => sh(D(s).ranked.length, 2)),
  ];
  const steps = (s) => {
    const d = D(s);
    const nV = d.r.model?.V ?? 0;
    return [
      { caption: `Offline: ${d.docs.length} documents are split into chunks of ${s.size} words with ${Math.min(s.overlap, s.size - 1)} words of overlap.`, active: ["docs", "chunk"], packets: [pk("docs>chunk", "docs", null), pk("chunk>embed", "chunks", null)], values: { "chunks N": String(d.chunks.length) } },
      { caption: "Each chunk becomes a TF-IDF vector and is stored in the index.", active: ["embed", "index"], packets: [pk("embed>index", "E", "--c-emb")], values: { "vector length V": String(nV) } },
      { caption: "Online: the question is turned into a vector with the same recipe.", active: ["query", "qemb"], packets: [pk("query>qemb", "q", "--c-q"), pk("qemb>search", "q", "--c-q")], values: { "words kept": d.r.tokens.join(" ") || "none" } },
      { caption: `Search: cosine similarity to every chunk, keep the top ${s.k}.`, active: ["search"], packets: [pk("index>search", "E", "--c-emb"), pk("search>rerank", "top-k", null)], values: { "cosine per chunk": d.r.scores } },
      { caption: s.rerank ? "Rerank: the top few are rescored with question-word coverage." : "Rerank is switched off, so the cosine order is kept.", active: ["rerank"], packets: [pk("rerank>gen", "ranked", null)], values: { "final order": d.ranked.map((r) => r.id).join(", ") || "none" } },
      { caption: "Generate: the model answers from the chunks and cites their ids.", active: ["gen"], packets: [], values: { answer: d.answer.text } },
    ];
  };
  return { boxes, edges, steps };
}

function vectorSpec() {
  const V = deriveVector;
  const boxes = [
    B("q", "Query vector", 0, 0, "--c-q", (s) => M(T`\q{q}=(x,y)`, "the query is a point in the same space as the data.", { query: V(s).q })),
    B("cent", "Compare with cell centres", 1, 0, null, (s) => M(T`d_j=\lVert \q{q}-\mu_j\rVert`, "distance from the query to each cell's centre (the mean of its points).", { "cells C": String(s.cells), "nearest cells, in order": V(s).order.map((j) => j + 1).join(", ") })),
    B("probe", "Pick nprobe cells", 2, 0, null, (s) => M(T`\text{probe}=\text{the }n_{\text{probe}}\text{ nearest cells}`, "only these cells will be searched; the rest are skipped.", { nprobe: String(s.nprobe), "cells probed": V(s).r.probed.map((j) => j + 1).join(", ") })),
    B("gather", "Gather their points", 3, 0, null, (s) => M(T`\text{candidates}=\bigcup_{j\in\text{probe}}\text{cell}_j`, "the points that live in the probed cells.", { "candidates scanned": String(V(s).r.scanned), "of N points": String(POINTS.length) })),
    B("brute", "Brute force: all points", 1, 1, null, (s) => M(T`\text{exact top-}k=\arg\min_i \lVert \q{q}-p_i\rVert`, "compare with every point. Always right, but slow when N is large.", { "exact top-k ids": V(s).exact.map((e) => e.i).join(", ") })),
    B("rank", "Rank candidates → top-k", 3, 1, null, (s) => M(T`\text{recall@}k=\dfrac{|\text{index top-}k\cap\text{exact top-}k|}{k}`, "how many of the true neighbours the shortcut found.", { "index top-k ids": V(s).r.top.map((t) => t.i).join(", "), "recall@k": V(s).recall })),
  ];
  const edges = [
    E("q", "cent", () => sh(2)),
    E("cent", "probe", (s) => sh(s.cells)),
    E("probe", "gather", (s) => sh(s.nprobe)),
    E("gather", "rank", (s) => sh(V(s).r.scanned, 2)),
    E("q", "brute", () => sh(2)),
    E("brute", "rank", () => sh(POINTS.length, 2)),
  ];
  const steps = (s) => {
    const v = V(s);
    return [
      { caption: "The query is a point; both searches start from it.", active: ["q"], packets: [pk("q>cent", "q", "--c-q"), pk("q>brute", "q", "--c-q")], values: { query: v.q } },
      { caption: `Index path: find the ${s.nprobe} nearest of ${s.cells} cell centres.`, active: ["cent", "probe"], packets: [pk("cent>probe", "cells", null)], values: { "cells probed": v.r.probed.map((j) => j + 1).join(", ") } },
      { caption: `Gather the ${v.r.scanned} points inside those cells and skip the other ${POINTS.length - v.r.scanned}.`, active: ["gather"], packets: [pk("gather>rank", "candidates", null)], values: { "points scanned": String(v.r.scanned) } },
      { caption: "Brute-force path: compare with all points. This is the answer to beat.", active: ["brute"], packets: [pk("brute>rank", "all points", null)], values: { "exact top-k ids": v.exact.map((e) => e.i).join(", ") } },
      { caption: "Rank the candidates. A true neighbour in a skipped cell is lost, so recall can drop below 1.", active: ["rank"], packets: [], values: { "recall@k": v.recall, missed: v.missed.length ? v.missed.join(", ") : "none" } },
    ];
  };
  return { boxes, edges, steps };
}

const DAYS = (n) => `day ${n}`;

function agentSpec() {
  const A = deadlineCheck;
  const boxes = [
    B("goal", "Goal setting", 0, 0, null, (s) => M(T`\text{goal}=\text{answer the deadline question; draft an email if urgent}`, "state what success looks like before acting.", { "urgent when days left ≤": String(s.threshold) })),
    B("plan", "Plan and reason", 1, 0, null, (s) => M(T`\text{plan}=[\text{retrieve policy},\ \text{read release date},\ \text{compute deadline},\ \text{branch}]`, "split the goal into steps and choose a tool for each.", { steps: "4" })),
    B("tools", "Use tools", 2, 0, null, (s) => M(T`\text{tools}=\{\text{RAG search},\ \text{calendar}\}`, "retrieval supplies the policy window; the calendar supplies today's date.", { "policy window (days)": String(s.window), "released on": DAYS(s.release), today: DAYS(s.today) })),
    B("exec", "Execute steps", 2, 1, null, (s) => M(T`\text{deadline}=\text{release}+\text{window},\quad \text{left}=\text{deadline}-\text{today}`, "ordinary arithmetic, done by code, not guessed by the model.", { deadline: DAYS(A(s).deadline), "days left": String(A(s).remaining) })),
    B("review", "Review and adapt", 1, 1, null, (s) => M(T`\text{urgent}=(0\le\text{left}\le t)`, "check the result against the rule. If the window has closed or is nearly closed, change course.", { "window open": A(s).open ? "yes" : "no", urgent: A(s).urgent ? "yes" : "no" })),
    B("gate", "Human approval", 0, 1, null, (s) => M(T`\text{send}\Leftarrow\text{draft}\wedge\text{approved}`, "the agent only drafts the email; a person must approve before anything is sent.", { action: A(s).draft ? "draft an email, wait for approval" : A(s).open ? "no email: plenty of time" : "window closed: say so, do not draft" })),
  ];
  const edges = [
    E("goal", "plan", () => "goal text"),
    E("plan", "tools", () => "4 steps"),
    E("tools", "exec", () => "facts"),
    E("exec", "review", () => "result"),
    E("review", "plan", () => "feedback"),
    E("review", "gate", () => "decision"),
  ];
  const steps = (s) => {
    const a = A(s);
    return [
      { caption: "Goal: answer the question and email the office only if the deadline is close.", active: ["goal"], packets: [pk("goal>plan", "goal", null)], values: { threshold: String(s.threshold) } },
      { caption: "Plan: retrieve the policy, read the release date, compute the deadline, then branch.", active: ["plan"], packets: [pk("plan>tools", "plan", null)], values: {} },
      { caption: `Tools: the policy says ${s.window} days; the result was released on ${DAYS(s.release)}; today is ${DAYS(s.today)}.`, active: ["tools"], packets: [pk("tools>exec", "facts", null)], values: { window: String(s.window), release: String(s.release), today: String(s.today) } },
      { caption: `Execute: deadline = ${s.release} + ${s.window} = ${a.deadline}; days left = ${a.deadline} − ${s.today} = ${a.remaining}.`, active: ["exec"], packets: [pk("exec>review", "result", null)], values: { deadline: String(a.deadline), "days left": String(a.remaining) } },
      { caption: a.draft ? `Review: ${a.remaining} days left is within the ${s.threshold}-day rule, so draft an email and ask for approval.` : a.open ? `Review: ${a.remaining} days left is more than ${s.threshold}, so just report the deadline.` : "Review: the window has already closed, so say so and suggest contacting the office.", active: ["review", "gate"], packets: [pk("review>gate", "decision", null), pk("review>plan", "adapt", null)], values: { urgent: a.urgent ? "yes" : "no" } },
    ];
  };
  return { boxes, edges, steps };
}

/**
 * Read-only chips for inputs that belong to a lab. The lab owns the controls; the diagram only shows what it was built from,
 * so one value is never editable in two places 1,500 px apart. href: deep link to the lab (#/foundation-rag/<anchor>).
 */
function labState(env, st, { items, href, label }) {
  const chips = items.map(([name, get]) => ({ name, get, v: h("span", { class: "fs-v", "data-output": "" }) }));
  const paint = (s) => chips.forEach((c) => setText(c.v, c.get(s)));
  paint(st.get());
  env.track(st.on(paint));
  return h(
    "div",
    { class: "flow-state" },
    h("ul", { class: "flow-chips", "aria-label": "Settings this diagram uses" }, ...chips.map((c) => h("li", { class: "flow-chip" }, h("span", { class: "fs-l" }, c.name), c.v))),
    h("a", { class: "btn", href }, label),
  );
}

// fields: editable controls that live only in this flow. labs: read-only chips + link for lab-owned inputs. readout: live [data-output] summary.
function mountFlow(parent, env, { title, caption, fields = [], labs = null, store: st, spec, open = false, readout }) {
  const body = env.ctx.sections.collapsible(parent, title);
  body.parentElement.open = open;
  const fig = env.visual(body, "dataflow", { caption });
  const root = h("div");
  const dl = h("dl", { class: "st-values" });
  fig.append(...(labs ? [labState(env, st, labs)] : []), ...(fields.length ? [controls(...fields)] : []), ...(readout ? [dl] : []), root);
  if (readout) {
    const show = (s) => renderValues(dl, readout(s));
    show(st.get());
    env.track(st.on(show));
  }
  const df = env.ctx.dataflow.createDataFlow(root, { ...spec(), state: st.get() });
  env.track(st.on((s) => df.update(s)));
  env.track(() => df.destroy());
}

export function buildFlows(body, env, { rag, vec }) {
  mountFlow(body, env, {
    title: "1. RAG pipeline: chunk, embed, index, search, rerank, generate",
    caption: `${dfn("retrieval-augmented generation")} has an offline half (build the index) and an online half (answer one question). The question and chunk settings come from the RAG lab and follow it live. Press Step, and select any box for its math and numbers.`,
    labs: {
      items: [
        ["Question", (s) => s.query.trim() || "(empty)"],
        ["Chunk size", (s) => `${s.size} words`],
        ["Overlap", (s) => `${Math.min(s.overlap, s.size - 1)} words`],
      ],
      href: "#/foundation-rag/rag-lab",
      label: "Edit in the RAG lab",
    },
    readout: (s) => {
      const d = derive(s);
      return {
        "chunks N": String(d.chunks.length),
        "terms in the index (vector length V)": String(d.r.model?.V ?? 0),
        "top-k chunks by cosine": d.r.top.map((t) => t.id).join(", ") || "none",
        "final order": d.ranked.map((t) => t.id).join(", ") || "none",
        "answer cites": d.answer.cites.join(", ") || "none (abstains)",
      };
    },
    store: rag,
    spec: ragSpec,
    open: true,
  });
  mountFlow(body, env, {
    title: "2. Vector search: exact and IVF",
    caption: `The index path scans only the nearest ${dfn("nprobe")} cells; the brute-force path scans everything. Compare their top-k. The cells, nprobe, k and query point come from the vector-search lab and follow it live.`,
    labs: {
      items: [
        ["Cells", (s) => String(s.cells)],
        ["Cells probed (nprobe)", (s) => String(s.nprobe)],
        ["Neighbours (k)", (s) => String(s.k)],
        ["Query (x, y)", (s) => `${s.qx}, ${s.qy}`],
      ],
      href: "#/foundation-rag/vector-lab",
      label: "Edit in the vector-search lab",
    },
    readout: (s) => {
      const v = deriveVector(s);
      return {
        "cells probed (nearest first)": v.r.probed.map((j) => j + 1).join(", "),
        "points scanned: index, brute force": [v.r.scanned, POINTS.length],
        "recall@k of the index": v.recall,
        "true neighbours missed": v.missed.length ? v.missed.join(", ") : "none",
      };
    },
    store: vec,
    spec: vectorSpec,
  });
  buildFamilyFlows(body, env, mountFlow);
  const ag = store({ release: 12, today: 20, window: 10, threshold: 3 });
  const inputs = [
    ["release", "Result released on (day)"],
    ["today", "Today (day)"],
    ["window", "Policy window (days)"],
    ["threshold", "Draft if days left ≤"],
  ].map(([k, label]) => {
    const f = numField(label, ag.get()[k], (v) => ag.set({ [k]: Math.round(v) }), { step: 1, min: 0, max: 10000 });
    env.track(ag.on((s) => f.sync(s[k])));
    return f.el;
  });
  mountFlow(body, env, {
    title: "7. Agent loop: plan, act, observe",
    caption: `An ${dfn("agentic ai", "agent")} repeats goal, plan, tools, execute, review. The numbers are the exam's variant: released on day 12, today day 20, window 10, draft if 3 or fewer days remain.`,
    fields: inputs,
    store: ag,
    spec: agentSpec,
    readout: (s) => {
      const a = deadlineCheck(s);
      return {
        deadline: `day ${a.deadline}`,
        "days elapsed since release": s.today - s.release,
        "days left": a.remaining,
        "within the window": a.open ? "yes" : "no",
        "urgent (days left <= threshold)": a.urgent ? "yes" : "no",
        action: a.action === "draft" ? "draft an email" : a.action === "report" ? "report the deadline only" : "window closed: say so",
        "needs human approval": a.needsApproval ? "yes, before sending" : "no",
      };
    },
  });
}
