// pageNav: Previous/Next order. Pure helper, no DOM. Expectations come from js/curriculum.js and js/importance.js, not from pageNav.js.
import { describe, expect, it } from "vitest";
import { focusSection, pageById, topicById, units } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { MOCK_PAGE } from "../../../js/focus/mockIds.js";
import { canonicalId, pageNav, pageSequence } from "./pageNav.js";

const ids = (routeId, opts) => {
  const { prev, next } = pageNav(routeId, opts);
  return { prev: prev?.id ?? null, next: next?.id ?? null };
};

// Flat order from the curriculum alone: Home, then each unit (overview, subjects, Check), then the focus section, then the mock.
function curriculumOrder() {
  const out = [""];
  for (const u of units) {
    out.push(u.id);
    for (const tid of u.topicIds) {
      const t = topicById[tid];
      out.push(...t.subjectIds, t.checkId);
    }
  }
  for (const tid of focusSection.topicIds) {
    const t = topicById[tid];
    if (tid !== "focus-start") out.push(tid);
    out.push(...t.subjectIds);
  }
  out.push(MOCK_PAGE);
  return out;
}

// Important-only visibility, from the data. Home, focus pages and the mock always; a unit when one of its topics is important.
function visibleInImportant(id) {
  if (id === "" || id.startsWith("focus") || id === MOCK_PAGE) return true;
  if (units.some((u) => u.id === id)) return units.find((u) => u.id === id).topicIds.some(isImportantTopic);
  const topic = Object.values(topicById).find((t) => t.checkId === id);
  if (topic) return isImportantTopic(topic.id);
  if (pageById[id]) return isImportantSubject(id);
  return false;
}

describe("pageNav order and ends", () => {
  it("Home has no previous and Unit 1 next", () => {
    expect(ids("")).toEqual({ prev: null, next: "u1" });
  });

  it("the last entry is the mock exam, with no next", () => {
    const seq = pageSequence();
    expect(seq.at(-1).id).toBe("focus-mock");
    expect(ids("focus-mock")).toEqual({ prev: "focus-paper-3", next: null });
  });

  it("Unit 1 goes back to Home and forward to 1.1.1", () => {
    expect(ids("u1")).toEqual({ prev: "", next: "u1-1-1" });
  });

  it("the last Check of Unit 1 is followed by Unit 2", () => {
    expect(ids("u1-4-check")).toEqual({ prev: "u1-4-3", next: "u2" });
  });

  it("the last Check of Unit 9 is followed by the focus section", () => {
    expect(ids("u9-3-check")).toEqual({ prev: "u9-3-3", next: "focus" });
  });

  it("the flat list is the curriculum order, 169 entries, each id once", () => {
    const seq = pageSequence();
    expect(seq.map((e) => e.id)).toEqual(curriculumOrder());
    // Home 1 + units 9 + unit subjects 94 + Check pages 32 + focus pages 32 + mock 1.
    expect(seq).toHaveLength(1 + 9 + 94 + 32 + 32 + 1);
    expect(new Set(seq.map((e) => e.id)).size).toBe(seq.length);
  });

  it("every entry has a route, a title and no slide, lecture, source or class material wording", () => {
    for (const e of pageSequence()) {
      expect(e.to).toBe(e.id ? `/${e.id}` : "/");
      expect(e.title, e.id).toEqual(expect.any(String));
      expect(e.title, e.id).not.toMatch(/slide|lecture|source|class material|Exam Q\d/i);
    }
  });

  it("returned links carry id, to and title only", () => {
    const { next } = pageNav("u1-1-1");
    expect(Object.keys(next).sort()).toEqual(["id", "title", "to"]);
    expect(next).toEqual({ id: "u1-1-2", to: "/u1-1-2", title: `${pageById["u1-1-2"].no} ${pageById["u1-1-2"].title}` });
  });
});

