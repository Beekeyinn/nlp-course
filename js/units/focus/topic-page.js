// Exam focus topic page: why it is asked, where to learn it, then its sample questions with a Try it area and closed answers.
import { h, uid } from "../../ui/dom.js";
import { draftSaver, questionCard, skillList, subjectLinks } from "./kit.js";
import { questionsByTopic } from "./text/questions.js";
import { topicById } from "./text/topics.js";

export function mountTopic(root, ctx) {
  const topic = topicById[ctx.page.focusTopic];
  if (!topic) throw new Error(`focus: no topic "${ctx.page.focusTopic}"`);
  const qs = questionsByTopic[topic.id] ?? [];
  const hid = uid("fol");
  const skills = skillList(topic);

  root.append(
    h("p", { class: "lede" }, topic.why),
    h(
      "section",
      { class: "fo-group", "data-section": "learn", "data-nav-label": "Before you practise", "aria-labelledby": hid },
      h("h2", { id: hid }, "Before you practise"),
      h("div", { class: "fo-learnrow" }, h("p", { class: "fo-lab" }, "Learn it"), subjectLinks(topic.subjects)),
      h("details", { class: "fo-skillbox", open: true }, h("summary", {}, "You must be able to ", skills.counter), skills.el),
    ),
  );
  if (!qs.length) {
    root.append(h("div", { class: "state-box" }, h("h2", {}, "No sample questions yet"), h("p", {}, "This topic has no sample questions. The skills above still list what to practise.")));
    return;
  }
  const save = draftSaver(ctx); // one pagehide listener and one flush for every textarea on the page
  qs.forEach((q, i) => root.append(questionCard(ctx, q, { n: i + 1, total: qs.length }, save)));
}
