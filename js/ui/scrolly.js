// Scroll sync: the driven beat whose box holds the reading band's centre is current. Reads only; never scrolls, never moves focus.
// Band = 35% to 65% of the height below the sticky bars (--topbar-h + page nav + module bar, via scroll-padding-top).

/**
 * watchBeats({ part, items, isWide, onBeat }) -> { current(), refresh(), destroy() }.
 * items: [{ index, el }] driven beats only; onBeat(index) fires on change while isWide(); current() is -1 until a beat holds the band.
 */
export function watchBeats({ part, items, isWide, onBeat }) {
  let cur = -1;
  let near = false; // part within one screen: scroll handler only works then
  let ticking = false;

  const bars = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;

  function pick() {
    const top = bars();
    const [a, b] = [top + 0.35 * (innerHeight - top), top + 0.65 * (innerHeight - top)];
    const mid = (a + b) / 2;
    let best = -1;
    let bestD = Infinity;
    for (const { index, el } of items) {
      const r = el.getBoundingClientRect();
      if (r.bottom < a || r.top > b) continue; // misses the band
      const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid)); // holds the centre wins
      if (d < bestD) [best, bestD] = [index, d];
    }
    return best;
  }

  function refresh() {
    if (!isWide()) return;
    const i = pick();
    if (i >= 0 && i !== cur) {
      cur = i;
      onBeat(i);
    }
  }

  const onScroll = () => {
    if (!near || ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      refresh();
    });
  };

  // newest entry = current state; on entering the zone read the band at once (a scroll jump or restore may have landed with no scroll event after)
  const io = new IntersectionObserver(
    (entries) => {
      near = entries.at(-1).isIntersecting;
      if (near) refresh();
    },
    { rootMargin: "100% 0px" },
  );
  io.observe(part);
  // "nlp:layout": the shell moved the page or changed its width without a scroll or resize (scroll restore, rail toggle)
  const onLayout = () => near && requestAnimationFrame(refresh);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  addEventListener("nlp:layout", onLayout);

  return {
    current: () => (isWide() ? pick() : -1),
    refresh,
    destroy() {
      io.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("nlp:layout", onLayout);
    },
  };
}
