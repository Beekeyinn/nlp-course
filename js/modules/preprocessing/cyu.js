// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { bpeTrain, initWords, lemmatize, parseCorpus, porterStem } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";

const CORPUS = "hug*10 pug*5 pun*12 bun*4 hugs*5";

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  const stud = porterStem("studies").stem;
  choice(body, {
    q: `<strong>1. Concept.</strong> A ${dfn("stemmer")} turns <em>studies</em> into <em>${stud}</em>. Why is that acceptable?`,
    options: [
      { text: `A stemmer is a lookup in a ${dfn("lexicon", "dictionary")}, so ${stud} must be a real word.` },
      { text: `A stemmer only cuts endings by rule. Its job is to give related words one shared key, not a readable word, so ${stud} is fine for search and counting.`, ok: true },
      { text: "A stemmer always returns the lemma, and the lemma of studies is studi." },
    ],
    why: `Stemming is rule-based chopping with no dictionary. ${dfn("lemmatization", "Lemmatization")} is the method that returns real words: ${lemmatize("studies", "n").lemma}.`,
  });

  const best = () => bpeTrain(initWords(parseCorpus(CORPUS)), 1).trace[0].counts;
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> A ${dfn("bpe", "BPE")} corpus is <code data-output>${CORPUS}</code> (word*count, each word ends with the end-of-word marker). Count every neighbouring pair. Give the count of the most frequent pair, then of the second most frequent.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Two counts",
    expected: () => best().slice(0, 2).map((c) => c.count),
    steps: [
      { text: "<strong>Split.</strong> Each word becomes its letters plus the end marker, for example h u g &lt;/w&gt;." },
      { text: `<strong>Count pairs</strong> (weighted by word count). Top three: ${best().slice(0, 3).map((c) => `(${c.pair[0]}, ${c.pair[1]}) = ${fmt(c.count, 0)}`).join(", ")}.` },
      { text: "Pair (u, g) comes from hug (10), pug (5) and hugs (5). Pair (p, u) comes from pug (5) and pun (12).", tex: T`\mathrm{count}(u,g)=10+5+5=${fmt(best()[0].count, 0)}` },
    ],
  });

  const asNoun = lemmatize("running", "n").lemma;
  const asVerb = lemmatize("running", "v").lemma;
  choice(body, {
    q: `<strong>3. What breaks if…</strong> the ${dfn("lemmatizer")} is given the wrong ${dfn("part of speech")} for <em>running</em>?`,
    options: [
      { text: "Nothing: a lemma depends only on the spelling." },
      { text: `The answer changes. As a verb the lemma is <em>${asVerb}</em>; treated as a noun it stays <em>${asNoun}</em>. That is why lemmatization needs a tagger first.`, ok: true },
      { text: "The lemmatizer crashes because it has no stem to cut." },
    ],
    why: `The same spelling has different lemmas by part of speech: ${asVerb} for the verb, ${asNoun} for the noun. A stemmer needs no tag, a lemmatizer does.`,
  });
}
