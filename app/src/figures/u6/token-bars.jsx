import { useId, useRef } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { scrollRegion } from "../scrollRegion.js";
import { useOverflow } from "../useOverflow.js";
import "./token-bars.css";

// Static: no Play, end state only. keep = kept indices (omitted: none cut); chosen must be kept.
// Status column only when `keep` is passed (nothing to tell apart otherwise); without it, `chosen` is a chip in the Token cell.
// Bad props throw: FigureBoundary shows it. State by printed word, never hue alone.
export default function TokenBars({ tokens, probs, keep, chosen, label = "Next-token probabilities" }) {
  const scroller = useRef(null);
  const cueId = useId();
  const over = useOverflow(scroller, `${tokens?.length}`);

  if (!Array.isArray(tokens) || tokens.length < 1) throw new Error("TokenBars: tokens must be a non-empty array");
  const n = tokens.length;
  if (!Array.isArray(probs) || probs.length !== n) {
    throw new Error(`TokenBars: probs has ${Array.isArray(probs) ? probs.length : "no"} entries, tokens has ${n}`);
  }
  probs.forEach((p, i) => {
    if (typeof p !== "number" || !Number.isFinite(p) || p < 0 || p > 1) {
      throw new Error(`TokenBars: probs[${i}] must be a number from 0 to 1, got ${String(p)}`);
    }
  });
  const hasKeep = keep !== undefined && keep !== null;
  if (hasKeep) {
    if (!Array.isArray(keep)) throw new Error("TokenBars: keep must be an array of token indices");
    for (const k of keep) {
      if (!(Number.isInteger(k) && k >= 0 && k < n)) throw new Error(`TokenBars: keep index must be 0 to ${n - 1}, got ${String(k)}`);
    }
  }
  const kept = new Set(hasKeep ? keep : tokens.map((_, i) => i));
  const hasChosen = chosen !== undefined && chosen !== null;
  if (hasChosen) {
    if (!(Number.isInteger(chosen) && chosen >= 0 && chosen < n)) throw new Error(`TokenBars: chosen must be a token index from 0 to ${n - 1}, got ${String(chosen)}`);
    if (!kept.has(chosen)) throw new Error(`TokenBars: chosen token ${chosen} is cut`);
  }

  const keptSum = probs.reduce((s, p, i) => (kept.has(i) ? s + p : s), 0);
  const cutSum = probs.reduce((s, p, i) => (kept.has(i) ? s : s + p), 0);
  const cutCount = n - kept.size;

  return (
    <div className="tbars-wrap">
      <div ref={scroller} className="tbars-scroll" {...(over ? { ...scrollRegion(over, label), "aria-describedby": cueId } : {})}>
        <table className="tbars">
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Probability</th>
              {hasKeep ? <th scope="col">Status</th> : null}
            </tr>
          </thead>
          <tbody>
            {tokens.map((t, i) => {
              const isKept = kept.has(i);
              const isChosen = hasChosen && i === chosen;
              const word = isChosen ? "chosen" : isKept ? "kept" : "cut";
              return (
                <tr key={i} data-state={word} data-chosen={isChosen ? "" : undefined}>
                  <th scope="row">
                    {t}
                    {isChosen && !hasKeep ? <span className="tbars-chip tbars-chip-inline">{word}</span> : null}
                  </th>
                  <td className="tbars-cell">
                    <span className="tbars-num">{fmt(probs[i], 4)}</span>
                    {/* Bar is decoration: the printed value says the same thing. Width = the probability itself (0 to 1 of the track). */}
                    <span className="tbars-track" aria-hidden="true">
                      <span className="tbars-fill" style={{ width: `${probs[i] * 100}%` }} />
                    </span>
                  </td>
                  {hasKeep ? (
                    <td className="tbars-state">
                      <span className="tbars-chip">{word}</span>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {over ? (
        <p id={cueId} className="tbars-cue">
          The table scrolls sideways.
        </p>
      ) : null}
      {/* Totals as text for assistive tech; sighted readers get the same facts from the rows. */}
      <p className="sr-only">
        {`Kept tokens: ${kept.size}, total probability ${fmt(keptSum, 4)}.`}
        {cutCount > 0 ? ` Cut tokens: ${cutCount}, total probability ${fmt(cutSum, 4)}.` : " No token is cut."}
        {hasChosen ? ` Chosen token: ${tokens[chosen]}.` : ""}
      </p>
    </div>
  );
}
