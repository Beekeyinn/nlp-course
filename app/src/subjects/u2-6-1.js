// 2.6.1 bind: raw numbers top level, values.f 4-dp strings, values.s display strings. Uses tfidf.cooccurrence + tfidf.cosine (plain neighbour counts), NOT embeddings.cooccurrence (GloVe 1/d weights).
// Strings among raw values (vocab, sentences) documented here; tests skip them.
import { cooccurrence, cosine } from "../../../js/core/tfidf.js";
import { dot, norm } from "../../../js/core/embeddings.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: another two-sentence corpus, not the worked one, so the answer cannot be recalled.
const ALT = { sentences: [["a", "cat", "eats"], ["a", "dog", "runs"]], vocab: ["a", "cat", "eats", "dog", "runs"], window: 1 };

export function bind(subject) {
  const { sentences, vocab, window: span } = subject.data;
  const M = cooccurrence(sentences, vocab, span);
  const row = (w) => M[vocab.indexOf(w)];
  const [catRow, dogRow, milkRow] = ["cat", "dog", "milk"].map(row);

  // Alternative corpus: the right answer and three common mistakes.
  const aM = cooccurrence(ALT.sentences, ALT.vocab, ALT.window);
  const aRow = (w) => aM[ALT.vocab.indexOf(w)];
  const [aCat, aDog] = [aRow("cat"), aRow("dog")];
  const sharedAt = aCat.map((n, j) => (n > 0 && aDog[j] > 0 ? j : -1)).filter((j) => j >= 0);
  const alt = {
    catRow: aCat,
    dogRow: aDog,
    dot: dot(aCat, aDog),
    normCat: norm(aCat),
    normDog: norm(aDog),
    cos: cosine(aCat, aDog),
    direct: aM[ALT.vocab.indexOf("cat")][ALT.vocab.indexOf("dog")], // mistake: how often cat stands next to dog
    oneLength: dot(aCat, aDog) / norm(aCat), // mistake: divide by one length only
    sharedOnly: cosine(sharedAt.map((j) => aCat[j]), sharedAt.map((j) => aDog[j])), // mistake: compare only the shared neighbour
  };

  const raw = {
    vocab,
    sentences,
    window: span,
    size: vocab.length,
    M,
    catRow,
    dogRow,
    milkRow,
    dotCatDog: dot(catRow, dogRow),
    dotCatMilk: dot(catRow, milkRow),
    normCat: norm(catRow),
    normDog: norm(dogRow),
    normMilk: norm(milkRow),
    // Sum of squared entries of each row, printed under the length (the row length is its square root).
    sqCat: dot(catRow, catRow),
    sqDog: dot(dogRow, dogRow),
    sqMilk: dot(milkRow, milkRow),
    catDog: cosine(catRow, dogRow),
    catMilk: cosine(catRow, milkRow),
    direct: M[vocab.indexOf("cat")][vocab.indexOf("dog")], // mistake option: cat next to dog
    alt,
  };

  const s = { sentence0: sentences[0].join(" "), sentence1: sentences[1].join(" "), vocab: vocab.join(", ") };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [alt.direct, alt.cos, alt.oneLength, alt.sharedOnly].sort((a, b) => a - b);

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s },
    compute: { input: { first: ALT.sentences[0].join(" "), second: ALT.sentences[1].join(" "), window: ALT.window }, labels: { first: "first sentence", second: "second sentence", window: "window size" }, options },
  };
}
