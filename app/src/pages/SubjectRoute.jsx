import { lazy, Suspense, useLayoutEffect, useRef } from "react";
import { Navigate, useParams } from "react-router";
import { pageById, topicById, unitById } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { MIGRATED_SUBJECTS } from "../../../js/units/migrated.js";
import { mapLegacySection } from "../shell/legacy.js";
import { TitleRow } from "../shell/ImportantTag.jsx";
import { familyStyle } from "../styles/families.js";
import { NotFound } from "./NotFound.jsx";
import { NotMigrated } from "./NotMigrated.jsx";
import { PageLoading } from "./PageLoading.jsx";
import { carry } from "./unitFocus.js";
import { FocusLoading } from "./focus/FocusLoading.jsx";
import { isFocusId } from "./focus/ids.js";

// Lazy: the unit page pulls in @xyflow/react, which must stay out of the entry chunk.
const UnitOverview = lazy(() => import("./UnitOverview.jsx").then((m) => ({ default: m.UnitOverview })));
// Lazy (R89): a subject page and a topic Check page share one chunk with the registry, the sections and KaTeX, none of which the shell, Home or the sidebar need.
const SubjectEntry = lazy(() => import("./SubjectEntry.jsx"));
const TopicQuiz = lazy(() => import("./TopicQuiz.jsx").then((m) => ({ default: m.TopicQuiz })));
// Lazy: the focus pages hold the question bank and the live-value code (js/core), which stay out of the entry chunk.
const FocusRoute = lazy(() => import("./focus/FocusRoute.jsx").then((m) => ({ default: m.FocusRoute })));

// One h1 while the chunk loads (same text the page will show), plus a status.
function UnitLoading({ unit }) {
  const h1 = useRef(null);
  // Heading unmounts when the page arrives: tell the page whether it must carry focus over.
  useLayoutEffect(() => {
    carry.v = false;
    return () => {
      carry.v = document.activeElement === h1.current;
    };
  }, []);
  return (
    <div className="page" style={familyStyle(unit.id)}>
      <h1 ref={h1} className="fam-rule" tabIndex={-1}>
        Unit {unit.no}: {unit.title}
      </h1>
      <p role="status">Loading…</p>
    </div>
  );
}

const MIGRATED = new Set(MIGRATED_SUBJECTS);

// Same h1 text and status as the page shows while its own data loads, so the swap does not move the heading.
const SubjectLoading = ({ id }) => (
  <PageLoading
    head={(ref) => (
      <TitleRow important={isImportantSubject(id)}>
        <h1 ref={ref} tabIndex={-1}>
          {pageById[id].title}
        </h1>
      </TitleRow>
    )}
  />
);

const QuizLoading = ({ topicId }) => (
  <PageLoading
    className="page topic-quiz"
    status="Loading questions…"
    head={(ref) => (
      <header className="quiz-head">
        <TitleRow important={isImportantTopic(topicId)}>
          <h1 ref={ref} tabIndex={-1}>
            {topicById[topicId].title} · Check
          </h1>
        </TitleRow>
      </header>
    )}
  />
);

// Resolve /:pageId[/:section]. Order matters: unit, topic/check, migrated subject, old-site subject, 404.
export function SubjectRoute() {
  const { pageId: id, section } = useParams();

  // Old part id in URL -> replace with new section. Unknown section: no redirect (T7 scrolls to theory).
  if (section) {
    const mapped = mapLegacySection(section);
    if (mapped && mapped !== section) {
      return <Navigate to={`/${encodeURIComponent(id)}/${mapped}`} replace />;
    }
  }

  // Exam focus (overview, group, topic, papers): own pages, before the unit and topic rules below.
  if (isFocusId(id)) {
    return (
      <Suspense fallback={<FocusLoading id={id} />}>
        <FocusRoute key={id} id={id} section={section} />
      </Suspense>
    );
  }

  if (unitById[id]) {
    const unit = unitById[id];
    return (
      <Suspense fallback={<UnitLoading unit={unit} />}>
        <UnitOverview unit={unit} />
      </Suspense>
    );
  }

  const page = pageById[id];
  if (page?.kind === "check" || topicById[id]) {
    // Focus topics have no check page: keep the plain title there.
    const topicId = page?.topicId ?? id;
    if (topicById[topicId]?.checkId) {
      return (
        <Suspense fallback={<QuizLoading topicId={topicId} />}>
          <TopicQuiz key={topicId} topicId={topicId} />
        </Suspense>
      );
    }
    return (
      <div className="page">
        <h1>{page?.title ?? topicById[id].title}</h1>
      </div>
    );
  }

  if (!page) return <NotFound />;
  if (!MIGRATED.has(id)) return <NotMigrated id={id} />;
  // The chunk's own page keys itself by id, so a new subject never inherits the previous one's load state.
  return (
    <Suspense fallback={<SubjectLoading id={id} />}>
      <SubjectEntry id={id} />
    </Suspense>
  );
}
