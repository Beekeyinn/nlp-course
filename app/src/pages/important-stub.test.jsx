// Unit page topic list: filter, count line, empty state. Every unit has a map now, so the map-less stub is covered in unitoverview.test.jsx.
// Counts come from js/importance.js and js/curriculum.js, never typed in.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { subjectsOf, unitById } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { routes } from "../routes.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const reset = () => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
};
beforeEach(reset);
afterEach(reset);

const toggle = () => screen.getByRole("button", { name: "Important only" });
const mainOf = () => within(screen.getByRole("main"));
// Lazy route: loading view has h1 too. Wait for #unit-topics.
const settled = () => waitFor(() => expect(document.getElementById("unit-topics")).toBeInTheDocument());
// Href lookup: u6 topic title = subject title, same link name.
const subjectLink = (id) => document.querySelector(`main .unit-subjects a[href="/${id}"]`);
// Count line text: topics and subjects, each as shown of total.
const countLine = (topicsShown, topicsAll, subjectsShown, subjectsAll) =>
  `Showing ${topicsShown} of ${topicsAll} topics and ${subjectsShown} of ${subjectsAll} subjects (important only).`;
// Expected numbers for a unit, all derived from the curriculum and the importance lists.
function countFor(unitId) {
  const { topicIds } = unitById[unitId];
  const subjects = subjectsOf(unitId);
  const topicsShown = topicIds.filter(isImportantTopic).length;
  const subjectsShown = subjects.filter((s) => isImportantSubject(s.id)).length;
  return {
    topicsShown,
    topicsAll: topicIds.length,
    subjectsShown,
    subjectsAll: subjects.length,
    text: countLine(topicsShown, topicIds.length, subjectsShown, subjects.length),
  };
}
// Topic titles are h3 on the stub; the "Topics" heading stays h2 (id unit-topics).
const topicHeads = () => mainOf().queryAllByRole("heading", { level: 3 });
// Empty-state copy, shown with the Show all topics button when the mode is on and nothing is kept.
const EMPTY_TEXT = /Important only is on, and this unit has no important topics\./;
// Layout's sr-only status (outside main): the announced text after each mode change.
const ALL_TEXT = "Contents and unit pages now show all topics";
const liveText = () => screen.getAllByRole("status").find((el) => !el.closest("main")).textContent;

// Units under test. Every unit has a concept map (unitMaps.js) now; the topic list and important filter behave the same on each.
// u9 keeps one of its three topics.
const STUB_UNITS = ["u6", "u7", "u8", "u9"];

describe("unit stub: unit with important topics (u6)", () => {
  it("keeps every important topic, drops non-important subjects, and shows the count under the topics", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u6");
    const main = mainOf();
    await settled();

    const topicIds = unitById.u6.topicIds;
    const kept = topicIds.filter(isImportantTopic);
    const c = countFor("u6");
    expect(kept).toHaveLength(topicIds.length); // every u6 topic holds an important subject
    expect(main.getByText(c.text)).toBeInTheDocument();
    // Count sits right under the Topics heading, inside the same region.
    expect(document.getElementById("unit-topics").nextElementSibling).toBe(main.getByText(c.text).closest("p"));

    expect(topicHeads()).toHaveLength(kept.length);

    for (const s of subjectsOf("u6")) {
      if (isImportantSubject(s.id)) expect(subjectLink(s.id)).not.toBeNull();
      else expect(subjectLink(s.id)).toBeNull();
    }
    expect(main.getAllByText("Important")).toHaveLength(
      kept.length + subjectsOf("u6").filter((s) => isImportantSubject(s.id)).length,
    );
  });

  it("with the mode off, lists every topic and subject with no count line", async () => {
    renderAt("/u6");
    const main = mainOf();
    await settled();
    expect(topicHeads()).toHaveLength(unitById.u6.topicIds.length);
    for (const s of subjectsOf("u6")) {
      expect(subjectLink(s.id)).not.toBeNull();
    }
    expect(main.queryByText(/important only\)/)).toBeNull();
  });

  it("subject counts differ from topic counts: the line gives both pairs, and the list has the shown subjects", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u6");
    const main = mainOf();
    await settled();
    const c = countFor("u6");
    expect(c.subjectsAll).not.toBe(c.topicsAll); // curriculum: more subjects than topics
    expect(c.subjectsShown).not.toBe(c.topicsShown); // filter keeps a different count of each
    expect(main.getByText(c.text)).toBeInTheDocument();
    expect(document.querySelectorAll("main .unit-subjects > li")).toHaveLength(c.subjectsShown);
  });
});

