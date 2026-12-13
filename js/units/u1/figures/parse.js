// 1.3.3 figures: constituency tree and dependency arcs drawn as SVG from the text file's data. Layout functions are pure.
import { dependencyStats, derivation, leaves, parseBracketed, subtreeIds } from "../../../core/parsing.js";
import { s, uid } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { subject } from "../text/u1-3-3.js";
import { NODE_LEGEND, REL_LEGEND, relHue, tagHue } from "./hues.js";
import { rowsFigure } from "./rows.js";

const D = subject.data;
const [EX, DOGS] = D.examples;

/** Tree layout: leaves evenly spaced, a phrase centred over its children. nodes in preorder; i = index in derivation(). */
export function layoutTree(tree, { dx = 78, dy = 54 } = {}) {
  const nodes = [];
  let leaf = 0;
  let maxDepth = 0;
  const walk = (n, depth, parent) => {
    const me = { n, depth, parent, x: 0, i: nodes.length, kids: [] };
    nodes.push(me);
    maxDepth = Math.max(maxDepth, depth);
    if (n.children === undefined) me.x = leaf++ * dx + dx / 2;
    else {
      me.kids = n.children.map((c) => walk(c, depth + 1, me));
      me.x = (me.kids[0].x + me.kids.at(-1).x) / 2;
    }
    return me;
  };
  walk(tree, 0, null);
  return { nodes, maxDepth, width: Math.max(leaf * dx, dx), dy };
}

/** Arc layout: one arc per head to dependent pair, higher for longer spans. Indices are 1-based as in the data. */
export function layoutArcs(tokens, dep, { dx = 82, h0 = 22, step = 24 } = {}) {
  const xs = tokens.map((_, i) => i * dx + dx / 2);
  const arcs = dep.arcs.map((a) => ({
    ...a,
    x1: xs[a.head - 1] + (a.dep > a.head ? 10 : -10),
    x2: xs[a.dep - 1] + (a.head > a.dep ? 10 : -10),
    rise: h0 + Math.abs(a.head - a.dep) * step,
  }));
  return { xs, arcs, top: Math.max(h0, ...arcs.map((a) => a.rise)) + 30, width: tokens.length * dx };
}

/** Constituency tree as SVG. hl: Set of nodes drawn heavy. grow: the tree grows from S downward (info.animate only). Kinds: phrase or word tag. */
export function treeSvg(tree, { hl = new Set(), grow = false, ctx, info, label = "Constituency tree" } = {}) {
  const L = layoutTree(tree);
  const y = (d) => 24 + d * L.dy;
  const yWord = y(L.maxDepth + 1);
  const svg = s("svg", { viewBox: `0 0 ${L.width} ${yWord + 22}`, class: "u1-svg u1-tree", role: "img", "aria-label": `${label}: ${derivation(tree).length} nodes over ${leaves(tree).join(" ")}` });
  svg.style.setProperty("--w", L.width);
  for (const m of L.nodes) {
    if (m.parent) svg.append(s("line", { class: "pr-line", "data-i": m.i, x1: m.parent.x, y1: y(m.parent.depth) + 12, x2: m.x, y2: y(m.depth) - 12 }));
    if (!m.kids.length) svg.append(s("line", { class: "pr-line pr-wline", x1: m.x, y1: y(m.depth) + 12, x2: m.x, y2: yWord - 15 }), s("text", { class: "pr-word", x: m.x, y: yWord, "text-anchor": "middle" }, m.n.word));
    const w = Math.max(34, m.n.label.length * 9 + 16);
    svg.append(s("g", { class: `pr-node${hl.has(m.n) ? " is-hl" : ""}`, "data-kind": m.kids.length ? "phrase" : "pos", "data-i": m.i, "data-d": m.depth }, s("rect", { x: m.x - w / 2, y: y(m.depth) - 12, width: w, height: 24, rx: 6 }), s("text", { x: m.x, y: y(m.depth) + 5, "text-anchor": "middle" }, m.n.label)));
  }
  if (info?.animate && ctx && (grow || hl.size)) info.later(() => (grow ? growTree(svg, ctx.motion) : popNodes(svg, ctx.motion)));
  return scrollRegion(label, svg); // wide tree scrolls in its own frame at 320px, not the page
}

