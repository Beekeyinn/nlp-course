import { fill } from "../../../js/shared/fill.js";
import { Formula } from "../math/Formula.jsx";
import { MathText } from "../math/MathText.jsx";
import { subTopicNumber } from "../subject/numbering.js";
import { Callout } from "./Callout.jsx";
import "./theory-table.css";

/** Comparison table: real table, caption, column headers, a focusable named scroller so 320px can pan it by keyboard. */
function TheoryTable({ table, values }) {
  const caption = fill(table.caption, values);
  return (
    <div className="theory-table-scroll" role="region" tabIndex={0} aria-label={`${caption}, scrolls sideways`}>
      <table className="theory-table">
        <caption>
          <MathText text={caption} />
        </caption>
        <thead>
          <tr>
            {table.cols.map((c, k) => (
              <th scope="col" key={k}>
                <MathText text={fill(c, values)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, k) => (
                <td key={k}>
                  <MathText text={fill(cell, values)} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Theory items. item.table { caption, cols, rows } renders a comparison table. item.figure is an author note: never rendered. fill throws on a bad value; the boundary shows it.
 * secNo (optional): this section's number on the page; when set, each h3 leads with "secNo.n" (in its accessible name).
 */
export function Theory({ items, values, secNo }) {
  return items.map((item, i) => (
    <article className="theory-item" key={`${i}-${item.label}`}>
      <h3>
        {secNo ? <span className="sub-no">{subTopicNumber(secNo, i)}</span> : null}
        <MathText text={fill(item.label, values)} />
      </h3>
      <ul className="beat-points">
        {item.points.map((p, k) => (
          <li key={k}>
            <MathText text={fill(p, values)} />
          </li>
        ))}
      </ul>
      {item.table ? <TheoryTable table={item.table} values={values} /> : null}
      {item.formula ? (
        <Formula
          tex={fill(item.formula, values)}
          inWords={item.inWords ? fill(item.inWords, values) : ""}
          symbols={(item.symbols ?? []).map((s) => ({ sym: fill(s.sym, values), means: fill(s.means, values) }))}
        />
      ) : null}
      {(item.pitfalls ?? []).map((pf, k) => (
        <Callout key={k} tag={pf.tag ?? "Pitfall"} lead={pf.lead ? fill(pf.lead, values) : ""} text={fill(pf.text, values)} />
      ))}
    </article>
  ));
}
