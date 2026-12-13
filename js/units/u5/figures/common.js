// Unit 5 SVG parts: boxes, arrows that draw, attention grids, the three Transformer families. Colour = data-hue (css/pages/u5.css), always beside a printed word.
import { visibilityGrid, visiblePairs } from "../../../core/attention.js";
import { h, s } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { n } from "../kit.js";

export const HUE_LEGEND = {
  mlm: { t: "reads both sides (masked LM, encoder)", hue: "mlm" },
  ar: { t: "reads the left only (autoregressive, decoder)", hue: "ar" },
  cross: { t: "cross-attention", hue: "cross" },
};

export function svgRoot(W, H, label) {
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "u1-svg u5-svg", role: "img", "aria-label": label });
  svg.style.setProperty("--w", W);
  return svg;
}

/** Below 80% of its drawn width the figure scrolls inside this frame, not the page. */
export const frame = (label, svg) => scrollRegion(label, svg);

const lines = (g, x, y0, dy, list, cls) => list.forEach((t, i) => g.append(s("text", { x, y: y0 + i * dy, "text-anchor": "middle", class: cls }, t)));

/** Rounded box with centred label lines and optional small lines under them. */
export function box(x, y, w, hh, { label = [], sub = [], hue, cls = "" } = {}) {
  const g = s("g", { class: `u5-g u5-box ${cls}`.trim(), "data-hue": hue });
  const [L, S] = [[].concat(label), [].concat(sub)];
  g.append(s("rect", { x, y, width: w, height: hh, rx: 6 }));
  const top = y + hh / 2 - ((L.length - 1) * 16 + S.length * 14) / 2 + 5;
  lines(g, x + w / 2, top, 16, L, "u5-t");
  lines(g, x + w / 2, top + (L.length - 1) * 16 + 17, 14, S, "u5-sub");
  return g;
}

/** Arrow from (x1,y1) to (x2,y2); curve > 0 bends it up. Returns { g, path, head }. */
export function arrow(x1, y1, x2, y2, { hue, dashed = false, curve = 0 } = {}) {
  const g = s("g", { class: `u5-g u5-arrow${dashed ? " is-dashed" : ""}`, "data-hue": hue });
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2 - curve];
  const path = s("path", { d: curve ? `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}` : `M${x1} ${y1} L${x2} ${y2}`, class: "u5-line" });
  const a = Math.atan2(y2 - (curve ? my : y1), x2 - (curve ? mx : x1));
  const [c, d] = [Math.cos(a), Math.sin(a)];
  const pt = (k, w) => `${(x2 - k * c + w * d).toFixed(1)},${(y2 - k * d - w * c).toFixed(1)}`;
  const head = s("polygon", { points: `${x2},${y2} ${pt(9, 4.5)} ${pt(9, -4.5)}`, class: "u5-head" });
  g.append(path, head);
  return { g, path, head };
}

/** Arrows are drawn one after another from tail to head; the head arrives with the end of its stroke. Call inside info.later. */
export function drawArrows(ctx, arrows, { delay = 0, cap = 600 } = {}) {
  arrows.forEach((a, i) => {
    const at = delay + ctx.motion.stagger(i, cap);
    ctx.motion.draw(a.path, { dur: 360, delay: at });
    ctx.motion.animate(a.head, [{ opacity: 0 }], { dur: 160, delay: at + 280 });
  });
}

