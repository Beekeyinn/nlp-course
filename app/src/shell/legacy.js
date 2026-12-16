// Old-site part ids -> new section ids. Used by the section route redirect.
export const SECTIONS = ["theory", "intuition", "work", "see", "check", "exam", "practise"];

const LEGACY = { theory: "theory", dataflow: "see", step: "see", exam: "exam", trainer: "practise" };

/** New section id, mapped legacy part id, or null when unknown. Never throws. */
export function mapLegacySection(part) {
  if (SECTIONS.includes(part)) return part;
  return Object.hasOwn(LEGACY, part) ? LEGACY[part] : null;
}
