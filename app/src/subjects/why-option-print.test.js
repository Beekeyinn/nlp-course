// One site rule: the correct compute option's why prints that exact option text ("8", never "8.0000" next to "8").
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { optionText } from "../sections/Check.jsx";
import { computeIndices, loadSubject } from "../test/subjectContract.js";
import { registry } from "./registry.js";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Whole token: no digit or dot glued before, no further digit or ".digit" after.
const asToken = (t) => new RegExp(`(?<![\\d.])${esc(t)}(?!\\d|\\.\\d)`);

describe("compute why quotes the printed option text, every subject", () => {
  it.each(Object.keys(registry))("%s", async (id) => {
    const { subject, bound } = await loadSubject(registry[id]);
    const [i] = computeIndices(subject);
    const q = subject.check[i];
    const printed = optionText(bound.compute.options[q.answer]);
    const why = fill(q.why[q.answer], { ...bound.values, input: bound.compute.input });
    expect(why, `why[${q.answer}] must print "${printed}" as a whole number token`).toMatch(asToken(printed));
  });
});
