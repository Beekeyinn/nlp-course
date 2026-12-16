import { useId, useState } from "react";
import { scaleLinear } from "d3-scale";
import { seq2seqAttention } from "../../../../js/core/additive.js";
import { fmt } from "../../../../js/ui/format.js";
import "./u4-1-2-align.css";

const bar = scaleLinear().domain([0, 1]).range([0, 100]);
const KINDS = [
  { id: "additive", name: "Additive" },
  { id: "dot", name: "Dot product" },
  { id: "scaled", name: "Scaled dot product" },
];
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const vec = (v) => `[${v.map(show).join(", ")}]`;

/** Intuition figure part: one decoder step over three source states; pick the score and watch the weights and the context change. */
export default function Align412({ values }) {
  const uid = useId();
  const { s, H, addW } = values.s2s;
  const [kind, setKind] = useState("dot");
  const r = seq2seqAttention(s, H, kind, addW);
  const name = KINDS.find((k) => k.id === kind).name;

  return (
    <div className="u412a" role="group" aria-label="Attention over a source sentence">
      <fieldset className="u412a-pick">
        <legend className="u412a-legend">Alignment score</legend>
        <div className="u412a-opts">
          {KINDS.map((k) => (
            <label key={k.id} className="u412a-opt">
              <input type="radio" name={`${uid}-kind`} value={k.id} checked={kind === k.id} onChange={() => setKind(k.id)} />
              {k.name}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="u412a-line">
        <span className="u412a-tag u412a-tag-q">Decoder state</span> <code>{vec(s)}</code>
      </p>

      <ul className="u412a-rows">
        {H.map((h, j) => (
          <li key={j} className="u412a-row">
            <p className="u412a-line">
              <span className="u412a-tag u412a-tag-k">Source state {j + 1}</span> <code>{vec(h)}</code>
              <span className="u412a-e">alignment {fmt(r.scores[j])}</span>
            </p>
            <div className="u412a-weight">
              <span className="u412a-wlabel">Weight</span>
              <svg className="u412a-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u412a-track" x="0" y="0" width="100" height="8" />
                <rect className="u412a-fill" x="0" y="0" width={bar(r.weights[j])} height="8" />
              </svg>
              <span className="u412a-w">{fmt(r.weights[j])}</span>
            </div>
          </li>
        ))}
      </ul>

      <p className="u412a-out">
        <span className="u412a-tag u412a-tag-v">Context</span> the weights times the source states, added up: <code>{vec(r.context)}</code>
      </p>

      <p className="u412a-hint">Pick a score and read the three weights and the context vector.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${name} score. Weights ${r.weights.map((w) => fmt(w)).join(", ")}. Context vector ${vec(r.context)}.`}
      </p>
    </div>
  );
}
