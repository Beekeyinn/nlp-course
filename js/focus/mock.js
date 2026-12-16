// Mock exam paper builder. Pure: a seed gives six sample questions, so a paper number can be typed again later.
// Rides on the old core's weighted draw (buildPaper): one question per topic, 3 explain-and-compute then 3 theory.
import { buildPaper, EXAM, normalizeSeed } from "../core/mockexam.js";
import { isImportantSubject } from "../importance.js";
import { focusTopics } from "../units/focus/text/topics.js";
import { papers } from "../units/focus/text/papers.js";
import { questionById, questions } from "../units/focus/text/questions.js";
import { MOCK_ID, MOCK_TITLE } from "./mockIds.js";
import { loadAttempt } from "./storage.js";

export { MOCK_ID, MOCK_OLD_PAGE, MOCK_PAGE, MOCK_TITLE } from "./mockIds.js";

/** Sheet rules: 6 questions, attempt 5, 50 marks, 90 minutes, 18-minute slots (same numbers as the old core). */
export const MOCK_RULES = Object.freeze({
  count: EXAM.questions,
  attempt: EXAM.attempt,
  totalMarks: EXAM.marks,
  durationMinutes: EXAM.minutes,
  slotMinutes: EXAM.minutesEach,
  instructions: papers[0].instructions,
  timePlan: { note: `Plan about ${EXAM.minutesEach} minutes for each of the ${EXAM.attempt} questions you attempt. The page tells you when a slot of ${EXAM.minutesEach} minutes is over; the paper clock keeps running.` },
});

const topicOfQuestion = (q) => q.topic;
/** Draw weight per focus topic: 2 for a topic with an Important subject, else 1. */
export const TOPIC_WEIGHTS = Object.freeze(Object.fromEntries(focusTopics.map((t) => [t.id, t.subjects.some((s) => isImportantSubject(s.id)) ? 2 : 1])));

// One pool per topic: { id, category } where category is what the old core calls "compute" or "essay".
const POOLS = questions.reduce((acc, q) => {
  (acc[topicOfQuestion(q)] ??= []).push({ id: q.id, category: q.kind === "essay" ? "essay" : "compute", marks: q.marks });
  return acc;
}, {});

/** Seed text -> { ok, seed }. Blank: ok with seed null (a random paper). Digits only, up to 9. */
export function parseSeed(text) {
  const t = String(text ?? "").trim();
  if (!t) return { ok: true, seed: null };
  if (!/^\d{1,9}$/.test(t)) return { ok: false, seed: null };
  return { ok: true, seed: normalizeSeed(t) };
}

/** A new paper number from a random source (default Math.random). */
export const randomSeed = (rand = Math.random) => 1 + Math.floor(rand() * 999999);

/** The six questions for a seed: { seed, ids } with explain-and-compute first. Same seed, same ids. */
export function drawMock(seed) {
  const paper = buildPaper(POOLS, TOPIC_WEIGHTS, seed, { forced: [] });
  return { seed: paper.seed, ids: paper.questions.map((q) => q.problemId) };
}

/** Paper object for the sheet (same shape as a practice paper, plus seed). ids must be valid question ids. */
export function mockPaper(seed, ids) {
  return {
    id: MOCK_ID,
    title: MOCK_TITLE,
    seed,
    durationMinutes: MOCK_RULES.durationMinutes,
    totalMarks: MOCK_RULES.totalMarks,
    attempt: MOCK_RULES.attempt,
    instructions: MOCK_RULES.instructions,
    timePlan: MOCK_RULES.timePlan,
    questions: ids,
  };
}

/** Rebuild the paper from a saved record, or null when the record is not a usable mock paper. */
export function paperFromRecord(rec) {
  const ids = rec?.questionIds;
  const ok = Number.isInteger(rec?.seed) && Array.isArray(ids) && ids.length === MOCK_RULES.count && new Set(ids).size === ids.length && ids.every((id) => questionById[id]);
  return ok ? mockPaper(rec.seed, ids) : null;
}

/** Saved mock paper from this browser, or null (none, or its record is unusable). */
export const restoreMock = () => paperFromRecord(loadAttempt(MOCK_ID));
