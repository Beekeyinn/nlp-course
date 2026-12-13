// Concept motion: Web Animations API helpers for what changes inside a figure. No page or scroll choreography (DESIGN.md s5).
// Reduced motion (OS or topbar switch) or no WAAPI: nothing animates, the element is already at its end state.
import { reducedMotion, tokenMs } from "./env.js";

const DONE = { finished: Promise.resolve(), playState: "finished", finish() {}, cancel() {} };
const last = new WeakMap(); // el -> newest Animation
const ticking = new WeakMap(); // el -> running tween handle

const easeOf = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "ease";
const quiet = (el) => reducedMotion() || typeof el.animate !== "function";

// animate(el, keyframes, { dur = "--dur-beat", ease = "--ease-in-out", delay = 0, scope }) -> Animation | stub. keyframes = start state, el styles = end.
// dur/ease: token name or ms/CSS value. scope: Set collecting live animations. Newest wins: prior animation on el finished first, never queued.
export function animate(el, keyframes, { dur = "--dur-beat", ease = "--ease-in-out", delay = 0, scope } = {}) {
  last.get(el)?.finish();
  if (quiet(el)) return DONE;
  const a = el.animate(keyframes, {
    duration: typeof dur === "number" ? dur : tokenMs(dur, 480),
    easing: ease.startsWith("--") ? easeOf(ease) : ease,
    delay,
    fill: "backwards", // a delayed start must not flash the end state first
  });
  last.set(el, a);
  scope?.add(a);
  const drop = () => scope?.delete(a);
  a.addEventListener("finish", drop);
  a.addEventListener("cancel", drop);
  a.finished.catch(() => {}); // cancel() rejects .finished
  return a;
}

/** delay of the i-th item in a sequence: --stagger apart, whole run capped at cap ms (so a long list never drags). */
export const stagger = (i, cap = 700) => Math.min(i * tokenMs("--stagger", 60), cap);

// draw(el, opts): stroke grows from the path start to its end (arc head to dependent, edge, back-pointer). el: line, path, polyline.
// Falls back to a plain fade when the geometry has no length yet (detached, display none).
export function draw(el, { dur = "--dur-beat", ease = "--ease-out", delay = 0, scope } = {}) {
  let len = 0;
  try {
    len = el.getTotalLength();
  } catch {
    /* not rendered: fade instead */
  }
  if (!len) return animate(el, [{ opacity: 0 }], { dur, ease, delay, scope });
  return animate(el, [{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { dur, ease, delay, scope });
}

// tween(el, from, to, { dur, delay, fmt, scope }): text of el counts from -> to (ease-out). fmt(n) -> string.
// Newest wins: a running tween on el jumps to its end first. Reduced motion: final text at once. handle.cancel() also jumps to the end.
export function tween(el, from, to, { dur = "--dur-beat", delay = 0, fmt = String, scope } = {}) {
  ticking.get(el)?.cancel();
  const end = () => void (el.textContent = fmt(to));
  if (reducedMotion() || !Number.isFinite(from) || !Number.isFinite(to) || from === to) return end(), DONE;
  const ms = typeof dur === "number" ? dur : tokenMs(dur, 480);
  const t0 = performance.now() + delay;
  let raf = 0;
  const handle = {
    finished: Promise.resolve(),
    playState: "running",
    finish: () => handle.cancel(),
    cancel() {
      cancelAnimationFrame(raf);
      handle.playState = "finished";
      scope?.delete(handle);
      if (ticking.get(el) === handle) ticking.delete(el);
      end();
    },
  };
  const step = (now) => {
    if (!el.isConnected) return handle.cancel();
    const k = Math.min(1, Math.max(0, (now - t0) / ms));
    if (k >= 1) return handle.cancel();
    el.textContent = fmt(from + (to - from) * (1 - (1 - k) ** 3));
    raf = requestAnimationFrame(step);
  };
  el.textContent = fmt(from);
  ticking.set(el, handle);
  scope?.add(handle);
  raf = requestAnimationFrame(step);
  return handle;
}

// FLIP for moved items. snap(root) before the DOM change, flip(root, before) after: every [data-k] present in both slides from its old
// place to its new one. Running animations under root are finished first, so rects are never read mid-flight.
export function snap(root, sel = "[data-k]") {
  root.getAnimations?.({ subtree: true }).forEach((a) => {
    try {
      a.finish();
    } catch {
      /* infinite or already idle */
    }
  });
  return new Map([...root.querySelectorAll(sel)].map((el) => [el.dataset.k, el.getBoundingClientRect()]));
}

/** flip(root, before, { sel, dur, ease, scope }) -> Set of elements that moved (the caller skips its own entrance animation for these). */
export function flip(root, before, { sel = "[data-k]", dur = "--dur-beat", ease = "--ease-in-out", scope } = {}) {
  const moved = new Set();
  if (reducedMotion()) return moved;
  for (const el of root.querySelectorAll(sel)) {
    const b = before.get(el.dataset.k);
    if (!b) continue;
    const a = el.getBoundingClientRect();
    const [dx, dy] = [b.left - a.left, b.top - a.top];
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    animate(el, [{ transform: `translate(${dx}px, ${dy}px)` }], { dur, ease, scope });
    moved.add(el);
  }
  return moved;
}

/** The helpers bound to one Set of live animations (ctx.motion): the shell cancels the Set when the page unmounts. */
export const scoped = (scope) => ({
  animate: (el, keyframes, o) => animate(el, keyframes, { ...o, scope }),
  draw: (el, o) => draw(el, { ...o, scope }),
  tween: (el, from, to, o) => tween(el, from, to, { ...o, scope }),
  flip: (root, before, o) => flip(root, before, { ...o, scope }),
  snap,
  stagger,
  live: () => !reducedMotion(), // false: skip decor that only exists to be animated
});
