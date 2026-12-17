import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unitById } from "../../../js/curriculum.js";
import { MathText } from "../math/MathText.jsx";
import { boundFixture, subjectFixture } from "../test/fixtures/subject.js";
import { hintDomId, panelDomId, presentTabs, TAB_OF, tabDomId } from "./groups.js";
import { SECTION_IDS, SECTION_TITLES } from "./sections.js";
import { SubjectPage } from "./SubjectPage.jsx";

const here = dirname(fileURLToPath(import.meta.url));

// Default geometry is "mid page": jsdom reports scrollHeight 0, which would make every scroll look like the bottom.
const restoreFns = [];
function stubProp(target, key, value) {
  const desc = Object.getOwnPropertyDescriptor(target, key);
  restoreFns.push(() => (desc ? Object.defineProperty(target, key, desc) : delete target[key]));
  Object.defineProperty(target, key, { configurable: true, writable: true, value });
}
function setGeometry({ scrollY = 0, innerHeight = 800, scrollHeight = 5000 } = {}) {
  stubProp(window, "scrollY", scrollY);
  stubProp(window, "innerHeight", innerHeight);
  stubProp(document.documentElement, "scrollHeight", scrollHeight);
}

/** jsdom has no layout. Give the pinned tab bar (key "bar") and named sections a top edge, everything else zero. */
function stubRects(tops) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function rect() {
    const key = this.classList?.contains("subject-tabs") ? "bar" : this.id;
    const top = tops[key] ?? 0;
    return { top, bottom: top + 40, left: 0, right: 0, width: 0, height: 40, x: 0, y: top, toJSON() {} };
  });
}

/** jsdom: no position cascade. Answer for pinned bar only; rest real. */
function stubBarPosition(position) {
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((elt, pseudo) =>
    elt?.classList?.contains("subject-tabs") ? { position: typeof position === "function" ? position() : position } : real(elt, pseudo),
  );
}

const el = (id) => document.getElementById(id);
const Fig = ({ values }) => <p>FIG d={values.d}</p>;
const SECTION_NODES = { see: <p>SEE</p>, check: <p>CHECK</p> };
const ALL_SECTION_NODES = { see: <p>SEE</p>, check: <p>CHECK</p>, exam: <p>EXAM</p>, practise: <p>PRACTISE</p> };

function renderSubject({
  subject = subjectFixture,
  bound = boundFixture,
  figures = {},
  sections = SECTION_NODES,
  path = "/u4-2-2",
  strict = false,
} = {}) {
  const router = createMemoryRouter(
    [
      {
        path: "/:pageId/:section?",
        element: <SubjectPage subject={subject} bound={bound} figures={figures} sections={sections} />,
      },
    ],
    { initialEntries: [path] },
  );
  const app = <RouterProvider router={router} />;
  const utils = render(strict ? <StrictMode>{app}</StrictMode> : app);
  return { router, ...utils };
}

// Tabs by accessible name. The tablist is absent when the subject has one tab.
const tablist = () => screen.queryByRole("tablist", { name: "Subject sections" });
const tab = (name) => screen.getByRole("tab", { name });
const tabNames = () => screen.queryAllByRole("tab").map((t) => t.textContent);
const selectedTabNames = () => screen.queryAllByRole("tab").filter((t) => t.getAttribute("aria-selected") === "true").map((t) => t.textContent);

/** Clicks each named tab in turn so its panel mounts (tabs mount on first visit). */
async function visit(user, ...names) {
  for (const name of names) await user.click(tab(name));
}

beforeEach(() => {
  setGeometry();
});

afterEach(() => {
  restoreFns.splice(0).reverse().forEach((restore) => restore());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.style.removeProperty("--tabs-h");
});

describe("subject page structure", () => {
  it("1. orders all sections canonically, whatever order the caller passes them in, and the tabs in Learn, Understand, Exam order", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: { practise: <p>P</p>, exam: <p>E</p>, check: <p>C</p>, see: <p>S</p> } });
    expect(SECTION_IDS).toEqual(["theory", "intuition", "work", "see", "check", "exam", "practise"]);
    expect(tabNames()).toEqual(["Learn", "Understand", "Exam"]);
    await visit(user, "Understand", "Exam");
    // DOM order follows the tabs: each tab keeps its sections in canonical order.
    const sections = [...document.querySelectorAll("section.subject-section")].map((s) => s.id);
    expect(sections).toEqual(["theory", "work", "intuition", "see", "check", "exam", "practise"]);
  });

  it("2. a subject with only theory has one section and no tablist, tab or tabpanel roles", () => {
    renderSubject({ subject: { ...subjectFixture, intuition: undefined, workItOut: undefined }, sections: {} });
    expect(el("theory")).not.toBeNull();
    for (const id of ["intuition", "work", "see", "check"]) expect(el(id)).toBeNull();
    expect(tablist()).toBeNull();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryAllByRole("tabpanel")).toHaveLength(0);
    expect(screen.queryByText(/of 1$/)).toBeNull();
  });

  it("3. renders exactly one h1, the subject title", () => {
    renderSubject();
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe(subjectFixture.title);
  });

  it("4. breadcrumb links to the unit overview", () => {
    renderSubject();
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    const link = within(crumbs).getByRole("link");
    expect(link.getAttribute("href")).toMatch(/\/u4$/);
    expect(link.textContent).toBe(`Unit ${unitById.u4.no} · ${unitById.u4.title}`);
  });
});

