// Data guard for the Exam focus pages: every curriculum focus id resolves to a view, every link target exists,
// every question computes, every checker and shown value is finite, and no text names slides or class files.
import { describe, expect, it } from "vitest";
import { focusPageId, pageById, topicById, unitById, pages } from "../../../../js/curriculum.js";
import { computeQuestion, focusGroups, focusTopics, papers, partSpec, questionById, questions, questionsByTopic } from "../../../../js/focus/index.js";
import { fill } from "../../../../js/shared/fill.js";
import { flatNumbers, fmtValue, humanise } from "../../../../js/focus/format.js";
import { refHits } from "../../../../tests/lib/patterns.js";
import { focusTitle, focusView, isFocusId } from "./ids.js";

const focusPages = pages.filter((p) => p.unitId === "focus");

describe("focus ids", () => {
  it("every focus page, topic and the section resolve to one of the five views", () => {
    const ids = [...focusPages.map((p) => p.id), ...unitById.focus.topicIds, "focus"];
    expect(ids.length).toBeGreaterThan(25);
    for (const id of ids) {
      expect(isFocusId(id), id).toBe(true);
      expect(["overview", "group", "papers", "topic", "paper"], `${id} -> ${focusView(id)}`).toContain(focusView(id));
      expect(focusTitle(id), id).toBeTruthy();
    }
  });

  it("page counts match the data: one topic page per focus topic, one paper page per paper", () => {
    expect(focusPages.filter((p) => p.view === "topic")).toHaveLength(focusTopics.length);
    expect(focusPages.filter((p) => p.view === "paper")).toHaveLength(papers.length);
    expect(focusPages.filter((p) => p.view === "overview")).toHaveLength(1);
    expect(unitById.focus.topicIds.filter((t) => topicById[t].groupId)).toHaveLength(focusGroups.length);
  });

  it("ids that are not focus ids are left to the other routes", () => {
    for (const id of ["u4", "u4-2-3", "u4-2-check", "u4-2", "constructor", "", undefined, "focused"]) expect(isFocusId(id), String(id)).toBe(false);
    expect(focusView("u4")).toBeNull();
  });

  it("page ids are unique", () => {
    const ids = pages.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("link targets", () => {
  it("every Learn it subject, practice page, paper page and group exists in the curriculum", () => {
    for (const t of focusTopics) {
      expect(t.subjects.length, t.id).toBeGreaterThan(0);
      for (const s of t.subjects) expect(pageById[s.id]?.kind, `${t.id} -> ${s.id}`).toBe("subject");
      expect(pageById[focusPageId(t.id)], t.id).toBeTruthy();
      expect(topicById[`focus-${t.groupId}`], t.id).toBeTruthy();
    }
    expect(topicById["focus-papers"]).toBeTruthy();
    for (let i = 1; i <= papers.length; i++) expect(pageById[`focus-paper-${i}`], `paper ${i}`).toBeTruthy();
  });

  it("every question belongs to a topic, every paper question exists, and every topic has questions", () => {
    for (const q of questions) expect(focusTopics.some((t) => t.id === q.topic), q.id).toBe(true);
    for (const p of papers) for (const id of p.questions) expect(questionById[id], `${p.id} ${id}`).toBeTruthy();
    for (const t of focusTopics) expect(questionsByTopic[t.id]?.length ?? 0, t.id).toBeGreaterThan(0);
  });
});

describe("questions", () => {
  it("every question computes and each part's shown values and checker numbers are finite and present", () => {
    for (const q of questions) {
      const values = computeQuestion(q);
      expect(q.parts.length, q.id).toBeGreaterThan(0);
      expect(q.markingScheme.reduce((n, m) => n + m.marks, 0), `${q.id} scheme total`).toBe(q.marks);
      expect(q.parts.reduce((n, p) => n + p.marks, 0), `${q.id} part total`).toBe(q.marks);
      q.parts.forEach((_, i) => {
        const spec = partSpec(q, i);
        for (const k of spec.show) {
          expect(values[k], `${q.id} part ${i} shows "${k}"`).not.toBeUndefined();
          expect(fmtValue(values[k]), `${q.id} ${k}`).not.toMatch(/NaN|undefined|\[object/);
          expect(humanise(k)).toBeTruthy();
        }
        for (const c of spec.checks) {
          const nums = flatNumbers(c.expect(values, q.data));
          expect(nums.length, `${q.id} part ${i} ${c.label}`).toBeGreaterThan(0);
          expect(nums.every((n) => typeof n === "number" && Number.isFinite(n)), `${q.id} part ${i}`).toBe(true);
          expect(() => fill(c.label, {}), `${q.id} label`).not.toThrow(); // no stray {{ }} in a label
        }
      });
    }
  });
});

describe("wording", () => {
  it("no focus text names slides, lectures, class files or the sample exam", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => k !== "computed" && walk(x));
    };
    walk(focusGroups);
    walk(questions);
    walk(papers);
    const hits = strings.flatMap((s) => refHits(s).map((h) => `${h}: ${s.slice(0, 60)}`));
    expect(hits).toEqual([]);
    expect(strings.filter((s) => /Source:|js\/core/.test(s))).toEqual([]);
  });
});
