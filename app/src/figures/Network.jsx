import { useId, useMemo, useRef } from "react";
import { ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useOverflow } from "./useOverflow.js";
import { fixRole, interaction } from "./Flow.jsx";
import "./figures.css";

const BOX_W = 184;
const BOX_H = 76;
const PAD = 8; // room for focus ring so the canvas clip never cuts it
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

/** Edge in canvas px. Next column: right-middle to left-middle. Same column: bottom-centre to top-centre. */
function geometry(e, byId) {
  const s = byId.get(e.source);
  const t = byId.get(e.target);
  if (t.x < s.x + s.w) {
    const down = t.y >= s.y;
    return { x1: s.x + s.w / 2, y1: down ? s.y + s.h : s.y, x2: t.x + t.w / 2, y2: down ? t.y : t.y + t.h };
  }
  return { x1: s.x + s.w, y1: s.y + s.h / 2, x2: t.x, y2: t.y + t.h / 2 };
}

// Nodes in reading order (= tab order), each a link to node.href. currentId gets aria-current="page".
// Positions from caller, >= 0. Pan/zoom/drag off; wide map scrolls in a named region.
export function Network({ nodes = [], edges = [], currentId, label }) {
  const uid = useId().replace(/:/g, "");
  const scroller = useRef(null);

  const box = useMemo(() => {
    const byId = new Map();
    for (const n of nodes) {
      byId.set(n.id, { x: n.position.x + PAD, y: n.position.y + PAD, w: n.width ?? BOX_W, h: n.height ?? BOX_H });
    }
    let w = 0;
    let h = 0;
    for (const b of byId.values()) {
      w = Math.max(w, b.x + b.w);
      h = Math.max(h, b.y + b.h);
    }
    return { byId, width: w + PAD, height: h + PAD };
  }, [nodes]);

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

  const over = useOverflow(scroller, `${box.width}x${box.height}`);

  if (nodes.length === 0) return <p>This map has no subjects yet.</p>;

  const labelOf = (id) => nodes.find((n) => n.id === id).label;
  const shapes = edges.map((e) => ({ e, g: geometry(e, box.byId) }));

  return (
    <div className="flow network" role="group" aria-label={label}>
      <div
        ref={scroller}
        className="flow-scroll"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "Concept map (scrolls sideways)" } : {})}
      >
        <div className="flow-canvas" style={{ width: box.width, height: box.height }}>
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
              {shapes.map(({ e, g }) => (
                <line key={e.id} className="flow-edge" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} markerEnd={`url(#${uid}-a)`} />
              ))}
            </svg>
          </div>
        </div>
      </div>
      {edges.length > 0 ? (
        <details className="net-list">
          <summary>Show as list</summary>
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
