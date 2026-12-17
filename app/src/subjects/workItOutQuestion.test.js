// Guard: the Work it out question and every step `ask` stay short once filled. validate.js counts the authored
// text, where {{placeholders}} are one word each; a placeholder can fill with a long vector or matrix and hide a
// long question (D88). Here the text is filled through the same bind and fill the page uses, then $...$ is stripped.
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { MIGRATED_SUBJECTS } from "../../../js/units/migrated.js";
import { loadSubject } from "../test/subjectContract.js";
import { registry } from "./registry.js";

const QUESTION_MAX = 70;
const ASK_MAX = 25;

// Known long: "id:question" or "id:ask:<step index>" with a filled text over its limit. The list is empty (the 7
// long asks were shortened by moving their values into the step's calc). Add an entry only with a reason and the
// session's sign-off. Same pattern as KNOWN_LONG in tests/content/validate.js.
const KNOWN_LONG = [];

/** Words a reader sees: inline maths ($...$, not an escaped \$) removed, then split on whitespace. */
export const renderedWords = (filled) =>
  filled.replace(/\\\$/g, "").replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;

describe("renderedWords helper", () => {
  it("drops inline maths and counts the rest", () => {
    expect(renderedWords("Find $a + b$ for [1, 2, 3] now")).toBe(6);
    expect(renderedWords("  $x$  ")).toBe(0);
    expect(renderedWords("costs \\$5 total")).toBe(3);
  });
});

describe("Work it out question and ask, filled and rendered, every subject", () => {
  it("covers all 94 subjects", () => {
    expect(MIGRATED_SUBJECTS).toHaveLength(94);
  });

  it.each(MIGRATED_SUBJECTS)("%s: filled question <= 70 words, filled step asks <= 25 words", async (id) => {
    const { subject, bound } = await loadSubject(registry[id]);
    const w = subject.workItOut;
    const offenders = [];
    const check = (key, text, max) => {
      if (text === undefined) return;
      const n = renderedWords(fill(text, bound.values));
      if (n > max && !KNOWN_LONG.includes(key)) offenders.push(`${key}: ${n} words (max ${max}): ${fill(text, bound.values)}`);
    };
    expect(typeof w.question, `${id} needs a workItOut.question`).toBe("string");
    check(`${id}:question`, w.question, QUESTION_MAX);
    w.steps.forEach((st, i) => check(`${id}:ask:${i}`, st.ask, ASK_MAX));
    expect(offenders).toEqual([]);
  });

  it("KNOWN_LONG names only entries that are still over their limit", async () => {
    for (const key of KNOWN_LONG) {
      const [id, kind, i] = key.split(":");
      const { subject, bound } = await loadSubject(registry[id]);
      const text = kind === "question" ? subject.workItOut.question : subject.workItOut.steps[Number(i)].ask;
      expect(renderedWords(fill(text, bound.values)), key).toBeGreaterThan(kind === "question" ? QUESTION_MAX : ASK_MAX);
    }
  });
});