describe("tablist semantics", () => {
  it("T1. the tablist is named; the active tab is selected, focusable and controls its panel; the others are not in tab order", () => {
    renderSubject({ sections: ALL_SECTION_NODES });
    const list = within(tablist());
    expect(list.getAllByRole("tab")).toHaveLength(3);
    expect(tab("Learn")).toHaveAttribute("aria-selected", "true");
    expect(tab("Learn")).toHaveAttribute("tabindex", "0");
    expect(tab("Understand")).toHaveAttribute("aria-selected", "false");
    expect(tab("Understand")).toHaveAttribute("tabindex", "-1");
    expect(tab("Learn")).toHaveAttribute("id", tabDomId("learn"));
    expect(tab("Learn")).toHaveAttribute("aria-controls", panelDomId("learn"));
  });

  it("T2. only mounted tabs point aria-controls at a panel; a never-visited tab has no aria-controls and no panel", () => {
    renderSubject({ sections: ALL_SECTION_NODES });
    expect(tab("Understand")).not.toHaveAttribute("aria-controls");
    expect(el(panelDomId("understand"))).toBeNull();
    expect(screen.getByRole("tabpanel", { name: "Learn" })).toBe(el(panelDomId("learn")));
  });

  it("T3. ArrowRight and ArrowLeft move focus to the next or previous tab, wrapping at both ends, and do not select", async () => {
    const user = userEvent.setup();
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    act(() => tab("Learn").focus());

    await user.keyboard("{ArrowRight}");
    expect(tab("Understand")).toHaveFocus();
    expect(tab("Understand")).toHaveAttribute("aria-selected", "false");
    expect(selectedTabNames()).toEqual(["Learn"]);
    expect(screen.queryByRole("tabpanel", { name: "Understand" })).toBeNull(); // not mounted until selected
    expect(router.state.location.pathname).toBe("/u4-2-2");

    await user.keyboard("{ArrowRight}");
    expect(tab("Exam")).toHaveFocus();
    expect(selectedTabNames()).toEqual(["Learn"]);

    await user.keyboard("{ArrowRight}");
    expect(tab("Learn")).toHaveFocus();
    expect(selectedTabNames()).toEqual(["Learn"]);

    await user.keyboard("{ArrowLeft}");
    expect(tab("Exam")).toHaveFocus();
    expect(selectedTabNames()).toEqual(["Learn"]);
    expect(router.state.location.pathname).toBe("/u4-2-2");
  });

  it("T3b. Enter and Space select the focused tab; the URL and the panel follow the selection", async () => {
    const user = userEvent.setup();
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    act(() => tab("Learn").focus());

    await user.keyboard("{ArrowRight}");
    await user.keyboard("{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/intuition"));
    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(tab("Understand")).toHaveFocus();

    await user.keyboard("{ArrowRight}"); // focus only again
    expect(selectedTabNames()).toEqual(["Understand"]);
    await user.keyboard(" ");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/exam"));
    expect(selectedTabNames()).toEqual(["Exam"]);
    expect(tab("Exam")).toHaveFocus();
  });

  it("T4. End and Home move focus to the last and first tab without selecting", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    act(() => tab("Learn").focus());

    await user.keyboard("{End}");
    expect(tab("Exam")).toHaveFocus();
    expect(selectedTabNames()).toEqual(["Learn"]);

    await user.keyboard("{Home}");
    expect(tab("Learn")).toHaveFocus();
    expect(selectedTabNames()).toEqual(["Learn"]);
  });

  it("T7. tabindex 0 follows focus across the tablist and returns to the selected tab when focus leaves it", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    act(() => tab("Learn").focus());
    expect(tab("Learn")).toHaveAttribute("tabindex", "0");

    await user.keyboard("{ArrowRight}");
    expect(tab("Understand")).toHaveAttribute("tabindex", "0");
    expect(tab("Learn")).toHaveAttribute("tabindex", "-1");
    expect(tab("Exam")).toHaveAttribute("tabindex", "-1");

    // Focus to panel (outside tablist): tab stop back to selected.
    act(() => el(panelDomId("learn")).focus());
    expect(tab("Learn")).toHaveAttribute("tabindex", "0");
    expect(tab("Understand")).toHaveAttribute("tabindex", "-1");
    expect(selectedTabNames()).toEqual(["Learn"]);
  });

  it("T5. an arrow key with a modifier does nothing", async () => {
    const user = userEvent.setup();
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    act(() => tab("Learn").focus());
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(selectedTabNames()).toEqual(["Learn"]);
    expect(router.state.location.pathname).toBe("/u4-2-2");
  });

  it("T6. every tabpanel is labelled by its tab; the inactive visited panel is hidden and its content kept", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    await visit(user, "Understand");
    const learnPanel = el(panelDomId("learn"));
    const understandPanel = el(panelDomId("understand"));
    expect(learnPanel).toHaveAttribute("role", "tabpanel");
    expect(learnPanel).toHaveAttribute("aria-labelledby", tabDomId("learn"));
    expect(learnPanel).toHaveAttribute("hidden");
    expect(understandPanel).not.toHaveAttribute("hidden");
    expect(learnPanel.querySelector("#theory")).not.toBeNull();
    expect(screen.queryByRole("tabpanel", { name: "Learn" })).toBeNull();
    expect(screen.getByRole("tabpanel", { name: "Understand" })).toBe(understandPanel);
  });
});

