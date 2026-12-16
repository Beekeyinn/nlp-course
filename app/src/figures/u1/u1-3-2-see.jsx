import { useRef, useState } from "react";
import { scalePoint } from "d3-scale";
import { line } from "d3-shape";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import "./u1-3-2-intuition.css";
import { scrollRegion } from "../scrollRegion.js";

const COL = { x0: 150, dx: 150, tail: 90 };
const ROW = { y0: 76, dy: 60, tail: 40 };
const R = 11; // node size; tag shape differs by row, not hue

// Tag shapes: circle, square, diamond (row index mod 3). The tag name is always printed beside the shape.
function Shape({ j, x, y, r, ...rest }) {
  const k = j % 3;
  if (k === 0) return <circle cx={x} cy={y} r={r} {...rest} />;
  if (k === 1) return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} {...rest} />;
  const d = r + 3;
  return <polygon points={`${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`} {...rest} />;
}

function TagIcon({ j }) {
  return (
    <svg className="u132s-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <Shape j={j} x={8} y={8} r={5} className="u132s-icon-shape" />
    </svg>
  );
}

/** See-it figure for 1.3.2: the trellis table (every cell prints its score) and the same trellis drawn with back-pointers. */
export default function See132({ step = 0, values, animate = true }) {
  const { s, delta, back, path, last, T, nTags: N, bestProb } = values;
  const tags = s.tags;
  const words = s.words;

  const tableBox = useRef(null);
  const pictureBox = useRef(null);
  const tableOver = useOverflow(tableBox, T);
  const pictureOver = useOverflow(pictureBox, T);

  // Newest column fades in on a forward step only; Back shows the earlier state at once.
  const [prev, setPrev] = useState(step);
  const [forward, setForward] = useState(false);
  if (prev !== step) {
    setPrev(step);
    setForward(step > prev);
  }
  const motion = animate && forward;

  const filled = Math.min(step, T); // columns whose scores are shown
  const computing = step >= 1 && step <= T ? filled - 1 : -1; // column being filled now
  const showBest = step >= T + 1;
  const showPath = step >= T + 2;
  const onPath = (t, j) => showPath && path[t] === j;
  const isBest = (t, j) => showBest && t === T - 1 && j === last;
  const live = (t, j) => t < filled && delta[t][j] > 0;
  const fresh = (t) => motion && t === computing;

  const cols = scalePoint().domain(words.map((_, t) => t)).range([COL.x0, COL.x0 + (T - 1) * COL.dx]);
  const rows = scalePoint().domain(tags.map((_, j) => j)).range([ROW.y0, ROW.y0 + (N - 1) * ROW.dy]);
  const W = COL.x0 + (T - 1) * COL.dx + COL.tail;
  const H = ROW.y0 + (N - 1) * ROW.dy + ROW.tail;

  // Kept back-pointer of each live cell, drawn from its earlier tag; stops short of both shapes.
  const edges = [];
  for (let t = 1; t < filled; t++) {
    for (let j = 0; j < N; j++) {
      if (delta[t][j] > 0) edges.push({ t, j, i: back[t - 1][j] });
    }
  }
  const seg = line();
  const trim = 17;
  const edgePath = ({ t, j, i }) => {
    const [ax, ay, bx, by] = [cols(t - 1), rows(i), cols(t), rows(j)];
    const len = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
    return seg([
      [ax + ux * trim, ay + uy * trim],
      [bx - ux * trim, by - uy * trim],
    ]);
  };
  const onEdge = (e) => onPath(e.t, e.j) && path[e.t - 1] === e.i;

  const sub = (t, j) => (delta[t][j] === 0 ? "no path" : t === 0 ? "start" : `from ${s.from[t][j]}`);
  const mark = (t, j) => (isBest(t, j) ? "best" : onPath(t, j) ? "on path" : null);

  return (
    <div className="u132s" role="group" aria-label={`Viterbi trellis for ${s.sentence}`} data-animate={motion || undefined}>
      <div
        ref={pictureBox}
        className="u132-scroll"
        {...scrollRegion(pictureOver, "Trellis picture")}
      >
        <svg className="u132s-picture" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: `${W}px` }} aria-hidden="true" focusable="false">
          {tags.map((tag, j) => (
            <g key={tag}>
              <Shape j={j} x={26} y={rows(j)} r={R - 3} className="u132s-node is-live" />
              <text className="u132s-tag" x={46} y={rows(j) + 5}>
                {tag}
              </text>
            </g>
          ))}
          {words.map((w, t) => (
            <text key={w} className="u132s-word" data-now={t === computing || undefined} x={cols(t)} y={26} textAnchor="middle">
              {t === computing ? `${w} (now)` : w}
            </text>
          ))}
          {edges
            .filter((e) => !onEdge(e))
            .map((e) => (
              <path key={`${e.t}-${e.j}`} className={`u132s-edge${fresh(e.t) ? " is-new" : ""}`} d={edgePath(e)} />
            ))}
          {edges
            .filter(onEdge)
            .map((e) => (
              <path key={`${e.t}-${e.j}`} className="u132s-edge is-path is-new" d={edgePath(e)} />
            ))}
          {words.map((w, t) =>
            tags.map((tag, j) => {
              const x = cols(t);
              const y = rows(j);
              const state = t >= filled ? "empty" : live(t, j) ? "live" : "dead";
              return (
                <g key={`${w}-${tag}`} className={fresh(t) ? "is-new" : undefined}>
                  {isBest(t, j) || onPath(t, j) ? <Shape j={j} x={x} y={y} r={R + 6} className="u132s-ring" /> : null}
                  <Shape j={j} x={x} y={y} r={R} className={`u132s-node is-${state}`} />
                  {t < filled ? (
                    <text className="u132s-val" x={x} y={y + R + 17} textAnchor="middle">
                      {fmt(delta[t][j])}
                    </text>
                  ) : null}
                </g>
              );
            }),
          )}
        </svg>
      </div>

      <div
        ref={tableBox}
        className="u132-scroll"
        {...scrollRegion(tableOver, "Trellis table")}
      >
        <table className="u132s-table">
          <caption>{`Trellis for ${s.sentence}: best score of a chain ending in each tag at each word, and where it came from`}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Tag</span>
              </th>
              {words.map((w, t) => (
                <th key={w} scope="col" aria-current={t === computing ? "step" : undefined}>
                  {w}
                  {t === computing ? <span className="u132-mark">now</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tags.map((tag, j) => (
              <tr key={tag}>
                <th scope="row">
                  <TagIcon j={j} />
                  {tag}
                </th>
                {words.map((w, t) => {
                  const m = mark(t, j);
                  return (
                    <td key={w} data-state={isBest(t, j) ? "best" : onPath(t, j) ? "path" : undefined} className={fresh(t) ? "is-new" : undefined}>
                      {t < filled ? (
                        <>
                          <span className="u132s-num">{fmt(delta[t][j])}</span>
                          <span className="u132s-from">{sub(t, j)}</span>
                          {m ? <span className="u132-mark">{m}</span> : null}
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">not filled yet</span>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showBest ? (
        <p className="u132s-note">
          Best last tag: {s.last}, score {fmt(bestProb)}.{showPath ? ` Chain: ${s.tagLine}.` : ""}
        </p>
      ) : null}
    </div>
  );
}
