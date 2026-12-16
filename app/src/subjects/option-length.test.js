// Guard: no Check option is guessable by length. Every migrated subject, every non-compute question.
// Lengths are what the reader sees: {{values}} filled exactly as Check.jsx does, TeX shown as its rendered glyphs.
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { MIGRATED_SUBJECTS } from "../../../js/units/migrated.js";
import { registry } from "./registry.js";

const MAX_RATIO = 1.25; // correct <= 1.25 x mean(others)
const MAX_LEAD = 1.1; // correct longest: at most 10% over the runner-up

// Rendered-length approximation of one TeX segment: names stay words, other commands are one glyph, markup vanishes.
const FN = /^(tanh|sinh|cosh|sin|cos|tan|exp|log|ln|max|min|argmax|argmin|softmax|lim|det|arg|Pr|text|mathrm|mathbf|operatorname)$/;
const texLen = (tex) =>
  tex
    .replace(/\\[,;:!]/g, "")
    .replace(/\\(text|mathrm|mathbf|operatorname)\s*\{([^{}]*)\}/g, "$2")
    .replace(/\\([A-Za-z]+)/g, (_, w) => (FN.test(w) ? w : "x"))
    .replace(/[_^{}\\]/g, "").length;

/** Length of the string as read: $...$ pieces measured as rendered, plain text as typed. */
export const visibleLength = (s) => splitMath(s).reduce((n, p) => n + (p.math ? texLen(p.text) : p.text.length), 0);

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

describe("visibleLength helper", () => {
  it("counts plain text as typed and TeX as rendered glyphs", () => {
    expect(visibleLength("abc")).toBe(3);
    expect(visibleLength("a $h_m$ b")).toBe(6);
    expect(visibleLength(String.raw`$o_1 \tanh(C_1)$`)).toBe(String("o1 tanh(C1)").length);
    expect(visibleLength(String.raw`$\sigma(x)$`)).toBe(4);
  });
});

describe("Check option lengths, every migrated subject", () => {
  it("covers all 70 subjects", () => {
    expect(MIGRATED_SUBJECTS).toHaveLength(70);
  });

  it.each(MIGRATED_SUBJECTS)("%s: no correct option is guessable by length (non-compute questions)", async (id) => {
    const { subject, bind } = await registry[id].load();
    const { values } = bind(subject);
    const bad = [];
    let checked = 0;
    (subject.check ?? []).forEach((q, i) => {
      if (q.compute === true) return;
      checked += 1;
      const lens = q.options.map((o) => visibleLength(fill(o, values)));
      const right = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      const ratio = right / mean(others);
      const lead = right / Math.max(...others);
      const at = `${id} Q${i + 1}: lengths ${lens.join("/")} (correct ${right})`;
      if (ratio > MAX_RATIO) bad.push(`${at}, ratio ${ratio.toFixed(2)} > ${MAX_RATIO}`);
      if (lead > MAX_LEAD) bad.push(`${at}, longest by ${((lead - 1) * 100).toFixed(0)}% over the runner-up > 10%`);
    });
    expect(checked, `${id} non-compute questions`).toBe(4);
    expect(bad, bad.join("\n")).toEqual([]);
  });
});
