// importance: priority subject ids are real subjects, unique, and topic tags derive from them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pageById, topics, units } from "../../js/curriculum.js";
import { importantSubjects, isImportantSubject, isImportantTopic } from "../../js/importance.js";

test("the list is frozen and has 27 ids", () => {
  assert.ok(Object.isFrozen(importantSubjects));
  assert.equal(importantSubjects.length, 27);
});

test("every id exists in the curriculum and is a subject, not a Check page", () => {
  for (const id of importantSubjects) {
    assert.ok(Object.hasOwn(pageById, id), `${id} not in curriculum`);
    assert.equal(pageById[id].kind, "subject", `${id} is not a subject`);
  }
});

test("no duplicate ids", () => {
  assert.equal(new Set(importantSubjects).size, importantSubjects.length);
});

test("isImportantSubject: listed ids true, everything else false", () => {
  for (const id of importantSubjects) assert.equal(isImportantSubject(id), true, id);
  for (const id of ["u4-1-1", "u4-2-check", "u4", "focus", "constructor", "__proto__", "", undefined, null, 42, {}])
    assert.equal(isImportantSubject(id), false, String(id));
});

test("a topic is important exactly when one of its subjects is", () => {
  for (const t of topics) assert.equal(isImportantTopic(t.id), t.subjectIds.some((id) => importantSubjects.includes(id)), t.id);
  for (const id of importantSubjects) assert.equal(isImportantTopic(pageById[id].topicId), true, `topic of ${id}`);
});

test("units, Check pages and unknown ids are never topic-important", () => {
  for (const u of units) assert.equal(isImportantTopic(u.id), false, u.id);
  for (const id of ["u4-2-check", "constructor", "__proto__", "zz-nope", "", undefined, null]) assert.equal(isImportantTopic(id), false, String(id));
});

test("the derived topic list is the expected 16 topics", () => {
  const got = topics.filter((t) => isImportantTopic(t.id)).map((t) => t.id);
  assert.deepEqual(got, ["u1-2", "u1-3", "u2-2", "u2-3", "u2-4", "u2-5", "u3-3", "u4-2", "u4-3", "u6-1", "u6-2", "u6-3", "u8-1", "u8-2", "u8-3", "u9-1"]);
});
