import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { revealX } from "../Flow.jsx";
import { MathPanel } from "../MathPanel.jsx";
import { useOverflow } from "../useOverflow.js";
import { useScrollEnd } from "../useScrollEnd.js";
import { fitScale, useWidth } from "../useFit.js";
import { useReduced } from "../useReduced.js";
import "../figures.css";
import "./layers.css";

// Layered-network drawing for See it: neurons in columns, a weight on every edge, live numbers in each neuron.
// Pure geometry (netLayout) is exported so tests need no DOM.

export const NODE_W = 168;
const NODE_MIN_H = 64;
const GAP_X = 120; // room for the weight labels between two columns
const V_GAP = 28;
const HEAD = 24; // layer title row
const PAD = 8;
const CHROME = 14; // box padding, border, slack
const LABEL_LH = 19;
const LINE_H = 16;
const BODY_GAP = 4;
const LABEL_T = 0.32; // weight label sits this far along its edge, so crossing edges never share a spot
const DOT_BACK = 16; // dot rests this far before the arrow tip
const num = (v) => Math.round(v * 100) / 100;
const NONE = [];

/** Whole numbers plain, others 4 dp: the site number rule for a computed value. */
export const cell = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
/** Parameters (weights, biases) print as typed: 0.5, -0.25. */
export const raw = (x) => String(x);
/** One-hot row of length n with a 1 at index i. */
export const oneHotRow = (n, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0));

const lineText = (l) => (typeof l === "string" ? l : l.t);
const lineAt = (l) => (typeof l === "string" ? 0 : (l.at ?? 0));

/** Boxes, edge shapes and canvas size. layers [{id,title,neurons:[{id,name,lines}]}], links [{id,source,target,w}]. */
export function netLayout(layers, links = NONE) {
  const maxLines = Math.max(0, ...layers.flatMap((l) => l.neurons.map((n) => n.lines?.length ?? 0)));
  const h = Math.max(NODE_MIN_H, CHROME + LABEL_LH + (maxLines ? BODY_GAP + maxLines * LINE_H : 0));
  const tallest = Math.max(1, ...layers.map((l) => l.neurons.length));
  const colH = tallest * h + (tallest - 1) * V_GAP;
  const byId = new Map();
  const heads = layers.map((l, li) => {
    const x = PAD + li * (NODE_W + GAP_X);
    const own = l.neurons.length * h + (l.neurons.length - 1) * V_GAP;
    const y0 = PAD + HEAD + (colH - own) / 2;
    l.neurons.forEach((n, k) => byId.set(n.id, { x, y: y0 + k * (h + V_GAP), w: NODE_W, h }));
    return { id: l.id, title: l.title, x, y: PAD, w: NODE_W };
  });
  const shapes = links.map((e) => {
    const s = byId.get(e.source);
    const t = byId.get(e.target);
    if (!s || !t) throw new Error(`LayerNet link "${e.id}": unknown neuron "${s ? e.target : e.source}"`);
    const sx = s.x + s.w;
    const sy = s.y + s.h / 2;
    const tx = t.x;
    const ty = t.y + t.h / 2;
    const len = Math.hypot(tx - sx, ty - sy) || 1;
    return {
      sx,
      sy,
      tx,
      ty,
      ex: tx - ((tx - sx) / len) * DOT_BACK,
      ey: ty - ((ty - sy) / len) * DOT_BACK,
      mx: sx + (tx - sx) * LABEL_T,
      my: sy + (ty - sy) * LABEL_T,
    };
  });
  return {
    byId,
    heads,
    shapes,
    width: PAD * 2 + layers.length * NODE_W + (layers.length - 1) * GAP_X,
    height: PAD * 2 + HEAD + colH,
  };
}

