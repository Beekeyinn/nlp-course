// Canvas and WebGL cannot read var(). Resolve token names ("--c-q") to the computed colour and re-read on theme flip.
// Tokens must be plain colours (hex): three and Konva parse no color-mix() or oklch().
import { useRef, useSyncExternalStore } from "react";

/** Bad author data (token, shape, vector, step). Boundaries rethrow it so the figure's own error shows: never a silent 2D swap. */
export const dataError = (msg) => Object.assign(new Error(msg), { name: "FigureDataError" });
export const isDataError = (e) => e?.name === "FigureDataError";

/** Throws a data error for an empty or missing token: a typo must fail loud, not draw black. */
export const readTokens = (names, el = document.documentElement) => {
  const cs = getComputedStyle(el);
  const out = {};
  for (const n of names) {
    const v = cs.getPropertyValue(n).trim();
    if (!v) throw dataError(`Figure: token ${String(n)} is missing or empty`);
    out[n] = v;
  }
  return out;
};

const same = (a, b) => Object.keys(b).every((k) => a[k] === b[k]);

// One shared observer for every figure: theme flip = <html data-theme> change (shell/useTheme.js), shell untouched.
let version = 0; // bumps on each flip and each new subscriber; a hook re-reads once per bump
const subs = new Set();
let mo = null;
const subscribe = (fn) => {
  version += 1; // theme may have flipped between render and subscribe
  subs.add(fn);
  if (!mo) {
    mo = new MutationObserver(() => {
      version += 1;
      for (const f of [...subs]) f();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  return () => {
    subs.delete(fn);
    if (!subs.size) {
      mo.disconnect();
      mo = null;
    }
  };
};

// {name: colour}. Store snapshot: flip = one frame, no old/new mix. Same values = same object. Name change re-reads same render. Empty token throws.
export function useTokenColours(names) {
  const key = names.join("|");
  const cache = useRef(null);
  const read = () => {
    const c = cache.current;
    if (c && c.key === key && c.version === version) return c.colours;
    const colours = readTokens(names);
    cache.current = { key, version, colours: c && c.key === key && same(c.colours, colours) ? c.colours : colours };
    return cache.current.colours;
  };
  return useSyncExternalStore(subscribe, read, read);
}

const FORCED = "(forced-colors: active)";
const subForced = (fn) => {
  const mq = window.matchMedia?.(FORCED);
  mq?.addEventListener?.("change", fn);
  return () => mq?.removeEventListener?.("change", fn);
};
const forcedNow = () => Boolean(window.matchMedia?.(FORCED)?.matches);

/** True while Windows High Contrast or another forced-colours mode is on. Live. A canvas ignores it, so figures show their plain twin. */
export const useForcedColors = () => useSyncExternalStore(subForced, forcedNow, () => false);
