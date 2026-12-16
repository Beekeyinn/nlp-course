import { scaleLinear } from "d3-scale";
import { fill } from "../../../../js/shared/fill.js";
import { Matrix } from "../Matrix.jsx";
import "./u2-5-2-intuition.css";

const W = 320;
const PAD = 14;
const Y = 44; // line y in the 100-high strip

// Dots for sight, words for screen readers.
const Pending = () => (
  <span className="u252s-pending">
    <span aria-hidden="true">…</span>
    <span className="sr-only">not computed yet</span>
  </span>
);

// Girl circle above line, queen square below: shape + label, not colour.
function Line({ title, rule, domain, marks, closer, last }) {
  const x = scaleLinear().domain(domain).range([PAD, W - PAD]);
  return (
    <div>
      <p className="u252s-axis">
        {title}
        <span>{rule}</span>
      </p>
      <svg className="u252s-svg" viewBox={`0 0 ${W} 100`} aria-hidden="true" focusable="false">
        <line className="u252s-line" x1={PAD} x2={W - PAD} y1={Y} y2={Y} />
        {[
          [domain[0], "start", String(domain[0])],
          [domain[1], "end", String(domain[1])],
        ].map(([v, anchor, text]) => (
          <g key={anchor}>
            <line className="u252s-tick" x1={x(v)} x2={x(v)} y1={Y - 5} y2={Y + 5} />
            <text className="u252s-faint" x={x(v)} y="94" textAnchor={anchor}>
              {text}
            </text>
          </g>
        ))}
        {marks.map((m) => {
          const px = x(m.value);
          const near = px > W * 0.75; // near right edge: label ends at marker
          const isSquare = m.word === "queen";
          const ly = isSquare ? Y + 30 : Y - 16;
          return (
            <g key={m.word}>
              {last && closer === m.word ? <circle className="u252s-ring" cx={px} cy={Y} r="11" /> : null}
              {isSquare ? <rect className="u252s-mark" x={px - 6} y={Y - 6} width="12" height="12" /> : <circle className="u252s-mark" cx={px} cy={Y} r="6" />}
              <text className="u252s-text" x={near ? px + 8 : px} y={ly} textAnchor={near ? "end" : "middle"}>
                {`${m.word} ${m.text}${last && closer === m.word ? ", closer" : ""}`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** See-it 2.5.2: boy vs girl and queen, one number per step, then verdicts. No motion, so animate is moot. */
export default function See252({ step = 0, values }) {
  const f = values.f;
  const { royal } = values;
  const last = step >= 4;
  const closerD = values.dGirl < values.dQueen ? "girl" : "queen";
  const closerC = values.cosGirl > values.cosQueen ? "girl" : "queen";

  // Number appears at its step; same step highlights its cell.
  const cell = (at, text) => (step >= at ? text : <Pending />);
  const rows = ["girl", "queen"].map((w, r) => ({
    label: w,
    cells: [...royal[w].map(String), cell(r, f[r === 0 ? "dGirl" : "dQueen"]), cell(r + 2, f[r === 0 ? "cosGirl" : "cosQueen"])],
  }));
  const at = [
    [0, 3],
    [1, 3],
    [0, 4],
    [1, 4],
  ][step]; // [row, col] computed now
  const marks = (axis) =>
    [
      { word: "girl", at: axis === "d" ? 0 : 2, value: axis === "d" ? values.dGirl : values.cosGirl, text: axis === "d" ? f.dGirl : f.cosGirl },
      { word: "queen", at: axis === "d" ? 1 : 3, value: axis === "d" ? values.dQueen : values.cosQueen, text: axis === "d" ? f.dQueen : f.cosQueen },
    ].filter((m) => step >= m.at);

  return (
    <div className="u252s">
      <Matrix
        caption={fill("Boy = [{{royal.boy.0}}, {{royal.boy.1}}, {{royal.boy.2}}] against girl and queen", values)}
        corner="Word"
        columns={["Gender", "Age", "Royalty", "Distance to boy", "Cosine with boy"]}
        rows={rows}
        highlight={at ? { row: at[0], col: at[1] } : undefined}
      />
      <div className="u252s-lines">
        <Line title="Distance from boy" rule="smaller is closer" domain={[0, Math.ceil(Math.max(values.dGirl, values.dQueen))]} marks={marks("d")} closer={closerD} last={last} />
        <Line title="Cosine with boy" rule="larger is closer" domain={[0, 1]} marks={marks("c")} closer={closerC} last={last} />
      </div>
      {last ? <p className="u252s-result">{`Of these two words, ${closerD} is closer by distance and ${closerC} is closer by cosine.`}</p> : null}
    </div>
  );
}
