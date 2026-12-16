import { useEffect, useLayoutEffect, useState } from "react";
import { useStoredChoice } from "./useStoredChoice.js";

const MOTION = ["full", "reduced"];
const QUERY = "(prefers-reduced-motion: reduce)";
const osOn = () => typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;

/** True while the operating system asks for reduced motion. Live. */
export function useOsReduced() {
  const [os, setOs] = useState(osOn);
  useEffect(() => {
    const mq = typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null;
    const sync = () => setOs(osOn());
    sync();
    if (mq?.addEventListener) mq.addEventListener("change", sync);
    else mq?.addListener?.(sync);
    return () => {
      if (mq?.removeEventListener) mq.removeEventListener("change", sync);
      else mq?.removeListener?.(sync);
    };
  }, []);
  return os;
}

/**
 * [motion, setMotion]: the site switch only. Persists "nlp.motion"; "reduced" sets <html data-motion="reduced">.
 * The OS preference is separate (base.css, useReduced) and always wins: the switch can only add reduction.
 * Layout shows reduced = os || motion === "reduced" (R84).
 */
export function useMotion() {
  const [motion, setMotion] = useStoredChoice("nlp.motion", MOTION, "full");
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (motion === "reduced") root.dataset.motion = "reduced";
    else delete root.dataset.motion;
  }, [motion]);
  return [motion, setMotion];
}
