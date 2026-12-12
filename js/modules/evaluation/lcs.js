// LCS dynamic-programming table filled cell by cell, then traced back. The shared Stepper drives it. Numbers come from js/core.
import { lcsSteps, lcsTable, rougeL } from "../../core/evaluation.js";
import { T, dfn, h } from "../../ui/dom.js";
import { scrollRegion } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { rougeTokens } from "./rouge.js";

// Steps for the current ROUGE texts: start, one per inner cell, traceback, scores.
function build(s) {
  const [x, y] = [rougeTokens(s.ref), rougeTokens(s.cand)];
  const fill = lcsSteps(x, y);
  const lcs = lcsTable(x, y);
  const r = rougeL(y, x);
  const steps = [
    { label: "Start", caption: "Row 0 and column 0 are 0: comparing a text with nothing shares nothing.", values: { "reference words m": String(x.length), "candidate words n": String(y.length) } },
    ...fill.map((f, k) => ({
      label: `Cell (${f.i}, ${f.j})`,
      caption: f.match
        ? `"${f.a}" equals "${f.b}", so copy the diagonal cell and add 1: the cell is ${f.value}.`
        : `"${f.a}" differs from "${f.b}", so take the larger of the cell above and the cell to the left: ${f.value}.`,
      latex: f.match ? T`L[${f.i}][${f.j}]=L[${f.i - 1}][${f.j - 1}]+1=${f.value}` : T`L[${f.i}][${f.j}]=\max\big(L[${f.i - 1}][${f.j}],\,L[${f.i}][${f.j - 1}]\big)=${f.value}`,
      values: { cell: String(f.value), "cells filled": `${k + 1} of ${fill.length}` },
      highlight: "cell",
    })),
    { label: "Traceback", caption: "Start at the last cell and walk back: go diagonally on a match, otherwise toward the larger neighbour (up on a tie). The matches spell the LCS.", values: { "LCS length": String(lcs.length), "LCS words": lcs.lcs.join(" ") || "none" }, highlight: "LCS length" },
    {
      label: "ROUGE-L",
      caption: "Divide the LCS length by the reference length for recall and by the candidate length for precision.",
      latex: T`R_{lcs}=\dfrac{${r.lcs}}{${r.m}}=${fmt(r.recall)},\quad P_{lcs}=\dfrac{${r.lcs}}{${r.n}}=${fmt(r.precision)}`,
      values: { recall: r.recall, precision: r.precision, F1: r.f },
      highlight: "recall",
    },
  ];
  return { x, y, fill, lcs, steps };
}

// Empty table shell: row 0 and column 0 are the empty prefix. Cells are painted per step.
function shell(c) {
  const cells = new Map();
  const rows = Array.from({ length: c.x.length + 1 }, (_, i) =>
    h(
      "tr",
      {},
      h("th", { scope: "row" }, i === 0 ? "∅" : c.x[i - 1]),
      ...Array.from({ length: c.y.length + 1 }, (_, j) => {
        const td = h("td", { class: "lcs-cell" });
        cells.set(`${i},${j}`, td);
        return td;
      }),
    ),
  );
  const el = h(
    "table",
    { class: "eval-table lcs" },
    h("caption", {}, "LCS table: rows follow the reference, columns follow the candidate"),
    h("thead", {}, h("tr", {}, h("td"), h("th", { scope: "col" }, "∅"), ...c.y.map((w) => h("th", { scope: "col" }, w)))),
    h("tbody", {}, ...rows),
  );
  return { el, cells };
}

// Show only the cells filled up to step i; mark the current cell, its source and (after the fill) the path.
function paint(c, t, i) {
  const F = c.fill.length;
  const filled = new Set(c.fill.slice(0, Math.min(i, F)).map((f) => `${f.i},${f.j}`));
  const now = i >= 1 && i <= F ? c.fill[i - 1] : null;
  const tracing = i > F;
  const path = new Set(c.lcs.path.map(([a, b]) => `${a},${b}`));
  const match = new Set(c.lcs.matches.map(([a, b]) => `${a},${b}`));
  t.cells.forEach((td, key) => {
    const [a, b] = key.split(",").map(Number);
    const isNow = now && key === `${now.i},${now.j}`;
    td.textContent = a === 0 || b === 0 || filled.has(key) ? String(c.lcs.table[a][b]) : "";
    td.className = ["lcs-cell", isNow && "is-now", now && key === `${now.from[0]},${now.from[1]}` && "is-from", tracing && path.has(key) && "is-path", tracing && match.has(key) && "is-match"].filter(Boolean).join(" ");
    if (isNow) td.dataset.how = now.match ? "diagonal + 1" : now.from[0] < now.i ? "from above" : "from left";
    else delete td.dataset.how;
  });
}

/** rs = ROUGE store. The table follows the lab's texts. */
export function buildLcs(body, env, rs) {
  const fig = env.visual(body, "lcs-table", {
    title: "ROUGE-L: the LCS table, cell by cell",
    caption: `The ${dfn("lcs")} (longest common ${dfn("subsequence")}) is found by ${dfn("dynamic programming")}. The cell being filled has a heavy frame and says where its value came from; the source cell has a dashed frame. After the fill, framed cells are the ${dfn("traceback")} path and shaded cells are matched words. Uses the texts from the ROUGE lab above.`,
  });
  const host = scrollRegion("LCS table");
  const stRoot = h("div");
  fig.append(host, stRoot);

  let cur = build(rs.get());
  let tbl = shell(cur);
  host.replaceChildren(tbl.el);
  const stepper = env.ctx.stepper.createStepper(stRoot, cur.steps, { onStep: (_, i) => paint(cur, tbl, i) });
  env.track(
    rs.on((s) => {
      cur = build(s);
      tbl = shell(cur);
      host.replaceChildren(tbl.el);
      stepper.setSteps(cur.steps);
    }),
  );
  env.track(() => stepper.destroy());
}
