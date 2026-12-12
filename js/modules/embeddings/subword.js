// Visuals 7 and 8: GloVe co-occurrence matrix, and FastText subword n-grams with an editable word.
import { charNgrams, cooccurrence, cosine, fastTextVector, gloveWeight, ngramOverlap, rankBy, tokenize } from "../../core/embeddings.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { button, checkField, controls, selectField, textField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { GLOVE_TEXT, SUBWORD_WORDS } from "./data.js";

export function buildGlove(body, env) {
  const { ctx } = env;
  const sentences = tokenize(GLOVE_TEXT);
  const st = store({ window: 5, decay: true, xMax: 100 });
  let cell = [0, 1];
  const fig = env.visual(body, "glove-matrix", {
    title: "GloVe: count co-occurrences first",
    caption: `${dfn("glove", "GloVe")} counts how often two words appear near each other, weighting a pair at distance d by 1/d, then fits vectors so that w·w̃ + b + b̃ ≈ ln X. The three sentences are from the course notes: "${sentences.map((s) => s.join(" ")).join(". ")}".`,
  });
  const win = selectField("Window", [1, 2, 3, 4, 5].map((w) => [w, String(w)]), 5, (v) => st.set({ window: Number(v) }));
  const dec = checkField("Weight by 1/distance", true, (decay) => st.set({ decay }));
  const xm = selectField("x_max in f(x)", [[2, "2"], [5, "5"], [100, "100 (paper)"]], 100, (v) => st.set({ xMax: Number(v) }));
  const mapEl = h("div", { class: "plot-slot" });
  const pick = h("dl", { class: "st-values st-wide" });
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(win.el, dec.el, xm.el), mapEl, pick, dl);
  let heat = null;

  const calc = () => {
    const s = st.get();
    return { ...cooccurrence(sentences, s.window, { decay: s.decay }), s };
  };
  function showCell({ words, X, s }) {
    const x = X[cell[0]][cell[1]];
    renderValues(
      pick,
      { "selected pair": `${words[cell[0]]} and ${words[cell[1]]}`, "X (co-occurrence)": x, "ln X (the target of w·w̃ + b + b̃)": x > 0 ? Math.log(x) : "not defined (X = 0)", "weight f(X)": gloveWeight(x, s.xMax) },
      ["weight f(X)"],
    );
  }
  function render() {
    const c = calc();
    const flat = c.X.flat();
    renderValues(dl, { "window and weighting": `${c.s.window}, ${c.s.decay ? "1/distance" : "plain counts"}`, "pairs with X > 0": String(flat.filter((x) => x > 0).length / 2), "total weight": flat.reduce((a, b) => a + b, 0) / 2 }, ["total weight"]);
    const o = {
      rowLabels: c.words,
      colLabels: c.words,
      colorVar: "--c-emb",
      decimals: 2,
      caption: "Co-occurrence matrix X, one row and one column per word",
      onHover: (i, j) => {
        if (i === null) return;
        cell = [i, j];
        showCell(calc());
      },
    };
    if (heat) heat.update(c.X, o);
    else heat = ctx.plots.heatmap(mapEl, c.X, o);
    showCell(c);
  }
  st.on(render);
  render();
  env.track(() => heat?.destroy());
}

// ---- FastText ----

const DEVANAGARI = /[ऀ-ॿ]/;
const DIM = 16;

export function buildFastText(body, env) {
  const st = store({ word: "playing", nMin: 3, nMax: 3, boundary: false, other: "played" });
  const fig = env.visual(body, "fasttext-ngrams", {
    title: "FastText: a word is the sum of its pieces",
    caption: `${dfn("fasttext", "FastText")} cuts a word into character ${dfn("n-gram", "n-grams")} and adds their vectors, so a word it never saw still gets a vector. N-grams here are Unicode code points: in Devanagari a vowel sign counts as its own character. The n-gram vectors below are random stand-ins, not trained, so only shared pieces create similarity.`,
  });
  const word = textField("Word (type any word, Nepali too)", st.get().word, (w) => st.set({ word: w }), { wide: true, maxLength: 40 });
  const sizes = [2, 3, 4, 5, 6].map((n) => [n, String(n)]);
  const lo = selectField("Smallest n", sizes, 3, (v) => {
    const nMin = Number(v);
    st.set({ nMin, nMax: Math.max(nMin, st.get().nMax) });
  });
  const hi = selectField("Largest n", sizes, 3, (v) => {
    const nMax = Number(v);
    st.set({ nMax, nMin: Math.min(nMax, st.get().nMin) });
  });
  const bd = checkField("Boundary markers < >", false, (boundary) => st.set({ boundary }));
  const other = selectField("Compare with", SUBWORD_WORDS.map((w) => [w, w]), "played", (v) => st.set({ other: v }));
  const tries = controls(button("Try: playing", () => st.set({ word: "playing" })), button("Try: नेपाली", () => st.set({ word: "नेपाली" })));
  const chips = h("ul", { class: "chips", "aria-label": "n-grams of the word" });
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(word.el, lo.el, hi.el, bd.el, other.el), tries, chips, dl);

  function render(s) {
    const w = s.word.trim();
    const opt = { boundary: s.boundary };
    const grams = charNgrams(w, s.nMin, s.nMax, opt);
    chips.replaceChildren(...grams.map((g) => h("li", { class: "chip" }, g)));
    if (DEVANAGARI.test(w)) chips.setAttribute("lang", "ne");
    else chips.removeAttribute("lang");
    if (word.input.value !== s.word) word.input.value = s.word;
    lo.select.value = String(s.nMin);
    hi.select.value = String(s.nMax);
    const ov = ngramOverlap(w, s.other, s.nMin, s.nMax, opt);
    const vec = (x) => fastTextVector(x, DIM, { nMin: s.nMin, nMax: s.nMax, boundary: s.boundary });
    const mine = vec(w);
    const near = w ? rankBy(mine, SUBWORD_WORDS, SUBWORD_WORDS.map(vec), { exclude: [w], k: 3 }) : [];
    renderValues(
      dl,
      {
        "characters (code points)": String(Array.from(w).length),
        "n-grams": String(grams.length),
        "distinct n-grams": String(new Set(grams).size),
        [`shared with ${s.other}`]: ov.shared.length ? ov.shared.join(" ") : "none",
        "overlap (shared ÷ all distinct)": ov.jaccard,
        [`toy cosine with ${s.other}`]: cosine(mine, vec(s.other)),
        "closest known words": near.length ? near.map((r) => `${r.word} ${fmt(r.score, 3)}`).join(", ") : "type a word",
      },
      ["toy cosine with " + s.other],
    );
  }
  st.on(render);
  render(st.get());
}
