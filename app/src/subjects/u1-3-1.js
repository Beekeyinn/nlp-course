// 1.3.1 bind: raw numbers top level, values.f 4-dp strings, values.s display STRINGS only (lists, tagged text, plain table probabilities).
// Numbers from js/core; text file never imported.
import { DEFAULT_HMM, jointProb, nounsVerbs, obsIndex, parseTagged } from "../../../js/core/preprocessing.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
/** 0.6 -> "0.6", 1 -> "1": table entries as printed in the tables, no trailing zeros. */
export const plain = (x) => String(Number(fmt(x, 4)));

const HMM = DEFAULT_HMM;
export const WORDS = ["they", "can", "fish"];
export const READING_A = ["PRP", "VB", "VB"]; // fish as a verb
export const READING_B = ["PRP", "VB", "NN"]; // fish as a noun

// Compute-question input: a third path, not either worked reading.
const ALT = ["PRP", "NN", "NN"];
const ALT_WRONG_LAST = ["PRP", "NN", "VB"];

// Tagged texts of the exam; MD is not a verb (tag prefix VB only), as in the course tasks.
const TAGGED = "I/PRP love/VBP NLP/NNP and/CC I/PRP will/MD learn/VB NLP/NNP in/IN 2/CD month/NN ./. I/PRP am/VBP learning/VBG NLP/NNP";
const READS = "She/PRP reads/VBZ long/JJ reports/NNS quickly/RB";

/** Intuition sentence: chosen tag per word, and the candidate tags a word could take (keyed by lower-case spelling). */
export const CAN = {
  words: ["Can", "you", "can", "the", "can"],
  tags: ["MD", "PRP", "VB", "DT", "NN"],
  options: { can: ["MD", "VB", "NN"], you: ["PRP"], the: ["DT"] },
};

const OBS = obsIndex(HMM, WORDS);
const idxOf = (tags) => tags.map((t) => HMM.states.indexOf(t));

/** Per word: the move (pi for word 1, else a) and the emission b, with the running product after the word. */
export function pathSteps(tags) {
  const idx = idxOf(tags);
  let running = 1;
  return tags.map((tag, i) => {
    const move = i === 0 ? { name: `π(${tag})`, v: HMM.pi[idx[0]] } : { name: `a(${tags[i - 1]} → ${tag})`, v: HMM.A[idx[i - 1]][idx[i]] };
    const emit = { name: `b(${WORDS[i]} | ${tag})`, v: HMM.B[idx[i]][OBS[i]] };
    running *= move.v * emit.v;
    return { word: WORDS[i], move, emit, running };
  });
}

const joint = (tags) => jointProb(HMM, OBS, idxOf(tags));
const product = (fs) => fs.reduce((p, f) => p * f.v, 1);
const factorsOf = (tags) => pathSteps(tags).flatMap((s) => [s.move, s.emit]);

const tagCounts = (text) => {
  const tagged = parseTagged(text);
  const { nouns, verbs } = nounsVerbs(tagged);
  return { tagged, nouns, verbs };
};
const names = (pairs) => pairs.map(([w]) => w).join(", ");

export function bind() {
  const a = pathSteps(READING_A);
  const b = pathSteps(READING_B);
  const verbProduct = joint(READING_A);
  const nounProduct = joint(READING_B);
  const winnerIdx = verbProduct >= nounProduct ? 0 : 1;
  const winTags = [READING_A, READING_B][winnerIdx];
  const winnerProduct = [verbProduct, nounProduct][winnerIdx];

  const t = tagCounts(TAGGED);
  const r = tagCounts(READS);
  const pronouns = r.tagged.filter(([, g]) => g.startsWith("PRP")).length;
  const adverbs = r.tagged.filter(([, g]) => g.startsWith("RB")).length;
  const exactNN = r.tagged.filter(([, g]) => g === "NN").length;

  const altFactors = factorsOf(ALT);
  const altJoint = joint(ALT);
  const canWords = CAN.words.filter((w) => w.toLowerCase() === "can");

  const raw = {
    afterOne: a[0].running,
    afterTwo: a[1].running,
    verbProduct,
    nounProduct,
    winnerIdx,
    winnerProduct,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    paths: [verbProduct, nounProduct],
    taggedCounts: [t.nouns.length, t.verbs.length],
    readsCounts: [r.nouns.length, r.verbs.length],
    tagged: { nouns: t.nouns.length, verbs: t.verbs.length },
    // Check question 1: the right counts and the three slips (pronoun as noun, exact tag NN only, adverb as verb).
    reads: {
      nouns: r.nouns.length,
      verbs: r.verbs.length,
      nounsWithPronoun: r.nouns.length + pronouns,
      nounsExact: exactNN,
      verbsWithAdverb: r.verbs.length + adverbs,
    },
    canUses: canWords.length,
    canKinds: new Set(CAN.tags.filter((_, i) => CAN.words[i].toLowerCase() === "can")).size,
    // Compute-question explanations: right value and the three slips.
    alt: {
      joint: altJoint,
      wrongLast: joint(ALT_WRONG_LAST),
      noStart: product(altFactors.slice(1)),
      noEmit: product(altFactors.slice(0, -1)),
    },
  };

  const s = {
    words: WORDS.join(" "),
    pathA: READING_A.join(", "),
    pathB: READING_B.join(", "),
    pi: plain(a[0].move.v),
    b0: plain(a[0].emit.v),
    a1: plain(a[1].move.v),
    b1: plain(a[1].emit.v),
    aA: plain(a[2].move.v),
    bA: plain(a[2].emit.v),
    aB: plain(b[2].move.v),
    bB: plain(b[2].emit.v),
    afterOne: plain(a[0].running),
    afterTwo: plain(a[1].running),
    verbProduct: plain(verbProduct),
    nounProduct: plain(nounProduct),
    // Per reading and word, as printed: tag, move and emission (name + value), running product. For the See-it boxes.
    lane: [a, b].map((steps, k) =>
      steps.map((x, i) => ({
        word: x.word,
        tag: [READING_A, READING_B][k][i],
        move: x.move.name,
        moveVal: plain(x.move.v),
        emit: x.emit.name,
        emitVal: plain(x.emit.v),
        running: plain(x.running),
      })),
    ),
    winner: winnerIdx === 0 ? "A" : "B",
    winnerProduct: plain(winnerProduct),
    winnerFish: winTags.at(-1).startsWith("VB") ? "a verb" : "a noun",
    tagged: TAGGED,
    taggedNouns: names(t.nouns),
    taggedVerbs: names(t.verbs),
    reads: READS,
    readsNouns: names(r.nouns),
    readsVerbs: names(r.verbs),
    alt: {
      expr: altFactors.map((f) => plain(f.v)).join(" × "),
      wrongLastTags: ALT_WRONG_LAST.join(", "),
      bLast: plain(altFactors.at(-1).v),
    },
  };

  // Right value plus three common slips, ascending so the position gives nothing away.
  const options = [raw.alt.joint, raw.alt.wrongLast, raw.alt.noStart, raw.alt.noEmit].sort((x, y) => x - y);

  return { values: { ...raw, f: fmtTree(raw), s }, compute: { input: { tags: ALT.join(", ") }, options, labels: { tags: "tags" } } };
}
