// Two data-flow animations: the NLP pipeline and the BPE training loop. Numbers: js/core via pipelineRun() and the BPE model.
import { fmt } from "../../ui/format.js";
import { T, dfn, h, store } from "../../ui/dom.js";
import { rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { bpeEncode, pipelineRun } from "../../core/preprocessing.js";
import { DEFAULT_SENTENCE } from "./data.js";
import { ruleText } from "./morph.js";
import { capField, sync } from "./parts.js";

const int = (x) => fmt(x, 0);
const B = (id, label, col, row, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, math }); // 260 pitch gives 120-unit edges
const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label) => ({ edge, label, colorVar: null });
const list = (xs, f = String) => xs.map(f).join(", ") || "none";
const pairText = (p) => `${p[0]} + ${p[1]}`;

// ---- NLP pipeline ----
export function pipelineSpec() {
  const run = (s) => pipelineRun(s.text);
  const boxes = [
    B("raw", "Raw text", 0, 0.5, (s) => M(T`\text{text}=c_1c_2\cdots c_N`, "one string of N characters (code points).", { characters: int(run(s).chars), text: s.text })),
    B("tok", "Tokenize", 1, 0.5, (s) => M(T`\text{tokens}=\text{findall}(\text{word}\mid\text{punctuation mark})`, "a word is a run of letters and digits with inner apostrophes or hyphens; every other mark is its own token.", { tokens: list(run(s).rows, (r) => r.token) })),
    B("stem", "Stem (no POS needed)", 2, 0, (s) => M(T`\text{stem}(w)=\text{Porter-style suffix stripping}`, "chop endings by fixed rules; the result may not be a word.", { stems: list(run(s).rows.filter((r) => r.word), (r) => `${r.token} → ${r.stem}${r.stemRules.length ? ` (${r.stemRules.map(ruleText).join("; ")})` : ""}`) })),
    B("tag", "POS tag", 2, 1, (s) => M(T`\text{tag}(w)=\text{lexicon, else suffix rule, else NN}`, "a rule-based tagger: look the word up first, then try suffix rules.", { tags: list(run(s).rows, (r) => `${r.token}/${r.tag} (${r.tagRule})`) })),
    B("lemma", "Lemmatize (needs POS)", 3, 1, (s) => M(T`\text{lemma}(w,\text{pos})=\text{dictionary lookup}`, "the tag picks noun, verb or adjective, then an irregular-form table or suffix drop finds a dictionary word.", { lemmas: list(run(s).rows.filter((r) => r.word), (r) => `${r.token} as ${r.pos} → ${r.lemma} (${r.how})`) })),
    B("out", "Normalised tokens", 4, 0.5, (s) => M(T`(\text{token},\text{stem},\text{lemma})`, "what the next stage, such as a classifier or an index, receives.", { rows: list(run(s).rows.filter((r) => r.word), (r) => `${r.token}: ${r.stem} | ${r.lemma}`) })),
  ];
  const edges = [
    E("raw", "tok", (s) => `${int(run(s).chars)} characters`),
    E("tok", "stem", (s) => `${int(run(s).tokens)} tokens`),
    E("tok", "tag", (s) => `${int(run(s).tokens)} tokens`),
    E("tag", "lemma", (s) => `${int(run(s).tokens)} (token, tag)`),
    E("stem", "out", (s) => `${int(run(s).words)} stems`),
    E("lemma", "out", (s) => `${int(run(s).words)} lemmas`),
  ];
  const steps = (s) => {
    const r = run(s);
    const words = r.rows.filter((x) => x.word);
    return [
      { caption: `The sentence enters as one string of ${r.chars} characters.`, active: ["raw"], packets: [pk("raw>tok", "text")], values: { text: s.text } },
      { caption: `Tokenize: cut it into ${r.tokens} tokens. The two copies go to the stemmer and to the tagger.`, active: ["tok"], packets: [pk("tok>stem", "tokens"), pk("tok>tag", "tokens")], values: { tokens: list(r.rows, (x) => x.token) } },
      { caption: "Stem: strip endings by rule. No tag is needed, but the stems may not be real words.", active: ["stem"], packets: [pk("stem>out", "stems")], values: { stems: list(words, (x) => `${x.token} → ${x.stem}`) } },
      { caption: "Tag: give every token a part of speech, from a lexicon first and suffix rules second.", active: ["tag"], packets: [pk("tag>lemma", "tags")], values: { tags: list(r.rows, (x) => `${x.token}/${x.tag}`) } },
      { caption: "Lemmatize: the tag tells the dictionary lookup whether to treat a word as noun, verb or adjective.", active: ["lemma"], packets: [pk("lemma>out", "lemmas")], values: { lemmas: list(words, (x) => `${x.token} → ${x.lemma}`) } },
      { caption: `The next stage receives ${r.words} words with their stems and lemmas; ${r.types} are distinct.`, active: ["out"], packets: [], values: { "distinct words": int(r.types), "words": int(r.words) } },
    ];
  };
  return { boxes, edges, steps };
}

