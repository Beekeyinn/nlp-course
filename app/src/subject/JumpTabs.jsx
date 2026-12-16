import { useLayoutEffect, useRef } from "react";
import { useOverflow } from "../figures/useOverflow.js";

/**
 * Pinned section links. Links not role=tab: sections are one page, not panels (DESIGN 6.2).
 * Publishes its height as --tabs-h so scroll-padding keeps focus clear of the bar.
 */
export function JumpTabs({ subjectId, items, active, onSelect }) {
  const bar = useRef(null);
  const strip = useRef(null);
  const over = useOverflow(strip, items.length);

  useLayoutEffect(() => {
    const el = bar.current;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--tabs-h", `${el.offsetHeight}px`);
    publish();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.setProperty("--tabs-h", "0px");
    };
  }, []);

  // Keep the active tab visible inside the strip only: scrollIntoView would move the page too.
  useLayoutEffect(() => {
    const s = strip.current;
    const cur = s?.querySelector('[aria-current="true"]');
    if (!s || !cur) return;
    const left = cur.offsetLeft - s.offsetLeft;
    if (left < s.scrollLeft) s.scrollLeft = left;
    else if (left + cur.offsetWidth > s.scrollLeft + s.clientWidth) s.scrollLeft = left + cur.offsetWidth - s.clientWidth;
  }, [active]);

  const index = items.findIndex((i) => i.id === active);

  return (
    <div className="jump-bar" ref={bar}>
      <nav aria-label="Sections">
        {/* The scroller is a wrapper, not the ul: a group role on the ul would orphan its list items. Focusable and named only while it scrolls; the links stay tabbable. */}
        <div
          ref={strip}
          className="jump-scroll"
          {...(over ? { tabIndex: 0, role: "group", "aria-label": "Section links (scrolls sideways)" } : {})}
        >
          <ul className="jump-tabs">
            {items.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#/${subjectId}/${id}`}
                  className="jump-tab"
                  aria-current={id === active ? "true" : undefined}
                  onClick={(e) => {
                    // Modified or non-primary click keeps native link behaviour.
                    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    onSelect(id);
                  }}
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <span className="jump-count">{index + 1} of {items.length}</span>
    </div>
  );
}
