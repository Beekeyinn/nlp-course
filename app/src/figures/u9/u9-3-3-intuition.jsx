import { useRef, useState } from "react";
import { pooledRate } from "../../../../js/core/safety.js";
import { clampInt } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import "./u9-3-3-intuition.css";
import { cap, trim4 as plain } from "../../subjects/u9-shared.js";


// Rates of one set of helpful counts, all from core.
function rates(types, counts) {
  return pooledRate(types.map((t, i) => ({ k: counts[i], n: t.total })));
}

/** Intuition for 9.3.3: helpful counts per task type set each rate, the pooled rate and the mean of the rates. */
export default function Intuition933({ values }) {
  const types = values.byType;
  const start = types.map((t) => t.helpful);
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start); // live region copy: held while a pointer drags
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (i) => (v) => {
    const next = now.current.map((x, j) => (j === i ? v : x));
    now.current = next;
    setAt(next);
    if (!pa.hold()) setHeard(next);
  };

  const cur = rates(types, at);
  const say = rates(types, heard);
  const bars = [
    ...types.map((t, i) => ({ label: `${cap(t.name)} rate`, value: cur.byGroup[i], text: plain(cur.byGroup[i]) })),
    { label: "Overall rate, counts pooled", value: cur.overall, text: plain(cur.overall), mark: "overall" },
    { label: "Mean of the two rates", value: cur.meanOfRates, text: plain(cur.meanOfRates) },
  ];
  const speak = `${types.map((t, i) => `${cap(t.name)}: ${heard[i]} of ${t.total} helpful, rate ${plain(say.byGroup[i])}`).join(". ")}. Overall rate ${plain(say.overall)}. Mean of the two rates ${plain(say.meanOfRates)}.`;

  return (
    <div className="u933" ref={pa.ref} role="group" aria-label="Helpful rate per task type, the overall rate and the mean of the two rates">
      {types.map((t, i) => (
        <NumberSlider
          key={t.name}
          label={`Helpful ${t.name} answers, of ${t.total}`}
          name={`Helpful ${t.name} answers`}
          value={at[i]}
          onChange={apply(i)}
          min={0}
          max={t.total}
          step={1}
          whole
          onStep
          snap={(v) => clampInt(v, 0, t.total)}
          big={Math.max(1, Math.round(t.total / 10))}
          hint={i === types.length - 1 ? "Drag, type a whole number, or use arrow keys. Shift with an arrow moves further." : undefined}
        />
      ))}
      <ValueBars groups={[{ bars }]} max={1} label="Helpful rate of each task type, the overall rate and the mean of the two rates, on a scale from 0 to 1" animate />
      <p className="u933-hint">The task types and the counts are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak}
      </p>
    </div>
  );
}
