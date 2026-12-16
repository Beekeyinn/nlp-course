// Left-panel glyph, Contents + rail Expand. Shows action: open = chevron left (hide), closed = right (show). Static swap.
// Decorative: button owns name. currentColor: light, dark, forced colours.
export function SidebarIcon({ open }) {
  return (
    <svg
      className="sidebar-icon"
      data-state={open ? "open" : "closed"}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path d={open ? "M6.5 10.5 5 12l1.5 1.5" : "M5 10.5 6.5 12 5 13.5"} />
    </svg>
  );
}
