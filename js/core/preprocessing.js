// Text preprocessing core, module 6 (Unit 1, plus Unit 7 Nepali case). Pure, DOM-free. Re-exports unicode.js, bpe.js, hmm.js.
// Stemmer and lemmatizer are TEACHING SUBSETS. Porter outputs here are not verified against nltk. BPE, Viterbi, grapheme rules: not covered in slides.

// RE-EXPORTS. unicode.js: VIRAMAS, isVirama, codePointKind, utf8Length, utf8Bytes, codePoints, graphemeFallback, graphemeClusters, textUnits.
// bpe.js: END, parseCorpus, splitWord, initWords, pairCounts, mergeSymbols, bpeTrain, bpeEncode, bpeTokens, tokenCount.

// hmm.js: DEFAULT_HMM, obsIndex, viterbi, jointProb, allPaths, forwardProb, rowSums, isDistribution, underflow. Contracts sit in each file header.
// isWord(token) -> boolean; true when token holds a letter, mark or number (\p{L}, \p{M}, \p{N}); false for pure punctuation.

// whitespaceTokenize(text) -> string[]; split on whitespace runs, punctuation stays attached ("widest," is one token).
// ruleTokenize(text) -> string[]; match /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*|[^\s\p{L}\p{M}\p{N}]/gu.

// Word = letters/marks/digits with inner apostrophes or hyphens kept ("don't", "well-known"); every other non-space code point is its own token. Devanagari words stay whole.
// tokenStats(tokens, { lowercase = true, dropPunct = false }) -> { tokens, types, bigrams, trigrams, ttr }.

// dropPunct removes tokens failing isWord first. types = distinct tokens after lower-casing; bigrams = max(0, n-1); trigrams = max(0, n-2); ttr = types/n, 0 when n = 0.
// parseTagged(text) -> [[word, tag]]; pieces "word/TAG" split at the LAST "/"; piece without "/" gets tag "".

// extractByTag(tagged, prefix) -> [[word, tag]]; entries whose tag startsWith prefix.
// nounsVerbs(tagged) -> { nouns, verbs }; nouns = tag prefix "NN" (NN, NNS, NNP, NNPS), verbs = prefix "VB"; MD and others excluded.

// fertility(tokenCount, wordCount) -> number; tokens per word, 0 when wordCount = 0. ratio(a, b) -> a / b, 0 when b = 0.
// measure(stem) -> number; Porter m = count of vowel-then-consonant runs. Vowels a e i o u, plus y when the previous letter is a consonant.

// porterStem(word) -> { word, stem, trace }; trace = [{ step, suffix, repl, from, to }] in firing order. Lower-cases first.
// Words of 2 letters or fewer, or not purely a-z, get no rule and an empty trace; stem is the lower-cased word (word keeps the original). Steps: 1a, 1b, 1b cleanup, 1c, 2, 3, 4, 5a, 5b.

// 1a sses>ss ies>i ss>ss s>(drop). 1b eed>ee when m(stem)>0; ed, ing dropped when the stem has a vowel; then cleanup: at/bl/iz + e; double consonant (not l, s, z) -> single; m = 1 and stem ends consonant-vowel-consonant (last not w, x, y) + e.
// 1c y>i when stem is longer than 1 letter and ends in a consonant (nltk-style, matches flying>fli in the slides; the original paper asks only for a vowel in the stem).

// Steps 2, 3, 4: longest matching suffix of the step is tried; if its condition fails the step ends. Step 2/3 need m(stem)>0, step 4 needs m(stem)>1 (suffix "ion" also needs the stem to end in s or t).
// 5a drops final e when m>1, or m = 1 and stem not consonant-vowel-consonant. 5b drops double final l when m>1. Rule tables: STEP2, STEP3, STEP4.

// LEMMAS = { n, v, a }: Sets of known lemmas per part of speech (tiny teaching lexicon). EXCEPTIONS = { n, v, a }: irregular form -> lemma. DETACH = { n, v, a }: [[suffix, replacement]] tried in order.
// lemmatize(word, pos = "n") -> { lemma, how }; pos "n" | "v" | "a". Order: exception, already a lemma, first detachment whose result is in LEMMAS[pos], else unchanged (how = "not in lexicon: unchanged").

