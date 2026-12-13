// Exam focus overview: focus topics grouped in syllabus order, each with why it is asked, a skills checklist, teaching links and its practice page.
import { focusPageId } from "../../curriculum.js";
import { h, uid } from "../../ui/dom.js";
import { skillList, subjectLinks, plural } from "./kit.js";
import { attemptLine } from "./paper.js";
import { skillStore } from "./store.js";
import { papers } from "./text/papers.js";
import { questionsByTopic } from "./text/questions.js";
import { focusGroups, focusTopics } from "./text/topics.js";


export function mountOverview(root, ctx) {
  const totalSkills = focusTopics.reduce((n, t) => n + t.skills.length, 0);
  const questionCount = focusTopics.reduce((n, t) => n + (questionsByTopic[t.id]?.length ?? 0), 0);
  const ready = h("output", { class: "fo-total", "aria-live": "off" });
  const paintReady = () => (ready.textContent = `${focusTopics.reduce((n, t) => n + skillStore.count(t.id), 0)} of ${totalSkills} skills ready`);
  paintReady();

  const facts = [
    ["Exam", "50 marks, 90 minutes, any 5 of 6 questions"],
    ["Here", `${plural(focusTopics.length, "focus topic")}, ${plural(questionCount, "sample question")}, ${plural(papers.length, "timed paper")}`],
  ];
  root.append(
    h("p", { class: "lede" }, "The topics most likely to be asked, in syllabus order. For each one: why it comes up, what you must be able to do, where to learn it, and sample questions written in the exam's style."),
    h("dl", { class: "facts" }, ...facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))),
    h(
      "ul",
      { class: "plain fo-how" },
      h("li", {}, "Work down the list. Tick a skill when you can do it from memory, without notes."),
      h("li", {}, "Open a topic to answer its sample questions. Try the question first; the model answer, marking scheme and common mistakes stay closed until you ask."),
      h("li", {}, "Finish with a timed paper: six questions, attempt five, 90 minutes."),
    ),
    h("p", { class: "fo-progress" }, ready, " (ticks are saved in this browser)"),
  );

  for (const g of focusGroups) {
    const hid = uid("fog");
    root.append(
      h(
        "section",
        { class: "fo-group", "data-section": g.id.replace(/^fg-/, ""), "data-nav-label": g.title.split(":")[0], "aria-labelledby": hid },
        h("h2", { id: hid }, g.title),
        ...g.topics.map((t) => topicBlock(t)),
      ),
    );
  }

  const pid = uid("fop");
  root.append(
    h(
      "section",
      { class: "fo-group", "data-section": "papers", "data-nav-label": "Practice papers", "aria-labelledby": pid },
      h("h2", { id: pid }, "Practice papers"),
      h("p", {}, "Three full papers in the exam's format, with a 90-minute timer you can pause. Answers stay hidden until you finish; then mark yourself against the model answers."),
      h(
        "ul",
        { class: "fo-papers" },
        ...papers.map((p, i) => {
          const status = attemptLine(p);
          return h("li", {}, h("a", { href: `#/focus-paper-${i + 1}` }, p.title), h("span", { class: "nav-unit" }, `${p.questions.length} questions, attempt ${p.attempt}, ${p.totalMarks} marks${status ? `. ${status}` : ""}`));
        }),
      ),
    ),
  );

  function topicBlock(t) {
    const hid = uid("fot");
    const n = questionsByTopic[t.id]?.length ?? 0;
    const skills = skillList(t, { onTick: paintReady });
    return h(
      "article",
      { class: "fo-topic", "aria-labelledby": hid },
      h("h3", { id: hid }, t.title),
      h("p", { class: "fo-why" }, t.why),
      h("details", { class: "fo-skillbox" }, h("summary", {}, "You must be able to ", skills.counter), skills.el),
      h("div", { class: "fo-learnrow" }, h("p", { class: "fo-lab" }, "Learn it"), subjectLinks(t.subjects)),
      n ? h("p", {}, h("a", { class: "btn btn-primary", href: `#/${focusPageId(t.id)}` }, `Practise ${plural(n, "sample question")}`)) : h("p", { class: "fo-hint" }, "No sample questions for this topic yet."),
    );
  }
}
