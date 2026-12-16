import { useEffect } from "react";
import { Link } from "react-router";
import { subjectsOf, topicById } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { FigureBoundary } from "../figures/FigureBoundary.jsx";
import { Network } from "../figures/Network.jsx";
import { ImportantDot, ImportantTag, TitleRow } from "../shell/ImportantTag.jsx";
import { familyStyle } from "../styles/families.js";
import { SourceCount, TopicRef } from "./TopicRef.jsx";
import { UnitOverviewStub } from "./UnitOverviewStub.jsx";
import { UnitRef } from "./UnitRef.jsx";
import { ImportantEmpty, TopicsCount, useUnitTopics } from "./unitImportant.jsx";
import { carry } from "./unitFocus.js";
import { unitMaps } from "./unitMaps.js";
import "./unit.css";

/** Unit page. A unit with a concept map gets the map plus topic lists; the rest keep the stub. */
export function UnitOverview({ unit }) {
  const map = Object.hasOwn(unitMaps, unit.id) ? unitMaps[unit.id] : null;
  const view = useUnitTopics(unit);
  const { all: topicIds, shown: shownTopics, shownSubjects } = view;

  // Loading h1 held focus when it unmounted: carry it to this page's h1. Otherwise leave focus alone.
  useEffect(() => {
    if (!carry.v) return;
    carry.v = false;
    const h1 = document.querySelector("main h1");
    if (!h1) return;
    h1.tabIndex = -1;
    h1.focus({ preventScroll: true });
  }, [unit.id]);

  if (!map) return <UnitOverviewStub unit={unit} />;

  const subjects = subjectsOf(unit.id);

  if (topicIds.length === 0) {
    return (
      <div className="page" style={familyStyle(unit.id)}>
        <h1 className="fam-rule" tabIndex={-1}>
          Unit {unit.no}: {unit.title}
        </h1>
        <UnitRef unitId={unit.id} />
        <p>This unit has not been written yet.</p>
      </div>
    );
  }

  return (
    <div className="page unit" style={familyStyle(unit.id)}>
      <header className="unit-head">
        <h1 className="fam-rule" tabIndex={-1}>
          Unit {unit.no}: {unit.title}
        </h1>
        <UnitRef unitId={unit.id} />
        <p className="unit-intro">
          {topicIds.length} topics, {subjects.length} subjects, about {unit.hours} hours.
        </p>
      </header>

      <section aria-labelledby="unit-map">
        <h2 id="unit-map">Concept map</h2>
        <p className="unit-note">An arrow from A to B means A feeds B. Select a box to open that subject.
          {view.on ? " The map shows all subjects, including ones not marked important." : ""}
        </p>
        <FigureBoundary label={`${unit.title} concept map`} where="below" resetKey={unit.id}>
          <Network nodes={map.nodes} edges={map.edges} label={`Concept map of unit ${unit.no}`} />
        </FigureBoundary>
      </section>

      <section aria-labelledby="unit-topics">
        <h2 id="unit-topics" tabIndex={-1}>Topics</h2>
        <TopicsCount {...view} />
        <ImportantEmpty {...view} />
        <div className="unit-topics">
          {shownTopics.map((tid) => {
            const topic = topicById[tid];
            const items = shownSubjects.filter((s) => s.topicId === tid);
            return (
              <section key={tid} className="unit-topic" aria-labelledby={`t-${tid}`}>
                <TitleRow important={isImportantTopic(tid)}>
                  <h3 id={`t-${tid}`}>
                    <span className="unit-no">{topic.no}</span> {topic.title}
                    <SourceCount topicId={tid} />
                  </h3>
                </TitleRow>
                <TopicRef topicId={tid} />
                <ul className="unit-subjects">
                  {items.map((s) => (
                    <li key={s.id} data-important={isImportantSubject(s.id) || undefined}>
                      {isImportantSubject(s.id) ? <ImportantDot /> : null}
                      <span className="unit-no">{s.no}</span> <Link to={`/${s.id}`}>{s.title}</Link>
                      {isImportantSubject(s.id) ? <ImportantTag /> : null}
                    </li>
                  ))}
                </ul>
                {topic.checkId ? (
                  <p>
                    <Link className="unit-check" to={`/${topic.checkId}`}>
                      Check this topic
                    </Link>
                  </p>
                ) : null}
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
