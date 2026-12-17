// Rail settings glyphs. Same grid as SidebarIcon: 24 box, stroke 2, round caps, currentColor.
// Decorative: button owns name. currentColor = light, dark, forced colours (ButtonText). 1.5rem scales with root font.
function Glyph({ children, ...rest }) {
  return (
    <svg
      width="1.5rem"
      height="1.5rem"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

// Gear. Settings button.
export function SettingsIcon() {
  return (
    <Glyph data-icon="settings">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </Glyph>
  );
}

// Two waves. Slash across = motion reduced (shape carries state, not colour).
export function MotionIcon({ reduced }) {
  return (
    <Glyph data-icon="motion" data-state={reduced ? "reduced" : "full"}>
      <path d="M3 9c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0" />
      <path d="M3 16c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0" />
      {reduced && <path d="M4 4l16 16" />}
    </Glyph>
  );
}

// Shows the TARGET theme (dark now = sun, light now = moon): glyph, name "Switch to X theme" and top bar text agree.
// data-state stays the CURRENT theme.
export function ThemeIcon({ theme }) {
  return (
    <Glyph data-icon="theme" data-state={theme}>
      {theme === "dark" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </>
      ) : (
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      )}
    </Glyph>
  );
}

// Gold dot in a ring: same dot as ImportantDot on the Show all button. Off = hollow centre, on = gold fill (CSS .rail-imp[data-on]).
export function ImportantIcon({ on }) {
  return (
    <Glyph className="rail-imp" data-icon="important" data-state={on ? "on" : "off"} data-on={on || undefined}>
      <circle cx="12" cy="12" r="10" />
      <circle className="rail-imp-dot" cx="12" cy="12" r="4" />
    </Glyph>
  );
}
