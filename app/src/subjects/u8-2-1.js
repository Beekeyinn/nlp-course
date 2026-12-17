// 8.2.1 bind. Raw numbers top level; values.f 4dp, values.n trimmed, values.t lists. Numbers from core.
import { deletion, mixRows } from "../../../js/core/interpretability.js";
import { fmtTree } from "./fmt-tree.js";
import { near, trim4, vec } from "./u8-shared.js";

// word: both probs + both drops vs full
const scored = (full, w) => ({ word: w.word, without: w.without, only: w.only, ...deletion({ full, withoutTop: w.without, onlyTop: w.only }) });

// explainer: probs + drops
const scoredPair = (full, p) => ({ without: p.without, only: p.only, ...deletion({ full, withoutTop: p.without, onlyTop: p.only }) });

export function bind(subject) {
  const D = subject.data;
  const full = D.deletion.full;
  const review = D.sentence.text.split(" ");

  // bad data throws here, not in figure
  if (!near(D.sentence.probability, full)) throw new Error("u8-2-1: sentence.probability and deletion.full must agree");
  if (D.perWord.map((w) => w.word).join(" ") !== D.sentence.text) throw new Error("u8-2-1: perWord must list the review words in order");
  if ([...D.explainer.ranking].sort().join(" ") !== [...review].sort().join(" ")) throw new Error("u8-2-1: the explainer ranking must hold each review word once");

  const words = D.perWord.map((w) => scored(full, w));
  const ranking = D.explainer.ranking;
  const top = ranking[0];
  const topIndex = review.indexOf(top);
  const named = words[topIndex];
  if (!near(named.without, D.deletion.withoutTop) || !near(named.only, D.deletion.onlyTop)) throw new Error("u8-2-1: perWord of the named word must equal data.deletion");
  const dd = deletion(D.deletion);

  // least-moving word
  const least = words.reduce((a, b) => (b.comprehensiveness < a.comprehensiveness ? b : a));

  // theory compare: X, Y words
  const pick = (word) => {
    const w = words.find((x) => x.word === word);
    if (!w) throw new Error(`u8-2-1: compare word ${word} is not in the review`);
    return w;
  };
  const cmp = { x: pick(D.compare.x), y: pick(D.compare.y) };
  if (!(cmp.x.comprehensiveness > cmp.y.comprehensiveness && cmp.x.sufficiency < cmp.y.sufficiency)) throw new Error("u8-2-1: explainer X must lead on both scores");

  // attention demo: two weights, one output
  const { values: rows, weightsOne, weightsTwo } = D.attentionDemo;
  const names = Object.keys(rows);
  const mat = names.map((k) => rows[k]);
  const w1 = names.map((k) => weightsOne[k]);
  const w2 = names.map((k) => weightsTwo[k]);
  const att = { names, rows: mat, w1, w2, out1: mixRows(w1, mat), out2: mixRows(w2, mat) };

  // exam2: two explainers
  const e2 = D.exam2;
  const exam2 = { full: e2.full, x: scoredPair(e2.full, e2.x), y: scoredPair(e2.full, e2.y) };

  // compute Q: alt review; one mistake per wrong option
  const a = D.alt;
  const altScores = deletion(a);
  const alt = { full: a.full, withoutTop: a.withoutTop, onlyTop: a.onlyTop, comprehensiveness: altScores.comprehensiveness, sufficiency: altScores.sufficiency, gap: a.onlyTop - a.withoutTop };
  const keyed = { sufficiency: alt.sufficiency, right: alt.comprehensiveness, gap: alt.gap, withoutTop: alt.withoutTop };

  const raw = {
    sentence: D.sentence,
    count: review.length,
    top,
    topIndex,
    del: D.deletion,
    deletion: dd,
    words,
    least,
    cmp,
    att,
    exam2,
    alt,
    cites: D.cites,
    // exam check keys, label order
    exDeletion: [dd.comprehensiveness, dd.sufficiency],
    exTwo: [exam2.x.comprehensiveness, exam2.x.sufficiency, exam2.y.comprehensiveness, exam2.y.sufficiency],
  };

  const t = {
    ranking: ranking.join(", "),
    words: review.join(", "),
    without: review.filter((_, i) => i !== topIndex).join(" "),
    att: { a: vec(mat[0]), b: vec(mat[1]), d: vec(mat[2]), w1: vec(w1), w2: vec(w2), out1: vec(att.out1), out2: vec(att.out2) },
  };

  return {
    values: { ...raw, review, ranking, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { full: alt.full, withoutTop: alt.withoutTop, onlyTop: alt.onlyTop },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { full: "probability on the full review", withoutTop: "probability without the top-ranked word", onlyTop: "probability with only the top-ranked word" },
    },
  };
}
