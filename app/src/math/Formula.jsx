import { useId, useMemo, useRef } from "react";
import { speakTex, stackFormula } from "../../../js/shared/mathtext-core.js";
import { MathText, renderTex } from "./MathText.jsx";
import { useOverflow } from "../figures/useOverflow.js";

// Re-export: u3/u4 figures still import it from here until migrated.
export { useOverflow };

/**
 * Display formula, mandatory "In words:" line, optional "Where:" symbol list.
 * symbols [{ sym, means }] already filled; absent or empty renders nothing.
 */
export function Formula({ tex, inWords, symbols }) {
  const labelId = useId();
  // Long chains -> short aligned lines; label spoken from same stacked source.
  const stacked = useMemo(() => stackFormula(tex), [tex]);
  const html = useMemo(() => renderTex(stacked, true), [stacked]);
  const scroller = useRef(null);
  const over = useOverflow(scroller, html);
  return (
    <div className="formula-block">
      {html === null ? (
        <code className="math-error">{tex}</code>
      ) : (
        <div className="formula">
          {/* Scroller wraps role=math (math children are presentational): focusable + named only while it scrolls. */}
          <div
            ref={scroller}
            className="formula-scroll"
            {...(over ? { tabIndex: 0, role: "group", "aria-label": "Formula (scrolls sideways)" } : {})}
          >
            <div role="math" aria-label={speakTex(stacked)}>
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
            </div>
          </div>
        </div>
      )}
      {inWords ? (
        <p className="in-words">
          <span className="in-words-label">In words:</span> <MathText text={inWords} />
        </p>
      ) : null}
      {symbols && symbols.length ? (
        <div className="symbols">
          <p className="symbols-label" id={labelId}>Where:</p>
          {/* div per pair: dl grouping stays valid, pair wraps as one. */}
          <dl aria-labelledby={labelId}>
            {symbols.map((s, i) => (
              <div className="symbols-row" key={i}>
                <dt>
                  <MathText text={s.sym} />
                </dt>
                <dd>
                  <MathText text={s.means} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