// S first, then each level below it: the line from the parent draws, then the node drops into place; words arrive last
function growTree(svg, m) {
  const seen = new Map(); // depth -> nodes placed so far
  const STEP = 260;
  let deepest = 0;
  for (const g of svg.querySelectorAll(".pr-node")) {
    const d = +g.dataset.d;
    const k = seen.get(d) ?? 0;
    seen.set(d, k + 1);
    deepest = Math.max(deepest, d);
    const at = d * STEP + m.stagger(k, 240);
    const line = svg.querySelector(`.pr-line[data-i="${g.dataset.i}"]`);
    if (line) m.draw(line, { dur: 260, delay: Math.max(0, at - 120) });
    m.animate(g, [{ opacity: 0, transform: "translateY(-10px)" }], { dur: 340, ease: "--ease-out", delay: at });
  }
  svg.querySelectorAll(".pr-wline, .pr-word").forEach((el) => m.animate(el, [{ opacity: 0 }], { dur: 300, delay: (deepest + 1) * STEP }));
}

// the nodes this state is about (a differing attachment) pop once
const popNodes = (svg, m) => svg.querySelectorAll(".pr-node.is-hl").forEach((g, k) => m.animate(g, [{ transform: "scale(1.25)" }], { dur: 420, ease: "--ease-out", delay: 120 + m.stagger(k, 300) }));

/** Dependency arcs as SVG, coloured by relation group. upTo: draw only the first k arcs; hl: Set of dependent indices drawn heavy. */
export function arcSvg(tokens, dep, { pos = [], hl = new Set(), ctx, info, label = "Dependency arcs", reveal = false } = {}) {
  const L = layoutArcs(tokens, dep);
  const mark = uid("arrow");
  const [top, H] = [L.top, L.top + 56];
  const svg = s("svg", { viewBox: `0 0 ${L.width} ${H}`, class: "u1-svg u1-arcs", role: "img", "aria-label": `${label}: ${dep.arcs.map((a) => `${tokens[a.head - 1]} to ${tokens[a.dep - 1]} ${a.rel}`).join("; ")}; root ${tokens[dep.root - 1]}` });
  svg.style.setProperty("--w", L.width);
  const groups = [...new Set(dep.arcs.map((a) => relHue(a.rel)))];
  const head = (g) => s("marker", { id: `${mark}-${g ?? "root"}`, viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 8, markerHeight: 8, orient: "auto" }, s("path", { d: "M0 0 L8 4 L0 8 z", class: "ar-head", "data-hue": g }));
  svg.append(s("defs", {}, head(null), ...groups.map(head)));
  const arrow = (d, cls, g, ...kids) => s("g", { class: `ar-arc ${cls}`.trim(), "data-hue": g }, s("path", { d, "marker-end": `url(#${mark}-${g ?? "root"})` }), ...kids);
  const root = L.xs[dep.root - 1];
  svg.append(arrow(`M ${root} 4 L ${root} ${top - 2}`, "is-root", null, s("text", { x: root + 8, y: 16 }, "root")));
  for (const a of L.arcs) {
    const r = a.rise * 1.33;
    svg.append(arrow(`M ${a.x1} ${top} C ${a.x1} ${top - r} ${a.x2} ${top - r} ${a.x2} ${top - 2}`, hl.has(a.dep) ? "is-hl" : "", relHue(a.rel), s("text", { x: (a.x1 + a.x2) / 2, y: top - a.rise - 4, "text-anchor": "middle" }, a.rel)));
  }
  tokens.forEach((t, i) => {
    svg.append(s("text", { class: "ar-word", x: L.xs[i], y: top + 24, "text-anchor": "middle" }, t));
    if (pos[i]) svg.append(s("text", { class: "ar-pos", "data-hue": tagHue(pos[i]), x: L.xs[i], y: top + 42, "text-anchor": "middle" }, pos[i]));
  });
  if (info?.animate && ctx && (reveal || hl.size)) info.later(() => drawArcs([...svg.querySelectorAll(reveal ? ".ar-arc:not(.is-root)" : ".ar-arc.is-hl")], ctx.motion));
  return scrollRegion(label, svg);
}

// each arc is drawn from its head to its dependent, one after another; the arrowhead and the label arrive with the end of the stroke
function drawArcs(arcs, m) {
  arcs.forEach((g, i) => {
    const [path, text] = [g.querySelector("path"), g.querySelector("text")];
    const delay = Math.min(i * 320, 3600);
    const end = path.getAttribute("marker-end");
    const a = m.draw(path, { dur: 520, delay });
    if (a.playState !== "finished") {
      path.removeAttribute("marker-end");
      a.finished.then(() => path.setAttribute("marker-end", end)).catch(() => {});
    }
    if (text) m.animate(text, [{ opacity: 0 }], { dur: 240, delay: delay + 380 });
  });
}

