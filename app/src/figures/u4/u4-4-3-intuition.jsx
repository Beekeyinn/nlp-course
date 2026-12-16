import { useId, useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Extra443 from "./u4-4-3-extra.jsx";
import "./u4-4-3-intuition.css";

const STOP = 1; // arrow on the slider: one doubling or halving of n
const BIG_STOPS = 3; // Shift + arrow, Page keys: three doublings
const BIG_STEP = 100; // Shift + arrow in the number box
const FALLBACK = 1; // structural minimum: n counts tokens, so 1 is the least that means anything

const num = (v) => (Number.isFinite(v) ? v : FALLBACK);
const group = (n) => n.toLocaleString("en-US");
const ratioText = (r) => group(Number(r.toFixed(2)));

/** Intuition figure: sequence length n moves the step, pair-score and operation counts; bars share one log scale. */
export default function Intuition443({ values }) {
  const uid = useId();
  const d = num(values?.d);
  const maxN = 2 * num(values?.nLong); // one doubling past the longest worked length
  const maxLog = Math.log2(maxN);
  // n counts tokens: whole, 1..maxN.
  const clamp = (v) => Math.min(maxN, Math.max(1, Math.round(v)));

  const start = clamp(num(values?.nShort));
  const [n, setN] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes n every frame; the live region only speaks once the pointer is released.
  const apply = (v) => {
    now.current = v;
    setN(v);
    if (!pa.hold()) setHeard(v);
  };

  // Slider keys: Home/End, arrows double or halve n. Number box: Shift + arrow moves by BIG_STEP. Return the new n, or undefined = not handled.
  const rangeKey = (e) => {
    if (e.key === "Home") return 1;
    if (e.key === "End") return maxN;
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[e.key];
    if (dir === undefined) return undefined;
    return clamp(n * 2 ** (dir * (e.shiftKey || e.key.startsWith("Page") ? BIG_STOPS : STOP)));
  };
  const boxKey = (e) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    return e.shiftKey && dir !== undefined ? clamp(n + dir * BIG_STEP) : undefined;
  };

  // Same log scale for every bar; +1 so a count of 1 still shows a sliver. Grid line at each power of ten.
  const topLog = Math.log10(maxN * maxN * d) + 1;
  const lenOf = (v) => (v <= 0 ? 0 : Math.min(100, ((Math.log10(v) + 1) / topLog) * 100));
  const grid = Array.from({ length: Math.floor(topLog) }, (_, i) => ((i + 1) / topLog) * 100);

  const rows = (k) => ({
    steps: [
      { id: "rec", label: "Recurrent", value: k },
      { id: "attn", label: "Attention", value: 1 },
    ],
    pairs: [{ id: "attn", label: "Attention", value: k * k }],
    ops: [
      { id: "attn", label: "Attention", value: k * k * d },
      { id: "rec", label: "Recurrent", value: k * d * d },
    ],
  });
  const verdict = (k) =>
    k === d
      ? "At this length both layers do the same number of operations."
      : k > d
        ? `Recurrence is cheaper: attention does ${ratioText(k / d)} times as many operations.`
        : `Attention is cheaper: recurrence does ${ratioText(d / k)} times as many operations.`;
  const speak = (k) => {
    const r = rows(k);
    return `Sequence length ${group(k)}. Sequential steps: recurrent ${group(r.steps[0].value)}, attention 1. Pair scores in attention: ${group(r.pairs[0].value)}. Operations: attention ${group(r.ops[0].value)}, recurrent ${group(r.ops[1].value)}. ${verdict(k)}`;
  };

  const cur = rows(n);
  const groups = [
    { id: "steps", title: "Sequential steps per layer", items: cur.steps },
    { id: "pairs", title: "Pair scores in attention", items: cur.pairs },
    { id: "ops", title: `Operations per layer at width ${group(d)}`, items: cur.ops },
  ];

  return (
    <div className="u443" ref={pa.ref} role="group" aria-label="Costs of recurrence and attention as the sequence grows">
      <div className="u443-controls">
        <NumberSlider
          label="Sequence length n"
          name="Sequence length n"
          rangeName="Sequence length n"
          value={n}
          onChange={apply}
          min={1}
          max={maxN}
          whole
          snap={clamp}
          slider={{ min: 0, max: maxLog, step: "any", value: Math.log2(n), from: (raw) => clamp(2 ** raw) }}
          valueText={`n = ${group(n)}`}
          rule={`a whole number from 1 to ${group(maxN)}`}
          rangeKey={rangeKey}
          boxKey={boxKey}
        />
      </div>

      {groups.map((g) => (
        <div key={g.id} role="group" aria-labelledby={`${uid}-${g.id}`} className="u443-group">
          <p id={`${uid}-${g.id}`} className="u443-title">
            {g.title}
          </p>
          <ul className="u443-rows">
            {g.items.map((it) => (
              <li key={it.id} className="u443-row">
                <span className="u443-key">{it.label}</span>
                <svg className="u443-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u443-track" x="0" y="0" width="100" height="8" />
                  {grid.map((x) => (
                    <line key={x} className="u443-grid" x1={x} x2={x} y1="0" y2="8" />
                  ))}
                  <rect className={it.id === "attn" ? "u443-fill-attn" : "u443-fill-rec"} x="0" y="0" width={lenOf(it.value)} height="8" />
                </svg>
                <span className="u443-val">{group(it.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <p className="u443-verdict">{verdict(n)}</p>
      <p className="u443-hint">
        Bars share one log scale: each grid line is ten times the one before. Drag the slider or type n. An arrow key on the slider doubles or halves n; Shift with an arrow changes n by a factor of {2 ** BIG_STOPS}.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard)}
      </p>

      <Extra443 n={n} values={values} />
    </div>
  );
}
