// Text literal -> js/core value, reprinted at the literal's decimals. Local copy of the Unit 4 binder, minus-sign aware.
// Disagreement: console.warn "u3 bind", literal kept. Consolidation candidate with js/units/u4/bind.js.
import { fmt } from "../../ui/format.js";

const NUM = /[-−]?\d+(?:\.\d+)?/g;
const MINUS = "−";
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const flat = (v) => [].concat(v).flat(Infinity);

/** Value printed in the shape of its literal: decimals per number, U+2212 minus kept; the literal stays when the count differs or a digit disagrees. */
function render(literal, value) {
  if (typeof value === "string") return value === literal ? value : (console.warn(`u3 bind: "${literal}" != computed "${value}"`), literal);
  const toks = literal.match(NUM) ?? [];
  const vals = flat(value);
  if (toks.length !== vals.length) {
    console.warn(`u3 bind: "${literal}" has ${toks.length} numbers, computed ${vals.length}`);
    return literal;
  }
  let k = 0;
  let bad = false;
  const done = literal.replace(NUM, (tok) => {
    const out = fmt(vals[k++], (tok.split(".")[1] ?? "").length);
    bad ||= out !== tok.replace(MINUS, "-");
    return tok.startsWith(MINUS) ? out.replace(/^-/, MINUS) : out;
  });
  if (bad) console.warn(`u3 bind: "${literal}" != computed "${done}"`);
  return bad ? literal : done;
}

/** bind(text, { "0.6698": w[0], "−0.5108": t }): longest literal wins at each position. */
export function bind(text, map) {
  if (typeof text !== "string") return text;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  if (!keys.length) return text;
  return text.replace(new RegExp(keys.map(esc).join("|"), "g"), (lit) => render(lit, map[lit]));
}

/** bind over every string of a plain-data tree. Keys are untouched. */
export function bindDeep(v, map) {
  if (typeof v === "string") return bind(v, map);
  if (Array.isArray(v)) return v.map((x) => bindDeep(x, map));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bindDeep(x, map)]));
  return v;
}

/** 4800 -> "4,800" (en-US grouping, as the text prints it). */
export const grp = (n) => Math.round(n).toLocaleString("en-US");
