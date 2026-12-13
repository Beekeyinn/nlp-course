// 6.2.1 figures: embeddings as points, cosine as an angle, the worked search (query moves, cosines tick, top-k lights up), IVF scatter, memory, search routing, data flow.
// Numbers: js/core/rag.js (denseRetrieval, makePoints, kmeans, ivfSearch, probeCurve, indexMemory), tfidf.js cosine, retrieval.js (ivfWork, cosineAngle).
import { cosine } from "../../../core/tfidf.js";
import { denseRetrieval, exactSearch, indexMemory, ivfSearch, kmeans, makePoints, probeCurve, recallOf } from "../../../core/rag.js";
import { cosineAngle, ivfWork } from "../../../core/retrieval.js";
import { T as TEX, s } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { B, E, M, pk } from "../../../modules/foundation-rag/kit.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-2-1.js";
import { subject as ragText } from "../text/u6-2-2.js";
import { bar, bytes, chip, f4, grp, pct } from "../kit.js";

const D = subject.data;
const W = 480;
const H = 360;
const PAD = 24;
const lerp = (a, b, k) => a + (b - a) * k;
const lerpV = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "—");

// ---- toy index, built once ----
const TI = D.toyIndex;
const POINTS = makePoints(TI.points, { clusters: TI.clusters, seed: TI.seed, spread: TI.spread });
const INDEX = kmeans(POINTS, TI.cells);
const EXACT = exactSearch(POINTS, TI.query, TI.k);
const CURVE = probeCurve(POINTS, INDEX, TI.query, TI.k);
const ivfAt = (nprobe) => {
  const r = ivfSearch(POINTS, INDEX, TI.query, TI.k, nprobe);
  const found = r.top.filter((t) => EXACT.some((e) => e.i === t.i)).length;
  return { ...r, nprobe, recall: recallOf(r.top, EXACT), found, missed: EXACT.filter((e) => !r.top.some((t) => t.i === e.i)).map((e) => e.i) };
};

/** Numbers the page text, pitfalls and exam checks quote. */
export function vectorFacts() {
  const { a, b, c } = D.slideVectors;
  const dn = denseRetrieval(D.dense.q, D.dense.C, D.dense.k);
  return {
    a, b, c,
    dn,
    ab: { dot: dot(a, b), cos: cosine(a, b) },
    ac: { dot: dot(a, c), cos: cosine(a, c) },
    norms4: [a, b, c].map((v) => Math.sqrt(dot(v, v))),
    parallel: { dot: dot([1, 1], [2, 2]), cos: cosine([1, 1], [2, 2]) },
    one: ivfAt(1),
    two: ivfAt(2),
    curve: CURVE,
    n: POINTS.length,
    mem: indexMemory(D.memory),
    small: indexMemory(D.scale),
    work: ivfWork(D.scale),
  };
}

// ---- SVG scenes ----
const frameOf = (dom) => {
  const [x0, x1] = dom.x;
  const [y0, y1] = dom.y;
  const u = Math.min((W - 2 * PAD) / (x1 - x0), (H - 2 * PAD) / (y1 - y0));
  const [ox, oy] = [(W - u * (x1 - x0)) / 2, (H - u * (y1 - y0)) / 2];
  return { X: (x) => ox + (x - x0) * u, Y: (y) => H - oy - (y - y0) * u };
};

// arrow from (x0, y0) to (x1, y1) with a drawn head; returns set(x0, y0, x1, y1)
function arrow(group, cls) {
  const line = s("line", { class: `u6-arrow ${cls}` });
  const head = s("polygon", { class: `u6-head ${cls}` });
  group.append(line, head);
  return (x0, y0, x1, y1) => {
    for (const [k, v] of Object.entries({ x1: x0, y1: y0, x2: x1, y2: y1 })) line.setAttribute(k, v);
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 2) return head.setAttribute("points", "");
    const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
    const [bx, by] = [x1 - ux * 10, y1 - uy * 10];
    head.setAttribute("points", `${x1},${y1} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}`);
  };
}

