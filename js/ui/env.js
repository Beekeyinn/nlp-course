// Theme + motion environment. Every browser API is touched lazily.

const THEME_KEY = "nlp.theme";
const subs = new Set();

const media = (q) =>
  typeof matchMedia === "function"
    ? matchMedia(q)
    : { matches: false, addEventListener() {}, removeEventListener() {} };

/** Apply stored theme, else the OS preference. Call once at startup. */
export function initTheme() {
  let t = null;
  try {
    t = localStorage.getItem(THEME_KEY);
  } catch {
    /* storage blocked: fall through to OS preference */
  }
  if (t !== "light" && t !== "dark") t = media("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = t;
}

/** { get(): "light"|"dark", set(t), toggle(), onChange(fn) -> unsubscribe }. set() persists. */
export const theme = {
  get: () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
  set(t) {
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      /* storage blocked: theme still applies for this page */
    }
    subs.forEach((fn) => fn(t));
  },
  toggle() {
    theme.set(theme.get() === "dark" ? "light" : "dark");
  },
  onChange(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
};

/** True when the user asked for reduced motion (read live, never cached). */
export const reducedMotion = () => media("(prefers-reduced-motion: reduce)").matches;

/** Subscribe to reduced-motion changes; returns unsubscribe. */
export function onReducedMotionChange(fn) {
  const m = media("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
}

const tokenCache = new Map();
let tokenWatch = false;

/** Read duration token (e.g. "--dur-packet") in ms; fallback if unset. Cached: called per animation frame. Cache clears on theme or reduced-motion change. */
export function tokenMs(name, fallback) {
  if (!tokenWatch) {
    tokenWatch = true;
    theme.onChange(() => tokenCache.clear());
    media("(prefers-reduced-motion: reduce)").addEventListener("change", () => tokenCache.clear());
  }
  if (!tokenCache.has(name)) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const n = parseFloat(v);
    tokenCache.set(name, Number.isFinite(n) ? (v.endsWith("ms") ? n : v.endsWith("s") ? n * 1000 : n) : null);
  }
  return tokenCache.get(name) ?? fallback;
}
