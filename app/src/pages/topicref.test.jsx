// Topic reference line: the component, its place under each topic heading (unit overview, Check page), and its absence elsewhere.
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { topicById, unitById } from "../../../js/curriculum.js";
import { topicMaterials } from "../../../js/topicMaterials.js";
import { unitMaterials } from "../../../js/unitMaterials.js";
import { SubjectRoute } from "./SubjectRoute.jsx";
import { TopicQuiz } from "./TopicQuiz.jsx";
import { SourceCount, TopicRef } from "./TopicRef.jsx";
import { UnitOverview } from "./UnitOverview.jsx";
import { UnitOverviewStub } from "./UnitOverviewStub.jsx";

const TYPE = { pdf: "PDF", pptx: "Slides", docx: "Word", jpg: "Image", png: "Image" };
const typeOf = (f) => TYPE[f.split(".").pop().toLowerCase()];
const chipText = (e) => `${typeOf(e.file)} ${e.file} ${e.locator}`;
const chips = (el) => [...el.querySelectorAll("li.ref-chip")].map(norm);
const line = (list) => list.map(chipText);
const norm = (el) => el.textContent.replace(/\s+/g, " ").trim();
const allFiles = [...new Set(Object.values(topicMaterials).flat().map((e) => e.file))];
const countText = (n) => (n === 1 ? "1 source" : `${n} sources`);

