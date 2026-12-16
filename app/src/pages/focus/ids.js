import { pageById, topicById, unitById } from "../../../../js/curriculum.js";
import { MOCK_OLD_PAGE, MOCK_PAGE, MOCK_TITLE } from "../../../../js/focus/mockIds.js";

/** True for every Exam focus route id: the section, a topic or paper page, a group or the papers list. */
export const isFocusId = (id) => id === MOCK_PAGE || id === MOCK_OLD_PAGE || unitById[id]?.id === "focus" || pageById[id]?.unitId === "focus" || topicById[id]?.unitId === "focus";

/** Which page an id is: overview, group, papers, topic or paper; null when it is not a focus id. */
export function focusView(id) {
  if (!isFocusId(id)) return null;
  if (id === MOCK_PAGE || id === MOCK_OLD_PAGE) return "mock";
  if (id === "focus" || id === "focus-start") return "overview";
  if (id === "focus-papers") return "papers";
  const page = pageById[id];
  if (page?.view === "topic" || page?.view === "paper") return page.view;
  return topicById[id]?.groupId ? "group" : null;
}

/** Title the page's h1 shows: the page title, else the topic (group) title. */
export const focusTitle = (id) => (id === MOCK_PAGE || id === MOCK_OLD_PAGE ? MOCK_TITLE : pageById[id]?.title ?? topicById[id]?.title ?? unitById[id]?.title ?? id);
