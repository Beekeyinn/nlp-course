// Lab 1: whitespace vs rule-based vs subword tokens of one editable text. Subword uses the merges from the BPE lab.
import { bpeTokens, fertility, ruleTokenize, whitespaceTokenize } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { dfn, h, store } from "../../ui/dom.js";
import { capField, chip } from "./parts.js";
import { TOKEN_TEXT } from "./data.js";

function row(name, hint) {
  const count = h("span", { "data-output": "" }, "");
  const per = h("span", { "data-output": "" }, "");
  const chips = h("div", { class: "chips" });
  const el = h(
    "div",
    { class: "tok-row" },
    h("div", { class: "tok-head" }, h("strong", {}, name), h("span", { class: "tok-hint" }, hint)),
    h("p", { class: "tok-nums" }, count, " tokens, ", per, " per whitespace word"),
    chips,
  );
  const set = (tokens, perWord, cls = "") => {
    count.textContent = fmt(tokens.length, 0);
    per.textContent = fmt(perWord, 2);
    chips.replaceChildren(...tokens.map((t) => chip(t, cls)));
  };
  return { el, set };
}

/** model = BPE model (js/modules/preprocessing/bpe-model.js). */
export function buildTokenizers(body, env, model) {
  const st = store({ text: TOKEN_TEXT });
  const fig = env.visual(body, "tokenizers", {
    title: "Three ways to cut one text into tokens",
    caption: `A ${dfn("token")} is the unit a model reads. ${dfn("whitespace tokenization", "Whitespace")} cuts at spaces, ${dfn("rule-based tokenization", "rule-based")} also splits punctuation, and ${dfn("subword tokenization", "subword")} uses the ${dfn("BPE", "BPE")} merges learned below. Change the merge count in the BPE lab and watch the third row.`,
  });
  const field = capField("Text to tokenize", st.get().text, (text) => st.set({ text }), { wide: true });
  const ws = row("Whitespace", "split at spaces; punctuation stays glued on");
  const rule = row("Rule-based", "words kept whole, every punctuation mark its own token");
  const sub = row("Subword (BPE)", "pieces learned from the corpus; </w> marks a word end");
  const merges = h("p", { class: "tok-note" }, "Merges in use: ", h("span", { "data-output": "" }, ""), " (set in the BPE lab).");
  fig.append(field.el, ws.el, rule.el, sub.el, merges);

  function render() {
    const { text } = st.get();
    const v = model.view();
    const w = whitespaceTokenize(text);
    const r = ruleTokenize(text);
    const s = bpeTokens(r, v.merges, v.opts).flat();
    ws.set(w, fertility(w.length, w.length));
    rule.set(r, fertility(r.length, w.length));
    sub.set(s, fertility(s.length, w.length), "is-sub");
    merges.querySelector("[data-output]").textContent = fmt(v.k, 0);
  }
  const offs = [st.on(render), model.st.on(render)];
  env.track(() => offs.forEach((f) => f()));
  render();
}
