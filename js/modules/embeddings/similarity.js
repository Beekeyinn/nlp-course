// Visuals 2 and 3: draggable cosine / dot / Euclidean lab, and "who is nearest?" over the slide words.
import { angleDeg, centerRows, cosine, dot, euclidean, norm, rankBy, scaleVec, subVec } from "../../core/embeddings.js";
import { dfn, h, setText, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { button, checkField, controls, matrixEditor, rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { SLIDE_WORDS } from "./data.js";

// Copy typed values into number inputs without moving the caret of the one being edited.
const sync = (inputs, v) => inputs.forEach((inp, i) => Number(inp.value) !== v[i] && (inp.value = v[i]));

export function buildSimilarity(body, env) {
  const { ctx } = env;
  const st = store({ a: [2, 1], b: [1, 3], k: 3 });
  const fig = env.visual(body, "similarity-lab", {
    title: "Cosine, dot product and Euclidean distance",
    caption: `Drag a tip, click the plot to move the last tip you touched, or type numbers. ${dfn("cosine similarity")} looks at the angle only. The ${dfn("dot product")} and the ${dfn("euclidean distance")} also feel length.`,
  });
  const edA = matrixEditor("a", st.get().a, { cls: "c-emb", name: "Vector a", min: -1e6, max: 1e6, onChange: (a) => st.set({ a }) });
  const edB = matrixEditor("b", st.get().b, { cls: "c-emb", name: "Vector b", min: -1e6, max: 1e6, onChange: (b) => st.set({ b }) });
  const aIn = [...edA.querySelectorAll("input")];
  const bIn = [...edB.querySelectorAll("input")];
  const stretch = rangeField("Stretch b by ×", { min: 1, max: 5, step: 0.5, value: 3, show: (v) => `×${v}` }, (k) => st.set({ k }));
  const presets = controls(
    button("Same direction as a", () => st.set({ b: scaleVec(st.get().a, 1.5) })),
    button("Perpendicular to a", () => st.set({ b: [-st.get().a[1], st.get().a[0]] })),
    button("Opposite to a", () => st.set({ b: scaleVec(st.get().a, -1) })),
  );
  const plotEl = h("div", { class: "lab-plot" });
  const dl = h("dl", { class: "st-values" });
  const dl2 = h("dl", { class: "st-values" });
  const note = h("p", { class: "fld-l", role: "status" });
  fig.append(
    h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, controls(edA, edB), presets, stretch.el), plotEl),
    h("p", { class: "mini-h" }, "The pair as drawn"),
    dl,
    h("p", { class: "mini-h" }, "The same pair after stretching b"),
    dl2,
    note,
  );

  const vecs = (s) => [
    { id: "a", label: "a", x: s.a[0], y: s.a[1], colorVar: "--c-emb" },
    { id: "b", label: "b", x: s.b[0], y: s.b[1], colorVar: "--c-emb" },
  ];
  let dragging = false;
  const plot = ctx.plots.vectorPlot2D(plotEl, vecs(st.get()), {
    domain: [-6, 6],
    step: 0.5,
    size: 380,
    onChange(id, { x, y }) {
      dragging = true; // rebuilding the svg mid-drag would drop the pointer
      st.set({ [id]: [x, y] });
      dragging = false;
    },
  });

  function render(s) {
    const { a, b, k } = s;
    const bk = scaleVec(b, k);
    const cos = cosine(a, b);
    const cosK = cosine(a, bk);
    renderValues(
      dl,
      { "dot a·b": dot(a, b), "length |a|": norm(a), "length |b|": norm(b), "cosine": cos, "angle (degrees)": angleDeg(a, b), "Euclidean distance": euclidean(a, b) },
      ["cosine"],
    );
    renderValues(
      dl2,
      {
        "b′ = k·b": bk,
        "dot a·b′": dot(a, bk),
        "cosine of a and b′": cosK,
        "Euclidean distance a, b′": euclidean(a, bk),
        "cosine unchanged?": Number.isNaN(cos) ? "not defined" : Math.abs(cos - cosK) < 1e-12 ? "yes" : "no",
      },
      ["cosine of a and b′"],
    );
    setText(note, Number.isNaN(cos) ? "A vector of length 0 has no direction, so its cosine is not defined." : "");
    sync(aIn, a);
    sync(bIn, b);
    if (!dragging) plot.setVectors(vecs(s));
  }
  st.on(render);
  render(st.get());
  env.track(() => plot.destroy());
}

// ---- nearest words under three metrics ----

const NAMES = Object.keys(SLIDE_WORDS);
const VECS = Object.values(SLIDE_WORDS);
const list = (r) => r.map((x) => `${x.word} ${fmt(x.score, 3)}`).join(", ");

export function buildNearest(body, env) {
  const { ctx } = env;
  const st = store({ q: [3, 3], centre: false });
  const fig = env.visual(body, "nearest-words", {
    title: "Who is nearest? It depends on the measure",
    caption: `The eight words of the course slide sit on a Gender-Age plane. Move the query q. ${dfn("cosine similarity")}, dot product and Euclidean distance can name different neighbours. Centring subtracts the mean of all eight words first.`,
  });
  const ed = matrixEditor("q (query)", st.get().q, { cls: "c-emb", name: "Query q", min: -1e6, max: 1e6, onChange: (q) => st.set({ q }) });
  const qIn = [...ed.querySelectorAll("input")];
  const cen = checkField("Centre the vectors first", false, (centre) => st.set({ centre }));
  const plotEl = h("div", { class: "lab-plot" });
  const dl = h("dl", { class: "st-values st-wide" });
  const mk = (id, v, draggable) => ({ id, label: id, x: v[0], y: v[1], colorVar: "--c-emb", draggable });
  const all = (s) => [...NAMES.map((w, i) => mk(w, VECS[i], false)), mk("q", s.q, true)];
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, ed, cen.el), plotEl), dl);

  let dragging = false;
  const plot = ctx.plots.vectorPlot2D(plotEl, all(st.get()), {
    domain: [-1, 10],
    step: 0.5,
    size: 380,
    onChange(id, { x, y }) {
      dragging = true;
      st.set({ q: [x, y] });
      dragging = false;
    },
  });

  function render(s) {
    const { mean, centered } = centerRows(VECS);
    const q = s.centre ? subVec(s.q, mean) : s.q;
    const space = s.centre ? centered : VECS;
    const by = (metric) => rankBy(q, NAMES, space, { metric, k: 3 });
    const [c, d, e] = [by("cosine"), by("dot"), by("euclidean")];
    const agree = new Set([c[0]?.word, d[0]?.word, e[0]?.word]).size === 1;
    renderValues(
      dl,
      {
        "closest by cosine": list(c),
        "closest by dot product": list(d),
        "closest by Euclidean distance": list(e),
        "same nearest word under all three?": agree ? `yes: ${c[0].word}` : "no",
      },
      ["same nearest word under all three?"],
    );
    sync(qIn, s.q);
    if (!dragging) plot.setVectors(all(s));
  }
  st.on(render);
  render(st.get());
  env.track(() => plot.destroy());
}