// TAG_LEXICON: closed-class words -> Penn tag. ruleTag(token, first = false) -> { tag, rule }; lexicon first, then rules: digits CD; punctuation; -ly RB; -ing VBG (length > 4); -ed VBD (length > 3);
// capitalised and not first token NNP; -s but not -ss NNS; default NN. Mimics the rule-based tagger in 1.1_essentials_of_classical_Nlp.pdf p.2.

// posOfTag(tag) -> "v" | "a" | "n"; VB* gives v, JJ* gives a, everything else n.
// pipelineRun(text) -> { chars, rows, tokens, words, types }; rows = [{ token, word, tag, tagRule, pos, stem, stemRules, lemma, how }] (word is false for punctuation, whose stem and lemma equal the token).

export * from "./unicode.js";
export * from "./bpe.js";
export * from "./hmm.js";

const WORD_RE = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*|[^\s\p{L}\p{M}\p{N}]/gu;
const HAS_WORD = /[\p{L}\p{M}\p{N}]/u;

export const isWord = (token) => HAS_WORD.test(token);
export const whitespaceTokenize = (text) => String(text).split(/\s+/).filter(Boolean);
export const ruleTokenize = (text) => String(text).match(WORD_RE) ?? [];

export function tokenStats(tokens, { lowercase = true, dropPunct = false } = {}) {
  const kept = dropPunct ? tokens.filter(isWord) : tokens;
  const norm = lowercase ? kept.map((t) => t.toLowerCase()) : kept;
  const n = norm.length;
  const types = new Set(norm).size;
  return { tokens: n, types, bigrams: Math.max(0, n - 1), trigrams: Math.max(0, n - 2), ttr: n ? types / n : 0 };
}

