// Content-schema rules as pure functions. Plain module (not a test file): schema.test.js drives it.
// Inline $...$ maths does not count: the old pedagogy gate strips .katex nodes before counting.
import { readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { computeLabelErrors } from "../../js/shared/compute-labels.js";
import { splitTop } from "../../js/shared/mathtext-core.js";
import { texSymbols } from "./tex-symbols.js";

const words = (s) => String(s).replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
const isStr = (x) => typeof x === "string" && x.trim() !== "";

/** Digit runs left in a calc string once placeholders and TeX sub/superscripts are removed. */
export function strayNumbers(calc) {
  const bare = calc
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
  return (bare.match(/\d+(?:\.\d+)?/g) ?? []).filter((n) => n.length > 1);
}

// Every subject needs a workItOut.question (all 94 have one since WQ-9). Word limits on the rendered text: workItOutQuestion.test.js (vitest).
export const REQUIRE_QUESTION = true;
const QUESTION_MAX = 70;
const IN_WORDS_MAX = 25;
const ASK_MAX = 25;

/** Rules for a migrated subject's new fields. Returns error messages; empty = valid. */
export function validateSubject(s) {
  const e = [];
  const id = s?.id ?? "?";
  const err = (m) => e.push(`${id}: ${m}`);

  const i = s.intuition;
  if (!i || !isStr(i.text) || !isStr(i.figure)) err("intuition needs text and figure strings");
  else if (words(i.text) > 80) err(`intuition text is ${words(i.text)} words (max 80)`);

  const w = s.workItOut;
  if (!w || !["calc", "walk"].includes(w.kind)) err(`workItOut.kind must be "calc" or "walk"`);
  if (w && w.question === undefined) {
    if (REQUIRE_QUESTION) err("workItOut needs a question");
  } else if (w) {
    if (!isStr(w.question)) err("workItOut.question must be a non-empty string");
    else {
      if (words(w.question) > QUESTION_MAX) err(`workItOut.question is ${words(w.question)} words (max ${QUESTION_MAX})`);
      const bad = strayNumbers(w.question);
      if (bad.length) err(`workItOut.question has number(s) outside {{}}: ${bad.join(", ")}`);
    }
  }
  if (!w || !Array.isArray(w.steps) || w.steps.length < 2) err("workItOut needs at least 2 steps");
  else {
    const defined = theorySymbols(s);
    w.steps.forEach((st, n) => {
      if (!isStr(st.label) || !isStr(st.calc) || !isStr(st.why)) return err(`workItOut step ${n} needs label, calc, why`);
      const bad = strayNumbers(st.calc);
      if (bad.length) err(`workItOut step ${n} calc has number(s) outside {{}}: ${bad.join(", ")}`);
      stepFormulaErrors(st, n, defined).forEach(err);
      stepAskErrors(st, n).forEach(err);
    });
  }

  const v = s.seeIt;
  if (!v || !Array.isArray(v.steps) || v.steps.length < 2) err("seeIt needs at least 2 steps");
  else v.steps.forEach((st, n) => { if (!isStr(st.caption)) err(`seeIt step ${n} needs a caption`); });

  const c = s.check;
  if (!Array.isArray(c) || c.length !== 5) err(`check needs exactly 5 questions (got ${Array.isArray(c) ? c.length : "none"})`);
  else {
    c.forEach((q, n) => {
      if (!isStr(q.q)) err(`check ${n} needs q`);
      if (!Array.isArray(q.options) || q.options.length !== 4) err(`check ${n} needs 4 options`);
      if (![0, 1, 2, 3].includes(q.answer)) err(`check ${n} answer must be 0-3`);
      if (!Array.isArray(q.why) || q.why.length !== 4) err(`check ${n} needs 4 why entries`);
      if (Array.isArray(q.options)) q.options.forEach((o, j) => { if (!isStr(o)) err(`check ${n} option ${j} must be a non-empty string`); });
      if (Array.isArray(q.why)) q.why.forEach((o, j) => { if (!isStr(o)) err(`check ${n} why ${j} must be a non-empty string`); });
    });
    c.forEach((q, n) => {
      if (q.compute !== true || !Array.isArray(q.options)) return;
      q.options.forEach((o, j) => {
        const bad = strayNumbers(String(o));
        if (bad.length) err(`check ${n} compute option ${j} has number(s) outside {{}}: ${bad.join(", ")}`);
      });
    });
    const k = c.filter((q) => q.compute === true).length;
    if (k !== 1) err(`check needs exactly 1 compute question (got ${k})`);
  }
  e.push(...validateImages(s));
  return e;
}

/** Symbol keys of every Theory symbol-list entry of the subject (D81). */
function theorySymbols(s) {
  const keys = new Set();
  for (const t of s.theory ?? []) for (const x of t.symbols ?? []) texSymbols(x?.sym ?? "").forEach((k) => keys.add(k));
  return keys;
}

/**
 * Optional step fields: formula (symbolic TeX, no stray numbers) and inWords (<= 25 words); each needs the other.
 * Every symbol of the formula must be in a Theory symbol list of the same subject (D81).
 */
function stepFormulaErrors(st, n, defined) {
  const e = [];
  const at = `workItOut step ${n}`;
  const hasF = st.formula !== undefined;
  const hasW = st.inWords !== undefined;
  if (hasF) {
    if (!isStr(st.formula)) e.push(`${at} formula must be a non-empty string`);
    else {
      const bad = strayNumbers(st.formula);
      if (bad.length) e.push(`${at} formula has number(s) outside {{}}: ${bad.join(", ")}`);
      for (const k of texSymbols(st.formula)) if (!defined.has(k)) e.push(`${at} formula symbol "${k}" is not in a Theory symbol list`);
    }
    if (!hasW) e.push(`${at} formula without inWords`);
  }
  if (hasW) {
    if (!isStr(st.inWords)) e.push(`${at} inWords must be a non-empty string`);
    else if (words(st.inWords) > IN_WORDS_MAX) e.push(`${at} inWords is ${words(st.inWords)} words (max ${IN_WORDS_MAX})`);
    if (!hasF) e.push(`${at} inWords without formula`);
  }
  return e;
}

/** Optional step `ask` (several-part steps): non-empty string, <= 25 words without inline maths, digit rule. */
function stepAskErrors(st, n) {
  if (st.ask === undefined) return [];
  const at = `workItOut step ${n} ask`;
  if (!isStr(st.ask)) return [`${at} must be a non-empty string`];
  const e = [];
  if (words(st.ask) > ASK_MAX) e.push(`${at} is ${words(st.ask)} words (max ${ASK_MAX})`);
  const bad = strayNumbers(st.ask);
  if (bad.length) e.push(`${at} has number(s) outside {{}}: ${bad.join(", ")}`);
  return e;
}

const SLIDE_SRC = /^[a-z0-9-]+\/[a-z0-9._-]+\.(webp|png|jpg)$/; // lowercase only, as the slide manifest writes them
// Paths, not URL objects: statSync rejects the URL class that the jsdom test environment installs.
const SLIDES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../app/src/assets/slides");

/** Optional images: [{ src, alt, caption, source }]. Returns error messages; empty = valid or absent. */
export function validateImages(s) {
  const e = [];
  const id = s?.id ?? "?";
  if (s.images === undefined) return e;
  if (!Array.isArray(s.images)) return [`${id}: images must be an array`];
  const seen = new Set();
  s.images.forEach((im, n) => {
    const at = `${id}: images[${n}]`;
    if (isStr(im?.src)) {
      if (seen.has(im.src)) e.push(`${at} src ${im.src} repeats an earlier image of this subject`);
      seen.add(im.src);
    }
    if (!isStr(im?.alt)) e.push(`${at} needs a non-empty alt`);
    if (!isStr(im?.caption)) e.push(`${at} needs a non-empty caption`);
    if (!isStr(im?.source)) e.push(`${at} needs a non-empty source (author metadata)`);
    if (!isStr(im?.src) || !SLIDE_SRC.test(im.src)) e.push(`${at} src must look like "u4/name.webp"`);
    else if (!fileExists(resolve(SLIDES_DIR, im.src))) e.push(`${at} src ${im.src} not found under app/src/assets/slides/`);
    else if (!slideSizes()[im.src]) e.push(`${at} src ${im.src} has no entry in app/src/assets/slides/sizes.json (rerun scripts/extract_slide_images.py)`);
    for (const k of ["alt", "caption"]) {
      if (!isStr(im?.[k])) continue;
      if (SOURCE_WORDING.test(im[k])) e.push(`${at} ${k} has class-material wording`);
      const bad = strayNumbers(im[k]);
      if (bad.length) e.push(`${at} ${k} has number(s) longer than one digit: ${bad.join(", ")}`);
    }
  });
  return e;
}

/** sizes.json written by the extract script: "u2/cbow.webp" -> [w,h]. Missing or broken file = no entries. */
function slideSizes() {
  try { return JSON.parse(readFileSync(resolve(SLIDES_DIR, "sizes.json"), "utf8")); } catch { return {}; }
}

/** Node-only existence check; any fs failure counts as missing. */
function fileExists(path) {
  try { return statSync(path).isFile(); } catch { return false; }
}

/**
 * Rules for a bound compute block ({ input, options, labels? } from a subject's bind()).
 * labels, when present: object, keys in input, values non-empty plain words (no maths or TeX).
 * Returns error messages; empty = valid.
 */
export function validateCompute(compute, id = "?") {
  return computeLabelErrors(compute).map((m) => `${id}: ${m}`);
}

const SOURCE_WORDING = /\b(slides?|lectures?|class materials?|sample (paper|exam))\b/i;

/** Theory item symbols: needs a formula; non-empty sym and means; means max 20 words; no source wording. */
function symbolErrors(id, t) {
  const e = [];
  const at = `${id} "${t.label}": symbols`;
  if (!Array.isArray(t.symbols) || t.symbols.length === 0) return [`${at} must be a non-empty array`];
  if (!t.formula) e.push(`${at} without a formula`);
  t.symbols.forEach((x, i) => {
    if (!isStr(x?.sym)) e.push(`${at}[${i}].sym is empty`);
    if (!isStr(x?.means)) return e.push(`${at}[${i}].means is empty`);
    if (words(x.means) > 20) e.push(`${at}[${i}].means is over 20 words`);
    if (SOURCE_WORDING.test(`${x.sym} ${x.means}`)) e.push(`${at}[${i}] has class-material wording`);
  });
  return e;
}

/** Theory item table { caption, cols, rows }: non-empty caption, at least 2 cols, equal row lengths, no empty cell, no source wording. */
function tableErrors(id, t) {
  const e = [];
  const at = `${id} "${t.label}": table`;
  const tb = t.table;
  if (!tb || typeof tb !== "object") return [`${at} must be an object`];
  if (!isStr(tb.caption)) e.push(`${at} caption is empty`);
  if (!Array.isArray(tb.cols) || tb.cols.length < 2) return [...e, `${at} needs at least 2 cols`];
  if (!tb.cols.every(isStr)) e.push(`${at} has an empty col header`);
  if (!Array.isArray(tb.rows) || tb.rows.length === 0) return [...e, `${at} needs at least 1 row`];
  tb.rows.forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== tb.cols.length) return e.push(`${at} row ${i} has ${row?.length} cells, cols has ${tb.cols.length}`);
    if (!row.every(isStr)) e.push(`${at} row ${i} has an empty cell`);
  });
  const all = [tb.caption, ...tb.cols, ...tb.rows.flat()].filter((x) => typeof x === "string");
  if (all.some((x) => SOURCE_WORDING.test(x))) e.push(`${at} has class-material wording`);
  return e;
}

