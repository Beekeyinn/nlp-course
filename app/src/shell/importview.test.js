// isInImportantView (js/importance.js) and the Sidebar Important tree. Expectations come from the curriculum and
// the importance list, not from the implementation. importantTree is not exported, so the contract reads the rendered tree.
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { topics, units } from "../../../js/curriculum.js";
import { importantSubjects, isImportantTopic, isInImportantView } from "../../../js/importance.js";
import { routes } from "../routes.jsx";
import { pageSequence } from "./pageNav.js";

const UNKNOWN = ["", "nope", "u99", "u4-2-check-x", "constructor", "__proto__", "focus-nope", undefined, null, 42, {}];

// Ids the Sidebar tree can hold: unit overviews, curriculum subjects and topic Check pages (not Home, focus or the mock).
const TREE_SPACE = new Set([...units.map((u) => u.id), ...topics.flatMap((t) => [...t.subjectIds, t.checkId])]);

describe("isInImportantView", () => {
  it("a unit is in view exactly when one of its topics is important", () => {
    for (const u of units) expect(isInImportantView(u.id), u.id).toBe(u.topicIds.some(isImportantTopic));
    const flags = units.map((u) => isInImportantView(u.id));
    expect(flags).toContain(true);
    expect(flags).toContain(false);
  });

  it("a subject is in view exactly when it is on the importance list", () => {
    for (const t of topics) for (const sid of t.subjectIds) expect(isInImportantView(sid), sid).toBe(importantSubjects.includes(sid));
    expect(importantSubjects.every((id) => isInImportantView(id))).toBe(true);
  });

  it("a Check page is in view exactly when its topic is important", () => {
    for (const t of topics) expect(isInImportantView(t.checkId), t.checkId).toBe(isImportantTopic(t.id));
  });

  it("unknown ids, non-strings and prototype names are false", () => {
    for (const id of UNKNOWN) expect(isInImportantView(id), String(id)).toBe(false);
  });
});

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(createElement(RouterProvider, { router }));
  return router;
}

const reset = () => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
};
beforeEach(reset);
afterEach(() => {
  cleanup();
  reset();
});

describe("Sidebar Important tree with no current page", () => {
  it("its link ids are exactly the unit, subject and Check ids that isInImportantView keeps", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/");
    const navEl = await screen.findByRole("navigation", { name: "Contents" });

    // Open every group (unit, then topic) so each leaf row is in the DOM. Bounded: the tree has 9 units and 32 topics.
    for (let i = 0; i < 100; i += 1) {
      const closed = navEl.querySelector('[data-nav-key][aria-expanded="false"]');
      if (!closed) break;
      fireEvent.click(closed);
    }
    expect(navEl.querySelector('[data-nav-key][aria-expanded="false"]')).toBeNull();

    const treeIds = [...navEl.querySelectorAll('[data-nav-key^="l:"]')].map((el) => el.dataset.navKey.slice(2)).filter((id) => id !== "focus");
    const expected = pageSequence()
      .filter((e) => e.inImportantView && TREE_SPACE.has(e.id))
      .map((e) => e.id);

    expect(expected.length).toBeGreaterThan(0);
    expect(new Set(treeIds).size).toBe(treeIds.length);
    expect(treeIds).toEqual(expected);
  });
});
