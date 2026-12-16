import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unitById } from "../../../js/curriculum.js";
import { boundFixture, subjectFixture } from "../test/fixtures/subject.js";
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
  const utils = render(<RouterProvider router={router} />);
  return { router, ...utils };
}

const nav = () => screen.getByRole("navigation", { name: "Sections" });
const tab = (name) => within(nav()).getByRole("link", { name });
const currentTabs = () => within(nav()).getAllByRole("link").filter((a) => a.getAttribute("aria-current") === "true");

beforeEach(() => {
  setGeometry();
});

afterEach(() => {
  restoreFns.splice(0).reverse().forEach((restore) => restore());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("subject page structure", () => {
  it("1. orders all seven sections canonically, whatever order the caller passes them in", () => {
    renderSubject({ sections: { practise: <p>P</p>, exam: <p>E</p>, check: <p>C</p>, see: <p>S</p> } });
    expect(SECTION_IDS).toEqual(["theory", "intuition", "work", "see", "check", "exam", "practise"]);
    const sections = [...document.querySelectorAll("section.subject-section")].map((s) => s.id);
    expect(sections).toEqual(SECTION_IDS);
    expect(within(nav()).getAllByRole("link").map((a) => a.textContent)).toEqual([
      "Theory",
      "Intuition",
      "Work it out",
      "See it",
      "Check",
      "Exam",
      "Practise",
    ]);
  });

  it("2. leaves absent sections out of the page and the tabs; a theory-only subject shows one tab and 1 of 1", () => {
    renderSubject({ subject: { ...subjectFixture, intuition: undefined, workItOut: undefined }, sections: {} });
    for (const id of ["intuition", "work", "see", "check"]) expect(el(id)).toBeNull();
    expect(within(nav()).getAllByRole("link")).toHaveLength(1);
    expect(tab("Theory")).toBeInTheDocument();
    expect(screen.getByText("1 of 1")).toBeInTheDocument();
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

describe("tab click", () => {
  it("5. scrolls instantly to the section start, moves focus to its h2, replaces the URL, and marks only that tab current", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject();
    spy.mockClear();

    await user.click(tab("Work it out"));

    expect(spy).toHaveBeenCalledWith({ block: "start" });
    expect(spy).not.toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
    expect(spy.mock.contexts).toContain(el("work"));
    expect(document.activeElement).toBe(el("work-h"));
    expect(el("work-h")).toHaveAttribute("tabindex", "-1");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/work"));
    expect(router.state.historyAction).toBe("REPLACE");
    expect(tab("Work it out")).toHaveAttribute("aria-current", "true");
    expect(currentTabs()).toHaveLength(1);
  });
});

describe("author-only strings", () => {
  it("11. theory and intuition author notes never reach the DOM", () => {
    renderSubject({ figures: { intuition: Fig } });
    expect(document.body.textContent).not.toContain("FIGDESC");
    expect(document.body.textContent).not.toContain("INTUITIONFIG");
  });
});

describe("intuition", () => {
  it("12. fills the text and renders the live figure in a labelled figure region", () => {
    renderSubject({ figures: { intuition: Fig } });
    const sec = within(el("intuition"));
    expect(sec.getByText("Look 2")).toBeInTheDocument();
    expect(sec.getByRole("figure", { name: "Intuition figure" })).toHaveTextContent("FIG d=2");
  });

  it("12b. with no figure component there is no figure region", () => {
    renderSubject();
    expect(screen.queryByRole("figure")).toBeNull();
  });
});

describe("route section param", () => {
  it("8. /u4-2-2/work scrolls on mount, leaves the URL alone and does not steal focus", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject({ path: "/u4-2-2/work" });
    expect(spy).toHaveBeenCalledWith({ block: "start" });
    expect(spy.mock.contexts).toContain(el("work"));
    expect(router.state.location.pathname).toBe("/u4-2-2/work");
    expect(document.activeElement).not.toBe(el("work-h"));
    expect(tab("Work it out")).toHaveAttribute("aria-current", "true");
  });

  it.each(["/u4-2-2", "/u4-2-2/bogus", "/u4-2-2/exam"])(
    "8b. %s (no section, unknown, or absent section): no scroll, no throw, page renders",
    (path) => {
      const spy = vi.spyOn(Element.prototype, "scrollIntoView");
      renderSubject({ path });
      expect(spy).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { level: 1, name: subjectFixture.title })).toBeInTheDocument();
    },
  );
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

  it("9b. kind walk renames the section and tab to Walk through and shows the calc as body text", () => {
    const walk = { ...subjectFixture, workItOut: { ...subjectFixture.workItOut, kind: "walk" } };
    renderSubject({ subject: walk });
    expect(within(el("work")).getByRole("heading", { level: 2, name: "Walk through" })).toBeInTheDocument();
    expect(tab("Walk through")).toBeInTheDocument();
    expect(within(nav()).queryByRole("link", { name: "Work it out" })).toBeNull();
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

  it("M5. no literal dollar sign anywhere in the rendered subject", () => {
    renderSubject({ figures: { intuition: Fig } });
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
    const plain = [...calc.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent)
      .join("");
    expect(plain).toBe(" = 2·1 + 1·0 = 1.41");
  });

  it("W5. no .formula or .formula-block inside any work step, and no button in the section", () => {
    renderSubject();
    expect(document.querySelectorAll("#work .work-step .formula, #work .work-step .formula-block")).toHaveLength(0);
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

describe("tab clicks with modifier keys or non-primary buttons", () => {
  // Let any navigation the click starts (none should) settle before asserting absence.
  const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));

  it.each([
    ["ctrl", { ctrlKey: true }],
    ["meta", { metaKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
    ["middle-button", { button: 1 }],
    ["right-button", { button: 2 }],
  ])("T1. %s click: no in-page jump, no focus move, no router change, and the event is not prevented", async (_name, init) => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject();
    spy.mockClear();
    const before = currentTabs().map((a) => a.textContent);

    const notPrevented = fireEvent.click(tab("Work it out"), init);
    await settle();

    expect(notPrevented).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(el("work-h"));
    expect(router.state.location.pathname).toBe("/u4-2-2");
    expect(currentTabs().map((a) => a.textContent)).toEqual(before);
  });

  it("T2. Enter on a focused tab link performs the jump: instant scroll, focus on the heading, URL replaced", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const { router } = renderSubject();
    spy.mockClear();

    act(() => tab("Check").focus());
    expect(document.activeElement).toBe(tab("Check"));
    await user.keyboard("{Enter}");

    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-2/check"));
    expect(spy).toHaveBeenCalledWith({ block: "start" });
    expect(spy.mock.contexts).toContain(el("check"));
    expect(document.activeElement).toBe(el("check-h"));
  });
});

describe("section error boundary", () => {
  it("13. a missing value shows an alert in the failing section, logs once, and leaves other sections and tabs", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const ghost = { ...subjectFixture, intuition: { text: "Look {{ghost}}" } };
    renderSubject({ subject: ghost });

    const alert = within(el("intuition")).getByRole("alert");
    expect(alert).toHaveClass("section-error");
    expect(alert.textContent).toContain("This section could not be drawn. The rest of the page still works.");
    expect(alert.textContent).toContain("missing value for {{ghost}}");

    expect(within(el("theory")).getByRole("heading", { level: 3, name: /^1\.1\s*Score/ })).toBeInTheDocument();
    expect(within(el("work")).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("SEE")).toBeInTheDocument();
    expect(screen.getByText("CHECK")).toBeInTheDocument();
    expect(within(nav()).getAllByRole("link")).toHaveLength(5);

    const ours = errorSpy.mock.calls.filter(([msg]) => typeof msg === "string" && msg.startsWith('Section "intuition" failed'));
    expect(ours).toHaveLength(1);
  });

  it("13b. a whole-subject missing key fails only the sections that use it", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    renderSubject({ bound: { values: { s: 1.41 }, compute: null } });
    for (const id of ["theory", "intuition", "work"]) {
      expect(within(el(id)).getByRole("alert")).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    }
    expect(screen.getByText("SEE")).toBeInTheDocument();
    expect(screen.getByText("CHECK")).toBeInTheDocument();
    expect(within(nav()).getAllByRole("link")).toHaveLength(5);
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe("no broken output", () => {
  it("14. the body never shows undefined, NaN or [object Object]", () => {
    renderSubject({ figures: { intuition: Fig } });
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
    expect(screen.queryByRole("navigation", { name: "Sections" })).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

describe("section jump bar overflow (375 px)", () => {
  // Only the strip scrolls: stub its box so useOverflow sees a 700 px row in a 300 px strip.
  let overflowing = false;
  const probe = (key, wide, narrow) =>
    vi.spyOn(HTMLElement.prototype, key, "get").mockImplementation(function get() {
      return this.classList?.contains("jump-scroll") ? (overflowing ? wide : narrow) : 0;
    });
  beforeEach(() => {
    overflowing = true;
    probe("scrollWidth", 700, 300);
    probe("clientWidth", 300, 300);
  });
  const strip = () => nav().querySelector(".jump-scroll");

  it("J1. while it scrolls the strip is a focusable group named for sideways scrolling", () => {
    renderSubject();
    expect(strip()).toHaveAttribute("tabindex", "0");
    expect(strip()).toHaveAttribute("role", "group");
    expect(within(nav()).getByRole("group", { name: "Section links (scrolls sideways)" })).toBe(strip());
  });

  it("J2. the list and its links keep their semantics inside the group, and every link stays tabbable", () => {
    renderSubject();
    const list = within(nav()).getByRole("list");
    expect(list.tagName).toBe("UL");
    expect(strip().contains(list)).toBe(true);
    expect(within(list).getAllByRole("listitem")).toHaveLength(within(nav()).getAllByRole("link").length);
    for (const a of within(nav()).getAllByRole("link")) expect(a).not.toHaveAttribute("tabindex", "-1");
  });

  it("J3. the scroll region takes focus itself, and Tab from it lands on the first link", async () => {
    const user = userEvent.setup();
    renderSubject();
    act(() => strip().focus());
    expect(strip()).toHaveFocus();
    await user.tab();
    expect(within(nav()).getAllByRole("link")[0]).toHaveFocus();
  });

  it("J4. when it fits, the strip is not focusable and has no role or name", () => {
    overflowing = false;
    renderSubject();
    expect(strip()).not.toHaveAttribute("tabindex");
    expect(strip()).not.toHaveAttribute("role");
    expect(strip()).not.toHaveAttribute("aria-label");
    expect(within(nav()).queryByRole("group")).toBeNull();
  });

  it("J5. the group goes away again when a resize makes the row fit", () => {
    renderSubject();
    expect(strip()).toHaveAttribute("role", "group");
    overflowing = false;
    act(() => {
      for (const ro of ResizeObserver.instances) ro.trigger();
    });
    expect(strip()).not.toHaveAttribute("role");
    expect(strip()).not.toHaveAttribute("tabindex");
  });

  it("J6. the current tab is brought into view inside the strip, not the page", () => {
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function get() {
      const i = [...document.querySelectorAll("a.jump-tab")].indexOf(this);
      return i < 0 ? 0 : i * 100;
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(90);
    const page = vi.spyOn(Element.prototype, "scrollIntoView");
    renderSubject({ path: "/u4-2-2/check" });
    const idx = [...strip().querySelectorAll("a.jump-tab")].findIndex((a) => a.getAttribute("aria-current") === "true");
    expect(idx).toBeGreaterThan(0);
    expect(strip().scrollLeft).toBe(idx * 100 + 90 - 300);
    // The page jump may scroll a section; the bar itself must never call scrollIntoView.
    expect(page.mock.contexts.some((node) => strip().contains(node))).toBe(false);
  });
});

describe("published tab height", () => {
  it("16. publishes --tabs-h on the root after mount and resets it on unmount", () => {
    const { unmount } = renderSubject();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("0px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("0px");
  });

  it("16b. publishes the measured bar height", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48);
    renderSubject();
    expect(document.documentElement.style.getPropertyValue("--tabs-h")).toBe("48px");
  });
});

// Scroll spy: reading line (useScrollSpy.js). Geometry: innerHeight 600, scrollHeight 2000, max 1400, bars 117px.
// Section i top = 150 + 149*i - scrollY. oracle() restates the formula independently: the expected value.
const INNER = 600;
const SCROLL_HEIGHT = 2000;
const MAX_SCROLL = SCROLL_HEIGHT - INNER;
const BARS = { topbar: 61, tabs: 56 };
const SECTION_H = 109;
const STEP = SECTION_H + 40;
const FIRST_TOP = 150;
const ALL_IDS = SECTION_IDS;

let layout;
let rafQueue;
let rafSeq;

/** Section rects follow pageTop - scrollY; the last section can be made taller than the viewport. */
function stubLayout() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function rect() {
    const i = this.classList?.contains("subject-section") ? ALL_IDS.indexOf(this.id) : -1;
    if (i < 0) return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 };
    const top = layout.firstTop + i * STEP - window.scrollY;
    const height = i === ALL_IDS.length - 1 && layout.tallLast ? layout.tallLast : SECTION_H;
    return { top, bottom: top + height, left: 0, right: 0, width: 0, height, x: 0, y: top };
  });
}

/** Expected active id, from the spec formula, written out here (not read from the hook). */
function oracle({ scrollY, innerHeight = INNER, scrollHeight = SCROLL_HEIGHT, firstTop = FIRST_TOP }) {
  const max = scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  const bars = BARS.topbar + BARS.tabs;
  const top = bars + (innerHeight - bars) / 3;
  const line = top + p * (innerHeight - top);
  let active = ALL_IDS[0];
  ALL_IDS.forEach((id, i) => {
    if (firstTop + i * STEP - scrollY <= line) active = id;
  });
  return active;
}
const yFor = (p) => p * MAX_SCROLL;

/** Runs the page's scroll listener once: sets scrollY, dispatches scroll, then runs the queued frame. */
function scrollSpy(y) {
  window.scrollY = y;
  window.dispatchEvent(new Event("scroll"));
  flushRaf();
}

function flushRaf() {
  const cbs = [...rafQueue.values()];
  rafQueue.clear();
  act(() => {
    for (const cb of cbs) cb(0);
  });
}

function renderSpy(sections = ALL_SECTION_NODES) {
  const utils = renderSubject({ sections });
  // JumpTabs publishes --tabs-h from offsetHeight (0 in jsdom) on mount; set the pair after mount.
  const root = document.documentElement.style;
  root.setProperty("--topbar-h", `${BARS.topbar}px`);
  root.setProperty("--tabs-h", `${BARS.tabs}px`);
  return utils;
}

const releaseWith = (make) => act(() => window.dispatchEvent(make()));

describe("scroll spy: reading line", () => {
  beforeEach(() => {
    layout = { firstTop: FIRST_TOP, tallLast: 0 };
    rafQueue = new Map();
    rafSeq = 0;
    vi.stubGlobal("requestAnimationFrame", (cb) => {
      rafSeq += 1;
      rafQueue.set(rafSeq, cb);
      return rafSeq;
    });
    vi.stubGlobal("cancelAnimationFrame", (id) => {
      rafQueue.delete(id);
    });
    stubLayout();
    setGeometry({ innerHeight: INNER, scrollHeight: SCROLL_HEIGHT });
  });

  afterEach(() => {
    document.documentElement.style.removeProperty("--topbar-h");
    document.documentElement.style.removeProperty("--tabs-h");
  });

  it("a0. the oracle itself gives the values worked out by hand for p = 0, 0.25, 0.5, 0.75, 1", () => {
    const got = [0, 0.25, 0.5, 0.75, 1].map((p) => oracle({ scrollY: yFor(p) }));
    expect(got).toEqual(["theory", "see", "practise", "practise", "practise"]);
  });

  it.each([
    [0, "Theory"],
    [0.25, "See it"],
    [0.5, "Practise"],
    [0.75, "Practise"],
    [1, "Practise"],
  ])("a. p=%s: the active tab is the one the reading-line formula picks (%s)", (p, label) => {
    renderSpy();
    scrollSpy(yFor(p));
    const want = oracle({ scrollY: yFor(p) });
    expect(SECTION_TITLES[want]).toBe(label);
    expect(currentTabs().map((a) => a.textContent)).toEqual([label]);
  });

  it("a2. sweeping p 0 to 1 in 40 steps: every one of the seven tabs is active at least once, the index never decreases, and each step matches the formula", () => {
    renderSpy();
    const seen = new Set();
    const links = () => within(nav()).getAllByRole("link");
    let prev = -1;
    for (let k = 0; k <= 40; k += 1) {
      const y = yFor(k / 40);
      scrollSpy(y);
      const current = currentTabs();
      expect(current, `step ${k}`).toHaveLength(1);
      expect(current[0].textContent, `step ${k}`).toBe(SECTION_TITLES[oracle({ scrollY: y })]);
      const index = links().indexOf(current[0]);
      expect(index, `step ${k}`).toBeGreaterThanOrEqual(prev);
      prev = index;
      seen.add(current[0].textContent);
    }
    expect([...seen].sort()).toEqual(Object.values(SECTION_TITLES).sort());
  });

  it("6. at the bottom the last tab is current after a scroll event", () => {
    renderSpy();
    scrollSpy(MAX_SCROLL);
    expect(tab("Practise")).toHaveAttribute("aria-current", "true");
    expect(currentTabs()).toHaveLength(1);
  });

  it("6b. at the bottom the last tab is current after a resize event", () => {
    renderSpy();
    window.scrollY = MAX_SCROLL;
    window.dispatchEvent(new Event("resize"));
    flushRaf();
    expect(tab("Practise")).toHaveAttribute("aria-current", "true");
  });

  it("b1. p = 1 picks the last tab even when the last section is taller than the viewport", () => {
    layout.tallLast = 1000;
    renderSpy();
    scrollSpy(MAX_SCROLL);
    expect(tab("Practise")).toHaveAttribute("aria-current", "true");
    expect(currentTabs()).toHaveLength(1);
  });

  it("b2. when no section top is above the line, the first tab is active", () => {
    layout.firstTop = 400;
    renderSpy();
    scrollSpy(0);
    expect(tab("Theory")).toHaveAttribute("aria-current", "true");
    expect(oracle({ scrollY: 0, firstTop: 400 })).toBe("theory");
  });

  it("b3. scrollHeight <= innerHeight means p = 0: the first tab, not the last, even with a non-zero scrollY", () => {
    setGeometry({ innerHeight: 600, scrollHeight: 600 });
    layout.firstTop = 400;
    renderSpy();
    scrollSpy(100);
    expect(tab("Theory")).toHaveAttribute("aria-current", "true");
    expect(oracle({ scrollY: 100, innerHeight: 600, scrollHeight: 600, firstTop: 400 })).toBe("theory");
  });

  it("e. the hook no longer uses IntersectionObserver (source check)", () => {
    const src = readFileSync(resolve(here, "useScrollSpy.js"), "utf8");
    expect(src).not.toMatch(/IntersectionObserver/);
  });

  it("d1. unmount removes the scroll, resize, wheel, touchmove and keydown listeners", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderSpy();
    unmount();
    const types = remove.mock.calls.map(([type]) => type);
    for (const type of ["scroll", "resize", "wheel", "touchmove", "keydown"]) {
      expect(types).toContain(type);
    }
  });

  it("d2. unmount cancels a pending frame and triggers no state update afterwards", () => {
    const { unmount } = renderSpy();
    const errors = vi.spyOn(console, "error");
    const cancel = vi.spyOn(globalThis, "cancelAnimationFrame");
    window.scrollY = 350;
    window.dispatchEvent(new Event("scroll"));
    expect(rafQueue.size).toBe(1);
    const [pending] = rafQueue.keys();

    unmount();

    expect(cancel).toHaveBeenCalledWith(pending);
    expect(rafQueue.size).toBe(0);
    flushRaf();
    expect(errors).not.toHaveBeenCalled();
  });

  it("d3. several scroll events within one frame cause ONE recompute", () => {
    renderSpy();
    const rect = Element.prototype.getBoundingClientRect;
    rect.mockClear();
    const before = rafSeq;
    window.scrollY = 350;
    for (let n = 0; n < 5; n += 1) window.dispatchEvent(new Event("scroll"));
    expect(rafSeq - before).toBe(1);
    flushRaf();
    const sectionReads = rect.mock.contexts.filter((node) => node.classList?.contains("subject-section"));
    expect(sectionReads).toHaveLength(ALL_IDS.length);
  });
});

describe("scroll spy: click pins the tab", () => {
  beforeEach(() => {
    layout = { firstTop: FIRST_TOP, tallLast: 0 };
    rafQueue = new Map();
    rafSeq = 0;
    vi.stubGlobal("requestAnimationFrame", (cb) => {
      rafSeq += 1;
      rafQueue.set(rafSeq, cb);
      return rafSeq;
    });
    vi.stubGlobal("cancelAnimationFrame", (id) => {
      rafQueue.delete(id);
    });
    stubLayout();
    setGeometry({ innerHeight: INNER, scrollHeight: SCROLL_HEIGHT });
  });

  afterEach(() => {
    document.documentElement.style.removeProperty("--topbar-h");
    document.documentElement.style.removeProperty("--tabs-h");
  });

  it("c1. a click changes aria-current at once, and later scroll events leave it unchanged", async () => {
    const user = userEvent.setup();
    renderSpy();
    await user.click(tab("Check"));
    expect(tab("Check")).toHaveAttribute("aria-current", "true");

    // The programmatic scroll a click causes is an ordinary scroll event: it must not release the pin.
    scrollSpy(0);
    expect(tab("Check")).toHaveAttribute("aria-current", "true");
    scrollSpy(350);
    expect(tab("Check")).toHaveAttribute("aria-current", "true");
    expect(currentTabs()).toHaveLength(1);
  });

  it.each([
    ["wheel", () => new Event("wheel")],
    ["touchmove", () => new Event("touchmove")],
    ["keydown", () => new KeyboardEvent("keydown", { key: "ArrowDown" })],
  ])("c2. %s releases the pin; the next scroll recomputes from the reading line", async (_name, make) => {
    const user = userEvent.setup();
    renderSpy();
    await user.click(tab("Check"));
    scrollSpy(0);
    expect(tab("Check")).toHaveAttribute("aria-current", "true");

    releaseWith(make);
    scrollSpy(0);
    expect(tab("Theory")).toHaveAttribute("aria-current", "true");
    expect(currentTabs()).toHaveLength(1);
  });
});

describe("pin release", () => {
  it("17. a click pins the tab against scrolling until the next wheel, then scrolling takes over again", async () => {
    const user = userEvent.setup();
    layout = { firstTop: FIRST_TOP, tallLast: 0 };
    rafQueue = new Map();
    rafSeq = 0;
    vi.stubGlobal("requestAnimationFrame", (cb) => {
      rafSeq += 1;
      rafQueue.set(rafSeq, cb);
      return rafSeq;
    });
    vi.stubGlobal("cancelAnimationFrame", (id) => {
      rafQueue.delete(id);
    });
    stubLayout();
    setGeometry({ innerHeight: INNER, scrollHeight: SCROLL_HEIGHT });
    renderSpy();
    await user.click(tab("Check"));
    expect(tab("Check")).toHaveAttribute("aria-current", "true");

    scrollSpy(0);
    expect(tab("Check")).toHaveAttribute("aria-current", "true");

    releaseWith(() => new Event("wheel"));
    scrollSpy(0);
    expect(tab("Theory")).toHaveAttribute("aria-current", "true");
    document.documentElement.style.removeProperty("--topbar-h");
    document.documentElement.style.removeProperty("--tabs-h");
  });
});

describe("--topbar-h source (check 18)", () => {
  // Grep of the source text. Scope: only shows whether the variable is written anywhere in the app.
  it("is written at runtime by Layout (the sticky offset is not stuck at 0)", () => {
    const layoutSrc = readFileSync(resolve(here, "../shell/Layout.jsx"), "utf8");
    expect(layoutSrc).toMatch(/setProperty\(\s*"--topbar-h"/);
  });

  it("is consumed by the subject sticky bar and the scroll spy", () => {
    const css = readFileSync(resolve(here, "subject.css"), "utf8");
    const spy = readFileSync(resolve(here, "useScrollSpy.js"), "utf8");
    expect(css).toMatch(/top:\s*var\(--topbar-h\)/);
    expect(spy).toMatch(/getPropertyValue\("--topbar-h"\)/);
  });
});
