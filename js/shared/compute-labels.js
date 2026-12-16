// Check compute strip: authored labels and key fallback. Pure: no DOM.

/** camelCase or snake_case key -> lowercase words; digits stay on their word. blockedKey -> "blocked key". */
export function humanizeKey(key) {
  return String(key)
    .replace(/_+/g, " ")
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .trim()
    .toLowerCase();
}

// Plain words only: no TeX, no $, no markup.
const MATHY = /[$\\{}^_<>]/;

/** Problems with compute.labels. [] when absent or valid. Keys must be in compute.input. */
export function computeLabelErrors(compute) {
  const labels = compute?.labels;
  if (labels === undefined) return [];
  if (labels === null || typeof labels !== "object" || Array.isArray(labels)) return ["compute.labels must be an object"];
  const input = compute.input && typeof compute.input === "object" ? compute.input : {};
  const errs = [];
  for (const [k, v] of Object.entries(labels)) {
    if (!Object.hasOwn(input, k)) errs.push(`compute.labels key "${k}" is not in compute.input`);
    else if (typeof v !== "string" || v.trim() === "") errs.push(`compute.labels "${k}" must be a non-empty string`);
    else if (MATHY.test(v)) errs.push(`compute.labels "${k}" must be plain words, no maths or TeX`);
  }
  return errs;
}

/** Display name of one input: authored label, else the humanized key. */
export const labelOf = (compute, key) => compute?.labels?.[key] ?? humanizeKey(key);
