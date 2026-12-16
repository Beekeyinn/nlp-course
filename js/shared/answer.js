// Pure answer check; old site re-exports it.
import { parseNumbersAll } from "../core/answers.js";

/** checkAnswer(input, expected, tol=1e-3) -> {ok, results:[{ok,got,want,diff}], got, want, error?}. Absolute tol per number. */
// String input via parseNumbersAll; the reading with the expected length wins.
export function checkAnswer(input, expected, tol = 1e-3) {
  const want = [].concat(typeof expected === "function" ? expected() : expected).flat(Infinity);
  let got;
  if (typeof input === "string") {
    const readings = parseNumbersAll(input);
    got = readings.find((r) => r.length === want.length) ?? readings[0];
  } else got = [].concat(input).flat(Infinity);
  const fail = (error) => ({ ok: false, error, results: [], got, want });
  if (!got.length || got.some(Number.isNaN)) return fail("Enter numbers separated by commas.");
  if (got.length !== want.length) return fail(`Expected ${want.length} number${want.length > 1 ? "s" : ""}, got ${got.length}.`);
  const results = want.map((w, i) => ({ want: w, got: got[i], diff: Math.abs(got[i] - w), ok: Math.abs(got[i] - w) <= tol }));
  return { ok: results.every((r) => r.ok), results, got, want };
}
