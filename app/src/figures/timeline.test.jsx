// Timeline: ordered-list semantics, current marking, order, wrapping hooks, overflow group, stacking, authoring errors.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "./FigureBoundary.jsx";
import { Timeline } from "./Timeline.jsx";

// Vitest does not process CSS imports: inject the real figures.css so the rule text and computed style are shipped rules.
const CSS = readFileSync(join(__dirname, "figures.css"), "utf8");
let styleEl;
beforeAll(() => {
  styleEl = document.createElement("style");
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);
});
afterAll(() => styleEl.remove());

// Overflow probe: only .timeline-scroll reports a wider scrollWidth, and only while `overflowing`.
let overflowing = false;
let laidOut = false; // non-zero clientWidth while fitting
const restore = [];
function stubProp(key, getter) {
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, key);
  restore.push(() => (desc ? Object.defineProperty(Element.prototype, key, desc) : delete Element.prototype[key]));
  Object.defineProperty(Element.prototype, key, { configurable: true, get: getter });
}
const isScroller = (el) => !!el.classList && el.classList.contains("timeline-scroll");
beforeEach(() => {
  overflowing = false;
  laidOut = false;
  stubProp("scrollWidth", function scrollWidth() {
    return isScroller(this) && overflowing ? 400 : 0;
  });
  stubProp("clientWidth", function clientWidth() {
    return isScroller(this) && (overflowing || laidOut) ? 200 : 0;
  });
});
afterEach(() => {
  while (restore.length) restore.pop()();
});

const events = [
  { id: "a", year: 1957, label: "Perceptron era" },
  { id: "b", year: "1980s", label: "Expert systems", text: "Rules by hand, $x^2$ style." },
  { id: "c", year: "2014-2015", label: "Attention", text: "Scores then weights." },
];
const renderTl = (props = {}) => render(<Timeline caption="History" events={events} {...props} />);
const items = () => screen.getAllByRole("listitem");

describe("Timeline semantics", () => {
  it("renders an ordered list named by its caption", () => {
    renderTl();
    const list = screen.getByRole("list", { name: "History" });
    expect(list.tagName).toBe("OL");
    expect(list).toHaveClass("timeline");
  });

  it("has one list item per event, in input order", () => {
    renderTl();
    expect(items()).toHaveLength(events.length);
    expect(items().map((li) => li.querySelector(".tl-label").textContent)).toEqual([
      "Perceptron era",
      "Expert systems",
      "Attention",
    ]);
  });

  it("keeps the given order even when it is not chronological", () => {
    const unsorted = [
      { id: "x", year: 1990, label: "Later first" },
      { id: "y", year: 1957, label: "Earlier second" },
    ];
    render(<Timeline caption="U" events={unsorted} />);
    expect(items().map((li) => li.querySelector(".tl-label").textContent)).toEqual(["Later first", "Earlier second"]);
  });

  it("each item shows its year and its label as real text, with no empty items", () => {
    renderTl();
    for (const li of items()) {
      expect(li.querySelector(".tl-year").textContent.trim()).not.toBe("");
      expect(li.querySelector(".tl-label").textContent.trim()).not.toBe("");
    }
    expect(items()[0].querySelector(".tl-year")).toHaveTextContent("1957");
    expect(items()[0].querySelector(".tl-label")).toHaveTextContent("Perceptron era");
  });

  it("the label is a strong element, and no heading sits inside an item", () => {
    const { container } = renderTl();
    for (const li of items()) {
      expect(li.querySelector("strong.tl-label")).not.toBeNull();
      expect(li.querySelector("h1,h2,h3,h4,h5,h6")).toBeNull();
    }
    expect(container.querySelectorAll("h1,h2,h3,h4,h5,h6")).toHaveLength(0);
  });
});

describe("Timeline years", () => {
  it("a plain four-digit year is a time element with dateTime", () => {
    const { container } = render(<Timeline caption="Y" events={[{ id: "p", year: 2017, label: "Plain" }]} />);
    const year = container.querySelector(".tl-year");
    expect(year.tagName).toBe("TIME");
    expect(year).toHaveAttribute("dateTime", "2017");
    expect(year).toHaveTextContent(/^2017$/);
  });

  it("a string year of four digits is also a time element", () => {
    const { container } = render(<Timeline caption="Y" events={[{ id: "p", year: "2017", label: "S" }]} />);
    expect(container.querySelector("time.tl-year")).toHaveAttribute("dateTime", "2017");
  });

  it.each([
    ["1950s", "1950s"],
    ["c. 1957", "c. 1957"],
    [800, "800"],
    [-500, "-500"],
    ["2014-2015", "2014-2015"],
  ])("a non-plain year %s renders as a span with no dateTime, text unchanged", (year, text) => {
    const { container } = render(<Timeline caption="Y" events={[{ id: "p", year, label: "L" }]} />);
    const el = container.querySelector(".tl-year");
    expect(el.tagName).toBe("SPAN");
    expect(el).not.toHaveAttribute("dateTime");
    expect(el.textContent).toBe(text);
  });

  it("span-style years like 1980s and 2014-2015 keep their text exactly", () => {
    renderTl();
    expect(items()[1].querySelector(".tl-year").textContent).toBe("1980s");
    expect(items()[2].querySelector(".tl-year").textContent).toBe("2014-2015");
  });
});