/** One neuron. A button when it has maths, else a plain box. Label first in the name (WCAG 2.5.3). */
function Neuron({ n, rect, state, active, lines, onOpen }) {
  const common = {
    className: "flow-box",
    "data-node": n.id,
    "data-state": state,
    "aria-current": active ? "step" : undefined,
  };
  const inner = (
    <>
      <span className="flow-label">{n.name}</span>
      {lines.length ? (
        <span className="flow-body">
          {lines.map((l, i) => (
            <span key={i} className="flow-line">
              {l}
            </span>
          ))}
        </span>
      ) : null}
      {state === "done" ? (
        <>
          <span className="flow-done" aria-hidden="true">
            ✓
          </span>
          <span className="sr-only"> (done)</span>
        </>
      ) : null}
    </>
  );
  return (
    <div className="layernet-node" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      {n.math ? (
        <button type="button" aria-haspopup="dialog" {...common} onClick={(e) => onOpen(e.currentTarget)}>
          {inner}
        </button>
      ) : (
        <div {...common}>{inner}</div>
      )}
    </div>
  );
}

// neuron {id,name,lines:[str|{t,at}],reachedAt?,math?}: line shows from step `at`; state active|done|idle. link {id,source,target,w}.
export function LayerNet({ layers, links = NONE, activeIds = NONE, step = 0, animate = true, label }) {
  const uid = useId().replace(/:/g, "");
  const scroller = useRef(null);
  const returnTo = useRef(null);
  const [openId, setOpenId] = useState(null);
  const [prev, setPrev] = useState(step);
  const [forward, setForward] = useState(false);
  if (prev !== step) {
    setPrev(step);
    setForward(step > prev);
  }
  const reduced = useReduced();
  const reducedNow = useRef(reduced);
  reducedNow.current = reduced;

  const active = useMemo(() => new Set(activeIds), [activeIds]);
  const geo = useMemo(() => netLayout(layers, links), [layers, links]);
  const neurons = useMemo(() => layers.flatMap((l) => l.neurons), [layers]);
  const openNeuron = openId === null ? undefined : neurons.find((n) => n.id === openId);
  const isOpen = openNeuron !== undefined;

  const openFor = useCallback((n, el) => {
    returnTo.current = el;
    setOpenId(n.id);
  }, []);
  const close = useCallback(() => setOpenId(null), []);
  useEffect(() => {
    if (!isOpen && returnTo.current) {
      returnTo.current.focus();
      returnTo.current = null;
    }
  }, [isOpen]);

  const avail = useWidth(scroller); // columns cannot wrap: scale to the card; under FIT_MIN keep natural size and scroll
  const scale = fitScale(geo.width, avail);
  const over = useOverflow(scroller, `${geo.width}x${geo.height}x${scale}`);
  const atEnd = useScrollEnd(scroller, over);
  const cueId = `${uid}-cue`;

  // Lit part of the diagram stays in view inside the scroller.
  const xs = [];
  for (const id of active) {
    const b = geo.byId.get(id);
    if (b) xs.push(b.x, b.x + b.w);
  }
  links.forEach((e, i) => {
    if (active.has(e.id)) xs.push(geo.shapes[i].sx, geo.shapes[i].tx);
  });
  const litLo = xs.length ? Math.min(...xs) * scale : null;
  const litHi = xs.length ? Math.max(...xs) * scale : null;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!over || !el || litLo === null) return;
    revealX(el, litLo, litHi, reducedNow.current ? "auto" : "smooth");
  }, [over, step, litLo, litHi]);
  const onFocus = (e) => {
    const b = geo.byId.get(e.target.closest?.("[data-node]")?.dataset.node);
    if (b && scroller.current) revealX(scroller.current, b.x * scale, (b.x + b.w) * scale, reducedNow.current ? "auto" : "smooth");
  };

  const nameOf = (id) => neurons.find((n) => n.id === id).name;
  const anyMath = neurons.some((n) => n.math);
  const move = animate && forward;

  return (
    <div className="flow layernet" role="group" aria-label={label}>
      {/* Edge fade (css) sits on this wrapper, outside the scroller. */}
      <div className="flow-viewport" data-more={over && !atEnd ? "" : undefined}>
        {over ? (
          <p id={cueId} className="flow-hint flow-cue">
            The diagram scrolls sideways.
          </p>
        ) : null}
        <div
          ref={scroller}
          className="flow-scroll"
          onFocus={onFocus}
          {...(over ? { tabIndex: 0, role: "group", "aria-label": "Diagram (scrolls sideways)", "aria-describedby": cueId, "data-over": "" } : {})}
        >
          <div className="flow-fit" style={{ width: Math.ceil(geo.width * scale), height: Math.ceil(geo.height * scale) }}>
            <div className="flow-canvas" style={{ width: geo.width, height: geo.height, ...(scale < 1 ? { transform: `scale(${scale})` } : null) }}>
              {geo.heads.map((hd) => (
                <span key={hd.id} className="layernet-head" style={{ left: hd.x, top: hd.y, width: hd.w }}>
                  {hd.title}
                </span>
              ))}
              {layers.flatMap((l) =>
                l.neurons.map((n) => {
                  const isActive = active.has(n.id);
                  let state = "idle";
                  if (isActive) state = "active";
                  else if (n.reachedAt !== undefined && step >= n.reachedAt) state = "done";
                  const lines = (n.lines ?? NONE).filter((x) => lineAt(x) <= step).map(lineText);
                  return <Neuron key={n.id} n={n} rect={geo.byId.get(n.id)} state={state} active={isActive} lines={lines} onOpen={(el) => openFor(n, el)} />;
                }),
              )}
              {/* Visual layer only; the sr-only list below carries the same facts. */}
              <div className="flow-overlay" aria-hidden="true">
                <svg width={geo.width} height={geo.height}>
                  <defs>
                    {["", "on"].map((k) => (
                      <marker key={k} id={`${uid}-a${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto">
                        <path d="M0 0L10 5L0 10z" className={k ? "flow-arrow flow-arrow-on" : "flow-arrow"} />
                      </marker>
                    ))}
                  </defs>
                  {links.map((e, i) => {
                    const g = geo.shapes[i];
                    const on = active.has(e.id);
                    return (
                      <line
                        key={e.id}
                        className="flow-edge"
                        data-active={on || undefined}
                        x1={num(g.sx)}
                        y1={num(g.sy)}
                        x2={num(g.tx)}
                        y2={num(g.ty)}
                        markerEnd={`url(#${uid}-a${on ? "on" : ""})`}
                      />
                    );
                  })}
                </svg>
                {links.map((e, i) =>
                  e.w === undefined ? null : (
                    <span key={`w-${e.id}`} className="layernet-w" data-active={active.has(e.id) || undefined} style={{ left: geo.shapes[i].mx, top: geo.shapes[i].my }}>
                      {e.w}
                    </span>
                  ),
                )}
                {links
                  .map((e, i) => ({ e, g: geo.shapes[i] }))
                  .filter(({ e }) => active.has(e.id))
                  .map(({ e, g }) => (
                    <span
                      key={`d-${e.id}-${step}`}
                      className={move ? "flow-dot flow-dot-move" : "flow-dot"}
                      style={{ left: g.ex, top: g.ey, "--dx": `${g.sx - g.ex}px`, "--dy": `${g.sy - g.ey}px` }}
                    />
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {anyMath ? <p className="flow-hint">Select a neuron to see its maths.</p> : null}
      <ul className="sr-only" aria-label="Connections">
        {links.map((e) => (
          <li key={e.id}>
            {nameOf(e.source)} to {nameOf(e.target)}
            {e.w === undefined ? "" : `: ${e.w}`}
          </li>
        ))}
      </ul>
      <MathPanel open={isOpen} title={openNeuron?.math?.title ?? ""} onClose={close}>
        {openNeuron?.math?.content}
      </MathPanel>
    </div>
  );
}
