// Lab 1: hide one word. MLM reads both sides, autoregressive reads the left only. Toy bigram LM from js/core/lm.js.
import { visibilityGrid, visiblePairs } from "../../core/attention.js";
import { LM_CORPUS, contextRow, lmTokens, maskDemo, trainBigram } from "../../core/lm.js";
import { dfn, h, setText, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, rangeField, selectField, textField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

const MODEL = trainBigram();
const SHOW = 5;
// The two visibility grids are n x n: cap the sentence so a pasted paragraph cannot build a huge table (CR6).
const MAX_TOKENS = 40;
const top = (d, n = 3) => d.slice(0, n).map((x) => `${x.word} ${fmt(x.p, 3)}`).join(", ");

export function buildMlmLab(body, env) {
  const { ctx } = env;
  const st = store({ text: "The bank approved the loan.", t: 1, k: 0.1 });
  const fig = env.visual(body, "mlm-vs-ar", {
    title: "Hide one word: what can each model see?",
    caption: `A ${dfn("masked language model")} (BERT) fills a hole using words on both sides. An ${dfn("autoregressive")} model (GPT) predicts each word from the words before it only. Both are toy ${dfn("bigram")} models counted from ${LM_CORPUS.length} tiny sentences, so read the contrast, not the exact numbers.`,
  });

  const text = textField("Sentence (edit me)", st.get().text, (v) => st.set({ text: v }), {
    wide: true,
    maxLength: 400,
    hint: `Only the first ${MAX_TOKENS} words are used: the grids below are n × n.`,
  });
  // Plain note (no live region): it changes with every keystroke past the cap.
  const clipped = h("p", { class: "note", hidden: true });
  const mask = selectField("Hidden word", [[1, "2"]], 1, (v) => st.set({ t: Number(v) }));
  const kF = rangeField("Smoothing k (1 = Laplace)", { min: 0.05, max: 1, step: 0.05, value: 0.1, show: (v) => v.toFixed(2) }, (k) => st.set({ k }));
  const sentence = h("p", { class: "sentence" });
  const empty = h("p", { class: "note", hidden: true }, "Type a sentence to start.");
  const ctxMlm = h("div", { class: "ctx" });
  const ctxAr = h("div", { class: "ctx" });
  const barMlm = h("div", { class: "plot-slot" });
  const barAr = h("div", { class: "plot-slot" });
  const gridMlm = h("div", { class: "plot-slot" });
  const gridAr = h("div", { class: "plot-slot" });
  const notVocab = h("p", { class: "note", hidden: true }, "The hidden word is not in the toy vocabulary, so its probability and loss are not defined.");
  const dl = h("dl", { class: "st-values" });
  const main = h(
    "div",
    {},
    h(
      "div",
      { class: "lab-grid" },
      h("div", {}, h("h4", {}, "Masked LM (BERT-style): both sides"), h("p", { class: "mini-h" }, "Words it may read"), ctxMlm, barMlm),
      h("div", {}, h("h4", {}, "Autoregressive (GPT-style): left only"), h("p", { class: "mini-h" }, "Words it may read"), ctxAr, barAr),
    ),
    h(
      "div",
      { class: "lab-grid" },
      h("div", {}, h("p", { class: "mini-h" }, "Who may read whom: masked LM, full grid"), gridMlm),
      h("div", {}, h("p", { class: "mini-h" }, "Who may read whom: autoregressive, causal grid"), gridAr),
    ),
    notVocab,
    dl,
  );
  fig.append(controls(text.el, mask.el, kF.el), clipped, sentence, empty, main);

  const bars = ["mlm", "ar"].map((key, i) => ctx.plots.barChart([barMlm, barAr][i], Array(SHOW).fill(0), { labels: Array(SHOW).fill(""), colorVar: "--ink", domain: [0, 1], title: key === "mlm" ? "Masked LM top guesses" : "Autoregressive top guesses" }));
  const grids = [];

  function render() {
    const { text: raw, t: t0, k } = st.get();
    const all = lmTokens(raw);
    const tokens = all.slice(0, MAX_TOKENS);
    clipped.hidden = all.length <= MAX_TOKENS;
    setText(clipped, clipped.hidden ? "" : `The sentence has ${all.length} words. Only the first ${MAX_TOKENS} are used.`);
    const has = tokens.length > 0;
    empty.hidden = has;
    main.hidden = !has;
    sentence.hidden = !has;
    if (!has) return renderValues(dl, { tokens: "none yet" });
    const n = tokens.length;
    const t = Math.min(t0, n - 1);
    mask.select.replaceChildren(...tokens.map((w, i) => h("option", { value: String(i), selected: i === t }, `${i + 1}: ${w}`)));
    mask.select.value = String(t);

    const d = maskDemo(MODEL, tokens, t, k);
    sentence.replaceChildren(...tokens.map((w, i) => h("span", { class: i === t ? "tok is-mask" : "tok" }, i === t ? "[MASK]" : w)));
    const chips = (kind) =>
      contextRow(n, t, kind).map((on, j) =>
        h("span", { class: j === t ? "tok is-mask" : on ? "tok is-seen" : "tok is-hidden" }, h("span", { class: "sr-only" }, j === t ? "target: " : on ? "visible: " : "hidden: "), j === t ? "[MASK]" : tokens[j]),
      );
    ctxMlm.replaceChildren(...chips("mlm"));
    ctxAr.replaceChildren(...chips("ar"));

    [d.mlm, d.ar].forEach((dist, i) => bars[i].update(dist.slice(0, SHOW).map((x) => x.p), { labels: dist.slice(0, SHOW).map((x) => x.word) }));
    const go = { rowLabels: tokens, colLabels: tokens, colorVar: "--ink", domain: [0, 1], decimals: 0 };
    const mats = [visibilityGrid(n, "full"), visibilityGrid(n, "causal")];
    const slots = [gridMlm, gridAr];
    const caps = ["Masked LM visibility: every position reads every position", "Autoregressive visibility: each position reads itself and earlier positions"];
    if (!grids.length) mats.forEach((M, i) => grids.push(ctx.plots.heatmap(slots[i], M, { ...go, caption: caps[i] })));
    else mats.forEach((M, i) => grids[i].update(M, { ...go, caption: caps[i] }));

    notVocab.hidden = Number.isFinite(d.pMLM);
    const seen = (kind) => contextRow(n, t, kind).filter(Boolean).length;
    renderValues(
      dl,
      {
        "words n": String(n),
        "hidden word": d.truth,
        "left neighbour": d.left,
        "right neighbour": d.right ?? "none (end of sentence)",
        "words read, masked LM": String(seen("mlm")),
        "words read, autoregressive": String(seen("ar")),
        "masked LM top guesses": top(d.mlm),
        "autoregressive top guesses": top(d.ar),
        "p(hidden word): masked LM, autoregressive": [d.pMLM, d.pAR],
        "loss −ln p: masked LM, autoregressive": [d.lossMLM, d.lossAR],
        "pairs that may talk: full, causal": [visiblePairs(n, "full"), visiblePairs(n, "causal")],
      },
      ["masked LM top guesses", "autoregressive top guesses"],
    );
  }
  env.track(st.on(render));
  render();
}
