// Prev/Next order. Pure, no DOM. One curriculum walk -> flat list; pageNav(id) = neighbours.
import { focusSection, pageById, topicById, units } from "../../../js/curriculum.js";
import { isInImportantView } from "../../../js/importance.js";
import { MOCK_OLD_PAGE, MOCK_PAGE, MOCK_TITLE } from "../../../js/focus/mockIds.js";

// inImportantView: kept with Important only on. Home and focus always; rest via isInImportantView.
const SEQ = [];
const add = (id, title, inImportantView) => SEQ.push(Object.freeze({ id, to: id ? `/${id}` : "/", title, inImportantView }));

add("", "Home", true);
for (const u of units) {
  add(u.id, `Unit ${u.no}: ${u.title}`, isInImportantView(u.id)); // same text as the unit h1
  for (const tid of u.topicIds) {
    const t = topicById[tid];
    for (const sid of t.subjectIds) add(sid, `${pageById[sid].no} ${pageById[sid].title}`, isInImportantView(sid)); // "4.2.3 Title", as the sidebar
    add(t.checkId, `${t.title} · Check`, isInImportantView(t.checkId)); // same text as the Check h1
  }
}
for (const tid of focusSection.topicIds) {
  const t = topicById[tid];
  // "focus-start" is the overview topic: its one page is the overview, no group page of its own.
  // Group page h1 = "Unit N: ..." = unit overview h1, so prefix keeps the two link names apart.
  if (tid !== "focus-start") add(tid, t.groupId ? `Exam focus: ${t.title}` : t.title, true);
  for (const pid of t.subjectIds) add(pid, pageById[pid].title, true);
}
add(MOCK_PAGE, MOCK_TITLE, true);

const INDEX = new Map(SEQ.map((e, i) => [e.id, i]));

/** Page id that stands for a route id: topic id -> its Check page; old mock and "focus-start" aliases -> the real page. */
export function canonicalId(id) {
  if (id === MOCK_OLD_PAGE) return MOCK_PAGE;
  if (id === "focus-start") return "focus";
  return topicById[id]?.checkId ?? id;
}

/** The whole order, for tests and tools: [{ id, to, title, inImportantView }]. */
export const pageSequence = () => SEQ.slice();

const plain = (e) => (e ? { id: e.id, to: e.to, title: e.title } : null);

/**
 * { prev, next }: { id, to, title } or null. Id "" = Home. Unknown id: both null, so 404 stays bare.
 * importantOnly always skips hidden pages, even when the current page is hidden.
 */
export function pageNav(routeId, { importantOnly = false } = {}) {
  const at = typeof routeId === "string" ? INDEX.get(canonicalId(routeId)) : undefined;
  if (at === undefined) return { prev: null, next: null };
  const take = (step) => {
    for (let i = at + step; i >= 0 && i < SEQ.length; i += step) if (!importantOnly || SEQ[i].inImportantView) return plain(SEQ[i]);
    return null;
  };
  return { prev: take(-1), next: take(1) };
}
