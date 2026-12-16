// Important pill: the component, and the sidebar entries that carry it (names stay natural, no extra tab stop).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { pageById, subjectsOf, topicById } from "../../../js/curriculum.js";
import { importantSubjects, isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { routes } from "../routes.jsx";
import { ImportantTag, TitleRow } from "./ImportantTag.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("ImportantTag", () => {
  it("shows the visible word, is not focusable and adds no role", () => {
    const { container } = render(<ImportantTag />);
    const tag = screen.getByText("Important");
    expect(tag).toHaveClass("important-tag");
    expect(tag.textContent).toBe("Important");
    expect(tag).not.toHaveAttribute("tabindex");
    expect(tag).not.toHaveAttribute("role");
    expect(tag).not.toHaveAttribute("aria-label");
    expect(container.querySelectorAll("a, button, input, [tabindex]")).toHaveLength(0);
  });

  it("inName adds one hidden comma so the control name reads 'Title, Important'", () => {
    render(
      <a href="/x">
        TF-IDF
        <ImportantTag inName />
      </a>,
    );
    expect(screen.getByRole("link", { name: /^TF-IDF ?, Important$/ })).toBeInTheDocument(); // a browser may add a space before the comma
    expect(screen.getAllByText("Important")).toHaveLength(1); // visible once, never announced twice
    expect(document.querySelectorAll(".important-tag .sr-only")).toHaveLength(1);
  });

  it("TitleRow wraps the heading and one pill when important, and renders the heading alone when not", () => {
    const { rerender, container } = render(
      <TitleRow important>
        <h1>Page</h1>
      </TitleRow>,
    );
    expect(container.querySelector(".title-row")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Page" })).toBeInTheDocument(); // pill is outside the heading
    expect(screen.getAllByText("Important")).toHaveLength(1);
    rerender(
      <TitleRow important={false}>
        <h1>Page</h1>
      </TitleRow>,
    );
    expect(container.querySelector(".title-row")).toBeNull();
    expect(screen.queryByText("Important")).toBeNull();
  });
});

describe("sidebar tags", () => {
  it("marks an important subject and its topic with the word, in the control's name", async () => {
    renderAt("/u2-3-2");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const link = within(nav).getByRole("link", { name: /TF-IDF/ });
    expect(link).toHaveAttribute("href", "/u2-3-2");
    expect(link).toHaveAccessibleName(/^2\.3\.2 TF-IDF ?, Important$/);
    expect(link.querySelectorAll(".important-tag")).toHaveLength(1);
    const topic = within(nav).getByRole("button", { name: /TF-IDF and vector space models/ });
    expect(topic).toHaveAccessibleName(/^2\.3 TF-IDF and vector space models ?, Important$/);
    expect(topic.querySelectorAll(".important-tag")).toHaveLength(1);
  });

  it("leaves a topic and a subject that are not on the list with their plain names", async () => {
    renderAt("/u2-3-1"); // topic 2.3 is important, subject 2.3.1 is not
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const plain = within(nav).getByRole("link", { name: /Bag of words/ });
    expect(plain).toHaveAccessibleName("2.3.1 Bag of words and term frequency");
    expect(plain.querySelector(".important-tag")).toBeNull();
    expect(isImportantTopic("u2-3")).toBe(true);
    expect(isImportantSubject("u2-3-1")).toBe(false);
  });

  it("an unlisted topic has no tag on its group button", async () => {
    renderAt("/u2-1-1");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const topic = within(nav).getByRole("button", { name: /Statistical NLP fundamentals/ });
    expect(topic).toHaveAccessibleName("2.1 Statistical NLP fundamentals");
    expect(topic.querySelector(".important-tag")).toBeNull();
  });

  it("every subject link of an opened topic shows a tag exactly when it is listed; no tag adds a tab stop", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-1");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const stops = () => nav.querySelectorAll("a[href], button").length;
    const before = stops();
    for (const s of subjectsOf("u4").filter((x) => x.topicId === "u4-2" || x.topicId === "u4-1")) {
      const link = nav.querySelector(`a[href="/${s.id}"]`);
      if (link) expect(link.querySelectorAll(".important-tag")).toHaveLength(isImportantSubject(s.id) ? 1 : 0);
    }
    for (const id of importantSubjects.filter((x) => x.startsWith("u4-2-"))) {
      expect(nav.querySelector(`a[href="/${id}"] .important-tag`)).not.toBeNull();
    }
    await user.tab();
    expect(stops()).toBe(before); // pills are static text
    expect(nav.querySelectorAll(".important-tag a, .important-tag button, .important-tag [tabindex]")).toHaveLength(0);
  });

  it("Check this topic and Unit overview links carry no tag", async () => {
    renderAt("/u4-2-1");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const check = nav.querySelector(`a[href="/${topicById["u4-2"].checkId}"]`);
    expect(check).toHaveAccessibleName("Check this topic");
    expect(check.querySelector(".important-tag")).toBeNull();
    expect(within(nav).getByRole("link", { name: "Unit overview" })).toBeInTheDocument();
    expect(pageById["u4-2-1"].title).toBeTruthy();
  });
});
