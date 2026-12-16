// Shared bind formatter: numbers -> strings, same shape. fill() prints numbers raw, so display needs this.
// Site rule (same as Check optionText): integers plain ("8"), others 4 dp ("0.6698").
import { fmt } from "../../../js/ui/format.js";

// plainIntegers:false keeps whole numbers at 4 dp ("1.0000"); format swaps the 4-dp printer (e.g. trimmed zeros).
export function fmtTree(v, opts = {}) {
  const { plainIntegers = true, format = fmt } = opts;
  if (Array.isArray(v)) return v.map((x) => fmtTree(x, opts));
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fmtTree(x, opts)]));
  }
  if (typeof v === "number") return plainIntegers && Number.isInteger(v) ? String(v) : format(v);
  return v;
}
