// 1.3.3 figures through their real components: Intuition (sentence and view radios, tree or arcs, live line) and See (six arc steps in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-3-3.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u1/text/u1-3-3.js";
import Intuition133, { ArcDiagram, Scroll } from "./u1-3-3-intuition.jsx";
import See133 from "./u1-3-3-see.jsx";

const { values } = bind(subject);
const LIVE = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const radio = (name) => screen.getByRole("radio", { name });
const svgs = (c) => [...c.querySelectorAll("svg.u1p-svg")];
const relations = (svg) => [...svg.querySelectorAll("g.u1p-arc text")].map((t) => t.textContent).filter((t) => t !== "root");
const tableRows = (c) => within(c.querySelector("table")).getAllByRole("row").slice(1);
const cellsOf = (tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent);

// Overflow stubs: jsdom measures no layout, so the sideways-scroller rule is driven through these sizes.
let sizes;
let saved;
const overflowing = () => {
  sizes.scrollWidth = 600;
  sizes.clientWidth = 300;
};
const fitting = () => {
  sizes.scrollWidth = 300;
  sizes.clientWidth = 300;
};
beforeEach(() => {
  sizes = { scrollWidth: 0, clientWidth: 0 };
  saved = {
    scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
    clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
  };
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
});
afterEach(() => {
  for (const key of ["scrollWidth", "clientWidth"]) {
    if (saved[key]) Object.defineProperty(HTMLElement.prototype, key, saved[key]);
    else delete HTMLElement.prototype[key];
  }
  vi.restoreAllMocks();
});

