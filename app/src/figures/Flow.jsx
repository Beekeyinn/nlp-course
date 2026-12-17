import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useOverflow } from "./useOverflow.js";
import { useScrollEnd } from "./useScrollEnd.js";
import { fitScale, useWidth } from "./useFit.js";
import { MathPanel } from "./MathPanel.jsx";
import { useReduced } from "./useReduced.js";
import { gridStrings, gridText, layout, wrapBands } from "./flowGeometry.js";
import "./figures.css";

export { BOX_H, BOX_W, boxSize } from "./flowGeometry.js";

const MARGIN = 16; // air kept around a revealed box
const NO_EDGES = []; // edges are drawn below, not by xyflow (no handle measuring)
const NO_GROUPS = [];
const NO_IDS = [];
const NO_NODES = [];
const PRO = { hideAttribution: true }; // licence notice lives in THIRD-PARTY-LICENSES.md

export const interaction = {
  panOnDrag: false,
  zoomOnScroll: false,
  zoomOnPinch: false,
  zoomOnDoubleClick: false,
  panOnScroll: false,
  preventScrolling: false,
  nodesDraggable: false,
  nodesConnectable: false,
  elementsSelectable: false,
  nodesFocusable: false,
  edgesFocusable: false,
  disableKeyboardA11y: true,
  deleteKeyCode: null,
  minZoom: 1,
  maxZoom: 1,
  defaultViewport: { x: 0, y: 0, zoom: 1 },
};

