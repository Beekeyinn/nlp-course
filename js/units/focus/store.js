// Exam focus local state: skill ticks, written drafts, paper attempts. Storage blocked or corrupt: never throws, state lives in memory.
const KEYS = { skills: "nlp.focus.skills", drafts: "nlp.focus.drafts", paper: (id) => `nlp.focus.paper.${id}` };
export const DRAFT_MAX = 6000; // keeps 47 questions of drafts far below the storage quota

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
/** True when written; false when blocked or full (caller says the answer is not saved). */
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
    return true;
  } catch {
    return false;
  }
};
const readObj = (k) => {
  try {
    const o = JSON.parse(read(k));
    return o && typeof o === "object" && !Array.isArray(o) ? o : {};
  } catch {
    return {};
  }
};

let skills = readObj(KEYS.skills); // { topicId: [skill index] }
let drafts = readObj(KEYS.drafts); // { questionId: [text per part] }

export const skillStore = {
  isOn: (topicId, i) => Array.isArray(skills[topicId]) && skills[topicId].includes(i),
  count: (topicId) => (Array.isArray(skills[topicId]) ? skills[topicId].length : 0),
  set(topicId, i, on) {
    const rest = (Array.isArray(skills[topicId]) ? skills[topicId] : []).filter((x) => x !== i);
    skills[topicId] = on ? [...rest, i].sort((a, b) => a - b) : rest;
    return write(KEYS.skills, JSON.stringify(skills));
  },
};

export const draftStore = {
  get: (qid, i) => (Array.isArray(drafts[qid]) && typeof drafts[qid][i] === "string" ? drafts[qid][i] : ""),
  set(qid, i, text) {
    const row = Array.isArray(drafts[qid]) ? [...drafts[qid]] : [];
    row[i] = text.slice(0, DRAFT_MAX);
    drafts[qid] = Array.from(row, (x) => x ?? ""); // holes from an unwritten earlier part become ""
    return write(KEYS.drafts, JSON.stringify(drafts));
  },
};

// Paper attempt: { v: 1, phase: "exam" | "review", elapsedMs, timeUp, answers: { qid: [text] }, skipped: { qid: true }, marks: { qid: [number] } }
const isAttempt = (a) => a?.v === 1 && (a.phase === "exam" || a.phase === "review") && typeof a.elapsedMs === "number" && [a.answers, a.skipped, a.marks].every((o) => o && typeof o === "object");

/** Saved attempt of a paper, or null (none, corrupt or out of date: a bad record is ignored, never thrown on). */
export function loadAttempt(paperId) {
  try {
    const a = JSON.parse(read(KEYS.paper(paperId)));
    return isAttempt(a) ? a : null;
  } catch {
    return null;
  }
}
export const saveAttempt = (paperId, a) => write(KEYS.paper(paperId), JSON.stringify(a));
export function clearAttempt(paperId) {
  try {
    localStorage.removeItem(KEYS.paper(paperId));
  } catch {
    /* blocked: nothing stored anyway */
  }
}