const tree = (src, opts) => (ctx, info) => treeSvg(parseBracketed(src), { ctx, info, ...opts });
const arcs = (ex, opts) => (ctx, info) => arcSvg(ex.tokens, ex.dependency, { pos: ex.pos, ctx, info, ...opts });

/** Facts that beat text and exam answers quote. */
export function parseFacts() {
  const t = parseBracketed(EX.constituency);
  const ds = dependencyStats(EX.dependency, EX.tokens.length);
  const phrase = derivation(t).filter((d) => d.node.children !== undefined).length;
  const lexical = EX.cfg.filter((r) => /->\s*[a-z]/.test(r)).length;
  const [va, na] = D.ambiguity.readings;
  const headOf = (r, d) => r.dependency.arcs.find((a) => a.dep === d).head;
  return {
    ex: EX,
    dogs: DOGS,
    words: EX.tokens.length,
    arcs: ds.arcs,
    rootWord: EX.tokens[EX.dependency.root - 1],
    phrases: phrase,
    lexRules: lexical,
    phraseRules: EX.cfg.length - lexical,
    arcList: EX.dependency.arcs.map((a) => `${EX.tokens[a.head - 1]} to ${EX.tokens[a.dep - 1]} (${a.rel})`),
    dogsArcs: DOGS.dependency.arcs.length,
    dogsRoot: DOGS.tokens[DOGS.dependency.root - 1],
    telescope: [D.ambiguity.tokens[headOf(va, 7) - 1], D.ambiguity.tokens[headOf(na, 7) - 1]],
  };
}

export function parseStates() {
  const f = parseFacts();
  const amb = D.ambiguity;
  const [va, na] = amb.readings;
  const [vt, nt] = [parseBracketed(va.constituency), parseBracketed(na.constituency)];
  const ppIn = (t) => subtreeIds(t, "PP");
  const pane = (label, el, hint) => ({ label, hint, el });
  const pair = [pane("Constituency: nested phrases", tree(EX.constituency)), pane("Dependency: labelled arcs", arcs(EX))];
  const grammar = EX.cfg.map((r) => ({ t: r, cls: /->\s*[a-z]/.test(r) ? "is-sub" : "is-on" }));
  const hlDep = (a, b) => new Set(a.dependency.arcs.filter((x) => !b.dependency.arcs.some((y) => y.dep === x.dep && y.head === x.head)).map((x) => x.dep));
  return [
    { legend: [...NODE_LEGEND, ...REL_LEGEND], rows: pair, note: "One sentence, two views: boxes inside boxes, and arcs between words." },
    { legend: NODE_LEGEND, rows: [pane("Phrase tree", tree(EX.constituency, { grow: true }))], note: `${f.phrases} phrase nodes above ${f.words} words: S, noun phrases NP and a verb phrase VP, with a tag over each word.` },
    { legend: NODE_LEGEND, rows: [{ label: `Grammar rules (${EX.cfg.length})`, chips: grammar }, pane("Applying them from S grows the tree", tree(EX.constituency, { grow: true }))], note: `${f.phraseRules} phrase rules and ${f.lexRules} word rules cover this sentence.` },
    { legend: REL_LEGEND, rows: [pane("Heads and dependents", arcs(EX, { reveal: true }))], note: `${f.rootWord} is the root. Each arc runs from a head to its dependent.` },
    { legend: REL_LEGEND, rows: [pane(`${f.arcs} arcs, drawn one by one`, arcs(EX, { reveal: true }))], note: `${f.words} words give ${f.arcs} arcs plus the root marker, n − 1 = ${f.words - 1}.` },
    { legend: [...NODE_LEGEND, ...REL_LEGEND], rows: pair, note: "The same sentence as a tree and as arcs, side by side." },
    {
      legend: NODE_LEGEND,
      rows: [
        pane(`Attached to the verb phrase: ${va.paraphrase}`, tree(va.constituency, { hl: ppIn(vt) })),
        pane(`Attached to the noun phrase: ${na.paraphrase}`, tree(na.constituency, { hl: ppIn(nt) })),
      ],
      note: "Same words, same grammar, two trees. The PP node hangs from a different parent.",
    },
    {
      legend: REL_LEGEND,
      rows: [
        pane("Verb attachment", (ctx, info) => arcSvg(amb.tokens, va.dependency, { hl: hlDep(va, na), ctx, info })),
        pane("Noun attachment", (ctx, info) => arcSvg(amb.tokens, na.dependency, { hl: hlDep(na, va), ctx, info })),
      ],
      note: `telescope hangs from ${f.telescope[0]} in one reading and from ${f.telescope[1]} in the other.`,
    },
  ];
}

export const parseFigure = rowsFigure(() => parseStates());