/** Lines and grid inside a box. Grid is drawn aria-hidden; sr-only text carries the same numbers. */
function Body({ data }) {
  const { lines, grid, hi, gridSr } = data;
  return (
    <span className="flow-body">
      {lines?.map((l, i) => (
        <span key={i} className="flow-line">
          {l}
        </span>
      ))}
      {grid?.length ? (
        <>
          <span className="flow-grid" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${grid[0].length}, auto)` }}>
            {grid.flatMap((row, r) =>
              row.map((cell, c) => {
                const on = hi && (hi.row === undefined || hi.row === r) && (hi.col === undefined || hi.col === c);
                return (
                  <span key={`${r}-${c}`} className="flow-cell" data-hi={on || undefined}>
                    {cell}
                  </span>
                );
              }),
            )}
          </span>
          <span className="sr-only">{gridSr}</span>
        </>
      ) : null}
    </span>
  );
}

/** One box: button when it has maths, plain box otherwise. Label first in the name (WCAG 2.5.3). */
function FlowBox({ data }) {
  const { id, label, sub, math, active, state, onOpen, showBody } = data;
  const common = {
    className: "flow-box",
    "data-node": id,
    "data-state": state,
    "aria-current": active ? "step" : undefined,
  };
  // Plain text by contract: maths belongs in the MathPanel content.
  const text = (
    <>
      <span className="flow-label">{label}</span>
      {sub ? (
        <>
          {" "}
          <span className="flow-sub">{sub}</span>
        </>
      ) : null}
      {showBody ? <Body data={data} /> : null}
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
  if (!math) return <div {...common}>{text}</div>;
  return (
    <button type="button" aria-haspopup="dialog" {...common} onClick={(e) => onOpen(e.currentTarget)}>
      {text}
    </button>
  );
}

const nodeTypes = { box: FlowBox };

// SeeIt names its Play button "Pause steps" while it plays: a step then arrives by itself, not by hand.
const playing = (fig) => [...(fig?.querySelectorAll(".seeit-controls button") ?? [])].some((b) => b.textContent === "Pause steps");

// xyflow hard-codes role="application" on its root, which swallows screen-reader browse keys.
export const fixRole = (el) => el?.setAttribute("role", "presentation");

/** Edge in words: loop and skip edges say so, never just "A to B". */
function edgeWords(e, labelOf) {
  const [a, b] = [labelOf(e.source), labelOf(e.target)];
  if (e.route === "loop") return `from ${a} back to ${b}`;
  if (e.route === "skip") return `${a} skips to ${b}`;
  return `${a} to ${b}`;
}

/** Scroll el sideways, only as far as needed, to show [left, right]; wider than the view: keep the right end. */
export function revealX(el, left, right, behavior) {
  const view = el.clientWidth;
  const max = el.scrollWidth - view;
  if (max <= 1) return;
  const cur = el.scrollLeft;
  const lo = left - MARGIN;
  const hi = right + MARGIN;
  let to = cur;
  if (hi - lo > view) to = hi - view;
  else if (lo < cur) to = lo;
  else if (hi > cur + view) to = hi - view;
  to = Math.min(Math.max(to, 0), max);
  if (Math.abs(to - cur) < 1) return;
  // Scroller only: scrollIntoView would move the page too.
  if (typeof el.scrollTo === "function") el.scrollTo({ left: to, behavior });
  else el.scrollLeft = to;
}

// Pipeline figure. nodes in reading order (= tab order); activeIds = lit node + edge ids; pan/zoom off; x >= 0.
// node: + lines[], grid[][] (+hi,digits,gridLabel), reachedAt (state idle|active|done), op/out, bodyOnReach.
// edge: + route straight|loop|skip|elbow (one bend, not dashed; wrap = wrapBands only), fromSide/toSide top|right|bottom|left, lift, slot (widest label over all steps). groups: [{id,label,nodeIds}].
// wrap={false}: never cut into bands; the one canonical shape scales to FIT_MIN, else scrolls (DESIGN 6.6, D42).
export function Flow({ nodes = NO_NODES, edges = NO_EDGES, groups = NO_GROUPS, activeIds = NO_IDS, step = 0, animate = true, wrap = true, label, onOpen }) {
  const uid = useId().replace(/:/g, "");
  const scroller = useRef(null);
  const returnTo = useRef(null);
  const [openId, setOpenId] = useState(null); // id, so panel content follows `nodes`

  // Dot moves only on a forward step; Back shows the earlier state at once (DESIGN 5).
  const [prev, setPrev] = useState(step);
  const [forward, setForward] = useState(false);
  if (prev !== step) {
    setPrev(step);
    setForward(step > prev);
  }

  const active = useMemo(() => new Set(activeIds), [activeIds]);

  // Column width, measured. null (no layout yet, jsdom) = natural size, nothing wraps or scales.
  const avail = useWidth(scroller);

  // Too wide for the column: scale (FIT_MIN or more) first, else short bands between columns; else it stays natural and scrolls.
  const fit = useMemo(() => (wrap ? wrapBands(nodes, edges, groups, avail) : null) ?? { nodes, edges }, [nodes, edges, groups, avail, wrap]);
  const wrapped = fit.nodes !== nodes; // stacked bands
  // Throws on an unknown node: authoring error surfaces in the enclosing boundary.
  const box = useMemo(() => layout(fit.nodes, fit.edges, groups), [fit, groups]);
  const scale = fitScale(box.width, avail);

  const openNode = openId === null ? undefined : nodes.find((n) => n.id === openId);
  const isOpen = openNode !== undefined;

  const openFor = useCallback(
    (node, el) => {
      returnTo.current = el;
      setOpenId(node.id);
      onOpen?.(node);
    },
    [onOpen],
  );
  const close = useCallback(() => setOpenId(null), []);

  // Runs after MathPanel's cleanup closed the dialog, so the box is no longer inert.
  useEffect(() => {
    if (!isOpen && returnTo.current) {
      returnTo.current.focus();
      returnTo.current = null;
    }
  }, [isOpen]);

  const rfNodes = useMemo(
    () =>
      nodes.map((n) => {
        const b = box.byId.get(n.id);
        const isActive = active.has(n.id);
        let state = n.state;
        if (state === undefined) {
          if (isActive) state = "active";
          else if (n.reachedAt !== undefined) state = step >= n.reachedAt ? "done" : "idle";
        }
        const reached = state === "active" || state === "done";
        const hasBody = Boolean(n.lines?.length || n.grid?.length);
        const swap = n.op !== undefined || n.out !== undefined;
        return {
          id: n.id,
          type: "box",
          position: { x: b.x, y: b.y },
          width: b.w,
          height: b.h,
          draggable: false,
          selectable: false,
          connectable: false,
          focusable: false,
          data: {
            label: n.label,
            sub: swap ? (reached ? n.out : n.op) : n.sub,
            math: n.math,
            active: isActive,
            state,
            id: n.id,
            showBody: hasBody && (!n.bodyOnReach || reached),
            lines: n.lines,
            grid: n.grid ? gridStrings(n) : undefined,
            hi: n.hi,
            gridSr: n.grid ? gridText(n) : undefined,
            onOpen: (el) => openFor(n, el),
          },
        };
      }),
    [nodes, box, active, step, openFor],
  );

  const over = useOverflow(scroller, `${box.width}x${box.height}x${scale}`);
  const atEnd = useScrollEnd(scroller, over);
  const cueId = `${uid}-cue`;
  const reduced = useReduced();
  const reducedNow = useRef(reduced);
  reducedNow.current = reduced;

  // Horizontal extent of what is lit now: active boxes plus both ends of active edges.
  const xs = [];
  for (const id of active) {
    const b = box.byId.get(id);
    if (b) xs.push(b.x, b.x + b.w);
  }
  fit.edges.forEach((e, i) => {
    if (!active.has(e.id)) return;
    const g = box.shapes[i];
    xs.push(g.sx, g.tx);
  });
  // Canvas px times scale = scroller px.
  const litLo = xs.length ? Math.min(...xs) * scale : null;
  const litHi = xs.length ? Math.max(...xs) * scale : null;

  // Step change: bring the lit part into view inside the scroller. Smooth unless reduced motion.
  // Numbers as deps: a re-render alone never undoes the learner's own scrolling.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!over || !el || litLo === null) return;
    revealX(el, litLo, litHi, reducedNow.current ? "auto" : "smooth");
  }, [over, step, litLo, litHi]);

  // Bands stack tall: revealX is sideways only, so the lit part can sit off screen.
  // Only on a hand-made step change (never under Play), only while the figure shows, and never
  // when it would push the Back/Next bar out of view. Span = lit boxes plus both ends of lit edges.
  const litIds = new Set();
  for (const id of active) if (box.byId.has(id)) litIds.add(id);
  for (const e of fit.edges) if (active.has(e.id)) litIds.add(e.source).add(e.target);
  const litKey = JSON.stringify([...litIds]); // a string: stable effect dep
  const seenStep = useRef(step);
  useLayoutEffect(() => {
    const moved = seenStep.current !== step;
    seenStep.current = step;
    const el = scroller.current;
    if (!moved || !wrapped || !el || typeof Element.prototype.scrollIntoView !== "function") return;
    const fig = el.closest(".seeit");
    if (playing(fig)) return;
    // Sticky bar (figures.css): the page ends at its top edge, and it never leaves view.
    const barEl = fig?.querySelector(".seeit-bar");
    const pinned = barEl ? getComputedStyle(barEl).position === "sticky" : false;
    const view = pinned ? Math.min(window.innerHeight, barEl.getBoundingClientRect().top) : window.innerHeight;
    const region = el.getBoundingClientRect();
    if (region.bottom <= 0 || region.top >= view) return;
    const ids = new Set(JSON.parse(litKey));
    const lit = [...el.querySelectorAll("[data-node]")].filter((b) => ids.has(b.dataset.node)).map((b) => ({ b, r: b.getBoundingClientRect() }));
    if (!lit.length) return;
    const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; // sticky bars
    const top = Math.min(...lit.map(({ r }) => r.top));
    const bottom = Math.max(...lit.map(({ r }) => r.bottom));
    if (bottom - top > view - clear) return; // span fills the screen: leave the page where the learner put it
    if (top >= clear && bottom <= view) return;
    const move = top < clear ? top - clear : bottom - view; // page scroll that shows the span
    const bar = fig?.querySelector(".seeit-controls")?.getBoundingClientRect();
    if (!pinned && bar && bar.top >= clear && bar.bottom <= view && (bar.top - move < clear || bar.bottom - move > view)) return;
    const far = lit.reduce((m, x) => ((move < 0 ? x.r.top < m.r.top : x.r.bottom > m.r.bottom) ? x : m));
    far.b.scrollIntoView({ block: "nearest", behavior: reducedNow.current ? "auto" : "smooth" });
  }, [step, wrapped, litKey]);

  // A focused box (Tab) is revealed too, with the same rule.
  const onFocus = (e) => {
    const b = box.byId.get(e.target.closest?.("[data-node]")?.dataset.node);
    if (b && scroller.current) revealX(scroller.current, b.x * scale, (b.x + b.w) * scale, reducedNow.current ? "auto" : "smooth");
  };
  const labelOf = (id) => nodes.find((n) => n.id === id).label;
  const anyMath = nodes.some((n) => n.math);
  const shapes = fit.edges.map((e, i) => ({ e, g: box.shapes[i] }));
  // Lit edges paint last: a grey edge never covers a lit stub or arrowhead on a shared trunk.
  const paint = [...shapes.filter(({ e }) => !active.has(e.id)), ...shapes.filter(({ e }) => active.has(e.id))];

  return (
    <div className="flow" role="group" aria-label={label}>
      {/* Cue above the canvas, top right: seen before the scrollbar is. Edge fade (css) sits on this wrapper, outside the scroller. */}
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
          <div className="flow-fit" style={{ width: Math.ceil(box.width * scale), height: Math.ceil(box.height * scale) }}>
            <div className="flow-canvas" style={{ width: box.width, height: box.height, ...(scale < 1 ? { transform: `scale(${scale})` } : null) }}>
              {box.rects.length > 0 ? (
                <div className="flow-groups" aria-hidden="true">
                  {/* One frame per band a group touches; the badge rides the first. */}
                  {box.rects.map((r) => (
                    <div key={r.key} className="flow-group" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
                      {r.first ? <span className="flow-group-badge" data-corner={r.corner}>
                          {r.label}
                        </span> : null}
                    </div>
                  ))}
                </div>
              ) : null}
              <ReactFlow ref={fixRole} nodes={rfNodes} edges={NO_EDGES} nodeTypes={nodeTypes} proOptions={PRO} {...interaction} />
              {/* Visual layer only; the sr-only list below carries the same facts. */}
              <div className="flow-overlay" aria-hidden="true">
                <svg width={box.width} height={box.height}>
                  <defs>
                    {["", "on"].map((k) => (
                      <marker
                        key={k}
                        id={`${uid}-a${k}`}
                        viewBox="0 0 10 10"
                        refX="9"
                        refY="5"
                        markerUnits="userSpaceOnUse"
                        markerWidth="10"
                        markerHeight="10"
                        orient="auto"
                      >
                        <path d="M0 0L10 5L0 10z" className={k ? "flow-arrow flow-arrow-on" : "flow-arrow"} />
                      </marker>
                    ))}
                  </defs>
                  {paint.map(({ e, g }) => {
                    const on = active.has(e.id);
                    const shared = {
                      className: "flow-edge",
                      "data-edge": e.id, // lit edges paint last, so DOM order is not edge order: read the id
                      "data-active": on || undefined,
                      // A skip cut by a band stays dashed (route is "wrap" then).
                      "data-route": e.dashed ? "skip" : e.route && e.route !== "straight" ? e.route : undefined,
                      markerEnd: `url(#${uid}-a${on ? "on" : ""})`,
                    };
                    return g.kind === "path" ? (
                      <path key={e.id} d={g.d} {...shared} />
                    ) : (
                      <line key={e.id} x1={g.sx} y1={g.sy} x2={g.tx} y2={g.ty} {...shared} />
                    );
                  })}
                </svg>
                {shapes.map(({ e, g }) =>
                  e.packet ? (
                    <span
                      key={`l-${e.id}`}
                      className="flow-packet"
                      data-active={active.has(e.id) || undefined}
                      data-side={g.side}
                      style={{ left: g.mx, top: g.my }}
                    >
                      {e.packet}
                    </span>
                  ) : null,
                )}
                {shapes
                  .filter(({ e }) => active.has(e.id))
                  .map(({ e, g }) => {
                    const move = animate && forward;
                    return g.kind === "path" ? (
                      // Curved edge: CSS offset-path carries the dot along the path; without support it rests at the tip.
                      <span
                        key={`d-${e.id}-${step}`}
                        className={move ? "flow-dot flow-dot-path flow-dot-move" : "flow-dot flow-dot-path"}
                        style={{ "--lx": `${g.ex}px`, "--ly": `${g.ey}px`, "--op": `path("${g.d}")`, "--rest": `${g.rest}px` }}
                      />
                    ) : (
                      <span
                        key={`d-${e.id}-${step}`}
                        className={move ? "flow-dot flow-dot-move" : "flow-dot"}
                        style={{
                          left: g.ex,
                          top: g.ey,
                          "--dx": `${g.sx - g.ex}px`,
                          "--dy": `${g.sy - g.ey}px`,
                        }}
                      />
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
      {anyMath ? <p className="flow-hint">Select a box to see its maths.</p> : null}
      <ul className="sr-only" aria-label="Data flow">
        {edges.map((e) => (
          <li key={e.id}>
            {edgeWords(e, labelOf)}
            {e.packet ? `: ${e.packet}` : ""}
          </li>
        ))}
        {groups.map((g) => (
          <li key={`g-${g.id}`}>
            {g.label}: {g.nodeIds.map(labelOf).join(", ")}
          </li>
        ))}
      </ul>
      <MathPanel open={isOpen} title={openNode?.math?.title ?? ""} onClose={close}>
        {openNode?.math?.content}
      </MathPanel>
    </div>
  );
}
