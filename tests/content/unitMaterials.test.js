// unitMaterials: every file exists on disk, every curriculum unit is a key, no duplicates within a unit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { units } from "../../js/curriculum.js";
import { unitMaterials } from "../../js/unitMaterials.js";

const DIR = join(import.meta.dirname, "..", "..", "class_materials");

test("every file name exists in class_materials/", () => {
  for (const [id, names] of Object.entries(unitMaterials))
    for (const n of names) assert.ok(existsSync(join(DIR, n)), `${id}: missing ${n}`);
});

test("every curriculum unit id is a key", () => {
  for (const u of units) assert.ok(Object.hasOwn(unitMaterials, u.id), `no key for ${u.id}`);
});

test("no duplicate names within a unit", () => {
  for (const [id, names] of Object.entries(unitMaterials)) assert.equal(new Set(names).size, names.length, id);
});

test("u4 lists the slide deck once, as the PDF; u5 adds the two files its topics cite; u7 stays empty; u9 keeps the hallucination image", () => {
  assert.deepEqual(unitMaterials.u4.filter((n) => n.startsWith("Transformer_Lecture_20_Slides")), ["Transformer_Lecture_20_Slides.pdf"]);
  for (const n of ["Transformer_Lecture_20_Slides.pdf", "Embeddings_Fundamentals of NLP.pdf"]) assert.ok(unitMaterials.u5.includes(n), n);
  assert.deepEqual(unitMaterials.u7, []);
  assert.ok(unitMaterials.u9.includes("AI_Hallunication.jpg"));
});
