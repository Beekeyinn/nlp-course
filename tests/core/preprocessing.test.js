// node:test for js/core/preprocessing.js (re-exports unicode.js, bpe.js, hmm.js). Expected values come from
// tests/fixtures/reference/preprocessing.json, one entry per case in tests/cases/preprocessing.json. Tolerance 1e-9.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/preprocessing.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/preprocessing.json"), "utf8"));
const refP = runReference("preprocessing");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// JSON cannot hold -Infinity; the Python side writes it as null, so the actual value gets the same treatment.
const nullInf = (x) => {
  if (Array.isArray(x)) return x.map(nullInf);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nullInf(v)]));
  return x === -Infinity ? null : x;
};

const check = async (fn, id, actual) => assertClose(nullInf(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

// Case helpers: "DEFAULT" names the module's toy HMM; any other value is an inline model.
const hmmOf = (h) => (h === "DEFAULT" ? core.DEFAULT_HMM : h);
const segOf = (s) => (s === "codepoint" ? { segment: (t) => Array.from(t, (ch) => ({ segment: ch })) } : null);
const trainOf = (c) => core.bpeTrain(core.initWords(core.parseCorpus(c.corpus), { unit: c.unit ?? "char" }), c.numMerges, { minCount: c.minCount ?? 1 }).merges;

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- unicode.js ----
cover("isVirama", (c) => core.isVirama(c.ch));
cover("codePointKind", (c) => core.codePointKind(c.ch));
cover("utf8Length", (c) => core.utf8Length(c.cp));
cover("utf8Bytes", (c) => core.utf8Bytes(c.text));
cover("codePoints", (c) => core.codePoints(c.text));
cover("graphemeFallback", (c) => core.graphemeFallback(c.text));
cover("graphemeClusters", (c) => core.graphemeClusters(c.text, segOf(c.segmenter)));
cover("textUnits", (c) => core.textUnits(c.text, segOf(c.segmenter)));

// ---- bpe.js ----
cover("parseCorpus", (c) => core.parseCorpus(c.text));
cover("splitWord", (c) => core.splitWord(c.word, c.opts));
cover("initWords", (c) => core.initWords(core.parseCorpus(c.text), c.opts));
cover("pairCounts", (c) => core.pairCounts(core.initWords(core.parseCorpus(c.text), c.opts)));
cover("mergeSymbols", (c) => core.mergeSymbols(c.symbols, c.pair));
cover("bpeTrain", (c) => {
  const r = core.bpeTrain(core.initWords(core.parseCorpus(c.corpus), { unit: c.unit ?? "char" }), c.numMerges, { minCount: c.minCount ?? 1 });
  return r;
});
cover("bpeEncode", (c) => core.bpeEncode(c.word, trainOf(c), { unit: c.unit ?? "char", endMarker: c.endMarker ?? true }));
cover("bpeTokens", (c) => core.bpeTokens(c.tokens, trainOf(c), { unit: c.unit ?? "char", endMarker: true }));
cover("tokenCount", (c) => core.tokenCount(c.tokens, trainOf(c), { unit: c.unit ?? "char", endMarker: true }));

// ---- hmm.js ----
cover("obsIndex", (c) => core.obsIndex(hmmOf(c.hmm), c.words));
cover("viterbi", (c) => core.viterbi(hmmOf(c.hmm), core.obsIndex(hmmOf(c.hmm), c.words), { log: Boolean(c.log) }));
cover("jointProb", (c) => {
  const hmm = hmmOf(c.hmm);
  return core.jointProb(hmm, core.obsIndex(hmm, c.words), c.tags.map((t) => hmm.states.indexOf(t)));
});
cover("allPaths", (c) => core.allPaths(hmmOf(c.hmm), core.obsIndex(hmmOf(c.hmm), c.words)));
cover("forwardProb", (c) => core.forwardProb(hmmOf(c.hmm), core.obsIndex(hmmOf(c.hmm), c.words)));
cover("rowSums", (c) => core.rowSums(c.M));
cover("isDistribution", (c) => core.isDistribution(c.row, c.tol));
cover("underflow", (c) => core.underflow(c.p, c.n));
cover("lnProb", (c) => core.lnProb(c.x));

// ---- text helpers and the Porter / lemma / tagger code in preprocessing.js ----
cover("isWord", (c) => core.isWord(c.token));
cover("whitespaceTokenize", (c) => core.whitespaceTokenize(c.text));
cover("ruleTokenize", (c) => core.ruleTokenize(c.text));
cover("tokenStats", (c) => core.tokenStats(c.tokens, c.opts));
cover("parseTagged", (c) => core.parseTagged(c.text));
cover("extractByTag", (c) => core.extractByTag(c.tagged, c.prefix));
cover("nounsVerbs", (c) => core.nounsVerbs(c.tagged));
cover("fertility", (c) => core.fertility(c.tokens, c.words));
cover("ratio", (c) => core.ratio(c.a, c.b));
cover("measure", (c) => core.measure(c.stem));
cover("porterStem", (c) => core.porterStem(c.word));
cover("lemmatize", (c) => core.lemmatize(c.word, c.pos));
cover("ruleTag", (c) => core.ruleTag(c.token, c.first));
cover("posOfTag", (c) => core.posOfTag(c.tag));
cover("pipelineRun", (c) => core.pipelineRun(c.text));

// ---- Viterbi against brute force: the best path must be the brute-force argmax, forwardProb the sum over all paths ----
for (const c of cases.viterbi.filter((x) => x.words.length)) {
  test(`viterbi equals brute-force argmax; forwardProb equals sum over all paths / ${c.id}`, () => {
    const hmm = hmmOf(c.hmm);
    const obs = core.obsIndex(hmm, c.words);
    const all = core.allPaths(hmm, obs);
    assert.equal(all.length, hmm.states.length ** obs.length);
    const v = core.viterbi(hmm, obs);
    assert.deepEqual(v.path, all[0].path);
    assert.ok(Math.abs(v.bestProb - all[0].prob) <= TOL, `bestProb ${v.bestProb} vs brute ${all[0].prob}`);
    const total = all.reduce((s, p) => s + p.prob, 0);
    assert.ok(Math.abs(core.forwardProb(hmm, obs) - total) <= TOL, "forwardProb differs from the sum over all paths");
    const lg = core.viterbi(hmm, obs, { log: true });
    assert.deepEqual(lg.path, v.path);
    if (all[0].prob > 0) assert.ok(Math.abs(lg.bestLog - Math.log(all[0].prob)) <= TOL);
  });
}

// ---- constants and structure ----
test("END marker and the module's default HMM match the spec", async () => {
  assert.equal(core.END, "</w>");
  assert.deepEqual(core.DEFAULT_HMM, (await refP).constants.defaultHmm);
});

test("VIRAMAS members all have canonical combining class 9 (Python scan of U+0900-U+0D7F)", async () => {
  const ccc9 = new Set((await refP).constants.ccc9InDevanagariToMalayalam);
  assert.equal(core.VIRAMAS.size, 9);
  for (const cp of core.VIRAMAS) assert.ok(ccc9.has(cp), `U+${cp.toString(16).toUpperCase()} is not ccc 9`);
});

test("Porter suffix tables are sorted longest first; STEP2 size matches the reference table", async () => {
  for (const table of [core.STEP2, core.STEP3, core.STEP4]) {
    table.forEach(([suf], i) => {
      if (i > 0) assert.ok(table[i - 1][0].length >= suf.length, `${suf} listed after a shorter suffix`);
    });
  }
  assert.equal(core.STEP2.length, (await refP).constants.porterStep2Count);
});

// ---- Unicode checks independent of Python's str methods: Node Buffer gives the UTF-8 bytes ----
test("utf8Bytes matches Node Buffer UTF-8 encoding for the exam sentence and mixed text", () => {
  for (const text of ["नेपाल सुन्दर देश हो", "a€𝄞", "", "The cats  were\trunning."]) {
    assert.deepEqual(core.utf8Bytes(text), [...Buffer.from(text, "utf8")]);
  }
});

test("codePoints of the exam sentence: count, hex, and bytes per code point", () => {
  const text = "नेपाल सुन्दर देश हो";
  const cps = core.codePoints(text);
  assert.equal(cps.length, [...text].length);
  assert.equal(cps[0].hex, "U+0928");
  assert.equal(cps[0].bytes, 3);
  assert.equal(cps.reduce((s, c) => s + c.bytes, 0), Buffer.byteLength(text, "utf8"));
});

test("graphemeFallback partitions its input: joining the clusters restores the text", () => {
  for (const text of ["नेपाल सुन्दर देश हो", "a\r\nb́", "́x", "क्‍ष", ""]) {
    assert.equal(core.graphemeFallback(text).join(""), text);
  }
});

test("graphemeClusters with Intl.Segmenter also partitions its input (counts may differ by engine)", () => {
  const seg = new Intl.Segmenter("ne", { granularity: "grapheme" });
  const text = "नेपाल सुन्दर देश हो";
  assert.equal(core.graphemeClusters(text, seg).join(""), text);
});

// ---- Porter: the documented rules on common words (hand-derived from the steps, then checked here) ----
const PORTER_HAND = {
  running: "run", flies: "fli", happily: "happili", relational: "relat", conditional: "condit", caresses: "caress",
  ponies: "poni", cats: "cat", agreed: "agre", hopping: "hop", motoring: "motor", sized: "size", meeting: "meet",
  formality: "formal", hopefulness: "hope", electrical: "electr", adjustable: "adjust", controlling: "control",
  rolling: "roll", generalization: "gener", organization: "organ",
};
for (const [word, stem] of Object.entries(PORTER_HAND)) {
  test(`porterStem hand-derived stem / ${word} -> ${stem}`, () => {
    assert.equal(core.porterStem(word).stem, stem);
  });
}

// ---- BPE: the first merges on the module's default corpus, derived by hand with first-occurrence ties ----
test("BPE default corpus: first ten merges match the hand trace", () => {
  const merges = core.bpeTrain(core.initWords(core.parseCorpus("low*5 lower*2 newest*6 widest*3"), { unit: "char" }), 10).merges;
  assert.deepEqual(merges.map((m) => m.pair), [
    ["e", "s"], ["es", "t"], ["est", "</w>"], ["l", "o"], ["lo", "w"], ["n", "e"], ["ne", "w"], ["new", "est</w>"], ["low", "</w>"], ["w", "i"],
  ]);
  assert.deepEqual(merges.map((m) => m.count), [9, 9, 9, 7, 7, 6, 6, 6, 5, 3]);
});

test("BPE encodes an unseen word by applying the learned merges in order", () => {
  const merges = core.bpeTrain(core.initWords(core.parseCorpus("low*5 lower*2 newest*6 widest*3"), { unit: "char" }), 100).merges;
  assert.deepEqual(core.bpeEncode("lowest", merges), ["low", "est</w>"]);
});