describe("tab switching", () => {
  it("5. a tab click replaces the URL with the tab's first section, marks only that tab selected, and keeps focus on the tab", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject();
    spy.mockClear();

    await user.click(tab("Understand"));

    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/intuition"));
    expect(router.state.historyAction).toBe("REPLACE");
    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(tab("Understand")).toHaveFocus();
    expect(el("intuition-h")).not.toHaveFocus();
  });

  it("5b. a tab click scrolls instantly to the tab's first section only when that section is above the pinned bar", async () => {
    const user = userEvent.setup();
    stubRects({ bar: 60, intuition: -40 }); // bar bottom 100, section above it
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    renderSubject();
    spy.mockClear();

    await user.click(tab("Understand"));

    expect(spy).toHaveBeenCalledWith({ block: "start" });
    expect(spy).not.toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
    expect(spy.mock.contexts).toContain(el("intuition"));
  });

  it("5c. a tab click does not scroll when the tab's first section is already below the pinned bar", async () => {
    const user = userEvent.setup();
    stubRects({ bar: 60, intuition: 300 });
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    renderSubject();
    spy.mockClear();

    await user.click(tab("Understand"));

    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(spy.mock.contexts).not.toContain(el("intuition"));
  });

  it("6. section numbers follow the tab order: Learn 1-2, Understand 3-5, Exam 6-7", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    const num = (id) => el(id).querySelector(".sec-no").textContent;
    expect([num("theory"), num("work")]).toEqual(["1", "2"]);
    await visit(user, "Understand");
    expect([num("intuition"), num("see"), num("check")]).toEqual(["3", "4", "5"]);
    await visit(user, "Exam");
    expect([num("exam"), num("practise")]).toEqual(["6", "7"]);
  });

  it("7. a visited tab stays mounted and its state survives a switch away and back", async () => {
    const user = userEvent.setup();
    function Counter() {
      const [n, setN] = useState(0);
      return (
        <button type="button" onClick={() => setN(n + 1)}>
          Count {n}
        </button>
      );
    }
    renderSubject({ sections: { see: <Counter />, check: <p>CHECK</p> } });
    await visit(user, "Understand");
    await user.click(screen.getByRole("button", { name: "Count 0" }));
    await user.click(screen.getByRole("button", { name: "Count 1" }));
    expect(screen.getByRole("button", { name: "Count 2" })).toBeInTheDocument();

    await visit(user, "Learn");
    expect(el(panelDomId("understand"))).toHaveAttribute("hidden");
    await visit(user, "Understand");
    expect(el(panelDomId("understand"))).not.toHaveAttribute("hidden");
    expect(screen.getByRole("button", { name: "Count 2" })).toBeInTheDocument();
  });

  it("8. a never-visited tab is not mounted: no panel, no section, no text", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    expect(el(panelDomId("exam"))).toBeNull();
    expect(el("exam")).toBeNull();
    expect(screen.queryByText("EXAM")).toBeNull();

    await visit(user, "Exam");
    expect(el(panelDomId("exam"))).not.toHaveAttribute("hidden");
    expect(screen.getByText("EXAM")).toBeInTheDocument();
    expect(el(panelDomId("learn"))).toHaveAttribute("hidden");
  });
});

describe("route section param", () => {
  it("9. /u4-2-2/check selects its tab, scrolls instantly to the section, leaves the URL and focus alone", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject({ path: "/u4-2-2/check" });
    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(spy).toHaveBeenCalledWith({ block: "start" });
    expect(spy.mock.contexts).toContain(el("check"));
    expect(router.state.location.pathname).toBe("/u4-2-2/check");
    expect(document.activeElement).not.toBe(el("check-h"));
    expect(tab("Understand")).toHaveAttribute("aria-selected", "true");
  });

  it("9b. a section route that changes while mounted selects the other tab and scrolls to the section", async () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    spy.mockClear();

    await act(() => router.navigate("/u4-2-2/practise"));

    expect(selectedTabNames()).toEqual(["Exam"]);
    expect(spy.mock.contexts).toContain(el("practise"));
    expect(router.state.location.pathname).toBe("/u4-2-2/practise");
  });

  it("9c. a bare route after a section route opens Learn again", async () => {
    const { router } = renderSubject({ path: "/u4-2-2/check" });
    expect(selectedTabNames()).toEqual(["Understand"]);
    await act(() => router.navigate("/u4-2-2"));
    expect(selectedTabNames()).toEqual(["Learn"]);
  });

  it("9d. a bare route opens Learn", () => {
    renderSubject({ path: "/u4-2-2" });
    expect(selectedTabNames()).toEqual(["Learn"]);
  });

  it.each(["/u4-2-2/bogus", "/u4-2-2/exam"])(
    "9e. %s (unknown, or a section this subject does not have): no scroll, Learn stays, page renders",
    (path) => {
      const spy = vi.spyOn(Element.prototype, "scrollIntoView");
      renderSubject({ path });
      expect(spy).not.toHaveBeenCalled();
      expect(selectedTabNames()).toEqual(["Learn"]);
      expect(screen.getByRole("heading", { level: 1, name: subjectFixture.title })).toBeInTheDocument();
    },
  );
});

describe("tabs by content", () => {
  it("10. a tab with no present sections is not shown", () => {
    renderSubject({ sections: { see: <p>SEE</p>, check: <p>CHECK</p> } });
    expect(tabNames()).toEqual(["Learn", "Understand"]);
  });

  it("10b. with Learn empty, the first present tab opens on a bare route", () => {
    renderSubject({ subject: { ...subjectFixture, theory: [], workItOut: undefined }, sections: ALL_SECTION_NODES });
    expect(tabNames()).toEqual(["Understand", "Exam"]);
    expect(selectedTabNames()).toEqual(["Understand"]);
  });

  it("10c. one tab only: no tablist and no tab roles, and the section still renders", () => {
    renderSubject({ subject: { ...subjectFixture, intuition: undefined, workItOut: undefined }, sections: {} });
    expect(tablist()).toBeNull();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(el("theory")).not.toBeNull();
  });
});

describe("author-only strings", () => {
  it("11. theory and intuition author notes never reach the DOM", async () => {
    const user = userEvent.setup();
    renderSubject({ figures: { intuition: Fig }, sections: ALL_SECTION_NODES });
    await visit(user, "Understand", "Exam");
    expect(document.body.textContent).not.toContain("FIGDESC");
    expect(document.body.textContent).not.toContain("INTUITIONFIG");
  });
});

describe("intuition", () => {
  it("12. fills the text and renders the live figure in a labelled figure region", async () => {
    const user = userEvent.setup();
    renderSubject({ figures: { intuition: Fig } });
    await visit(user, "Understand");
    const sec = within(el("intuition"));
    expect(sec.getByText("Look 2")).toBeInTheDocument();
    expect(sec.getByRole("figure", { name: "Intuition figure" })).toHaveTextContent("FIG d=2");
  });

  it("12b. with no figure component there is no figure region", async () => {
    const user = userEvent.setup();
    renderSubject();
    await visit(user, "Understand");
    expect(screen.queryByRole("figure")).toBeNull();
  });
});

