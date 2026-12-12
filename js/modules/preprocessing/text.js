// Prose sections: idea, core theory (formulas, derivation, variant notes, sources), pitfalls. Prose budget: 350 words.
import { DEFAULT_HMM, bpeEncode, bpeTrain, initWords, lemmatize, parseCorpus, porterStem, textUnits, underflow } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";
import { tagRun } from "./calc.js";
import { BPE_GIVEN } from "./answers.js";

export function buildIdea(body, env) {
  const { ctx } = env;
  const { intuition, prose } = ctx.sections;
  intuition(
    body,
    `Computers cannot read raw text. Picture sorting a pile of post. First you split the pile into single items (${dfn("token", "tokens")}). Then you trim each address to a shared core (${dfn("stemming", "stem")} or ${dfn("lemma")}). Last you label each item, parcel or bill (${dfn("part of speech")}). Every step makes mistakes that the next step inherits, so know what each one really does.`,
  );
  prose(body, "Start with the tokenizer lab: change the text and watch the counts.");
}

export function buildTheory(body, env) {
  const { prose, source, collapsible } = env.ctx.sections;
  const { formula } = env.ctx.katex;

  prose(body, `${dfn("tokenization")} cuts text into ${dfn("token", "tokens")}: at spaces, by rules, or into ${dfn("subword tokenization", "subwords")}. Counting tokens gives the number of ${dfn("bigram", "bigrams")} (n − 1) and the ${dfn("type-token ratio")}.`);
  formula(body, T`\text{TTR}=\dfrac{\#\text{distinct tokens}}{\#\text{tokens}},\qquad \#\text{bigrams}=n-1,\quad \#\text{trigrams}=n-2`, "divide the number of different words by the number of words; a text of n tokens has n − 1 neighbouring pairs and n − 2 triples.");

  prose(body, `${dfn("bpe", "BPE")} starts from single symbols and repeatedly ${dfn("merge", "merges")} the most frequent neighbouring pair, so common words become one token and rare words stay in pieces. New text replays the merges in order.`);
  formula(body, T`(a^{*},b^{*})=\arg\max_{(a,b)}\ \sum_{w}n_w\cdot\#(a,b\text{ in }w),\qquad |V|=|V_0|+\#\text{merges}`, "count each neighbouring pair weighted by its word's frequency, merge the winner into one new symbol; the vocabulary grows by one symbol per merge.");

  prose(body, `${dfn("devanagari", "Devanagari")} letters are several ${dfn("code point", "code points")}: a consonant, a vowel sign, a ${dfn("virama")}. One ${dfn("grapheme cluster")} is what a reader sees as one letter. In ${dfn("utf-8", "UTF-8")} each code point costs 3 bytes, which a ${dfn("byte-level bpe", "byte-level")} tokenizer must first merge back.`);
  formula(body, T`\text{fertility}=\dfrac{\#\text{tokens}}{\#\text{words}},\qquad \text{bytes}=3\times\#\text{Devanagari code points}`, "the average number of tokens per word; a language costs more when its text has a higher fertility.");

  prose(body, `A ${dfn("stemmer")} strips endings by ordered rules and can return a non-word. A ${dfn("lemmatizer")} looks the word up with its ${dfn("part of speech")} and returns a real ${dfn("lemma")}. The ${dfn("porter stemmer", "Porter")} rules depend on how many vowel-consonant groups m the stem keeps.`);
  formula(body, T`[C](VC)^{m}[V],\qquad \text{ies}\to\text{i},\quad \text{ing}\to\varnothing\ (\text{if the stem has a vowel}),\qquad \text{lemma}=\text{lexicon}(w,\text{pos})`, "m counts vowel-then-consonant groups in the stem; a rule fires only if its condition holds; a lemma needs the word and its tag.");

  prose(body, `An ${dfn("hmm", "HMM")} tagger treats tags as ${dfn("hidden state", "hidden states")}. ${dfn("viterbi algorithm", "Viterbi")} keeps, for each tag at each word, only the best path in and a ${dfn("back-pointer")}, then reads the answer backwards from the best last tag.`);
  formula(body, T`\delta_1(j)=\pi_j\,b_j(w_1),\quad \delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t),\quad \psi_t(j)=\arg\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]`, "the best score of a path ending in tag j at word t is the best earlier tag times the transition, times the emission; ψ remembers which earlier tag won.");
  formula(body, T`\hat t_T=\arg\max_j\delta_T(j),\qquad \hat t_{t-1}=\psi_t(\hat t_t)`, "start from the best tag at the last word, then follow the back-pointers to the first word.");

  prose(body, `${dfn("ner", "NER")} marks names of people, places and organisations; ${dfn("wsd", "WSD")} picks the meaning of a word such as bank; ${dfn("parsing")} finds sentence structure. They sit on top of tagging. The slides only show NER output, so the rest is not covered in slides.`);

  source(
    body,
    "class_materials/1_essentials_of_classical.pdf p.2-3, 9-10; class_materials/1.1_essentials_of_classical_Nlp.pdf p.1-3 (POS, HMM tagging); class_materials/1-Complete_NLP_Intro_Classic.pdf p.7-8, 20-21 (stemming, lemmatization); class_materials/Embeddings_Fundamentals of NLP.pdf p.9-17 (Porter and WordNet outputs, POS, NER); class_materials/Assignment_1.pdf p.1-2 (extract nouns and verbs). Not covered in slides: BPE, Unicode and Nepali, the Viterbi table (standard forms used), WSD and parsing.",
  );

  const dv = collapsible(body, "Show derivation: cost of Viterbi and why log space");
  const u = underflow(0.1, 400);
  formula(dv, T`\text{brute force}=N^{T}\ \text{paths},\qquad \text{Viterbi}=T\,N^{2}\ \text{steps}`, "every column needs N tags times N earlier tags, so the work grows with the sentence length T, not exponentially.");
  formula(dv, T`\ln\delta_t(j)=\max_i\big[\ln\delta_{t-1}(i)+\ln a_{ij}\big]+\ln b_j(w_t)`, `multiplying many numbers below 1 underflows (0.1 to the power 400 is ${u.direct === 0 ? "exactly 0" : "tiny"} in floating point, but its log is ${fmt(u.log, 1)}); adding logs avoids it and the best path is the same.`);

  const vn = collapsible(body, "Variant notes and caveats");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> The slides print flying as <em>fli</em> and happily as <em>happili</em>. A strict reading of the original Porter rule keeps the y when the stem has no vowel, which would give <em>fly</em>. This module follows the slide outputs (an NLTK-style rule for a final y) and does not claim that NLTK prints exactly these for every word." }),
    h("p", { html: "<strong>Variant note B.</strong> The slides lemmatize with WordNet and no part of speech, which means noun. That is why running stays <em>running</em> and goes becomes <em>go</em>. Pass the verb tag and running becomes <em>run</em>." }),
    h("p", { html: "<strong>Erratum note.</strong> The problem bank flags NLTK outputs as not recomputed (NLTK is not installed here). The stemmer and lemmatizer on this page are teaching subsets, checked by hand against the slide values, not against NLTK." }),
    h("p", { html: "<strong>Variant note C.</strong> The tag set is the Penn Treebank set used in the slides (NN, NNP, VB, VBP, MD, PRP and so on). The Viterbi example here uses 3 coarse tags (PRP, VB, NN) so that it fits in a table." }),
  );
}

