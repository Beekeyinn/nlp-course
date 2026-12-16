import { useRef } from "react";
import { MathText } from "../math/MathText.jsx";
import { useOverflow } from "./useOverflow.js";
import { fillStyle } from "./heat.js";
import "./figures.css";

// Strings may carry $...$ maths; numbers and nodes pass through. Fill is the caller's job.
const content = (c) => (typeof c === "string" ? <MathText text={c} /> : c);

// highlight = { row, col }, 0-based into rows/cells. Marked by border AND the word, never colour alone.
// rows[i].fills?.[j] = { concept: "c-w", mix: 0..50 } tints that cell; the label colour is picked per cell for 4.5:1.
// corner = screen-reader name of the top-left header (the row-label column).
export function Matrix({ caption, columns = [], rows = [], highlight, corner = "Row" }) {
  const scroller = useRef(null);
  const over = useOverflow(scroller, `${columns.length}x${rows.length}`);

  return (
    <div
      ref={scroller}
      className="matrix-scroll"
      {...(over ? { tabIndex: 0, role: "group", "aria-label": `${caption} (scrolls sideways)` } : {})}
    >
      <table className="matrix">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">{corner}</span>
            </th>
            {columns.map((c, j) => (
              <th key={j} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">{r.label}</th>
              {r.cells.map((c, j) => {
                const marked = highlight?.row === i && highlight?.col === j;
                const fill = r.fills?.[j];
                return (
                  <td
                    key={j}
                    data-highlight={marked || undefined}
                    data-fill={fill ? "" : undefined}
                    style={fill ? fillStyle(fill.concept, fill.mix) : undefined}
                  >
                    {marked ? <span className="matrix-mark">Marked</span> : null}
                    {marked ? " " : null}
                    {content(c)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
