import { useEffect, useState } from "react";

/**
 * True when el is scrolled to its right end (or does not scroll). Re-reads on scroll, on box or content resize,
 * and when dep changes. +1 tolerates rounding.
 */
export function useScrollEnd(ref, dep) {
  const [end, setEnd] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
    read();
    el.addEventListener("scroll", read, { passive: true });
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(read);
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }
    return () => {
      el.removeEventListener("scroll", read);
      ro?.disconnect();
    };
  }, [ref, dep]);
  return end;
}
