import { useId, useMemo, useRef, useState } from "react";
import { ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useOverflow } from "./useOverflow.js";
import { useScrollEnd } from "./useScrollEnd.js";
import { fits, fitScale, useWidth } from "./useFit.js";
import { edgeShape, hopPath, hopsOf, MAP_PITCH, spreadArrivals, wrapBands } from "./flowGeometry.js";
import { fixRole, interaction } from "./Flow.jsx";
import "./figures.css";

const BOX_W = 184;
const BOX_H = 76;
const PAD = 8; // room for focus ring so the canvas clip never cuts it
const NO_NODES = [];
const NO_EDGES = []; // edges are drawn below, not by xyflow (no handle measuring)
const PRO = { hideAttribution: true }; // licence notice lives in THIRD-PARTY-LICENSES.md

/** One subject: a real link. Name = visible text (WCAG 2.5.3), label first. */
function LinkBox({ data }) {
  const { label, sub, href, current } = data;
  return (
    <a className="flow-box net-node" href={href} aria-current={current ? "page" : undefined}>
      <span className="flow-label">{label}</span>
      {sub ? (
        <>
          {" "}
          <span className="flow-sub">{sub}</span>
        </>
      ) : null}
    </a>
  );
}

const nodeTypes = { link: LinkBox };

/** Edge in canvas px. Next column: right-middle to left-middle. Same column: bottom-centre to top-centre. off: arrowhead steps along its side. */
function geometry(e, byId, off = 0) {
  const s = byId.get(e.source);
  const t = byId.get(e.target);
  if (t.x < s.x + s.w) {
    const down = t.y >= s.y;
    return { x1: s.x + s.w / 2, y1: down ? s.y + s.h : s.y, x2: t.x + t.w / 2 + off, y2: down ? t.y : t.y + t.h };
  }
  return { x1: s.x + s.w, y1: s.y + s.h / 2, x2: t.x, y2: t.y + t.h / 2 + off };
}

const straightPts = (g) => [{ x: g.x1, y: g.y1 }, { x: g.x2, y: g.y2 }];

// Arrowheads that share one side of one box are spread (wrap edges hold their own spot): one offset per edge.
function landOffsets(edges, byId) {
  return spreadArrivals(
    edges.map((e) => {
      const [s, t] = [byId.get(e.source), byId.get(e.target)];
      const wrap = e.route === "wrap";
      const side = wrap ? { t: "top", b: "bottom", l: "left" }[e.land] : t.x < s.x + s.w ? (t.y >= s.y ? "top" : "bottom") : "left";
      const across = side === "top" || side === "bottom";
      return { key: `${e.target}|${side}`, order: across ? s.x + s.w / 2 : s.y + s.h / 2, fixed: wrap ? (e.land === "l" ? e.dy : e.dx) ?? 0 : undefined };
    }),
  );
}

/** Nodes grouped by column (same x), left to right: one stage per column. Order inside a column is kept, so DOM order = tab order. */
function stagesOf(nodes) {
  const byX = new Map();
  for (const n of nodes) byX.set(n.position.x, [...(byX.get(n.position.x) ?? []), n]);
  return [...byX.entries()].sort(([a], [b]) => a - b).map(([, list]) => list);
}

