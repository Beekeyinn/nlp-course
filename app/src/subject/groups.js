// Subject-page tabs: which section lives in which tab. Tab order = key order below.
export const TAB_LABELS = { learn: "Learn", understand: "Understand", exam: "Exam" };

export const TAB_OF = {
  theory: "learn",
  work: "learn",
  intuition: "understand",
  see: "understand",
  check: "understand",
  exam: "exam",
  practise: "exam",
};

// DOM ids. "tab-"/"panel-" prefix: tab id "exam" must not clash with section id "exam".
export const tabDomId = (tab) => `tab-${tab}`;
export const panelDomId = (tab) => `panel-${tab}`;
export const hintDomId = (tab) => `hint-${tab}`; // "In this tab: ..." line inside the panel

/** Tabs with at least one present section. ids = present section ids in canonical order; each tab keeps that order. */
export function presentTabs(ids) {
  return Object.keys(TAB_LABELS)
    .map((id) => ({ id, label: TAB_LABELS[id], sections: ids.filter((s) => TAB_OF[s] === id) }))
    .filter((t) => t.sections.length > 0);
}