const svgOf = (label, size = [W, H]) => {
  const svg = s("svg", { viewBox: `0 0 ${size[0]} ${size[1]}`, class: "u1-svg u6-svg", role: "img", "aria-label": label });
  svg.style.setProperty("--w", size[0]);
  return svg;
};

// sc: { dom, q, qFrom?, chunks: [{ id, name, v }], top?: indices, wedge?: chunk index }
// Moves from the previous scene's positions (q: previous q, else qFrom); cosines are recomputed every frame, so they tick. Top-k lights up once it settles.
function arrowsScene(sc, ctx, info) {
  const { X, Y } = frameOf(sc.dom);
  const prev = info.prev?.scene?.kind === "arrows" ? info.prev.scene : null;
  const [ox, oy] = [X(0), Y(0)];
  const qFrom = prev?.q ?? sc.qFrom ?? sc.q;
  const cosEnd = sc.chunks.map((c) => cosine(sc.q, c.v));
  const rank = (i) => sc.top?.indexOf(i) ?? -1;
  const svg = svgOf(`Query q = [${sc.q.join(", ")}]. Cosine with ${sc.chunks.map((c, i) => `${c.name}: ${f4(cosEnd[i])}`).join(", ")}.${sc.top ? ` Top ${sc.top.length}: ${sc.top.map((i) => sc.chunks[i].name).join(", ")}.` : ""}`);
  svg.append(s("line", { class: "u6-axis", x1: X(sc.dom.x[0]), x2: X(sc.dom.x[1]), y1: oy, y2: oy }), s("line", { class: "u6-axis", x1: ox, x2: ox, y1: Y(sc.dom.y[0]), y2: Y(sc.dom.y[1]) }));
  const wedge = s("path", { class: "u6-wedge" });
  const angle = s("text", { class: "u6-angle", "text-anchor": "middle" });
  const qg = s("g", { class: "u6-q" });
  const setQ = arrow(qg, "u6-q");
  const qLabel = s("text", { class: "u6-tag u6-q", "text-anchor": "start" }, "q");
  const ents = sc.chunks.map((c, i) => {
    const old = prev?.chunks.find((p) => p.id === c.id);
    const g = s("g", { class: "u6-c is-off" });
    const set = arrow(g, "u6-c");
    const label = s("text", { class: "u6-tag", "text-anchor": "start" });
    g.append(label);
    return { c, i, g, set, label, from: old?.v ?? c.v.map((x) => x * 0.05), fresh: !old };
  });
  const driver = s("text", { class: "u6-driver", "aria-hidden": "true" });
  svg.append(wedge, angle, ...ents.map((e) => e.g), qg, qLabel, driver);

  function frame(k) {
    const qv = lerpV(qFrom, sc.q, k);
    setQ(ox, oy, X(qv[0]), Y(qv[1]));
    qLabel.setAttribute("x", X(qv[0]) + 8);
    qLabel.setAttribute("y", Y(qv[1]) - 6);
    for (const e of ents) {
      const v = lerpV(e.from, e.c.v, k);
      e.set(ox, oy, X(v[0]), Y(v[1]));
      e.label.setAttribute("x", X(v[0]) + 8);
      e.label.setAttribute("y", Y(v[1]) - 6);
      const r = rank(e.i);
      e.label.textContent = `${e.c.name}  ${f4(cosine(qv, v))}${k >= 1 && r >= 0 ? `  #${r + 1}` : ""}`;
      e.g.classList.toggle("is-top", k >= 1 && r >= 0);
      e.g.classList.toggle("is-off", !(k >= 1 && r >= 0));
    }
    const w = sc.wedge == null ? null : lerpV(ents[sc.wedge].from, ents[sc.wedge].c.v, k);
    if (!w) {
      wedge.removeAttribute("d");
      angle.textContent = "";
      return;
    }
    const [a1, a2] = [Math.atan2(qv[1], qv[0]), Math.atan2(w[1], w[0])];
    const P = (a, r) => [ox + r * Math.cos(a), oy - r * Math.sin(a)];
    const [p1, p2] = [P(a1, 40), P(a2, 40)];
    wedge.setAttribute("d", Math.abs(a2 - a1) < 1e-3 ? "" : `M ${ox} ${oy} L ${p1[0]} ${p1[1]} A 40 40 0 0 ${a2 > a1 ? 0 : 1} ${p2[0]} ${p2[1]} Z`);
    const mid = P((a1 + a2) / 2, 62);
    angle.setAttribute("x", mid[0]);
    angle.setAttribute("y", mid[1]);
    angle.textContent = `${f1(cosineAngle(qv, w))}°`;
  }
  frame(1);
  if (info.animate) {
    info.later(() => {
      ents.filter((e) => e.fresh).forEach((e, n) => ctx.motion.animate(e.g, [{ opacity: 0 }], { dur: 420, ease: "--ease-out", delay: 200 + n * 140 }));
      ctx.motion.tween(driver, 0, 1, { dur: 760, fmt: (k) => (frame(k), "") });
    });
  }
  return scrollRegion("Vector space", svg);
}

