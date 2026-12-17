import { Matrix } from "../Matrix.jsx";
import "./u8-1-3-intuition.css";

const PATH_MIX = 25; // percent ink on the traceback cells; Matrix lowers it if the label would fail 4.5:1
const BLANK = " "; // an unfilled cell keeps one line of height

/** See-it figure for 8.1.3: the LCS table of the worked pair, one row per step, then the traceback, ROUGE-L and BLEU-2. */
export default function See813({ step = 0, values }) {
  const { lcs, f } = values;
  const { m, n } = lcs;
  const last = m + 3; // steps: 0 setup, 1..m one row each, m+1 traceback, m+2 ROUGE-L, m+3 BLEU-2
  const at = Math.min(Math.max(step, 0), last);
  const filled = Math.min(at, m);
  const traced = at > m;
  const fresh = at === 0 ? null : at <= m ? [at, n] : [m, n];
  const onPath = new Set(traced ? lcs.path.map(([i, j]) => `${i},${j}`) : []);

  // One cell: start row and column of zeros always shown; other cells once their row is filled.
  const cell = (i, j) => {
    const shown = i === 0 || j === 0 || i <= filled;
    const isNew = fresh !== null && fresh[0] === i && fresh[1] === j;
    const path = onPath.has(`${i},${j}`);
    return (
      <span className="u813s-cell" data-new={isNew ? "" : undefined} data-path={path ? "" : undefined}>
        {shown ? lcs.table[i][j] : <><span aria-hidden="true">{BLANK}</span><span className="sr-only">empty</span></>}
        {isNew ? <span className="sr-only">, cell filled in this step</span> : null}
        {path ? <span className="sr-only">, on the traceback path</span> : null}
      </span>
    );
  };
  const row = (i) => ({
    label: i === 0 ? "start" : lcs.ref[i - 1],
    cells: Array.from({ length: n + 1 }, (_, j) => cell(i, j)),
    fills: Array.from({ length: n + 1 }, (_, j) => (onPath.has(`${i},${j}`) ? { concept: "ink", mix: PATH_MIX } : undefined)),
  });
  const rows = Array.from({ length: m + 1 }, (_, i) => row(i));

  // Values strip: every item is always laid out, so the figure keeps one height; items appear when their step is reached.
  const stats = [
    { name: "LCS length", value: lcs.length, from: m + 1 },
    { name: "ROUGE-L recall", value: f.short.l.recall, from: m + 2 },
    { name: "ROUGE-L precision", value: f.short.l.precision, from: m + 2 },
    { name: "ROUGE-L F1", value: f.short.l.f, from: m + 2 },
    { name: "BLEU-2", value: f.bleu.bleu2, from: m + 3 },
  ];

  return (
    <div className="u813s">
      <div className="u813s-grid">
        <Matrix caption="LCS table: reference words down the side, candidate words across the top" corner="Reference word" columns={["start", ...lcs.cand]} rows={rows} />
      </div>
      <p className="u813s-legend">Boxed number: the cell this step fills or reads. Underlined, grey cells: the traceback path.</p>
      <dl className="u813s-stats" aria-label="Scores for the pair">
        {stats.map((s) => {
          const on = at >= s.from;
          return (
            <div key={s.name} className="u813s-stat" data-on={on ? "" : undefined} aria-hidden={on ? undefined : "true"}>
              <dt>{s.name}</dt>
              <dd>{s.value}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
