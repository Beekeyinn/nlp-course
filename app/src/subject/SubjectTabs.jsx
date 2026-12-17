import { useLayoutEffect, useRef, useState } from "react";
import { hintDomId, panelDomId, tabDomId } from "./groups.js";

/** Pinned WAI-ARIA tablist, manual activation: arrows move focus, Enter/Space selects (select mounts tabs + replaceState). */
export function SubjectTabs({ tabs, active, mounted = [active], onSelect }) {
  const bar = useRef(null);
  const [roving, setRoving] = useState(null); // focused tab id; null = focus outside tablist
  const stop = tabs.some((t) => t.id === roving) ? roving : active; // tabindex 0 holder

  useLayoutEffect(() => {
    const el = bar.current;
    const root = document.documentElement;
    // Static bar (short viewport) scrolls away: clears nothing, so 0.
    const publish = () => root.style.setProperty("--tabs-h", `${getComputedStyle(el).position === "sticky" ? el.offsetHeight : 0}px`);
    publish();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    ro?.observe(el);
    window.addEventListener("resize", publish); // height-only resize flips sticky/static, bar size unchanged
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", publish);
      root.style.setProperty("--tabs-h", "0px");
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const n = tabs.length;
    const i = tabs.findIndex((t) => t.id === stop);
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setRoving(tabs[to].id);
    document.getElementById(tabDomId(tabs[to].id))?.focus(); // focus only, no select
  };

  return (
    <div className="subject-tabs" ref={bar}>
      <div
        role="tablist"
        aria-label="Subject sections"
        className="subject-tablist"
        onKeyDown={onKeyDown}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setRoving(null); // left tablist: tab stop back on selected tab
        }}
      >
        {tabs.map(({ id, label, sections }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={tabDomId(id)}
            className="subject-tab"
            aria-selected={id === active}
            aria-controls={mounted.includes(id) ? panelDomId(id) : undefined} // never point at an unmounted panel
            aria-describedby={mounted.includes(id) && sections?.length > 1 ? hintDomId(id) : undefined} // hint only in mounted panel with 2+ sections
            tabIndex={id === stop ? 0 : -1}
            onFocus={() => setRoving(id)}
            onClick={() => onSelect(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
