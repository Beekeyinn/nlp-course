import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import "./u9-3-1-intuition.css";

const ARROW = { ArrowUp: 1, ArrowDown: -1 };
const range = (n) => Array.from({ length: n }, (_, i) => i);
const tokens = (n) => (n === 1 ? "1 token" : `${n} tokens`);

/** Slider over a list of allowed values; the number box takes listed values only. */
function Choice({ label, choices, value, onChange, unit }) {
  const last = choices.length - 1;
  const parse = (t) => {
    const s = t.trim();
    return /^\d+$/.test(s) && choices.includes(Number(s)) ? Number(s) : null;
  };
  // Up and down in the box walk the list: the native step lands between listed values.
  const boxKey = (e, v) => {
    const dir = ARROW[e.key];
    return dir === undefined ? undefined : choices[Math.min(last, Math.max(0, choices.indexOf(v) + dir))];
  };
  return (
    <NumberSlider
      label={label}
      name={label}
      rangeName={label}
      value={value}
      onChange={onChange}
      min={choices[0]}
      max={choices[last]}
      slider={{ min: 0, max: last, step: 1, value: choices.indexOf(value), from: (raw) => choices[Math.round(raw)] }}
      parse={parse}
      partial={(t) => choices.some((c) => String(c).startsWith(t.trim()))}
      boxKey={boxKey}
      valueText={`${value} ${unit}`}
      rule={`a listed size: ${choices.join(", ")}`}
    />
  );
}

/** Square image cut into rows x cols patches, drawn exactly; one patch is ringed. cut = false draws the bare image. */
export function PatchGrid({ rows, cols, cut = true, label }) {
  const lines = [];
  if (cut) {
    for (let i = 1; i < cols; i++) lines.push(`M${i} 0V${rows}`);
    for (let j = 1; j < rows; j++) lines.push(`M0 ${j}H${cols}`);
  }
  return (
    <svg className="u931-svg" viewBox={`0 0 ${cols} ${rows}`} style={{ aspectRatio: `${cols} / ${rows}` }} role="img" aria-label={label} focusable="false">
      {cut ? <path className="u931-line" d={lines.join("")} /> : null}
      {cut ? <rect className="u931-one" x="0" y="0" width="1" height="1" /> : null}
      <rect className="u931-edge" x="0" y="0" width={cols} height={rows} />
    </svg>
  );
}

/** Expert boxes: the first k print active, the rest idle. Word and border, never hue. */
export function Experts({ count, k, label }) {
  return (
    <ul className="u931-experts" role="list" aria-label={label}>
      {range(count).map((i) => (
        <li key={i} className="u931-expert" data-on={i < k ? "" : undefined}>
          <span>{`Expert ${i + 1}`}</span>
          <span className="u931-word">{i < k ? "active" : "idle"}</span>
        </li>
      ))}
    </ul>
  );
}

/** Image size, patch size and image count: the patch grid, the tokens per image and the tokens in all. */
function Patches({ values }) {
  const { grid } = values;
  const [si, setSi] = useState(grid.start.side);
  const [pi, setPi] = useState(grid.start.patch);
  const [images, setImages] = useState(grid.start.images);
  const now = useRef({ si, pi, images });
  const [heard, setHeard] = useState(now.current);
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag fires every frame; the live region speaks on release.
  const apply = (patch) => {
    now.current = { ...now.current, ...patch };
    if (patch.si !== undefined) setSi(patch.si);
    if (patch.pi !== undefined) setPi(patch.pi);
    if (patch.images !== undefined) setImages(patch.images);
    if (!pa.hold()) setHeard({ ...now.current });
  };

  const side = grid.sides[si];
  const patch = grid.patches[pi];
  const cell = grid.cells[si][pi];
  const total = cell.totals[images - 1];
  const speak = (s) => {
    const c = grid.cells[s.si][s.pi];
    return `Image ${grid.sides[s.si]} by ${grid.sides[s.si]}, patches ${grid.patches[s.pi]} by ${grid.patches[s.pi]}: ${c.perSide} by ${c.perSide} = ${tokens(c.count)} per image, ${tokens(c.totals[s.images - 1])} for ${s.images} ${s.images === 1 ? "image" : "images"}.`;
  };
  const bars = [
    { label: "One image", value: cell.count, text: String(cell.count) },
    { label: images === 1 ? "1 image" : `${images} images`, value: total, text: String(total) },
  ];

  return (
    <div className="u931" ref={pa.ref} role="group" aria-label="Cut an image into patches and count the tokens">
      <Choice
        label="Image side in pixels"
        choices={grid.sides}
        value={side}
        onChange={(v) => apply({ si: grid.sides.indexOf(v) })}
        unit="pixels"
      />
      <Choice
        label="Patch side in pixels"
        choices={grid.patches}
        value={patch}
        onChange={(v) => apply({ pi: grid.patches.indexOf(v) })}
        unit="pixels"
      />
      <NumberSlider
        label="Images"
        name="Images"
        rangeName="Images"
        value={images}
        onChange={(v) => apply({ images: v })}
        min={1}
        max={grid.maxImages}
        step={1}
        whole
        onStep
        hint="Drag, type a whole number, or use arrow keys."
      />
      <div className="u931-grid">
        <PatchGrid rows={cell.perSide} cols={cell.perSide} label={`A ${side} by ${side} image cut into ${cell.perSide} by ${cell.perSide} patches`} />
        <p className="u931-cap">The ringed square is one patch.</p>
      </div>
      <p className="u931-out">{`${cell.perSide} × ${cell.perSide} = ${tokens(cell.count)} per image`}</p>
      <ValueBars groups={[{ bars }]} max={grid.maxTotal} label="Tokens for one image and for all the images" animate />
      <p className="u931-hint">The image sizes, patch sizes and image counts are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard)}
      </p>
    </div>
  );
}

/** Top-k slider over a fixed set of experts: the boxes and the active fraction follow. */
function Routing({ values }) {
  const { experts } = values;
  const [k, setK] = useState(experts.start);
  const [heard, setHeard] = useState(experts.start);
  const now = useRef(experts.start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (v) => {
    now.current = v;
    setK(v);
    if (!pa.hold()) setHeard(v);
  };
  const stop = experts.stops[k - 1];
  const said = experts.stops[heard - 1];

  return (
    <div className="u931" ref={pa.ref} role="group" aria-label="Choose how many experts run for one token">
      <NumberSlider
        label="Experts chosen for each token"
        name="Experts chosen"
        rangeName="Experts chosen"
        value={k}
        onChange={apply}
        min={1}
        max={experts.count}
        step={1}
        whole
        onStep
        hint="Drag, type a whole number, or use arrow keys."
      />
      <Experts count={experts.count} k={k} label={`${experts.count} experts, ${k} active`} />
      <p className="u931-out">
        <code>{stop.text}</code>
      </p>
      <p className="u931-hint">The boxes show how many experts run, not which. The number of experts is illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${said.k} of ${experts.count} experts run: ${said.text}.`}
      </p>
    </div>
  );
}

/** Intuition figure for 9.3.1: cut an image into patches and count tokens; pick experts and read the active fraction. */
export default function Intuition931({ values }) {
  return (
    <div className="u931-stack">
      <Patches values={values} />
      <Routing values={values} />
    </div>
  );
}
