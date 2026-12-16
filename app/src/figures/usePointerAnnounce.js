import { useCallback, useEffect, useMemo, useRef } from "react";

// Silent live region from press to release. flush() reads refs. ref on figure root. hold(): true = pointer down, skip speak. Press on B blurs A: no blur speak. Key press ends press. Stable object.
export function usePointerAnnounce(flush) {
  const ref = useRef(null);
  const down = useRef(false);
  const deferred = useRef(false); // a change was held during this press
  const flushRef = useRef(flush);

  useEffect(() => {
    flushRef.current = flush;
  });

  useEffect(() => {
    const inside = (e) => Boolean(ref.current) && e.target instanceof Node && ref.current.contains(e.target);
    const settle = () => {
      down.current = false;
      if (!deferred.current) return;
      deferred.current = false;
      flushRef.current();
    };
    const onDown = (e) => {
      if (inside(e)) down.current = true;
    };
    const onKey = (e) => {
      if (down.current && inside(e)) settle();
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointerup", settle, true);
    window.addEventListener("pointercancel", settle, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", settle);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", settle, true);
      window.removeEventListener("pointercancel", settle, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", settle);
      down.current = false;
      deferred.current = false;
    };
  }, []);

  const hold = useCallback(() => {
    if (!down.current) return false;
    deferred.current = true;
    return true;
  }, []);

  return useMemo(() => ({ ref, hold }), [hold]);
}