export function parseTagged(text) {
  return String(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((piece) => {
      const k = piece.lastIndexOf("/");
      return k > 0 ? [piece.slice(0, k), piece.slice(k + 1)] : [piece, ""];
    });
}

export const extractByTag = (tagged, prefix) => tagged.filter(([, tag]) => tag.startsWith(prefix));
export const nounsVerbs = (tagged) => ({ nouns: extractByTag(tagged, "NN"), verbs: extractByTag(tagged, "VB") });
export const fertility = (tokenCount, wordCount) => (wordCount ? tokenCount / wordCount : 0);
export const ratio = fertility;

// ---- Porter-style stemmer ----

const isCons = (w, i) => {
  const c = w[i];
  if ("aeiou".includes(c)) return false;
  if (c === "y") return i === 0 || !isCons(w, i - 1);
  return true;
};

export function measure(s) {
  const L = s.length;
  let i = 0;
  let m = 0;
  while (i < L && isCons(s, i)) i++;
  while (i < L) {
    while (i < L && !isCons(s, i)) i++;
    if (i >= L) break;
    m++;
    while (i < L && isCons(s, i)) i++;
  }
  return m;
}

const hasVowel = (s) => Array.from(s, (_, i) => !isCons(s, i)).some(Boolean);
const endsDouble = (s) => s.length >= 2 && s.at(-1) === s.at(-2) && isCons(s, s.length - 1);
const endsCvc = (s) => s.length >= 3 && isCons(s, s.length - 1) && !isCons(s, s.length - 2) && isCons(s, s.length - 3) && !"wxy".includes(s.at(-1));
const longestFirst = (rules) => rules.slice().sort((a, b) => b[0].length - a[0].length);

export const STEP2 = longestFirst([
  ["ational", "ate"], ["tional", "tion"], ["enci", "ence"], ["anci", "ance"], ["izer", "ize"], ["abli", "able"], ["alli", "al"],
  ["entli", "ent"], ["eli", "e"], ["ousli", "ous"], ["ization", "ize"], ["ation", "ate"], ["ator", "ate"], ["alism", "al"],
  ["iveness", "ive"], ["fulness", "ful"], ["ousness", "ous"], ["aliti", "al"], ["iviti", "ive"], ["biliti", "ble"],
]);
export const STEP3 = longestFirst([["icate", "ic"], ["ative", ""], ["alize", "al"], ["iciti", "ic"], ["ical", "ic"], ["ful", ""], ["ness", ""]]);
export const STEP4 = longestFirst(
  ["al", "ance", "ence", "er", "ic", "able", "ible", "ant", "ement", "ment", "ent", "ion", "ou", "ism", "ate", "iti", "ous", "ive", "ize"].map((s) => [s, ""]),
);

export function porterStem(word) {
  const trace = [];
  const raw = String(word);
  let w = raw.toLowerCase();
  if (w.length <= 2 || !/^[a-z]+$/.test(w)) return { word: raw, stem: w, trace };
  const set = (step, suffix, repl, to) => {
    if (to !== w) trace.push({ step, suffix, repl, from: w, to });
    w = to;
  };

  for (const [suf, rep] of [["sses", "ss"], ["ies", "i"], ["ss", "ss"], ["s", ""]]) {
    if (w.endsWith(suf)) {
      set("1a", suf, rep, w.slice(0, -suf.length) + rep);
      break;
    }
  }

  let cleanup = false;
  if (w.endsWith("eed")) {
    if (measure(w.slice(0, -3)) > 0) set("1b", "eed", "ee", `${w.slice(0, -3)}ee`);
  } else {
    for (const suf of ["ed", "ing"]) {
      if (w.endsWith(suf) && hasVowel(w.slice(0, -suf.length))) {
        set("1b", suf, "", w.slice(0, -suf.length));
        cleanup = true;
        break;
      }
    }
  }
  if (cleanup) {
    if (/(at|bl|iz)$/.test(w)) set("1b cleanup", "", "e", `${w}e`);
    else if (endsDouble(w) && !"lsz".includes(w.at(-1))) set("1b cleanup", w.slice(-2), w.at(-1), w.slice(0, -1));
    else if (measure(w) === 1 && endsCvc(w)) set("1b cleanup", "", "e", `${w}e`);
  }

  if (w.endsWith("y")) {
    const stem = w.slice(0, -1);
    if (stem.length > 1 && isCons(stem, stem.length - 1)) set("1c", "y", "i", `${stem}i`);
  }

  for (const [step, table, need] of [["2", STEP2, 0], ["3", STEP3, 0], ["4", STEP4, 1]]) {
    const hit = table.find(([suf]) => w.endsWith(suf));
    if (!hit) continue;
    const stem = w.slice(0, -hit[0].length);
    const okIon = hit[0] !== "ion" || /[st]$/.test(stem);
    if (measure(stem) > need && okIon) set(step, hit[0], hit[1], stem + hit[1]);
  }

  if (w.endsWith("e")) {
    const stem = w.slice(0, -1);
    const m = measure(stem);
    if (m > 1 || (m === 1 && !endsCvc(stem))) set("5a", "e", "", stem);
  }
  if (measure(w) > 1 && endsDouble(w) && w.endsWith("l")) set("5b", "ll", "l", w.slice(0, -1));
  return { word: raw, stem: w, trace };
}

// ---- dictionary lemmatizer ----

export const LEMMAS = {
  n: new Set(["cat", "dog", "animal", "study", "country", "mouse", "man", "woman", "child", "foot", "fish", "can", "run", "go", "bank", "month", "word", "report", "runner", "organization", "generalization", "relation", "bird", "book", "day", "city", "story", "party", "box", "bus", "church", "dish", "person"]),
  v: new Set(["be", "have", "do", "go", "run", "study", "fly", "fish", "can", "sing", "walk", "play", "learn", "love", "jump", "stop", "try", "carry", "take", "give", "see", "make", "come", "write", "read", "trouble", "relate", "organize", "like", "use", "close", "need", "swim"]),
  a: new Set(["good", "bad", "fast", "big", "small", "tall", "happy", "quick", "lazy", "long", "beautiful", "brown", "high", "other"]),
};

export const EXCEPTIONS = {
  n: { mice: "mouse", men: "man", women: "woman", children: "child", feet: "foot", geese: "goose", teeth: "tooth", people: "person" },
  v: { was: "be", were: "be", is: "be", are: "be", am: "be", been: "be", being: "be", had: "have", has: "have", did: "do", does: "do", done: "do", went: "go", gone: "go", ran: "run", running: "run", flew: "fly", flown: "fly", flied: "fly", sang: "sing", sung: "sing", took: "take", taken: "take", gave: "give", given: "give", saw: "see", seen: "see", made: "make", came: "come", wrote: "write", written: "write", swimming: "swim" },
  a: { better: "good", best: "good", worse: "bad", worst: "bad", bigger: "big", biggest: "big" },
};

export const DETACH = {
  n: [["ses", "s"], ["xes", "x"], ["ches", "ch"], ["shes", "sh"], ["ies", "y"], ["es", ""], ["s", ""]],
  v: [["ies", "y"], ["es", ""], ["s", ""], ["ed", ""], ["ed", "e"], ["ing", ""], ["ing", "e"]],
  a: [["er", ""], ["est", ""], ["er", "e"], ["est", "e"]],
};

export function lemmatize(word, pos = "n") {
  const w = String(word).toLowerCase();
  const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined); // own keys only: "constructor" is not a lexicon entry
  const exc = own(own(EXCEPTIONS, pos) ?? {}, w);
  if (exc) return { lemma: exc, how: "irregular form in the lexicon" };
  if (own(LEMMAS, pos)?.has(w)) return { lemma: w, how: "already a lemma" };
  for (const [suf, rep] of own(DETACH, pos) ?? []) {
    if (!w.endsWith(suf)) continue;
    const cand = w.slice(0, -suf.length) + rep;
    if (LEMMAS[pos].has(cand)) return { lemma: cand, how: `drop -${suf}${rep ? `, add -${rep}` : ""}` };
  }
  return { lemma: w, how: "not in lexicon: unchanged" };
}

