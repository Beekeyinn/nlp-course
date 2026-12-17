import { useLayoutEffect, useState } from "react";

/**
 * True while el scrolls sideways. Re-measures on: content change (dep), box or content
 * resize, font load. +1 tolerates rounding. dep re-runs when the element (re)mounts.
 */
export function useOverflow(ref, dep) {
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      setOver(false);
      return undefined;
    }
    let live = true;
    const measure = () => {
      if (live && el.clientWidth > 0) setOver(el.scrollWidth > el.clientWidth + 1); // zero = hidden panel: keep last value
    };
    measure();
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      // Inner box: width follows content, so the outer box alone never fires.
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }
    const fonts = document.fonts;
    fonts?.ready.then(measure);
    fonts?.addEventListener?.("loadingdone", measure);
    return () => {
      live = false;
      ro?.disconnect();
      fonts?.removeEventListener?.("loadingdone", measure);
    };
  }, [ref, dep]);
  return over;
}
