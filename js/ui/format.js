// Number formatting. DOM-free: safe in Node tests.

/** Fixed-decimal string. NaN/null/undefined -> "—"; +-Infinity -> "∞"/"−∞"; never "-0.0000". */
export function fmt(x, d = 4) {
  if (typeof x !== "number" || Number.isNaN(x)) return "—";
  if (!Number.isFinite(x)) return x > 0 ? "∞" : "−∞";
  const t = x.toFixed(d);
  return /^-0(\.0*)?$/.test(t) ? t.slice(1) : t;
}

/** Like fmt but returns HTML; a missing value is wrapped so it is visibly and accessibly marked. */
export function fmtHtml(x, d = 4) {
  const t = fmt(x, d);
  return t === "—" ? '<span class="nan" title="undefined value" aria-label="undefined value">—</span>' : t;
}

/** "[2.0000, 1.0000]" */
export const fmtVec = (v, d = 4) => `[${v.map((x) => fmt(x, d)).join(", ")}]`;

/** "[[1.0000, 0.0000], [0.0000, 1.0000]]" */
export const fmtMat = (M, d = 4) => `[${M.map((r) => fmtVec(r, d)).join(", ")}]`;

/** Format a scalar, vector, matrix or string by shape (used for step/panel value tables). */
export function fmtAny(v, d = 4) {
  if (Array.isArray(v)) return Array.isArray(v[0]) ? fmtMat(v, d) : fmtVec(v, d);
  return typeof v === "number" ? fmt(v, d) : String(v ?? "—");
}