// sc: { dom, points: [{ id, name, v, full, near }] } three texts as dots, nearby texts share a colour class
function pointsScene(sc, ctx, info) {
  const { X, Y } = frameOf(sc.dom);
  const svg = svgOf(`Three texts as points. ${sc.points.map((p) => `${p.name} at ${p.full}`).join("; ")}.`);
  svg.append(s("line", { class: "u6-axis", x1: X(sc.dom.x[0]), x2: X(sc.dom.x[1]), y1: Y(0), y2: Y(0) }), s("line", { class: "u6-axis", x1: X(0), x2: X(0), y1: Y(sc.dom.y[0]), y2: Y(sc.dom.y[1]) }));
  const els = sc.points.map((p) => {
    const g = s("g", { class: `u6-dot ${p.near ? "is-near" : "is-far"}` }, s("circle", { cx: X(p.v[0]), cy: Y(p.v[1]), r: 7 }), s("text", { x: X(p.v[0]) + 12, y: Y(p.v[1]) - 2, class: "u6-tag" }, p.name), s("text", { x: X(p.v[0]) + 12, y: Y(p.v[1]) + 14, class: "u6-sub" }, p.full));
    svg.append(g);
    return g;
  });
  if (info.animate && !info.prev?.scene) info.later(() => els.forEach((g, i) => ctx.motion.animate(g, [{ opacity: 0, transform: "scale(0.6)" }], { dur: 360, ease: "--ease-out", delay: i * 160 })));
  return scrollRegion("Texts as points", svg);
}

