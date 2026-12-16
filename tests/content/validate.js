// Content-schema rules as pure functions. Plain module (not a test file): schema.test.js drives it.
// Inline $...$ maths does not count: the old pedagogy gate strips .katex nodes before counting.
import { computeLabelErrors } from "../../js/shared/compute-labels.js";

const words = (s) => String(s).replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
const isStr = (x) => typeof x === "string" && x.trim() !== "";

/** Digit runs left in a calc string once placeholders and TeX sub/superscripts are removed. */
export function strayNumbers(calc) {
  const bare = calc
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
  return (bare.match(/\d+(?:\.\d+)?/g) ?? []).filter((n) => n.length > 1);
}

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
  if (!w || !Array.isArray(w.steps) || w.steps.length < 2) err("workItOut needs at least 2 steps");
  else {
    w.steps.forEach((st, n) => {
      if (!isStr(st.label) || !isStr(st.calc) || !isStr(st.why)) return err(`workItOut step ${n} needs label, calc, why`);
      const bad = strayNumbers(st.calc);
      if (bad.length) err(`workItOut step ${n} calc has number(s) outside {{}}: ${bad.join(", ")}`);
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
  return e;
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

/** Rules kept from the old site, for every subject of every unit. */
export function validateLegacy(s) {
  const e = [];
  for (const t of s.theory ?? []) {
    const n = (t.points ?? []).reduce((a, p) => a + words(p), 0);
    if (n > 60) e.push(`${s.id} "${t.label}": points are ${n} words (max 60)`);
    if (t.formula && !t.inWords) e.push(`${s.id} "${t.label}": formula without inWords`);
    if (t.symbols !== undefined) e.push(...symbolErrors(s.id, t));
    if (t.table !== undefined) e.push(...tableErrors(s.id, t));
  }
  return e;
}
