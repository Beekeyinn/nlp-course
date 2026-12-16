// Frozen NumPy references: JSON fixtures under tests/fixtures, deep-compare numbers.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ROOT } from "./modules.js";

const FIXTURES = path.join(ROOT, "tests/fixtures");
const cache = new Map();

/** Reads tests/fixtures/reference/<topic>.json once per process. */
export function runReference(topic) {
  if (!cache.has(topic)) {
    cache.set(topic, readFile(path.join(FIXTURES, "reference", `${topic}.json`), "utf8").then(JSON.parse));
  }
  return cache.get(topic);
}

/** Looks up the frozen result of a NumPy snippet, keyed by the SHA-256 hex of its code. */
export async function runSnippet(code) {
  if (!cache.has("bridges")) {
    cache.set("bridges", readFile(path.join(FIXTURES, "bridges.json"), "utf8").then(JSON.parse));
  }
  const frozen = await cache.get("bridges");
  const key = createHash("sha256").update(code).digest("hex");
  if (!(key in frozen)) throw new Error(`no frozen result for snippet ${code.slice(0, 60)}`);
  return frozen[key];
}

/**
 * Deep-compares actual to expected. Numbers: |a - e| <= tol. Arrays: same length.
 * Objects: same keys. Anything else: strict equality. Throws with the failing path.
 */
export function assertClose(actual, expected, tol = 1e-9, label = "value") {
  const walk = (a, e, at) => {
    if (typeof e === "number") {
      if (typeof a !== "number" || !(Math.abs(a - e) <= tol)) {
        throw new Error(`${label} at ${at}: got ${JSON.stringify(a)}, want ${e} (tol ${tol})`);
      }
    } else if (Array.isArray(e)) {
      if (!Array.isArray(a) || a.length !== e.length) {
        throw new Error(`${label} at ${at}: got ${Array.isArray(a) ? `length ${a.length}` : typeof a}, want length ${e.length}`);
      }
      e.forEach((x, i) => walk(a[i], x, `${at}[${i}]`));
    } else if (e && typeof e === "object") {
      if (!a || typeof a !== "object") throw new Error(`${label} at ${at}: got ${typeof a}, want object`);
      const want = Object.keys(e).sort();
      const got = Object.keys(a).sort();
      if (JSON.stringify(got) !== JSON.stringify(want)) {
        throw new Error(`${label} at ${at}: keys ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
      }
      for (const k of want) walk(a[k], e[k], `${at}.${k}`);
    } else if (a !== e) {
      throw new Error(`${label} at ${at}: got ${JSON.stringify(a)}, want ${JSON.stringify(e)}`);
    }
  };
  walk(actual, expected, "$");
}
