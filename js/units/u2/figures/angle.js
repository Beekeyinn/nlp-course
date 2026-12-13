// Arrows from one origin with the angle between them: a row for rowsFigure. A state carries { angle: spec, rows: [{ el: angleRow(spec) }] }
// so the next draw can find the same arrow (by id) and turn it from its old angle; the arc draws, the readout numbers tick.
import { h, s } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";

const [W, H, R] = [340, 230, 130];
const RAD = Math.PI / 180;

// spec { arrows: [{ id, label, angle, len, hue }], arc?: id of the arrow the arc runs to (from angle 0), dial?, read: [{ k, v, d }] }
export const angleRow = (spec) => (ctx, info) => {
  const [ox, oy] = spec.dial ? [W / 2, H - 40] : [50, H - 40];
  const top = Math.max(...spec.arrows.map((a) => a.len)) || 1;
  const sc = (spec.dial ? R * 0.9 : R) / top;
  const pt = (r, deg) => [ox + r * Math.cos(deg * RAD), oy - r * Math.sin(deg * RAD)];
  const svg = s("svg", { class: "u2-angle", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": spec.alt ?? "Arrows from one origin" });
  svg.append(s("line", { class: "u2-axis", x1: spec.dial ? ox - R : ox - 20, y1: oy, x2: spec.dial ? ox + R : W - 10, y2: oy }));
  if (spec.dial) {
    const [x0, y0] = pt(R, 0);
    const [x1, y1] = pt(R, 180);
    svg.append(s("path", { class: "u2-dial", d: `M ${x0} ${y0} A ${R} ${R} 0 0 0 ${x1} ${y1}` }));
    for (const [deg, t, anchor] of [[0, "1: same direction", "end"], [90, "0: right angle", "middle"], [180, "−1: opposite", "start"]]) {
      const [x, y] = pt(R + 8, deg);
      svg.append(s("text", { class: "u2-tick", x, y: deg === 90 ? y - 4 : y + 14, "text-anchor": anchor }, t));
    }
  }
  const groups = spec.arrows.map((a) => {
    const L = a.len * sc;
    const g = s(
      "g",
      { class: `u2-arrow${a.dash ? " is-dash" : ""}`, "data-hue": a.hue, style: `transform-origin:${ox}px ${oy}px;transform:rotate(${-a.angle}deg)` },
      s("line", { x1: ox, y1: oy, x2: ox + L, y2: oy }),
      s("polygon", { points: `${ox + L},${oy} ${ox + L - 10},${oy - 5} ${ox + L - 10},${oy + 5}` }),
    );
    const [lx, ly] = pt(L + 14, a.angle);
    const label = s("text", { class: "u2-alabel", "data-hue": a.hue, x: lx, y: ly + 4, "text-anchor": lx > ox + 6 ? "start" : lx < ox - 6 ? "end" : "middle" }, a.label);
    svg.append(g, label);
    return { a, g, label };
  });
  const arcs = [].concat(spec.arc ?? []).flatMap((id, k) => {
    const target = spec.arrows.find((a) => a.id === id);
    if (!target || target.angle <= 0) return [];
    const r = 38 + k * 22;
    const [x0, y0] = pt(r, 0);
    const [x1, y1] = pt(r, target.angle);
    const path = s("path", { class: "u2-arc", "data-hue": target.hue, d: `M ${x0} ${y0} A ${r} ${r} 0 0 0 ${x1} ${y1}` });
    const [tx, ty] = pt(r + 14, target.angle / 2);
    svg.append(path, s("text", { class: "u2-theta", x: tx, y: ty + 4, "text-anchor": "middle" }, `${fmt(target.angle, 1)}°`));
    return [path];
  });
  const nums = spec.read.map((r) => h("b", { class: "u2-rv" }, fmt(r.v, r.d)));
  const read = h("p", { class: "u2-read" }, ...spec.read.flatMap((r, i) => [h("span", { class: "u2-rk" }, `${r.k} = `), nums[i], i < spec.read.length - 1 ? h("span", { class: "u2-rk" }, "  ") : null]));
  const el = h("div", { class: "u2-angle-wrap" }, svg, read);

  if (info.animate && ctx.motion.live()) {
    info.later(() => {
      const was = spec.from ?? info.prev?.angle;
      groups.forEach(({ a, g, label }) => {
        const p = was?.arrows.find((x) => x.id === a.id);
        if (p && p.angle !== a.angle) ctx.motion.animate(g, [{ transform: `rotate(${-p.angle}deg)` }], { dur: "--dur-beat", ease: "--ease-in-out" });
        else if (!p) ctx.motion.animate(g, [{ opacity: 0 }], { dur: "--dur-beat", ease: "--ease-out" });
        ctx.motion.animate(label, [{ opacity: 0 }], { dur: 200, delay: p && p.angle !== a.angle ? 400 : 0 });
      });
      arcs.forEach((a) => ctx.motion.draw(a, { dur: "--dur-beat", delay: 120 }));
      spec.read.forEach((r, i) => {
        const from = was?.read.find((x) => x.k === r.k)?.v ?? (r.from ?? 0);
        ctx.motion.tween(nums[i], from, r.v, { dur: "--dur-beat", fmt: (n) => fmt(n, r.d) });
      });
    });
  }
  return el;
};
