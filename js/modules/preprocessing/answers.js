// Model answers for the three essay questions: Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1. Numbers from js/core.
import { DEFAULT_HMM, allPaths, obsIndex } from "../../core/preprocessing.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn } from "../../ui/dom.js";
import { DEFAULT_EN, DEFAULT_NE } from "./data.js";
import { bpeRun, stemLemma, stemLemmaCounts, tagRun } from "./calc.js";
import { toyTokens } from "./toy.js";

export const STEM_GIVEN = { pairs: "better/a best/a goes/v going/v was/v studies/v" };
export const VIT_GIVEN = { hmm: DEFAULT_HMM, words: ["they", "can", "fish"] };
export const BPE_GIVEN = { corpus: "low*5 lower*2 newest*6 widest*3", merges: 5, word: "lowest" };

export const STEM_PROMPT = "Explain stemming and lemmatization with examples. State how they differ and when to use each.";
export const VIT_PROMPT = "Explain the Viterbi algorithm for part-of-speech tagging with a hidden Markov model, and compute the best tag sequence for the sentence below.";
export const BPE_PROMPT = "Explain byte-pair encoding. Why does a Nepali sentence need more tokens than the same sentence in English?";

export function modelAnswerStem(g = STEM_GIVEN) {
  const rows = stemLemma(g.pairs);
  const [ds, dl] = stemLemmaCounts(g.pairs);
  const list = (f) => rows.map(f).join(", ");
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("stemming")} cuts word endings with fixed rules to reach a stem, for example the ${dfn("porter stemmer", "Porter stemmer")} turns studies into studi. The stem need not be a word. ${dfn("lemmatization")} looks the word up in a ${dfn("lexicon")} and, using its ${dfn("part of speech")}, returns the dictionary form, the ${dfn("lemma")}, for example studies into study.`, earn: "1 mark for stemming as rule-based ending removal. 1 mark for lemmatization as lexicon lookup giving a valid word." },
      { part: "Formula", marks: 2, text: "", tex: T`\text{stem: }\ \text{ies}\to\text{i},\quad \text{ing}\to\varnothing\ (\text{if the stem has a vowel});\qquad \text{lemma}=\text{lexicon}(w,\ \text{pos})`, inWords: "a stemmer is an ordered list of suffix rules with conditions; a lemmatizer is a dictionary lookup keyed by the word and its part of speech.", earn: "1 mark for a suffix rule with its condition. 1 mark for the lookup key (word, POS)." },
      { part: "Why they differ", marks: 3, text: `Stemming is fast and needs no linguistic knowledge, but stems can be non-words (studi) and the rules make two kinds of error: ${dfn("over-stemming")}, joining unrelated words (organization and organ), and ${dfn("under-stemming")}, missing related ones (runner stays runner while running becomes run). Lemmatization returns valid words and keeps meaning (better becomes good), but it is slower and needs the POS: running is run as a verb and running as a noun.`, earn: "1 mark for stems that are not words. 1 mark for lemmas that are valid words and need POS. 1 mark for the speed against accuracy trade-off or an over- or under-stemming example." },
      { part: "Worked numeric", marks: 2, text: `Words with POS: ${g.pairs}. Stems: ${list((r) => r.s.stem)}, so ${fmt(ds, 0)} distinct. Lemmas: ${list((r) => r.l.lemma)}, so ${fmt(dl, 0)} distinct. The lemmatizer merges better and best into good and goes and going into go; the stemmer cannot.`, earn: "1 mark for the stems. 1 mark for the lemmas with the right POS." },
      { part: "Conclusion", marks: 1, text: "Use stemming for speed where exact words do not matter, such as search indexing. Use lemmatization where meaning and valid words matter, and tag the POS first.", earn: "1 mark for matching each method to a use." },
    ],
    mistakes: [
      "Saying a stem is always a dictionary word. The Porter stemmer gives studi, goe and wa.",
      "Forgetting that lemmatization needs the part of speech: running as a noun stays running.",
      "Giving definitions with no example. Two words with their outputs earn the worked marks.",
      "Writing nltk output from memory as if it were certain. A Porter-style stemmer gives flying -> fli, studies -> studi.",
    ],
  };
}

export function modelAnswerViterbi(g = VIT_GIVEN) {
  const v = tagRun(g);
  const N = g.hmm.states.length;
  const n = g.words.length;
  const paths = allPaths(g.hmm, obsIndex(g.hmm, g.words));
  const col = (t) => fmtVec(v.delta[t], 4);
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("pos tagging")} gives each word a ${dfn("tag")}. An ${dfn("hmm", "HMM")} treats the tags as ${dfn("hidden state", "hidden states")} that follow a ${dfn("markov assumption", "Markov chain")} (a tag depends on the previous tag) and each tag emits a word. The ${dfn("viterbi algorithm", "Viterbi algorithm")} finds the single most probable tag sequence by ${dfn("dynamic programming")}.`, earn: "1 mark for tags as hidden states with transition and emission probabilities. 1 mark for Viterbi finding the most probable sequence." },
      { part: "Formula", marks: 2, text: "", tex: T`\delta_1(j)=\pi_j\,b_j(w_1),\quad \delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t),\quad \psi_t(j)=\arg\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]`, inWords: "the best score of any path that ends in tag j at word t is the best earlier tag times the transition, times the emission; psi remembers which earlier tag won.", earn: "1 mark for the initialisation and the max recursion. 1 mark for the back-pointer and the final argmax." },
      { part: "Why Viterbi", marks: 3, text: `Trying every path costs N<sup>T</sup> = ${fmt(paths.length, 0)} paths here and explodes with length. Viterbi keeps only the best path into each (word, tag) node, so it does about T·N² = ${fmt(n * N * N, 0)} steps. It takes a maximum, not a sum (the ${dfn("forward algorithm")} sums, and gives the total probability of the words), and back-pointers recover the path. For long sentences work with ${dfn("log probability", "log probabilities")} to avoid ${dfn("underflow")}.`, earn: "1 mark for exponential brute force against polynomial dynamic programming. 1 mark for max with back-pointers, not sum. 1 mark for log space or the Markov assumption." },
      { part: "Worked numeric", marks: 2, text: `Words: ${g.words.join(" ")}. Column 1: ${col(0)}. Column 2: ${col(1)}. Column ${n}: ${col(n - 1)}. The largest is ${fmt(v.bestProb, 4)} in tag ${g.hmm.states[v.last]}. Following the back-pointers gives ${v.tags.join(" ")}.`, earn: "1 mark for the trellis columns. 1 mark for the best probability and the tag sequence." },
      { part: "Conclusion", marks: 1, text: `The best tag sequence is ${v.tags.join(" ")} with probability ${fmt(v.bestProb, 4)}, found in ${fmt(n * N * N, 0)} steps instead of ${fmt(paths.length, 0)} paths.`, earn: "1 mark for the answer stated with the saving." },
    ],
    mistakes: [
      "Adding instead of taking the maximum in the recursion. That is the forward algorithm, not Viterbi.",
      "Leaving out the emission term $b_j$($w_t$), or using it at the wrong word.",
      "Picking the best tag for each word on its own. Start from the best last node and follow the back-pointers.",
      "Starting with a transition from nothing. The first column uses the start probabilities π.",
      "Multiplying many small probabilities without logs on long sentences.",
    ],
  };
}