describe("Intuition figure: sentence and view choice", () => {
  it("renders with no console errors and the two radio groups, first sentence and tree view checked", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Intuition133 values={values} />);
    expect(screen.getByRole("group", { name: "Sentence" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "View" })).toBeInTheDocument();
    expect(radio("The cat chased a mouse")).toBeChecked();
    expect(radio("Phrase tree")).toBeChecked();
    expect(radio("Dogs chase small cats")).not.toBeChecked();
    expect(err).not.toHaveBeenCalled();
  });

  it("the first live line states the phrase count and the word count of the default sentence", () => {
    render(<Intuition133 values={values} />);
    expect(LIVE()).toBe("Phrase tree of The cat chased a mouse: 4 phrase nodes over 5 words, each word with a tag.");
  });

  it("the phrase tree is an SVG with a label and the same tree as a nested list of real list items", () => {
    const { container } = render(<Intuition133 values={values} />);
    const [svg] = svgs(container);
    expect(svg).toHaveAttribute("role", "img");
    expect(svg).toHaveAttribute("aria-label", "Phrase tree of The cat chased a mouse: 4 phrase nodes. The same tree is listed below.");
    const list = container.querySelector(".u1p-list");
    expect(list.tagName).toBe("UL");
    const labels = [...list.querySelectorAll(".u1p-lab")].map((el) => el.textContent);
    expect(labels).toEqual(["S", "NP", "DT", "NN", "VP", "VBD", "NP", "DT", "NN"]);
    expect(list.textContent).toContain("chased");
    expect(list.textContent).toContain("mouse");
  });

  it("the phrase tree draws phrases as square boxes (rx 4) and word tags as pills (rx 12), labels printed in both", () => {
    const { container } = render(<Intuition133 values={values} />);
    const [svg] = svgs(container);
    const phrases = svg.querySelectorAll(".u1p-phrase rect");
    const tags = svg.querySelectorAll(".u1p-tagnode rect");
    expect(phrases).toHaveLength(values.phrases);
    expect(tags).toHaveLength(values.tags);
    expect([...phrases].map((r) => r.getAttribute("rx"))).toEqual(["4", "4", "4", "4"]);
    expect([...tags].map((r) => r.getAttribute("rx"))).toEqual(["12", "12", "12", "12", "12"]);
    expect([...svg.querySelectorAll(".u1p-phrase text")].map((t) => t.textContent)).toEqual(["S", "NP", "VP", "NP"]);
    expect([...svg.querySelectorAll(".u1p-word")].map((t) => t.textContent)).toEqual(["The", "cat", "chased", "a", "mouse"]);
  });

  it("the hint under the tree names both shapes, so the meaning is not carried by colour alone", () => {
    const { container } = render(<Intuition133 values={values} />);
    expect(container.querySelector(".u1p-hint").textContent).toBe("Square boxes are phrases (S, NP, VP). Dashed pills are word tags, one over each word.");
  });

  it("switching to dependency arcs updates the live line, the arcs and the table; the arcs carry their relations", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    await user.click(radio("Dependency arcs"));
    expect(radio("Dependency arcs")).toBeChecked();
    expect(LIVE()).toBe("Dependency arcs of The cat chased a mouse: 4 arcs for 5 words, plus a root marker on chased.");
    const [svg] = svgs(container);
    expect(svg.getAttribute("aria-label")).toBe(
      "Dependency arcs over The cat chased a mouse: 4 of 4 drawn, chased to cat nsubj; cat to The det; chased to mouse obj; mouse to a det; root chased.",
    );
    expect(relations(svg)).toEqual(["nsubj", "det", "obj", "det"]);
    expect(svg.querySelector("g.u1p-arc text").textContent).toBe("root");
    expect(container.querySelector(".u1p-list")).toBeNull();
  });

  it("the arc table is a real table: head, dependent and relation columns, one row per arc, row headers and a sr-only corner", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    await user.click(radio("Dependency arcs"));
    const table = container.querySelector("table");
    expect(table.querySelector("caption").textContent).toBe("Arcs of The cat chased a mouse, from head to dependent");
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads.map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col", "col"]);
    expect(heads[0].querySelector(".sr-only").textContent).toBe("Arc");
    expect(heads.slice(1).map((th) => th.textContent)).toEqual(["Head", "Dependent", "Relation"]);
    const rows = tableRows(container);
    expect(rows).toHaveLength(values.arcs);
    expect(rows.map(cellsOf)).toEqual([
      ["Arc 1", "chased", "cat", "nsubj"],
      ["Arc 2", "cat", "The", "det"],
      ["Arc 3", "chased", "mouse", "obj"],
      ["Arc 4", "mouse", "a", "det"],
    ]);
    for (const tr of rows) expect(tr.querySelector("th[scope='row']")).not.toBeNull();
  });

  it("no table cell is empty", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    await user.click(radio("Dependency arcs"));
    const tds = [...container.querySelectorAll("td")];
    expect(tds.length).toBeGreaterThan(0);
    for (const td of tds) expect(td.textContent.trim()).not.toBe("");
  });

  it("choosing Dogs chase small cats changes the tree count (4 phrase nodes, 4 words) and the arcs count (3 arcs, root chase)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    await user.click(radio("Dogs chase small cats"));
    expect(radio("Dogs chase small cats")).toBeChecked();
    expect(LIVE()).toBe("Phrase tree of Dogs chase small cats: 4 phrase nodes over 4 words, each word with a tag.");
    await user.click(radio("Dependency arcs"));
    expect(LIVE()).toBe("Dependency arcs of Dogs chase small cats: 3 arcs for 4 words, plus a root marker on chase.");
    expect(relations(svgs(container)[0])).toEqual(["nsubj", "obj", "amod"]);
    expect(tableRows(container).map(cellsOf)).toEqual([
      ["Arc 1", "chase", "Dogs", "nsubj"],
      ["Arc 2", "chase", "cats", "obj"],
      ["Arc 3", "cats", "small", "amod"],
    ]);
  });

  it("arrow keys move the sentence choice inside its radio group and the live line follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition133 values={values} />);
    radio("The cat chased a mouse").focus();
    await user.keyboard("{ArrowDown}");
    expect(radio("Dogs chase small cats")).toBeChecked();
    expect(LIVE()).toContain("Dogs chase small cats");
    await user.keyboard("{ArrowRight}");
    expect(radio("The cat chased a mouse")).toBeChecked();
    expect(LIVE()).toContain("The cat chased a mouse");
  });

  it("the live line updates on pointer choice and on keyboard choice of the view", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition133 values={values} />);
    expect(document.querySelector('[aria-live="polite"][aria-atomic="true"]')).not.toBeNull();
    await user.click(radio("Dependency arcs"));
    expect(LIVE()).toContain("Dependency arcs of");
    radio("Dependency arcs").focus();
    await user.keyboard("{ArrowUp}");
    expect(radio("Phrase tree")).toBeChecked();
    expect(LIVE()).toContain("Phrase tree of");
  });

  it("the hint under the arcs names the head-to-dependent direction and the root arrow", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    await user.click(radio("Dependency arcs"));
    expect(container.querySelector(".u1p-hint").textContent).toBe(
      "Each arrow runs from a head to its dependent, with the relation written on it. The arrow from above marks the root.",
    );
  });

  it("the scroll regions are not focusable or named while they fit", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    const tree = container.querySelector(".u1p-scroll");
    expect(tree).not.toHaveAttribute("tabindex");
    expect(tree).not.toHaveAttribute("role");
    await user.click(radio("Dependency arcs"));
    expect(container.querySelector(".u1p-scroll")).not.toHaveAttribute("tabindex");
    expect(container.querySelector(".matrix-scroll")).not.toHaveAttribute("tabindex");
  });

  it("when the tree overflows it is a focusable, named group; the arcs and the table do the same when they overflow", async () => {
    overflowing();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition133 values={values} />);
    const tree = container.querySelector(".u1p-scroll");
    expect(tree).toHaveAttribute("tabindex", "0");
    expect(tree).toHaveAttribute("role", "group");
    expect(tree).toHaveAttribute("aria-label", "Phrase tree (scrolls sideways)");
    tree.focus();
    expect(document.activeElement).toBe(tree);
    await user.click(radio("Dependency arcs"));
    expect(container.querySelector(".u1p-scroll")).toHaveAttribute("aria-label", "Dependency arcs (scrolls sideways)");
    expect(container.querySelector(".matrix-scroll")).toHaveAttribute("aria-label", "Arcs of The cat chased a mouse, from head to dependent (scrolls sideways)");
  });

  it("the arc diagram alone: a shown count of 0 draws only the root, a count of 2 draws two arcs, nothing marked new without the flag", () => {
    const ex = subject.data.examples[0];
    const none = render(<ArcDiagram ex={ex} shown={0} />);
    expect(none.container.querySelectorAll("g.u1p-arc")).toHaveLength(1);
    none.unmount();
    const two = render(<ArcDiagram ex={ex} shown={2} />);
    expect(two.container.querySelectorAll("g.u1p-arc")).toHaveLength(3);
    expect(two.container.querySelectorAll("g[data-new]")).toHaveLength(0);
    expect(two.container.querySelector("svg").getAttribute("aria-label")).toContain("2 of 4 drawn");
  });

  it("Scroll names its group only with overflow; the wrapper is a plain div otherwise", () => {
    const { container, unmount } = render(
      <Scroll name="Probe" dep="x">
        <p>inside</p>
      </Scroll>,
    );
    expect(container.firstElementChild).not.toHaveAttribute("tabindex");
    unmount();
    overflowing();
    const over = render(
      <Scroll name="Probe" dep="x">
        <p>inside</p>
      </Scroll>,
    );
    expect(over.container.firstElementChild).toHaveAttribute("aria-label", "Probe (scrolls sideways)");
  });
});

