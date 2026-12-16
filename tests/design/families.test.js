import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FAMILIES, FILE_TYPE_TOKEN, unitFamily, familyStyle, fileType } from "../../app/src/styles/families.js";
import { THEMES } from "../../app/src/styles/tokens.js";
import { topicMaterials } from "../../js/topicMaterials.js";

const css = readFileSync(new URL("../../app/src/styles/tokens.css", import.meta.url), "utf8");

test("every unit u1..u9 maps to one family token; families group 2,2,2,2,1", () => {
  const want = { u1: "classical", u2: "classical", u3: "neural", u4: "neural", u5: "llm", u6: "llm", u7: "apps", u8: "apps", u9: "responsible" };
  for (const [u, f] of Object.entries(want)) assert.equal(unitFamily(u), `--fam-${f}`, u);
  assert.deepEqual(Object.keys(FAMILIES), Object.keys(want));
  assert.equal(new Set(Object.values(FAMILIES)).size, 5);
});

test("unitFamily accepts subject and topic ids, rejects the rest", () => {
  assert.equal(unitFamily("u4-2-3"), "--fam-neural");
  assert.equal(unitFamily("u9-1-2"), "--fam-responsible");
  for (const bad of ["u0", "u10", "u", "x4", "", null, undefined, 4, "U4"]) assert.equal(unitFamily(bad), null, String(bad));
});

test("every family and file-type token exists in tokens.css and in both THEMES", () => {
  const names = [...new Set([...Object.values(FAMILIES), ...Object.values(FILE_TYPE_TOKEN)])];
  for (const n of names) {
    assert.ok(css.includes(`${n}:`), `${n} in tokens.css`);
    for (const [theme, t] of Object.entries(THEMES)) assert.ok(t[n.slice(2)], `${n} in THEMES.${theme}`);
  }
});

test("fileType maps extensions case-insensitively", () => {
  assert.equal(fileType("a.pdf"), "pdf");
  assert.equal(fileType("Deck.PPTX"), "slides");
  assert.equal(fileType("old.ppt"), "slides");
  assert.equal(fileType("notes.docx"), "doc");
  assert.equal(fileType("x.DOC"), "doc");
  assert.equal(fileType("Embeddings_Fundamentals of NLP.pdf"), "pdf");
  for (const e of ["jpg", "jpeg", "png"]) assert.equal(fileType(`pic.${e}`), "image");
});

test("fileType returns null for unknown or malformed input", () => {
  for (const bad of ["README", "a.txt", "a.pdf.zip", ".pdf.", "", null, undefined, 7]) assert.equal(fileType(bad), null, String(bad));
  assert.equal(fileType(".pdf"), "pdf");
});

test("every reference file in topicMaterials has a known type", () => {
  const files = new Set(Object.values(topicMaterials).flatMap((list) => list.map((e) => e.file)));
  assert.ok(files.size > 0);
  for (const f of files) assert.ok(Object.hasOwn(FILE_TYPE_TOKEN, fileType(f)), f);
});

test("familyStyle gives the --fam custom property for a family id and nothing for any other", () => {
  assert.deepEqual(familyStyle("u1"), { "--fam": "var(--fam-classical)" });
  assert.deepEqual(familyStyle("u5-2-1"), { "--fam": "var(--fam-llm)" });
  for (const bad of ["focus", "u10", "", null, undefined]) assert.equal(familyStyle(bad), undefined, String(bad));
});
