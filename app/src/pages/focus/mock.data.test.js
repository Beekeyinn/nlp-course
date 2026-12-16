// Mock exam logic: seed parsing, the six-question draw, the saved record and the lost-marks ranking.
import { beforeEach, describe, expect, it } from "vitest";
import { drawMock, mockPaper, MOCK_RULES, paperFromRecord, parseSeed, questionById, randomSeed, restoreMock } from "../../../../js/focus/index.js";
import { lostTopics } from "../../../../js/focus/score.js";
import { saveAttempt } from "../../../../js/focus/storage.js";

beforeEach(() => localStorage.clear());

describe("parseSeed", () => {
  it("blank is a random paper, digits are a seed, anything else is refused", () => {
    expect(parseSeed("")).toEqual({ ok: true, seed: null });
    expect(parseSeed("   ")).toEqual({ ok: true, seed: null });
    expect(parseSeed(" 42 ")).toEqual({ ok: true, seed: 42 });
    for (const bad of ["abc", "-5", "4.2", "1e3", "1234567890", "12 34"]) expect(parseSeed(bad).ok, bad).toBe(false);
  });
  it("randomSeed gives a positive whole number below a million", () => {
    expect(randomSeed(() => 0)).toBe(1);
    expect(randomSeed(() => 0.9999999)).toBe(999999);
  });
});

describe("drawMock", () => {
  it("the same seed gives the same six questions", () => {
    expect(drawMock(7)).toEqual(drawMock(7));
    expect(drawMock(7).ids).not.toEqual(drawMock(8).ids);
  });
  it("every seed gives six distinct questions from six distinct topics, three explain-and-compute then three theory", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { ids } = drawMock(seed);
      const qs = ids.map((id) => questionById[id]);
      expect(qs, seed).toHaveLength(MOCK_RULES.count);
      expect(new Set(ids).size).toBe(6);
      expect(new Set(qs.map((q) => q.topic)).size).toBe(6);
      expect(qs.map((q) => (q.kind === "essay" ? "T" : "C")).join(""), seed).toBe("CCCTTT");
    }
  });
  it("makes a sheet of 50 marks (best 5 of 6) in 90 minutes with the seed on it", () => {
    const p = mockPaper(9, drawMock(9).ids);
    expect(p).toMatchObject({ id: "mock", seed: 9, durationMinutes: 90, totalMarks: 50, attempt: 5 });
    expect(p.questions.reduce((n, id) => n + questionById[id].marks, 0)).toBe(60);
  });
});

describe("saved record", () => {
  const record = (extra = {}) => ({ v: 1, phase: "exam", elapsedMs: 0, timeUp: false, answers: {}, skipped: {}, marks: {}, seed: 5, questionIds: drawMock(5).ids, ...extra });
  it("rebuilds the paper from the saved ids", () => {
    saveAttempt("mock", record());
    expect(restoreMock().questions).toEqual(drawMock(5).ids);
  });
  it("refuses a record with no seed, a wrong count, a repeat or an unknown question", () => {
    const ids = drawMock(5).ids;
    for (const bad of [{ seed: undefined }, { seed: 1.5 }, { questionIds: ids.slice(1) }, { questionIds: [...ids.slice(1), ids[1]] }, { questionIds: [...ids.slice(1), "fq-nope"] }, { questionIds: undefined }]) {
      expect(paperFromRecord(record(bad)), JSON.stringify(bad)).toBeNull();
    }
    expect(restoreMock()).toBeNull();
  });
});

describe("lostTopics", () => {
  const paper = mockPaper(5, drawMock(5).ids);
  const q = (i) => questionById[paper.questions[i]];
  const full = Object.fromEntries(paper.questions.map((id) => [id, questionById[id].parts.map((p) => p.marks)]));

  it("says nothing when every counted question has full marks", () => {
    expect(lostTopics(paper, { skipped: {}, marks: full })).toEqual([]);
  });
  it("counts only the best five: the lowest question is dropped, so it loses nothing", () => {
    const marks = { ...full, [paper.questions[5]]: q(5).parts.map(() => 0) };
    expect(lostTopics(paper, { skipped: {}, marks })).toEqual([]);
  });
  it("ranks topics by marks lost times the topic weight, and skipped questions lose nothing", () => {
    const zero = (i) => q(i).parts.map(() => 0);
    const marks = { ...full, [paper.questions[0]]: zero(0), [paper.questions[1]]: zero(1) };
    const rows = lostTopics(paper, { skipped: { [paper.questions[1]]: true }, marks });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ moduleId: q(0).topic, lost: 10, questions: [1] });
  });
});