export function modelAnswerBpe(g = BPE_GIVEN) {
  const r = bpeRun(g);
  const m = r.merges;
  const ne = toyTokens(DEFAULT_NE, "en", 30);
  const en = toyTokens(DEFAULT_EN, "en", 30);
  const neMixed = toyTokens(DEFAULT_NE, "both", 30);
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("bpe", "Byte-pair encoding (BPE)")} builds a ${dfn("subword tokenization", "subword")} ${dfn("vocabulary")} from a ${dfn("corpus")}. It starts from single characters or bytes and repeatedly ${dfn("merge", "merges")} the most frequent adjacent pair into a new symbol, keeping the list of merges.`, earn: "1 mark for the start from characters or bytes. 1 mark for repeated merging of the most frequent pair." },
      { part: "Formula", marks: 2, text: "", tex: T`(a^{*},b^{*})=\arg\max_{(a,b)}\sum_{w}n_w\,\#(a,b\text{ in }w),\qquad a^{*}\,b^{*}\to a^{*}b^{*}`, inWords: "count each neighbouring pair, weighted by how often its word occurs; the most frequent pair becomes one symbol. The vocabulary grows by one symbol per merge.", earn: "1 mark for the frequency-weighted pair count. 1 mark for the merge step." },
      { part: "Why and why Nepali", marks: 3, text: `Common words end up as one token and rare or unseen words as several pieces, so there is no unknown word. Each ${dfn("devanagari", "Devanagari")} ${dfn("code point")} takes 3 bytes in ${dfn("utf-8", "UTF-8")}, and a ${dfn("byte-level bpe", "byte-level")} tokenizer starts from bytes. It only learns Devanagari merges if Devanagari is in its training text. In the toy tokenizer after 30 merges learned from English only, the Nepali sentence costs ${fmt(ne, 0)} tokens against ${fmt(en, 0)} for English; trained on both, ${fmt(neMixed, 0)}. More tokens means more compute, a fuller context window and a higher bill.`, earn: "1 mark for subwords handling rare words. 1 mark for 3 bytes per Devanagari code point. 1 mark for merges following the training mix, with the cost." },
      { part: "Worked numeric", marks: 2, text: `Corpus ${g.corpus}. The first ${fmt(m.length, 0)} merges are ${m.map((x) => `${x.pair[0]}+${x.pair[1]} (${fmt(x.count, 0)})`).join(", ")}. The vocabulary has ${fmt(r.vocabSize, 0)} symbols. The unseen word ${g.word} becomes ${r.encoded.join(" ")}.`, earn: "1 mark for the merge order and counts. 1 mark for encoding the new word." },
      { part: "Conclusion", marks: 1, text: "BPE trades a fixed vocabulary for flexible pieces. The fairness cost is that scripts under-represented in training are cut into many more tokens.", earn: "1 mark for the trade-off and the language cost." },
    ],
    mistakes: [
      "Describing BPE as splitting at spaces. It learns pieces from pair frequencies.",
      "Forgetting that pair counts are weighted by word frequency.",
      "Breaking ties differently without saying so. State the rule: the pair seen first.",
      "Saying Nepali needs more tokens because it is a harder language. The cause is the 3-byte code points and the training mix.",
    ],
  };
}
