// Guard B: shared compute-options contract on every subject.
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { optionText } from "../sections/Check.jsx";
import { computeIndices, loadSubject } from "../test/subjectContract.js";
import { registry } from "./registry.js";

// Known real defects: id -> reason. Fix the content, then delete the entry.
const KNOWN_BAD = {};

describe("compute options contract, every subject", () => {
  it.each(Object.keys(registry))("%s", async (id) => {
    const { subject, bound } = await loadSubject(registry[id]);
    const qs = subject.check ?? [];
    expect(qs, "5 questions").toHaveLength(5);
    expect(computeIndices(subject), "exactly one compute question").toHaveLength(1);
    const q = qs[computeIndices(subject)[0]];
    const { compute } = bound;
    expect(compute, "bound compute").toBeTruthy();
    expect(compute.options, "4 compute options").toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n), `finite ${n}`).toBe(true);
    const shown = compute.options.map(optionText);
    if (!KNOWN_BAD[id]) {
      expect(new Set(shown).size, `distinct as printed: ${shown.join(" / ")}`).toBe(4);
    }
    const right = compute.options[q.answer];
    expect(right, "answer index points at an option").not.toBeUndefined();
    expect(shown.filter((s) => s === optionText(right)), "correct printed once").toHaveLength(KNOWN_BAD[id] ? shown.filter((s) => s === optionText(right)).length : 1);
    // Correct value cross-check: the correct option's why, filled as Check fills it, prints the same value.
    const vals = { ...bound.values, input: compute.input };
    const whyRight = fill(q.why[q.answer], vals);
    if (!KNOWN_BAD[id]) expect(whyRight, `correct why prints ${optionText(right)}`).toContain(optionText(right));
    qs.forEach((qq, i) => {
      expect(qq.why, `Q${i + 1} why`).toHaveLength(4);
      qq.why.forEach((w, j) => expect(typeof w === "string" && w.trim() !== "", `Q${i + 1} why ${j}`).toBe(true));
      expect(qq.options, `Q${i + 1} options`).toHaveLength(4);
    });
  });
});