describe("unit stub: unit with partly important subjects (u8)", () => {
  it("keeps every topic, shows the count, and only the important subjects", async () => {
    const user = userEvent.setup();
    renderAt("/u8");
    const main = mainOf();
    await settled();
    expect(main.queryByText(/important only\)/)).toBeNull();

    await user.click(toggle());
    const topicIds = unitById.u8.topicIds;
    const kept = topicIds.filter(isImportantTopic);
    expect(kept).toHaveLength(topicIds.length); // u8: topics all kept, subjects filtered
    expect(main.getByText(countFor("u8").text)).toBeInTheDocument();
    expect(topicHeads()).toHaveLength(kept.length);
    for (const s of subjectsOf("u8")) {
      if (isImportantSubject(s.id)) expect(subjectLink(s.id)).not.toBeNull();
      else expect(subjectLink(s.id)).toBeNull();
    }
  });
});

describe("unit stub: unit with no important topic (u7)", () => {
  it("shows the empty message and no count line or topic sections", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u7");
    const main = mainOf();
    await settled();
    expect(unitById.u7.topicIds.some(isImportantTopic)).toBe(false);
    expect(main.getByText(EMPTY_TEXT)).toBeInTheDocument();
    expect(main.getByRole("button", { name: "Show all topics" })).toBeInTheDocument();
    expect(main.queryByText(/important only\)/)).toBeNull();
    expect(topicHeads()).toHaveLength(0);
    // Page nav (Previous/Next) and the concept map (always shows every subject) are the only links allowed in main; the empty state has no topic or subject links.
    const allowed = (el) => el.closest("nav[aria-label=\"Previous and next page\"]") || el.closest("[aria-label=\"Concept map of unit 7\"]");
    expect(main.queryAllByRole("link", { name: /./ }).filter((el) => !allowed(el))).toHaveLength(0);
  });

  it("Show all topics turns the mode off, lists the topics, and focuses #unit-topics", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.important", "important");
    renderAt("/u7");
    const main = mainOf();
    await settled();

    await user.click(main.getByRole("button", { name: "Show all topics" }));
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT)); // announcement lands before the focus check
    expect(document.getElementById("unit-topics")).toHaveFocus();
    expect(main.queryByText(EMPTY_TEXT)).toBeNull();
    expect(topicHeads()).toHaveLength(unitById.u7.topicIds.length);
    for (const s of subjectsOf("u7")) {
      expect(subjectLink(s.id)).not.toBeNull();
    }
  });
});

describe("unit stub: count line and empty state across every stub unit", () => {
  it.each(STUB_UNITS)("%s: count line matches the curriculum, or the empty state appears when none", async (unitId) => {
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${unitId}`);
    const main = mainOf();
    await settled();
    const { topicIds } = unitById[unitId];
    const kept = topicIds.filter(isImportantTopic).length;
    if (kept === 0) {
      expect(main.getByText(EMPTY_TEXT)).toBeInTheDocument();
    } else {
      expect(main.getByText(countFor(unitId).text)).toBeInTheDocument();
    }
  });

  it.each(STUB_UNITS)("%s: the Topics h2 keeps its node and tabindex -1 across the mode toggle", async (unitId) => {
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${unitId}`);
    await settled();
    const heading = document.getElementById("unit-topics");
    expect(heading.tagName).toBe("H2");
    expect(heading).toHaveTextContent(/^Topics$/);
    expect(heading).toHaveAttribute("tabindex", "-1");

    await userEvent.setup().click(toggle()); // mode off: same node, still focusable
    expect(document.getElementById("unit-topics")).toBe(heading);
    expect(heading).toHaveAttribute("tabindex", "-1");
  });
});

describe("unit stub: count-line Show all topics and subjects button on a partly filtered unit (u6)", () => {
  it("sits beside the count line, turns the mode off, lists every subject and focuses #unit-topics", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.important", "important");
    renderAt("/u6");
    const main = mainOf();
    await settled();
    const c = countFor("u6");
    const count = main.getByText(c.text).closest("p");
    expect(count).toBe(document.getElementById("unit-topics").nextElementSibling);
    expect(subjectsOf("u6").some((s) => !isImportantSubject(s.id))).toBe(true); // subjects are what is filtered here

    await user.click(within(count).getByRole("button", { name: "Show all topics and subjects" }));
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT)); // announcement lands before the focus check
    expect(document.getElementById("unit-topics")).toHaveFocus();
    expect(main.queryByText(/important only\)/)).toBeNull();
    expect(topicHeads()).toHaveLength(unitById.u6.topicIds.length);
    for (const s of subjectsOf("u6")) {
      expect(subjectLink(s.id)).not.toBeNull();
    }
  });

  it("announces the change in the live status", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.important", "important");
    renderAt("/u6");
    const main = mainOf();
    await settled();
    const count = main.getByText(countFor("u6").text).closest("p");
    await user.click(within(count).getByRole("button", { name: "Show all topics and subjects" }));
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT));
  });
});
