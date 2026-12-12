// In-progress attempt: namespaced localStorage record. Observable state is dom.store. Storage may be blocked or corrupt: never throw.
const KEY = "nlp.mockexam.attempt.v1";

/** Attempt record: { v, phase: "exam"|"results", mode, seed, retryOf, questions[], elapsedMs, timeUp, answers, skipped, ticks }. */
const isAttempt = (a) =>
  a?.v === 1 &&
  (a.phase === "exam" || a.phase === "results") &&
  Array.isArray(a.questions) &&
  a.questions.length > 0 &&
  a.questions.every((q) => typeof q?.moduleId === "string" && typeof q?.problemId === "string" && typeof q?.marks === "number") &&
  typeof a.elapsedMs === "number" &&
  a.answers && typeof a.answers === "object" &&
  a.skipped && typeof a.skipped === "object" &&
  a.ticks && typeof a.ticks === "object";

/** Returns { attempt, dropped }. dropped: a record exists but is corrupt or refused by `accept`; caller says so. Record is left in storage. */
export function loadAttempt(accept = () => true) {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return { attempt: null, dropped: false }; // storage blocked: nothing was dropped
  }
  if (!raw) return { attempt: null, dropped: false };
  try {
    const a = JSON.parse(raw);
    return isAttempt(a) && accept(a) ? { attempt: a, dropped: false } : { attempt: null, dropped: true };
  } catch {
    return { attempt: null, dropped: true };
  }
}

/** True when written; false when storage is blocked or full (caller shows a notice). */
export function saveAttempt(a) {
  try {
    localStorage.setItem(KEY, JSON.stringify(a));
    return true;
  } catch {
    return false;
  }
}

export function clearAttempt() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* blocked: nothing stored anyway */
  }
}

export const key = (q) => `${q.moduleId}/${q.problemId}`;

/** Short description of the paper, with its seed: shown during the exam and in results. */
export const paperLabel = (s) => (s.mode === "sample" ? "Sample paper (21.11.2025), the real exam." : `${s.mode === "retry" ? "Weak-topic retry paper" : "Random paper"}, seed ${s.seed}. Type this seed on the setup screen to get the same paper again.`);