// Cell j gets its own outline (circle, square, diamond, up/down triangle, hexagon) so cell identity never rests on hue alone.
function cellShape(j, x, y, r) {
  const poly = (pp) => `M ${pp.map(([dx, dy]) => `${(x + dx * r).toFixed(1)} ${(y + dy * r).toFixed(1)}`).join(" L ")} Z`;
  switch (j % 6) {
    case 0: return `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
    case 1: return poly([[-1, -1], [1, -1], [1, 1], [-1, 1]]);
    case 2: return poly([[0, -1.35], [1.35, 0], [0, 1.35], [-1.35, 0]]);
    case 3: return poly([[0, -1.2], [1.2, 0.9], [-1.2, 0.9]]);
    case 4: return poly([[0, 1.2], [1.2, -0.9], [-1.2, -0.9]]);
    default: return poly([[-1, 0], [-0.5, -0.87], [0.5, -0.87], [1, 0], [0.5, 0.87], [-0.5, 0.87]]);
  }
}

// sc: { nprobe, res }: 60 points, true neighbours ringed, scanned points filled. Newly scanned points fill in; a missed true neighbour has a dashed ring.
function ivfScene(sc, ctx, info) {
  const SZ = 440;
  const u = (SZ - 2 * PAD) / 10; // data range -5..5 on both axes
  const [X, Y] = [(x) => PAD + (x + 5) * u, (y) => SZ - PAD - (y + 5) * u];
  const r = sc.res;
  const scanned = new Set(r.candidates);
  const was = new Set(info.prev?.ivf?.scanned ?? []);
  const svg = svgOf(`${POINTS.length} points in ${TI.cells} cells. The index scans ${r.scanned} points in the ${sc.nprobe} nearest cell${sc.nprobe > 1 ? "s" : ""}. ${r.found} of the ${TI.k} true neighbours are found.`, [SZ, SZ]);
  const pts = POINTS.map((p, i) => s("path", { class: `u6-pt cell-${INDEX.assign[i]} ${scanned.has(i) ? "is-scanned" : "is-skipped"}`, d: cellShape(INDEX.assign[i], X(p[0]), Y(p[1]), 5) }));
  svg.append(...pts);
  INDEX.centroids.forEach((c, j) => {
    const probed = r.probed.includes(j);
    svg.append(s("path", { class: `u6-cell cell-${j}${probed ? " is-probed" : ""}`, d: cellShape(j, X(c[0]), Y(c[1]), 12) }), s("text", { class: "u6-cellno", x: X(c[0]), y: Y(c[1]) + 4, "text-anchor": "middle" }, String(j + 1)));
  });
  EXACT.forEach((e) => svg.append(s("circle", { class: `u6-ring${sc.res.top.some((t) => t.i === e.i) ? "" : " is-missed"}`, cx: X(POINTS[e.i][0]), cy: Y(POINTS[e.i][1]), r: 9.5 })));
  const [qx, qy] = [X(TI.query[0]), Y(TI.query[1])];
  svg.append(s("path", { class: "u6-cross", d: `M ${qx - 7} ${qy - 7} L ${qx + 7} ${qy + 7} M ${qx - 7} ${qy + 7} L ${qx + 7} ${qy - 7}` }), s("text", { class: "u6-tag u6-q", x: qx + 10, y: qy - 8 }, "q"));
  if (info.animate && info.prev?.ivf)
    info.later(() => pts.forEach((el, i) => scanned.has(i) && !was.has(i) && ctx.motion.animate(el, [{ opacity: 0.15, transform: "scale(0.3)" }], { dur: 420, ease: "--ease-out", delay: ctx.motion.stagger(i % 12, 500) })));
  return scrollRegion("Index scan", svg);
}

const CELL_LEGEND = [{ t: "scanned point (filled)", cls: "is-win" }, { t: "skipped point (hollow)", cls: "is-off" }, { t: "true neighbour missed", cls: "is-miss" }];

const arrowsState = (sc, rows, extra = {}) => ({ scene: { kind: "arrows", ...sc }, rows: [{ el: (ctx, info) => arrowsScene(sc, ctx, info) }, ...rows], ...extra });

export function vectorStates() {
  const { a, b, c, dn, ab, ac, parallel, mem, small, one, two } = vectorFacts();
  const names = ["assessment review", "appeal grade", "parking permit"];
  const full = (v) => `[${v.slice(0, 2).map((x) => x.toFixed(2)).join(", ")}, …]`;
  const qv = D.dense.q;
  const cs = D.dense.C.map((v, i) => ({ id: `c${i + 1}`, name: `c${i + 1}`, v }));
  const ex = (r) => `${r.scanned} of ${POINTS.length} points scanned (${pct(r.scanned / POINTS.length)})`;
  const ivfRows = (r) => [
    {
      label: `Exact search compares ${POINTS.length} points; this index compares ${r.scanned}`,
      chips: [chip(ex(r), `nprobe = ${r.nprobe}`, null, "is-on", "ivf-scan"), chip(`${r.found} of ${TI.k} true neighbours found`, `recall ${f4(r.recall)}`, null, r.found === TI.k ? "is-win" : "is-miss", "ivf-found")],
    },
  ];
  return [
    {
      scene: { kind: "points" },
      legend: [{ t: "close in meaning", cls: "is-win" }, { t: "far in meaning", cls: "is-off" }],
      rows: [
        {
          el: (ctx, info) =>
            pointsScene(
              { dom: { x: [-0.7, 0.35], y: [-0.6, 0.4] }, points: [a, b, c].map((v, i) => ({ id: i, name: names[i], v, full: full(v), near: i < 2 })) },
              ctx,
              info,
            ),
        },
        { label: "Cosine uses all four numbers", chips: [chip(f4(ab.cos), `${names[0]} and ${names[1]}`, null, "is-win", "cos-ab"), chip(f4(ac.cos), `${names[0]} and ${names[2]}`, null, "is-off", "cos-ac")] },
      ],
      note: "The map shows each vector's first two numbers.",
    },
    arrowsState(
      { dom: { x: [-0.5, 3], y: [-0.5, 2.6] }, q: [1, 1], qFrom: [1, 0], chunks: [{ id: "c1", name: "c1", v: [2, 2] }], wedge: 0 },
      [{ chips: [chip(f4(parallel.cos), "cosine of [1, 1] and [2, 2]", null, "is-win", "par"), chip(String(parallel.dot), "dot product", null, "is-off", "par-dot")] }],
      { note: "Same direction, different length." },
    ),
    arrowsState(
      { dom: { x: [-1.5, 3], y: [-0.5, 3.4] }, q: qv, chunks: cs, top: dn.top },
      [{ label: "Cosine of q with each chunk, best first", chips: dn.order.map((i, r) => chip(`c${i + 1} = [${D.dense.C[i].join(", ")}]`, `cos ${f4(dn.cosines[i])}`, null, r < D.dense.k ? "is-win" : "is-off", `d${i}`)) }],
      { legend: [{ t: "top 2", cls: "is-win" }, { t: "not returned", cls: "is-off" }] },
    ),
    {
      rows: [
        { label: "The embedding model creates the vectors", chips: [chip("embedding model", "creates vectors", "instr", null, "m-emb"), chip("vector database", "stores, searches, filters", "ctx", null, "m-db")] },
        {
          table: {
            caption: "One stored chunk (illustrative row)",
            head: ["vector", "chunk id", "text", "metadata"],
            rows: [[full(a), ragText.data.handbook.chunks[0].id, ragText.data.handbook.chunks[0].text, "source, date, version, permissions"]],
          },
        },
        { label: "Three jobs of the database", chips: [chip("store", "vector + text + metadata", null, "is-on"), chip("search", "nearest vectors", null, "is-on"), chip("filter", "by metadata", null, "is-on")] },
      ],
      legend: [{ t: "model", hue: "instr" }, { t: "database", hue: "ctx" }],
    },
    { ivf: { scanned: one.candidates }, legend: CELL_LEGEND, rows: [{ el: (ctx, info) => ivfScene({ nprobe: 1, res: one }, ctx, info) }, ...ivfRows(one)] },
    {
      ivf: { scanned: two.candidates },
      legend: CELL_LEGEND,
      rows: [
        { el: (ctx, info) => ivfScene({ nprobe: 2, res: two }, ctx, info) },
        ...ivfRows(two),
        { label: `Recall@${TI.k} by cells probed`, bars: CURVE.map((p) => bar(`nprobe ${p.nprobe}`, p.recall, 1, { id: `rc${p.nprobe}` })) },
        { label: "Share of points scanned", bars: CURVE.map((p) => bar(`nprobe ${p.nprobe}`, p.scanned / POINTS.length, 1, { id: `sc${p.nprobe}`, fmt: (x) => pct(x) })) },
      ],
    },
    {
      legend: [{ t: "smaller", cls: "is-win" }],
      rows: [
        { label: `${grp(D.memory.n)} vectors of ${D.memory.dim} numbers (log scale)`, bars: [bar("flat float32", Math.log10(mem.flat), Math.log10(mem.flat), { id: "flat", text: bytes(mem.flat) }), bar(`product quantisation, ${D.memory.pqBytes} bytes each`, Math.log10(mem.pq), Math.log10(mem.flat), { id: "pq", text: bytes(mem.pq) })] },
        { chips: [chip(`${mem.ratio} times smaller`, `${4 * D.memory.dim} bytes ÷ ${D.memory.pqBytes} bytes`, null, "is-win", "ratio")] },
      ],
      note: `Flat: ${grp(D.memory.n)} × ${D.memory.dim} × 4 = ${grp(mem.flat)} bytes. At ${grp(D.scale.n)} vectors of ${D.scale.dim} numbers: ${bytes(small.flat)} flat, ${bytes(small.pq)} compressed.`,
    },
    {
      legend: [{ t: "query", hue: "query" }, { t: "search type", hue: "ctx" }],
      rows: [
        { label: "An exact code", chips: [chip("error ERR_4031 on login", "query", "query"), chip("keyword search", "keyword", "ctx", "is-win")] },
        { label: "A paraphrase", chips: [chip("how do I appeal my grade?", "query", "query"), chip("semantic search", "semantic", "ctx", "is-win")] },
        { label: "A mixed question", chips: [chip("why does ERR_4031 appear when I appeal my grade?", "query", "query"), chip("hybrid retrieval", "hybrid", "ctx", "is-win")] },
      ],
    },
  ];
}

export const vectorFigure = rowsFigure(() => vectorStates());

// ---- data flow: question to chunks ----
const Q = ragText.data.handbook.question;

export function searchFlowSpec() {
  const st = { dim: D.memory.dim, work: ivfWork(D.scale), n: D.scale.n, k: TI.k, cells: D.scale.cells, nprobe: D.scale.nprobe };
  const F = D.flow.steps;
  const boxes = [
    B("q", "Question", 0, 0, null, () => M(TEX`q=\text{the user's question}`, "the question arrives as plain text.", { question: Q })),
    B("emb", "Embedding model", 1, 0, null, (x) => M(TEX`\mathbf{q}=f_{\text{embed}}(q)\in\mathbb{R}^{d}`, "the same model that embedded the chunks turns the question into one vector of d numbers.", { "vector length d": String(x.dim) })),
    B("idx", "Vector index", 2, 0, null, (x) => M(TEX`\cos(\mathbf{q},c)=\dfrac{\mathbf{q}\cdot c}{\lVert \mathbf{q}\rVert\,\lVert c\rVert}`, "score the query against stored vectors; an ANN index scans only the nearest cells.", { "exact comparisons": grp(x.n), [`IVF, ${x.nprobe} of ${x.cells} cells`]: grp(x.work) })),
    B("filt", "Filter and top-k", 2, 1, null, (x) => M(TEX`\text{top-}k=\text{the }k\text{ best scores among eligible chunks}`, "metadata filters drop chunks the user may not see or that are out of date; the k best remain.", { k: String(x.k) })),
    B("rerank", "Reranker", 1, 1, null, () => M(TEX`\text{rerank}(c_1,\dots,c_k)`, "a slower model reads the question with each short-listed chunk and reorders the list.", {})),
    B("chunks", "Chunks", 0, 1, null, (x) => M(TEX`\{c_{(1)},\dots,c_{(k)}\}`, "the chunk texts, with ids, go on to the prompt.", { returned: String(x.k) })),
  ];
  const edges = [
    E("q", "emb", () => "1 string"),
    E("emb", "idx", (x) => `1 × ${x.dim}`),
    E("idx", "filt", (x) => `${grp(x.work)} scores`),
    E("filt", "rerank", (x) => `${x.k} ids`),
    E("rerank", "chunks", (x) => `${x.k} chunks`),
  ];
  const steps = (x) => [
    { caption: F[0].caption, active: ["q"], packets: [pk("q>emb", "text")], values: { question: Q } },
    { caption: F[1].caption, active: ["emb"], packets: [pk("emb>idx", "vector")], values: { "vector shape": `1 × ${x.dim}` } },
    { caption: `${F[2].caption} About ${grp(x.work)} comparisons instead of ${grp(x.n)}.`, active: ["idx"], packets: [pk("idx>filt", "scores")], values: { "IVF comparisons": grp(x.work), "exact comparisons": grp(x.n) } },
    { caption: F[3].caption, active: ["filt"], packets: [pk("filt>rerank", "ids + metadata")], values: { k: String(x.k) } },
    { caption: F[4].caption, active: ["rerank"], packets: [pk("rerank>chunks", "reordered ids")], values: { "ids reordered": String(x.k) } },
    { caption: F[5].caption, active: ["chunks"], packets: [], values: { chunks: `${x.k} with ids` } },
  ];
  return { boxes, edges, steps, state: st };
}

export const searchFlow = dataflowFigure(searchFlowSpec());
export const searchSteps = () => searchFlowSpec().steps(searchFlowSpec().state);
export const SEARCH_LABELS = D.flow.steps.map((x) => x.box);
