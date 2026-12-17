import { useId, useRef } from "react";
import { visibilityGrid } from "../../../../js/core/attention.js";
import { scrollRegion } from "../scrollRegion.js";
import { useOverflow } from "../useOverflow.js";
import "./mask-grid.css";

const KINDS = ["full", "causal"];

// Row = reader, column = token read. Cells print "reads" / "blocked" (hatched): never hue alone.
// target = 0-based row, framed + targetLabel word. tokens = n labels. Bad props throw: FigureBoundary shows it.
// held = target row known but not shown yet: no data-target, no frame; mark word kept in layout,
// visibility:hidden + aria-hidden, so row never grows when shown. Layout only, nothing read out.
export default function MaskGrid({ n, kind, target, tokens, caption, targetLabel = "target", held = false }) {
  const scroller = useRef(null);
  const cueId = useId();
  const over = useOverflow(scroller, `${kind}${n}`);

  if (!Number.isInteger(n) || n < 1) throw new Error(`MaskGrid: n must be a whole number >= 1, got ${String(n)}`);
  if (!KINDS.includes(kind)) throw new Error(`MaskGrid: kind must be "full" or "causal", got ${String(kind)}`);
  const names = tokens ?? Array.from({ length: n }, (_, i) => `Token ${i + 1}`);
  if (names.length !== n) throw new Error(`MaskGrid: tokens has ${names.length} entries, n is ${n}`);
  const hasTarget = target !== undefined && target !== null;
  if (hasTarget && !(Number.isInteger(target) && target >= 0 && target < n)) {
    throw new Error(`MaskGrid: target must be a row index from 0 to ${n - 1}, got ${String(target)}`);
  }
  const name = caption || (kind === "causal" ? "Each token reads itself and the tokens before it" : "Each token reads every token");
  const grid = visibilityGrid(n, kind);

  return (
    <div className="mgrid-wrap">
      <div
        ref={scroller}
        className="mgrid-scroll"
        {...(over ? { ...scrollRegion(over, name), "aria-describedby": cueId } : {})}
      >
        {/* ponytail: min-width = row-name column 5.5rem + n columns of 3.6rem (a "blocked" chip is 56px); css has the same 5.5rem. Narrower: .mgrid-scroll scrolls. */}
        <table className="mgrid" style={{ minWidth: `calc(5.5rem + ${n} * 3.6rem)` }}>
          <caption>{name}</caption>
          <thead>
            <tr>
              {/* Sighted: short axis cue (aria-hidden). Assistive tech: the full sr-only wording. */}
              <th scope="col">
                <span className="mgrid-corner" aria-hidden="true">
                  Row reads column
                </span>
                <span className="sr-only">Reading token (rows) and token read (columns)</span>
              </th>
              {names.map((t, j) => (
                <th key={j} scope="col">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, i) => (
              <tr key={i} data-target={hasTarget && !held && i === target ? "" : undefined}>
                <th scope="row">
                  {names[i]}
                  {/* Real space: name and mark never read as one word. */}
                  {hasTarget && i === target ? (
                    <>
                      {" "}
                      <span className="mgrid-mark" data-held={held ? "" : undefined} aria-hidden={held ? "true" : undefined}>
                        {targetLabel}
                      </span>
                    </>
                  ) : null}
                </th>
                {row.map((v, j) =>
                  v === 1 ? (
                    <td key={j} className="mgrid-read">
                      reads
                    </td>
                  ) : (
                    <td key={j} className="mgrid-block">
                      <span className="mgrid-chip">blocked</span>
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Cue lives outside the scroller so it never scrolls away. Same wording pattern as Flow. */}
      {over ? (
        <p id={cueId} className="mgrid-cue">
          The table scrolls sideways.
        </p>
      ) : null}
    </div>
  );
}
