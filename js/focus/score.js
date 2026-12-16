// Practice-paper scoring. Pure: an attempt is { skipped, marks } as stored by js/focus/storage.js.
import { scorePaper, weakTopics } from "../core/mockexam.js";
import { questionById } from "../units/focus/text/questions.js";
import { TOPIC_WEIGHTS } from "./mock.js";

const num = (v, max) => Math.min(max, Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0));

/** One mark value kept between 0 and max; anything unreadable counts as 0. */
export const clampMark = num;

/** Marks of one question: each part's mark kept between 0 and the part's maximum. marks may be missing or damaged. */
export const questionMarks = (q, marks = []) => q.parts.reduce((t, p, i) => t + num(marks?.[i], p.marks), 0);

/** Paper score: the best `paper.attempt` marks among questions not skipped. */
export function paperScore(paper, a) {
  const earned = paper.questions.filter((id) => !a.skipped?.[id]).map((id) => questionMarks(questionById[id], a.marks?.[id]));
  return earned.sort((x, y) => y - x).slice(0, paper.attempt).reduce((t, x) => t + x, 0);
}

/** Topics that lost marks on the counted questions, worst first: [{ moduleId (topic id), lost, questions: [n], priority }]. Uses the old core's scorePaper and weakTopics. */
export function lostTopics(paper, a) {
  const qs = paper.questions.map((id) => questionById[id]);
  const sheet = { questions: qs.map((q, i) => ({ n: i + 1, moduleId: q.topic, marks: q.marks })) };
  const awards = qs.map((q) => ({ skipped: Boolean(a.skipped?.[q.id]), earned: questionMarks(q, a.marks?.[q.id]) }));
  return weakTopics(scorePaper(sheet, awards, { attempt: paper.attempt }), TOPIC_WEIGHTS);
}
