// Lab 4: stemming vs lemmatization on an editable word list. Porter-style rules and a tiny dictionary; both are teaching subsets.
import { lemmatize, porterStem, whitespaceTokenize } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { dfn, h, store } from "../../ui/dom.js";
import { scrollRegion, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { capField } from "./parts.js";
import { DEFAULT_WORDS, SLIDE_STEMS } from "./data.js";

const int = (x) => fmt(x, 0);

/** One fired stemming rule as short text, e.g. "1a: -ies → -i". */
export function ruleText(t) {
  const body = t.suffix && t.repl ? `-${t.suffix} → -${t.repl}` : t.suffix ? `-${t.suffix} dropped` : `+${t.repl} added`;
  return `${t.step}: ${body}`;
}

export const POS_OPTIONS = [["n", "noun (the NLTK default)"], ["v", "verb"], ["a", "adjective"]];

export function buildMorph(body, env) {
  const st = store({ words: DEFAULT_WORDS, pos: "n" });
  const fig = env.visual(body, "stem-lemma", {
    title: "Stemming vs lemmatization",
    caption: `A ${dfn("stemmer")} chops endings with fixed rules, so its output may not be a word. A ${dfn("lemmatizer")} looks the word up in a ${dfn("lexicon", "dictionary")} and needs the ${dfn("part of speech", "part of speech")}. Both are small teaching subsets here, not NLTK. The textbook prints their own outputs; those are quoted, not re-run.`,
  });
  const wordsF = capField("Words (separated by spaces)", st.get().words, (words) => st.set({ words }), { wide: true });
  const posF = selectField("Part of speech given to the lemmatizer", POS_OPTIONS, st.get().pos, (pos) => st.set({ pos }));
  const dl = h("dl", { class: "st-values" });
  const tbody = h("tbody");
  const head = ["Word", "Stem", "Rules that fired", "Textbook prints", "Lemma", "How the lemma was found"].map((t) => h("th", { scope: "col" }, t));
  fig.append(h("div", { class: "ctl-row" }, wordsF.el, posF.el), dl, scrollRegion("Each word, stemmed and lemmatized; scrolls sideways when narrow", h("table", { class: "data-table" }, h("caption", {}, "Each word, stemmed and lemmatized"), h("thead", {}, h("tr", {}, ...head)), tbody)));

  function render() {
    const { words, pos } = st.get();
    const rows = whitespaceTokenize(words).map((w) => {
      const s = porterStem(w);
      const l = lemmatize(w, pos);
      return { w, s, l, printed: Object.hasOwn(SLIDE_STEMS, w.toLowerCase()) ? SLIDE_STEMS[w.toLowerCase()] : undefined };
    });
    const known = rows.filter((r) => r.printed);
    renderValues(dl, {
      "words": int(rows.length),
      "distinct stems": int(new Set(rows.map((r) => r.s.stem)).size),
      "distinct lemmas": int(new Set(rows.map((r) => r.l.lemma)).size),
      "stems that are not the word itself": int(rows.filter((r) => r.s.stem !== r.w.toLowerCase()).length),
      "lemmas that are not the word itself": int(rows.filter((r) => r.l.lemma !== r.w.toLowerCase()).length),
      "stems equal to the textbook output": `${int(known.filter((r) => r.printed === r.s.stem).length)} of ${int(known.length)}`,
    }, ["distinct stems", "distinct lemmas"]);
    tbody.replaceChildren(
      ...rows.map((r) =>
        h(
          "tr",
          {},
          h("th", { scope: "row" }, r.w),
          h("td", {}, h("strong", {}, r.s.stem)),
          h("td", {}, r.s.trace.length ? r.s.trace.map(ruleText).join("; ") : "no rule fired"),
          h("td", {}, r.printed ? `${r.printed} (${r.printed === r.s.stem ? "same" : "differs"})` : "not printed"),
          h("td", {}, h("strong", {}, r.l.lemma)),
          h("td", {}, r.l.how),
        ),
      ),
    );
  }
  const off = st.on(render);
  env.track(off);
  render();
}
