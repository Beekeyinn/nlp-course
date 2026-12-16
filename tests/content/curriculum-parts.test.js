// Guard: curriculum lists exam/trainer for a migrated subject => its text file carries them.
// Reads js/curriculum.js pages, where TP/ALL are already expanded into page.parts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { pageById } from "../../js/curriculum.js";
import { MIGRATED_SUBJECTS } from "../../js/units/migrated.js";

for (const id of MIGRATED_SUBJECTS) {
  test(`curriculum parts vs text file: ${id}`, async () => {
    const page = pageById[id];
    assert.ok(page, `${id}: not in js/curriculum.js`);
    const { subject } = await import(`../../js/units/${id.split("-")[0]}/text/${id}.js`);
    if (page.parts.includes("exam")) {
      assert.ok(Array.isArray(subject.exam) && subject.exam.length > 0, `${id}: curriculum lists "exam" but the text file has no non-empty exam array`);
    }
    if (page.parts.includes("trainer")) {
      assert.ok(subject.trainer && typeof subject.trainer === "object", `${id}: curriculum lists "trainer" but the text file has no trainer object`);
    }
  });
}
