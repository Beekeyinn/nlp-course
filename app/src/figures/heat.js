// Shared heat scale for attention-map figures. sqrt keeps 0.14, 0.22, 0.28 visibly apart; linear 0..50% made them near-identical.
import { scalePow } from "d3-scale";
import { THEMES } from "../styles/tokens.js";
import { contrastRatio } from "../styles/color.js";

export const MAX_MIX = 50; // percent of purple at weight 1: keeps the printed number readable (>= 4.5:1)

// Weight 0..1 -> percent of --c-w mixed into the surface (0.14 -> 18.7, 0.2246 -> 23.7, 0.284 -> 26.6, 0.576 -> 37.9).
export const heat = scalePow().exponent(0.5).domain([0, 1]).range([0, MAX_MIX]).clamp(true);

// Inline style for a cell: the CSS reads --heat.
export const heatStyle = (w) => ({ "--heat": `${heat(w)}%` });

// Text for a masked cell (minus infinity).
export const DASH = "−∞";

// --- Per-cell label colour (R86) ---
const MIN_CONTRAST = 4.5;
const rgb = (h) => (h.length === 4 ? [...h.slice(1)].map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

// sRGB blend, same maths as color-mix(in srgb, top pct%, base).
export const mixHex = (base, top, pct) => {
  const a = rgb(base);
  const b = rgb(top);
  return "#" + a.map((c, i) => Math.round(c * (1 - pct / 100) + b[i] * (pct / 100)).toString(16).padStart(2, "0")).join("");
};

// Better of the two label tokens on a fill, with its ratio.
const bestLabel = (theme, fill) => {
  const ink = contrastRatio(theme.ink, fill);
  const surface = contrastRatio(theme.surface, fill);
  return ink >= surface ? { token: "ink", ratio: ink } : { token: "surface", ratio: surface };
};

/**
 * Label colour for a cell filled with `mix`% of a concept colour (key of THEMES, e.g. "c-w") over --surface-2.
 * Returns { mix, dark, light }: tokens "ink" | "surface" per theme. Mix is capped at MAX_MIX and lowered
 * (never the contrast) until both themes reach 4.5:1; at 0% the plain ink-on-surface-2 pair passes.
 */
export function fillLabel(concept, mix) {
  for (let m = Math.min(Math.max(mix, 0), MAX_MIX); m >= 0; m -= 1) {
    const picks = Object.fromEntries(
      Object.entries(THEMES).map(([name, t]) => [name, bestLabel(t, mixHex(t["surface-2"], t[concept], m))]),
    );
    if (Object.values(picks).every((p) => p.ratio >= MIN_CONTRAST)) return { mix: m, dark: picks.dark.token, light: picks.light.token };
  }
  return { mix: 0, dark: "ink", light: "ink" };
}

// Inline style for a Matrix fill cell: the CSS reads --fill-*.
export const fillStyle = (concept, mix) => {
  const f = fillLabel(concept, mix);
  return {
    "--fill-concept": `var(--${concept})`,
    "--fill-mix": `${f.mix}%`,
    "--fill-label-dark": `var(--${f.dark})`,
    "--fill-label-light": `var(--${f.light})`,
  };
};
