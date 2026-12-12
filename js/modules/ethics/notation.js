// Ethics-only number and verdict wording. Pure strings, no DOM; the shared layer has no equivalent.
import { sciParts } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";

const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };

/** 4.20 × 10²² from sciParts(x). Non-finite gives an em dash. */
export function sci(x, d = 2) {
  const { mantissa, exponent } = sciParts(x);
  if (!Number.isFinite(mantissa)) return "—";
  return `${fmt(mantissa, d)} × 10${String(exponent).replace(/./g, (c) => SUP[c])}`;
}

/** "holds" / "does not hold" / "not defined" for a tolerance verdict (true | false | null). */
export const verdict = (v) => (v === null ? "not defined" : v ? "holds" : "does not hold");