// Max TeX source chars per formula line. Goal: 60, tighten when KNOWN_LONG is empty.
const LINE_MAX = 100;
// Subject ids with a formula line over LINE_MAX. Hand-split pass empties it; remove id when fixed.
const KNOWN_LONG = [
  // Unit 6 (another session owns it): hand-split pass pending.
  "u6-1-2", "u6-1-4", "u6-2-1", "u6-2-2", "u6-3-1",
];
// aligned-like wrappers dropped so their \\ rows split like top-level lines.
const WRAP_RE = /\\(?:begin|end)\{(?:aligned|gathered|cases|array)\}(?:\{[^{}]*\})?/g;

/** Formula source lines (split on newline, \\, \qquad, \quad at depth 0) longer than LINE_MAX. */
function longLines(formula) {
  return splitTop(formula.replace(WRAP_RE, ""), ["\n", "\\\\", "\\qquad", "\\quad"]).map((x) => x.trim()).filter((x) => x.length > LINE_MAX);
}

/** Rules kept from the old site, for every subject of every unit. */
export function validateLegacy(s) {
  const e = [];
  for (const t of s.theory ?? []) {
    if (typeof t.formula === "string" && !KNOWN_LONG.includes(s.id)) {
      for (const l of longLines(t.formula)) e.push(`${s.id} "${t.label}": formula line is ${l.length} chars (max ${LINE_MAX}): ${l.slice(0, 40)}...`);
    }
    const n = (t.points ?? []).reduce((a, p) => a + words(p), 0);
    if (n > 60) e.push(`${s.id} "${t.label}": points are ${n} words (max 60)`);
    if (t.formula && !t.inWords) e.push(`${s.id} "${t.label}": formula without inWords`);
    if (t.symbols !== undefined) e.push(...symbolErrors(s.id, t));
    if (t.table !== undefined) e.push(...tableErrors(s.id, t));
  }
  return e;
}
