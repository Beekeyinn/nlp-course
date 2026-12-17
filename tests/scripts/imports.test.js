// Source lint for the React app: js/ui/ holds only format.js and progress.js, and nothing imports the vendored KaTeX copy (vendor/).
// Every js/ import from app/src must match an allowed path below. Test files and app/src/test/ fixtures are not checked.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { ROOT } from "../lib/modules.js";

const APP_SRC = path.join(ROOT, "app", "src");

// Allowed targets, relative to the repo root. Anything else under js/ or vendor/ fails.
//  js/shared/ and js/core/: pure modules (no DOM).
//  js/units/<unit>/calc.js and js/units/<unit>/text/: the subject numbers and words.
//  js/focus/: the Exam focus pages' pure data, scoring, storage and formatting.
//  js/units/migrated.js: the list of migrated subject ids (a few hundred bytes; keeps the registry out of the entry chunk).
//  js/curriculum.js: unit, topic and subject ids and titles.
//  js/ui/format.js and js/ui/progress.js: pure number formatting and progress storage (no DOM, no KaTeX).
const ALLOWED = [
  /^js\/shared\/[^/]+\.js$/,
  /^js\/core\/[^/]+\.js$/,
  /^js\/units\/[^/]+\/calc\.js$/,
  /^js\/units\/[^/]+\/text\/[^/]+\.js$/,
  /^js\/focus\/[^/]+\.js$/, // Exam focus data, scoring and storage (pure; re-exports js/units/focus)
  /^js\/curriculum\.js$/,
  /^js\/unitMaterials\.js$/,
  /^js\/topicMaterials\.js$/,
  /^js\/importance\.js$/,
  /^js\/units\/migrated\.js$/, // migrated subject ids: the router and Home decide "built" without importing the registry (R89)
  /^js\/ui\/format\.js$/,
  /^js\/ui\/progress\.js$/,
];

function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "test") out.push(...sourceFiles(p));
    } else if (/\.(jsx?|mjs)$/.test(name) && !/\.test\./.test(name)) {
      out.push(p);
    }
  }
  return out;
}

// Static imports, re-exports, dynamic imports and side-effect imports with a string specifier.
const SPEC = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)["']([^"']+)["']/g;

function importsOf(file) {
  const src = readFileSync(file, "utf8");
  return [...src.matchAll(SPEC)].map((m) => m[1]);
}

const files = sourceFiles(APP_SRC);

test("app/src (non-test) has source files to check", () => {
  assert.ok(files.length > 20, `only ${files.length} files found under app/src`);
});

test("no app file imports a js/ui module except format.js and progress.js", () => {
  const bad = [];
  for (const file of files) {
    for (const spec of importsOf(file)) {
      if (!spec.startsWith(".")) continue;
      const rel = path.relative(ROOT, path.resolve(path.dirname(file), spec)).split(path.sep).join("/");
      if (rel.startsWith("js/ui/") && !ALLOWED.some((re) => re.test(rel))) bad.push(`${path.relative(ROOT, file)} -> ${rel}`);
    }
  }
  assert.deepEqual(bad, [], `disallowed js/ui imports:\n${bad.join("\n")}`);
});

test("js/ui holds only format.js and progress.js", () => {
  assert.deepEqual(readdirSync(path.join(ROOT, "js/ui")).sort(), ["format.js", "progress.js"]);
});

test("no app file imports vendor/ (the vendored KaTeX copy; the npm katex is used)", () => {
  const bad = [];
  for (const file of files) {
    for (const spec of importsOf(file)) {
      if (!spec.startsWith(".")) continue;
      const rel = path.relative(ROOT, path.resolve(path.dirname(file), spec)).split(path.sep).join("/");
      if (rel.startsWith("vendor/") || spec.includes("vendor/")) bad.push(`${path.relative(ROOT, file)} -> ${rel}`);
    }
  }
  assert.deepEqual(bad, [], `vendor imports:\n${bad.join("\n")}`);
});

test("every js/ import from app/src matches the allowlist", () => {
  const bad = [];
  for (const file of files) {
    for (const spec of importsOf(file)) {
      if (!spec.startsWith(".")) continue;
      const rel = path.relative(ROOT, path.resolve(path.dirname(file), spec)).split(path.sep).join("/");
      if (!rel.startsWith("js/")) continue;
      if (!ALLOWED.some((re) => re.test(rel))) bad.push(`${path.relative(ROOT, file)} -> ${rel}`);
    }
  }
  assert.deepEqual(bad, [], `js/ imports outside the allowlist (justify and add to ALLOWED):\n${bad.join("\n")}`);
});
