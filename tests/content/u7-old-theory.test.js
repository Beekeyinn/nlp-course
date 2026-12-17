// oldTheory drops the reactOnly theory items; the old Unit 7 pages keep a fixed count per subject.
import assert from "node:assert/strict";
import { test } from "node:test";
import { oldTheory } from "../../js/units/u7/parts.js";

const IDS = ["u7-1-1", "u7-1-2", "u7-1-3", "u7-1-4", "u7-1-5", "u7-2-1", "u7-2-2", "u7-2-3"];
const OLD_COUNTS = [5, 5, 5, 4, 4, 5, 4, 6];
// js/pages/u7-2-3.js replaces this item's points with computed text, so its placeholders never reach the old page.
const PAGE_FILLED = "Why byte-level tokenisers cost more";

for (const [k, id] of IDS.entries()) {
  test(`oldTheory ${id}: ${OLD_COUNTS[k]} old items, no reactOnly item, no unfilled placeholder`, async () => {
    const { subject } = await import(`../../js/units/u7/text/${id}.js`);
    const old = oldTheory(subject).theory;
    assert.equal(old.length, OLD_COUNTS[k]);
    assert.ok(old.every((it) => !it.reactOnly && !it.table));
    assert.ok(subject.theory.some((it) => it.reactOnly), `${id}: has a reactOnly item`);
    assert.ok(!JSON.stringify(old.filter((it) => it.label !== PAGE_FILLED)).includes("{{"));
  });
}
