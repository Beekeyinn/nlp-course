// motion (framer) entry for figures. Import ONLY from lazy figure chunks: it is not in the entry chunk (bundle guard).
// L1 only (DESIGN 5): transform and opacity, one step = --dur-step. Reduced motion = duration 0 = end state at once.
// Only domAnimation features: no layout or drag animation, no idle loop. strict: a bare motion.* element throws; use m.*.
import { createElement, useMemo } from "react";
import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { useReduced } from "./useReduced.js";

export { m };

/** Spread on every m.* so nothing animates on arrival (DESIGN 5): first paint is the end state. Motion cannot default this. */
export const still = Object.freeze({ initial: false });

/**
 * Wrap a figure once: <Motion><m.g {...still} animate={...} transition={useStepTransition()} /></Motion>.
 * Also forces motion's own reduced-motion net on, so a forgotten transition still snaps transforms.
 * Reduced: default transition is duration 0 too, so a bare animate prop (no transition) lands at once, any value type.
 */
export function Motion({ children }) {
  const ok = useMotionOk();
  return createElement(LazyMotion, { features: domAnimation, strict: true }, createElement(MotionConfig, ok ? { reducedMotion: "never" } : { reducedMotion: "always", transition: { duration: 0 } }, children));
}

/** False under OS or site reduced motion. Live. */
export const useMotionOk = () => !useReduced();

/** transition for one concept move. Tokens read when motion turns ok (not at reduced, where they collapse). */
export function useStepTransition() {
  const ok = useMotionOk();
  return useMemo(() => {
    if (!ok) return { duration: 0 };
    const cs = getComputedStyle(document.documentElement);
    const raw = cs.getPropertyValue("--dur-step").trim();
    const ms = raw.endsWith("ms") ? parseFloat(raw) : parseFloat(raw) * 1000;
    // Missing or odd token: instant, never NaN (motion would throw or skip).
    if (!Number.isFinite(ms) || ms < 0) return { duration: 0 };
    const ease = /cubic-bezier\(([^)]+)\)/.exec(cs.getPropertyValue("--ease-out"))?.[1].split(",").map(Number);
    return { duration: ms / 1000, ...(ease?.length === 4 && ease.every(Number.isFinite) ? { ease } : {}) };
  }, [ok]);
}
