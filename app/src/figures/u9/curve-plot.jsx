import "./curve-plot.css";

// CurvePlot: one SVG plot, up to two series. Static; no Play.
// Series 0 solid in --ink; series 1 dashed in --ink-muted. Names printed at the line end.
// Bad props throw: FigureBoundary shows it.
const isText = (s) => typeof s === "string" && s.trim() !== "";
const isNum = (n) => typeof n === "number" && Number.isFinite(n);
const EPS = 1e-9;

// ponytail: W ~ card width at 320px, so SVG text stays near its token size; css caps width to limit upscale.
const W = 280;
const H = 190;
const PAD = { l: 40, r: 10, t: 16, b: 40 };
const CH = 6.4; // text width per character, user units (measured 6.1, plus margin)

function checkAxis(a, name, at) {
  if (a === null || typeof a !== "object") throw new Error(`${at}: ${name} must be { label, min, max }`);
  if (!isText(a.label)) throw new Error(`${at}: ${name}.label must be a non-empty string`);
  if (a.format !== undefined && typeof a.format !== "function") throw new Error(`${at}: ${name}.format must be a function from number to text`);
  if (!isNum(a.min) || !isNum(a.max) || !(a.min < a.max)) throw new Error(`${at}: ${name}.min must be a number below ${name}.max, got ${String(a.min)} and ${String(a.max)}`);
}
const within = (v, a) => v >= a.min - EPS * Math.abs(a.min) - EPS && v <= a.max + EPS * Math.abs(a.max) + EPS;

function check({ series, marks, x, y, label }) {
  const at = "CurvePlot";
  if (!isText(label)) throw new Error(`${at}: label is required (names the figure for assistive tech)`);
  checkAxis(x, "x", at);
  checkAxis(y, "y", at);
  if (!Array.isArray(series) || series.length < 1 || series.length > 2) throw new Error(`${at}: series must hold 1 or 2 series (two strokes: solid and dashed)`);
  const names = new Set();
  series.forEach((s, i) => {
    const p = `${at}: series[${i}]`;
    if (s === null || typeof s !== "object") throw new Error(`${p} must be an object`);
    if (!isText(s.name)) throw new Error(`${p}.name must be a non-empty string`);
    if (names.has(s.name)) throw new Error(`${p}.name "${s.name}" repeats another series`);
    names.add(s.name);
    if (s.dash !== undefined && typeof s.dash !== "boolean") throw new Error(`${p}.dash must be true or false`);
    if (!Array.isArray(s.points) || s.points.length < 2) throw new Error(`${p}.points must hold at least 2 [x, y] pairs`);
    s.points.forEach((pt, k) => {
      if (!Array.isArray(pt) || pt.length !== 2 || !isNum(pt[0]) || !isNum(pt[1])) throw new Error(`${p}.points[${k}] must be [x, y], both finite numbers`);
      if (!within(pt[0], x)) throw new Error(`${p}.points[${k}] x ${pt[0]} is outside ${x.min} to ${x.max}`);
      if (!within(pt[1], y)) throw new Error(`${p}.points[${k}] y ${pt[1]} is outside ${y.min} to ${y.max}`);
    });
  });
  if (series.length === 2 && dashed(series[0], 0) === dashed(series[1], 1)) throw new Error(`${at}: the two series need different strokes, one dashed and one solid`);
  if (marks !== undefined && !Array.isArray(marks)) throw new Error(`${at}: marks must be an array`);
  (marks ?? []).forEach((m, i) => {
    const p = `${at}: marks[${i}]`;
    if (m === null || typeof m !== "object") throw new Error(`${p} must be an object`);
    if (!names.has(m.series)) throw new Error(`${p}.series "${String(m.series)}" is not a series name`);
    if (!isNum(m.x) || !isNum(m.y)) throw new Error(`${p}.x and .y must be finite numbers`);
    if (!within(m.x, x) || !within(m.y, y)) throw new Error(`${p} (${m.x}, ${m.y}) is outside the axes`);
    if (!isText(m.text)) throw new Error(`${p}.text must be the printed value, a non-empty string`);
  });
}

// Default: first series solid, second dashed.
const dashed = (s, i) => (typeof s.dash === "boolean" ? s.dash : i > 0);

