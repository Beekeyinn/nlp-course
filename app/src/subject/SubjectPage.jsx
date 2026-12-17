import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { pageById, topicById, unitById } from "../../../js/curriculum.js";
import { isImportantSubject } from "../../../js/importance.js";
import { Intuition } from "../sections/Intuition.jsx";
import { TitleRow } from "../shell/ImportantTag.jsx";
import { Theory } from "../sections/Theory.jsx";
import { WorkItOut } from "../sections/WorkItOut.jsx";
import { progress } from "../state/progress.js";
import { SectionBoundary } from "./SectionBoundary.jsx";
import { hintDomId, panelDomId, presentTabs, tabDomId, TAB_OF } from "./groups.js";
import { subjectNumber } from "./numbering.js";
import { presentSections, sectionTitle } from "./sections.js";
import { StudiedMark } from "./StudiedMark.jsx";
import { SubjectTabs } from "./SubjectTabs.jsx";
import "./subject.css";

function Crumbs({ subject }) {
  const page = pageById[subject.id];
  const topic = page && topicById[page.topicId];
  const unit = page && unitById[page.unitId];
  if (!unit || !topic) return null;
  return (
    <nav aria-label="Breadcrumb" className="crumbs">
      <Link to={`/${unit.id}`}>Unit {unit.no} · {unit.title}</Link>
      <span aria-hidden="true"> › </span>
      <span>{topic.no} {topic.title}</span>
    </nav>
  );
}

const NO_VALUES = {}; // stable identity: memo below must not see a new {} each render

/** Instant scroll (never smooth: DESIGN decision). ifPast: only when the section is above the pinned bars. False when not mounted. */
function jump(id, ifPast) {
  const el = document.getElementById(id);
  if (!el || el.closest("[hidden]")) return false; // inactive panel: no layout, scroll would no-op; wait for unhide
  const barsBottom = document.querySelector(".subject-tabs")?.getBoundingClientRect().bottom ?? 0;
  if (!ifPast || el.getBoundingClientRect().top < barsBottom) el.scrollIntoView({ block: "start" });
  return true;
}

/**
 * Subject page body (Layout owns <main>). bound = bind() result; figures.intuition is the
 * live figure; sections = ready nodes for see/check/exam/practise. Three tabs; only the active one mounts.
 */
export function SubjectPage({ subject, bound, figures = {}, sections = {} }) {
  const { section } = useParams();
  const navigate = useNavigate();
  const values = bound?.values ?? NO_VALUES;
  const ids = presentSections(subject, sections);
  const tabs = presentTabs(ids);
  const order = tabs.flatMap((t) => t.sections); // display order: Learn, Understand, Exam (DESIGN 1.7)
  // Units 1-4 only: Theory sub-topics lead with its page position (primitive, so the memo below stays stable).
  const theoryNo = subjectNumber(subject.id) !== null ? order.indexOf("theory") + 1 || undefined : undefined;
  // Route section picks the tab; else the first present one (Learn).
  const [picked, setPicked] = useState(() => (ids.includes(section) ? TAB_OF[section] : tabs[0]?.id));
  const tab = tabs.find((t) => t.id === picked) ?? tabs[0];
  // Tabs visited so far: stay mounted (state survives), hidden when inactive. Page is keyed by subject.id, so a new subject starts empty.
  const [seen, setSeen] = useState([]);
  const mounted = tab ? [...new Set([...seen, tab.id])] : seen; // active tab mounts on its first render
  useEffect(() => {
    if (tab && !seen.includes(tab.id)) setSeen((s) => [...s, tab.id]);
  }, [tab, seen]);
  const handled = useRef(null); // last route section already handled
  const pending = useRef(null); // { id, ifPast }: scroll to run once its tab is mounted

  // Home offers "Continue where you left off": remember the subject opened last.
  useEffect(() => progress.setLast(subject.id), [subject.id]);

  // Element nodes are built once; only the active tab's mount.
  const body = useMemo(
    () => ({
      theory: <Theory items={subject.theory} values={values} secNo={theoryNo} />,
      intuition: <Intuition intuition={subject.intuition} images={subject.images} values={values} Figure={figures.intuition} />,
      work: <WorkItOut workItOut={subject.workItOut} values={values} />,
      see: sections.see,
      check: sections.check,
      exam: sections.exam,
      practise: sections.practise,
    }),
    [subject, values, theoryNo, figures.intuition, sections.see, sections.check, sections.exam, sections.practise],
  );

  // Route param -> its tab + instant scroll, no URL change, no focus steal. Unknown: keep current tab.
  const key = ids.join("|");
  useLayoutEffect(() => {
    if (!section) {
      // Bare route after a tab was picked (sidebar link to this subject): back to the first tab.
      if (handled.current) {
        handled.current = null;
        setPicked(tabs[0]?.id);
      }
      return;
    }
    if (handled.current === section || !ids.includes(section)) return;
    handled.current = section;
    pending.current = { id: section, ifPast: false };
    setPicked(TAB_OF[section]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, key]);

  // After each render: run the queued scroll once its section is mounted (a new tab mounts on the re-render).
  useLayoutEffect(() => {
    const p = pending.current;
    if (p && jump(p.id, p.ifPast)) pending.current = null;
  });

  // Focus stays on the tab (APG). Scroll to the tab's first section only when it is above the pinned bars.
  const select = (tabId) => {
    const first = tabs.find((t) => t.id === tabId).sections[0];
    handled.current = first; // the route change this causes needs no second scroll
    pending.current = jump(first, true) ? null : { id: first, ifPast: true }; // not mounted yet (other tab): scroll after re-render
    setPicked(tabId);
    navigate(`/${subject.id}/${first}`, { replace: true });
  };

  const multi = tabs.length > 1;

  return (
    <div className="page subject-page">
      <header className="subject-head">
        <Crumbs subject={subject} />
        <TitleRow important={isImportantSubject(subject.id)}>
          <h1>{subject.title}</h1>
        </TitleRow>
      </header>
      {tab ? (
        <>
          {multi && <SubjectTabs tabs={tabs} active={tab.id} mounted={mounted} onSelect={select} />}
          {/* One tab only: no tablist, so no tab roles either. */}
          {tabs.filter((t) => mounted.includes(t.id)).map((t) => (
            <div
              key={t.id}
              id={panelDomId(t.id)}
              className="subject-panel"
              hidden={t.id !== tab.id} // out of a11y tree + tab order; state kept
              {...(multi ? { role: "tabpanel", "aria-labelledby": tabDomId(t.id), tabIndex: 0 } : {})}
            >
              {multi && t.sections.length > 1 && (
                <p id={hintDomId(t.id)} className="subject-tab-hint">
                  In this tab: {t.sections.map((id) => sectionTitle(id, subject)).join(", ")}
                </p>
              )}
              {t.sections.map((id) => (
                <section id={id} key={id} className="subject-section" aria-labelledby={`${id}-h`}>
                  <h2 id={`${id}-h`} tabIndex={-1}>
                    {/* Number = place in tab order across the page (Learn 1-2, Understand 3-5, Exam 6-7). */}
                    <span className="sec-no" aria-hidden="true">{order.indexOf(id) + 1}</span>
                    {sectionTitle(id, subject)}
                  </h2>
                  <SectionBoundary id={id}>{body[id]}</SectionBoundary>
                </section>
              ))}
            </div>
          ))}
          <StudiedMark id={subject.id} />
        </>
      ) : (
        <p className="subject-empty">Nothing to show for this subject yet.</p>
      )}
    </div>
  );
}
