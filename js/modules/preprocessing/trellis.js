// Viterbi trellis as SVG: one node per (word, tag), back-pointer lines, best path in a heavy stroke. Numbers come from viterbi().
import { s } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";

const COL = 132;
const ROW = 66;
const LEFT = 64;
const TOP = 46;
const NW = 108;
const NH = 46;

/**
 * Draw into el (replaces content). m = { hmm, words, vit, log }.
 * view = { filled: columns filled so far, now: column being computed (-1 none), hops: path nodes revealed from the end minus one (-1 none) }.
 */
export function drawTrellis(el, m, view = {}) {
  const { hmm, words, vit, log } = m;
  const T = words.length;
  const N = hmm.states.length;
  const filled = view.filled ?? T;
  const now = view.now ?? -1;
  const hops = view.hops ?? -1;
  const W = LEFT + T * COL;
  const H = TOP + N * ROW;
  const cx = (t) => LEFT + t * COL + COL / 2;
  const cy = (j) => TOP + j * ROW + ROW / 2;
  const alive = (v) => (log ? Number.isFinite(v) : v > 0);
  const onPath = (t, j) => hops >= 0 && t >= T - 1 - hops && vit.path[t] === j;
  const line = (t, i, j, cls) => s("line", { class: `tr-edge ${cls}`, "data-t": t, x1: cx(t - 1) + NW / 2, y1: cy(i), x2: cx(t) - NW / 2, y2: cy(j) });

  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "trellis", role: "img", "aria-label": `Viterbi trellis, ${N} tags by ${T} words. The numbers are listed below the picture.` });
  svg.style.setProperty("--w", W);

  hmm.states.forEach((name, j) => svg.append(s("text", { class: "tr-label", x: LEFT - 10, y: cy(j), "text-anchor": "end", "dominant-baseline": "middle" }, name)));
  words.forEach((w, t) => svg.append(s("text", { class: "tr-label tr-word", x: cx(t), y: TOP - 18, "text-anchor": "middle" }, w)));

  if (now >= 1 && now < T) {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) svg.append(line(now, i, j, "is-cand"));
  }
  for (let t = 1; t < filled && t < T; t++) {
    for (let j = 0; j < N; j++) if (alive(vit.delta[t][j])) svg.append(line(t, vit.psi[t][j], j, ""));
  }
  for (let t = Math.max(1, T - hops); hops >= 0 && t < T; t++) svg.append(line(t, vit.path[t - 1], vit.path[t], "is-path"));

  for (let t = 0; t < T; t++) {
    for (let j = 0; j < N; j++) {
      const done = t < filled;
      const v = vit.delta[t][j];
      const dead = done && !alive(v);
      const cls = ["tr-node", done ? "" : "is-empty", dead ? "is-dead" : "", t === now ? "is-now" : "", onPath(t, j) ? "is-path" : ""].filter(Boolean).join(" ");
      const val = done ? fmt(v, log ? 3 : 4) : "·";
      const ptr = done && t > 0 ? (alive(v) ? `← ${hmm.states[vit.psi[t][j]]}` : "no path") : "";
      svg.append(
        s(
          "g",
          { class: cls, "data-t": t, "data-j": j },
          s("title", {}, done ? `${log ? "ln " : ""}δ at ${words[t]} for ${hmm.states[j]}: ${val}${ptr ? `, ${ptr}` : ""}` : `${hmm.states[j]} at ${words[t]}: not computed yet`),
          s("rect", { x: cx(t) - NW / 2, y: cy(j) - NH / 2, width: NW, height: NH, rx: 6 }),
          s("text", { class: "tr-val", x: cx(t), y: cy(j) - (ptr ? 4 : -5), "text-anchor": "middle" }, val),
          ptr ? s("text", { class: "tr-ptr", x: cx(t), y: cy(j) + 13, "text-anchor": "middle" }, ptr) : null,
        ),
      );
    }
  }
  el.replaceChildren(svg);
}
