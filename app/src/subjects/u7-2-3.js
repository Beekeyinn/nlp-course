// 7.2.3 bind. Raw numbers top level; strings in s; f (4 dp) and n (trimmed) mirror the raw tree. Numbers from js/core.
import { codePoints, fertility, graphemeFallback, textUnits, utf8Bytes } from "../../../js/core/preprocessing.js";
import { sum, vocabSizes } from "../../../js/core/applications.js";
import { DEFAULT_EN } from "../../../js/shared/preprocessing-data.js";
import { fmtTree } from "./fmt-tree.js";
import { toyBpe, units } from "./u7-shared.js";

// Trailing zeros trimmed.
const plain = (x) => String(+x.toFixed(4));

// Compute input: not the worked sentence. Three words, two spaces.
const ALT = { text: "मेरो देश नेपाल" };

const hex = (b) => b.toString(16).toUpperCase().padStart(2, "0");

// Sentence counts: words, code points, clusters (rule fallback, same in every browser) and bytes.
function sentence(text) {
  const u = textUnits(text);
  return { text, words: u.words, codePoints: u.codePoints, clusters: u.graphemesRules, bytes: u.bytes };
}

// Code-point cards grouped by cluster, for the picker figure.
const cardsOf = (text) =>
  graphemeFallback(text).map((g) =>
    codePoints(g).map((c) => ({ char: c.char, hex: c.hex, kind: c.kind, bytes: c.bytes, byteHex: utf8Bytes(c.char).map(hex).join(" ") })),
  );

export function bind(subject) {
  const D = subject.data;
  const bytesPer = D.bytesPerCodePoint;
  const T = D.toyBpe;

  // Picker words and the two the exam asks about.
  const w = D.picker.map(units);
  const cards = D.picker.map(cardsOf);
  w.forEach((u, i) => {
    if (cards[i].length !== u.clusters || cards[i].flat().length !== u.codePoints) throw new Error(`u7-2-3: cards of ${u.text} disagree with its counts`);
  });
  const sundar = w[1];
  const nepalko = w[2];
  if (sundar.text !== D.words[1] || nepalko.text !== D.words[0] + D.suffixes[0]) throw new Error("u7-2-3: picker words 1 and 2 must be the exam words");

  // Worked sentence: spaces split the words and are one byte each.
  const sent = sentence(D.sentence);
  const sw = D.words.map(units);
  const spaces = sent.words - 1;
  const devCodePoints = sum(sw.map((u) => u.codePoints));
  const devClusters = sum(sw.map((u) => u.clusters));
  const devBytes = devCodePoints * bytesPer;
  if (devCodePoints + spaces !== sent.codePoints || devClusters + spaces !== sent.clusters || devBytes + spaces !== sent.bytes) {
    throw new Error("u7-2-3: word counts plus spaces must rebuild the sentence counts");
  }

  // Toy byte-level BPE, English-only and both-trained, same merge count, on the Nepali and the English sentence.
  const enWords = textUnits(DEFAULT_EN).words;
  const tok = {
    neEn: toyBpe({ text: D.sentence, corpus: "en", merges: T.bothMerges }),
    neBoth: toyBpe({ text: D.sentence, corpus: "both", merges: T.bothMerges }),
    enEn: toyBpe({ text: DEFAULT_EN, corpus: "en", merges: T.bothMerges }),
    enBoth: toyBpe({ text: DEFAULT_EN, corpus: "both", merges: T.bothMerges }),
  };
  const fert = {
    neEn: fertility(tok.neEn, sent.words),
    neBoth: fertility(tok.neBoth, sent.words),
    enEn: fertility(tok.enEn, enWords),
    enBoth: fertility(tok.enBoth, enWords),
  };
  // The claim "every byte stays a token" must hold in the toy.
  if (tok.neEn !== sent.bytes - spaces) throw new Error("u7-2-3: the English-only tokenizer must leave every Devanagari byte as a token");

  // Merges slider: both sentences after k merges, for each training corpus.
  const sweepFor = (corpus) =>
    Array.from({ length: T.bothMerges + 1 }, (_, merges) => {
      const nepali = toyBpe({ text: D.sentence, corpus, merges });
      const english = toyBpe({ text: DEFAULT_EN, corpus, merges });
      return { merges, nepali, english, fertNepali: fertility(nepali, sent.words), fertEnglish: fertility(english, enWords) };
    });
  const sweep = { en: sweepFor("en"), both: sweepFor("both") };
  const sweepMax = Math.max(...[...sweep.en, ...sweep.both].flatMap((r) => [r.nepali, r.english]));
  if (sweep.en[T.bothMerges].nepali !== tok.neEn || sweep.both[T.bothMerges].nepali !== tok.neBoth) throw new Error("u7-2-3: the sweep must end on the worked token counts");

  // Suffixes: whole forms against stems plus suffixes.
  const vs = vocabSizes(D.stems.length, D.suffixes.length);
  const vocab = { stems: D.stems.length, suffixes: D.suffixes.length, word: vs.word, subword: vs.subword };
  const forms = D.stems.flatMap((st) => [st, ...D.suffixes.map((x) => st + x)]);

  // Compute question: bytes of another sentence, and the slip behind each wrong option.
  const as = sentence(ALT.text);
  const altSpaces = as.words - 1;
  const altDev = as.codePoints - altSpaces;
  const altDevBytes = utf8Bytes(ALT.text.replace(/\s+/g, "")).length;
  const keyed = { codePoints: as.codePoints, noSpaces: altDevBytes, right: as.bytes, allThree: as.codePoints * bytesPer };
  const options = Object.values(keyed).sort((a, b) => a - b);
  if (options.indexOf(keyed.right) !== 2 || new Set(options).size !== 4) throw new Error("u7-2-3: compute options must be distinct with the key third");
  const alt = { words: as.words, spaces: altSpaces, codePoints: as.codePoints, devCodePoints: altDev, devBytes: altDevBytes, bytes: as.bytes, allThree: keyed.allThree };

  // NFC of the precomposed letter.
  const after = D.nfc.precomposed.normalize("NFC");

  const raw = {
    bytesPer,
    w,
    cards,
    sw,
    sent,
    spaces,
    devCodePoints,
    devClusters,
    devBytes,
    enWords,
    merges: T,
    tok,
    fert,
    sweep,
    sweepMax,
    vocab,
    vocabForms: vocab.suffixes + 1, // bare stem plus each suffix
    alt,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    exCount: [sent.words, sent.codePoints, sent.clusters, sent.bytes],
    exWords: [sundar.codePoints, sundar.clusters, sundar.bytes, nepalko.codePoints, nepalko.clusters, nepalko.bytes],
  };

  const s = {
    sentence: D.sentence,
    english: DEFAULT_EN,
    words: D.words.join(", "),
    picker: D.picker,
    forms,
    stems: D.stems,
    stemList: D.stems.join(", "),
    suffixList: D.suffixes.join(", "),
    sundarPoints: codePoints(sundar.text).map((c) => c.char).join(", "),
    sundarClusters: graphemeFallback(sundar.text).join(", "),
    nepalkoClusters: graphemeFallback(nepalko.text).join(", "),
    nfc: {
      pre: D.nfc.precomposed,
      preHex: codePoints(D.nfc.precomposed)[0].hex,
      hex: codePoints(after).map((c) => c.hex),
    },
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), s },
    compute: {
      input: { text: ALT.text },
      options,
      optionKeys: Object.keys(keyed).sort((a, b) => keyed[a] - keyed[b]),
      labels: { text: "sentence" },
    },
  };
}