describe("pageNav route ids", () => {
  it("a topic id stands for its Check page", () => {
    expect(canonicalId("u4-2")).toBe("u4-2-check");
    expect(pageNav("u4-2")).toEqual(pageNav("u4-2-check"));
  });

  it("focus-start is the focus overview", () => {
    expect(canonicalId("focus-start")).toBe("focus");
    expect(pageNav("focus-start")).toEqual(pageNav("focus"));
  });

  it("mock-exam is the mock exam page", () => {
    expect(canonicalId("mock-exam")).toBe("focus-mock");
    expect(pageNav("mock-exam")).toEqual(pageNav("focus-mock"));
  });

  it("unknown id, undefined and 'constructor' give both null", () => {
    for (const id of ["no-such-page", undefined, "constructor", "__proto__", "toString"]) {
      expect(pageNav(id)).toEqual({ prev: null, next: null });
    }
  });
});

describe("pageNav importantOnly", () => {
  it("skips hidden pages: u4-2-1 gets the Unit 4 overview and 4.2.2, not 4.1.check and 4.2.2 raw", () => {
    expect(isImportantSubject("u4-2-1")).toBe(true);
    expect(ids("u4-2-1", { importantOnly: true })).toEqual({ prev: "u4", next: "u4-2-2" });
    expect(ids("u4-2-1")).toEqual({ prev: "u4-1-check", next: "u4-2-2" });
  });

  it("walks over hidden pages to the next visible one in both directions", () => {
    // 6.1.2 is important; its raw previous is 6.1.1 (hidden), so the important walk lands on the Unit 6 overview (visible).
    expect(ids("u6-1-2", { importantOnly: true })).toEqual({ prev: "u6", next: "u6-1-3" });
    // 6.3.1 is important; the next Check is 6.3.check (visible). Walk back from 6.2.check to the 6.1.3 page.
    expect(ids("u6-3-1", { importantOnly: true })).toEqual({ prev: "u6-2-check", next: "u6-3-check" });
  });

  it("u5 and u7 overviews are never returned from an important page", () => {
    const important = pageSequence().filter((e) => e.inImportantView).map((e) => e.id);
    for (const id of important) {
      const { prev, next } = pageNav(id, { importantOnly: true });
      expect([prev?.id, next?.id], id).not.toContain("u5");
      expect([prev?.id, next?.id], id).not.toContain("u7");
    }
  });

  it("every returned neighbour is visible in important view when the current page is", () => {
    for (const e of pageSequence()) {
      if (!visibleInImportant(e.id)) continue;
      const { prev, next } = pageNav(e.id, { importantOnly: true });
      for (const n of [prev, next]) if (n) expect(visibleInImportant(n.id), `${e.id} -> ${n.id}`).toBe(true);
    }
  });

  it("the walk matches the data-derived visibility for every page", () => {
    const seq = curriculumOrder();
    for (const id of seq) {
      if (!visibleInImportant(id)) continue;
      const at = seq.indexOf(id);
      const prev = seq.slice(0, at).reverse().find(visibleInImportant) ?? null;
      const next = seq.slice(at + 1).find(visibleInImportant) ?? null;
      expect(ids(id, { importantOnly: true }), id).toEqual({ prev, next });
    }
  });

  it("a hidden current page still skips hidden neighbours: u1-1-1 gets Unit 1 and 1.2.1", () => {
    expect(isImportantSubject("u1-1-1")).toBe(false);
    expect(ids("u1-1-1", { importantOnly: true })).toEqual({ prev: "u1", next: "u1-2-1" });
  });

  it("a hidden Check page skips hidden neighbours: u4-4-check gets 4.3 Check and Unit 6", () => {
    expect(isImportantTopic("u4-4")).toBe(false);
    expect(ids("u4-4-check", { importantOnly: true })).toEqual({ prev: "u4-3-check", next: "u6" });
    expect(ids("u4-4-check")).toEqual({ prev: "u4-4-3", next: "u5" });
  });

  it("Check titles are '<topic title> · Check'", () => {
    const check = pageSequence().find((e) => e.id === "u4-2-check");
    expect(check.title).toBe(`${topicById["u4-2"].title} · Check`);
    expect(pageNav("u4-2-1").prev.title).toBe(`${topicById["u4-1"].title} · Check`);
  });

  it("with the mode off, nothing is skipped", () => {
    expect(ids("u4-2-1", { importantOnly: false })).toEqual(ids("u4-2-1"));
  });
});
