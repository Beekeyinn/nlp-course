import { useId, useMemo, useRef, useState } from "react";
import { dependencyStats, derivation, parseBracketed } from "../../../../js/core/parsing.js";
import { useOverflow } from "../useOverflow.js";
import { Matrix } from "../Matrix.jsx";
import "./u1-3-3-intuition.css";
import { scrollRegion } from "../scrollRegion.js";

// Tree geometry: leaves DX apart, one row every DY.
const DX = 80;
const DY = 50;
const TOP = 22;
// Arc geometry: words ADX apart, arcs rise H0 plus STEP per word spanned.
const ADX = 84;
const H0 = 22;
const STEP = 24;

const phraseCount = (tree) => derivation(tree).filter((d) => d.node.children !== undefined).length;
const nodeWidth = (label) => Math.max(36, label.length * 9 + 16);
const arcWords = (ex) => ex.dependency.arcs.map((a) => `${ex.tokens[a.head - 1]} to ${ex.tokens[a.dep - 1]} ${a.rel}`).join("; ");

/** Leaves evenly spaced, a phrase centred over its children. nodes in preorder. */
function layoutTree(tree) {
  const nodes = [];
  let leaf = 0;
  let maxDepth = 0;
  const walk = (n, depth, parent) => {
    const me = { n, depth, parent, x: 0, kids: [] };
    nodes.push(me);
    maxDepth = Math.max(maxDepth, depth);
    if (n.children === undefined) me.x = leaf++ * DX + DX / 2;
    else {
      me.kids = n.children.map((c) => walk(c, depth + 1, me));
      me.x = (me.kids[0].x + me.kids.at(-1).x) / 2;
    }
    return me;
  };
  walk(tree, 0, null);
  return { nodes, maxDepth, width: leaf * DX };
}

/** One arc per head-to-dependent pair, higher for longer spans. Indices are 1-based as in the data. */
function layoutArcs(tokens, dep) {
  const xs = tokens.map((_, i) => i * ADX + ADX / 2);
  const arcs = dep.arcs.map((a) => ({
    ...a,
    x1: xs[a.head - 1] + (a.dep > a.head ? 10 : -10), // leaves the head on the side of its dependent
    x2: xs[a.dep - 1], // lands on the middle of the dependent
    rise: H0 + Math.abs(a.head - a.dep) * STEP,
  }));
  return { xs, arcs, top: Math.max(H0, ...arcs.map((a) => a.rise)) + 30, width: tokens.length * ADX };
}

// Sideways scroller: focusable and named only while it really overflows, so a wide drawing stays reachable at 320px.
export function Scroll({ name, dep, children }) {
  const ref = useRef(null);
  const over = useOverflow(ref, dep);
  return (
    <div ref={ref} className="u1p-scroll" {...scrollRegion(over, `${name}`)}>
      {children}
    </div>
  );
}

