import { StageFlow } from "../StageFlow.jsx";
import "./u1-stage.css";

/**
 * Flow built from stages, with the data of the step underneath. Shared by the Unit 1 algorithm See-it figures.
 * A figure with more steps than boxes passes `active` (ids lit per step); the real step reaches Flow.
 */
export function StageSee({ label, data, animate = true, ...flow }) {
  return (
    <div className="u1s">
      <StageFlow {...flow} label={label} animate={animate} />
      {data}
    </div>
  );
}

/** Row of mono chips. marks[i] = word printed on chip i (dashed border); never colour alone. */
export function Chips({ items, marks = [], label }) {
  return (
    <ol className="u1s-chips" aria-label={label}>
      {items.map((t, i) => (
        <li key={`${i}-${t}`} className="u1s-chip" data-mark={marks[i] ? "" : undefined}>
          {t}
          {marks[i] ? <span className="u1s-tag"> {marks[i]}</span> : null}
        </li>
      ))}
    </ol>
  );
}
