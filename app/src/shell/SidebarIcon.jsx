// Left-panel glyph, Contents + rail Expand. Shows action: open = chevron left (hide), closed = right (show). Static swap.
// Decorative: button owns name. currentColor: light, dark, forced colours. 1.5rem: scales with root font size.
export function SidebarIcon({ open }) {
  return (
    <svg
      data-state={open ? "open" : "closed"}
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
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d={open ? "m16 15-3-3 3-3" : "m14 9 3 3-3 3"} />
    </svg>
  );
}
