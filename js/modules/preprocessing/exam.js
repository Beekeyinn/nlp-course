// Exam-style problem cards: editable givens, live answer key, givens restated as live outputs, reveal-next-step checkers.
import { fmt } from "../../ui/format.js";
import { T, esc, h } from "../../ui/dom.js";
import { numInput, selectField } from "../../ui/forms.js";
import { texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { extractByTag, parseTagged, textUnits } from "../../core/preprocessing.js";
import { bpeRun, parsePairs, stemLemma, stemLemmaCounts, tagRun, textStats } from "./calc.js";
import { capField, matrixTable } from "./parts.js";
import { problems } from "./problems.js";

const int = (x) => fmt(x, 0);
const list = (xs) => xs.join(", ") || "none";
// Step texts are rendered as HTML: every typed value (words, tags, corpus, new word) goes through esc() first.
const safeList = (xs) => esc(list(xs));
const field = (label, value, onInput, attrs) => h("label", { class: "fld" }, h("span", { class: "fld-l" }, label), numInput(value, label, onInput, attrs));

// Each kind: editors(g, change) -> [el], restate(g), key(g) -> [{label, value}], steps(g, partIndex) -> [thunk -> {text, tex?}].
const KINDS = {
  viterbi: {
    editors: (g, change) => [
      h("div", { class: "ctl-row" }, ...g.words.map((w, i) => selectField(`Word ${i + 1}`, g.hmm.vocab.map((x) => [x, x]), w, (v) => change({ words: g.words.map((x, k) => (k === i ? v : x)) })).el)),
      h("div", { class: "hmm-tables" },
        matrixTable("Start probabilities π", [g.hmm.pi], { rowLabels: ["π"], colLabels: g.hmm.states, onChange: (M) => change({ hmm: { ...g.hmm, pi: M[0] } }) }).el,
        matrixTable("Transitions a: row = previous tag, column = next tag", g.hmm.A, { rowLabels: g.hmm.states, colLabels: g.hmm.states, cornerLabel: "from \\ to", onChange: (A) => change({ hmm: { ...g.hmm, A } }) }).el,
        matrixTable("Emissions b: row = tag, column = word", g.hmm.B, { rowLabels: g.hmm.states, colLabels: g.hmm.vocab, cornerLabel: "tag \\ word", onChange: (B) => change({ hmm: { ...g.hmm, B } }) }).el),
    ],
    restate: (g) => ({ "given sentence": g.words.join(" "), "given π": g.hmm.pi, "given transitions a": g.hmm.A, "given emissions b": g.hmm.B }),
    key(g) {
      const v = tagRun(g);
      const n = g.words.length;
      return [
        ...v.delta.map((col, t) => ({ label: `δ${t + 1} for ${g.hmm.states.join(", ")}`, value: col })),
        ...v.psi.slice(1).map((col, t) => ({ label: `back-pointer ψ${t + 2} (tag before)`, value: col.map((j) => g.hmm.states[j]).join(", ") })),
        { label: "best probability", value: v.bestProb },
        { label: "best tags", value: v.tags.join(" ") },
        { label: "last column then probability", value: [...v.delta[n - 1], v.bestProb] },
      ];
    },
    steps(g, part) {
      const v = () => tagRun(g);
      const N = g.hmm.states;
      if (part === 1)
        return [
          () => ({ text: `<strong>Start at the end.</strong> The largest value in the last column is ${fmt(v().bestProb, 6)}, in tag ${N[v().last]}.` }),
          ...g.words.slice(0, -1).map((_, k) => () => {
            const t = g.words.length - 2 - k;
            return { text: `<strong>Follow the back-pointer.</strong> The tag at word ${t + 2} is ${N[v().path[t + 1]]}; its pointer says word ${t + 1} was ${N[v().path[t]]}.` };
          }),
        ];
      return [
        () => ({ text: `<strong>Word 1.</strong> δ<sub>1</sub>(j) = π<sub>j</sub> · b<sub>j</sub>(${esc(g.words[0])}).`, tex: T`\delta_1=${texRow(v().delta[0], 6)}` }),
        ...g.words.slice(1).map((w, k) => () => ({
          text: `<strong>Word ${k + 2}: ${esc(w)}.</strong> For each tag take the largest of δ<sub>t−1</sub>(i) · a<sub>ij</sub> over the earlier tags i, then multiply by b<sub>j</sub>(${esc(w)}).`,
          tex: T`\delta_{${k + 2}}=${texRow(v().delta[k + 1], 6)}`,
        })),
        () => ({ text: `<strong>Read the last column.</strong> It holds the best probability of any path ending in each tag; the largest is ${fmt(v().bestProb, 6)}.` }),
      ];
    },
  },
  stemlemma: {
    editors: (g, change) => [h("div", { class: "ctl-row" }, capField("Word/POS pairs (n noun, v verb, a adjective)", g.pairs, (pairs) => change({ pairs }), { wide: true }).el)],
    restate: (g) => ({ "given words and POS": parsePairs(g.pairs).map(([w, p]) => `${w}/${p}`).join(" ") }),
    key(g) {
      const rows = stemLemma(g.pairs);
      const [ds, dl] = stemLemmaCounts(g.pairs);
      return [
        { label: "stems", value: rows.map((r) => r.s.stem).join(", ") },
        { label: "lemmas", value: rows.map((r) => r.l.lemma).join(", ") },
        { label: "distinct stems, distinct lemmas", value: [ds, dl] },
      ];
    },
    steps: (g) => [
      () => ({ text: `<strong>Stem each word</strong> with the suffix rules, ignoring the POS: ${stemLemma(g.pairs).map((r) => `${esc(r.w)} → ${esc(r.s.stem)}`).join(", ")}.` }),
      () => ({ text: `<strong>Lemmatize each word</strong> using its POS: ${stemLemma(g.pairs).map((r) => `${esc(r.w)}/${esc(r.pos)} → ${esc(r.l.lemma)}`).join(", ")}.` }),
      () => ({ text: `<strong>Count distinct values.</strong> ${int(stemLemmaCounts(g.pairs)[0])} distinct stems, ${int(stemLemmaCounts(g.pairs)[1])} distinct lemmas.` }),
    ],
  },
  bpe: {
    editors: (g, change) => [
      h("div", { class: "ctl-row" },
        capField("Corpus (word*count)", g.corpus, (corpus) => change({ corpus }), { wide: true }).el,
        field("Merges to learn", g.merges, (m) => change({ merges: Math.max(0, Math.round(m)) }), { min: "0", max: "40", step: "1" }),
        capField("New word to encode", g.word, (word) => change({ word })).el),
    ],
    restate: (g) => ({ "given corpus": g.corpus, "given merges": int(g.merges), "given new word": g.word }),
    key(g) {
      const r = bpeRun(g);
      return [
        { label: "merges, in order", value: r.merges.map((m) => `${m.pair[0]} + ${m.pair[1]}`).join("; ") },
        { label: "count of each merge", value: r.counts },
        { label: "vocabulary size", value: r.vocabSize },
        { label: "the new word becomes", value: r.encoded.join(" ") },
        { label: "tokens of the new word", value: r.encoded.length },
      ];
    },
    steps: (g, part) => {
      const r = () => bpeRun(g);
      if (part === 1)
        return [
          () => ({ text: `<strong>Vocabulary.</strong> Starting symbols (${r().base.length}) plus one new symbol per merge (${r().merges.length}) = ${r().vocabSize}.` }),
          () => ({ text: `<strong>Encode the new word.</strong> Cut it into characters plus the end marker, then replay the merges in order: ${esc(g.word)} becomes ${esc(r().encoded.join(" "))}.` }),
        ];
      return [
        () => ({ text: `<strong>Split.</strong> Every word becomes its characters plus the end marker, weighted by its count.` }),
        () => ({ text: `<strong>Count pairs, merge the most frequent, repeat.</strong> Merges: ${esc(r().merges.map((m) => `${m.pair[0]}+${m.pair[1]}`).join(", "))}.`, tex: T`\text{counts}=${texRow(r().counts, 0)}` }),
      ];
    },
  },
  stats: {
    editors: (g, change) => [h("div", { class: "ctl-row" }, capField("Sentence", g.text, (text) => change({ text }), { wide: true }).el)],
    restate: (g) => ({ "given sentence": g.text }),
    key(g) {
      const { words, all } = textStats(g.text);
      return [
        { label: "tokens (without punctuation)", value: words.tokens },
        { label: "tokens (with punctuation)", value: all.tokens },
        { label: "distinct lower-cased words", value: words.types },
        { label: "bigrams", value: words.bigrams },
        { label: "trigrams", value: words.trigrams },
        { label: "type-token ratio", value: words.ttr },
      ];
    },
    steps: (g) => {
      const { words } = textStats(g.text);
      return [
        () => ({ text: `<strong>Tokens.</strong> Cut into words and leave out punctuation: ${words.tokens} tokens. Bigrams are n − 1 = ${words.bigrams}, trigrams n − 2 = ${words.trigrams}.` }),
        () => ({ text: `<strong>Types.</strong> Lower-case, then count different words: ${words.types}.` }),
        () => ({ text: `<strong>Ratio.</strong> Types divided by tokens.`, tex: T`\dfrac{${words.types}}{${words.tokens}}=${fmt(words.ttr, 4)}` }),
      ];
    },
  },
  tagged: {
    editors: (g, change) => [h("div", { class: "ctl-row" }, capField("Tagged text (word/TAG)", g.tagged, (tagged) => change({ tagged }), { wide: true }).el)],
    restate: (g) => ({ "given tagged text": g.tagged }),
    key(g) {
      const t = parseTagged(g.tagged);
      const nouns = extractByTag(t, "NN");
      const verbs = extractByTag(t, "VB");
      return [
        { label: "nouns (NN*)", value: list(nouns.map(([w]) => w)) },
        { label: "verbs (VB*)", value: list(verbs.map(([w]) => w)) },
        { label: "number of nouns, number of verbs", value: [nouns.length, verbs.length] },
      ];
    },
    steps: (g) => {
      const t = parseTagged(g.tagged);
      return [
        () => ({ text: `<strong>Split each item</strong> into word and tag: ${esc(t.map(([w, tag]) => `${w}/${tag}`).join(" "))}.` }),
        () => ({ text: `<strong>Keep tags starting with NN</strong>: ${safeList(extractByTag(t, "NN").map(([w]) => w))}.` }),
        () => ({ text: `<strong>Keep tags starting with VB</strong>: ${safeList(extractByTag(t, "VB").map(([w]) => w))}. MD (modal) does not start with VB.` }),
      ];
    },
  },
  unicode: {
    editors: (g, change) => [h("div", { class: "ctl-row" }, capField("Sentence", g.text, (text) => change({ text }), { wide: true, lang: "ne" }).el)],
    restate: (g) => ({ "given sentence": g.text }),
    key(g) {
      const u = textUnits(g.text);
      return [
        { label: "words", value: u.words },
        { label: "code points", value: u.codePoints },
        { label: "grapheme clusters (pure rules)", value: u.graphemesRules },
        { label: "UTF-8 bytes", value: u.bytes },
        { label: "words, code points, grapheme clusters, bytes", value: [u.words, u.codePoints, u.graphemesRules, u.bytes] },
      ];
    },
    steps: (g) => {
      const u = textUnits(g.text);
      return [
        () => ({ text: `<strong>Words and code points.</strong> ${u.words} words; every letter, vowel sign, virama and space is one code point: ${u.codePoints}.` }),
        () => ({ text: `<strong>Grapheme clusters.</strong> A vowel sign stays with its consonant and a conjunct (consonant, virama, consonant) stays whole: ${u.graphemesRules}.` }),
        () => ({ text: `<strong>UTF-8 bytes.</strong> 3 bytes per Devanagari code point and 1 per space or ASCII letter: ${u.bytes}.` }),
      ];
    },
  },
};

export function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  // Collapsed by default so practice is not spoiled; the live key sits inside.
  const keySlot = h("div");
  ctx.sections.answerKey(keySlot, { title: "Show answer key", hint: "Live answer key: it follows the givens above. Try the problem first." }).body.append(dl);
  const checkers = h("div", { class: "checkers" });
  // Givens restated as live outputs: they stay on screen, and move, while the answer key is hidden.
  const restated = h("dl", { class: "st-values" });

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(copy(g)), tol: 1e-3, steps: kind.steps(g, k) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    renderValues(dl, Object.fromEntries(kind.key(g).map((e) => [e.label, e.value])));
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
    keySlot,
    checkers,
  );
  refresh();
}

// Parts get a copy so a part can never edit the live given.
const copy = (g) => structuredClone(g);

export function buildExam(body, env) {
  const exam = problems.filter((p) => p.id.startsWith("exam-"));
  const more = problems.filter((p) => !p.id.startsWith("exam-"));
  exam.forEach((p) => card(body, env, p));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
