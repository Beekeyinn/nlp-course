import { useId } from "react";
import { fmtAny } from "../../../../js/ui/format.js";
import "./token-match.css";

// Unit word by n. n = 1 -> "token", 2 -> "bigram"... Row totals and the sr-only text use it.
const UNIT = { 1: "token", 2: "bigram", 3: "trigram", 4: "4-gram" };
const unitOf = (n, count) => `${UNIT[n]}${count === 1 ? "" : "s"}`;

// Whole numbers plain, others 4 dp (R69, same rule as StepData). Strings (e.g. "3/5") print as given.
const show = (v) => (typeof v === "string" ? v : Number.isInteger(v) ? String(v) : fmtAny(v, 4));
const isCount = (v) => Number.isInteger(v) && v >= 0;
// n-gram may come as ["the","cat"]: join with a space. Plain string stays.
const text = (t) => (Array.isArray(t) ? t.join(" ") : t);
const okTok = (t) => (typeof t === "string" && t !== "") || (Array.isArray(t) && t.length > 0 && t.every((w) => typeof w === "string" && w !== ""));

// Static, no Play. matches [[i, j]]: top token i pairs bottom token j; caller computes. Wraps, no scrollRegion.
// n = 2: tokens already bigrams, n only names the unit. Bad props throw: FigureBoundary shows it.
export default function TokenMatch({ rows, matches, counts, n = 1, ratios = [], matchLabel = "Matches", label = "Token overlap" }) {
  const headId = useId();

  if (!Object.hasOwn(UNIT, n)) throw new Error(`TokenMatch: n must be 1, 2, 3 or 4, got ${String(n)}`);
  if (!Array.isArray(rows) || rows.length !== 2) throw new Error("TokenMatch: rows must hold exactly two rows");
  rows.forEach((r, k) => {
    const at = `TokenMatch: rows[${k}]`;
    if (r === null || typeof r !== "object") throw new Error(`${at} must be an object`);
    if (typeof r.role !== "string" || r.role === "") throw new Error(`${at}.role must be a non-empty string`);
    // Empty row is legal (count 0): drawn as "no tokens".
    if (!Array.isArray(r.tokens)) throw new Error(`${at}.tokens must be an array`);
    r.tokens.forEach((t, i) => {
      if (!okTok(t)) throw new Error(`${at}.tokens[${i}] must be a non-empty string, got ${String(t)}`);
    });
  });
  const [top, bottom] = rows;

  if (!Array.isArray(matches)) throw new Error("TokenMatch: matches must be an array of [i, j] pairs");
  const topPair = new Map(); // top index -> pair number (1-based)
  const botPair = new Map();
  matches.forEach((m, p) => {
    const at = `TokenMatch: matches[${p}]`;
    if (!Array.isArray(m) || m.length !== 2) throw new Error(`${at} must be a pair [i, j]`);
    const [i, j] = m;
    if (!(Number.isInteger(i) && i >= 0 && i < top.tokens.length)) throw new Error(`${at}[0] must be 0 to ${top.tokens.length - 1}, got ${String(i)}`);
    if (!(Number.isInteger(j) && j >= 0 && j < bottom.tokens.length)) throw new Error(`${at}[1] must be 0 to ${bottom.tokens.length - 1}, got ${String(j)}`);
    // One-to-one: a token pairs once. This is what "clipped" means.
    if (topPair.has(i)) throw new Error(`TokenMatch: ${top.role} token ${i} is matched twice`);
    if (botPair.has(j)) throw new Error(`TokenMatch: ${bottom.role} token ${j} is matched twice`);
    topPair.set(i, p + 1);
    botPair.set(j, p + 1);
  });

  if (counts === null || typeof counts !== "object") throw new Error("TokenMatch: counts must be an object { matched, top, bottom }");
  for (const k of ["matched", "top", "bottom"]) {
    if (!isCount(counts[k])) throw new Error(`TokenMatch: counts.${k} must be a whole number of 0 or more, got ${String(counts[k])}`);
  }
  // Printed numbers must tell the same story as the drawn rows.
  if (counts.matched !== matches.length) throw new Error(`TokenMatch: counts.matched is ${counts.matched}, matches has ${matches.length} pairs`);
  if (counts.top !== top.tokens.length) throw new Error(`TokenMatch: counts.top is ${counts.top}, ${top.role} has ${top.tokens.length} tokens`);
  if (counts.bottom !== bottom.tokens.length) throw new Error(`TokenMatch: counts.bottom is ${counts.bottom}, ${bottom.role} has ${bottom.tokens.length} tokens`);

  if (!Array.isArray(ratios)) throw new Error("TokenMatch: ratios must be an array of { label, value }");
  ratios.forEach((r, i) => {
    const at = `TokenMatch: ratios[${i}]`;
    if (r === null || typeof r !== "object") throw new Error(`${at} must be an object`);
    if (typeof r.label !== "string" || r.label === "") throw new Error(`${at}.label must be a non-empty string`);
    const v = r.value;
    if (!((typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && v !== ""))) {
      throw new Error(`${at}.value must be a finite number or a non-empty string, got ${String(v)}`);
    }
  });

  const side = [
    { row: top, pairs: topPair, where: "top", total: counts.top },
    { row: bottom, pairs: botPair, where: "bottom", total: counts.bottom },
  ];

  return (
    <div className="tmatch" role="group" aria-label={label}>
      {side.map(({ row, pairs, where, total }) => (
        <div key={where} className="tmatch-row" data-row={where}>
          <p id={`${headId}-${where}`} className="tmatch-role">
            <span className="tmatch-role-name">{row.role}</span>
            <span className="tmatch-role-total">{`${total} ${unitOf(n, total)}`}</span>
            {/* Spoken total with the match count; sighted readers get it from the chips and the strip below. */}
            <span className="sr-only">{`, ${pairs.size} matched`}</span>
          </p>
          {row.tokens.length === 0 ? (
            <p className="tmatch-empty">no tokens</p>
          ) : (
          // role="list": list-style none drops list semantics in Safari.
          <ul className="tmatch-list" role="list" aria-labelledby={`${headId}-${where}`}>
            {row.tokens.map((t, i) => {
              const pair = pairs.get(i);
              return (
                <li key={i} className="tmatch-tok" data-state={pair ? "match" : "none"}>
                  <span className="tmatch-text">{text(t)}</span>
                  {/* State = border style + word, never hue. Pair number tells repeated words apart. */}
                  {pair ? (
                    <span className="tmatch-tag">
                      match<span className="tmatch-pair">{` ${pair}`}</span>
                    </span>
                  ) : (
                    <span className="tmatch-tag">no match</span>
                  )}
                </li>
              );
            })}
          </ul>
          )}
        </div>
      ))}
      <dl className="tmatch-counts">
        <div>
          <dt>{matchLabel}</dt>
          <dd>{counts.matched}</dd>
        </div>
        <div>
          <dt>{`${top.role} total`}</dt>
          <dd>{counts.top}</dd>
        </div>
        <div>
          <dt>{`${bottom.role} total`}</dt>
          <dd>{counts.bottom}</dd>
        </div>
        {ratios.map((r, i) => (
          <div key={i}>
            <dt>{r.label}</dt>
            <dd>{show(r.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
