import { useId, useState } from "react";
import TokenMatch from "./token-match.jsx";
import ValueBars from "./value-bars.jsx";
import "./u7-1-2-intuition.css";

/** Part 1: pick a start and an end token, see the span sum or "not allowed". */
function Span({ values }) {
  const uid = useId();
  const { tokens, best, grid, n, s } = values;
  const [from, setFrom] = useState(best.i);
  const [to, setTo] = useState(best.j);
  const cell = grid[from][to];
  const legal = cell !== null;
  const span = tokens.slice(from, to + 1).join(" ");
  const isBest = from === best.i && to === best.j;
  const say = legal
    ? `Span ${span}: start ${n.starts[from]} plus end ${n.ends[to]} is ${n.grid[from][to]}. ${isBest ? "This is the best legal span." : `The best legal sum is ${n.best.score}.`}`
    : `Not allowed: the start ${tokens[from]} is after the end ${tokens[to]}.`;

  const group = (name, legend, pick, set, scores) => (
    <fieldset className="u712-pick">
      <legend className="u712-legend">{legend}</legend>
      <div className="u712-opts">
        {tokens.map((t, i) => (
          <label key={i} className="u712-opt">
            <input type="radio" name={`${uid}-${name}`} value={i} checked={pick === i} onChange={() => set(i)} />
            {t} <span className="u712-score">{scores[i]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="u712" role="group" aria-label="Pick the start and the end of an answer span">
      {group("start", "Start token and its start score", from, setFrom, n.starts)}
      {group("end", "End token and its end score", to, setTo, n.ends)}
      {legal ? (
        <>
          <p className="u712-line">
            Span <code>{span}</code>: start {n.starts[from]} + end {n.ends[to]} = <code>{n.grid[from][to]}</code>
          </p>
          <ValueBars label="Span score against the best legal sum" max={best.score} groups={[{ bars: [{ label: "Score", value: cell, text: n.grid[from][to] }] }]} />
          <p className="u712-out">{isBest ? "This is the best legal span." : `The best legal sum is ${n.best.score}, for ${s.bestSpan}.`}</p>
        </>
      ) : (
        <p className="u712-out" data-state="no">
          Not allowed: the start {tokens[from]} comes after the end {tokens[to]}.
        </p>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say}
      </p>
    </div>
  );
}

/** Part 2: toggle words of a prediction, see the overlap with the gold answer and the scores. */
function Guess({ values }) {
  const uid = useId();
  const { guess } = values;
  const [on, setOn] = useState(guess.start);
  const mask = on.reduce((m, v, k) => m + (v ? 2 ** k : 0), 0);
  const row = guess.table[mask];
  const m = row.match;
  const say = `Prediction ${row.pred || "empty"}: ${m.common} shared of ${m.predLen} predicted and ${m.goldLen} gold words. Precision ${values.n.guess.table[mask].match.precision}, recall ${values.n.guess.table[mask].match.recall}, F1 ${values.n.guess.table[mask].match.f1}, exact match ${m.em}.`;
  return (
    <div className="u712" role="group" aria-label="Build a predicted answer and mark it against the gold answer">
      <fieldset className="u712-pick">
        <legend className="u712-legend">Words in the prediction</legend>
        <div className="u712-opts">
          {guess.words.map((w, k) => (
            <label key={w} className="u712-opt">
              <input type="checkbox" name={`${uid}-${k}`} checked={on[k]} onChange={() => setOn((cur) => cur.map((v, j) => (j === k ? !v : v)))} />
              {w}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="u712-line">
        Prediction <code>{row.pred || "(no words)"}</code> against gold <code>{guess.gold}</code>
      </p>
      <TokenMatch
        label="Overlap of the prediction and the gold answer"
        rows={[
          { role: "prediction", tokens: row.tokens },
          { role: "gold", tokens: values.s.goldNorm.split(" ") },
        ]}
        matches={row.matches}
        counts={{ matched: m.common, top: m.predLen, bottom: m.goldLen }}
        ratios={[
          { label: "Precision", value: m.predLen === 0 ? "0 (no words)" : m.precision },
          { label: "Recall", value: m.recall },
          { label: "F1", value: m.f1 },
          { label: "Exact match", value: m.em },
        ]}
        matchLabel="Shared words"
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say}
      </p>
    </div>
  );
}

/** Intuition figure for 7.1.2: how a span is chosen, then how a guess is marked. */
export default function Intuition712({ values }) {
  return (
    <div className="u712-stack">
      <Span values={values} />
      <Guess values={values} />
    </div>
  );
}
