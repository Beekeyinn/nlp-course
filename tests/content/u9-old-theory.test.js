// oldTheory and examFrom keep the old Unit 9 pages at a fixed item count per subject.
import assert from "node:assert/strict";
import { test } from "node:test";
import { oldExam, oldTheory } from "../../js/units/u9/parts.js";

const IDS = ["u9-1-1", "u9-1-2", "u9-1-3", "u9-2-1", "u9-2-2", "u9-3-1", "u9-3-2", "u9-3-3"];
const OLD_THEORY = [5, 8, 5, 8, 4, 5, 7, 5];
const OLD_EXAM = [2, 3, 2, 4, 2, 0, 0, 0];

// Exam answers take {{ }} for the React page; the old page replaces each with live text, so only the other fields are scanned.
const noAnswer = (key, value) => (key === "answer" ? undefined : value);

for (const [k, id] of IDS.entries()) {
  test(`old ${id}: ${OLD_THEORY[k]} theory, ${OLD_EXAM[k]} exam, no reactOnly, no placeholder`, async () => {
    const { subject } = await import(`../../js/units/u9/text/${id}.js`);
    assert.ok(subject.theory.some((it) => it.reactOnly), "subject has a reactOnly theory item");
    const old = oldTheory(subject).theory;
    assert.equal(old.length, OLD_THEORY[k]);
    assert.ok(old.every((it) => !it.reactOnly && !it.table));
    const exam = oldExam(subject);
    assert.equal(exam.length, OLD_EXAM[k]);
    assert.ok(exam.every((it) => !it.reactOnly));
    assert.ok(!JSON.stringify(old).includes("{{"));
    assert.ok(!JSON.stringify(exam, noAnswer).includes("{{"), "exam has no placeholder outside answer");
    assert.ok(!JSON.stringify(subject.trainer ?? {}).includes("{{"), "trainer has no placeholder");
  });
}
