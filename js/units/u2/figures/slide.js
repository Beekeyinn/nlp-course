// Sliding-window row for rowsFigure: a token strip, a window stepping along it, output chips arriving frame by frame, a counter ticking.
// End state (last window, every chip, final count) is drawn at once and is the whole picture under Reduced motion.
import { h } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { chipEl } from "../../u1/figures/rows.js";

const int = (x) => fmt(x, 0);

/** Run fns one per ms while root stays attached. A newer draw replaces root, which ends the run. */
export function playSeq(root, fns, ms) {
  let i = 0;
  const go = () => {
    if (!root.isConnected || i >= fns.length) return;
    fns[i++]();
    if (i < fns.length) setTimeout(go, ms);
  };
  go();
}

/** Short arrival for one element: drops in from above. */
export const popIn = (ctx, el, delay = 0) => ctx.motion.animate(el, [{ opacity: 0, transform: "translateY(-0.5rem)" }], { dur: 260, ease: "--ease-out", delay });

// slideRow({ tokens, frames, lanes?, count?, ms? }) -> row.el builder.
// frame { win: [a, b), mid?, emit: [{ lane?, t, sub?, hue?, cls? }] }. lane { key, label }. count { label, of(i) }.
export const slideRow = ({ tokens, frames, lanes = [{ key: "", label: "" }], count, ms = 3600 }) => (ctx, info) => {
  const strip = h("div", { class: "u2-strip", role: "group", "aria-label": `Tokens: ${tokens.join(" ")}` }, ...tokens.map((t) => h("span", { class: "u2-tok" }, t)));
  const toks = [...strip.children];
  const laneEls = new Map(lanes.map((l) => [l.key, h("div", { class: "u1-chips u2-out" })]));
  const chips = frames.map((f) =>
    f.emit.map((c) => {
      const el = chipEl(c);
      laneEls.get(c.lane ?? "").append(el);
      return el;
    }),
  );
  const last = frames.length - 1;
  const nEl = count ? h("b", { class: "u2-n" }, int(count.of(last))) : null;
  const setWindow = (i) => {
    const f = frames[i];
    toks.forEach((el, k) => {
      el.classList.toggle("is-mid", k === f.mid);
      el.classList.toggle("is-in", k >= f.win[0] && k < f.win[1] && k !== f.mid);
    });
  };
  setWindow(last);
  const lanesEl = lanes.map((l) => h("div", { class: "u2-lane" }, l.label ? h("p", { class: "u1-rl" }, l.label) : null, laneEls.get(l.key)));
  const el = h("div", { class: "u2-slide" }, strip, ...lanesEl, count ? h("p", { class: "u2-count" }, `${count.label} `, nEl) : null);

  if (info.animate && ctx.motion.live() && frames.length > 1) {
    info.later(() => {
      chips.flat().forEach((c) => c.classList.add("is-pending"));
      toks.forEach((t) => t.classList.remove("is-in", "is-mid"));
      nEl?.replaceChildren("0");
      const step = Math.min(450, ms / frames.length);
      playSeq(
        el,
        frames.map((f, i) => () => {
          setWindow(i);
          chips[i].forEach((c, k) => {
            c.classList.remove("is-pending");
            popIn(ctx, c, k * 40);
          });
          if (nEl) ctx.motion.tween(nEl, i ? count.of(i - 1) : 0, count.of(i), { dur: 200, fmt: int });
        }),
        step,
      );
    });
  }
  return el;
};