describe("TopicRef", () => {
  it("renders nothing for an empty list (u8-2), an unknown id and an inherited property name", () => {
    for (const id of ["u8-2", "nope", "constructor", "__proto__"]) {
      const { container, unmount } = render(<TopicRef topicId={id} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });

  it("keeps the visible 'Reference:' label and a labelled list with one chip per source", () => {
    const { container } = render(<TopicRef topicId="u4-2" />);
    expect(container.querySelector(".topic-ref-label")).toHaveTextContent("Reference:");
    const list = screen.getByRole("list", { name: "Reference files" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(topicMaterials["u4-2"].length);
    expect(chips(container)).toEqual(line(topicMaterials["u4-2"]));
  });

  it("each chip shows a type word (PDF, Slides, Word, Image) in ink, file name whole and locator as data gives it", () => {
    const seen = new Set();
    for (const [id, list] of Object.entries(topicMaterials)) {
      if (list.length === 0) continue;
      const { container, unmount } = render(<TopicRef topicId={id} />);
      expect(chips(container), id).toEqual(line(list));
      for (const t of container.querySelectorAll(".ref-type")) seen.add(t.textContent);
      unmount();
    }
    expect([...seen].sort()).toEqual(["Image", "PDF", "Slides", "Word"]);
    const { container } = render(<TopicRef topicId="u6-3" />);
    expect(container).toHaveTextContent("section: 9. Prompt augmentation and grounded generation");
    expect(container).toHaveTextContent("Image AI_Hallunication.jpg image");
  });

  it("marker colour is the file-type token for the type, set on the chip's type span", () => {
    const { container } = render(<TopicRef topicId="u2-4" />);
    const pdf = [...container.querySelectorAll(".ref-type")].find((n) => n.textContent === "PDF");
    const slides = [...container.querySelectorAll(".ref-type")].find((n) => n.textContent === "Slides");
    expect(pdf.style.getPropertyValue("--ref-c")).toBe("var(--ft-pdf)");
    expect(slides.style.getPropertyValue("--ref-c")).toBe("var(--ft-slides)");
  });

  it("is plain text: no link, no tab stop, no title or data-source attribute", () => {
    const { container } = render(<TopicRef topicId="u2-2" />);
    expect(container.querySelectorAll("a, button, [tabindex], [title], [data-source]")).toHaveLength(0);
  });

  it("wraps long names: no truncation styles inline on the list or chips", () => {
    const { container } = render(<TopicRef topicId="u2-2" />);
    for (const n of container.querySelectorAll("ul, li, .ref-file")) expect(n.getAttribute("style")).toBeNull();
  });
});

describe("SourceCount", () => {
  it("shows 'n sources' (singular for 1), nothing for topics without material, never 'No sources'", () => {
    const { container, unmount } = render(<SourceCount topicId="u4-2" />);
    expect(container).toHaveTextContent(countText(topicMaterials["u4-2"].length));
    unmount();
    for (const id of ["u8-2", "nope", "constructor"]) {
      const r = render(<SourceCount topicId={id} />);
      expect(r.container).toBeEmptyDOMElement();
      r.unmount();
    }
    expect(document.body).not.toHaveTextContent("No sources");
  });

  it("is aria-hidden so the heading name stays the title (the chip list holds the same facts)", () => {
    const { container } = render(<SourceCount topicId="u4-2" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("unit overview shows the line under each topic heading", () => {
  it("full overview (unit 4): the heading's next block is the Reference line, for every topic", async () => {
    render(
      <MemoryRouter>
        <UnitOverview unit={unitById.u4} />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "Topics" });
    for (const tid of unitById.u4.topicIds) {
      const h3 = screen.getByRole("heading", { level: 3, name: new RegExp(topicById[tid].title) });
      const next = (h3.closest(".title-row") ?? h3).nextElementSibling;
      expect(next, tid).toHaveClass("topic-ref");
      expect(chips(next), tid).toEqual(line(topicMaterials[tid]));
      expect(h3, tid).toHaveTextContent(countText(topicMaterials[tid].length));
    }
    expect(document.querySelectorAll(".topic-ref")).toHaveLength(unitById.u4.topicIds.length);
  });

  it("keeps the Important tag next to the heading and puts the line after the heading row (u4-2 is important)", async () => {
    render(
      <MemoryRouter>
        <UnitOverview unit={unitById.u4} />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "Topics" });
    const row = screen.getByRole("heading", { level: 3, name: /Self-attention/ }).closest(".title-row");
    expect(row).not.toBeNull();
    expect(within(row).getByText("Important")).toBeInTheDocument();
    expect(row.nextElementSibling).toHaveClass("topic-ref");
  });

  it("stub (unit 1): the line follows each topic's heading, in topic order", () => {
    render(
      <MemoryRouter>
        <UnitOverviewStub unit={unitById.u1} />
      </MemoryRouter>,
    );
    const lines = [...document.querySelectorAll(".topic-ref")].map(chips);
    expect(lines).toEqual(unitById.u1.topicIds.map((tid) => line(topicMaterials[tid])));
    for (const tid of unitById.u1.topicIds) {
      const h2 = document.getElementById(`t-${tid}`);
      const next = (h2.closest(".title-row") ?? h2).nextElementSibling;
      expect(next, tid).toHaveClass("topic-ref");
    }
  });

  it("stub (unit 8): the empty topic u8-2 gets no line, the others do; unit 7 still has the unit line empty but topic lines", () => {
    const { unmount } = render(
      <MemoryRouter>
        <UnitOverviewStub unit={unitById.u8} />
      </MemoryRouter>,
    );
    expect(document.querySelectorAll(".topic-ref")).toHaveLength(unitById.u8.topicIds.length - 1);
    expect(document.getElementById("t-u8-2").closest("section").querySelector(".topic-ref")).toBeNull();
    expect(document.getElementById("t-u8-2")).not.toHaveTextContent(/source/i);
    unmount();
    render(
      <MemoryRouter>
        <UnitOverviewStub unit={unitById.u7} />
      </MemoryRouter>,
    );
    expect(document.querySelector(".unit-ref")).toBeNull();
    expect(document.querySelectorAll(".topic-ref")).toHaveLength(2);
  });

  it("the unit line and the topic lines do not share a class (the h1's next sibling is still the unit line)", () => {
    render(
      <MemoryRouter>
        <UnitOverviewStub unit={unitById.u1} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1 }).nextElementSibling).toHaveClass("unit-ref");
    expect(document.querySelectorAll(".unit-ref")).toHaveLength(1);
    for (const n of unitMaterials.u1) expect(document.querySelector(".unit-ref")).toHaveTextContent(n);
  });
});

describe("topic Check page shows the line under its h1", () => {
  const load = async () => null;

  it("is the next element after the h1 (u4-2), with the same text as the overview", async () => {
    render(<TopicQuiz topicId="u4-2" load={load} />);
    const h1 = screen.getByRole("heading", { level: 1 });
    const p = (h1.closest(".title-row") ?? h1).nextElementSibling;
    expect(p).toHaveClass("topic-ref");
    expect(chips(p)).toEqual(line(topicMaterials["u4-2"]));
    expect(h1).toHaveTextContent(countText(topicMaterials["u4-2"].length));
    await screen.findAllByText("Questions for this subject are not on the new site yet.");
  });

  it("is absent for an empty topic (u8-2) and for an unknown topic", async () => {
    const { unmount } = render(<TopicQuiz topicId="u8-2" load={load} />);
    expect(document.querySelector(".topic-ref")).toBeNull();
    unmount();
    render(<TopicQuiz topicId="nope" load={load} />);
    expect(document.querySelector(".topic-ref")).toBeNull();
  });

  it("one line per topic across all topics that have material", async () => {
    for (const tid of Object.keys(topicMaterials)) {
      const { unmount } = render(<TopicQuiz topicId={tid} load={load} />);
      expect(document.querySelectorAll(".topic-ref"), tid).toHaveLength(topicMaterials[tid].length ? 1 : 0);
      unmount();
    }
  });
});

describe("subject pages carry no reference line", () => {
  it("a real subject page (u4-2-2) has no 'Reference:' line and none of the topic files", async () => {
    const router = createMemoryRouter([{ path: "/:pageId/:section?", element: <SubjectRoute /> }], { initialEntries: ["/u4-2-2"] });
    const { container } = render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { level: 2, name: "Theory" });
    expect(container.querySelector(".topic-ref, .unit-ref")).toBeNull();
    const text = container.textContent;
    expect(text).not.toMatch(/Reference:/);
    for (const f of allFiles) expect(text, f).not.toContain(f);
  });
});