// ---- BPE training loop ----
export function bpeSpec() {
  const ends = (s) => s.tr?.best;
  const boxes = [
    B("corpus", "Corpus with counts", 0, 0, (s) => M(T`C=\{(w_i,\,n_i)\}`, "each distinct word w and how many times n it appears.", { corpus: list(s.corpus, (w) => `${w.word}×${w.count}`) })),
    B("split", "Split + end marker", 1, 0, (s) => M(T`w\to(c_1,\dots,c_m,\langle /w\rangle)`, "every word becomes its pieces plus an end-of-word marker.", { words: list(s.words.slice(0, 6), (w) => `${w.word}: ${w.symbols.join(" ")}`) })),
    B("count", "Count adjacent pairs", 2, 0, (s) => M(T`\mathrm{count}(a,b)=\sum_{w}n_w\cdot\#(a,b\text{ in }w)`, "add up how often each neighbouring pair occurs, weighted by word count.", { "top pairs": list(s.tr?.counts.slice(0, 5) ?? [], (c) => `${pairText(c.pair)}: ${int(c.count)}`) })),
    B("pick", "Pick the most frequent", 3, 0, (s) => M(T`(a^{*},b^{*})=\arg\max_{(a,b)}\mathrm{count}(a,b)`, "the winner; on a tie the pair seen first wins.", { pair: ends(s) ? `${pairText(ends(s).pair)}, ${int(ends(s).count)} times` : "none" })),
    B("merge", "Merge everywhere", 3, 1, (s) => M(T`a^{*}\,b^{*}\;\to\;a^{*}b^{*}`, "every adjacent a*, b* becomes one new symbol.", { "corpus now": list(s.tr?.words.slice(0, 6) ?? [], (w) => `${w.word}: ${w.symbols.join(" ")}`) })),
    B("vocab", "Vocabulary + merge list", 2, 1, (s) => M(T`V=\text{alphabet}\cup\{\text{one symbol per merge}\}`, "the vocabulary grows by one symbol per merge.", { "vocabulary size": int(s.vocabSize), merges: list(s.merges.slice(0, 8), (m) => `${m.step}. ${pairText(m.pair)}`) })),
    B("enc", "Encode a new word", 1, 1, (s) => M(T`\mathrm{encode}(w)=\text{replay merges }1,\dots,k\text{ in order}`, "cut the word into characters, then apply every learned merge in the order it was learned.", { word: s.state.word, tokens: list(s.encoded) })),
  ];
  const edges = [
    E("corpus", "split", (s) => `${int(s.corpus.length)} words, ${int(s.wordTokens)} tokens`),
    E("split", "count", (s) => `${int(s.symbolsBefore)} symbols`),
    E("count", "pick", (s) => `${int(s.tr?.counts.length ?? 0)} pair types`),
    E("pick", "merge", (s) => (ends(s) ? `${pairText(ends(s).pair)} × ${int(ends(s).count)}` : "no pair")),
    E("merge", "count", (s) => `${int(s.tr ? s.tr.words.reduce((a, w) => a + w.count * w.symbols.length, 0) : s.symbolsBefore)} symbols`),
    E("merge", "vocab", (s) => `${int(s.vocabSize)} symbols`),
    E("vocab", "enc", (s) => `${int(s.k)} merge rules`),
  ];
  const steps = (s) => {
    const b = ends(s);
    return [
      { caption: `The corpus has ${s.corpus.length} distinct words and ${s.wordTokens} word tokens in all.`, active: ["corpus"], packets: [pk("corpus>split", "words")], values: { corpus: list(s.corpus, (w) => `${w.word}×${w.count}`) } },
      { caption: `Each word is cut into pieces plus the end marker, so the corpus is ${s.symbolsBefore} symbols long.`, active: ["split"], packets: [pk("split>count", "symbols")], values: { "first words": list(s.words.slice(0, 4), (w) => `${w.word}: ${w.symbols.join(" ")}`) } },
      { caption: b ? `Merge ${s.n}: count every neighbouring pair, weighted by how often its word occurs.` : "No neighbouring pair is left to count.", active: ["count"], packets: [pk("count>pick", "pair counts")], values: { "top pairs": list(s.tr?.counts.slice(0, 5) ?? [], (c) => `${pairText(c.pair)}: ${int(c.count)}`) } },
      { caption: b ? `Pick the most frequent pair: ${pairText(b.pair)}, ${b.count} times. A tie goes to the pair seen first.` : "Nothing to pick.", active: ["pick"], packets: [pk("pick>merge", "best pair")], values: { pair: b ? pairText(b.pair) : "none", count: b ? int(b.count) : "0" } },
      { caption: b ? `Merge: every ${pairText(b.pair)} becomes the new symbol ${b.pair[0] + b.pair[1]}.` : "Nothing to merge.", active: ["merge"], packets: [pk("merge>count", "merged corpus")], values: { "new symbol": b ? b.pair[0] + b.pair[1] : "none", "corpus now": list(s.tr?.words.slice(0, 4) ?? [], (w) => `${w.word}: ${w.symbols.join(" ")}`) } },
      { caption: `Repeat count, pick and merge. After ${s.k} merges the corpus is ${s.symbolsAfter} symbols long.`, active: ["count", "pick", "merge"], packets: [pk("merge>vocab", "merge rules")], values: { merges: int(s.k), "corpus length now": int(s.symbolsAfter) } },
      { caption: `The vocabulary is the starting symbols plus one new symbol per merge: ${s.vocabSize} in all.`, active: ["vocab"], packets: [pk("vocab>enc", "rules in order")], values: { "vocabulary size": int(s.vocabSize), "merge list": list(s.merges.slice(0, 8), (m) => pairText(m.pair)) } },
      { caption: `A new word is cut into characters, then the merges are replayed in order: ${s.state.word} becomes ${s.encoded.length} tokens.`, active: ["enc"], packets: [], values: { word: s.state.word, tokens: list(s.encoded) } },
    ];
  };
  return { boxes, edges, steps };
}