describe("work it out", () => {
  it("9. renders numbered steps with values filled, no placeholders, and no buttons", () => {
    renderSubject();
    const sec = within(el("work"));
    expect(sec.getByRole("heading", { level: 2, name: "Work it out" })).toBeInTheDocument();
    const items = sec.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    for (const li of items) {
      expect(li.textContent).toContain("1.41");
      expect(li.textContent).toContain("because 2");
      expect(li.textContent).not.toContain("{{");
    }
    expect(sec.queryAllByRole("button")).toHaveLength(0);
  });

  it("9b. kind walk renames the section to Walk through; the tab stays Learn", () => {
    const walk = { ...subjectFixture, workItOut: { ...subjectFixture.workItOut, kind: "walk" } };
    renderSubject({ subject: walk });
    expect(within(el("work")).getByRole("heading", { level: 2, name: "Walk through" })).toBeInTheDocument();
    expect(tabNames()).toEqual(["Learn", "Understand"]);
    expect(screen.queryByRole("tab", { name: "Walk through" })).toBeNull();
    expect(el("work").querySelectorAll(".work-calc-text")).toHaveLength(3);
  });
});

describe("numbering (Units 1-4 and 6)", () => {
  it("N1. Theory sub-topics are numbered after the section, in the accessible name", () => {
    renderSubject();
    const h3s = within(el("theory")).getAllByRole("heading", { level: 3 });
    expect(h3s.map((h) => h.querySelector(".sub-no").textContent)).toEqual(["1.1", "1.2"]);
    expect(within(el("theory")).getByRole("heading", { level: 3, name: /^1\.2\s*Scale$/ })).toBeInTheDocument();
  });

  it("N2. the number follows the section's page position: no theory, no gap-leaking prefix", () => {
    renderSubject({ subject: { ...subjectFixture, theory: [] } });
    expect(el("theory")).toBeNull();
    expect(document.querySelector(".sub-no")).toBeNull();
  });

  it("N3a. Unit 6 subjects are numbered", () => {
    renderSubject({ subject: { ...subjectFixture, id: "u6-1-1" }, path: "/u6-1-1" });
    expect(document.querySelector(".sub-no")).not.toBeNull();
  });

  it("N3. Unit 5 subjects render without sub-topic numbers", () => {
    renderSubject({ subject: { ...subjectFixture, id: "u5-1-1" }, path: "/u5-1-1" });
    expect(document.querySelector(".sub-no")).toBeNull();
  });

  it("N3b. Unit 7 subjects are numbered", async () => {
    renderSubject({ subject: { ...subjectFixture, id: "u7-2-3" }, path: "/u7-2-3" });
    expect(document.querySelector(".sub-no")).not.toBeNull();
    const { subjectNumber } = await import("./numbering.js");
    expect(subjectNumber("u7-2-3")).toBe("7.2.3");
    expect(subjectNumber("u5-1-1")).toBeNull();
  });

  it("N3c. Unit 9 subjects are numbered", async () => {
    renderSubject({ subject: { ...subjectFixture, id: "u9-3-3" }, path: "/u9-3-3" });
    expect(document.querySelector(".sub-no")).not.toBeNull();
    const { subjectNumber } = await import("./numbering.js");
    expect(subjectNumber("u9-3-3")).toBe("9.3.3");
  });

  it("N3d. Unit 8 subjects are numbered", async () => {
    renderSubject({ subject: { ...subjectFixture, id: "u8-3-2" }, path: "/u8-3-2" });
    expect(document.querySelector(".sub-no")).not.toBeNull();
    const { subjectNumber } = await import("./numbering.js");
    expect(subjectNumber("u8-3-2")).toBe("8.3.2");
  });

  it("N4. subjectNumber derives from the id", async () => {
    const { subjectNumber, subTopicNumber } = await import("./numbering.js");
    expect(subjectNumber("u4-2-1")).toBe("4.2.1");
    expect(subjectNumber("u6-2-1")).toBe("6.2.1");
    expect(subjectNumber("u5-1-1")).toBeNull();
    expect(subTopicNumber(1, 1)).toBe("1.2");
  });
});

describe("theory", () => {
  it("10. item labels as headings, filled points, a formula with In words, and pitfall callouts", () => {
    renderSubject();
    const sec = within(el("theory"));
    const h3s = sec.getAllByRole("heading", { level: 3 });
    expect(h3s).toHaveLength(2);
    expect(h3s[0]).toHaveTextContent(/^1\.1\s*Score/);
    expect(h3s[1].textContent).toBe("1.2Scale");

    const points = el("theory").querySelectorAll("ul.beat-points")[0].querySelectorAll("li");
    expect(points[1].textContent).toBe("d = 2");

    expect(el("theory").querySelector(".formula-block")).not.toBeNull();
    expect(el("theory").querySelector(".in-words").textContent).toContain("In words:");
    expect(el("theory").querySelector(".in-words").textContent).toContain("score is s");

    const callouts = el("theory").querySelectorAll(".callout");
    expect(callouts).toHaveLength(2);
    const [pitfall, note] = callouts;
    expect(pitfall.tagName).toBe("DIV");
    expect(pitfall).not.toHaveAttribute("role");
    expect(within(pitfall).getByText("Pitfall")).toBeInTheDocument();
    expect(within(note).getByText("Note")).toBeInTheDocument();
    expect(note).toHaveClass("callout-note");
    expect(sec.queryByRole("complementary")).toBeNull();
  });
});

describe("maths in titles and leads", () => {
  it("M1. a pitfall lead with maths renders KaTeX in .callout-lead; the callout has no literal dollar sign and fills its text", () => {
    renderSubject();
    const lead = el("theory").querySelector(".callout-lead");
    expect(lead).not.toBeNull();
    expect(lead.tagName).toBe("STRONG");
    expect(lead.querySelector(".katex")).not.toBeNull();
    const callout = lead.closest(".callout");
    expect(callout.textContent).not.toContain("$");
    expect(callout.textContent).toContain("so the divisor is 1.4142, not 2.");
  });

  it("M2. a theory item label with maths renders KaTeX in its h3 and no dollar sign", () => {
    renderSubject();
    const h3 = within(el("theory")).getByRole("heading", { level: 3, name: /^1\.1\s*Score/ });
    expect(h3.querySelector(".katex")).not.toBeNull();
    expect(h3.textContent).not.toContain("$");
  });

  it("M3. a work-step label with maths renders KaTeX in .work-label and no dollar sign", () => {
    renderSubject();
    const label = el("work").querySelector(".work-label");
    expect(label.querySelector(".katex")).not.toBeNull();
    expect(label.textContent).not.toContain("$");
  });

  it("M4. a pitfall with no lead renders its text, shows no <strong>, and the only lead <strong> is the one with a lead", () => {
    renderSubject();
    const note = el("theory").querySelector(".callout-note");
    expect(note).toHaveTextContent("Without a lead the callout shows its tag and text only.");
    expect(note.querySelector("strong")).toBeNull();
    expect(el("theory").querySelectorAll(".callout strong")).toHaveLength(1);
  });

  it("M5. no literal dollar sign anywhere in the rendered subject, every tab included", async () => {
    const user = userEvent.setup();
    renderSubject({ figures: { intuition: Fig }, sections: ALL_SECTION_NODES });
    await visit(user, "Understand", "Exam");
    expect(document.body.textContent).not.toContain("$");
  });
});

