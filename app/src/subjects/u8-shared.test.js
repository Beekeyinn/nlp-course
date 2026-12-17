// u8-shared: bleuRun on six BLEU examples, trim4, round2, snapTo, signed, stops, rougeRun shape and values, twoWordGame golden values and guards.
import { describe, expect, it } from "vitest";
import { bleu, evalTokens } from "../../../js/core/evaluation.js";
import { WORD, bleuRun, cap, grams, minus, minusTree, must, near, refTokens, rougeRun, round2, signed, snapTo, stops, trim4, twoWordGame, vec } from "./u8-shared.js";

describe("near, vec, must, grams", () => {
  it("near is true inside 1e-9 and false outside", () => {
    expect(near(0.5, 0.5 + 1e-10)).toBe(true);
    expect(near(0.5, 0.5 + 1e-8)).toBe(false);
  });

  it("vec trims each number to 4 dp inside brackets", () => {
    expect(vec([0.5, 1, 0.33333])).toBe("[0.5, 1, 0.3333]");
    expect(vec([])).toBe("[]");
  });

  it("must returns a finite number and throws tagged otherwise", () => {
    expect(must(0.25, "x")).toBe(0.25);
    expect(() => must(NaN, "recall", "u8-1-1")).toThrow("u8-1-1: recall is not a finite number");
    expect(() => must(Infinity, "recall")).toThrow("u8: recall is not a finite number");
  });

  it("grams joins each n-gram with a space", () => {
    expect(grams(["a", "b", "c"], 2)).toEqual(["a b", "b c"]);
    expect(grams(["a", "b"], 1)).toEqual(["a", "b"]);
    expect(grams(["a"], 2)).toEqual([]);
  });
});

// Six examples inlined (cand, refs, N). Expected results come from core bleu on tokens built here, not from helpers under test.
const SIX = {
  SLIDE5: { cand: "I love Nepal very much", refs: ["I love India very much"], N: 2 },
  DOCX_LOT: { cand: "I love Nepal a lot", refs: ["I love Nepal very much"], N: 4 },
  DOCX_BLEU2: { cand: "I love beautiful Nepal", refs: ["I really love beautiful Nepal"], N: 2 },
  CLIP: { cand: "the the the the the the", refs: ["the cat is on the mat"], N: 1 },
  VAR1: { cand: "the cat sat on mat", refs: ["the cat sat on the mat"], N: 2 },
  VAR2: { cand: "the the the cat", refs: ["the cat sat on the mat"], N: 1 },
};
const direct = (e, smooth = "none") =>
  bleu(
    evalTokens(e.cand),
    e.refs.map((r) => evalTokens(r)).filter((r) => r.length > 0),
    { maxN: e.N, smooth },
  );

describe("bleuRun", () => {
  it.each(Object.entries(SIX))("%s equals core bleu, none and add1", (_, e) => {
    expect(bleuRun(e)).toEqual(direct(e));
    expect(bleuRun(e, "add1")).toEqual(direct(e, "add1"));
  });

  it("add-one lifts the BLEU-4 zero to 0.4949", () => {
    expect(bleuRun(SIX.DOCX_LOT).bleu).toBe(0);
    expect(bleuRun(SIX.DOCX_LOT, "add1").bleu).toBeCloseTo(0.4949, 4);
  });

  it("refTokens tokenises each reference and drops empty ones", () => {
    const refs = ["the cat sat", "", "on the mat"];
    expect(refTokens(refs)).toEqual([evalTokens("the cat sat"), evalTokens("on the mat")]);
    expect(refTokens(refs)).toHaveLength(2);
  });
});

describe("trim4", () => {
  it.each([
    [1, "1"],
    [0.5, "0.5"],
    [0.66666, "0.6667"],
    [0.07, "0.07"],
    [0.1 + 0.2, "0.3"],
    [-0.0833333, "-0.0833"],
    [0, "0"],
  ])("trim4(%s) is %s", (x, want) => {
    expect(trim4(x)).toBe(want);
  });
});

describe("round2, snapTo, signed and stops", () => {
  it("round2 drops float noise", () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(0.456)).toBe(0.46);
  });

  it("snapTo lands on the nearest step inside the range", () => {
    const snap = snapTo(0, 1, 0.1);
    expect(snap(0.34)).toBe(0.3);
    expect(snap(0.36)).toBe(0.4);
    expect(snap(-5)).toBe(0);
    expect(snap(5)).toBe(1);
  });

  it("signed prints a plus for positives, a true minus for negatives, and no sign for zero", () => {
    expect(signed(0.3)).toBe("+0.3");
    expect(signed(-0.0833333)).toBe("−0.0833");
    expect(signed(0)).toBe("0");
    expect(signed(-0.00001)).toBe("0");
  });

  it("stops lists the slider values with 0.1 steps staying 0.1", () => {
    expect(stops({ min: 0, max: 0.5, step: 0.1 })).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5]);
    expect(stops({ min: 100, max: 300, step: 100 })).toEqual([100, 200, 300]);
  });
});

