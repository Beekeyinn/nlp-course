import { scaleLinear } from "d3-scale";
import { fmt } from "../../../js/ui/format.js";

// 0..1 -> 0..100 bar width; clamped so float overshoot (1.0000000000000002) stays in its track.
export const bar = scaleLinear().domain([0, 1]).range([0, 100]).clamp(true);

// Plain clamp, no rounding.
export const clampTo = (n, min, max) => Math.min(max, Math.max(min, n));

// Round, then clamp: whole-number inputs.
export const clampInt = (n, min, max) => clampTo(Math.round(n), min, max);

// Typed text is a whole number inside [min, max]. Empty or fractional text is not.
export const wholeIn = (text, min, max) =>
  text.trim() !== "" && Number.isInteger(Number(text)) && Number(text) >= min && Number(text) <= max;

// Integers print bare, everything else through fmt.
export const showNum = (x) => (Number.isInteger(x) ? String(x) : fmt(x));

// Count text. 10,000 and up: thousands commas (same as bind values.c); below: bare.
export const groupCount = (n) => (n >= 10000 ? n.toLocaleString("en-US") : String(n));