describe("work it out calc", () => {
  it("W1. each step has exactly one .work-calc with the filled values and no placeholders", () => {
    renderSubject();
    const steps = document.querySelectorAll("#work .work-step");
    expect(steps).toHaveLength(3);
    for (const step of steps) {
      const calcs = step.querySelectorAll(".work-calc");
      expect(calcs).toHaveLength(1);
      expect(calcs[0].textContent).toContain("1.41");
      expect(calcs[0].textContent).not.toContain("{{");
    }
  });

  it("W2. kind calc: every .work-calc is mono and none is body text", () => {
    renderSubject();
    const calcs = document.querySelectorAll("#work .work-calc");
    expect(calcs).toHaveLength(3);
    for (const calc of calcs) {
      expect(calc).toHaveClass("work-calc-mono");
      expect(calc).not.toHaveClass("work-calc-text");
    }
  });

  it("W3. kind walk: every .work-calc is body text and none is mono", () => {
    const walk = { ...subjectFixture, workItOut: { ...subjectFixture.workItOut, kind: "walk" } };
    renderSubject({ subject: walk });
    const calcs = document.querySelectorAll("#work .work-calc");
    expect(calcs).toHaveLength(3);
    for (const calc of calcs) {
      expect(calc).toHaveClass("work-calc-text");
      expect(calc).not.toHaveClass("work-calc-mono");
    }
  });

  it("W4. the mixed line shows plain text beside a .katex for the maths, with the filled number", () => {
    renderSubject();
    const calc = el("work").querySelectorAll(".work-calc")[0];
    expect(calc.querySelector(".katex")).not.toBeNull();
    // Plain text nodes only (the maths is skipped); "= value" is one nowrap span holding its lhs maths.
    const plainOf = (root) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let t = "";
      for (let n; (n = w.nextNode()); ) if (!n.parentElement.closest(".math-inline")) t += n.data;
      return t;
    };
    expect(plainOf(calc)).toBe(" = 2·1 + 1·0 = 1.41");
    const glues = [...calc.querySelectorAll(".math-glue")];
    expect(glues.map(plainOf)).toEqual([" = 2·1", "1·0 = 1.41"]);
    // The lhs maths sits inside the first span: no break between "$x$" and " = value".
    expect(glues[0].querySelector(".math-inline")).not.toBeNull();
    expect(glues[1].querySelector(".math-inline")).toBeNull();
    expect(calc.querySelectorAll(".math-inline")).toHaveLength(1);
  });

  it("W4b. brackets and '= value' are nowrap glue; the strip scrolls only as a last resort", () => {
    const html = (text) => {
      const { container } = render(<MathText text={text} glue />);
      return [...container.querySelectorAll(".math-glue")].map((n) => n.textContent);
    };
    expect(html("0.6698·[3, 2] + 0.3302·[1, 4]\nby hand: [2.3396, 2.6604]")).toEqual(["[3, 2]", "[1, 4]", "[2.3396, 2.6604]"]);
    expect(html("a = [0.6698, 0.3302]\nsum = 3.1")).toEqual(["a = [0.6698, 0.3302]", "sum = 3.1"]);
    expect(html("no glue here, ok")).toEqual([]);
    // Nested matrix is one span; a mixed "lhs = matrix" keeps the space before "=" inside the span.
    expect(html("M = [[1, 1], [1, 2]] ok")).toEqual(["M = [[1, 1], [1, 2]]"]);
    expect(html("x = [[1, 0], [0, 1]]")).toEqual(["x = [[1, 0], [0, 1]]"]);
    expect(html("[[1, 1], [1, 2]]")).toEqual(["[[1, 1], [1, 2]]"]);
    // The span owns the word before '=' (and its spaces), so no break can leave '=' first on a line.
    expect(html("so 2 + 1 = 3, p  = 1")).toEqual(["1 = 3,", "p  = 1"]);
    expect(html("a = [1, 2] = [3]")).toEqual(["a = [1, 2] = [3]"]);
    for (const g of html("p = 1, q = [2, 3] and r =   4")) expect(g).not.toMatch(/^\s*=/);
    // Maths before " = value" joins the span (no break after the maths); other maths stays outside.
    const m = render(<MathText text="$x$ = [1, 2] and $y$ + [3]" glue />).container;
    const sp = [...m.querySelectorAll(".math-glue")];
    expect(sp).toHaveLength(2);
    expect(sp[0].querySelector(".math-inline")).not.toBeNull();
    expect(sp[0].textContent).toMatch(/ = \[1, 2\]$/);
    expect(sp[1].querySelector(".math-inline")).toBeNull();
    expect(m.querySelectorAll(".math-inline")).toHaveLength(2);
    // Idempotent: same text, same spans; never a glue inside a glue.
    const a = render(<MathText text="x = [[1, 0], [0, 1]], y = 2" glue />).container;
    const b = render(<MathText text="x = [[1, 0], [0, 1]], y = 2" glue />).container;
    expect(a.innerHTML).toBe(b.innerHTML);
    expect(a.querySelector(".math-glue .math-glue")).toBeNull();
    // Too-long outer group: inner groups glue instead; unbalanced '[' stays plain.
    const long = "[" + "[1, 2], ".repeat(12) + "[3, 4]]";
    expect(html(long).length).toBeGreaterThan(1);
    expect(html("a [1, 2 broken")).toEqual([]);
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    expect(css.match(/(?:^|\n)\.work-calc\s*\{([^}]*)\}/)[1]).toMatch(/overflow-x:\s*auto/);
    expect(readFileSync(resolve(here, "../math/math.css"), "utf8")).toMatch(/\.math-glue\s*\{\s*white-space:\s*nowrap/);
  });

  it("W5. a .formula block sits only inside a step that authored one, before its .work-calc, and no button in the section", () => {
    renderSubject();
    const steps = [...document.querySelectorAll("#work .work-step")];
    expect(steps.map((st) => st.querySelectorAll(".formula-block").length)).toEqual([1, 0, 0]);
    expect(document.querySelectorAll("#work > .formula, #work > .formula-block, #work .work-question .formula")).toHaveLength(0);
    expect(el("work").querySelectorAll("button")).toHaveLength(0);
  });

  it("W6. subject.css: .work-calc is one --surface-2 strip on tokens with no colour literal; .work-calc-mono sets the mono font", () => {
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    const block = (selector) => {
      const m = css.match(new RegExp(`(?:^|\\n)${selector.replace(/\./g, "\\.")}\\s*\\{([^}]*)\\}`));
      return m ? m[1] : null;
    };
    const calc = block(".work-calc");
    expect(calc).not.toBeNull();
    expect(calc).toMatch(/background:\s*var\(--surface-2\)/);
    expect(calc).toMatch(/border-radius:\s*var\(--r-s\)/);
    expect(calc).toMatch(/padding:[^;]*var\(--sp-/);
    expect(calc).toMatch(/white-space:\s*pre-wrap/);
    expect(calc).toMatch(/overflow-wrap:\s*anywhere/);
    expect(calc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/);
    expect(block(".work-calc-mono")).toMatch(/font-family:\s*var\(--font-mono\)/);
  });
});

