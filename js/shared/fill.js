// Placeholder filler. Pure: no DOM. {{key}} and {{a.b.0}} dotted paths into values.
const RE = /\{\{\s*([^{}]*?)\s*\}\}/g;

/** Trimmed placeholder paths in order, duplicates kept. */
export const placeholders = (str) => [...str.matchAll(RE)].map((m) => m[1]);

const lookup = (values, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), values);

/** Replace {{path}} with String(value). Throws if absent, null, non-finite, or array/object. */
export function fill(str, values) {
  return str.replace(RE, (_, path) => {
    const v = lookup(values, path);
    const ok = typeof v === "string" || (typeof v === "number" && Number.isFinite(v));
    if (!ok) throw new Error(`missing value for {{${path}}} in: ${str.slice(0, 40)}`);
    return String(v);
  });
}
