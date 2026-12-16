import { useId } from "react";
import { Link } from "react-router";
import { pageById, topicById } from "../../../../js/curriculum.js";
import { focusGroups, focusTopics, papers, questionsByTopic } from "../../../../js/focus/index.js";
import { plural } from "../../../../js/focus/format.js";
import { skillCount } from "../../../../js/focus/storage.js";
import { familyStyle } from "../../styles/families.js";
import { Crumb, MockCard, PaperList, SaveNote, TopicCard, useSkills } from "./parts.jsx";

// Group id "fg-u4" -> unit "u4" -> family colour (chrome only).
const groupFamily = (group) => familyStyle(group.id.replace(/^fg-/, ""));
const countOf = (t) => questionsByTopic[t.id]?.length ?? 0;

const FACTS = [
  ["Exam", "50 marks, 90 minutes, any 5 of 6 questions"],
  ["Here", `${plural(focusTopics.length, "focus topic")}, ${plural(focusTopics.reduce((n, t) => n + countOf(t), 0), "sample question")}, ${plural(papers.length, "timed paper")}`],
];

// Group section: its topics with their skills, subjects and practice link.
function Group({ group, level, skills, onSet }) {
  const hid = useId();
  return (
    <section id={group.id.replace(/^fg-/, "")} className="fo-group" style={groupFamily(group)} aria-labelledby={hid}>
      <h2 id={hid} className="fam-rule">
        <Link to={`/focus-${group.id}`}>{group.title}</Link>
      </h2>
      {group.topics.map((t) => (
        <TopicCard key={t.id} topic={t} level={level} skills={skills} onSet={onSet} questionCount={countOf(t)} />
      ))}
    </section>
  );
}

function Papers() {
  const hid = useId();
  return (
    <section id="papers" className="fo-group" aria-labelledby={hid}>
      <h2 id={hid}>
        <Link to="/focus-papers">Sample papers</Link>
      </h2>
      <p>Three full papers in the exam's format, with a 90-minute timer you can pause. Answers stay hidden until you finish; then mark yourself against the model answers.</p>
      <PaperList papers={papers} />
      <MockCard />
    </section>
  );
}

/** #/focus: every focus group with its topics, then the timed papers. */
export function FocusOverview() {
  const { skills, saved, set } = useSkills();
  const totalSkills = focusTopics.reduce((n, t) => n + t.skills.length, 0);
  const ready = focusTopics.reduce((n, t) => n + skillCount(skills, t.id), 0);
  return (
    <div className="page focus">
      <h1 tabIndex={-1}>{pageById.focus.title}</h1>
      <p className="fo-lede">
        The topics most likely to be asked, in syllabus order. For each one: why it comes up, what you must be able to do, where to learn it, and sample questions written in the exam's style.
      </p>
      <dl className="fo-facts">
        {FACTS.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="fo-how">
        <li>Work down the list. Tick a skill when you can do it from memory, without notes.</li>
        <li>Open a topic to answer its sample questions. Try the question first; the model answer, marking scheme and common mistakes stay closed until you ask.</li>
        <li>Finish with a timed paper: six questions, attempt five, 90 minutes.</li>
      </ul>
      <p className="fo-progress">
        <output>{`${ready} of ${totalSkills} skills ready`}</output> (ticks are saved in this browser)
      </p>
      <SaveNote saved={saved} />
      {focusGroups.map((g) => (
        <Group key={g.id} group={g} level={3} skills={skills} onSet={set} />
      ))}
      <Papers />
    </div>
  );
}

/** #/focus-fg-uN: one group, its topics as h2 cards. */
export function FocusGroup({ id }) {
  const group = focusGroups.find((g) => `focus-${g.id}` === id);
  const { skills, saved, set } = useSkills();
  return (
    <div className="page focus" style={groupFamily(group)}>
      <Crumb items={[{ to: "/focus", label: "Exam focus" }]} />
      <h1 className="fam-rule" tabIndex={-1}>{topicById[id].title}</h1>
      <SaveNote saved={saved} />
      {group.topics.map((t) => (
        <TopicCard key={t.id} topic={t} level={2} skills={skills} onSet={set} questionCount={countOf(t)} />
      ))}
    </div>
  );
}

/** #/focus-papers: the timed papers on a page of their own. */
export function FocusPapers() {
  return (
    <div className="page focus">
      <Crumb items={[{ to: "/focus", label: "Exam focus" }]} />
      <h1 tabIndex={-1}>{topicById["focus-papers"].title}</h1>
      <p>Three full papers in the exam's format, six questions each, attempt any five, 50 marks in 90 minutes. The timer can be paused. Answers stay hidden until you finish; then mark yourself against the model answers.</p>
      <PaperList papers={papers} />
      <MockCard />
    </div>
  );
}
