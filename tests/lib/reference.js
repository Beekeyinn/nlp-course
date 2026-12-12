// NumPy references via uv: run a script or snippet, parse its JSON stdout, deep-compare numbers.
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { ROOT } from "./modules.js";

const run = promisify(execFile);
const cache = new Map();

// Whole stdout as JSON, else the last non-empty line (tolerates log lines before the result).
function parseJson(stdout) {
  try {
    return JSON.parse(stdout);
  } catch {
    const lines = stdout.split("\n").map((l) => l.trim()).filter(Boolean);
    return JSON.parse(lines.at(-1));
  }
}

function uvPython(args) {
  return run("uv", ["run", "python", ...args], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).then(
    ({ stdout }) => parseJson(stdout),
    (err) => {
      throw new Error(`uv run python ${args[0]} failed: ${err.stderr || err.message}`);
    },
  );
}

/** Runs tests/reference/<topic>.py once per process; resolves to its parsed JSON. */
export function runReference(topic) {
  if (!cache.has(topic)) cache.set(topic, uvPython([path.join("tests", "reference", `${topic}.py`)]));
  return cache.get(topic);
}

/** Runs a NumPy snippet (python -c); its last stdout line is the JSON result. */
export const runSnippet = (code) => uvPython(["-c", code]);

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
