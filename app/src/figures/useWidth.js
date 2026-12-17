import { useLayoutEffect, useRef, useState } from "react";

// No imports beyond react: Konva2D imports this directly so canvas figures do not pull useFit -> flowGeometry -> the Flow chunk.
/**
 * Live width of ref's element in px. null until measured, and in jsdom where nothing has layout.
 * Re-attaches when the element changes between commits (a scroller that mounts late is still measured).
 */
export function useWidth(ref) {
  const [width, setWidth] = useState(null);
  const seen = useRef(null); // element now observed
  const stop = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === seen.current) return;
    stop.current?.();
    stop.current = null;
    seen.current = el;
    if (!el) {
      setWidth(null);
      return;
    }
    // Zero = hidden tab panel: keep the last width so the figure does not flash natural size when shown.
    const read = () => {
      if (el.clientWidth > 0) setWidth(el.clientWidth);
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    stop.current = () => ro.disconnect();
  });
  // Unmount (and StrictMode's probe): forget the element so the next run observes it again.
  useLayoutEffect(
    () => () => {
      stop.current?.();
      stop.current = null;
      seen.current = null;
    },
    [],
  );
  return width;
}
