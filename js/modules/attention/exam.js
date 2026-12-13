// Exam-style problem cards: editable givens, live answer key (golden markers), reveal-next-step checkers.
import { attention, causalMask, multiHeadScalar, peOmega, positionalEncoding, scoresToWeights, softmaxParts, transpose } from "../../core/attention.js";
import { fmt } from "../../ui/format.js";
import { T, h } from "../../ui/dom.js";
import { controls, matrixEditor, numInput } from "../../ui/forms.js";
import { texMat, texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { bm } from "./util.js";
import { problems } from "./problems.js";

const isMat = (v) => Array.isArray(v[0]);
const row = (v, cls) => (isMat(v) ? texMat(v, 4, cls) : texRow(v, 4, cls));
const nz = (x) => String(+x.toFixed(4));
const field = (label, value, onInput, opts) => h("label", { class: "fld" }, h("span", { class: "fld-l" }, label), numInput(value, label, onInput, opts));
// CR10: d_model feeds a loop of d/2 pairs, so cap it; the field says so and keeps the last valid value when out of range.
const D_MAX = 64;

// Each kind: editors(g, change), key(g, p) -> [{label, value, golden?}], steps(g, partIndex) -> [thunk -> html | {text, tex}].
const KINDS = {
  attention: {
    editors: (g, change) => [
      matrixEditor("Q (query)", g.q, { cls: "c-q", name: "Q", onChange: (q) => change({ q }) }),
      matrixEditor("K (keys)", g.K, { cls: "c-k", name: "K", onChange: (K) => change({ K }) }),
      matrixEditor("V (values)", g.V, { cls: "c-v", name: "V", onChange: (V) => change({ V }) }),
    ],
    restate: (g) => ({ "given Q": g.q, "given K": g.K, "given V": g.V, "dₖ": String(isMat(g.q) ? g.q[0].length : g.q.length) }),
    key(g, p) {
      const e = attention(g.q, g.K, g.V);
      return [
        { label: "scores", value: e.scores },
        { label: "after dividing by √dₖ", value: e.scaled },
        { label: "weights", value: e.weights, golden: p.golden?.weights },
        { label: "output, exact", value: e.output, golden: p.golden?.exact },
        { label: "output, hand method (weights rounded to 4 decimals)", value: attention(g.q, g.K, g.V, { roundDigits: 4 }).output, golden: p.golden?.hand },
        { label: "weights without √dₖ", value: attention(g.q, g.K, g.V, { scale: false }).weights },
      ];
    },
    steps(g, part) {
      const dk = isMat(g.q) ? g.q[0].length : g.q.length;
      const e = () => attention(g.q, g.K, g.V);
      if (part === 0)
        return [
          () => ({ text: "<strong>Scores.</strong> Dot the query with each key. The rows of K are the keys.", tex: T`\q{Q}\k{K}^{\top}=${bm(g.q, "c-q")}${bm(transpose(g.K), "c-k")}=${row(e().scores)}` }),
          () => ({ text: `<strong>Scale.</strong> $d_k$ = ${dk}, so divide by $\\sqrt{d_k}$ = ${fmt(Math.sqrt(dk), 4)}.`, tex: T`\frac{${row(e().scores)}}{${fmt(Math.sqrt(dk), 4)}}=${row(e().scaled)}` }),
          () => {
            const w = e();
            if (isMat(w.scaled)) return { text: "<strong>Softmax</strong>, one row at a time.", tex: T`\mathrm{softmax}\,${row(w.scaled)}=${row(w.weights, "c-attn")}` };
            const p = softmaxParts(w.scaled);
            return { text: "<strong>Softmax.</strong> Exponentiate, then divide by the sum so the weights add up to 1.", tex: T`\frac{${row(p.exps)}}{${fmt(p.sum, 4)}}=${row(w.weights)}` };
          },
        ];
      return [
        () => ({ text: "<strong>Mix the values.</strong> Weighted sum of the rows of V.", tex: T`\attn{A}\v{V}=${row(e().weights, "c-attn")}${bm(g.V, "c-v")}=${row(e().output)}` }),
        () => {
          const hand = attention(g.q, g.K, g.V, { roundDigits: 4 }).output;
          return { text: `<strong>Rounding.</strong> Weights rounded to 4 decimals first give ${fmtFlat(hand)}; the exact output is ${fmtFlat(e().output)}. Both are within ±0.001.` };
        },
      ];
    },
  },
  pe: {
    editors: (g, change) => [controls(field("position pos", g.pos, (pos) => change({ pos })), field(`model dimension d (2 to ${D_MAX}, whole number)`, g.d, (d) => change({ d: Math.min(D_MAX, Math.max(2, Math.round(d))) }), { min: 2, max: D_MAX, integer: true }))],
    restate: (g) => ({ "given position pos": String(g.pos), "given model dimension d": String(g.d) }),
    key: (g, p) => [
      { label: `PE(${g.pos})`, value: positionalEncoding(g.pos, g.d), golden: p.golden?.pe },
      { label: "angle of each (sin, cos) pair", value: Array.from({ length: Math.ceil(g.d / 2) }, (_, i) => g.pos * peOmega(i, g.d)) },
    ],
    steps: (g) =>
      Array.from({ length: Math.ceil(g.d / 2) }, (_, i) => () => ({
        text: `<strong>Pair i = ${i}.</strong> The angle is pos / $10000^{2\\cdot ${i}/${g.d}}$ = ${fmt(g.pos * peOmega(i, g.d), 4)} radians. Dimension ${2 * i} takes the sine, dimension ${2 * i + 1} the cosine.`,
        tex: T`\pos{[\sin,\cos]}=${texRow(positionalEncoding(g.pos, g.d).slice(2 * i, 2 * i + 2), 4)}`,
      })),
  },
  multihead: {
    editors: (g, change) => {
      const setHead = (i, k) => (v) => change({ heads: g.heads.map((hd, j) => (j === i ? { ...hd, [k]: v } : hd)) });
      return [
        controls(field("x", g.x, (x) => change({ x }))),
        ...g.heads.map((hd, i) => controls(...["wq", "wk", "wv"].map((k) => field(`Head ${i + 1}: $W_${k[1].toUpperCase()}$`, hd[k], setHead(i, k))))),
      ];
    },
    restate: (g) => ({
      "given x": String(g.x),
      ...Object.fromEntries(g.heads.map((hd, i) => [`given head ${i + 1}: $W_Q$, $W_K$, $W_V$`, [hd.wq, hd.wk, hd.wv]])),
    }),
    key(g, p) {
      const r = multiHeadScalar(g.x, g.heads);
      return [
        ...r.heads.flatMap((hd, i) => [
          { label: `head ${i + 1}: q, k, v`, value: [hd.q, hd.k, hd.v] },
          { label: `head ${i + 1}: score, weight`, value: [hd.score, hd.weight] },
          { label: `head ${i + 1}: output`, value: hd.output },
        ]),
        { label: "concat", value: r.concat, golden: p.golden?.concat },
      ];
    },
    steps: (g) => [
      ...g.heads.map((_, i) => () => {
        const hd = multiHeadScalar(g.x, g.heads).heads[i];
        return {
          text: `<strong>Head ${i + 1}.</strong> q = x·$W_Q$ = ${nz(hd.q)}, k = x·$W_K$ = ${nz(hd.k)}, v = x·$W_V$ = ${nz(hd.v)}. The score q·k = ${nz(hd.score)}, but there is only one token, so softmax over one score is exactly ${nz(hd.weight)}. Output = ${nz(hd.weight)} × v = ${nz(hd.output)}.`,
        };
      }),
      () => ({ text: "<strong>Concatenate</strong> the head outputs side by side.", tex: T`\mathrm{Concat}=${texRow(multiHeadScalar(g.x, g.heads).concat, 4, "c-v")}` }),
    ],
  },
  mask: {
    editors: (g, change) => [
      matrixEditor("S (raw scores, row = query)", g.S, { cls: "c-attn", name: "S", onChange: (S) => change({ S }) }),
      controls(field("dₖ", g.dk, (dk) => change({ dk: Math.max(1, dk) }), { min: 1, max: 1024 })),
    ],
    restate: (g) => ({
      "given scores S": g.S,
      "S after ÷ √dₖ and the causal mask, −∞ cells (masked)": scoresToWeights(g.S, g.dk, { mask: causalMask(g.S.length) }).scaled,
    }),
    key(g) {
      const r = scoresToWeights(g.S, g.dk, { mask: causalMask(g.S.length) });
      return [
        { label: "scaled scores, −∞ cells (masked)", value: r.scaled },
        { label: "weights", value: r.weights },
        { label: "rows 2 and 3", value: r.weights.slice(1).flat() },
      ];
    },
    steps: (g) => {
      const r = () => scoresToWeights(g.S, g.dk, { mask: causalMask(g.S.length) });
      return [
        () => ({ text: `<strong>Scale and mask.</strong> Divide by $\\sqrt{d_k}$ = ${fmt(Math.sqrt(g.dk), 4)}, then add −∞ above the diagonal.`, tex: T`\hat S=${texMat(r().scaled, 4)}` }),
        ...[1, 2].map((i) => () => ({ text: `<strong>Row ${i + 1}.</strong> Softmax over the allowed entries; the −∞ ones become 0 and the rest renormalise.`, tex: T`\mathrm{softmax}(${texRow(r().scaled[i], 4)})=${texRow(r().weights[i], 4, "c-attn")}` })),
      ];
    },
  },
};

const fmtFlat = (v) => `[${[].concat(v).flat(Infinity).map((x) => fmt(x, 4)).join(", ")}]`;

export function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  const checkers = h("div", { class: "checkers" });
  // Given restated as live outputs; every input drives the page while the key is hidden.
  const restated = h("dl", { class: "st-values" });
  // The mask problem prints −∞ for blocked cells; those readouts are labelled "(masked)" and exempt from the missing-value check.
  if (p.kind === "mask") [dl, restated].forEach((el) => el.setAttribute("data-allow-na", ""));

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: kind.steps(g, k) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    const entries = kind.key(g, p);
    renderValues(dl, Object.fromEntries(entries.map((e) => [e.label, e.value])));
    entries.forEach((e, i) => e.golden && dl.children[i].querySelector("dd").setAttribute("data-golden", e.golden));
    renderValues(restated, kind.restate(g));
    mountCheckers();
  }
  const change = (patch) => {
    Object.assign(g, patch);
    refresh();
  };

  fig.append(
    h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`)),
    ...(p.prompt ? [h("p", { class: "q-text" }, p.prompt)] : []),
    h("p", { class: "q-text" }, p.ask),
    h("div", { class: "given" }, ...kind.editors(g, change)),
    restated,
  );
  // Closed until opened, so practising is not spoiled; the live key (with golden markers) sits inside.
  const key = ctx.sections.answerKey(fig, { title: "Answer key", hint: "Live answer key. Try the problem first, then open this." });
  key.body.append(dl);
  fig.append(checkers);
  refresh();
}

export function buildExam(body, env) {
  const exam = problems.filter((p) => p.id.startsWith("exam-"));
  const more = problems.filter((p) => !p.id.startsWith("exam-"));
  exam.forEach((p) => card(body, env, p));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
