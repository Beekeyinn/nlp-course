import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router";
import { familyStyle } from "../styles/families.js";
import { railUnits } from "./Sidebar.jsx";
import { ImportantDot } from "./ImportantTag.jsx";
import { RailSettings } from "./RailSettings.jsx";
import { SidebarIcon } from "./SidebarIcon.jsx";
import { useImportantOnly } from "./useImportantMode.js";

// Slim rail, wide screen, sidebar collapsed. One link per unit; Important only drops units like sidebar (railUnits).
// settings: Layout's theme and motion props for the Settings card; absent = no Settings footer (rail rendered alone).
export function UnitRail({ onExpand, settings }) {
  const { pageId: id = "" } = useParams();
  const { on: important, set: setMode } = useImportantOnly();
  const { rows, current } = railUnits(id, important);
  const navRef = useRef(null);
  const expandRef = useRef(null);
  // Bring current link into view by moving rail's own scrollTop only; scrollIntoView could scroll page.
  // Sticky Expand covers top strip: treat its bottom as visible top. ceil: never 1px short.
  // Settings footer is a sibling below nav, so nav.bottom already clears it.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const fit = () => {
      const el = nav.querySelector("[aria-current]");
      if (!el) return;
      const n = nav.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const top = Math.max(n.top, expandRef.current?.getBoundingClientRect().bottom ?? n.top);
      if (r.top < top) nav.scrollTop -= Math.ceil(top - r.top);
      else if (r.bottom > n.bottom) nav.scrollTop += Math.ceil(r.bottom - n.bottom);
    };
    fit();
    // Rail height changes on window resize and --topbar-h change: observe nav, refit. No RO (jsdom): skip.
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [id, important]);
  // Show-all button unmounts on click: park focus on Expand (always mounted) first, then drop the mode.
  const showAll = () => {
    expandRef.current?.focus();
    setMode("full");
  };
  // Plain tab order: <=9 links, no roving. Name "Unit N, Title" starts with visible "Unit N"; aria-label, no tooltip.
  // Family square = shape, number = signal. No width animation.
  // Wrapper = sticky column, no overflow: nav scrolls, footer (Settings) pinned DOM-last so Tab follows the visual order.
  // aside = landmark for footer, like full sidebar's aside (display:none while rail shows: one complementary visible).
  return (
    <aside className="rail-wrap" aria-label="Collapsed sidebar">
      <nav ref={navRef} className="unit-rail" aria-label={important ? "Units, important only" : "Units"}>
        <button ref={expandRef} type="button" className="ctl ctl-icon rail-expand" aria-label="Expand contents" title="Expand contents" aria-expanded="false" onClick={onExpand}>
          <SidebarIcon open={false} />
        </button>
        {/* Mode on: real 44px exit. Label starts with visible text (WCAG 2.5.3). */}
        {important && (
          <button type="button" className="ctl rail-mode" aria-label="Show all units, turn off Important only" onClick={showAll}>
            <ImportantDot />
            <span aria-hidden="true">Show all</span>
          </button>
        )}
        <ul>
          {rows.map((u) => (
            <li key={u.id}>
              <Link
                to={`/${u.id}`}
                className="rail-unit"
                style={familyStyle(u.id)}
                aria-label={`Unit ${u.no}, ${u.title}`}
                aria-current={u.id === current ? (id === u.id ? "page" : "true") : undefined}
              >
                <span className="rail-cap">Unit</span>
                <span className="rail-num">
                  <span className="fam-dot" aria-hidden="true" />
                  {u.no}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <RailSettings settings={settings} />
    </aside>
  );
}
