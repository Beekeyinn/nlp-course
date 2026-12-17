import { useEffect, useRef, useState } from "react";

// Gate: heavy figure waits till near viewport. One-shot, 200px margin, no props. No IO = now. saveData = never (table only).
// Focus inside = now; focus lands on note or live stage after swap.
const MARGIN = "200px";
const saver = () => Boolean(globalThis.navigator?.connection?.saveData);

/** true once rootRef element is near viewport; stays true. */
export function useNear(rootRef, landOn = ".gfx-note, .gfx-stage[tabindex]") {
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined" && !saver());
  const held = useRef(false); // focus sat inside at open
  useEffect(() => {
    const el = rootRef.current;
    if (near || !el || saver()) return undefined;
    const open = () => {
      held.current = true;
      setNear(true);
    };
    if (el.contains(document.activeElement)) {
      open();
      return undefined;
    }
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: MARGIN });
    io.observe(el);
    el.addEventListener("focusin", open);
    return () => {
      io.disconnect();
      el.removeEventListener("focusin", open);
    };
  }, [near, rootRef]);
  // Table that held focus is gone: land on note or stage.
  useEffect(() => {
    if (!near || !held.current) return;
    held.current = false;
    rootRef.current?.querySelector(landOn)?.focus();
  }, [near, rootRef, landOn]);
  return near;
}
