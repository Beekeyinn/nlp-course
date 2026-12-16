import { useCallback, useEffect, useRef, useState } from "react";

// Pixels of the pinned bars (topbar + tabs), read from the published tokens.
function barsPx() {
  const cs = getComputedStyle(document.documentElement);
  return (parseFloat(cs.getPropertyValue("--topbar-h")) || 0) + (parseFloat(cs.getPropertyValue("--tabs-h")) || 0);
}

/**
 * Reading line: third below bars at scroll start, viewport bottom at scroll end.
 * Active = last section with top at or above it; else first.
 */
function pickActive(ids) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  const bars = barsPx();
  const top = bars + (window.innerHeight - bars) / 3;
  const line = top + p * (window.innerHeight - top);
  let hit = ids[0];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= line) hit = id;
  }
  return hit;
}

/**
 * Scroll-spy state. pin(id) sets active at once and holds until the next user input
 * (wheel, touchmove, keydown); the scroll a click triggers does not release it.
 */
export function useScrollSpyState(ids) {
  const [active, setActive] = useState(ids[0] ?? null);
  const pinned = useRef(false);
  const key = ids.join("|");

  const pin = useCallback((id) => {
    pinned.current = true;
    setActive(id);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !ids.length) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!pinned.current) setActive(pickActive(ids));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const release = () => {
      pinned.current = false;
    };

    update(); // initial state from the current scroll position
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    window.addEventListener("keydown", release);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("keydown", release);
    };
    // ids identity changes every render; key is its content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { active, pin };
}