// Nodes in reading order (= tab order), each a link to node.href. currentId gets aria-current="page".
// Positions from caller, >= 0. Pan/zoom/drag off. Too wide: scale (FIT_MIN or more), else short bands, else a stage list (no sideways scroll).
export function Network({ nodes = NO_NODES, edges = NO_EDGES, currentId, label }) {
  const uid = useId().replace(/:/g, "");
  const scroller = useRef(null);
  const [manual, setManual] = useState(null); // the learner's own open or close of the list; null = follow the layout
  const avail = useWidth(scroller);
  // Wider than the column and no scale of FIT_MIN fits: cut between columns into bands (same rule as Flow); else the list below.
  const fit = useMemo(() => {
    const sized = nodes.map((n) => ({ ...n, width: n.width ?? BOX_W, height: n.height ?? BOX_H }));
    return wrapBands(sized, edges, [], avail, MAP_PITCH) ?? { nodes: sized, edges };
  }, [nodes, edges, avail]);

  const box = useMemo(() => {
    const byId = new Map();
    for (const n of fit.nodes) {
      byId.set(n.id, { x: n.position.x + PAD, y: n.position.y + PAD, w: n.width, h: n.height });
    }
    let w = 0;
    let h = 0;
    for (const b of byId.values()) {
      w = Math.max(w, b.x + b.w);
      h = Math.max(h, b.y + b.h);
    }
    // Return edges (wrap) swing past the boxes: the canvas must hold them.
    const paths = new Map();
    for (const e of fit.edges) {
      if (e.route !== "wrap" || !byId.has(e.source) || !byId.has(e.target)) continue;
      const g = edgeShape(e, byId);
      paths.set(e.id, g);
      w = Math.max(w, g.bbox.maxX);
      h = Math.max(h, g.bbox.maxY);
    }
    return { byId, paths, width: w + PAD, height: h + PAD };
  }, [fit]);

  // Authoring error: surfaces in the enclosing boundary.
  for (const e of edges) {
    for (const id of [e.source, e.target]) {
      if (!box.byId.has(id)) throw new Error(`Network edge "${e.id}": unknown node "${id}"`);
    }
  }

  const rfNodes = useMemo(
    () =>
      nodes.map((n) => {
        const b = box.byId.get(n.id);
        return {
          id: n.id,
          type: "link",
          position: { x: b.x, y: b.y },
          width: b.w,
          height: b.h,
          draggable: false,
          selectable: false,
          connectable: false,
          focusable: false, // the anchor inside is the tab stop, not the wrapper
          data: { label: n.label, sub: n.sub, href: n.href, current: n.id === currentId },
        };
      }),
    [nodes, box, currentId],
  );

  const scale = fitScale(box.width, avail);
  // No band cut and no scale of FIT_MIN or more fits: the diagram would scroll, so show one row per stage instead.
  const asList = !fits(box.width, avail);
  const stages = useMemo(() => stagesOf(nodes), [nodes]);
  const over = useOverflow(scroller, `${box.width}x${box.height}x${scale}x${asList}`);
  const atEnd = useScrollEnd(scroller, over);
  const scrolls = over && !asList;
  const cueId = `${uid}-cue`;
  const listOpen = manual ?? asList;

  if (nodes.length === 0) return <p>This map has no subjects yet.</p>;

  const labelOf = (id) => nodes.find((n) => n.id === id).label;
  const off = landOffsets(fit.edges, box.byId);
  const shapes = fit.edges.map((e, i) => ({ e, g: e.route === "wrap" ? box.paths.get(e.id) : geometry(e, box.byId, off[i]) }));
  // A horizontal run hops over the line it crosses, so a crossing never reads as a junction.
  const hops = hopsOf(shapes.map(({ e, g }) => (e.route === "wrap" ? g.pts : straightPts(g))));

  return (
    <div className="flow network" role="group" aria-label={label}>
      {/* The scroller stays mounted in list mode: it is what useWidth measures, so a wider window brings the diagram back. */}
      <div className="flow-viewport" data-more={scrolls && !atEnd ? "" : undefined}>
        {scrolls ? (
          <p id={cueId} className="flow-hint flow-cue">
            The map scrolls sideways.
          </p>
        ) : null}
        <div
          ref={scroller}
          className="flow-scroll"
          {...(scrolls ? { tabIndex: 0, role: "group", "aria-label": "Concept map (scrolls sideways)", "aria-describedby": cueId, "data-over": "" } : {})}
        >
          {asList ? (
            <ol className="net-stages" aria-label={`${label}, one row per stage`}>
              {stages.map((list) => (
                <li key={list[0].id} className="net-stage">
                  {list.map((n) => (
                    <LinkBox key={n.id} data={{ label: n.label, sub: n.sub, href: n.href, current: n.id === currentId }} />
                  ))}
                </li>
              ))}
            </ol>
          ) : (
            <div className="flow-fit" style={{ width: Math.ceil(box.width * scale), height: Math.ceil(box.height * scale) }}>
              <div className="flow-canvas" style={{ width: box.width, height: box.height, ...(scale < 1 ? { transform: `scale(${scale})` } : null) }}>
                <ReactFlow ref={fixRole} nodes={rfNodes} edges={NO_EDGES} nodeTypes={nodeTypes} proOptions={PRO} {...interaction} />
                {/* Visual layer only; the "Show as list" disclosure carries the same facts. */}
                <div className="flow-overlay" aria-hidden="true">
                  <svg width={box.width} height={box.height}>
                    <defs>
                      <marker
                        id={`${uid}-a`}
                        viewBox="0 0 10 10"
                        refX="9"
                        refY="5"
                        markerUnits="userSpaceOnUse"
                        markerWidth="10"
                        markerHeight="10"
                        orient="auto"
                      >
                        <path d="M0 0L10 5L0 10z" className="flow-arrow" />
                      </marker>
                    </defs>
                    {shapes.map(({ e, g }, i) => {
                      if (e.route === "wrap") return <path key={e.id} className="flow-edge" d={hopPath(g.pts, hops[i])} markerEnd={`url(#${uid}-a)`} />;
                      // Straight edge hops too: a path only when it crosses something, else the plain line.
                      return hops[i].size > 0 ? (
                        <path key={e.id} className="flow-edge" d={hopPath(straightPts(g), hops[i])} markerEnd={`url(#${uid}-a)`} />
                      ) : (
                        <line key={e.id} className="flow-edge" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} markerEnd={`url(#${uid}-a)`} />
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {asList ? (
        <p className="flow-hint">Too wide to draw at this width: each row is one stage, first to last.{edges.length > 0 ? " The relations are listed below." : ""}</p>
      ) : null}
      {edges.length > 0 ? (
        // open follows the layout until the learner toggles it: a toggle fired by that follow (open already equals listOpen) is not a choice.
        <details className="net-list" open={listOpen} onToggle={(ev) => ev.currentTarget.open !== listOpen && setManual(ev.currentTarget.open)}>
          <summary>{asList ? "Concepts and relations" : "Show as list"}</summary>
          <ul>
            {edges.map((e) => (
              <li key={e.id}>
                {labelOf(e.source)} {e.relation ?? "feeds"} {labelOf(e.target)}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
