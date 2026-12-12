// Lab 3: why Devanagari costs more tokens. Code points vs graphemes vs bytes, plus a toy byte-level BPE trained on two corpora.
import { codePoints, fertility, graphemeClusters, ratio, textUnits, tokenCount, utf8Bytes, whitespaceTokenize } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { dfn, h, store } from "../../ui/dom.js";
import { rangeField, scrollRegion, selectField } from "../../ui/forms.js";
import { capField } from "./parts.js";
import { DEFAULT_EN, DEFAULT_NE } from "./data.js";
import { BYTE, mergesFor } from "./toy.js";

const int = (x) => fmt(x, 0);
const MAX_SHOWN = 40;

const hexBytes = (ch) => utf8Bytes(ch).map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");

function cluster(text) {
  return h(
    "span",
    { class: "gc" },
    ...codePoints(text).map((c) =>
      h(
        "span",
        { class: `cp cp-${c.kind}` },
        h("span", { class: "cp-ch", lang: "ne" }, c.kind === "space" ? "␣" : c.char),
        h("span", { class: "cp-hex" }, c.hex),
        h("span", { class: "cp-bytes" }, hexBytes(c.char)),
        h("span", { class: "cp-kind" }, c.kind),
      ),
    ),
  );
}

export function buildNepali(body, env) {
  const seg = env.segmenter;
  const st = store({ ne: DEFAULT_NE, en: DEFAULT_EN, corpus: "en", k: 30 });
  const fig = env.visual(body, "nepali", {
    title: "Why Nepali costs more tokens",
    caption: `A ${dfn("code point")} is one Unicode number, a ${dfn("grapheme cluster", "grapheme")} is one letter as a reader sees it, and ${dfn("UTF-8")} stores each Devanagari code point in 3 bytes. A ${dfn("byte-level BPE", "byte-level")} tokenizer starts from bytes, so unless it has learned Devanagari merges it spends many tokens per word. The toy tokenizer below is trained on 6 short sentences only.`,
  });

  const neF = capField("Nepali sentence", st.get().ne, (ne) => st.set({ ne }), { wide: true, lang: "ne" });
  const enF = capField("Same meaning in English", st.get().en, (en) => st.set({ en }), { wide: true });
  const corpusF = selectField("Tokenizer was trained on", [["en", "English sentences only"], ["both", "English and Nepali sentences"]], st.get().corpus, (corpus) => st.set({ corpus }));
  const kF = rangeField("Merges learned", { min: 0, max: 120, step: 1, value: st.get().k }, (k) => st.set({ k }));
  const strip = h("div", { class: "gc-strip", role: "group", "aria-label": "Nepali sentence split into grapheme clusters and code points" });
  const stripNote = h("p", { class: "tok-note" });
  const tbody = h("tbody");
  const head = h("tr", {}, ...["Unit", "Nepali", "English", "Nepali ÷ English"].map((t) => h("th", { scope: "col" }, t)));
  const table = scrollRegion("Same meaning counted four ways; scrolls sideways when narrow", h("table", { class: "data-table num" }, h("caption", {}, "Same meaning, counted four ways"), h("thead", {}, head), tbody));
  const note = h("p", { class: "tok-note" });
  fig.append(h("div", { class: "ctl-row" }, neF.el, enF.el), strip, stripNote, h("div", { class: "ctl-row" }, corpusF.el, kF.el), table, note);

  const cell = (v, d = 0) => h("td", {}, h("span", { "data-output": "" }, typeof v === "number" ? fmt(v, d) : v));

  function render() {
    const s = st.get();
    const merges = mergesFor(s.corpus).slice(0, s.k);
    const rows = [s.ne, s.en].map((t) => {
      const u = textUnits(t, seg);
      const words = whitespaceTokenize(t);
      const tokens = tokenCount(words, merges, BYTE);
      return { ...u, tokens, fert: fertility(tokens, words.length) };
    });
    const [a, b] = rows;
    const line = (name, key, d = 0, skip = false) => h("tr", {}, h("th", { scope: "row" }, name), skip ? h("td", {}, "n/a") : cell(a[key], d), skip ? h("td", {}, "n/a") : cell(b[key], d), skip ? h("td", {}, "n/a") : cell(ratio(a[key], b[key]), 2));
    tbody.replaceChildren(
      line("words", "words"),
      line("code points", "codePoints"),
      line("grapheme clusters, this browser (Intl.Segmenter)", "graphemes", 0, !seg),
      line("grapheme clusters, module rules", "graphemesRules"),
      line("UTF-8 bytes", "bytes"),
      line(`byte-level BPE tokens after ${int(merges.length)} merges`, "tokens"),
      line("tokens per word", "fert", 2),
    );

    const clusters = graphemeClusters(s.ne, seg);
    strip.replaceChildren(...clusters.slice(0, MAX_SHOWN).map(cluster));
    stripNote.textContent = clusters.length > MAX_SHOWN ? `Showing the first ${MAX_SHOWN} of ${clusters.length} clusters. ` : "";
    const differ = seg && a.graphemes !== a.graphemesRules;
    stripNote.append(differ ? `This browser counts ${int(a.graphemes)} clusters, the module rules ${int(a.graphemesRules)}: older Unicode data splits a conjunct such as न्द into two clusters. ` : "", "Each box is one grapheme cluster; each card inside is one code point with its UTF-8 bytes in hex.");

    note.replaceChildren(
      "With ",
      h("span", { "data-output": "" }, int(merges.length)),
      " merges learned, for the same meaning Nepali needs ",
      h("span", { "data-output": "" }, fmt(ratio(a.bytes, b.bytes), 2)),
      "× the bytes and ",
      h("span", { "data-output": "" }, fmt(ratio(a.tokens, b.tokens), 2)),
      "× the tokens. Longer token sequences cost more compute, fill the context window sooner and, on paid APIs, cost more money.",
    );
  }
  const off = st.on(render);
  env.track(off);
  render();
}
