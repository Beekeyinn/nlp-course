// Colour legend and heatmap slot for the heatmaps module. Generic form helpers come from js/ui/forms.js.
import { legendStops } from "../../core/heatmaps.js";
import { h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";

// Stepped legend bar + end/mid labels. update({ domain, diverging, colorVar, negVar, decimals }).
// Redraws on theme flip. Diverging: --c-scale-pos above 0, --c-scale-neg below (DESIGN.md §2).
export function legend(ctx, el) {
  let o = null;
  function draw() {
    if (!o) return;
    const { domain, diverging = false, colorVar = "--ink", negVar = "--c-scale-neg", decimals = 2 } = o;
    const stops = legendStops(domain, 9, { diverging });
    const bar = h("span", { class: "lg-bar", "aria-hidden": "true" });
    stops.forEach((s) => {
      const { bg } = ctx.plots.cellPaint(s.side === "neg" ? negVar : colorVar, s.t);
      bar.append(h("span", { class: "lg-sw", style: `background:${bg}` }));
    });
    const first = stops[0].value;
    const last = stops[stops.length - 1].value;
    const ticks = [fmt(first, decimals), ...(diverging ? [fmt(0, decimals)] : []), fmt(last, decimals)];
    const label = diverging
      ? `Two-hue colour scale: ${fmt(first, decimals)} is the strongest negative hue, 0 is blank, ${fmt(last, decimals)} is the strongest positive hue`
      : `Colour scale: lightest is ${fmt(first, decimals)}, darkest is ${fmt(last, decimals)}`;
    el.replaceChildren(h("div", { class: "legend", role: "img", "aria-label": label }, bar, h("span", { class: "lg-ticks", "aria-hidden": "true" }, ...ticks.map((t) => h("span", {}, t)))));
  }
  const off = ctx.theme.onChange(() => (el.isConnected ? draw() : off()));
  return {
    update(next) {
      o = next;
      draw();
    },
    destroy: off,
  };
}

// Map slot + legend below: { el, mapEl, leg }. Legend released with module.
export function mapSlot(ctx, env) {
  const mapEl = h("div", { class: "plot-slot" });
  const legEl = h("div", { class: "plot-slot" });
  const leg = legend(ctx, legEl);
  env.track(leg.destroy);
  return { el: h("div", { class: "lab-stack" }, mapEl, legEl), mapEl, leg };
}
