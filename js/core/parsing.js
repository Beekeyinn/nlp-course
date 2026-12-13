// Bracketed parse trees and dependency checks (subject 1.3.3). Pure, DOM-free. Standard forms, not in slides.

// parseBracketed("(S (NP (DT The) (NN cat)))") -> tree; node { label, children } or preterminal { label, word }.
// A node holds either child nodes or exactly one word. Throws on unbalanced brackets, text after the tree, an empty node,
// a missing label, more than one bare word, or words mixed with child nodes. bracket(tree) inverts it, single spaces.

// leaves(tree) -> words left to right. subtreeIds(tree, label) -> Set of nodes under every top-most node with that label.
// derivation(tree) -> [{ rule, lhs, rhs, node }] preorder, rule "S -> NP VP" or "DT -> The"; in order they grow the tree from S.

// dependencyStats(dep, n) -> { arcs, expected, rootOk, headsOk, reachable }; dep { root, arcs: [{ head, dep, rel }] }, 1-based, n words.
// Valid: n - 1 arcs, root has no head, every other word exactly one, and every word is reachable from the root (no cycle or self-loop).

export function parseBracketed(src) {
  const toks = String(src).match(/\(|\)|[^\s()]+/g) ?? [];
  let i = 0;
  const node = () => {
    if (toks[i++] !== "(") throw new Error("parseBracketed: expected '('");
    const label = toks[i++];
    if (label === undefined || label === "(" || label === ")") throw new Error("parseBracketed: node has no label");
    const kids = [];
    while (toks[i] !== ")") {
      if (i >= toks.length) throw new Error("parseBracketed: missing ')'");
      kids.push(toks[i] === "(" ? node() : { word: toks[i++] });
    }
    i++;
    const bare = kids.filter((k) => k.label === undefined); // words, not phrases
    if (!kids.length) throw new Error(`parseBracketed: node "${label}" is empty`);
    if (bare.length && kids.length > 1) throw new Error(`parseBracketed: node "${label}" must hold either child nodes or exactly one word`);
    return bare.length ? { label, word: bare[0].word } : { label, children: kids };
  };
  const tree = node();
  if (i !== toks.length) throw new Error("parseBracketed: text after the tree");
  return tree;
}

export const leaves = (t) => (t.word !== undefined && t.children === undefined ? [t.word] : t.children.flatMap(leaves));

export function derivation(t) {
  const lhs = t.label;
  const rhs = t.word !== undefined ? [t.word] : t.children.map((c) => c.label ?? c.word);
  return [{ rule: `${lhs} -> ${rhs.join(" ")}`, lhs, rhs, node: t }, ...(t.children ?? []).flatMap(derivation)];
}

export const bracket = (t) => (t.children === undefined ? `(${t.label} ${t.word})` : `(${t.label} ${t.children.map(bracket).join(" ")})`);

export function subtreeIds(tree, label) {
  const out = new Set();
  const add = (n) => {
    out.add(n);
    (n.children ?? []).forEach(add);
  };
  const walk = (n) => (n.label === label ? add(n) : (n.children ?? []).forEach(walk));
  walk(tree);
  return out;
}

export function dependencyStats(dep, n) {
  const heads = new Map();
  const kids = new Map();
  for (const a of dep.arcs) {
    heads.set(a.dep, (heads.get(a.dep) ?? 0) + 1);
    kids.set(a.head, [...(kids.get(a.head) ?? []), a.dep]);
  }
  const all = Array.from({ length: n }, (_, i) => i + 1);
  // one head each is not enough: 2 -> 3 and 3 -> 2 (or a self-loop) pass it yet never reach the root. Walk down from the root.
  const seen = new Set([dep.root]);
  const todo = [dep.root];
  while (todo.length) for (const k of kids.get(todo.pop()) ?? []) if (!seen.has(k)) (seen.add(k), todo.push(k));
  return {
    arcs: dep.arcs.length,
    expected: n - 1,
    rootOk: !heads.has(dep.root),
    headsOk: all.filter((w) => w !== dep.root).every((w) => heads.get(w) === 1),
    reachable: all.every((w) => seen.has(w)),
  };
}
