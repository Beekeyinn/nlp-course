import { useCallback, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { focusPageId, pageById } from "../../../../js/curriculum.js";
import { isImportantSubject } from "../../../../js/importance.js";
import { clock } from "../../../../js/core/mockexam.js";
import { plural } from "../../../../js/focus/format.js";
import { paperScore } from "../../../../js/focus/score.js";
import { restoreMock } from "../../../../js/focus/mock.js";
import { loadAttempt, readSkills, skillCount, skillIsOn, withSkill, writeSkills } from "../../../../js/focus/storage.js";
import { MathText } from "../../math/MathText.jsx";
import { ImportantTag, TitleRow } from "../../shell/ImportantTag.jsx";

/** Breadcrumb of the parent pages: items = [{ to, label }]. The h1 names the current page, so it is not repeated. */
export function Crumb({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="fo-crumb">
      <ol>
        {items.map((it) => (
          <li key={it.label}>
            <Link to={it.to}>{it.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Skill ticks of the whole page, kept in this browser. set() saves at once; saved turns false when storage refuses. */
export function useSkills() {
  const [skills, setSkills] = useState(readSkills);
  const [saved, setSaved] = useState(true);
  const latest = useRef(skills);
  const set = useCallback((topicId, i, on) => {
    const next = withSkill(latest.current, topicId, i, on);
    latest.current = next;
    setSkills(next);
    setSaved(writeSkills(next));
  }, []);
  return { skills, saved, set };
}

/** Message shown while skill ticks could not be written. Not mounted otherwise. */
export function SaveNote({ saved }) {
  return saved ? null : <p role="status" className="fo-warn">Not saved: this browser blocked storage. Your ticks stay until you leave the page.</p>;
}

/** The skills checklist of one topic, a closed or open disclosure with a "n of m ready" counter. */
export function SkillBox({ topic, skills, onSet, open = false }) {
  const total = topic.skills.length;
  const base = useId();
  return (
    <details className="fo-skillbox" open={open || undefined}>
      <summary className="disc">
        <span>What you must be able to do</span>
        <span className="fo-count">{`${skillCount(skills, topic.id)} of ${total} ready`}</span>
      </summary>
      <ul className="fo-skills">
        {topic.skills.map((text, i) => (
          <li key={i}>
            <input id={`${base}-${i}`} type="checkbox" className="fo-check" checked={skillIsOn(skills, topic.id, i)} onChange={(e) => onSet(topic.id, i, e.target.checked)} />
            <label htmlFor={`${base}-${i}`}>
              <MathText text={text} />
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Links to the subjects that teach a focus topic, each with its Important pill when the subject is on the priority list. */
export function LearnLinks({ subjects }) {
  return (
    <div className="fo-learnrow">
      <p className="fo-lab">Learn it</p>
      <ul className="fo-learn">
        {subjects.map((s) => (
          <li key={s.id}>
            <Link to={`/${s.id}`}>{pageById[s.id]?.title ?? s.title}</Link>
            {isImportantSubject(s.id) ? <ImportantTag /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A focus topic on the overview and group pages: why it is asked, skills, where to learn it, and the practice link. */
export function TopicCard({ topic, level, skills, onSet, questionCount }) {
  const hid = useId();
  const H = `h${level}`;
  const important = topic.subjects.some((s) => isImportantSubject(s.id));
  return (
    <article className="fo-topic" aria-labelledby={hid}>
      <TitleRow important={important} dot={false}>
        <H id={hid}>{topic.title}</H>
      </TitleRow>
      <p className="fo-why">
        <MathText text={topic.why} />
      </p>
      <SkillBox topic={topic} skills={skills} onSet={onSet} />
      <LearnLinks subjects={topic.subjects} />
      {questionCount ? (
        <p>
          <Link className="fo-btn" to={`/${focusPageId(topic.id)}`}>
            {`Practise ${plural(questionCount, "sample question")}`}
          </Link>
        </p>
      ) : (
        <p className="fo-hint">No sample questions for this topic yet.</p>
      )}
    </article>
  );
}

/** One line telling where a saved attempt of a paper stands, or "" when there is none. */
export function attemptLine(paper) {
  const a = loadAttempt(paper.id);
  if (!a) return "";
  return a.phase === "review" ? `Marked: ${paperScore(paper, a)} of ${paper.totalMarks}` : `In progress: ${clock(a.elapsedMs)} used of ${paper.durationMinutes}:00`;
}

/** Link to the mock exam page with its saved-attempt line, when there is one. */
export function MockCard() {
  const saved = restoreMock();
  const status = saved ? attemptLine(saved) : "";
  return (
    <div className="fo-mock">
      <p>
        <Link className="fo-btn" to="/focus-mock">
          Take a mock exam
        </Link>
      </p>
      <p className="fo-meta">{`A new paper every time: six questions drawn from the sample questions, attempt any 5, 50 marks in 90 minutes, with a guide for each 18-minute slot.${status ? ` ${status}` : ""}`}</p>
    </div>
  );
}

/** The three timed papers as a list of links with their size and the saved-attempt line. */
export function PaperList({ papers }) {
  return (
    <ul className="fo-papers">
      {papers.map((p, i) => {
        const status = attemptLine(p);
        return (
          <li key={p.id}>
            <Link to={`/focus-paper-${i + 1}`}>{p.title}</Link>
            <span className="fo-meta">{`${plural(p.questions.length, "question")}, attempt ${p.attempt}, ${p.totalMarks} marks${status ? `. ${status}` : ""}`}</span>
          </li>
        );
      })}
    </ul>
  );
}
