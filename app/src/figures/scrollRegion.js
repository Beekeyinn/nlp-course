// Props for a box that scrolls sideways: keyboard-focusable and named only while it overflows.
export const scrollRegion = (over, label) =>
  over ? { tabIndex: 0, role: "group", "aria-label": `${label} (scrolls sideways)` } : {};
