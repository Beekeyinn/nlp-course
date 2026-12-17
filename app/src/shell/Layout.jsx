import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { PageNav } from "./PageNav.jsx";
import { Sidebar } from "./Sidebar.jsx";
import { UnitRail } from "./UnitRail.jsx";
import { SidebarIcon } from "./SidebarIcon.jsx";
import { MotionToggle, ThemeToggle } from "./ThemeToggle.jsx";
import { topicById } from "../../../js/curriculum.js";
import { isImportantTopic } from "../../../js/importance.js";
import { ImportantModeContext, useImportantMode } from "./useImportantMode.js";
import { useMotion, useOsReduced } from "./useMotion.js";
import { useStoredChoice } from "./useStoredChoice.js";
import { useTheme } from "./useTheme.js";
import "./shell.css";

const SITE = "AIAC 536 NLP Study";
const RAIL = ["open", "rail"]; // old site's rail-state key, same values; "rail" = slim unit rail (once: hidden)
const NARROW = "(max-width: 48rem)"; // drawer breakpoint, DESIGN.md 4.2

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return narrow;
}

export function Layout() {
  const [theme, setTheme] = useTheme();
  const [motion, setMotion] = useMotion();
  const osReduced = useOsReduced();
  const reduced = osReduced || motion === "reduced"; // the OS wins; the switch only adds
  const [important, setImportant] = useImportantMode();
  const importantOn = important === "important";
  const [rail, setRail] = useStoredChoice("nlp.rail", RAIL, "open");
  const narrow = useNarrow();
  const [drawer, setDrawer] = useState(false);
  const [status, setStatus] = useState("");

  // Announcing setter: every mode change (sidebar switch, empty-state button) lands here.
  // Count in text + clear-then-set so a repeat of identical text still re-announces.
  const announceTimer = useRef(0);
  useEffect(() => () => clearTimeout(announceTimer.current), []);
  const setMode = useCallback(
    (m) => {
      setImportant(m);
      const n = Object.keys(topicById).filter(isImportantTopic).length;
      const text =
        m === "important"
          ? `Contents and unit pages now show important topics only (${n} topics)`
          : "Contents and unit pages now show all topics";
      setStatus("");
      clearTimeout(announceTimer.current);
      announceTimer.current = setTimeout(() => setStatus(text), 60);
    },
    [setImportant],
  );
  const importantCtx = useMemo(() => ({ on: importantOn, set: setMode }), [importantOn, setMode]);
  // One handler per switch, shared by top bar and rail Settings card: same state, same announcement.
  const onMotion = useCallback(
    (m) => {
      if (osReduced) {
        setStatus("Your device asks for reduced motion, so it stays on");
        return;
      }
      setMotion(m);
      setStatus(m === "reduced" ? "Motion reduced" : "Motion on");
    },
    [osReduced, setMotion],
  );
  const onTheme = useCallback(
    (t) => {
      setTheme(t);
      setStatus(`${t === "light" ? "Light" : "Dark"} theme on`);
    },
    [setTheme],
  );
  const motionNote = reduced ? (osReduced ? "motion-note motion-why" : "motion-note") : undefined;
  const barRef = useRef(null);
  const menuRef = useRef(null);
  const { pathname } = useLocation();
  const pageKey = pathname.split("/")[1] ?? "";
  const prevKey = useRef(null);

  // Publish measured top bar height; sticky offsets and scroll-padding read it.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const publish = () => document.documentElement.style.setProperty("--topbar-h", `${bar.offsetHeight}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  // Page change (not section change, not first load): title, close drawer, queue h1 focus.
  const pendingFocus = useRef(false);
  useEffect(() => {
    const h1 = document.querySelector("main h1");
    if (h1) document.title = h1.textContent === SITE ? SITE : `${h1.textContent} | ${SITE}`; // Home h1 is the site name: do not double it
    if (h1 && prevKey.current !== null && prevKey.current !== pageKey) pendingFocus.current = true;
    prevKey.current = pageKey;
    setDrawer(false);
  }, [pageKey]);

  const modal = narrow && drawer; // drawer open: background inert
  // Focus h1 only once main is not inert; focus() on inert is a silent no-op.
  useEffect(() => {
    if (!pendingFocus.current || modal) return;
    const h1 = document.querySelector("main h1");
    if (!h1) return;
    pendingFocus.current = false;
    h1.tabIndex = -1;
    h1.focus({ preventScroll: true }); // else focus scrolls back to top over a #/<subject>/<section> jump
    setStatus(h1.textContent);
  }, [pageKey, modal]);

  // Widened past the breakpoint: forget the drawer, or narrowing again would reopen it.
  useEffect(() => {
    if (!narrow) setDrawer(false);
  }, [narrow]);

  const focusTimer = useRef(0);
  useEffect(() => () => clearTimeout(focusTimer.current), []);

  const showSidebar = narrow ? drawer : rail === "open";
  const showRail = !narrow && rail === "rail"; // narrow keeps the drawer only
  const closeDrawer = useCallback((returnFocus) => {
    setDrawer(false);
    // Header is inert until the next commit: focus after it lifts.
    if (returnFocus) {
      clearTimeout(focusTimer.current);
      focusTimer.current = setTimeout(() => menuRef.current?.focus());
    }
  }, []);
  const onMenu = () => (narrow ? setDrawer((d) => !d) : setRail(rail === "open" ? "rail" : "open"));

  return (
    <ImportantModeContext.Provider value={importantCtx}>
      <a
        className="skip-link"
        href="#main"
        inert={modal}
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to main content
      </a>
      <header className="topbar" ref={barRef} inert={modal}>
        <button
          type="button"
          ref={menuRef}
          className="ctl ctl-icon"
          aria-label="Contents"
          title="Contents"
          aria-expanded={showSidebar}
          onClick={onMenu}
        >
          <SidebarIcon open={showSidebar} />
        </button>
        <Link to="/" className="site-name">
          {SITE}
        </Link>
        <div className="topbar-controls">
          <MotionToggle
            reduced={reduced}
            locked={osReduced}
            describedBy={motionNote}
            onChange={onMotion}
          />
          <ThemeToggle theme={theme} onChange={onTheme} />
        </div>
        {reduced && (
          <p className="topbar-note">
            <span id="motion-note">Reduced: every figure shows each step at once. Use Back and Next to move through it.</span>
            {osReduced && (
              <>
                {" "}
                <span id="motion-why">Your device asks for reduced motion, so this stays on.</span>
              </>
            )}
          </p>
        )}
      </header>
      <div className="shell" data-sidebar={showSidebar ? "open" : "closed"} data-rail={showRail || undefined}>
        {showRail && (
          <UnitRail
            settings={{ theme, onTheme, reduced, locked: osReduced, describedBy: motionNote, onMotion }}
            onExpand={() => {
              menuRef.current?.focus(); // rail button unmounts: park focus on Contents first
              setRail("open");
            }}
          />
        )}
        <Sidebar overlay={narrow} open={showSidebar} onClose={closeDrawer} />
        {modal && <div className="scrim" onClick={() => closeDrawer(true)} aria-hidden="true" />}
        <main id="main" tabIndex={-1} inert={modal}>
          <Outlet />
          <PageNav />
        </main>
      </div>
      <footer className="site-footer" inert={modal}>{SITE}. Study notes, computed live from editable inputs.</footer>
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>
    </ImportantModeContext.Provider>
  );
}
