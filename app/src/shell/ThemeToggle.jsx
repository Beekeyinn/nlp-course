// Name states the action; visible text names the target theme (label-in-name holds).
export function ThemeToggle({ theme, onChange }) {
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="ctl" aria-label={`Switch to ${next} theme`} onClick={() => onChange(next)}>
      {next === "light" ? "Light theme" : "Dark theme"}
    </button>
  );
}

// Lives in sidebar/drawer top, always mounted (focus never lost). Same switch pattern: constant name "Important only", state in aria-pressed, visible on/off aria-hidden.
export function ImportantToggle({ on, onChange }) {
  return (
    <button type="button" className="ctl" aria-pressed={on} onClick={() => onChange(on ? "full" : "important")}>
      Important only<span aria-hidden="true">: {on ? "on" : "off"}</span>
    </button>
  );
}

// Switch semantics via aria-pressed: constant name "Reduce motion", state in pressed.
// The visible on/off is aria-hidden so the name never flips (it would double-announce with pressed).
// reduced = site switch OR OS setting. locked = OS is the cause: the switch cannot lift it, so it
// stays on, aria-disabled (still focusable), and describedby carries the note and the reason.
export function MotionToggle({ reduced, locked = false, describedBy, onChange }) {
  return (
    <button
      type="button"
      className="ctl"
      aria-pressed={reduced}
      aria-disabled={locked ? "true" : undefined}
      aria-describedby={describedBy}
      onClick={() => onChange(reduced ? "full" : "reduced")}
    >
      Reduce motion<span aria-hidden="true">: {reduced ? "on" : "off"}</span>
    </button>
  );
}