describe("See figure: arcs drawn one at a time through SeeIt", () => {
  const CAPTIONS = [
    "Start with the 5 words. chased is the root, word 3, so it gets no head.",
    "First arc: chased to cat (nsubj).",
    "Second arc: cat to The (det).",
    "Third arc: chased to mouse (obj).",
    "Fourth arc: mouse to a (det).",
    "All 4 arcs are drawn: 5 words minus the root, which has no head, gives 5 − 1 = 4.",
  ];
  const counter = (c) => c.querySelector(".u1p-count").textContent;
  const lit = (c) => relations(c.querySelector("svg.u1p-svg"));
  const newRow = (c) => tableRows(c).filter((tr) => tr.textContent.includes("(new)"));

  it("step 0: the root is shown, no arc is drawn, the counter reads 0 of 4 and the table has no rows", () => {
    const { container } = render(<See133 step={0} values={values} animate={false} />);
    expect(counter(container)).toBe("Arcs drawn: 0 of 4");
    expect(lit(container)).toEqual([]);
    expect(container.querySelector("svg.u1p-svg g.u1p-arc text").textContent).toBe("root");
    expect(tableRows(container)).toHaveLength(0);
    expect(container.querySelectorAll("td")).toHaveLength(0);
  });

  it.each([
    [1, ["nsubj"], "Arc 1 (new)", ["chased", "cat", "nsubj"]],
    [2, ["nsubj", "det"], "Arc 2 (new)", ["cat", "The", "det"]],
    [3, ["nsubj", "det", "obj"], "Arc 3 (new)", ["chased", "mouse", "obj"]],
    [4, ["nsubj", "det", "obj", "det"], "Arc 4 (new)", ["mouse", "a", "det"]],
  ])("step %i draws %i arcs; the newest row and arc are marked as new in words", (step, rels, label, cells) => {
    const { container } = render(<See133 step={step} values={values} animate={false} />);
    expect(counter(container)).toBe(`Arcs drawn: ${step} of 4`);
    expect(lit(container)).toEqual(rels);
    expect(tableRows(container)).toHaveLength(step);
    const fresh = newRow(container);
    expect(fresh).toHaveLength(1);
    expect(cellsOf(fresh[0])[0]).toBe(label);
    expect(cellsOf(fresh[0]).slice(1)).toEqual(cells);
    const marked = container.querySelectorAll("svg g.u1p-arc[data-new]");
    expect(marked).toHaveLength(1);
    expect(marked[0].querySelector("text").textContent).toBe(rels.at(-1));
  });

  it("step 5 (after the last arc) shows all 4 arcs and the counter 4 of 4, and marks nothing as new", () => {
    const { container } = render(<See133 step={5} values={values} animate={false} />);
    expect(counter(container)).toBe("Arcs drawn: 4 of 4");
    expect(lit(container)).toEqual(["nsubj", "det", "obj", "det"]);
    expect(newRow(container)).toHaveLength(0);
    expect(container.querySelectorAll("svg g.u1p-arc[data-new]")).toHaveLength(0);
    expect(tableRows(container)).toHaveLength(4);
  });

  it("animate=false carries no fade attribute on the drawing; animate=true sets it for the newest arc", () => {
    const off = render(<See133 step={2} values={values} animate={false} />);
    expect(off.container.querySelector("svg.u1p-svg")).not.toHaveAttribute("data-animate");
    off.unmount();
    const on = render(<See133 step={2} values={values} animate />);
    expect(on.container.querySelector("svg.u1p-svg")).toHaveAttribute("data-animate");
  });

  it("the table caption names the sentence and each arc's head and dependent are printed in words", () => {
    const { container } = render(<See133 step={3} values={values} animate={false} />);
    expect(container.querySelector("table caption").textContent).toBe("Arcs drawn so far for The cat chased a mouse, from head to dependent");
    expect(tableRows(container).map(cellsOf).map((c) => c.slice(1).join(" "))).toEqual(["chased cat nsubj", "cat The det", "chased mouse obj"]);
  });

  it("the drawing's accessible name lists the drawn arcs and the total", () => {
    const { container } = render(<See133 step={2} values={values} animate={false} />);
    expect(container.querySelector("svg.u1p-svg").getAttribute("aria-label")).toBe(
      "Dependency arcs over The cat chased a mouse: 2 of 4 drawn, chased to cat nsubj; cat to The det; root chased.",
    );
  });

  it("the See figure has no scroll region while the drawing fits", () => {
    const { container } = render(<See133 step={1} values={values} animate={false} />);
    expect(container.querySelector(".u1p-scroll")).not.toHaveAttribute("tabindex");
  });

  it("the drawing scroller is focusable and named only while it overflows", () => {
    overflowing();
    const { container } = render(<See133 step={1} values={values} animate={false} />);
    expect(container.querySelector(".u1p-scroll")).toHaveAttribute("aria-label", "Dependency arcs (scrolls sideways)");
    expect(container.querySelector(".u1p-scroll")).toHaveAttribute("tabindex", "0");
  });

  it("SeeIt walks the six captions, filled with numbers, and the counter follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See133} values={values} label="Parse arcs: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      expect(document.querySelector(".u1p-count").textContent).toBe(`Arcs drawn: ${Math.min(i, 4)} of 4`);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(captions).toEqual(CAPTIONS);
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("SeeIt: Back is disabled on the first step, and the arrow keys step the drawing", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See133} values={values} label="Parse arcs: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector(".u1p-count").textContent).toBe("Arcs drawn: 2 of 4");
    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector(".u1p-count").textContent).toBe("Arcs drawn: 1 of 4");
  });

  it("SeeIt under the reduced-motion setting passes animate=false: no fade attribute on the drawing", async () => {
    const reduce = (q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    vi.stubGlobal("matchMedia", vi.fn(reduce));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See133} values={values} label="Parse arcs: step by step" />);
    await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    expect(document.querySelector("svg.u1p-svg")).not.toHaveAttribute("data-animate");
    vi.unstubAllGlobals();
  });

  it("meaning is printed: every arc in the drawing carries its relation word, and the root arrow carries the word root", () => {
    const { container } = render(<See133 step={4} values={values} animate={false} />);
    const texts = [...container.querySelectorAll("svg.u1p-svg g.u1p-arc text")].map((t) => t.textContent);
    expect(texts).toEqual(["root", "nsubj", "det", "obj", "det"]);
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: for every sentence and view the live counts are real whole numbers that match the drawing", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition133 values={values} />);
    for (const ex of values.draw.examples) {
      for (const view of ["Phrase tree", "Dependency arcs"]) {
        await user.click(radio(ex.sentence));
        await user.click(radio(view));
        const label = `${ex.sentence} / ${view}`;
        expect(numberProblems(container), label).toEqual([]);
        expect(LIVE(), label).toMatch(view === "Phrase tree" ? /: \d+ phrase nodes over \d+ words, / : /: \d+ arcs for \d+ words, plus a root marker on \S+\.$/);
        for (const svg of svgs(container)) expect(svg.getAttribute("aria-label"), label).not.toMatch(/NaN|undefined|null/);
        expect(badNames(container), label).toEqual([]);
      }
    }
  });

  it("See: the arc counter and the arc table are real at every step, and the drawing has no NaN coordinates", () => {
    const total = values.draw.examples[0].dependency.arcs.length;
    for (let s = 0; s <= total + 1; s += 1) {
      const { container, unmount } = render(<See133 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      const shown = Math.min(s, total);
      expect(container.querySelector(".u1p-count").textContent, `step ${s}`).toBe(`Arcs drawn: ${shown} of ${total}`);
      expect(container.innerHTML, `step ${s}`).not.toMatch(/NaN/);
      unmount();
    }
  });
});
