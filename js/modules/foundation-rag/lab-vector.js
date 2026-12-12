// Lab 6: vector search, exact (brute force) vs approximate (IVF: probe a few cells). Seeded 2-D points. Numbers: js/core/rag.js.
import { exactSearch, ivfSearch, kmeans, makePoints, probeCurve, recallOf } from "../../core/rag.js";
import { dfn, h, s, store } from "../../ui/dom.js";
import { controls, numField, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

// Anchor of the lab figure: the data-flow chips link here (#/foundation-rag/vector-lab).
export const VECTOR_LAB_ID = "foundation-rag-vector-lab";

export const POINTS = makePoints(60, { clusters: 6, seed: 7, spread: 0.9 });
const SIZE = 360;
const LO = -5;
const HI = 5;
const px = (x) => 30 + (300 * (x - LO)) / (HI - LO);
const py = (y) => 330 - (300 * (y - LO)) / (HI - LO);
const indexes = new Map();
const indexFor = (c) => indexes.get(c) ?? indexes.set(c, kmeans(POINTS, c)).get(c);
const clamp = (v) => Math.max(LO, Math.min(HI, v));

export const createVector = () => store({ cells: 6, nprobe: 1, k: 5, qx: 2, qy: 1.2 });

/** Search results for the current state (shared by the lab and the data-flow). */
export function deriveVector(sv) {
  const idx = indexFor(sv.cells);
  const q = [sv.qx, sv.qy];
  const exact = exactSearch(POINTS, q, sv.k);
  const r = ivfSearch(POINTS, idx, q, sv.k, sv.nprobe);
  const order = ivfSearch(POINTS, idx, q, sv.k, sv.cells).probed;
  const found = new Set(r.top.map((t) => t.i));
  return { idx, q, exact, r, order, found, missed: exact.filter((e) => !found.has(e.i)).map((e) => e.i), recall: recallOf(r.top, exact), pc: probeCurve(POINTS, idx, q, sv.k) };
}

/** Editors bound to the vector store. keys: cells, nprobe, k, qx, qy. Returns field elements. */
export function vectorFields(st, keys, env) {
  const s0 = st.get();
  const make = {
    cells: () => selectField("Cells in the index", [[3, "3"], [4, "4"], [6, "6"], [8, "8"]], s0.cells, (v) => st.set({ cells: Number(v), nprobe: Math.min(st.get().nprobe, Number(v)) })),
    nprobe: () => rangeField("Cells probed (nprobe)", { min: 1, max: s0.cells, step: 1, value: s0.nprobe }, (nprobe) => st.set({ nprobe })),
    k: () => rangeField("Neighbours wanted (k)", { min: 1, max: 10, step: 1, value: s0.k }, (k) => st.set({ k })),
    qx: () => numField("Query x", s0.qx, (v) => st.set({ qx: clamp(v) }), { min: LO, max: HI, step: 0.5 }),
    qy: () => numField("Query y", s0.qy, (v) => st.set({ qy: clamp(v) }), { min: LO, max: HI, step: 0.5 }),
  };
  const fields = keys.map((k) => [k, make[k]()]);
  env.track(
    st.on((sv) =>
      fields.forEach(([k, f]) => {
        if (k === "nprobe") f.setMax(sv.cells);
        f.sync(sv[k]);
      }),
    ),
  );
  return fields.map(([, f]) => f.el);
}

export function buildVectorLab(body, env, st) {
  const { ctx } = env;
  const fig = env.visual(body, "vector-search", {
    title: "Exact versus approximate vector search",
    caption: `${dfn("exact search")} compares the query with every point. An ${dfn("ivf index")} first groups points into cells around centres (square marks), then scans only the nearest ${dfn("nprobe")} cells. It is faster but can miss a true neighbour that sits in a skipped cell. ${dfn("recall")} counts how many of the true neighbours it found. Toy: 2-D points and Euclidean distance (for unit-length vectors this ranks like cosine).`,
  });
  fig.parentElement.id = VECTOR_LAB_ID;
  const plotEl = h("div", { class: "vs-plot" });
  const curveEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(
    controls(...vectorFields(st, ["cells", "nprobe", "k", "qx", "qy"], env)),
    h("div", { class: "lab-grid" }, plotEl, h("div", {}, h("p", { class: "mini-h" }, "Recall and share of points scanned, by cells probed"), curveEl)),
    h("ul", { class: "legend-list" }, ...[
      "Filled dot: scanned by the index. Hollow dot: skipped.",
      "Solid ring: a true neighbour the index found. Dashed ring: a true neighbour it missed.",
      "Square: cell centre (filled = probed). Cross: the query. Click the plot to move the query.",
    ].map((t) => h("li", {}, t))),
    dl,
  );
  const curve = ctx.plots.linePlot(curveEl, [{ name: "recall", points: [[1, 0], [2, 0]], colorVar: "--ink" }], { xDomain: [1, 6], yDomain: [0, 1], xLabel: "cells probed", title: "Recall by cells probed" });

  function draw(sv) {
    const V = deriveVector(sv);
    const [x, y] = V.q;
    const scanned = new Set(V.r.candidates);
    const svg = s("svg", { viewBox: `0 0 ${SIZE} ${SIZE}`, class: "vs-svg", role: "img", "aria-label": `Scatter of ${POINTS.length} points with ${sv.cells} index cells; the query is at ${x}, ${y}. Numbers are listed below the plot.` });
    svg.append(s("rect", { x: 30, y: 30, width: 300, height: 300, class: "vs-frame" }));
    POINTS.forEach((p, i) => svg.append(s("circle", { cx: px(p[0]), cy: py(p[1]), r: 4, class: scanned.has(i) ? "vs-pt is-scanned" : "vs-pt" })));
    V.exact.forEach((e) => svg.append(s("circle", { cx: px(POINTS[e.i][0]), cy: py(POINTS[e.i][1]), r: 8, class: V.found.has(e.i) ? "vs-ring" : "vs-ring is-missed" })));
    V.idx.centroids.forEach((ce, j) => svg.append(s("rect", { x: px(ce[0]) - 6, y: py(ce[1]) - 6, width: 12, height: 12, class: V.r.probed.includes(j) ? "vs-cell is-probed" : "vs-cell" })));
    svg.append(s("path", { d: `M${px(x) - 9} ${py(y)}H${px(x) + 9}M${px(x)} ${py(y) - 9}V${py(y) + 9}`, class: "vs-q" }), s("text", { x: px(x) + 11, y: py(y) - 9, class: "vs-qt" }, "q"));
    svg.addEventListener("click", (e) => {
      const b = svg.getBoundingClientRect();
      const ux = ((e.clientX - b.left) / b.width) * SIZE;
      const uy = ((e.clientY - b.top) / b.height) * SIZE;
      st.set({ qx: clamp(Math.round(((ux - 30) / 300) * (HI - LO) * 2) / 2 + LO), qy: clamp(Math.round(((330 - uy) / 300) * (HI - LO) * 2) / 2 + LO) });
    });
    plotEl.replaceChildren(svg);

    curve.update(
      [
        { name: "recall", points: V.pc.map((p) => [p.nprobe, p.recall]), colorVar: "--ink" },
        { name: "scanned", points: V.pc.map((p) => [p.nprobe, p.scanned / POINTS.length]), colorVar: "--ink-muted", dash: true },
      ],
      { xDomain: [1, sv.cells], yDomain: [0, 1] },
    );
    renderValues(
      dl,
      {
        "points N": String(POINTS.length),
        query: V.q,
        "cells probed (nearest centres first)": V.r.probed.map((j) => j + 1).join(", "),
        "points scanned: index, brute force": [V.r.scanned, POINTS.length],
        "share of points scanned": V.r.scanned / POINTS.length,
        "exact top-k point ids": V.exact.map((e) => e.i).join(", "),
        "index top-k point ids": V.r.top.map((t) => t.i).join(", "),
        "recall@k of the index": V.recall,
        "true neighbours missed": V.missed.length ? V.missed.join(", ") : "none",
        "recall at nprobe = 1, 2, …": V.pc.map((p) => p.recall),
      },
      ["recall@k of the index", "share of points scanned"],
    );
  }
  env.track(st.on(draw));
  draw(st.get());
}