/** n x n visibility grid: read cells filled, blocked cells dashed with minus infinity. { svg, cells } */
export function gridSvg(size, kind, { labels = [], hue, caption } = {}) {
  const [cell, left, top] = [34, 58, 30];
  const W = left + size * cell + 8;
  const H = top + size * cell + 30;
  const svg = svgRoot(W, H, `${caption}: ${n(visiblePairs(size, kind))} of ${n(size * size)} position pairs can read each other.`);
  const cells = [];
  labels.slice(0, size).forEach((t, i) => {
    svg.append(s("text", { x: left + i * cell + cell / 2, y: top - 8, "text-anchor": "middle", class: "u5-sub" }, t), s("text", { x: left - 6, y: top + i * cell + cell / 2 + 4, "text-anchor": "end", class: "u5-sub" }, t));
  });
  visibilityGrid(size, kind).forEach((row, i) =>
    row.forEach((v, j) => {
      const g = s("g", { class: `u5-g u5-cell${v ? "" : " is-blocked"}`, "data-hue": hue }, s("rect", { x: left + j * cell + 1, y: top + i * cell + 1, width: cell - 2, height: cell - 2, rx: 3 }));
      if (!v) g.append(s("text", { x: left + j * cell + cell / 2, y: top + i * cell + cell / 2 + 4, "text-anchor": "middle", class: "u5-sub" }, "−∞"));
      svg.append(g);
      cells.push({ g, i, j, on: Boolean(v) });
    }),
  );
  svg.append(s("text", { x: left + (size * cell) / 2, y: top + size * cell + 20, "text-anchor": "middle", class: "u5-t" }, `${n(visiblePairs(size, kind))} of ${n(size * size)} pairs read`));
  return { svg, cells };
}

const PANEL = { enc: 140, dec: 140, encdec: 310 };
const TITLE = { enc: ["Encoder-only", "BERT"], dec: ["Decoder-only", "GPT, LLaMA"], encdec: ["Encoder-decoder", "T5"] };

/** The Transformer families side by side. kinds: any of "enc", "dec", "encdec". { svg, arrows } */
export function archSvg(kinds, label) {
  const gap = 20;
  const W = kinds.reduce((t, k) => t + PANEL[k], 0) + gap * (kinds.length - 1) + 10;
  const svg = svgRoot(W, 290, label);
  const arrows = [];
  const put = (a) => (arrows.push(a), svg.append(a.g));
  const note = (x, y, t) => svg.append(s("text", { x, y, "text-anchor": "middle", class: "u5-sub" }, t));
  // three input tokens under a block, each with an arrow up into it
  const tokens = (x0, names, hue, tw, sp) =>
    names.forEach((t, i) => {
      svg.append(box(x0 + i * sp, 236, tw, 26, { label: t, hue }));
      put(arrow(x0 + i * sp + tw / 2, 236, x0 + i * sp + tw / 2, 198, { hue }));
    });
  let ox = 5;
  for (const kind of kinds) {
    const w = PANEL[kind];
    const [name, example] = TITLE[kind];
    svg.append(s("text", { x: ox + w / 2, y: 20, "text-anchor": "middle", class: "u5-t" }, name));
    note(ox + w / 2, 38, example);
    if (kind === "encdec") {
      svg.append(box(ox + 8, 84, 104, 112, { label: ["Encoder", "× N"], sub: "full attention", hue: "enc" }), box(ox + 198, 84, 104, 112, { label: ["Decoder", "× N"], sub: ["causal +", "cross-attention"], hue: "dec" }));
      tokens(ox + 12, ["t1", "t2", "t3"], "enc", 30, 33);
      tokens(ox + 202, ["o1", "o2", "o3"], "dec", 30, 33);
      put(arrow(ox + 112, 150, ox + 198, 150, { hue: "cross" }));
      note(ox + 155, 118, "cross-");
      note(ox + 155, 132, "attention");
      put(arrow(ox + 250, 84, ox + 250, 62, { hue: "dec" }));
      note(ox + 250, 54, "next token");
    } else {
      svg.append(box(ox + 8, 84, w - 16, 112, { label: [kind === "enc" ? "Encoder" : "Decoder", "× N"], sub: kind === "enc" ? "full attention" : "causal attention", hue: kind }));
      tokens(ox + 12, ["t1", "t2", "t3"], kind, 34, 42);
      put(arrow(ox + w / 2, 84, ox + w / 2, 62, { hue: kind }));
      note(ox + w / 2, 54, kind === "enc" ? "vector per token" : "next token");
    }
    ox += w + gap;
  }
  return { svg, arrows };
}

/** Two attention grids side by side: full for the masked LM, lower triangle for the autoregressive model. */
export function gridPair(size, labels) {
  const full = gridSvg(size, "full", { labels, hue: "mlm", caption: "Full attention" });
  const causal = gridSvg(size, "causal", { labels, hue: "ar", caption: "Causal attention" });
  return { el: h("div", { class: "u5-pair" }, frame("Full attention grid", full.svg), frame("Causal attention grid", causal.svg)), full, causal };
}

