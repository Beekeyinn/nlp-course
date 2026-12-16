// Units 3 and 4: every compute question pairs why[j] with options[j] by key, never by sorted rank.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";

// Option keys in the text's option and why order. A changed key order means the text order must change with it.
const KEYS = {
  "u3-1-1": ["rawShare", "right", "twoOnly", "sigmoid"],
  "u3-1-2": ["noBias", "tanh", "z", "sigmoid"],
  "u3-2-1": ["noBias", "sigmoid", "right", "noTanh"],
  "u3-2-2": ["errTimesHSquared", "errTimesOneMinusH", "delta", "err"],
  "u3-3-1": ["over", "right", "divided", "times"],
  "u3-3-2": ["noSigmoid", "swapped", "noBias", "right"],
  "u3-3-3": ["altSwapped", "altOldOnly", "altRight", "altUnweighted"],
  "u3-4-1": ["product", "log10Product", "mean", "sum"],
  "u3-4-2": ["right", "oTimesC", "c", "cand"],
  "u4-1-1": ["over", "right", "under", "once"],
  "u4-1-2": ["altHard", "right", "rawShare", "altMean"],
  "u4-2-1": ["forgotTheTranspose", "dividedByDK", "right", "skippedTheScaling"],
  "u4-2-2": ["secondKey", "byDk", "right", "raw"],
  "u4-2-3": ["altOwn", "altSwapped", "right", "altHard"],
  "u4-2-4": ["altPe0", "altPe2", "sinDeg", "altPe1"],
  "u4-2-5": ["altRightWeights2", "byDk", "right", "raw"],
  "u4-3-1": ["noMask", "byDk", "right", "raw"],
  "u4-3-2": ["noMask", "byDk", "right", "noScale"],
  "u4-3-3": ["otherWord", "byDk", "right", "raw"],
  "u4-4-1": ["noRes", "byVar", "out", "meanOnly"],
  "u4-4-2": ["encDec", "noDiagonal", "right", "fullDecoder"],
  "u4-4-3": ["inverse", "ratio", "squared", "steps"],
};

const ids = readdirSync(join(process.cwd(), "app/src/subjects"))
  .filter((f) => /^u[34]-\d-\d\.js$/.test(f))
  .map((f) => f.replace(".js", ""))
  .sort();

describe("compute pairing covers every Unit 3 and 4 subject", () => {
  it("the key table lists exactly the bound subjects", () => {
    expect(Object.keys(KEYS).sort()).toEqual(ids);
  });
});

describe.each(ids)("%s compute question pairs why[j] with options[j] by key", (id) => {
  it("option j carries key KEYS[j] and its own why, so its rank cannot re-pair them", async () => {
    const { subject } = await import(`../../../js/units/${id.slice(0, 2)}/text/${id}.js`);
    const { bind } = await import(`./${id}.js`);
    const { values, compute } = bind(subject);
    const q = subject.check.find((c) => c.compute);
    const { options, optionKeys } = compute;

    expect(optionKeys).toEqual(KEYS[id]);
    expect(options).toHaveLength(4);
    expect(q.why).toHaveLength(4);
    // Ascending for the shipped inputs: the position gives nothing away.
    for (let j = 1; j < 4; j++) expect(options[j], `options ascending at ${j}`).toBeGreaterThan(options[j - 1]);
    // The why at the answer index is the only one that says "Correct": the pairing by position is the pairing by key.
    const ctx = { ...values, input: compute.input };
    q.why.forEach((w, j) => {
      const text = fill(w, ctx);
      if (j === q.answer) expect(text, `why[${j}] (${optionKeys[j]})`).toMatch(/^Correct/);
      else expect(text, `why[${j}] (${optionKeys[j]})`).toMatch(/^Not correct/);
    });
  });
});