describe("Timeline text and maths", () => {
  it("text renders inside a paragraph, and $...$ becomes KaTeX, not raw dollars", () => {
    const { container } = renderTl();
    const body = items()[1].querySelector("p.tl-text");
    expect(body).not.toBeNull();
    expect(body.querySelector('.math-inline[role="math"]')).not.toBeNull();
    expect(body.textContent).not.toContain("$");
  });

  it("an event with no text renders no paragraph", () => {
    renderTl();
    expect(items()[0].querySelector("p")).toBeNull();
  });

  it("plain text with no dollar signs introduces no TeX or KaTeX markup", () => {
    const { container } = renderTl();
    const plain = items()[2].querySelector("p.tl-text");
    expect(plain.textContent).toBe("Scores then weights.");
    expect(plain.querySelector(".katex")).toBeNull();
    expect(container.querySelector(".katex")).not.toBeNull();
    expect(container.textContent).not.toMatch(/\\frac|\\sqrt|\\text/);
  });

  it("an href turns the label into a link named by the label", () => {
    render(<Timeline caption="L" events={[{ id: "h", year: 1966, label: "ALPAC", href: "https://example.org/a" }]} />);
    const link = screen.getByRole("link", { name: "ALPAC" });
    expect(link).toHaveAttribute("href", "https://example.org/a");
    expect(document.querySelectorAll(".timeline a")).toHaveLength(1);
  });

  it("no anchor is rendered for an event without href", () => {
    renderTl();
    expect(document.querySelector(".timeline a")).toBeNull();
  });

  it("Tab lands on the first link when the list does not overflow", async () => {
    const user = userEvent.setup();
    render(
      <Timeline
        caption="L"
        events={[
          { id: "h1", year: 1966, label: "First", href: "https://example.org/1" },
          { id: "h2", year: 1990, label: "Second", href: "https://example.org/2" },
        ]}
      />,
    );
    await user.tab();
    expect(screen.getByRole("link", { name: "First" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Second" })).toHaveFocus();
  });
});

describe("Timeline current event", () => {
  it("marks exactly one item with aria-current=true", () => {
    renderTl({ current: "b" });
    const marked = items().filter((li) => li.getAttribute("aria-current") === "true");
    expect(marked).toHaveLength(1);
    expect(marked[0].querySelector(".tl-label").textContent).toBe("Expert systems");
  });

  it("the current item carries the visible words Now viewing, and no other item does", () => {
    renderTl({ current: "b" });
    expect(items()[1].querySelector(".tl-now")).toHaveTextContent("Now viewing");
    expect(items()[0].querySelector(".tl-now")).toBeNull();
    expect(items()[2].querySelector(".tl-now")).toBeNull();
    expect(screen.getAllByText("Now viewing")).toHaveLength(1);
  });

  it("with no current prop, no item is marked and no Now viewing word appears", () => {
    renderTl();
    expect(document.querySelector('li[aria-current="true"]')).toBeNull();
    expect(screen.queryByText("Now viewing")).toBeNull();
  });

  it("the current marker is a shape change in figures.css, keyed to aria-current, not colour alone", () => {
    expect(CSS).toMatch(/\.timeline > li\[aria-current="true"\]::after\s*\{[^}]*width:\s*var\(--sp-4\)/);
  });
});

describe("Timeline wrapping hooks", () => {
  it("long labels wrap: the label has the overflow-wrap rule and the body is min-width 0", () => {
    expect(CSS).toMatch(/\.tl-label\s*\{[^}]*overflow-wrap:\s*anywhere/);
    expect(CSS).toMatch(/\.tl-body\s*\{[^}]*min-width:\s*0/);
  });

  it("the label carries the tl-label class the wrapping rule targets", () => {
    renderTl();
    expect(items()[0].querySelector(".tl-label")).toHaveClass("tl-label");
  });

  it("the scroll region clips and scrolls on the x axis in figures.css", () => {
    expect(CSS).toMatch(/\.timeline-scroll\s*\{[^}]*overflow-x:\s*auto/);
  });
});

describe("Timeline overflow group", () => {
  it("is not focusable or named while the list fits", () => {
    const { container } = renderTl();
    const scroller = container.querySelector(".timeline-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("becomes a focusable named group while it overflows", () => {
    overflowing = true;
    const { container } = renderTl();
    const scroller = container.querySelector(".timeline-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(screen.getByRole("group", { name: "History (scrolls sideways)" })).toBe(scroller);
  });

  it("drops focusability, role and name when it stops overflowing", () => {
    overflowing = true;
    const { container } = renderTl();
    const scroller = container.querySelector(".timeline-scroll");
    laidOut = true; // measured and fits
    overflowing = false;
    act(() => {
      for (const ro of ResizeObserver.instances) ro.trigger();
    });
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the ordered list keeps its caption name in both states", () => {
    overflowing = true;
    renderTl();
    expect(screen.getByRole("list", { name: "History" })).toBeInTheDocument();
  });
});

describe("Timeline vertical stacking", () => {
  it("under the 39.99rem breakpoint the list becomes a column, unless forced horizontal", () => {
    const media = /@media \(max-width: 39\.99rem\) \{([\s\S]*?)\n\}/.exec(CSS);
    expect(media).not.toBeNull();
    expect(media[1]).toMatch(/\.timeline:not\(\[data-orientation="horizontal"\]\)\s*\{\s*flex-direction:\s*column;?\s*\}/);
  });

  it("forced vertical stacks with a data-orientation attribute rule", () => {
    expect(CSS).toMatch(/\.timeline\[data-orientation="vertical"\]\s*\{\s*flex-direction:\s*column;?\s*\}/);
  });

  it("the horizontal base is a row flex", () => {
    expect(CSS).toMatch(/\.timeline\s*\{[^}]*display:\s*flex/);
  });
});

describe("Timeline authoring and rendering", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("an empty events array throws a Timeline-named error (documented: bad authoring throws)", () => {
    expect(() => render(<Timeline caption="E" events={[]} />)).toThrow(/Timeline "E": events must be a non-empty array/);
  });

  it("undefined events throws the same named error", () => {
    expect(() => render(<Timeline caption="U" />)).toThrow(/Timeline "U"/);
  });

  it("a duplicate id throws", () => {
    expect(() =>
      render(
        <Timeline
          caption="D"
          events={[
            { id: "d", year: 1, label: "one" },
            { id: "d", year: 2, label: "two" },
          ]}
        />,
      ),
    ).toThrow(/duplicate event id "d"/);
  });

  it("an empty or whitespace year throws", () => {
    expect(() => render(<Timeline caption="Y" events={[{ id: "w", year: "  ", label: "x" }]} />)).toThrow(/non-empty year/);
  });

  it("a blank label throws", () => {
    expect(() => render(<Timeline caption="L" events={[{ id: "q", year: 1, label: "   " }]} />)).toThrow(/non-empty label/);
  });

  it("a current id that matches no event throws", () => {
    expect(() => renderTl({ current: "nope" })).toThrow(/matches no event id/);
  });

  it("an unknown orientation throws", () => {
    expect(() => renderTl({ orientation: "diagonal" })).toThrow(/orientation must be/);
  });

  it("wrapped in FigureBoundary, a bad timeline shows the boundary alert instead of crashing the page", () => {
    render(
      <FigureBoundary label="History">
        <Timeline caption="Bad" events={[]} />
      </FigureBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/could not be drawn/);
  });

  it("omitting orientation leaves no data-orientation attribute", () => {
    renderTl();
    expect(screen.getByRole("list", { name: "History" })).not.toHaveAttribute("data-orientation");
  });

  it("a forced orientation is written to data-orientation", () => {
    renderTl({ orientation: "vertical" });
    expect(screen.getByRole("list", { name: "History" })).toHaveAttribute("data-orientation", "vertical");
  });
});

describe("Timeline stacked group", () => {
  it("each timeline in a stack has its own distinct accessible name", () => {
    render(
      <div>
        <Timeline caption="Era one" events={[{ id: "a", year: 1950, label: "A" }]} />
        <Timeline caption="Era two" events={[{ id: "b", year: 1980, label: "B" }]} />
        <Timeline caption="Era three" events={[{ id: "c", year: 2010, label: "C" }]} />
      </div>,
    );
    const lists = screen.getAllByRole("list");
    const names = lists.map((l) => l.getAttribute("aria-label"));
    expect(new Set(names).size).toBe(3);
    expect(names).toEqual(["Era one", "Era two", "Era three"]);
    for (const name of names) expect(screen.getByRole("list", { name })).toBeInTheDocument();
  });

  it("each list in the stack holds only its own items", () => {
    render(
      <div>
        <Timeline caption="First" events={[{ id: "a", year: 1950, label: "Only A" }]} />
        <Timeline caption="Second" events={[{ id: "b", year: 1980, label: "Only B" }]} />
      </div>,
    );
    expect(within(screen.getByRole("list", { name: "First" })).getAllByRole("listitem")).toHaveLength(1);
    expect(within(screen.getByRole("list", { name: "Second" })).getByText("Only B")).toBeInTheDocument();
  });
});