describe("work it out question and step formula", () => {
  const without = (patch) => ({ ...subjectFixture, workItOut: { ...subjectFixture.workItOut, ...patch } });

  it("WQ1. a question renders before the list, outside it, tagged and filled", () => {
    renderSubject();
    const q = el("work").querySelector(".work-question");
    const ol = el("work").querySelector("ol.work-steps");
    expect(q).not.toBeNull();
    expect(ol.contains(q)).toBe(false);
    expect(q.compareDocumentPosition(ol) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(q.querySelector(".check-tag")).toHaveTextContent("Question");
    expect(q.querySelector(".work-question-text").textContent).toContain("key size 2");
    expect(q.querySelector(".katex")).not.toBeNull();
    expect(q.textContent).not.toContain("{{");
    expect(within(el("work")).getAllByRole("listitem")).toHaveLength(3);
  });

  it("WQ2. no question renders no block, and the list is unchanged", () => {
    renderSubject({ subject: without({ question: undefined }) });
    expect(el("work").querySelector(".work-question")).toBeNull();
    expect(within(el("work")).getAllByRole("listitem")).toHaveLength(3);
  });

  it("WQ3. a walk subject takes a question too", () => {
    renderSubject({ subject: without({ kind: "walk" }) });
    expect(el("work").querySelector(".work-question")).not.toBeNull();
  });

  it("WQ4. step formula, then In words, then the one calc, then why", () => {
    renderSubject();
    const body = el("work").querySelector(".work-step .work-body");
    const kids = [...body.children].map((c) => c.className.split(" ")[0]);
    expect(kids).toEqual(["work-label", "formula-block", "work-calc", "work-why"]);
    const block = body.querySelector(".formula-block");
    expect([...block.children].map((c) => c.className.split(" ")[0])).toEqual(["formula", "in-words"]);
    expect(block.querySelector(".in-words")).toHaveTextContent("In words: dot the query with the key, then divide by the root of 2.");
    expect(block.querySelector(".formula .katex")).not.toBeNull();
    expect(block.textContent).not.toContain("{{");
    expect(body.querySelectorAll(".work-calc")).toHaveLength(1);
  });

  it("WQ5. a step with no formula shows neither the formula nor In words", () => {
    renderSubject();
    const step = el("work").querySelectorAll(".work-step")[1];
    expect(step.querySelector(".formula-block")).toBeNull();
    expect(step.textContent).not.toContain("In words:");
  });

  it("WQ6. subject.css: question block and step formula use tokens, no colour literal", () => {
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    const rules = css.split("\n").filter((l) => /^\.work-(question|body \.formula)/.test(l)).join("\n");
    expect(rules).toMatch(/\.work-question\s*\{[^}]*background:\s*var\(--surface-2\)/);
    expect(rules).toMatch(/\.work-question\s*\{[^}]*padding:\s*var\(--pad-card\)/);
    expect(rules).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/);
  });

  it("WQ7. the step formula panel is borderless inside the steps card (no card in card)", () => {
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    const rule = css.match(/\n\.work-body \.formula\s*\{([^}]*)\}/)[1];
    expect(rule).toMatch(/border:\s*0/);
    expect(rule).toMatch(/background:\s*none/);
  });

  it("WQA1. a step ask renders in its li, before the label, filled with maths; steps without it render none", () => {
    renderSubject();
    const steps = el("work").querySelectorAll(".work-step");
    expect(el("work").querySelectorAll(".work-ask")).toHaveLength(1);
    const ask = steps[1].querySelector(".work-ask");
    expect(ask.tagName).toBe("P");
    expect(steps[1].contains(ask)).toBe(true);
    expect(ask).toHaveTextContent("Part two: find");
    expect(ask).toHaveTextContent("key size 2");
    expect(ask.querySelector(".katex")).not.toBeNull();
    expect(ask.textContent).not.toContain("{{");
    expect(ask.textContent).not.toContain("$");
    expect(steps[0].querySelector(".work-ask")).toBeNull();
    expect(steps[2].querySelector(".work-ask")).toBeNull();
  });

  it("WQA2. reading order is ask, label, formula, calc, why; still one calc per step and the same listitem count", () => {
    const withAsk = (st) => ({ ...st, ask: "Part one: score $x$ for key size {{d}}." });
    renderSubject({ subject: without({ steps: subjectFixture.workItOut.steps.map(withAsk) }) });
    const body = el("work").querySelector(".work-step .work-body");
    expect([...body.children].map((c) => c.className.split(" ")[0])).toEqual(["work-ask", "work-label", "formula-block", "work-calc", "work-why"]);
    const steps = el("work").querySelectorAll(".work-step");
    steps.forEach((st) => {
      expect(st.querySelectorAll(".work-calc")).toHaveLength(1);
      expect(st.querySelectorAll(".work-ask")).toHaveLength(1);
    });
    expect(within(el("work")).getAllByRole("listitem")).toHaveLength(3);
    expect(el("work").textContent).not.toContain("{{");
  });

  it("WQA3. subject.css: .work-ask is small and muted on tokens, no colour literal and no new heading", () => {
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    const rule = css.match(/\n\.work-ask\s*\{([^}]*)\}/)[1];
    expect(rule).toMatch(/font-size:\s*var\(--fs-s\)/);
    expect(rule).toMatch(/color:\s*var\(--ink-muted\)/);
    expect(rule).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/);
    renderSubject();
    expect(el("work").querySelector(".work-ask").closest("h1,h2,h3,h4")).toBeNull();
  });
});

