import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ImportantIcon, MotionIcon, SettingsIcon, ThemeIcon } from "./SettingsIcons.jsx";
import { useImportantOnly } from "./useImportantMode.js";

// Hover intent: pointer must rest 120ms to open; leaving waits 250ms so card can be reached. WCAG 1.4.13 hoverable.
export const HOVER_OPEN_MS = 120;
export const HOVER_CLOSE_MS = 250;

// One icon-only toggle. Name = aria-label = title (same words as top bar / sidebar toggles).
// locked: aria-disabled, still focusable (OS forces reduced motion), onClick still announces why.
function Tool({ label, pressed, locked, describedBy, onClick, children }) {
  return (
    <button
      type="button"
      className="ctl ctl-icon rail-tool"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-disabled={locked ? "true" : undefined}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

// No settings from Layout (rail rendered alone): no footer at all, nothing inert to mislead.
export function RailSettings({ settings }) {
  return settings ? <SettingsCard {...settings} /> : null;
}

// One `open`: click/Enter/Space toggles, no open-on-focus. Mouse/pen hover opens too; `sticky` = click-pinned.
// Card mounts only while open, next in DOM: Tab enters it only then; no dup names, no dangling aria-controls.
function SettingsCard({ theme, onTheme, reduced, locked, describedBy, onMotion }) {
  const { on: important, set: setMode } = useImportantOnly();
  const cardId = useId();
  const regionRef = useRef(null);
  const buttonRef = useRef(null);
  const cardRef = useRef(null);
  const timer = useRef(0);
  const sticky = useRef(false);
  const [open, setOpen] = useState(false);
  const nextTheme = theme === "dark" ? "light" : "dark";

  useEffect(() => () => clearTimeout(timer.current), []);

  // Every close path: drop pending hover timer and the click pin.
  const shut = useCallback(() => {
    clearTimeout(timer.current);
    sticky.current = false;
    setOpen(false);
  }, []);

  // While open: Escape closes (also hover-only open, focus on page); focus returns to Settings only if it was inside.
  // Outside pointerdown closes: Safari does not focus buttons on click, so blur alone misses it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (regionRef.current?.contains(document.activeElement)) buttonRef.current?.focus(); // internal move: blur handler ignores it
      shut();
    };
    const onDown = (e) => {
      if (!regionRef.current?.contains(e.target)) shut();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, shut]);

  // Touch has no hover: its tap arrives as click. After Escape no timer runs: shut until pointer leaves and enters again.
  const enter = (e) => {
    if (e.pointerType === "touch") return;
    clearTimeout(timer.current); // also cancels a pending close
    if (open) return;
    timer.current = setTimeout(() => setOpen(true), HOVER_OPEN_MS);
  };
  const leave = (e) => {
    if (e.pointerType === "touch") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // Click-opened stays. Focus inside card stays too: closing would drop it to body.
      if (sticky.current || cardRef.current?.contains(document.activeElement)) return;
      setOpen(false);
    }, HOVER_CLOSE_MS);
  };
  // Focus moved to a real element outside footer: close. relatedTarget null = window blur or Safari
  // click on a button (no focus): ignore, outside pointerdown covers pointer users.
  const focusOut = (e) => {
    if (e.relatedTarget && !regionRef.current?.contains(e.relatedTarget)) shut();
  };
  // Open by click or key: pin. Open by hover only: click pins it. Pinned: click closes.
  const toggle = () => {
    clearTimeout(timer.current);
    if (open && sticky.current) return shut();
    sticky.current = true;
    setOpen(true);
  };

  return (
    <div ref={regionRef} className="rail-settings" onPointerEnter={enter} onPointerLeave={leave} onBlur={focusOut}>
      <button
        ref={buttonRef}
        type="button"
        className="ctl ctl-icon rail-tool rail-settings-btn"
        aria-label="Settings"
        title="Settings"
        aria-expanded={open}
        aria-controls={open ? cardId : undefined}
        onClick={toggle}
      >
        <SettingsIcon />
      </button>
      {open && (
        <div ref={cardRef} id={cardId} role="group" aria-label="Settings" className="rail-card">
          <Tool label="Reduce motion" pressed={reduced} locked={locked} describedBy={describedBy} onClick={() => onMotion(reduced ? "full" : "reduced")}>
            <MotionIcon reduced={reduced} />
          </Tool>
          <Tool label={`Switch to ${nextTheme} theme`} onClick={() => onTheme(nextTheme)}>
            <ThemeIcon theme={theme} />
          </Tool>
          <Tool label="Important only" pressed={important} onClick={() => setMode(important ? "full" : "important")}>
            <ImportantIcon on={important} />
          </Tool>
        </div>
      )}
    </div>
  );
}
