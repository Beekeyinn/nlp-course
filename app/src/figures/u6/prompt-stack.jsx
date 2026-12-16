import { groupCount } from "../figureHelpers.js";
import "./prompt-stack.css";

// Role -> printed word. Word + border style tell roles apart, never hue (Unit 6 rule: no attention colours).
const ROLES = {
  instruction: "Instruction",
  example: "Example",
  query: "Query",
  context: "Context",
  output: "Output",
};

const isCount = (x) => Number.isInteger(x) && x >= 0;
const fmt = groupCount; // plain digits below 10,000 (R69), grouped from there

// Static: end state only, no animate prop. Numbers from bind; reserve = tokens kept for the answer.
// Reserve is pinned to the window end; a prompt longer than the budget runs over it.
// Bad props throw: FigureBoundary shows it.
export default function PromptStack({ segments, window: windowSize, reserve = 0, label = "Prompt budget" }) {
  if (!Array.isArray(segments) || segments.length === 0) throw new Error("PromptStack: segments must be a non-empty array");
  segments.forEach((s, i) => {
    if (!s || !(s.role in ROLES)) throw new Error(`PromptStack: segment ${i} role must be one of ${Object.keys(ROLES).join(", ")}, got ${String(s?.role)}`);
    if (typeof s.text !== "string") throw new Error(`PromptStack: segment ${i} text must be a string`);
    if (!isCount(s.tokens)) throw new Error(`PromptStack: segment ${i} tokens must be a whole number >= 0, got ${String(s.tokens)}`);
  });
  if (!Number.isInteger(windowSize) || windowSize < 1) throw new Error(`PromptStack: window must be a whole number >= 1, got ${String(windowSize)}`);
  if (!isCount(reserve)) throw new Error(`PromptStack: reserve must be a whole number >= 0, got ${String(reserve)}`);

  let run = 0;
  const rows = segments.map((s) => {
    run += s.tokens;
    return { ...s, total: run };
  });
  const used = run;
  const budget = windowSize - reserve; // room the prompt may fill
  const over = used - budget; // > 0: prompt overflows the budget
  const free = Math.max(0, budget - used);
  // Bar scale grows past the window when the prompt is longer than the window, so every segment still shows.
  const scale = Math.max(windowSize, used);
  const pct = (n) => `${Math.round((n / scale) * 1e4) / 100}%`;
  const summary =
    over > 0
      ? `${fmt(used)} of ${fmt(budget)} prompt tokens used: over budget by ${fmt(over)}`
      : `${fmt(used)} of ${fmt(budget)} prompt tokens used: ${fmt(free)} free`;

  return (
    <div className="pstack" role="group" aria-label={label}>
      <div className="pstack-title">{label}</div>
      <ol className="pstack-list">
        {rows.map((r, i) => (
          <li key={i} className="pstack-seg" data-role={r.role}>
            <div className="pstack-head">
              <span className="pstack-role">{ROLES[r.role]}</span>
              <span className="pstack-count">{fmt(r.tokens)} tokens</span>
              <span className="pstack-run">
                running total <span className="pstack-total">{fmt(r.total)}</span>
              </span>
            </div>
            <p className="pstack-text">{r.text}</p>
          </li>
        ))}
      </ol>

      <div className="pstack-meter">
        {/* The bar repeats the list visually; the summary line below carries the same facts as text. */}
        <div className="pstack-bar" aria-hidden="true">
          {/* Reserve first, behind: pinned so it ends exactly at the window end; prompt fills draw over it. */}
          {reserve > 0 ? <span className="pstack-reserve" style={{ left: pct(windowSize - reserve), width: pct(reserve) }} /> : null}
          {rows.map((r, i) => (
            <span key={i} className="pstack-fill" data-role={r.role} style={{ width: pct(r.tokens) }} />
          ))}
          {used > windowSize ? <span className="pstack-edge" style={{ left: pct(windowSize) }} /> : null}
        </div>
        <p className="pstack-sum" data-over={over > 0 ? "" : undefined}>
          <span className="pstack-sumline">{summary}</span>
        </p>
        <dl className="pstack-facts">
          <div>
            <dt>Window</dt>
            <dd className="pstack-val">{fmt(windowSize)}</dd>
          </div>
          <div>
            <dt>Reserved for the answer</dt>
            <dd className="pstack-val">{fmt(reserve)}</dd>
          </div>
          <div>
            <dt>Prompt total</dt>
            <dd className="pstack-val">{fmt(used)}</dd>
          </div>
        </dl>
        {over > 0 ? (
          <p className="pstack-flag">
            Over budget by {fmt(over)} tokens: the end of the prompt is cut or the answer has no room.
          </p>
        ) : null}
      </div>
    </div>
  );
}
