// Canonical subject-page sections: fixed order, DESIGN 1.7.
export const SECTION_IDS = ["theory", "intuition", "work", "see", "check", "exam", "practise"];

export const SECTION_TITLES = {
  theory: "Theory",
  intuition: "Intuition",
  work: "Work it out",
  see: "See it",
  check: "Check",
  exam: "Exam",
  practise: "Practise",
};

/** Section heading; "work" renames to "Walk through" for kind "walk". */
export const sectionTitle = (id, subject) =>
  id === "work" && subject?.workItOut?.kind === "walk" ? "Walk through" : SECTION_TITLES[id];

/** Ids present for this subject, canonical order. sections = caller-supplied nodes for see/check/exam/practise. */
export function presentSections(subject, sections = {}) {
  const has = {
    theory: subject?.theory?.length > 0,
    intuition: Boolean(subject?.intuition),
    work: Boolean(subject?.workItOut),
    see: Boolean(sections?.see),
    check: Boolean(sections?.check),
    exam: Boolean(sections?.exam),
    practise: Boolean(sections?.practise),
  };
  return SECTION_IDS.filter((id) => has[id]);
}
