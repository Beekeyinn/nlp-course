import { useRef, useState } from "react";
import { modelParams } from "../../../../js/core/lm.js";
import { fmt } from "../../../../js/ui/format.js";
import { clampInt, clampTo, groupCount } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u5-1-1-intuition.css";

const LAYERS = { min: 1, max: 48, big: 6 }; // Shift + arrow steps
const WIDTH = { min: 64, max: 2048, step: 64, big: 256 };
// Legal widths: the box and slider share this grid.
const WIDTHS = Array.from({ length: (WIDTH.max - WIDTH.min) / WIDTH.step + 1 }, (_, i) => WIDTH.min + i * WIDTH.step);
const snapWidth = (n) => clampTo(Math.round(n / WIDTH.step) * WIDTH.step, WIDTH.min, WIDTH.max);
const pct = (part, whole) => fmt((100 * part) / whole, 2);

// Counts from the core: per-layer numbers times the layers, plus the embedding table. fixed = { vocab, ratio }, both from values.
function count({ layers, width }, { vocab, ratio }) {
  const m = modelParams({ kind: "encoder", layers, dModel: width, dff: ratio * width, vocab });
  return { attn: layers * m.attn, ff: layers * m.ff, emb: m.emb, total: m.total };
}

const PARTS = [
  { key: "attn", name: "Attention" },
  { key: "ff", name: "Feed-forward" },
  { key: "emb", name: "Embedding table" },
];

const speak = (at, fixed) => {
  const m = count(at, fixed);
  const part = PARTS.map((p) => `${p.name} ${groupCount(m[p.key])}, ${pct(m[p.key], m.total)} percent`).join(". ");
  return `${at.layers} layers of width ${at.width}. ${part}. Total ${groupCount(m.total)}.`;
};

/** Intuition figure for 5.1.1: layers and width in, the model's size split into attention, feed-forward and embedding numbers out. */
export default function Intuition511({ values }) {
  // No fallback data: a missing value throws to FigureBoundary.
  const { vocab, layers, dModel, dff } = values;
  if (![vocab, layers, dModel, dff].every(Number.isInteger)) throw new Error("5.1.1 intuition: values.vocab, layers, dModel and dff must be integers");
  const fixed = { vocab, ratio: dff / dModel }; // feed-forward width = ratio x model width
  const start = { layers: clampInt(layers, LAYERS.min, LAYERS.max), width: snapWidth(dModel) };
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start); // values the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const scroller = useRef(null);
  const over = useOverflow(scroller, 0);

  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const apply = (key) => (v) => {
    now.current = { ...now.current, [key]: v };
    setAt(now.current);
    if (!pa.hold()) setHeard(now.current);
  };

  const m = count(at, fixed);
  return (
    <div className="u511" ref={pa.ref} role="group" aria-label="Model size by layers and width">
      <div className="u511-controls">
        <NumberSlider label="Layers" name="Layers" value={at.layers} onChange={apply("layers")} min={LAYERS.min} max={LAYERS.max} big={LAYERS.big} whole snap={(n) => clampInt(n, LAYERS.min, LAYERS.max)} />
        <NumberSlider label="Model width" name="Model width" value={at.width} onChange={apply("width")} min={WIDTH.min} max={WIDTH.max} step={WIDTH.step} onStep big={WIDTH.big} whole snap={snapWidth} partial={(t) => WIDTHS.some((w) => String(w).startsWith(t.trim()))} />
      </div>
      <p className="u511-note">
        The vocabulary stays at {groupCount(vocab)} tokens, and the feed-forward width is {fixed.ratio} times the model width.
      </p>

      <div className="u511-bar" aria-hidden="true">
        {PARTS.map((p) => (
          <span key={p.key} className={`u511-seg u511-seg-${p.key}`} style={{ width: `${(100 * m[p.key]) / m.total}%` }} />
        ))}
      </div>

      <div ref={scroller} className="u511-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": "Numbers per part (scrolls sideways)" } : {})}>
        <table className="u511-table">
          <caption>Numbers in each part, and each part's share of the total (shares rounded to two decimals)</caption>
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Numbers</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {PARTS.map((p) => (
              <tr key={p.key}>
                <th scope="row">
                  <span className={`u511-swatch u511-seg-${p.key}`} aria-hidden="true" />
                  {p.name}
                </th>
                <td>{groupCount(m[p.key])}</td>
                <td>{pct(m[p.key], m.total)}%</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>{groupCount(m.total)}</td>
              <td>{pct(m.total, m.total)}%</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="u511-hint">
        Drag a slider or type a number. Shift with an arrow key moves by {LAYERS.big} layers or {WIDTH.big} of width.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, fixed)}
      </p>
    </div>
  );
}
