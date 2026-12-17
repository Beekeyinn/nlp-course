import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "./value-bars.jsx";
import "./u7-2-1-intuition.css";

const BIG = 0.5; // Shift + arrow step
const TENTHS = 10; // slider stops per 1
const tenth = (n) => Math.round(Math.min(1, Math.max(0, n)) * TENTHS) / TENTHS;

/** Intuition 7.2.1: the exponent sets how flat the sampling shares are. */
export default function Intuition721({ values }) {
  const { steps, names, sizes, a1 } = values;
  const start = tenth(a1);
  const [alpha, setAlpha] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: speak on release.
  const apply = (v) => {
    now.current = v;
    setAlpha(v);
    if (!pa.hold()) setHeard(v);
  };
  const at = (a) => values.n.steps[Math.round(a * TENTHS)].q;
  const small = sizes.length - 1;
  const labels = names.map((nm, i) => `${nm} (${values.n.sizes[i]})`);
  const raw = values.n.p;
  const cur = at(alpha);
  const say = at(heard);

  return (
    <div className="u721" ref={pa.ref} role="group" aria-label="Sampling shares of three languages for a chosen exponent">
      <NumberSlider
        label="Sampling exponent α"
        name="Exponent α"
        value={alpha}
        onChange={apply}
        min={0}
        max={1}
        step={1 / TENTHS}
        onStep
        snap={tenth}
        format={(v) => v.toFixed(1)}
        big={BIG}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <ValueBars
        label="Raw shares and flattened shares of three languages"
        max={1}
        groups={[
          {
            title: `Raw shares (α = ${values.n.a0})`,
            bars: labels.map((label, i) => ({ label, value: values.p[i], text: raw[i], mark: i === small ? "smallest" : undefined })),
          },
          {
            title: `Flattened shares (α = ${alpha.toFixed(1)})`,
            bars: labels.map((label, i) => ({ label, value: steps[Math.round(alpha * TENTHS)].q[i], text: cur[i], mark: i === small ? "smallest" : undefined })),
          },
        ]}
      />
      <p className="u721-hint">The language sizes {values.s.sizes} are illustrative.</p>
      <p className="u721-out">
        The smallest language gets {cur[small]} of the samples, against {raw[small]} raw.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Exponent ${heard.toFixed(1)}: ${names.map((nm, i) => `${nm} ${say[i]}`).join(", ")}.`}
      </p>
    </div>
  );
}
