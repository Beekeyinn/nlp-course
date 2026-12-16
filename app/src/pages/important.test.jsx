// Important pill on unit overviews (map and stub), the subject header (loaded and loading) and the topic quiz title.
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { pageById, subjectsOf, topicById, unitById } from "../../../js/curriculum.js";
import { importantSubjects, isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { boundFixture, subjectFixture } from "../test/fixtures/subject.js";
import { routes } from "../routes.jsx";
import { SubjectPage } from "../subject/SubjectPage.jsx";
import { SubjectView } from "./SubjectView.jsx";
import { TopicQuiz } from "./TopicQuiz.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const mainOf = () => within(screen.getByRole("main"));
// Expected pills on a unit page: its important topics plus its important subjects.
function expectedPills(unitId) {
  const topics = unitById[unitId].topicIds.filter(isImportantTopic).length;
  const subjects = subjectsOf(unitId).filter((s) => isImportantSubject(s.id)).length;
  return topics + subjects;
}

describe("unit overview with a map (unit 4)", () => {
  it("tags the important topics and subjects beside their text, outside the headings and links", async () => {
    renderAt("/u4");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });
    expect(main.getAllByText("Important")).toHaveLength(expectedPills("u4"));
    expect(expectedPills("u4")).toBe(10); // topics 4.2 and 4.3, subjects 4.2.1-4.2.5 and 4.3.1-4.3.3

    const h3 = main.getByRole("heading", { level: 3, name: /4\.2 Self-attention/ });
    expect(h3).toHaveAccessibleName("4.2 Self-attention");
    expect(h3.parentElement).toHaveClass("title-row");
    expect(h3.parentElement.querySelectorAll(".important-tag")).toHaveLength(1);

    const link = main.getByRole("link", { name: pageById["u4-2-3"].title });
    expect(link).toHaveAccessibleName("Multi-head attention");
    expect(link.closest("li").querySelectorAll(".important-tag")).toHaveLength(1);
    expect(link.querySelector(".important-tag")).toBeNull();
  });

  it("leaves topics and subjects that are not listed untagged", async () => {
    renderAt("/u4");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });
    const h3 = main.getByRole("heading", { level: 3, name: /4\.1 Why attention/ });
    expect(h3.parentElement).not.toHaveClass("title-row");
    const plain = main.getByRole("link", { name: pageById["u4-1-1"].title });
    expect(plain.closest("li").querySelector(".important-tag")).toBeNull();
    const section = h3.closest("section");
    expect(section.querySelector(".important-tag")).toBeNull();
  });
});

describe("unit overview with a map (unit 6) and an untagged unit", () => {
  it("tags topics next to the h3 link and subjects after their links", async () => {
    renderAt("/u6");
    const main = mainOf();
    await main.findByRole("heading", { level: 1 });
    expect(main.getAllByText("Important")).toHaveLength(expectedPills("u6"));
    const topic = topicById["u6-2"];
    const h3 = main.getByRole("heading", { level: 3, name: new RegExp(`${topic.no.replace(/\./g, "\\.")}\\s*${topic.title}`) });
    expect(h3.parentElement).toHaveClass("title-row");
    expect(h3.parentElement.querySelectorAll(".important-tag")).toHaveLength(1);
    const link = main.getByRole("link", { name: pageById["u6-2-1"].title });
    expect(link.closest("li").querySelectorAll(".important-tag")).toHaveLength(1);
    expect(link.querySelector(".important-tag")).toBeNull();
  });

  it("shows no pill on a unit with no listed subject", async () => {
    renderAt("/u5");
    const main = mainOf();
    await main.findByRole("heading", { level: 1 });
    expect(main.queryByText("Important")).toBeNull();
    expect(expectedPills("u5")).toBe(0);
  });
});

function renderSubjectPage(id) {
  const router = createMemoryRouter(
    [{ path: "/:pageId/:section?", element: <SubjectPage subject={{ ...subjectFixture, id }} bound={boundFixture} sections={{}} /> }],
    { initialEntries: [`/${id}`] },
  );
  render(<RouterProvider router={router} />);
}

describe("subject header", () => {
  it("an important subject shows one pill beside the h1, outside it", () => {
    renderSubjectPage("u4-2-2");
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveAccessibleName(subjectFixture.title);
    expect(h1.parentElement).toHaveClass("title-row");
    expect(screen.getAllByText("Important")).toHaveLength(1);
    expect(h1.querySelector(".important-tag")).toBeNull();
  });

  it("a subject that is not listed has no pill and no row wrapper", () => {
    renderSubjectPage("u4-1-1");
    expect(screen.getByRole("heading", { level: 1 }).parentElement).not.toHaveClass("title-row");
    expect(screen.queryByText("Important")).toBeNull();
  });

  it("the loading heading of an important subject carries the pill too", () => {
    const entry = { load: () => new Promise(() => {}) };
    render(<SubjectView id="u4-2-4" entry={entry} />);
    const h1 = screen.getByRole("heading", { level: 1, name: pageById["u4-2-4"].title });
    expect(h1.parentElement).toHaveClass("title-row");
    expect(screen.getAllByText("Important")).toHaveLength(1);
  });
});

describe("topic quiz title", () => {
  const load = async () => null;

  it("an important topic shows one pill beside the h1", async () => {
    render(<TopicQuiz topicId="u2-3" load={load} />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveAccessibleName(`${topicById["u2-3"].title} · Check`);
    expect(h1.parentElement).toHaveClass("title-row");
    expect(screen.getAllByText("Important")).toHaveLength(1);
    await screen.findAllByText("Questions for this subject are not on the new site yet.");
  });

  it("a topic that is not listed and an unknown topic show none", async () => {
    const { unmount } = render(<TopicQuiz topicId="u2-1" load={load} />);
    await screen.findAllByText("Questions for this subject are not on the new site yet.");
    expect(screen.queryByText("Important")).toBeNull();
    unmount();
    render(<TopicQuiz topicId="zz-nope" load={load} />);
    expect(screen.queryByText("Important")).toBeNull();
    expect(importantSubjects.length).toBe(27);
  });
});
