import { subjectsOf, topicById } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { useImportantOnly } from "../shell/useImportantMode.js";
import "./unit.css";

// Heading id that takes focus when a recovery button unmounts.
const focusId = "unit-topics";

// Shared by UnitOverview + UnitOverviewStub: one filter, one count line, one empty state.
// shownSubjects = list pages render (filter by topicId); counts derive from it, so count and list cannot drift.
export function useUnitTopics(unit) {
  const { on, set } = useImportantOnly();
  const all = unit.topicIds.filter((tid) => topicById[tid]);
  const shown = on ? all.filter(isImportantTopic) : all;
  const subjects = subjectsOf(unit.id);
  const subjectsAll = subjects.filter((s) => all.includes(s.topicId));
  const shownSubjects = on
    ? subjectsAll.filter((s) => shown.includes(s.topicId) && isImportantSubject(s.id))
    : subjectsAll;
  return { on, set, all, shown, shownSubjects, subjectsAll: subjectsAll.length, subjectsShown: shownSubjects.length };
}

// Mode off via announcing setter, then focus heading sync: button unmounts, focus must stay in section.
function showAll(set) {
  set("full");
  document.getElementById(focusId)?.focus();
}

// Count line + recovery button. Empty unit: empty state says it, so no count.
export function TopicsCount({ on, shown, all, subjectsShown, subjectsAll, set }) {
  if (!on || shown.length === 0) return null;
  return (
    <p className="topics-count">
      <span>
        Showing {shown.length} of {all.length} topics and {subjectsShown} of {subjectsAll} subjects (important only).
      </span>
      <button type="button" className="ctl" onClick={() => showAll(set)}>
        Show all topics and subjects
      </button>
    </p>
  );
}

// Empty state + recovery; button unmounts, so focus goes to the topics heading.
export function ImportantEmpty({ on, shown, set }) {
  if (!on || shown.length > 0) return null;
  return (
    <p>
      Important only is on, and this unit has no important topics.{" "}
      <button type="button" className="ctl" onClick={() => showAll(set)}>
        Show all topics
      </button>
    </p>
  );
}
