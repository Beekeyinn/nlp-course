// oldTheory and examFrom keep the old Unit 8 pages at a fixed item count per subject.
import assert from "node:assert/strict";
import { test } from "node:test";
import { oldTheory } from "../../js/units/u8/parts.js";

const IDS = ["u8-1-1", "u8-1-2", "u8-1-3", "u8-2-1", "u8-2-2", "u8-2-3", "u8-3-1", "u8-3-2"];
const OLD_THEORY = [6, 8, 7, 8, 8, 8, 6, 8];
const OLD_EXAM = [2, 5, 3, 2, 3, 3, 0, 3];

for (const [k, id] of IDS.entries()) {
  test(`old ${id}: ${OLD_THEORY[k]} theory, ${OLD_EXAM[k]} exam, no reactOnly, no placeholder`, async () => {
    const { subject } = await import(`../../js/units/u8/text/${id}.js`);
    const old = oldTheory(subject).theory;
    assert.equal(old.length, OLD_THEORY[k]);
    assert.ok(old.every((it) => !it.reactOnly && !it.table));
    const exam = (subject.exam || []).filter((it) => !it.reactOnly);
    assert.equal(exam.length, OLD_EXAM[k]);
    assert.ok(!JSON.stringify(old).includes("{{"));
  });
}
