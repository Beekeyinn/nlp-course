// Exam-priority tags, pure data. Source: student's priority list 2026-12-15 (tokenization, POS, TF-IDF,
// Word2Vec, cosine, perplexity, LSTM, attention variants, prompting, vector DB, BLEU, ROUGE, bias, hallucination).
import { pageById, topics, unitById } from "./curriculum.js";

export const importantSubjects = Object.freeze([
  "u1-2-1", "u1-2-3", "u1-3-1",
  "u2-2-1", "u2-2-4", "u2-3-2", "u2-4-2", "u2-5-1",
  "u3-3-2",
  "u4-2-1", "u4-2-2", "u4-2-3", "u4-2-4", "u4-2-5", "u4-3-1", "u4-3-2", "u4-3-3",
  "u6-1-2", "u6-1-3", "u6-2-1", "u6-2-2", "u6-3-1",
  "u8-1-2", "u8-1-3", "u8-2-1", "u8-3-2",
  "u9-1-2",
]);

const subjectSet = new Set(importantSubjects);
// Topic is important when any of its subjects is. Derived once from the curriculum, never listed twice.
const topicSet = new Set(topics.filter((t) => t.subjectIds.some((id) => subjectSet.has(id))).map((t) => t.id));

/** True for a subject id on the priority list. Any other value (unknown id, non-string) is false. */
export const isImportantSubject = (id) => subjectSet.has(id);

/** True for a topic id with at least one important subject. Check pages and units are not tagged. */
export const isImportantTopic = (topicId) => topicSet.has(topicId);

// Sidebar and Prev/Next share this. Unit: any important topic. Subject: listed. Check: topic important.
// Unknown id false. Home/focus not curriculum pages: callers keep them. Current-page keep stays in sidebar.
export function isInImportantView(pageId) {
  const unit = unitById[pageId];
  if (unit) return unit.topicIds.some(isImportantTopic);
  const page = pageById[pageId];
  if (!page) return false;
  return page.kind === "check" ? isImportantTopic(page.topicId) : isImportantSubject(page.id);
}
