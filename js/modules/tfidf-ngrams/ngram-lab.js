// N-gram lab: editable corpus -> unigram and bigram counts, MLE table. Also the shared n-gram state used by the other labs.
import { BOS, EOS, buildModel, sentenceTokens } from "../../core/ngram.js";
import { tokenize } from "../../core/tfidf.js";
import { dfn, h, setText, uid } from "../../ui/dom.js";
import { button, checkField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { SENT_PRESETS } from "./data.js";
import { listEditor, pairs } from "./lists.js";

const MAX_CORPUS_TOKENS = 80; // total words over all sentences; bounds V so the V x V heatmap and smoothing table stay small

export const initialNgram = () => ({ sents: SENT_PRESETS[0].sents.slice(), boundary: true, k: 0, ctx: SENT_PRESETS[0].ctx, test: SENT_PRESETS[0].test });

/** Bigram model of the lab corpus (blank sentences ignored). */
export const modelOfNg = (s) => buildModel(s.sents.filter((x) => x.trim()).map((x) => sentenceTokens(x, { boundary: s.boundary })));

/** Words that can start a bigram: <s> (when on) plus every word except </s>. */
export const prevsOf = (m, boundary) => (boundary ? [BOS] : []).concat(m.vocab.filter((w) => w !== EOS));

export const zeroNaN = (M) => M.map((r) => r.map((x) => (Number.isNaN(x) ? 0 : x)));

export function buildNgramLab(body, env, ng) {
  const { ctx } = env;
  const fig = env.visual(body, "ngram-lab", {
    title: "Counting what follows what",
    caption: `Edit the corpus. Each cell counts how often the column word came right after the row word (a ${dfn("bigram")}). Dividing a row by its total gives the ${dfn("maximum likelihood estimate", "MLE")} P(next | previous).`,
  });

  // over the cap: keep last good corpus in ng, flag the boxes, say why (as embeddings/sgns.js)
  const warn = h("p", { class: "fld-err", id: uid("corpus-err"), hidden: true });
  const clearWarn = () => {
    warn.hidden = true;
    setText(warn, "");
  };
  function onSents(sents) {
    const n = sents.reduce((a, x) => a + tokenize(x).length, 0);
    const over = n > MAX_CORPUS_TOKENS;
    warn.hidden = !over;
    setText(warn, over ? `Use at most ${MAX_CORPUS_TOKENS} words in total (you have ${n}). Your text is kept; the tables still use the last good corpus.` : "");
    editor.el.querySelectorAll("input").forEach((i) => {
      const ids = (i.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((x) => x && x !== warn.id);
      if (over) ids.push(warn.id);
      if (ids.length) i.setAttribute("aria-describedby", ids.join(" "));
      else i.removeAttribute("aria-describedby");
      if (over) i.setAttribute("aria-invalid", "true");
      else i.removeAttribute("aria-invalid");
    });
    if (!over) ng.set({ sents });
  }
  const editor = listEditor({ label: "Sentence", min: 1, max: 8, placeholder: "Type a sentence", onChange: onSents });
  editor.draw(ng.get().sents);
  const boundary = checkField("Add <s> and </s> to every sentence", ng.get().boundary, (v) => ng.set({ boundary: v }));
  const presets = h(
    "div",
    { class: "ctl-row", role: "group", "aria-label": "Load an example corpus" },
    ...SENT_PRESETS.map((p) =>
      button(p.label, () => {
        editor.draw(p.sents);
        clearWarn();
        ng.set({ sents: p.sents.slice(), test: p.test, ctx: p.ctx });
      }),
    ),
  );
  const dl = h("dl", { class: "st-values" });
  const slot = h("div", { class: "plot-slot" });
  const empty = h("p", { class: "empty-note", hidden: true }, "No words yet. Type a sentence.");
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, presets, editor.el, h("p", { class: "fld-note" }, `At most ${MAX_CORPUS_TOKENS} words in total across all sentences: the vocabulary sets the size of the tables.`), warn, boundary.el), dl), empty, h("h4", { class: "mini-h" }, "Bigram counts: row = previous word, column = next word"), slot);

  let heat = null;
  function render(s) {
    const m = modelOfNg(s);
    boundary.input.checked = s.boundary;
    empty.hidden = m.V > 0;
    slot.hidden = m.V === 0;
    if (m.V === 0) return renderValues(dl, { "sentences": "0" });
    const rows = prevsOf(m, s.boundary);
    const M = rows.map((p) => m.vocab.map((w) => m.bigram.get(`${p} ${w}`) ?? 0));
    const cells = rows.length * m.V;
    const zeros = M.flat().filter((c) => c === 0).length;
    const top = [...m.bigram].sort((a, b) => b[1] - a[1])[0];
    renderValues(dl, {
      sentences: String(s.sents.filter((x) => x.trim()).length),
      "N (tokens counted)": String(m.N),
      "V (word types)": String(m.V),
      "unigram counts": pairs(m.vocab, m.vocab.map((w) => m.unigram.get(w))),
      "bigram types seen": String(m.bigram.size),
      "table cells": String(cells),
      "cells that are 0": String(zeros),
      "share of cells that are 0": zeros / cells,
      "most common bigram": top ? `${top[0]} (${top[1]})` : "none",
    });
    const opts = { rowLabels: rows, colLabels: m.vocab, colorVar: "--ink-muted", decimals: 0, caption: "Bigram counts: how often the column word followed the row word" };
    if (heat) heat.update(M, opts);
    else heat = ctx.plots.heatmap(slot, M, opts);
  }
  ng.on(render);
  render(ng.get());
}