describe("section error boundary", () => {
  it("13. a missing value shows an alert in the failing section, logs once, and leaves other sections and tabs", async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const ghost = { ...subjectFixture, intuition: { text: "Look {{ghost}}" } };
    renderSubject({ subject: ghost, sections: ALL_SECTION_NODES });
    // Learn is the active tab first: its sections are only in the accessible tree while it is shown.
    expect(within(el("theory")).getByRole("heading", { level: 3, name: /^1\.1\s*Score/ })).toBeInTheDocument();
    expect(within(el("work")).getAllByRole("listitem")).toHaveLength(3);
    expect(tabNames()).toEqual(["Learn", "Understand", "Exam"]);

    await visit(user, "Understand");
    const alert = within(el("intuition")).getByRole("alert");
    expect(alert).toHaveClass("section-error");
    expect(alert.textContent).toContain("This section could not be drawn. The rest of the page still works.");
    expect(alert.textContent).toContain("missing value for {{ghost}}");
    expect(screen.getByText("SEE")).toBeInTheDocument();
    expect(screen.getByText("CHECK")).toBeInTheDocument();

    const ours = errorSpy.mock.calls.filter(([msg]) => typeof msg === "string" && msg.startsWith('Section "intuition" failed'));
    expect(ours).toHaveLength(1);
  });

  it("13b. a whole-subject missing key fails only the sections that use it, in every tab", async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    renderSubject({ bound: { values: { s: 1.41 }, compute: null } });
    for (const id of ["theory", "work"]) {
      expect(within(el(id)).getByRole("alert")).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    }
    await visit(user, "Understand");
    expect(within(el("intuition")).getByRole("alert")).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    expect(screen.getByText("SEE")).toBeInTheDocument();
    expect(screen.getByText("CHECK")).toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe("no broken output", () => {
  it("14. the body never shows undefined, NaN or [object Object]", async () => {
    const user = userEvent.setup();
    renderSubject({ figures: { intuition: Fig } });
    await visit(user, "Understand");
    const text = document.body.textContent;
    expect(text).not.toContain("undefined");
    expect(text).not.toContain("NaN");
    expect(text).not.toContain("[object Object]");
  });
});

describe("empty subject", () => {
  it("15. shows the empty message, no tabs, and still exactly one h1", () => {
    renderSubject({ subject: { id: "u4-2-2", title: subjectFixture.title }, sections: {} });
    expect(screen.getByText("Nothing to show for this subject yet.")).toBeInTheDocument();
    expect(tablist()).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

describe("published tab height", () => {
  it("16. publishes --tabs-h on the root after mount and resets it on unmount", () => {
    const { unmount } = renderSubject();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("0px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("0px");
  });

  it("16b. publishes the measured bar height while the bar is sticky", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48);
    stubBarPosition("sticky");
    renderSubject();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("48px");
  });

  it("16c. publishes 0 while the bar is static (short viewport: it scrolls away)", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48);
    stubBarPosition("static");
    renderSubject();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("0px");
  });

  it("16d. a resize that turns the bar static publishes 0 again", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48);
    let position = "sticky";
    stubBarPosition(() => position);
    renderSubject();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("48px");
    position = "static";
    act(() => window.dispatchEvent(new Event("resize")));
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("0px");
  });
});

describe("tab groups (groups.js)", () => {
  it("G1. sections map to tabs in the fixed order, and empty tabs are dropped", () => {
    expect(TAB_OF).toEqual({
      theory: "learn",
      work: "learn",
      intuition: "understand",
      see: "understand",
      check: "understand",
      exam: "exam",
      practise: "exam",
    });
    const all = presentTabs(SECTION_IDS);
    expect(all.map((t) => t.id)).toEqual(["learn", "understand", "exam"]);
    expect(all[0].sections).toEqual(["theory", "work"]);
    expect(presentTabs(["intuition", "practise"]).map((t) => [t.id, t.sections])).toEqual([
      ["understand", ["intuition"]],
      ["exam", ["practise"]],
    ]);
    expect(presentTabs([])).toEqual([]);
  });

  it("G2. DOM ids of a tab and of a section with the same name cannot clash", () => {
    expect(tabDomId("exam")).toBe("tab-exam");
    expect(panelDomId("exam")).toBe("panel-exam");
    expect(SECTION_TITLES.exam).toBe("Exam");
  });
});

describe("tab hint line", () => {
  it("H1. a panel with two or more sections opens with an 'In this tab' line that names them", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    const hint = el(hintDomId("learn"));
    expect(hint.tagName).toBe("P");
    expect(hint).toHaveClass("subject-tab-hint");
    expect(hint).toHaveTextContent("In this tab: Theory, Work it out");
    expect(el(panelDomId("learn")).contains(hint)).toBe(true);

    await visit(user, "Understand");
    expect(el(hintDomId("understand"))).toHaveTextContent("In this tab: Intuition, See it, Check");
  });

  it("H2. a tab with one section has no hint line and its tab has no aria-describedby", async () => {
    const user = userEvent.setup();
    renderSubject({ subject: { ...subjectFixture, theory: [] }, sections: ALL_SECTION_NODES });
    expect(el(hintDomId("learn"))).toBeNull(); // Learn: Work it out only
    expect(tab("Learn")).not.toHaveAttribute("aria-describedby");

    await visit(user, "Exam");
    expect(el(hintDomId("exam"))).toHaveTextContent("In this tab: Exam, Practise");
  });

  it("H3. a single-section Exam tab has no hint line", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: { exam: <p>EXAM</p> } });
    await visit(user, "Exam");
    expect(el(hintDomId("exam"))).toBeNull();
    expect(tab("Exam")).not.toHaveAttribute("aria-describedby");
  });

  it("H4. aria-describedby points at the hint only once its panel is mounted", async () => {
    const user = userEvent.setup();
    renderSubject({ sections: ALL_SECTION_NODES });
    expect(tab("Learn")).toHaveAttribute("aria-describedby", hintDomId("learn"));
    expect(tab("Understand")).not.toHaveAttribute("aria-describedby"); // never visited
    expect(tab("Exam")).not.toHaveAttribute("aria-describedby"); // two sections, but not mounted

    await visit(user, "Understand");
    const described = document.getElementById(tab("Understand").getAttribute("aria-describedby"));
    expect(described).toBe(el(hintDomId("understand")));
    expect(described).toHaveTextContent("In this tab:");
  });

  it("H5. no hint at all on a one-tab subject", () => {
    renderSubject({ subject: { ...subjectFixture, intuition: undefined, workItOut: undefined }, sections: {} });
    expect(document.querySelector(".subject-tab-hint")).toBeNull();
  });
});

