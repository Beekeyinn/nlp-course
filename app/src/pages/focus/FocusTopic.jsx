import { useId } from "react";
import { pageById, topicById } from "../../../../js/curriculum.js";
import { isImportantSubject } from "../../../../js/importance.js";
import { questionsByTopic, topicById as focusTopicById } from "../../../../js/focus/index.js";
import { MathText } from "../../math/MathText.jsx";
import { SectionBoundary } from "../../subject/SectionBoundary.jsx";
import { TitleRow } from "../../shell/ImportantTag.jsx";
import { QuestionCard } from "./QuestionCard.jsx";
import { Crumb, LearnLinks, SaveNote, SkillBox, useSkills } from "./parts.jsx";

/** #/focus-<topic>: why it is asked, where to learn it, the skills, then the sample questions. */
export function FocusTopic({ id }) {
  const page = pageById[id];
  const topic = focusTopicById[page.focusTopic];
  const group = topicById[page.topicId];
  const qs = questionsByTopic[topic.id] ?? [];
  const { skills, saved, set } = useSkills();
  const hid = useId();
  const important = topic.subjects.some((s) => isImportantSubject(s.id));
  return (
    <div className="page focus">
      <Crumb items={[{ to: "/focus", label: "Exam focus" }, { to: `/${group.id}`, label: group.title }]} />
      <TitleRow important={important}>
        <h1 tabIndex={-1}>{page.title}</h1>
      </TitleRow>
      <p className="fo-lede">
        <MathText text={topic.why} />
      </p>
      <section id="learn" className="fo-group" aria-labelledby={hid}>
        <h2 id={hid}>Before you practise</h2>
        <LearnLinks subjects={topic.subjects} />
        <SaveNote saved={saved} />
        <SkillBox topic={topic} skills={skills} onSet={set} open />
      </section>
      {qs.length ? (
        qs.map((q, i) => (
          <SectionBoundary key={q.id} id={q.id}>
            <QuestionCard q={q} n={i + 1} total={qs.length} />
          </SectionBoundary>
        ))
      ) : (
        <section className="fo-empty" aria-labelledby={`${hid}-e`}>
          <h2 id={`${hid}-e`}>No sample questions yet</h2>
          <p>This topic has no sample questions. The skills above still list what to practise.</p>
        </section>
      )}
    </div>
  );
}