export function buildPitfalls(body) {
  const counts = bpeTrain(initWords(parseCorpus(BPE_GIVEN.corpus)), 1).trace[0].counts;
  const tied = counts.filter((c) => c.count === counts[0].count);
  const esc = (t) => t.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const nepali = textUnits("नेपाल");
  const noun = lemmatize("running", "n").lemma;
  const verb = lemmatize("running", "v").lemma;
  const adj = lemmatize("better", "a").lemma;
  const unseen = bpeEncode("xyz", [], {});
  const u = underflow(0.1, 400);
  const jump = tagRun({ hmm: DEFAULT_HMM, words: ["they", "can", "jump"] });
  const items = [
    `<strong>A stem is not a word.</strong> studies becomes <em>${porterStem("studies").stem}</em>, happily <em>${porterStem("happily").stem}</em>, flying <em>${porterStem("flying").stem}</em>. Do not show stems to a user; use them as keys.`,
    `<strong>Rules misfire.</strong> was becomes <em>${porterStem("was").stem}</em> and goes <em>${porterStem("goes").stem}</em>. Over-stemming joins unrelated words (organization to <em>${porterStem("organization").stem}</em>); under-stemming misses related ones (runner stays <em>${porterStem("runner").stem}</em>).`,
    `<strong>A lemmatizer needs the part of speech.</strong> running gives <em>${noun}</em> as a noun but <em>${verb}</em> as a verb; better gives <em>${adj}</em> only if you say it is an adjective.`,
    `<strong>Ties in BPE.</strong> On the classic corpus ${fmt(tied.length, 0)} pairs tie at ${fmt(tied[0].count, 0)} (${esc(tied.map((c) => c.pair.join("+")).join(", "))}). The tie rule decides which merges first: this page takes the pair seen first. Say your rule in an exam.`,
    `<strong>Unseen characters stay whole.</strong> With no merges, xyz is ${fmt(unseen.length, 0)} separate symbols. A byte-level tokenizer never fails, but a character it has not seen costs several tokens.`,
    `<strong>Code points, clusters and bytes differ.</strong> The Nepali word नेपाल has ${fmt(nepali.codePoints, 0)} code points, ${fmt(nepali.graphemesRules, 0)} grapheme clusters and ${fmt(nepali.bytes, 0)} UTF-8 bytes. Say which one you count.`,
    `<strong>Long products vanish.</strong> 0.1 multiplied 400 times is ${u.direct === 0 ? "exactly 0" : "about 0"} on a computer, while its log is ${fmt(u.log, 1)}. Use log probabilities for long sentences. And ln 0 is −∞, not a number to add to.`,
    `<strong>Best tag per word is not the best path.</strong> The last column only says which tag ends the best path; the back-pointers give the tags before it.`,
    `<strong>An unseen word has probability 0.</strong> With the word jump outside the emission table, every path scores ${fmt(jump.bestProb, 4)}. Real taggers smooth the emissions.`,
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
