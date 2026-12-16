// Exam focus local state: skill ticks, written drafts, paper attempts. Same keys and shapes as the old site.
// Storage blocked or corrupt: never throws; reads give empty values and writes return false.
const KEYS = { skills: "nlp.focus.skills", drafts: "nlp.focus.drafts", paper: (id) => `nlp.focus.paper.${id}` };
export const DRAFT_MAX = 6000; // 47 questions of drafts stay far below the storage quota
export const ANSWER_MAX = 6000;

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
/** True when written; false when blocked or full. */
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

// Skills: { topicId: [skill index] }
export const readSkills = () => readObj(KEYS.skills);
export const writeSkills = (skills) => write(KEYS.skills, JSON.stringify(skills));
export const skillCount = (skills, topicId) => (Array.isArray(skills[topicId]) ? skills[topicId].length : 0);
export const skillIsOn = (skills, topicId, i) => Array.isArray(skills[topicId]) && skills[topicId].includes(i);
/** New skills object with skill i of topicId turned on or off. */
export function withSkill(skills, topicId, i, on) {
  const rest = (Array.isArray(skills[topicId]) ? skills[topicId] : []).filter((x) => x !== i);
  return { ...skills, [topicId]: on ? [...rest, i].sort((a, b) => a - b) : rest };
}

// Drafts: { questionId: [text per part] }
export function readDraft(qid, i) {
  const d = readObj(KEYS.drafts)[qid];
  return Array.isArray(d) && typeof d[i] === "string" ? d[i] : "";
}
export function writeDraft(qid, i, text) {
  const all = readObj(KEYS.drafts);
  const row = Array.isArray(all[qid]) ? [...all[qid]] : [];
  row[i] = text.slice(0, DRAFT_MAX);
  all[qid] = Array.from(row, (x) => x ?? ""); // holes from an unwritten earlier part become ""
  return write(KEYS.drafts, JSON.stringify(all));
}

// Paper attempt: { v: 1, phase: "exam" | "review", elapsedMs, timeUp, answers: { qid: [text] }, skipped: { qid: true }, marks: { qid: [number] } }
const isAttempt = (a) => a?.v === 1 && (a.phase === "exam" || a.phase === "review") && typeof a.elapsedMs === "number" && [a.answers, a.skipped, a.marks].every((o) => o && typeof o === "object");

/** Saved attempt of a paper, or null (none, corrupt or out of date: a bad record is ignored). */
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
