import { Link } from "react-router";
import { topicById } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { ImportantDot, ImportantTag, TitleRow } from "../shell/ImportantTag.jsx";
import { familyStyle } from "../styles/families.js";
import { SourceCount, TopicRef } from "./TopicRef.jsx";
import { UnitRef } from "./UnitRef.jsx";
import { ImportantEmpty, TopicsCount, useUnitTopics } from "./unitImportant.jsx";

// Fallback for a unit with no map (UnitOverview picks it): lists the unit's topics and subjects as links.
export function UnitOverviewStub({ unit }) {
  const view = useUnitTopics(unit);
  return (
    <div className="page" style={familyStyle(unit.id)}>
      <h1 className="fam-rule">
        Unit {unit.no}: {unit.title}
      </h1>
      <UnitRef unitId={unit.id} />
      {/* h2 = focus target for empty-state button. */}
      <h2 id="unit-topics" tabIndex={-1}>Topics</h2>
      <TopicsCount {...view} />
      <ImportantEmpty {...view} />
      {view.shown.map((tid) => {
        const topic = topicById[tid];
        const subjects = view.shownSubjects.filter((s) => s.topicId === tid);
        return (
          <section key={tid} aria-labelledby={`t-${tid}`}>
            <TitleRow important={isImportantTopic(tid)}>
              <h3 id={`t-${tid}`} className="unit-stub-topic">
                <Link to={`/${tid}`}>{topic.title}</Link>
                <SourceCount topicId={tid} />
              </h3>
            </TitleRow>
            <TopicRef topicId={tid} />
            <ul className="unit-subjects">
              {subjects.map((s) => (
                <li key={s.id} data-important={isImportantSubject(s.id) || undefined}>
                  {isImportantSubject(s.id) ? <ImportantDot /> : null}
                  <Link to={`/${s.id}`}>{s.title}</Link>
                  {isImportantSubject(s.id) ? (
                    <>
                      {" "}
                      <ImportantTag />
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