describe("WORD, cap, minus and minusTree", () => {
  it("WORD and cap give count words", () => {
    expect(WORD[7]).toBe("seven");
    expect(cap(WORD[10])).toBe("Ten");
  });

  it("minus swaps a hyphen that starts a number, not names or ranges", () => {
    expect(minus("-0.1, 0.3")).toBe("\u22120.1, 0.3");
    expect(minus("exp(-0.0625 / 0.25)")).toBe("exp(\u22120.0625 / 0.25)");
    expect(minus("BLEU-2 and 0.7 - 0.15 and 3-4")).toBe("BLEU-2 and 0.7 - 0.15 and 3-4");
  });

  it("minusTree keeps the shape and every non-string", () => {
    const f = () => 1;
    expect(minusTree({ a: ["-1", "x"], b: { c: "-0.5" }, d: -2, e: f, g: null })).toEqual({ a: ["\u22121", "x"], b: { c: "\u22120.5" }, d: -2, e: f, g: null });
  });
});

describe("rougeRun", () => {
  const run = rougeRun({ ref: "the cat sat on the mat", cand: "the cat sat on mat" });

  it("returns r1, r2 and l with recall, precision and f", () => {
    for (const k of ["r1", "r2", "l"]) {
      expect(run[k]).toEqual(expect.objectContaining({ recall: expect.any(Number), precision: expect.any(Number), f: expect.any(Number) }));
    }
  });

  it("values on the five-against-six pair", () => {
    expect(run.r1.recall).toBeCloseTo(5 / 6, 4);
    expect(run.r1.precision).toBe(1);
    expect(run.r2.recall).toBeCloseTo(3 / 5, 4);
    expect(run.l.lcs).toBe(5);
    expect(run.l.f).toBeCloseTo(0.9091, 4);
  });
});

// Research section 2 golden values, on the four 8.1.3 example pairs (texts from js/units/u8/text/u8-1-3.js data.examples).
describe("rougeRun on the research section 2 pairs", () => {
  const REF = "the cat sat on the mat";

  it("was: ROUGE-1 recall 0.8333, ROUGE-2 recall 0.6, LCS 5", () => {
    const r = rougeRun({ ref: REF, cand: "the cat was on the mat" });
    expect(r.r1.recall).toBeCloseTo(0.8333, 4);
    expect(r.r2.recall).toBeCloseTo(0.6, 4);
    expect(r.l.lcs).toBe(5);
  });

  it("short: ROUGE-L recall 0.8333, precision 1, F 0.9091", () => {
    const r = rougeRun({ ref: REF, cand: "the cat on the mat" });
    expect(r.l.recall).toBeCloseTo(0.8333, 4);
    expect(r.l.precision).toBe(1);
    expect(r.l.f).toBeCloseTo(0.9091, 4);
  });

  it("swap: ROUGE-1 recall 1, ROUGE-2 recall 0.8, ROUGE-L LCS 4, F 0.6667", () => {
    const r = rougeRun({ ref: REF, cand: "the mat sat on the cat" });
    expect(r.r1.recall).toBe(1);
    expect(r.r2.recall).toBeCloseTo(0.8, 4);
    expect(r.l.lcs).toBe(4);
    expect(r.l.f).toBeCloseTo(0.6667, 4);
  });

  it("police: ROUGE-1 recall 0.75, precision 0.5, F 0.6; ROUGE-2 recall 0.3333; ROUGE-L LCS 2, F 0.4", () => {
    const r = rougeRun({ ref: "police killed the gunman", cand: "the gunman was shot by police" });
    expect(r.r1.recall).toBeCloseTo(0.75, 4);
    expect(r.r1.precision).toBeCloseTo(0.5, 4);
    expect(r.r1.f).toBeCloseTo(0.6, 4);
    expect(r.r2.recall).toBeCloseTo(0.3333, 4);
    expect(r.l.lcs).toBe(2);
    expect(r.l.f).toBeCloseTo(0.4, 4);
  });
});

describe("twoWordGame", () => {
  it("not bad: phi 0.225 and -0.025, sum 0.20, occlusion 0.55 and 0.30", () => {
    const g = twoWordGame(["not", "bad"], { baseline: 0.5, solo: [0.4, 0.15], both: 0.7 });
    expect(g.shap.phi[0]).toBeCloseTo(0.225, 4);
    expect(g.shap.phi[1]).toBeCloseTo(-0.025, 4);
    expect(g.phiSum).toBeCloseTo(0.2, 4);
    expect(g.shift).toBeCloseTo(0.2, 4);
    expect(g.occ[0]).toBeCloseTo(0.55, 4);
    expect(g.occ[1]).toBeCloseTo(0.3, 4);
    expect(g.occSum).toBeCloseTo(0.85, 4);
  });

  it("a, b: phi 0.35 and 0.25, occlusion 0.40 and 0.30", () => {
    const g = twoWordGame(["a", "b"], { baseline: 0.3, solo: [0.6, 0.5], both: 0.9 });
    expect(g.shap.phi.map((x) => +x.toFixed(4))).toEqual([0.35, 0.25]);
    expect(g.occ.map((x) => +x.toFixed(4))).toEqual([0.4, 0.3]);
  });

  it("v answers the coalitions it was built from", () => {
    const g = twoWordGame(["a", "b"], { baseline: 1, solo: [2, 3], both: 4 });
    expect([g.v([]), g.v(["a"]), g.v(["b"]), g.v(["a", "b"])]).toEqual([1, 2, 3, 4]);
  });

  it.each([[["a"]], [["a", "b", "c"]], ["ab"]])("throws unless exactly two words (%j)", (w) => {
    expect(() => twoWordGame(w, { baseline: 0, solo: [0, 0], both: 0 })).toThrow(/exactly two words/);
  });
});
