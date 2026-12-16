// Guard A: every $...$ span and formula of every subject renders through the real renderTex (null = math-error fallback).
import { describe, expect, it } from "vitest";
import { renderTex } from "../math/MathText.jsx";
import { filledTexts, loadSubject, splitMath } from "../test/subjectContract.js";
import { registry } from "./registry.js";

// Known real defects, keyed by subject id then "path|tex". Fix the text, then delete the entry.
const KNOWN_BAD = {};

describe("renderTex contract", () => {
  it("returns null for invalid TeX and html for valid TeX", () => {
    expect(renderTex("\\frac{1}{", false)).toBeNull();
    expect(renderTex("x^2", false)).toContain("katex");
  });
});

describe("every subject maths renders (renderTex non-null)", () => {
  it.each(Object.keys(registry))("%s", async (id) => {
    const { subject, bound } = await loadSubject(registry[id]);
    const allow = KNOWN_BAD[id] ?? [];
    const bad = [];
    let n = 0;
    for (const t of filledTexts(subject, bound)) {
      const spans = t.display ? [{ tex: t.filled, display: true }] : splitMath(t.filled).filter((p) => p.math).map((p) => ({ tex: p.text, display: false }));
      for (const sp of spans) {
        n += 1;
        if (renderTex(sp.tex, sp.display) === null && !allow.includes(`${t.path}|${sp.tex}`)) bad.push(`${id} ${t.path}: ${sp.tex}`);
      }
    }
    expect(n).toBeGreaterThanOrEqual(0); // u1-1-1 and u1-4-1 carry no maths
    expect(bad, bad.join("\n")).toEqual([]);
  });
});
