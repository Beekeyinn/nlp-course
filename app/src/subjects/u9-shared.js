// Shared bind helpers for Unit 9 subjects. Pure; imports only js/core.
import { sciParts } from "../../../js/core/ethics.js";

const BAND = /^(\d+)-(\d+)$/;
const POST = /^\d{5}$/;

// rows = [[id, "40-49", "44600"], ...]. age: bands 40-49 and 50-59 widen to 40-59.
// postcode: first two digits + "xxx". Returns new rows; input untouched. Bad rows throw.
export function generalise(rows, { age = false, postcode = false } = {}) {
  if (!Array.isArray(rows)) throw new Error("generalise: rows must be an array");
  return rows.map((r, i) => {
    if (!Array.isArray(r) || r.length !== 3) throw new Error(`generalise: rows[${i}] must be [id, age band, postcode]`);
    const [id, band, post] = r;
    const m = typeof band === "string" ? BAND.exec(band) : null;
    if (!m) throw new Error(`generalise: rows[${i}] age band must look like "40-49", got ${String(band)}`);
    if (typeof post !== "string" || !POST.test(post)) throw new Error(`generalise: rows[${i}] postcode must be 5 digits, got ${String(post)}`);
    const wide = age && (band === "40-49" || band === "50-59");
    return [id, wide ? "40-59" : band, postcode ? `${post.slice(0, 2)}xxx` : post];
  });
}

// x = mantissa * 10^exponent, as strings: sciText(4.2e22, 1) -> { mantissa: "4.2", exponent: "22" }.
// d = whole decimals 0 to 10. Non-finite x throws.
export function sciText(x, d) {
  if (typeof x !== "number" || !Number.isFinite(x)) throw new Error(`sciText: x must be a finite number, got ${String(x)}`);
  if (!Number.isInteger(d) || d < 0 || d > 10) throw new Error(`sciText: d must be a whole number from 0 to 10, got ${String(d)}`);
  let { mantissa, exponent } = sciParts(x);
  // 9.96 at d=1 rounds to 10.0: carry into the exponent.
  if (Math.abs(Number(mantissa.toFixed(d))) >= 10) {
    mantissa /= 10;
    exponent += 1;
  }
  return { mantissa: mantissa.toFixed(d), exponent: String(exponent) };
}

// Capitalise the first letter: cap("coal") -> "Coal".
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Trim to 4 decimals: trim4(0.59870) -> "0.5987", trim4(1) -> "1".
export const trim4 = (x) => String(+x.toFixed(4));

// "[2, 1]" with each entry through f (default trim4).
export const vec = (v, f = trim4) => `[${v.map(f).join(", ")}]`;
