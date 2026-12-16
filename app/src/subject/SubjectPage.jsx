import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { pageById, topicById, unitById } from "../../../js/curriculum.js";
import { isImportantSubject } from "../../../js/importance.js";
import { Intuition } from "../sections/Intuition.jsx";
import { TitleRow } from "../shell/ImportantTag.jsx";
import { Theory } from "../sections/Theory.jsx";
import { WorkItOut } from "../sections/WorkItOut.jsx";
import { progress } from "../state/progress.js";
import { JumpTabs } from "./JumpTabs.jsx";
import { SectionBoundary } from "./SectionBoundary.jsx";
import { subjectNumber } from "./numbering.js";
import { presentSections, sectionTitle } from "./sections.js";
import { StudiedMark } from "./StudiedMark.jsx";
import { useScrollSpyState } from "./useScrollSpy.js";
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

/** Instant jump (never smooth: DESIGN decision), optionally moving focus to the heading. */
function jump(id, focus) {
  document.getElementById(id)?.scrollIntoView({ block: "start" });
  if (focus) document.getElementById(`${id}-h`)?.focus({ preventScroll: true });
}

/**
 * Subject page body (Layout owns <main>). bound = bind() result; figures.intuition is the
 * live figure; sections = ready nodes for see/check/exam/practise.
 */
export function SubjectPage({ subject, bound, figures = {}, sections = {} }) {
  const { section } = useParams();
  const navigate = useNavigate();
  const values = bound?.values ?? NO_VALUES;
  const ids = presentSections(subject, sections);
  const items = ids.map((id) => ({ id, title: sectionTitle(id, subject) }));
  // Units 1-4 only: Theory sub-topics lead with its page position (primitive, so the memo below stays stable).
  const theoryNo = subjectNumber(subject.id) !== null ? ids.indexOf("theory") + 1 || undefined : undefined;
  const { active, pin } = useScrollSpyState(ids);
  const handled = useRef(null); // last route section already scrolled to

  // Home offers "Continue where you left off": remember the subject opened last.
  useEffect(() => progress.setLast(subject.id), [subject.id]);

  // Section bodies are memoised elements: a scroll-spy change re-renders this page, not them.
  const body = useMemo(
    () => ({
      theory: <Theory items={subject.theory} values={values} secNo={theoryNo} />,
      intuition: <Intuition intuition={subject.intuition} values={values} Figure={figures.intuition} />,
      work: <WorkItOut workItOut={subject.workItOut} values={values} />,
      see: sections.see,
      check: sections.check,
      exam: sections.exam,
      practise: sections.practise,
    }),
    [subject, values, theoryNo, figures.intuition, sections.see, sections.check, sections.exam, sections.practise],
  );

  // Route param -> instant scroll, no URL change, no focus steal. Unknown/absent: stay at top.
  const key = ids.join("|");
  useLayoutEffect(() => {
    if (!section || handled.current === section || !ids.includes(section)) return;
    handled.current = section;
    jump(section, false);
    pin(section);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, key]);

  const select = (id) => {
    handled.current = id; // the route change this causes needs no second scroll
    pin(id);
    jump(id, true);
    navigate(`/${subject.id}/${id}`, { replace: true });
  };

  return (
    <div className="page subject-page">
      <header className="subject-head">
        <Crumbs subject={subject} />
        <TitleRow important={isImportantSubject(subject.id)}>
          <h1>{subject.title}</h1>
        </TitleRow>
      </header>
      {ids.length ? (
        <>
          <JumpTabs subjectId={subject.id} items={items} active={active} onSelect={select} />
          {ids.map((id, n) => (
            <section id={id} key={id} className="subject-section" aria-labelledby={`${id}-h`}>
              <h2 id={`${id}-h`} tabIndex={-1}>
                <span className="sec-no" aria-hidden="true">{n + 1}</span>
                {sectionTitle(id, subject)}
              </h2>
              <SectionBoundary id={id}>{body[id]}</SectionBoundary>
            </section>
          ))}
          <StudiedMark id={subject.id} />
        </>
      ) : (
        <p className="subject-empty">Nothing to show for this subject yet.</p>
      )}
    </div>
  );
}
