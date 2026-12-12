// Attention maps (hover flow, temperature), multi-head split/concat/W_O, and the Q3 single-token trap.
import { attention, multiHead, multiHeadScalarSeq, rowSums } from "../../core/attention.js";
import { fmt } from "../../ui/format.js";
import { dfn, h, s, setText, store } from "../../ui/dom.js";
import { checkField, controls, numInput, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { argmax } from "./util.js";
import { D_MODEL, SRC_VOCAB, WO, headSlices, toyEditor } from "./toy.js";

// Query tokens left, key tokens right; line width = weight. The hovered query row is drawn solid.
function fanSvg(weights, tokens, row, col) {
  const [W, H, top, gap] = [260, 40 + 36 * (tokens.length - 1), 22, 36];
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "fan", role: "img", "aria-label": `Attention flow from "${tokens[row]}": ${tokens.map((t, j) => `${t} ${fmt(weights[row][j], 2)}`).join(", ")}` });
  const y = (i) => top + gap * i;
  weights.forEach((r, i) =>
    r.forEach((w, j) => svg.append(s("line", { class: `fan-line${i === row ? " is-on" : ""}${i === row && j === col ? " is-cell" : ""}`, x1: 70, y1: y(i), x2: W - 70, y2: y(j), "stroke-width": 1 + 9 * w }))),
  );
  tokens.forEach((t, i) => svg.append(s("text", { x: 62, y: y(i), "text-anchor": "end", "dominant-baseline": "middle", class: i === row ? "is-on" : "" }, t), s("text", { x: W - 62, y: y(i), "dominant-baseline": "middle" }, t)));
  return svg;
}

function buildHeatmap(body, env, toy) {
  const { ctx } = env;
  const st = store({ tau: 1, scale: true, row: 1, col: null });
  const fig = env.visual(body, "attention-map", {
    title: "Who looks at whom? A self-attention map",
    caption: `An ${dfn("attention map")} for ${dfn("self-attention")}: each row is one word asking, each column a word answering. Hover or focus a cell to follow the flow. Low ${dfn("temperature")} makes rows sharper, high makes them flatter.`,
  });
  const edit = h("div", { class: "ctl-row" });
  toyEditor(edit, toy, "src");
  const tau = rangeField("Temperature τ", { min: 0.25, max: 4, step: 0.05, value: 1, show: (v) => v.toFixed(2) }, (v) => st.set({ tau: v }));
  const sc = checkField("Divide by √d_k", true, (scale) => st.set({ scale }));
  edit.append(tau.el, sc.el);
  const mapEl = h("div", { class: "plot-slot" });
  const fanEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(edit, h("div", { class: "lab-grid" }, mapEl, fanEl), dl);

  let map = null;
  const compute = () => {
    const tokens = toy.get().src;
    const X = tokens.map((w) => SRC_VOCAB[w]);
    return { tokens, ...attention(X, X, X, { scale: st.get().scale, temperature: st.get().tau }) };
  };
  function render() {
    const r = compute();
    const { row, col } = st.get();
    const opts = { rowLabels: r.tokens, colLabels: r.tokens, colorVar: "--c-attn", domain: [0, 1], decimals: 2, caption: "Attention weights, row = query word, column = key word" };
    opts.onHover = (i, j) => {
      if (i === null) return;
      if (i !== st.get().row || j !== st.get().col) st.set({ row: i, col: j });
    };
    if (!map) map = ctx.plots.heatmap(mapEl, r.weights, opts);
    else map.update(r.weights, opts);
    fanEl.replaceChildren(fanSvg(r.weights, r.tokens, Math.min(row, r.tokens.length - 1), col));
    renderValues(dl, {
      "row sums": rowSums(r.weights),
      [`${r.tokens[row]} looks at`]: r.tokens.map((t, j) => `${t} ${fmt(r.weights[row][j], 4)}`).join(", "),
      "strongest links": r.weights.map((w, i) => `${r.tokens[i]}→${r.tokens[argmax(w)]}`).join("  "),
    });
  }
  // Heatmap hover fires inside render's redraw; guard keeps this from looping.
  st.on(render);
  toy.on(render);
  render();
}

