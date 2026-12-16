// Studied marks and last-opened page. Same storage keys and shape as the old site (js/ui/progress.js),
// so a student's marks carry over: "nlp.progress" = JSON { pageId: true }, "nlp.progress.v" = "2", "nlp.last" = page id.
// Never throws: blocked or corrupt storage leaves in-memory state. Reads never write; the first mark writes.
import { useSyncExternalStore } from "react";
import { pageById, pages } from "../../../js/curriculum.js";

export const KEYS = { studied: "nlp.progress", version: "nlp.progress.v", last: "nlp.last" };
/** Every subject id (94), in teaching order. Marks count against these only. */
export const SUBJECT_IDS = pages.filter((p) => p.kind === "subject").map((p) => p.id);
const VERSION = "2"; // 2 = keyed by page id. Missing or other: old per-module marks, not usable as subject marks.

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

// Stored object -> plain { subjectId: true }. Unknown ids and falsy values are dropped.
function readStudied() {
  if (read(KEYS.version) !== VERSION) return {};
  try {
    const o = JSON.parse(read(KEYS.studied));
    if (!o || typeof o !== "object" || Array.isArray(o)) return {};
    const out = {};
    for (const id of Object.keys(o)) if (o[id] && pageById[id]?.kind === "subject") out[id] = true;
    return out;
  } catch {
    return {};
  }
}
const readLast = () => {
  const id = read(KEYS.last);
  return pageById[id]?.kind === "subject" ? id : null;
};

const sameKeys = (a, b) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => b[k]);
};

let studied = readStudied(); // replaced (new identity) only when it changes
let last = readLast();
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());

function reload() {
  const s = readStudied();
  const l = readLast();
  const changed = !sameKeys(s, studied) || l !== last;
  if (!sameKeys(s, studied)) studied = s;
  last = l;
  if (changed) emit();
}

// Another tab wrote: pick it up. key null = storage cleared.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === null || Object.values(KEYS).includes(e.key)) reload();
  });
}

export const progress = {
  isDone: (id) => Boolean(studied[id]),
  /** How many of ids are marked. */
  count: (ids) => ids.filter((id) => studied[id]).length,
  setDone(id, on) {
    if (pageById[id]?.kind !== "subject") return;
    const next = { ...studied };
    if (on) next[id] = true;
    else delete next[id];
    studied = next;
    write(KEYS.studied, JSON.stringify(next));
    write(KEYS.version, VERSION);
    emit();
  },
  getLast: () => last,
  setLast(id) {
    if (pageById[id]?.kind !== "subject" || id === last) return;
    last = id;
    write(KEYS.last, id);
    emit();
  },
  subscribe(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
  /** Stable until a mark changes. */
  getStudied: () => studied,
  reload,
};

/** The { id: true } map of studied subjects; re-renders on a change here or in another tab. */
export const useStudiedMap = () => useSyncExternalStore(progress.subscribe, progress.getStudied);
/** One subject's mark. */
export const useStudied = (id) => useStudiedMap()[id] === true;
/** Last opened subject id, or null. */
export const useLastOpened = () => useSyncExternalStore(progress.subscribe, progress.getLast);
