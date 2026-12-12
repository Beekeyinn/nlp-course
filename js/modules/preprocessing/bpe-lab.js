// Lab 2: BPE merge trace. Editable corpus, merge slider, live merge table, pair counts, encode a new word.
import { bpeEncode } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { dfn, h } from "../../ui/dom.js";
import { rangeField, scrollRegion, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { capField, chip, sync } from "./parts.js";

const int = (x) => fmt(x, 0);
const SHOWN_WORDS = 12;

/** Small read-only table. rows: arrays of cell values; latest marks the newest row. */
export function dataTable(caption, head, rows, latest = -1) {
  return scrollRegion(
    `${caption}, scrolls sideways when narrow`,
    h(
      "table",
      { class: "data-table" },
      h("caption", {}, caption),
      h("thead", {}, h("tr", {}, ...head.map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", {}, ...rows.map((r, i) => h("tr", { class: i === latest ? "is-new" : null, "aria-current": i === latest ? "true" : null }, ...r.map((c, j) => (j === 0 ? h("th", { scope: "row" }, c) : h("td", {}, c)))))),
    ),
  );
}

const UNIT_NAMES = { char: "characters", grapheme: "grapheme clusters", byte: "UTF-8 bytes" };

export function buildBpeLab(body, env, model) {
  const { st } = model;
  const fig = env.visual(body, "bpe-trace", {
    title: "Byte-pair encoding: learn merges from a corpus",
    caption: `Each word is cut into ${dfn("symbol", "symbols")} plus an end-of-word marker. Count adjacent pairs, ${dfn("merge", "merge")} the most frequent pair into one new symbol, and repeat. Ties go to the pair seen first. Type <code>word*count</code> to repeat a word.`,
  });

  const corpusF = capField("Corpus", st.get().corpus, (corpus) => st.set({ corpus }), { wide: true });
  const unitF = selectField("Start from", [["char", "characters"], ["grapheme", "grapheme clusters"], ["byte", "UTF-8 bytes"]], st.get().unit, (unit) => st.set({ unit }));
  const kF = rangeField("Merges applied", { min: 0, max: 60, step: 1, value: st.get().k }, (k) => st.set({ k }));
  const wordF = capField("Tokenize a new word", st.get().word, (word) => st.set({ word }));

  const dl = h("dl", { class: "st-values" });
  const mergeSlot = h("div", { class: "slot" });
  const pairSlot = h("div", { class: "slot" });
  const nowSlot = h("div", { class: "now" });
  const encSlot = h("div", { class: "enc" });
  const encOut = h("span", { "data-output": "" }, "");
  fig.append(
    h("div", { class: "ctl-row" }, corpusF.el, unitF.el, kF.el),
    dl,
    h("div", { class: "lab-grid" }, mergeSlot, pairSlot),
    h("div", { class: "now-wrap" }, h("h4", { class: "mini-h" }, "The corpus after the merges"), nowSlot),
    h("div", { class: "now-wrap" }, wordF.el, h("p", { class: "tok-nums" }, encOut, " tokens for this word"), encSlot),
  );
  const offs = [sync(corpusF.input, st, "corpus"), sync(wordF.input, st, "word")];

  function render() {
    const v = model.view();
    kF.input.max = String(v.total);
    kF.set(v.k);
    const best = v.counts[0];
    renderValues(dl, {
      "distinct words": int(v.corpus.length),
      "word tokens in the corpus": int(v.wordTokens),
      "starting units in the corpus (no end markers)": `${int(v.symbolsBefore - (v.opts.endMarker ? v.wordTokens : 0))} (${UNIT_NAMES[v.opts.unit]})`,
      "starting symbols (alphabet)": int(v.full.base.length),
      "merges available": int(v.total),
      "merges applied": int(v.k),
      "vocabulary size": int(v.vocabSize),
      "corpus length in symbols, before": int(v.symbolsBefore),
      "corpus length in symbols, after": int(v.symbolsAfter),
      "next merge": best ? `${best.pair[0]} + ${best.pair[1]}, ${int(best.count)} times` : "none left",
    }, ["vocabulary size", "corpus length in symbols, after"]);

    mergeSlot.replaceChildren(
      dataTable("Merge table: learned in this order", ["#", "pair", "new symbol", "count"], v.merges.map((m) => [int(m.step), `${m.pair[0]} + ${m.pair[1]}`, m.symbol, int(m.count)]), v.merges.length - 1),
    );
    pairSlot.replaceChildren(
      dataTable("Pair counts before the next merge (top 8)", ["pair", "count"], v.counts.slice(0, 8).map((c) => [`${c.pair[0]} + ${c.pair[1]}`, int(c.count)]), 0),
    );
    nowSlot.replaceChildren(
      h(
        "ul",
        { class: "plain now-list" },
        ...v.current.slice(0, SHOWN_WORDS).map((w) => h("li", {}, h("span", { class: "now-n" }, `${int(w.count)} ×`), h("span", { class: "chips" }, ...w.symbols.map((s) => chip(s, s.length > 1 && v.k ? "is-merged" : ""))))),
        v.current.length > SHOWN_WORDS ? h("li", {}, `…and ${int(v.current.length - SHOWN_WORDS)} more words`) : null,
      ),
    );
    const enc = bpeEncode(v.state.word, v.merges, v.opts);
    encOut.textContent = int(v.state.word ? enc.length : 0);
    encSlot.replaceChildren(h("span", { class: "chips" }, ...(v.state.word ? enc : []).map((s) => chip(s, "is-sub"))));
  }
  offs.push(st.on(render));
  env.track(() => offs.forEach((f) => f()));
  render();
}
