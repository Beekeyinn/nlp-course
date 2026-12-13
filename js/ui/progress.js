// Local progress: studied marks, last Check results, last page. Storage may be blocked or corrupt: never throw, state stays in memory.
const KEYS = { studied: "nlp.progress", version: "nlp.progress.v", checks: "nlp.checks", last: "nlp.last" };
const VERSION = "2"; // 2 = keyed by page id; old per-module marks (version missing) are cleared once

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* in-memory only */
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

let studied = readObj(KEYS.studied);
if (read(KEYS.version) !== VERSION) {
  studied = {};
  write(KEYS.studied, "{}");
  write(KEYS.version, VERSION); // mock exam attempt (nlp.mockexam.attempt.v1) is a different key and stays
}
const checks = readObj(KEYS.checks);
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());

export const progress = {
  isDone: (id) => Boolean(studied[id]),
  /** Count of ids marked studied. */
  count: (ids) => ids.filter((id) => studied[id]).length,
  setDone(id, on) {
    if (on) studied[id] = true;
    else delete studied[id];
    write(KEYS.studied, JSON.stringify(studied));
    emit();
  },
  /** Last Check result { right, total } or null. Never counts toward unit progress. */
  getCheck: (topicId) => checks[topicId] ?? null,
  setCheck(topicId, right, total) {
    checks[topicId] = { right, total };
    write(KEYS.checks, JSON.stringify(checks));
    emit();
  },
  getLast: () => read(KEYS.last),
  setLast: (id) => write(KEYS.last, id),
  /** Subscribe to any change; returns unsubscribe. */
  onChange(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
};