describe("route and state edge cases", () => {
  it("H6. a route change into a visited tab that is hidden shows that tab, its hint, and scrolls to the section", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    await visit(user, "Understand", "Exam"); // Learn is now visited and hidden
    expect(el(panelDomId("learn"))).toHaveAttribute("hidden");
    spy.mockClear();

    await act(() => router.navigate("/u4-2-2/see"));

    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(el(panelDomId("learn"))).toHaveAttribute("hidden");
    expect(el(panelDomId("understand"))).not.toHaveAttribute("hidden");
    expect(el(hintDomId("understand"))).toBeVisible();
    expect(spy.mock.contexts).toContain(el("see"));
  });

  it("R1. a different subject starts on its first tab: no tab state carries over", async () => {
    const user = userEvent.setup();
    const other = { ...subjectFixture, id: "u4-2-3", title: "Other subject" };
    const subjects = { "u4-2-2": subjectFixture, "u4-2-3": other };
    function Host() {
      const { pageId } = useParams();
      const s = subjects[pageId];
      // Mirrors SubjectView: keyed by subject id.
      return <SubjectPage key={s.id} subject={s} bound={boundFixture} figures={{}} sections={ALL_SECTION_NODES} />;
    }
    const router = createMemoryRouter([{ path: "/:pageId/:section?", element: <Host /> }], { initialEntries: ["/u4-2-2/check"] });
    render(<RouterProvider router={router} />);
    expect(selectedTabNames()).toEqual(["Understand"]);
    await visit(user, "Exam");

    await act(() => router.navigate("/u4-2-3"));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Other subject");
    expect(selectedTabNames()).toEqual(["Learn"]);
    expect(el(panelDomId("understand"))).toBeNull(); // not visited in the new subject
    expect(el(panelDomId("exam"))).toBeNull();
  });

  it("R2. rapid clicks through the tabs end on the last tab, with the URL, the panel and focus agreeing", async () => {
    const user = userEvent.setup();
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    await user.click(tab("Understand"));
    await user.click(tab("Exam"));
    await user.click(tab("Learn"));

    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/theory"));
    expect(router.state.historyAction).toBe("REPLACE");
    expect(selectedTabNames()).toEqual(["Learn"]);
    expect(tab("Learn")).toHaveFocus();
    expect(el(panelDomId("learn"))).not.toHaveAttribute("hidden");
    expect(el(panelDomId("exam"))).toHaveAttribute("hidden");
    expect(el("theory-h")).not.toBeNull();
  });

  it("R3. selections fired back to back in one batch settle on the last tab and URL", async () => {
    const { router } = renderSubject({ sections: ALL_SECTION_NODES });
    act(() => {
      fireEvent.click(tab("Understand"));
      fireEvent.click(tab("Exam"));
      fireEvent.click(tab("Understand"));
    });

    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/intuition"));
    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(el(panelDomId("understand"))).not.toHaveAttribute("hidden");
  });
});

describe("StrictMode", () => {
  it("S1. renders once under StrictMode: one h1, one copy of each section, the hint shows, and tabs switch", async () => {
    const user = userEvent.setup();
    const { router } = renderSubject({ sections: ALL_SECTION_NODES, strict: true });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelectorAll("#theory")).toHaveLength(1);
    expect(selectedTabNames()).toEqual(["Learn"]);
    expect(el(hintDomId("learn"))).toHaveTextContent("In this tab: Theory, Work it out");

    await visit(user, "Understand");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/intuition"));
    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(document.querySelectorAll("#intuition")).toHaveLength(1);
  });

  it("S2. a section route under StrictMode selects its tab and scrolls once to the section", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject({ path: "/u4-2-2/check", strict: true });
    expect(selectedTabNames()).toEqual(["Understand"]);
    expect(spy.mock.contexts).toContain(el("check"));
    expect(router.state.location.pathname).toBe("/u4-2-2/check");
  });
});

describe("--topbar-h source", () => {
  // Grep of the source text. Scope: only shows whether the variable is written anywhere in the app.
  it("is written at runtime by Layout (the sticky offset is not stuck at 0)", () => {
    const layoutSrc = readFileSync(resolve(here, "../shell/Layout.jsx"), "utf8");
    expect(layoutSrc).toMatch(/setProperty\(\s*"--topbar-h"/);
  });

  it("is consumed by the subject's sticky tab bar", () => {
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    expect(css).toMatch(/top:\s*var\(--topbar-h\)/);
  });
});