function mountFlow(parent, env, { title, caption, spec, editor, state, subscribe, readout }) {
  const body = env.ctx.sections.collapsible(parent, title);
  body.parentElement.open = true;
  const fig = env.visual(body, "dataflow", { caption });
  const root = h("div");
  const dl = h("dl", { class: "st-values" });
  fig.append(editor, dl, root);
  const paint = () => renderValues(dl, readout(state()));
  paint();
  const df = env.ctx.dataflow.createDataFlow(root, { ...spec(), state: state() });
  const off = subscribe(() => {
    paint();
    df.update(state());
  });
  env.track(() => {
    off();
    df.destroy();
  });
}

export function buildFlows(body, env, bpe) {
  const pst = store({ text: DEFAULT_SENTENCE });
  const sentence = capField("Sentence", pst.get().text, (text) => pst.set({ text }), { wide: true });
  mountFlow(body, env, {
    title: "1. The NLP pipeline",
    caption: `A ${dfn("pipeline", "pipeline")} turns raw text into normalised tokens. Stemming does not need a tag; ${dfn("lemmatization", "lemmatization")} does. Select any box for its rule and the numbers for your sentence.`,
    spec: pipelineSpec,
    editor: h("div", { class: "ctl-row" }, sentence.el),
    state: () => pst.get(),
    subscribe: (fn) => pst.on(fn),
    readout: (st) => {
      const r = pipelineRun(st.text);
      return { characters: int(r.chars), tokens: int(r.tokens), "words (not punctuation)": int(r.words), "distinct words": int(r.types) };
    },
  });

  const corpusF = capField("Corpus", bpe.st.get().corpus, (corpus) => bpe.st.set({ corpus }), { wide: true });
  const traceF = rangeField("Merge to trace", { min: 1, max: 1, step: 1, value: bpe.st.get().trace }, (trace) => bpe.st.set({ trace }));
  const syncTrace = () => {
    const v = bpe.view();
    traceF.input.max = String(Math.max(v.total, 1));
    traceF.set(Math.max(v.n, 1));
  };
  syncTrace();
  const offs = [sync(corpusF.input, bpe.st, "corpus"), bpe.st.on(syncTrace)];
  env.track(() => offs.forEach((f) => f()));
  mountFlow(body, env, {
    title: "2. BPE: the merge loop",
    caption: `The ${dfn("BPE", "BPE")} loop. Count pairs, pick the best, merge, repeat. The corpus and the new word are shared with the BPE lab. Select a box for its math at the chosen merge.`,
    spec: bpeSpec,
    editor: h("div", { class: "ctl-row" }, corpusF.el, traceF.el),
    state: () => {
      const v = bpe.view();
      return { ...v, encoded: v.state.word ? bpeEncode(v.state.word, v.merges, v.opts) : [] };
    },
    subscribe: (fn) => bpe.st.on(fn),
    readout: (v) => ({
      "merge shown": `${int(v.n)} of ${int(v.total)}`,
      "pair merged": v.tr ? `${pairText(v.tr.best.pair)}, ${int(v.tr.best.count)} times` : "none",
      "new word": v.state.word,
      "new word after the merges in use": list(v.encoded),
    }),
  });
}
