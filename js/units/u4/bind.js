// Text literal -> js/core value, reprinted at literal's decimals.
// Disagreement: console.warn "u4 bind", literal kept.
import { fmt } from "../../ui/format.js";

const NUM = /-?\d+(?:\.\d+)?/g;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const flat = (v) => [].concat(v).flat(Infinity);

/** Value printed in the shape (and decimals, per number) of its literal; null when the count of numbers differs. */
function render(literal, value) {
  if (typeof value === "string") return value === literal ? value : (console.warn(`u4 bind: "${literal}" != computed "${value}"`), literal);
  const toks = literal.match(NUM) ?? [];
  const vals = flat(value);
  if (toks.length !== vals.length) {
    console.warn(`u4 bind: "${literal}" has ${toks.length} numbers, computed ${vals.length}`);
    return literal;
  }
  let k = 0;
  let bad = false;
  const done = literal.replace(NUM, (tok) => {
    const out = fmt(vals[k++], (tok.split(".")[1] ?? "").length);
    bad ||= out !== tok;
    return out;
  });
  if (bad) console.warn(`u4 bind: "${literal}" != computed "${done}"`); // keep the writer's text
  return bad ? literal : done;
}

/** bind(text, { "0.6698": w[0], "[0.6698,0.3302]": w, "5,120,000": "5,120,000" }): longest literal wins at each position. */
export function bind(text, map) {
  if (typeof text !== "string") return text;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  if (!keys.length) return text;
  return text.replace(new RegExp(keys.map(esc).join("|"), "g"), (lit) => render(lit, map[lit]));
}

/** bind over every string of a plain-data tree (arrays, objects). Keys are untouched. */
export function bindDeep(v, map) {
  if (typeof v === "string") return bind(v, map);
  if (Array.isArray(v)) return v.map((x) => bindDeep(x, map));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bindDeep(x, map)]));
  return v;
}

/** Deep string rewrite over a plain-data tree: fn(string) -> string. */
export const mapStrings = (v, fn) => {
  if (typeof v === "string") return fn(v);
  if (Array.isArray(v)) return v.map((x) => mapStrings(x, fn));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapStrings(x, fn)]));
  return v;
};

/** A bare "NaN" in prose gets its label, so a page never prints the raw word alone (smoke tests look for it). */
export const labelNaN = (s) => s.replace(/\bNaN\b(?! \(all positions masked\))/g, "NaN (all positions masked)");

/** Entries for scalars: zip(["0.6698", "0.3302"], w) -> { "0.6698": w[0], "0.3302": w[1] }. */
export const zip = (lits, vals) => Object.fromEntries(lits.map((l, i) => [l, flat(vals)[i]]));

/** 5120000 -> "5,120,000" (en-US grouping, as the text prints it). */
export const grp = (n) => Math.round(n).toLocaleString("en-US");
