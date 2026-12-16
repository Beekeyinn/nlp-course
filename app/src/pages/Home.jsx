import { Link } from "react-router";
import { focusSection, pageById, subjectsOf, topics, units } from "../../../js/curriculum.js";
import { importantSubjects, isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { MIGRATED_SUBJECTS } from "../../../js/units/migrated.js";
import { SUBJECT_IDS, useLastOpened, useStudiedMap } from "../state/progress.js";
import { familyStyle } from "../styles/families.js";
import "./home.css";

// Built = the subject is migrated (the registry holds exactly these ids; the registry itself stays out of the entry chunk).
const BUILT = new Set(MIGRATED_SUBJECTS);
const isBuilt = (id) => BUILT.has(id);

function buildState(unit) {
  const subjects = subjectsOf(unit.id);
  const built = subjects.filter((s) => isBuilt(s.id)).length;
  if (built === 0) return "Not built yet";
  if (built === subjects.length) return "Built";
  return `${built} of ${subjects.length} subjects built`;
}

// The topics that hold an important subject (16), in teaching order.
const IMPORTANT_TOPICS = topics.filter((t) => isImportantTopic(t.id));

// One strip row: topic link to its first important subject not yet studied (else the first), and its own count.
function ImportantTopic({ topic, studied }) {
  const subs = topic.subjectIds.filter(isImportantSubject);
  const done = subs.filter((id) => studied[id]).length;
  const target = subs.find((id) => !studied[id]) ?? subs[0];
  return (
    <li className="home-imp-item">
      <Link to={`/${target}`}>
        <span className="nav-no">{topic.no}</span> {topic.title}
      </Link>
      <span className="home-imp-count">
        {done === subs.length ? (
          <span className="home-tick" aria-hidden="true">
            {"\u2713"}
          </span>
        ) : null}
        {`${done} of ${subs.length} important subjects studied`}
      </span>
    </li>
  );
}

function UnitCard({ unit, studied }) {
  const subjects = subjectsOf(unit.id);
  const done = subjects.filter((s) => studied[s.id]).length;
  return (
    <li className="home-card" style={familyStyle(unit.id)}>
      <h3>
        <span className="fam-dot" aria-hidden="true" />
        <Link to={`/${unit.id}`}>
          Unit {unit.no}: {unit.title}
        </Link>
      </h3>
      <p className="home-meta">
        {unit.hours} hours · {unit.topicIds.length} topics
      </p>
      <p className="home-meta">
        {done} of {subjects.length} subjects studied
      </p>
      <p className="home-state">{buildState(unit)}</p>
    </li>
  );
}

export function Home() {
  const studied = useStudiedMap();
  const lastId = useLastOpened();
  const last = lastId && pageById[lastId];
  const done = Object.keys(studied).length;
  const total = SUBJECT_IDS.length;
  const impTotal = importantSubjects.length;
  const impLeft = importantSubjects.filter((id) => !studied[id]).length;
  const first = units[0];
  return (
    <div className="page home">
      <h1>AIAC 536 NLP Study</h1>
      <p>Visual notes for the Kathmandu University NLP exam.</p>

      <p>
        {last ? (
          <Link to={`/${last.id}`} className="home-continue">
            Continue where you left off: {last.no} {last.title}
          </Link>
        ) : (
          <Link to={`/${first.id}`} className="home-continue">
            Start with Unit {first.no}: {first.title}
          </Link>
        )}
      </p>

      <section aria-labelledby="home-progress-h" className="home-progress">
        <h2 id="home-progress-h">Your progress</h2>
        <p>
          {done} of {total} subjects studied
        </p>
        <div className="home-meter" aria-hidden="true">
          <span className="home-meter-done" style={{ width: `${(100 * done) / total}%` }} />
          <span className="home-meter-imp" style={{ width: `${(100 * impLeft) / total}%` }} />
        </div>
        <ul className="home-legend">
          <li>
            <span className="home-key home-key-done" aria-hidden="true" />
            {`Studied: ${done}`}
          </li>
          <li>
            <span className="home-key home-key-imp" aria-hidden="true" />
            {`Important, not studied yet: ${impLeft} of ${impTotal}`}
          </li>
        </ul>
      </section>

      <section aria-labelledby="home-imp-h" className="home-imp">
        <h2 id="home-imp-h">Start with the important topics</h2>
        <p>{`These ${IMPORTANT_TOPICS.length} topics are the most likely exam questions. Each link opens its first important subject you have not studied yet.`}</p>
        <ul className="home-imp-list">
          {IMPORTANT_TOPICS.map((t) => (
            <ImportantTopic key={t.id} topic={t} studied={studied} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-focus-h">
        <h2 id="home-focus-h">Exam focus</h2>
        <p>
          <Link to={`/${focusSection.id}`}>Exam focus: what to prepare</Link>
        </p>
      </section>

      <section aria-labelledby="home-units-h">
        <h2 id="home-units-h">Units</h2>
        <ul className="home-cards">
          {units.map((u) => (
            <UnitCard key={u.id} unit={u} studied={studied} />
          ))}
        </ul>
      </section>
    </div>
  );
}