export const PLOT_BOTTOM = H - PAD.b; // x axis line, user units
const boxOf = (x, y, text, anchor) => ({ x0: anchor === "end" ? x - text.length * CH : x, x1: anchor === "end" ? x : x + text.length * CH, y0: y - 11, y1: y + 3 });
const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Pure label layout in user units: where each series name and mark text sits, with its box. No DOM. */
export function labelLayout({ series, marks = [], x, y }) {
  const pw = W - PAD.l - PAD.r;
  const ph = H - PAD.t - PAD.b;
  const px = (v) => PAD.l + ((v - x.min) / (x.max - x.min)) * pw;
  const py = (v) => PAD.t + ph - ((v - y.min) / (y.max - y.min)) * ph;
  const endY = series.map((s) => py(s.points[s.points.length - 1][1]));
  // Ends within 16 units: both names go above the lines, upper at -20, lower at -6. Else above; below only near the top.
  const nameDy = (i) => {
    if (series.length === 2 && Math.abs(endY[0] - endY[1]) < 16) {
      const lower = endY[i] > endY[1 - i] || (endY[i] === endY[1 - i] && i === 1);
      return lower ? -6 : -20;
    }
    return endY[i] < PAD.t + 10 ? 14 : -6;
  };
  const names = series.map((s, i) => {
    const nx = Math.max(px(s.points[s.points.length - 1][0]), PAD.l + s.name.length * CH);
    const ny = endY[i] + nameDy(i);
    return { x: nx, y: ny, anchor: "end", box: boxOf(nx, ny, s.name, "end") };
  });
  const placed = marks.map((m) => {
    const cx = px(m.x);
    const cy = py(m.y);
    const flip = cx + 6 + m.text.length * CH > W - 2;
    const dy = cy < PAD.t + 14 ? 14 : -8;
    const own = names[series.findIndex((s) => s.name === m.series)];
    // Try in order: default, left, above own name, below-left. First clear of names and above the axis wins.
    const tries = [
      { x: cx + (flip ? -6 : 6), y: cy + dy, anchor: flip ? "end" : "start" },
      { x: cx - 6, y: cy - 8, anchor: "end" },
      ...(own ? [{ x: own.x, y: own.y - 14, anchor: "end" }] : []),
      { x: cx - 6, y: cy + 16, anchor: "end" },
    ];
    const ok = (c) => !names.some((n) => hit(c.box, n.box)) && c.box.y1 <= PLOT_BOTTOM;
    const cands = tries.map((c) => ({ ...c, box: boxOf(c.x, c.y, m.text, c.anchor) }));
    const { box, ...t } = cands.find(ok) ?? cands[cands.length - 1];
    return { cx, cy, ...t, box };
  });
  return { px, py, endY, names, marks: placed };
}

export default function CurvePlot({ series, marks = [], x, y, label }) {
  check({ series, marks, x, y, label });
  const pw = W - PAD.l - PAD.r;
  const ph = H - PAD.t - PAD.b;
  const r1 = (n) => Math.round(n * 10) / 10;
  const fx = (v) => (x.format ?? String)(v);
  const fy = (v) => (y.format ?? String)(v);
  const byName = new Map(series.map((s, i) => [s.name, i]));
  const { px, py, names, marks: placed } = labelLayout({ series, marks, x, y });

  return (
    <figure className="cplot" role="group" aria-label={label}>
      <svg className="cplot-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <line className="cplot-axis" x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + ph} />
        <line className="cplot-axis" x1={PAD.l} y1={PAD.t + ph} x2={PAD.l + pw} y2={PAD.t + ph} />
        <text className="cplot-tick" x={PAD.l - 4} y={PAD.t + ph} textAnchor="end">{fy(y.min)}</text>
        <text className="cplot-tick" x={PAD.l - 4} y={PAD.t + 8} textAnchor="end">{fy(y.max)}</text>
        <text className="cplot-tick" x={PAD.l} y={PAD.t + ph + 12} textAnchor="start">{fx(x.min)}</text>
        <text className="cplot-tick" x={PAD.l + pw} y={PAD.t + ph + 12} textAnchor="end">{fx(x.max)}</text>
        <text className="cplot-axname" x={PAD.l + pw / 2} y={H - 6} textAnchor="middle">{x.label}</text>
        <text className="cplot-axname" transform={`translate(10 ${PAD.t + ph / 2}) rotate(-90)`} textAnchor="middle">{y.label}</text>
        {series.map((s, i) => (
          <g key={s.name} data-series={i} data-dash={dashed(s, i) ? "" : undefined}>
            <polyline className="cplot-line" points={s.points.map(([a, b]) => `${r1(px(a))},${r1(py(b))}`).join(" ")} />
            <text className="cplot-name" x={names[i].x} y={names[i].y} textAnchor="end">{s.name}</text>
          </g>
        ))}
        {marks.map((m, i) => {
          const si = byName.get(m.series);
          const { cx, cy, x: tx, y: ty, anchor } = placed[i];
          return (
            <g key={i} className="cplot-mark" data-series={si}>
              {si === 0 ? <circle cx={cx} cy={cy} r="3.5" /> : <rect x={cx - 3.5} y={cy - 3.5} width="7" height="7" />}
              <text x={tx} y={ty} textAnchor={anchor}>{m.text}</text>
            </g>
          );
        })}
      </svg>
      {/* Spoken form: axes, series and their end values, then every mark once. */}
      <p className="sr-only">
        {`${y.label} against ${x.label}. ${x.label} runs from ${fx(x.min)} to ${fx(x.max)}; ${y.label} from ${fy(y.min)} to ${fy(y.max)}. `}
        {series
          .map((s, i) => {
            const [ex, ey] = s.points[s.points.length - 1];
            return `${s.name}, ${dashed(s, i) ? "dashed" : "solid"} line, ends at ${x.label} ${fx(ex)}, ${y.label} ${fy(ey)}.`;
          })
          .join(" ")}
      </p>
      {marks.length > 0 ? (
        <dl className="sr-only">
          {marks.map((m, i) => (
            <div key={i}>
              <dt>{`${m.series} at ${fx(m.x)}`}</dt>
              <dd>{m.text}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </figure>
  );
}