// ---- rule-based tagger and pipeline ----

export const TAG_LEXICON = {
  the: "DT", a: "DT", an: "DT", and: "CC", or: "CC", but: "CC", in: "IN", on: "IN", of: "IN", than: "IN", over: "IN", with: "IN", for: "IN", at: "IN",
  i: "PRP", you: "PRP", he: "PRP", she: "PRP", it: "PRP", we: "PRP", they: "PRP", will: "MD", can: "MD", could: "MD", would: "MD", to: "TO",
  is: "VBZ", am: "VBP", are: "VBP", was: "VBD", were: "VBD", be: "VB", not: "RB", very: "RB", faster: "JJR", better: "JJR", other: "JJ",
};

export function ruleTag(token, first = false) {
  const lower = token.toLowerCase();
  if (Object.hasOwn(TAG_LEXICON, lower)) return { tag: TAG_LEXICON[lower], rule: "lexicon lookup" };
  if (/^\p{N}+$/u.test(token)) return { tag: "CD", rule: "all digits" };
  if (!isWord(token)) return { tag: /^[.!?]$/.test(token) ? "." : token === "," ? "," : "SYM", rule: "punctuation" };
  if (lower.endsWith("ly")) return { tag: "RB", rule: "ends in -ly" };
  if (lower.endsWith("ing") && lower.length > 4) return { tag: "VBG", rule: "ends in -ing" };
  if (lower.endsWith("ed") && lower.length > 3) return { tag: "VBD", rule: "ends in -ed" };
  if (!first && /^\p{Lu}/u.test(token)) return { tag: "NNP", rule: "capitalised inside the sentence" };
  if (lower.endsWith("s") && !lower.endsWith("ss")) return { tag: "NNS", rule: "ends in -s" };
  return { tag: "NN", rule: "default tag" };
}

export const posOfTag = (tag) => (tag.startsWith("VB") ? "v" : tag.startsWith("JJ") ? "a" : "n");

export function pipelineRun(text) {
  const tokens = ruleTokenize(text);
  const rows = tokens.map((token, i) => {
    const word = isWord(token);
    const { tag, rule: tagRule } = ruleTag(token, i === 0);
    const pos = posOfTag(tag);
    const st = word ? porterStem(token) : { stem: token, trace: [] };
    const lem = word ? lemmatize(token, pos) : { lemma: token, how: "punctuation" };
    return { token, word, tag, tagRule, pos, stem: st.stem, stemRules: st.trace, lemma: lem.lemma, how: lem.how };
  });
  const words = rows.filter((r) => r.word);
  return { chars: Array.from(String(text)).length, rows, tokens: tokens.length, words: words.length, types: new Set(words.map((r) => r.token.toLowerCase())).size };
}
