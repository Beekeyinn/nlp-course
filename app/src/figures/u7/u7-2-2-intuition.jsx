import { useId, useRef, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { clampTo } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "./value-bars.jsx";
import "./u7-2-2-intuition.css";

const GRID = 100; // slider grid: hundredths
const BIG = 0.1; // Shift + arrow step
const W = 300; // svg units
const H = 240;
const PAD = 20;
const MARK = 6;

/** Target accuracy slider -> gap and retention bars. */
function Target({ values }) {
  const { slider, targets, src, f, a, s } = values;
  const lo = Math.round(slider.lo * GRID);
  const at = (acc) => Math.round(acc * GRID) - lo;
  const snap = (v) => clampTo(Math.round(v * GRID) / GRID, slider.lo, slider.hi);
  const start = snap(values.target.accuracy);
  const [acc, setAcc] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: speak on release.
  const apply = (v) => {
    now.current = v;
    setAcc(v);
    if (!pa.hold()) setHeard(v);
  };
  const cur = targets[at(acc)];
  const curA = a.targets[at(acc)];
  const curF = f.targets[at(acc)];
  const sayA = a.targets[at(heard)];
  const sayF = f.targets[at(heard)];
  return (
    <div className="u722" ref={pa.ref} role="group" aria-label="Accuracy in a target language after English fine-tuning, with gap and retention">
      <NumberSlider
        label="Target-language accuracy"
        name="Target-language accuracy"
        value={acc}
        onChange={apply}
        min={slider.lo}
        max={slider.hi}
        step={1 / GRID}
        onStep
        snap={snap}
        big={BIG}
        format={(v) => fmt(v, 2)}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further. The source accuracy stays fixed."
      />
      <ValueBars
        label="English and target accuracy, their gap, and the retention"
        max={1}
        groups={[
          {
            title: "Accuracy",
            bars: [
              { label: "English (source)", value: src, text: a.src, mark: "source" },
              { label: "Target language", value: cur.accuracy, text: curA.accuracy },
            ],
          },
          { title: "Retention", bars: [{ label: "Share of English kept", value: cur.retention, text: curF.retention }] },
        ]}
        bracket={{ from: 0, to: 1, text: curA.gap }}
      />
      <p className="u722-line">
        <code>{s.targetSums[at(acc)]}</code>
      </p>
      <p className="u722-hint">The accuracies are illustrative, not measured.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Target accuracy ${sayA.accuracy}, English ${a.src}. Gap ${sayA.gap}. Retention ${sayF.retention}.`}
      </p>
    </div>
  );
}

// Mark shape per language index: circle, square, triangle. Filled = positive, open = negative.
function Mark({ k, x, y, positive }) {
  const cls = `u722-mk${positive ? " is-fill" : ""}`;
  if (k === 0) return <circle className={cls} cx={x} cy={y} r={MARK} />;
  if (k === 1) return <rect className={cls} x={x - MARK} y={y - MARK} width={MARK * 2} height={MARK * 2} />;
  return <polygon className={cls} points={`${x},${y - MARK - 1} ${x + MARK + 1},${y + MARK} ${x - MARK - 1},${y + MARK}`} />;
}

/** Scatter of the toy vectors, the English-fitted line and the count on the right side. */
function Scatter({ values }) {
  const uid = useId();
  const { scatter: sc, s } = values;
  const [mask, setMask] = useState(2 ** sc.langs.length - 1);
  const toggle = (i) => setMask((m) => m ^ (1 << i));
  const shown = sc.points.map((p) => ({ ...p, k: sc.langs.indexOf(p.lang) })).filter((p) => (mask >> p.k) & 1);
  const m = sc.masks[mask];

  const V = sc.view;
  const X = (v) => PAD + ((v + V) / (2 * V)) * (W - 2 * PAD);
  const Y = (v) => H - PAD - ((v + V) / (2 * V)) * (H - 2 * PAD);
  // Line w.p + b = 0: foot point f, direction d. Ends clipped to the box below.
  const len = Math.hypot(sc.w[0], sc.w[1]);
  const u = [sc.w[0] / len, sc.w[1] / len];
  const f = [(-sc.b * u[0]) / len, (-sc.b * u[1]) / len];
  const d = [-u[1], u[0]];
  // Clip to the plot box [-V,V]^2 so the line ends inside the viewBox (ponytail: slab clip, t along d).
  let t0 = -Infinity;
  let t1 = Infinity;
  for (let k = 0; k < 2; k++) {
    if (d[k] === 0) continue;
    const a = (-V - f[k]) / d[k];
    const b = (V - f[k]) / d[k];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  if (!(t0 < t1)) t0 = t1 = 0;
  const A = [f[0] + d[0] * t0, f[1] + d[1] * t0];
  const B = [f[0] + d[0] * t1, f[1] + d[1] * t1];
  const plus = [f[0] + u[0] * V * 0.7, f[1] + u[1] * V * 0.7];
  const minus = [f[0] - u[0] * V * 0.7, f[1] - u[1] * V * 0.7];

  const said = m.total
    ? `Showing ${s.maskWords[mask]}. ${m.right} of ${m.total} vectors on the right side of the line.`
    : "No language shown. Tick a language to see its vectors.";
  return (
    <div className="u722" role="group" aria-label="Toy sentence vectors and the line fitted on English">
      <fieldset className="u722-pick">
        <legend className="u722-legend">Languages shown</legend>
        <div className="u722-opts">
          {sc.langs.map((lang, i) => (
            <label key={lang} className="u722-opt">
              <input type="checkbox" name={`${uid}-${lang}`} checked={Boolean((mask >> i) & 1)} onChange={() => toggle(i)} />
              {lang} <span className="u722-shape">{["circle", "square", "triangle"][i]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <svg className="u722-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <line className="u722-axis" x1={X(-V)} x2={X(V)} y1={Y(0)} y2={Y(0)} />
        <line className="u722-axis" x1={X(0)} x2={X(0)} y1={Y(-V)} y2={Y(V)} />
        <line className="u722-split" x1={X(A[0])} y1={Y(A[1])} x2={X(B[0])} y2={Y(B[1])} />
        <text className="u722-side" x={X(plus[0])} y={Y(plus[1])} textAnchor="middle" dominantBaseline="central">
          +
        </text>
        <text className="u722-side" x={X(minus[0])} y={Y(minus[1])} textAnchor="middle" dominantBaseline="central">
          −
        </text>
        {shown.map((p, i) => (
          <g key={i}>
            <Mark k={p.k} x={X(p.x)} y={Y(p.y)} positive={p.positive} />
            {p.right ? null : (
              <g className="u722-wrong">
                <line x1={X(p.x) - MARK - 3} y1={Y(p.y) - MARK - 3} x2={X(p.x) + MARK + 3} y2={Y(p.y) + MARK + 3} />
                <line x1={X(p.x) - MARK - 3} y1={Y(p.y) + MARK + 3} x2={X(p.x) + MARK + 3} y2={Y(p.y) - MARK - 3} />
              </g>
            )}
          </g>
        ))}
      </svg>
      <p className="u722-out">{m.total ? `Right side of the line: ${m.right} of ${m.total}` : "No language shown"}</p>
      <p className="u722-hint">
        Filled marks are positive sentences and open marks are negative. The line is <code>{s.lineText} = 0</code>, fitted on English; + marks its positive side. A cross marks a vector on the wrong side.
      </p>
      <ul className="sr-only" aria-label="Vectors shown">
        {shown.map((p, i) => (
          <li key={i}>{`${p.lang}, ${p.positive ? "positive" : "negative"} sentence, ${p.right ? "right side" : "wrong side"}`}</li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}

/** Intuition 7.2.2: target accuracy sets gap and retention; the line fitted on English splits the toy vectors. */
export default function Intuition722({ values }) {
  return (
    <div className="u722-stack">
      <Target values={values} />
      <Scatter values={values} />
    </div>
  );
}