/** Phrase tree as SVG. Phrases are square boxes, word tags are dashed pills; the label is always printed. */
function TreeDiagram({ tree, sentence }) {
  const L = useMemo(() => layoutTree(tree), [tree]);
  const y = (d) => TOP + d * DY;
  const yWord = y(L.maxDepth) + 48;
  const H = yWord + 14;
  const label = `Phrase tree of ${sentence}: ${phraseCount(tree)} phrase nodes. The same tree is listed below.`;
  return (
    <svg className="u1p-svg" viewBox={`0 0 ${L.width} ${H}`} width={L.width} height={H} role="img" aria-label={label} focusable="false">
      {L.nodes.map((m, i) => (
        <g key={i}>
          {m.parent ? <line className="u1p-line" x1={m.parent.x} y1={y(m.parent.depth) + 12} x2={m.x} y2={y(m.depth) - 12} /> : null}
          {m.kids.length === 0 ? (
            <>
              <line className="u1p-line" x1={m.x} y1={y(m.depth) + 12} x2={m.x} y2={yWord - 16} />
              <text className="u1p-word" x={m.x} y={yWord}>
                {m.n.word}
              </text>
            </>
          ) : null}
          <g className={m.kids.length ? "u1p-phrase" : "u1p-tagnode"}>
            <rect x={m.x - nodeWidth(m.n.label) / 2} y={y(m.depth) - 12} width={nodeWidth(m.n.label)} height="24" rx={m.kids.length ? 4 : 12} />
            <text x={m.x} y={y(m.depth) + 5}>
              {m.n.label}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

// Same tree as a real nested list: label, then the word for a tag.
function TreeItem({ node }) {
  return (
    <li>
      <span className="u1p-lab">{node.label}</span>
      {node.word !== undefined && node.children === undefined ? <span className="u1p-lw"> {node.word}</span> : null}
      {node.children ? (
        <ul>
          {node.children.map((c, i) => (
            <TreeItem key={i} node={c} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

// First `shown` arcs, last one marked when `marked`; every arc prints its relation. animate fades the marked arc in.
// Shared with the See figure.
export function ArcDiagram({ ex, shown = ex.dependency.arcs.length, marked = false, animate = false }) {
  const uid = useId().replace(/:/g, "");
  const L = useMemo(() => layoutArcs(ex.tokens, ex.dependency), [ex]);
  const { top } = L;
  const H = top + 46;
  const rootX = L.xs[ex.dependency.root - 1];
  const drawn = L.arcs.slice(0, shown);
  const label = `Dependency arcs over ${ex.sentence}: ${shown} of ${L.arcs.length} drawn${drawn.length ? `, ${arcWords({ ...ex, dependency: { ...ex.dependency, arcs: drawn } })}` : ""}; root ${ex.tokens[ex.dependency.root - 1]}.`;
  return (
    <svg className="u1p-svg" viewBox={`0 0 ${L.width} ${H}`} width={L.width} height={H} role="img" aria-label={label} focusable="false" data-animate={animate || undefined}>
      <defs>
        {["a", "n"].map((k) => (
          <marker key={k} id={`${uid}-${k}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
            <path className={k === "n" ? "u1p-head-new" : "u1p-head"} d="M0 0 L8 4 L0 8 z" />
          </marker>
        ))}
      </defs>
      <g className="u1p-arc">
        <path d={`M ${rootX} 4 L ${rootX} ${top - 2}`} markerEnd={`url(#${uid}-a)`} />
        <text x={rootX + 8} y="16">
          root
        </text>
      </g>
      {drawn.map((a, i) => {
        const r = a.rise * 1.33; // control height 4/3 of the rise puts the curve's top at the rise
        const isNew = marked && i === drawn.length - 1;
        return (
          <g key={`${a.head}-${a.dep}`} className="u1p-arc" data-new={isNew || undefined}>
            <path d={`M ${a.x1} ${top} C ${a.x1} ${top - r} ${a.x2} ${top - r} ${a.x2} ${top - 2}`} markerEnd={`url(#${uid}-${isNew ? "n" : "a"})`} />
            <text x={(a.x1 + a.x2) / 2} y={top - a.rise - 4}>
              {a.rel}
            </text>
          </g>
        );
      })}
      {ex.tokens.map((t, i) => (
        <g key={i}>
          <text className="u1p-word" x={L.xs[i]} y={top + 22}>
            {t}
          </text>
          {ex.pos?.[i] ? (
            <text className="u1p-pos" x={L.xs[i]} y={top + 40}>
              {ex.pos[i]}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}

/** Real table of arcs: head, dependent, relation. The newest row says "new" in words. */
export function ArcTable({ ex, shown = ex.dependency.arcs.length, marked = false, caption }) {
  const rows = ex.dependency.arcs.slice(0, shown).map((a, i) => ({
    label: `Arc ${i + 1}${marked && i === shown - 1 ? " (new)" : ""}`,
    cells: [ex.tokens[a.head - 1], ex.tokens[a.dep - 1], a.rel],
  }));
  return <Matrix caption={caption} columns={["Head", "Dependent", "Relation"]} rows={rows} corner="Arc" />;
}

/** Intuition figure: one sentence as a phrase tree or as dependency arcs; the counts follow the choice. */
export default function Intuition133({ values }) {
  const uid = useId();
  const examples = values.draw.examples;
  const [at, setAt] = useState(0);
  const [view, setView] = useState("tree");
  const ex = examples[at];
  const tree = useMemo(() => parseBracketed(ex.constituency), [ex]);
  const words = ex.tokens.length;
  const arcs = dependencyStats(ex.dependency, words).arcs;
  const root = ex.tokens[ex.dependency.root - 1];

  const line =
    view === "tree"
      ? `Phrase tree of ${ex.sentence}: ${phraseCount(tree)} phrase nodes over ${words} words, each word with a tag.`
      : `Dependency arcs of ${ex.sentence}: ${arcs} arcs for ${words} words, plus a root marker on ${root}.`;

  return (
    <div className="u1p" role="group" aria-label="One sentence as a phrase tree or as dependency arcs">
      <div className="u1p-controls">
        <fieldset className="u1p-set">
          <legend className="u1p-legend">Sentence</legend>
          <div className="u1p-opts">
            {examples.map((e, i) => (
              <label key={e.id} className="u1p-opt">
                <input type="radio" name={`${uid}-sentence`} checked={at === i} onChange={() => setAt(i)} />
                {e.sentence}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="u1p-set">
          <legend className="u1p-legend">View</legend>
          <div className="u1p-opts">
            {[
              ["tree", "Phrase tree"],
              ["arcs", "Dependency arcs"],
            ].map(([id, name]) => (
              <label key={id} className="u1p-opt">
                <input type="radio" name={`${uid}-view`} checked={view === id} onChange={() => setView(id)} />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {view === "tree" ? (
        <>
          <Scroll name="Phrase tree" dep={`tree-${at}`}>
            <TreeDiagram tree={tree} sentence={ex.sentence} />
          </Scroll>
          <div className="u1p-listbox">
            <p className="u1p-listhead">The same tree as a list</p>
            <ul className="u1p-list">
              <TreeItem node={tree} />
            </ul>
          </div>
        </>
      ) : (
        <>
          <Scroll name="Dependency arcs" dep={`arcs-${at}`}>
            <ArcDiagram ex={ex} />
          </Scroll>
          <ArcTable ex={ex} caption={`Arcs of ${ex.sentence}, from head to dependent`} />
        </>
      )}

      <p className="u1p-live" aria-live="polite" aria-atomic="true">
        {line}
      </p>
      <p className="u1p-hint">
        {view === "tree"
          ? "Square boxes are phrases (S, NP, VP). Dashed pills are word tags, one over each word."
          : "Each arrow runs from a head to its dependent, with the relation written on it. The arrow from above marks the root."}
      </p>
    </div>
  );
}
