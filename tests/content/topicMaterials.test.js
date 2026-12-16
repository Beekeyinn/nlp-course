// topicMaterials: ids match the curriculum, files exist, locators well formed, caps, no duplicates, PDF pages in range.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { topicById, units } from "../../js/curriculum.js";
import { topicMaterials } from "../../js/topicMaterials.js";
import { unitMaterials } from "../../js/unitMaterials.js";

const DIR = join(import.meta.dirname, "..", "..", "class_materials");
const LOCATOR = /^(pp?\. \d+(-\d+)?|slides? \d+(-\d+)?|image|section: .+)$/;
const topicIds = units.flatMap((u) => u.topicIds);
const entries = Object.entries(topicMaterials).flatMap(([id, list]) => list.map((e) => ({ id, ...e })));

test("keys are exactly the curriculum topics (32), each an array", () => {
  assert.equal(topicIds.length, 32);
  assert.deepEqual(Object.keys(topicMaterials).sort(), [...topicIds].sort());
  for (const id of Object.keys(topicMaterials)) {
    assert.ok(topicById[id], `unknown topic ${id}`);
    assert.ok(Array.isArray(topicMaterials[id]), id);
  }
});

test("every entry has exactly file and locator, and the file exists in class_materials/", () => {
  for (const e of entries) {
    assert.deepEqual(Object.keys(e).sort(), ["file", "id", "locator"], e.id);
    assert.ok(existsSync(join(DIR, e.file)), `${e.id}: missing ${e.file}`);
  }
});

test("locators use the allowed formats; ranges run forward and are never one page", () => {
  for (const e of entries) {
    assert.match(e.locator, LOCATOR, `${e.id}: ${e.file}`);
    const m = /^(pp?|slides?) (\d+)(?:-(\d+))?$/.exec(e.locator);
    if (!m) continue;
    const [, kind, a, b] = m;
    if (b === undefined) assert.ok(kind === "p" || kind === "slide", `${e.id}: single value needs the singular form: ${e.locator}`);
    else assert.ok(Number(a) < Number(b), `${e.id}: bad range ${e.locator}`);
    assert.ok(Number(a) >= 1, `${e.id}: ${e.locator}`);
  }
});

test("locator kind matches the file type: p/pp for PDF, slide(s) for pptx, image for png/jpg, section for docx", () => {
  for (const e of entries) {
    const ext = e.file.split(".").pop().toLowerCase();
    const want = { pdf: /^pp?\. /, pptx: /^slides? /, png: /^image$/, jpg: /^image$/, docx: /^section: / }[ext];
    assert.ok(want?.test(e.locator), `${e.id}: ${e.file} with "${e.locator}"`);
  }
});

test("at most 4 entries per topic, no duplicate entry within a topic", () => {
  for (const [id, list] of Object.entries(topicMaterials)) {
    assert.ok(list.length <= 4, `${id}: ${list.length} entries`);
    const keys = list.map((e) => `${e.file}|${e.locator}`);
    assert.equal(new Set(keys).size, keys.length, id);
  }
});

test("no-material topics stay empty: u8-2 has no padded line", () => {
  assert.deepEqual(topicMaterials["u8-2"], []);
});

test("rulings: slide deck cited as the PDF only; the hallucination image sits on u6-3 and in the u9 line", () => {
  assert.ok(!entries.some((e) => e.file === "Transformer_Lecture_20_Slides.pptx"));
  assert.ok(!unitMaterials.u4.includes("Transformer_Lecture_20_Slides.pptx"));
  assert.ok(unitMaterials.u4.includes("Transformer_Lecture_20_Slides.pdf"));
  assert.deepEqual(
    topicMaterials["u6-3"].filter((e) => e.file === "AI_Hallunication.jpg"),
    [{ file: "AI_Hallunication.jpg", locator: "image" }],
  );
  assert.ok(unitMaterials.u9.includes("AI_Hallunication.jpg"));
  assert.ok(!unitMaterials.u6.includes("AI_Hallunication.jpg"));
});

// Page counts need the poppler pdfinfo binary (no PDF parser dependency here): skipped when it is not installed.
const probe = spawnSync("pdfinfo", ["-v"]);
test("PDF page numbers stay within the page count", { skip: probe.error ? "pdfinfo not installed" : false }, () => {
  const pages = new Map();
  for (const e of entries.filter((x) => x.file.endsWith(".pdf"))) {
    if (!pages.has(e.file)) {
      const out = spawnSync("pdfinfo", [join(DIR, e.file)], { encoding: "utf8" }).stdout;
      pages.set(e.file, Number(/^Pages:\s+(\d+)/m.exec(out)?.[1]));
    }
    const last = Number(/(\d+)$/.exec(e.locator)[1]);
    assert.ok(last <= pages.get(e.file), `${e.id}: ${e.file} ${e.locator} beyond ${pages.get(e.file)} pages`);
  }
});
