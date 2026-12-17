// Shared subject-test helpers. One copy of what 28 per-subject tests paste.
import { fill } from "../../../js/shared/fill.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";

/** Load subject + bound values for id. Supports { load()->{subject}, bind } and { load()->{subject,bind} }. */
export async function loadSubject(entry) {
  const m = await entry.load();
  const subject = m.subject;
  const bind = m.bind ?? entry.bind;
  return { subject, bound: bind(subject) };
}

/** Every string the app fills or renders, with path and key. "figure" (author notes) and "data" (raw inputs) skipped. */
export function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") {
    if (key !== "figure" && key !== "source") out.push({ path, key, s: v }); // images[].source is author metadata, never rendered
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

/** Count of Theory `symbols` entries; each `sym` is one inline $...$ segment on top of the formula fields. */
export const symbolCount = (subject) =>
  (subject.theory ?? []).reduce((n, t) => n + (t.symbols?.length ?? 0), 0);

/** Every number leaf in a nested value. */
export function rawLeaves(v, out = []) {
  if (typeof v === "number") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => rawLeaves(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => rawLeaves(x, out));
  return out;
}

/** Every string leaf in a nested value. */
export function strLeaves(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strLeaves(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strLeaves(x, out));
  return out;
}

/** Display-math fields: filled as a whole, rendered with displayMode. */
export const isDisplayKey = (key) => key === "formula" || key === "tex";

/** Index of Check questions with compute:true. */
export const computeIndices = (subject) =>
  (subject.check ?? []).flatMap((q, i) => (q.compute === true ? [i] : []));

/** Values a text at `path` fills against: compute question gets { ...values, input }, as Check.jsx does. */
export function valsForPath(path, subject, bound) {
  const m = /^s\.check\.(\d+)\./.exec(path);
  if (m && bound.compute && subject.check[Number(m[1])]?.compute === true) {
    return { ...bound.values, input: bound.compute.input };
  }
  return bound.values;
}

/** Forbidden class-material wording in authored + bound data. Returns match or null. */
export const forbiddenWording = (subject, bound) =>
  JSON.stringify(subject).match(SLIDE_REF) ?? JSON.stringify(bound).match(SLIDE_REF);

/** Every filled text of a subject: { path, key, filled, display }. */
export function filledTexts(subject, bound) {
  return texts(subject).map((t) => ({
    path: t.path,
    key: t.key,
    display: isDisplayKey(t.key),
    filled: fill(t.s, valsForPath(t.path, subject, bound)),
  }));
}

export { splitMath };
