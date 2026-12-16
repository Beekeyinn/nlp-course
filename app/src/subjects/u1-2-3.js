// 1.2.3 bind: raw finite numbers, values.f 4-dp strings, values.s display strings (tests skip s).
// No text data: toy inputs live here.
import { LEMMAS, lemmatize, measure, porterStem } from "../../../js/core/preprocessing.js";
import { parsePairs, stemLemma, stemLemmaCounts } from "../../../js/modules/preprocessing/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
export const POS_NAME = { n: "noun", v: "verb", a: "adjective" };

const WORDS = "studies/v running/v flying/v better/a goes/v cats/n"; // worked example and quick-picks
const EXAM = "better/a best/a goes/v going/v was/v studies/v"; // exam and trainer words
const ALT = "running/v runs/v runner/n ran/v"; // compute question: not the worked words
const TRACE_WORD = "generalization";
// Minimum m a Porter step needs: steps 2 and 3 want m > 0, step 4 wants m > 1. Only these three fire on TRACE_WORD.
const NEED = { 2: 0, 3: 0, 4: 1 };

export const PICKS = parsePairs(WORDS);

/** One fired rule as words: "1a: -ies → -i". */
function ruleText(t) {
  const body = t.suffix && t.repl ? `-${t.suffix} → -${t.repl}` : t.suffix ? `-${t.suffix} dropped` : `+${t.repl} added`;
  return `${t.step}: ${body}`;
}
export const ruleList = (trace) => (trace.length ? trace.map(ruleText).join("; ") : "no rule fires");

// Teaching word list = every lemma the lemmatizer knows, any tag. A stem outside it is a key, not a known word.
export const inLexicon = (w) => Object.values(LEMMAS).some((set) => set.has(w));

const col = (rows, f) => rows.map(f);
const distinct = (a) => new Set(a).size;
const list = (a) => a.join(", ");

// Core how "not in lexicon: unchanged" carries its own colon; reword so "Lemma x: <how>" has one.
export const howText = (how) => (how === "not in lexicon: unchanged" ? "not in the lexicon, so it stays unchanged" : how);

export function bind(_subject) {
  const rows = stemLemma(WORDS);
  const stems = col(rows, (r) => r.s.stem);
  const lemmas = col(rows, (r) => r.l.lemma);
  const badStems = rows.filter((r) => !(r.s.stem === r.w.toLowerCase() || inLexicon(r.s.stem))).length;

  const gen = porterStem(TRACE_WORD);
  const trace = gen.trace.map((t) => ({ ...t, m: measure(t.from.slice(0, t.from.length - t.suffix.length)), need: NEED[t.step] }));
  const genLemma = lemmatize(TRACE_WORD, "n");

  const ex = stemLemma(EXAM);
  const [examStems, examLemmas] = stemLemmaCounts(EXAM);
  const exStem = col(ex, (r) => r.s.stem);
  const exLemma = col(ex, (r) => r.l.lemma);

  const al = stemLemma(ALT);
  const alStems = distinct(col(al, (r) => r.s.stem));
  const alLemmas = distinct(col(al, (r) => r.l.lemma));
  const alN = al.length;

  const stemOf = (w) => porterStem(w).stem;
  const demoWord = "running";

  const raw = {
    counts: { words: rows.length, distinctStems: distinct(stems), distinctLemmas: distinct(lemmas), badStems },
    trace: { count: trace.length, m: col(trace, (t) => t.m), need: col(trace, (t) => t.need) },
    exam: { words: ex.length, distinctStems: examStems, distinctLemmas: examLemmas },
    // Exam checker key: [distinct stems, distinct lemmas].
    examCounts: [examStems, examLemmas],
    alt: { words: alN, stems: alStems, lemmas: alLemmas, ratio: alStems / alN, lemmaRatio: alLemmas / alN, oneStem: 1 / alN, none: alN / alN },
  };

  const s = {
    given: WORDS,
    w: col(rows, (r) => r.w),
    pos: col(rows, (r) => r.pos),
    posName: col(rows, (r) => POS_NAME[r.pos]),
    stem: stems,
    rule: col(rows, (r) => ruleList(r.s.trace)),
    lemma: lemmas,
    how: col(rows, (r) => howText(r.l.how)),
    stemList: list(stems),
    lemmaList: list(lemmas),
    // Intuition figure starts here; "running" is the word whose lemma flips with the tag.
    demo: {
      word: demoWord,
      stem: stemOf(demoWord),
      posA: POS_NAME.v,
      lemmaA: lemmatize(demoWord, "v").lemma,
      posB: POS_NAME.n,
      lemmaB: lemmatize(demoWord, "n").lemma,
      nonWord: stemOf("studies"),
    },
    over: { word: "organization", stem: stemOf("organization") },
    under: { word: "runner", stem: stemOf("runner"), related: stemOf("running") },
    // Typed literals in the theory pitfalls: the unit test asserts each equals these.
    stemOf: Object.fromEntries(["studies", "happily", "flying", "was", "goes", "organization", "runner", "running"].map((w) => [w, stemOf(w)])),
    lemmaOf: {
      studiesV: lemmatize("studies", "v").lemma,
      runningV: lemmatize("running", "v").lemma,
      runningN: lemmatize("running", "n").lemma,
      betterA: lemmatize("better", "a").lemma,
      goesN: lemmatize("goes", "n").lemma,
    },
    trace: {
      word: TRACE_WORD,
      stem: gen.stem,
      lemma: genLemma.lemma,
      how: howText(genLemma.how),
      rule: col(trace, ruleText),
      from: col(trace, (t) => t.from),
      to: col(trace, (t) => t.to),
    },
    exam: {
      given: EXAM,
      stem: exStem,
      lemma: exLemma,
      stemList: list(exStem),
      lemmaList: list(exLemma),
      stemPairs: col(ex, (r) => `${r.w} → ${r.s.stem}`).join(", "),
      lemmaPairs: col(ex, (r) => `${r.w}/${r.pos} → ${r.l.lemma}`).join(", "),
    },
    alt: {
      w: col(al, (r) => r.w),
      stem: col(al, (r) => r.s.stem),
      stemList: list(col(al, (r) => r.s.stem)),
      lemmaList: list(col(al, (r) => r.l.lemma)),
    },
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [raw.alt.oneStem, raw.alt.lemmaRatio, raw.alt.ratio, raw.alt.none].sort((a, b) => a - b);

  return { values: { ...raw, s, f: fmtTree(raw, { plainIntegers: false }) }, compute: { input: { words: ALT }, options, labels: { words: "words" } } };
}
