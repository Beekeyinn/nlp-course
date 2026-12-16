import { useId, useRef, useState } from "react";
import { scaleLinear, scaleLog } from "d3-scale";
import { line } from "d3-shape";
import { MathText } from "../../math/MathText.jsx";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u1-3-2-intuition.css";
import { clampInt, wholeIn as wholeInRange } from "../figureHelpers.js";
import { scrollRegion } from "../scrollRegion.js";

const MIN = 1;
const BIG_STEP = 3; // Shift + arrow
const W = 480;
const H = 270;
const M = { l: 64, r: 74, t: 18, b: 46 };
const TICK_GAP = 13; // y tick clears the T = 1 marker (6.5 radius + 1.5 half stroke) by 5

const group = (n) => n.toLocaleString("en-US");
const short = (n) => (n >= 1000 ? `${n / 1000}k` : String(n)); // axis ticks stay clear of the y title
const ratioText =(r) => r.toLocaleString("en-US", { maximumFractionDigits: 1 });

/** Intuition figure: pick the sentence length T, read N^T chains against T N^2 steps on one log chart. */
export default function Intuition132({ values }) {
  const uid = useId();
  const { nTags, tMax, costT, costPaths, costSteps } = values;
  const MAX = tMax;
  const clamp = (n) => clampInt(n, MIN, MAX);
  const wholeIn = (text) => wholeInRange(text, MIN, MAX);

  const start = clamp(values.T);
  const [len, setLen] = useState(start);
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror len
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const scroller = useRef(null);
  const over = useOverflow(scroller, MAX);

  // A drag changes len every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setLen(n);
    if (!pa.hold()) setHeard(n);
  };
  const onKeyDown = (e) => {
    const d = { ArrowRight: BIG_STEP, ArrowUp: BIG_STEP, ArrowLeft: -BIG_STEP, ArrowDown: -BIG_STEP }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(null);
    apply(clamp(len + d));
  };

  // Log axis: one decade per gridline, top decade above the largest count.
  const topPow = Math.ceil(Math.log10(Math.max(...costPaths, ...costSteps)));
  const x = scaleLinear().domain([MIN, MAX]).range([M.l, W - M.r]);
  const y = scaleLog().domain([1, 10 ** topPow]).range([H - M.b, M.t]);
  const decades = Array.from({ length: topPow + 1 }, (_, i) => 10 ** i);
  const pts = (ys) => costT.map((t, i) => ({ t, v: ys[i] }));
  const trace = line().x((d) => x(d.t)).y((d) => y(d.v));
  const paths = pts(costPaths);
  const stepsPts = pts(costSteps);

  // First length where brute force reaches Viterbi's count: the lines meet there.
  const meet = costT.find((_, i) => costPaths[i] >= costSteps[i]);
  const readout = (n) => {
    const p = costPaths[n - 1];
    const s = costSteps[n - 1];
    const verdict =
      p === s
        ? "Both counts are the same at this length."
        : p > s
          ? `The chain count is ${ratioText(p / s)} times the Viterbi step count.`
          : `The Viterbi count is the larger one here. The lines meet at T = ${meet}, then the chain count takes off.`;
    return `Sentence length T = ${n}, ${nTags} tags. Brute force: ${group(p)} chains. Viterbi: ${group(s)} steps. ${verdict}`;
  };

  const p = costPaths[len - 1];
  const s = costSteps[len - 1];
  const bad = draft !== null && draft.trim() !== "" && !wholeIn(draft); // empty = mid-edit, not an error

  // Value labels: the higher marker's label sits above-left (clear of both rising lines), the lower one's below-right.
  const left = x(len) > M.l + 70;
  const lab = (above) => (above ? { dy: -10, dx: left ? -10 : 10, textAnchor: left ? "end" : "start" } : { dy: 22, dx: 10, textAnchor: "start" });
  const pathsAbove = p >= s;

  return (
    <div className="u132" ref={pa.ref} role="group" aria-label="Brute-force chains against Viterbi steps">
      <div className="u132-controls">
        <label htmlFor={`${uid}-range`} className="u132-label">
          Sentence length <MathText text="$T$" />
        </label>
        <input
          id={`${uid}-range`}
          type="range"
          className="u132-range"
          aria-label="Sentence length T"
          min={MIN}
          max={MAX}
          step={1}
          value={len}
          onChange={(e) => {
            setDraft(null);
            apply(clamp(Number(e.target.value)));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u132-num"
          aria-label="Sentence length as a number"
          min={MIN}
          max={MAX}
          step={1}
          value={draft ?? String(len)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            if (wholeIn(text)) apply(Number(text));
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDraft(null)}
        />
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u132-error">
          Use a whole number from {MIN} to {MAX}. The figure keeps the last good value.
        </p>
      ) : null}

      <ul className="u132-legend" role="list">
        <li>
          <svg className="u132-swatch" viewBox="0 0 28 12" aria-hidden="true" focusable="false">
            <line className="u132-line-paths" x1="1" x2="27" y1="6" y2="6" />
            <circle className="u132-dot-paths" cx="14" cy="6" r="3.5" />
          </svg>
          <span>
            Brute force: <MathText text={`$N^T$`} /> chains (dashed, round markers)
          </span>
        </li>
        <li>
          <svg className="u132-swatch" viewBox="0 0 28 12" aria-hidden="true" focusable="false">
            <line className="u132-line-steps" x1="1" x2="27" y1="6" y2="6" />
            <rect className="u132-dot-steps" x="10.5" y="2.5" width="7" height="7" />
          </svg>
          <span>
            Viterbi: <MathText text={`$T N^2$`} /> steps (solid, square markers)
          </span>
        </li>
      </ul>

      <div
        ref={scroller}
        className="u132-scroll"
        {...scrollRegion(over, "Cost chart")}
      >
        <svg
          className="u132-chart"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Log-scale chart of chains and steps against sentence length 1 to ${MAX} for ${nTags} tags. The numbers are printed below.`}
        >
          {decades.map((d) => (
            <g key={d}>
              <line className="u132-grid" x1={M.l} x2={W - M.r} y1={y(d)} y2={y(d)} />
              <text className="u132-tick" x={M.l - TICK_GAP} y={y(d) + 4} textAnchor="end">
                {short(d)}
              </text>
            </g>
          ))}
          {costT.map((t) => (
            <text key={t} className="u132-tick" x={x(t)} y={H - M.b + 18} textAnchor="middle">
              {t}
            </text>
          ))}
          <text className="u132-axis" x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle">
            Sentence length T (words)
          </text>
          <text className="u132-axis" transform={`translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle">
            Count, log scale
          </text>

          <line className="u132-guide" x1={x(len)} x2={x(len)} y1={M.t} y2={H - M.b} />
          <path className="u132-line-paths" d={trace(paths)} />
          <path className="u132-line-steps" d={trace(stepsPts)} />
          {paths.map((d) => (
            <circle key={d.t} className="u132-dot-paths" cx={x(d.t)} cy={y(d.v)} r={d.t === len ? 6.5 : 3.5} data-on={d.t === len || undefined} />
          ))}
          {stepsPts.map((d) => {
            const r = d.t === len ? 6 : 3.5;
            return <rect key={d.t} className="u132-dot-steps" x={x(d.t) - r} y={y(d.v) - r} width={2 * r} height={2 * r} data-on={d.t === len || undefined} />;
          })}

          <text className="u132-end" x={x(MAX) + 12} y={y(costPaths[MAX - 1]) + 4}>
            chains
          </text>
          <text className="u132-end" x={x(MAX) + 12} y={y(costSteps[MAX - 1]) + 4}>
            Viterbi
          </text>
          <text className="u132-pick" x={x(len)} y={y(p)} {...lab(pathsAbove)}>
            {group(p)} chains
          </text>
          <text className="u132-pick" x={x(len)} y={y(s)} {...lab(!pathsAbove)}>
            {group(s)} steps
          </text>
        </svg>
      </div>

      <p className="u132-readout">{readout(len)}</p>

      <details className="u132-more">
        <summary className="disc">Show every length as a table</summary>
        <table className="u132-table">
          <caption>{`Chains and steps for ${nTags} tags`}</caption>
          <thead>
            <tr>
              <th scope="col">Words T</th>
              <th scope="col">Chains (brute force)</th>
              <th scope="col">Steps (Viterbi)</th>
            </tr>
          </thead>
          <tbody>
            {costT.map((t, i) => (
              <tr key={t} data-on={t === len || undefined}>
                <th scope="row">
                  {t}
                  {t === len ? <span className="u132-mark">chosen</span> : null}
                </th>
                <td>{group(costPaths[i])}</td>
                <td>{group(costSteps[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <p className="u132-hint">Drag the slider or type a length. Shift with an arrow key moves by {BIG_STEP}. Each gridline is ten times the one below it.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {readout(heard)}
      </p>
    </div>
  );
}