function buildMultiHead(body, env, toy) {
  const { ctx } = env;
  const st = store({ n: 2 });
  const fig = env.visual(body, "multihead-maps", {
    title: "Multi-head: split, attend, concatenate, mix",
    caption: `Each ${dfn("head")} reads its own slice of the features, so each draws its own map. ${dfn("concatenation", "Concatenate")}, then ${dfn("w_o", "W_O")} mixes them. Heads specialise because each has its own ${dfn("projection", "projections")} and gets a different learning signal.`,
  });
  const edit = h("div", { class: "ctl-row" });
  toyEditor(edit, toy, "src");
  const pick = selectField("Number of heads h", [[1, "1 head"], [2, "2 heads"], [4, "4 heads"]], 2, (v) => st.set({ n: Number(v) }));
  edit.append(pick.el);
  const mapsEl = h("div", { class: "lab-grid" });
  const catEl = h("div", { class: "plot-slot" });
  const outEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(edit, mapsEl, h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "Concatenated heads"), catEl), h("div", {}, h("p", { class: "mini-h" }, "After × W_O"), outEl)), dl);

  let drawn = { n: 0, maps: [], cat: null, out: null };
  function render() {
    const { n } = st.get();
    const tokens = toy.get().src;
    const X = tokens.map((w) => SRC_VOCAB[w]);
    const dk = D_MODEL / n;
    const r = multiHead(X, headSlices(n), { Wo: WO });
    if (drawn.n !== n) {
      mapsEl.replaceChildren();
      drawn.maps = r.heads.map((_, i) => {
        const slot = h("div", { class: "plot-slot" });
        mapsEl.append(h("div", {}, h("p", { class: "mini-h" }, `Head ${i + 1} reads features ${i * dk + 1}–${(i + 1) * dk}`), slot));
        return ctx.plots.heatmap(slot, r.heads[i].weights, { rowLabels: tokens, colLabels: tokens, colorVar: "--c-attn", domain: [0, 1], decimals: 2, caption: `Head ${i + 1} attention weights` });
      });
      drawn.n = n;
    }
    r.heads.forEach((hd, i) => drawn.maps[i].update(hd.weights, { rowLabels: tokens, colLabels: tokens }));
    const colLabels = r.heads.flatMap((_, i) => Array.from({ length: dk }, (_, c) => `h${i + 1}.${c + 1}`));
    const mo = { rowLabels: tokens, colorVar: "--c-v", decimals: 2 };
    if (!drawn.cat) {
      drawn.cat = ctx.plots.matrixView(catEl, r.concat, { ...mo, colLabels });
      drawn.out = ctx.plots.matrixView(outEl, r.output, { ...mo, colLabels: ["1", "2", "3", "4"] });
    } else {
      drawn.cat.update(r.concat, { ...mo, colLabels });
      drawn.out.update(r.output, mo);
    }
    renderValues(dl, {
      "d_k = d_model / h": String(dk),
      // Live readout of the token selects above: every chosen word shows up here, with the row it changes.
      "chosen words": tokens.join(" "),
      ...Object.fromEntries(tokens.map((t, k) => [`token ${k + 1} (${t}): concat row`, r.concat[k]])),
      [`head 1: weights of ${tokens[0]}`]: r.heads[0].weights[0],
      "each head: Q, K, V": `[${tokens.length}, ${dk}]`,
      "each head: scores": `[${tokens.length}, ${tokens.length}]`,
      "concat": `[${tokens.length}, ${n * dk}]`,
      "W_O": `[${n * dk}, ${D_MODEL}]`,
      "output": `[${tokens.length}, ${D_MODEL}]`,
    });
  }
  st.on(render);
  toy.on(render);
  render();
}

// Exam Q3 as a lab: one token gives weight exactly 1; add a second token and the heads start to differ.
function buildTrap(body, env) {
  const { ctx } = env;
  const st = store({ x: 3, x2: 1, two: false, heads: [{ wq: 2, wk: 1, wv: 1 }, { wq: 1, wk: 2, wv: 3 }] });
  const fig = env.visual(body, "multihead-trap", {
    title: "The one-token trap",
    caption: `With one ${dfn("token")} every ${dfn("softmax")} sees a single score, so the weight is exactly 1 whatever the score is.`,
  });
  const two = checkField("Add a second token", false, (v) => st.set({ two: v }));
  const mk = (label, get, set) => h("label", { class: "fld" }, h("span", { class: "fld-l" }, label), numInput(get(), label, set));
  const setHead = (i, key) => (v) => st.set({ heads: st.get().heads.map((hd, k) => (k === i ? { ...hd, [key]: v } : hd)) });
  const x2Field = mk("x₂ (token 2)", () => st.get().x2, (x2) => st.set({ x2 }));
  const x2In = x2Field.querySelector("input");
  const inputs = controls(mk("x (token 1)", () => st.get().x, (x) => st.set({ x })), x2Field, two.el);
  const headIn = [0, 1].map((i) => controls(...["wq", "wk", "wv"].map((k) => mk(`Head ${i + 1}: W_${k.slice(1).toUpperCase()}`, () => st.get().heads[i][k], setHead(i, k)))));
  const dl = h("dl", { class: "st-values" });
  const note = h("p", { class: "trap-note", role: "status" });
  fig.append(inputs, ...headIn, dl, note);

  function render(s) {
    // x₂ is inert until the second token exists: disabled and out of the live-input contract.
    x2In.disabled = !s.two;
    x2In.setAttribute("aria-disabled", String(!s.two));
    if (s.two) x2In.setAttribute("data-live", "true");
    else x2In.removeAttribute("data-live");
    const xs = s.two ? [s.x, s.x2] : [s.x];
    const r = multiHeadScalarSeq(xs, 0, s.heads);
    const values = {};
    r.heads.forEach((hd, i) => {
      values[`head ${i + 1}: q, keys`] = [hd.q, ...hd.k];
      values[`head ${i + 1}: scores`] = hd.scores;
      values[`head ${i + 1}: weights`] = hd.weights;
      values[`head ${i + 1}: output`] = hd.output;
    });
    values["concat"] = r.concat;
    renderValues(dl, values, ["concat"]);
    setText(note, s.two
        ? "Two tokens: the scores now matter. The weights are no longer 1, so the heads differ from the exam shortcut."
        : "One token: weights are exactly 1. Each head outputs its value v = x·W_V, and the scores do not matter.",
    );
  }
  st.on(render);
  render(st.get());
}

export function buildMaps(body, env, toy) {
  buildHeatmap(body, env, toy);
  buildMultiHead(body, env, toy);
  buildTrap(body, env);
}
