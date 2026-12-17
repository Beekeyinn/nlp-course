// 1.3.1 figures through their real components: Intuition (word radios, matrix, chips, live line) and See (five-step matrix in SeeIt).
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-3-1.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u1/text/u1-3-1.js";
import Intuition131 from "./u1-3-1-intuition.jsx";
import See131 from "./u1-3-1-see.jsx";

const { values } = bind();
const OS_QUERY = "(prefers-reduced-motion: reduce)";
const radio = (name) => screen.getByRole("radio", { name });
const liveText = () => document.querySelector('.u131-live[aria-live="polite"][aria-atomic="true"]').textContent;
const chips = () => [...document.querySelectorAll(".u131-chip")];
const bodyRows = (c) => within(c.querySelector("table")).getAllByRole("row").slice(1);
const cellsOf = (tr) => [...tr.querySelectorAll("th,td")].map((x) => x.textContent);

// jsdom measures no layout; these hooks let a test say the table overflows.
const SIZE_PROPS = ["scrollWidth", "clientWidth"];
const saved = Object.fromEntries(SIZE_PROPS.map((p) => [p, Object.getOwnPropertyDescriptor(HTMLElement.prototype, p)]));
const sizes = { scrollWidth: 300, clientWidth: 300 };
beforeEach(() => {
  for (const p of SIZE_PROPS) Object.defineProperty(HTMLElement.prototype, p, { configurable: true, get: () => sizes[p] });
  sizes.scrollWidth = 300;
  sizes.clientWidth = 300;
});
afterEach(() => {
  for (const p of SIZE_PROPS) {
    if (saved[p]) Object.defineProperty(HTMLElement.prototype, p, saved[p]);
    else delete HTMLElement.prototype[p];
  }
  setMedia(OS_QUERY, false);
  vi.restoreAllMocks();
});

// Console errors and warnings fail the test: React warnings are product defects here.
function quietConsole() {
  const err = vi.spyOn(console, "error");
  const warn = vi.spyOn(console, "warn");
  return () => ({ errors: err.mock.calls, warnings: warn.mock.calls });
}

describe("Intuition figure: word choice, matrix, chips and live line", () => {
  it("renders with no console errors or warnings, using the real bind output as props", () => {
    const log = quietConsole();
    render(<Intuition131 values={values} />);
    const { errors, warnings } = log();
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it("the group is named, and five native radios label the words 1 Can to 5 can; 3 can is checked first", () => {
    render(<Intuition131 values={values} />);
    expect(screen.getByRole("group", { name: "Candidate and chosen tags for each word of Can you can the can" })).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Word of the sentence" });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.parentElement.textContent)).toEqual(["1 Can", "2 you", "3 can", "4 the", "5 can"]);
    expect(radio("3 can")).toBeChecked();
    expect(radio("1 Can")).not.toBeChecked();
  });

  it("the default live line prints the word, its candidates, the chosen tag and the deciding context", () => {
    render(<Intuition131 values={values} />);
    expect(liveText()).toContain("Word 3, can: 3 candidate tags, MD, VB, NN. Chosen: VB (verb).");
    expect(liveText()).toMatch(/^Word 3, can:/);
  });

  it("choosing each word changes the live line, the chips and the marked matrix cell (mouse)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition131 values={values} />);
    await user.click(radio("1 Can"));
    expect(liveText()).toContain("Word 1, Can: 3 candidate tags, MD, VB, NN. Chosen: MD (modal).");
    // Tag, word and state sit in separate spans, so match the words with optional spacing.
    const names = chips().map((c) => c.textContent);
    expect(names).toHaveLength(3);
    expect(names[0]).toMatch(/^MD\s*modal: chosen$/);
    expect(names[1]).toMatch(/^VB\s*verb: not chosen$/);
    expect(names[2]).toMatch(/^NN\s*noun: not chosen$/);
    expect(container.querySelector("td[data-highlight]").textContent).toContain("Marked");
    expect(container.querySelector("td[data-highlight]").textContent).toContain("MD");

    await user.click(radio("2 you"));
    expect(liveText()).toContain("Word 2, you: 1 candidate tag, PRP. Chosen: PRP (pronoun).");
    expect(chips()).toHaveLength(1);
    expect(chips()[0].textContent).toBe("PRP pronoun: chosen");

    await user.click(radio("4 the"));
    expect(liveText()).toContain("Chosen: DT (determiner).");
    expect(container.querySelector("td[data-highlight]").textContent).toContain("DT");
  });

  it("the context sentences for word 3 and word 5 are complete and name the real neighbouring words", async () => {
    const user = userEvent.setup();
    render(<Intuition131 values={values} />);
    // Starts on word 3 (the verb can): pronoun you before it, determiner the after it.
    expect(liveText()).toBe("Word 3, can: 3 candidate tags, MD, VB, NN. Chosen: VB (verb). A pronoun, you, comes before it and a determiner, the, follows it, so it is a verb.");
    await user.click(radio("5 can"));
    expect(liveText()).toBe("Word 5, can: 3 candidate tags, MD, VB, NN. Chosen: NN (noun). A determiner, the, comes before it, so it is a noun.");
    await user.click(radio("1 Can"));
    expect(liveText()).toContain("It opens a question and the pronoun you follows, so it is a modal.");
  });

  it("arrow keys move the word choice natively, and the live line follows the keyboard", async () => {
    const user = userEvent.setup();
    render(<Intuition131 values={values} />);
    radio("3 can").focus();
    await user.keyboard("{ArrowRight}");
    expect(radio("4 the")).toBeChecked();
    expect(liveText()).toContain("Word 4, the: 1 candidate tag, DT.");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(radio("2 you")).toBeChecked();
    expect(liveText()).toContain("Word 2, you:");
  });

  it("Home and End are not documented for this figure (the hint says arrow keys only), so they are not asserted", () => {
    render(<Intuition131 values={values} />);
    expect(screen.getByText(/Use the arrow keys to move between words/)).toBeInTheDocument();
  });

  it("the live region is polite and atomic, and is the only live text in the figure", () => {
    const { container } = render(<Intuition131 values={values} />);
    const live = container.querySelectorAll("[aria-live]");
    expect(live).toHaveLength(1);
    expect(live[0]).toHaveAttribute("aria-live", "polite");
    expect(live[0]).toHaveAttribute("aria-atomic", "true");
  });

  it("the matrix is a real table: caption, th scope col and row, sr-only Row corner, no empty td", () => {
    const { container } = render(<Intuition131 values={values} />);
    const table = container.querySelector("table.matrix");
    expect(screen.getByRole("table", { name: "Candidate tags and chosen tag for each word" })).toBe(table);
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads.map((h) => h.getAttribute("scope"))).toEqual(["col", "col", "col", "col", "col", "col"]);
    expect(heads[0].querySelector(".sr-only").textContent).toBe("Row");
    expect(heads.slice(1).map((h) => h.textContent)).toEqual(["1 Can", "2 you", "3 can", "4 the", "5 can"]);
    expect([...table.querySelectorAll("tbody th")].map((h) => h.getAttribute("scope"))).toEqual(["row", "row"]);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the marked cell is the chosen tag of the picked word, marked by the word Marked as well as its outline", () => {
    const { container } = render(<Intuition131 values={values} />);
    const marked = container.querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].parentElement.querySelector("th").textContent).toBe("Chosen tag");
    expect(marked[0].querySelector(".matrix-mark").textContent).toBe("Marked");
    expect(marked[0].textContent).toContain("VB");
  });

  it("the chips name each candidate with a word and a state, never colour alone", () => {
    render(<Intuition131 values={values} />);
    const list = screen.getByRole("list", { name: "Candidate tags of can" });
    const items = within(list).getAllByRole("listitem").map((li) => li.textContent);
    expect(items[0]).toMatch(/^MD\s*modal: not chosen$/);
    expect(items[1]).toMatch(/^VB\s*verb: chosen$/);
    expect(items[2]).toMatch(/^NN\s*noun: not chosen$/);
  });

  it("the matrix scroller is not a tab stop while it fits", () => {
    const { container } = render(<Intuition131 values={values} />);
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("while the matrix overflows it is a named, focusable group", () => {
    sizes.scrollWidth = 600;
    const { container } = render(<Intuition131 values={values} />);
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Candidate tags and chosen tag for each word (scrolls sideways)");
  });
});

describe("See figure through SeeIt: five steps, two lanes into one joint box", () => {
  const LABEL = "Part-of-speech tagging: step by step";
  const seeRender = () => render(<SeeIt steps={subject.seeIt.steps} Figure={See131} values={values} label={LABEL} />);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const box = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label);
  const lines = (label) => [...box(label).querySelectorAll(".flow-line")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")].map((el) => el.textContent);
  const strip = () => document.querySelector('[aria-label="Data at this step"]').textContent;
  const LIT = [["A: fish", "B: fish"], ["A: they", "B: they"], ["A: can", "B: can"], ["A: fish", "B: fish"], ["Joint probability"]];
  const next = async (user, n) => {
    for (let i = 0; i < n; i += 1) await user.click(screen.getByRole("button", { name: "Next" }));
  };

  it("renders step 1 with no console errors and the first caption filled", () => {
    const log = quietConsole();
    seeRender();
    const { errors, warnings } = log();
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
    expect(screen.getByText(/Write the two readings of they can fish: PRP, VB, VB and PRP, VB, NN/)).toBeInTheDocument();
  });

  it("draws two lanes of three word boxes, A on top and B below, and one joint box to their right", () => {
    // Flat layout needs a column wider than the diagram: at 300 px it wraps into bands (flowWrap tests).
    sizes.clientWidth = 1200;
    seeRender();
    expect(labels()).toEqual(["A: they", "A: can", "A: fish", "B: they", "B: can", "B: fish", "Joint probability"]);
    const pos = Object.fromEntries([...document.querySelectorAll(".react-flow__node")].map((n) => [n.querySelector(".flow-label").textContent, /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform).slice(1).map(Number)]));
    expect(pos["A: they"][1]).toBeLessThan(pos["B: they"][1]);
    expect(pos["A: can"][0]).toBe(pos["B: can"][0]);
    expect(pos["Joint probability"][0]).toBeGreaterThan(pos["A: fish"][0]);
    // Joint box sits between the lanes: below the top of lane A and above the bottom of lane B.
    expect(pos["Joint probability"][1]).toBeGreaterThan(pos["A: they"][1]);
    expect(pos["Joint probability"][1]).toBeLessThan(pos["B: they"][1]);
  });

  it("each lane is a named frame in the screen-reader list, with its tags", () => {
    seeRender();
    const items = within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toContain("Reading A: PRP, VB, VB: A: they, A: can, A: fish");
    expect(items).toContain("Reading B: PRP, VB, NN: B: they, B: can, B: fish");
    expect(items).toContain("A: fish to Joint probability: 0.0294");
    expect(items).toContain("B: fish to Joint probability: 0.0252");
  });

  it("the active boxes follow the steps: the two fish boxes, word 1, word 2, word 3, then the joint box", async () => {
    const user = userEvent.setup();
    seeRender();
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current(), `step ${i}`).toEqual(LIT[i]);
      if (i < 4) await next(user, 1);
    }
  });

  it("a word box prints its move, its emission and the running product only once reached; both readings share words 1 and 2", async () => {
    const user = userEvent.setup();
    seeRender();
    expect(lines("A: they")).toEqual([]);
    await next(user, 1);
    expect(lines("A: they")).toEqual(["π(PRP) = 0.6", "b(they | PRP) = 1", "so far 0.6"]);
    expect(lines("B: they")).toEqual(lines("A: they"));
    expect(lines("A: can")).toEqual([]);
    await next(user, 1);
    expect(lines("A: can")).toEqual(["a(PRP → VB) = 0.7", "b(can | VB) = 0.4", "so far 0.168"]);
    expect(lines("B: can")).toEqual(lines("A: can"));
  });

  it("word 3 differs: reading A multiplies by 0.5 and 0.35, reading B by 0.3 and 0.5", async () => {
    const user = userEvent.setup();
    seeRender();
    await next(user, 3);
    expect(lines("A: fish")).toEqual(["a(VB → VB) = 0.5", "b(fish | VB) = 0.35", "so far 0.0294"]);
    expect(lines("B: fish")).toEqual(["a(VB → NN) = 0.3", "b(fish | NN) = 0.5", "so far 0.0252"]);
  });

  it("the packets carry the running product from box to box and the two products into the joint box", () => {
    seeRender();
    expect(packets()).toEqual(["so far 0.6", "so far 0.168", "so far 0.6", "so far 0.168", "0.0294", "0.0252"]);
  });

  it("the joint box lists both products and marks the larger one with a word as well as an outline", async () => {
    const user = userEvent.setup();
    seeRender();
    await next(user, 4);
    expect(box("Joint probability").textContent).toContain("Joint probability by reading, 2 by 2. row 1: A, 0.0294. row 2: B, 0.0252. marked: row 1");
    expect(box("Joint probability").querySelector(".flow-sub").textContent).toBe("reading A wins");
    expect(box("Joint probability").querySelector(".flow-cell[data-hi]").textContent).toBe("A");
    expect(strip()).toContain("reading A wins with");
    expect(strip()).toContain("0.0294");
  });

  it("the data strip shows what goes into the step and what comes out", async () => {
    const user = userEvent.setup();
    seeRender();
    expect(strip()).toContain("PRP, VB, VB");
    expect(strip()).toContain("PRP, VB, NN");
    await next(user, 1);
    expect(strip()).toContain("π(PRP) = 0.6");
    expect(strip()).toContain("so far (both readings) = 0.6");
    await next(user, 2);
    expect(strip()).toContain("A: a(VB → VB) = 0.5");
    expect(strip()).toContain("B: b(fish | NN) = 0.5");
    expect(strip()).toContain("reading A = 0.0294");
    expect(strip()).toContain("reading B = 0.0252");
  });

  it("the final caption names reading A and fish as a verb", async () => {
    const user = userEvent.setup();
    seeRender();
    await next(user, 4);
    expect(screen.getByText(/The larger product wins: reading A with 0.0294, so fish is tagged as a verb\./)).toBeInTheDocument();
  });

  it("changing the bound lanes changes the boxes and the joint box", () => {
    const changed = {
      ...values,
      winnerIdx: 1,
      s: { ...values.s, winner: "B", winnerProduct: values.s.nounProduct, lane: values.s.lane.map((l) => l.map((x) => ({ ...x, running: `${x.running}1` }))) },
    };
    render(<See131 step={4} values={changed} animate={false} />);
    expect(lines("A: fish")).toEqual(["a(VB → VB) = 0.5", "b(fish | VB) = 0.35", "so far 0.02941"]);
    expect(box("Joint probability").querySelector(".flow-sub").textContent).toBe("reading B wins");
    expect(box("Joint probability").querySelector(".flow-cell[data-hi]").textContent).toBe("B");
  });

  it("Back is aria-disabled on the first step and Next on the last; focus can stay on either button", async () => {
    const user = userEvent.setup();
    seeRender();
    const back = screen.getByRole("button", { name: "Back" });
    const nextBtn = screen.getByRole("button", { name: "Next" });
    expect(back).toHaveAttribute("aria-disabled", "true");
    await user.click(back);
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    for (let i = 0; i < 4; i += 1) await user.click(nextBtn);
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
    expect(nextBtn).toHaveAttribute("aria-disabled", "true");
  });

  it("the arrow keys step the figure from the Next button (focus stays on the control)", async () => {
    const user = userEvent.setup();
    seeRender();
    screen.getByRole("button", { name: "Next" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
  });

  it("the caption is a polite live region that updates with each step", async () => {
    const user = userEvent.setup();
    const { container } = seeRender();
    const caption = container.querySelector(".seeit-caption");
    expect(caption).toHaveAttribute("aria-live", "polite");
    const first = caption.textContent;
    await next(user, 1);
    expect(caption.textContent).not.toBe(first);
    expect(caption.textContent).toContain("Word 1 is the same in both: start 0.6 × emission 1 = 0.6.");
  });

  it("a forward step draws the moving dot; animate=false and reduced motion do not", () => {
    // Straight edges: a flat layout needs a column wider than the diagram (at 300 px the wrapped edges are curves).
    sizes.clientWidth = 1200;
    const dots = () => document.querySelectorAll(".flow-dot");
    const { rerender } = render(<See131 step={1} values={values} animate />);
    rerender(<See131 step={2} values={values} animate />);
    expect(dots()).toHaveLength(2);
    for (const d of dots()) expect(d.className).toBe("flow-dot flow-dot-move");
    rerender(<See131 step={3} values={values} animate={false} />);
    for (const d of dots()) expect(d.className).toBe("flow-dot");
  });

  it("reduced motion renders the same figure without error", () => {
    setMedia(OS_QUERY, true);
    const log = quietConsole();
    seeRender();
    expect(log().errors).toEqual([]);
    expect(labels()).toHaveLength(7);
  });

  it("the diagram scroller is a focusable, named group only while it overflows", () => {
    const { container } = seeRender();
    expect(container.querySelector(".flow-scroll")).not.toHaveAttribute("tabindex");
    cleanup();
    sizes.scrollWidth = 1200;
    const over = seeRender();
    expect(over.container.querySelector(".flow-scroll")).toHaveAttribute("tabindex", "0");
    expect(over.container.querySelector(".flow-scroll")).toHaveAttribute("role", "group");
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: every word shows real counts and tags, and no control name speaks MathML", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition131 values={values} />);
    for (const label of ["1 Can", "2 you", "3 can", "4 the", "5 can"]) {
      await user.click(radio(label));
      expect(numberProblems(container), label).toEqual([]);
      expect(liveText(), label).toMatch(/^Word \d, \S+: \d candidate tags?, /);
      expect(badNames(container), label).toEqual([]);
    }
  });

  it("See: every product and factor is a real number, at every step", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See131 step={s} values={values} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      for (const line of container.querySelectorAll(".flow-line")) {
        expect(line.textContent, `step ${s}`).toMatch(/^(so far \d(\.\d+)?(e-\d+)?|[πab]\(.+\) = \d(\.\d+)?(e-\d+)?)$/);
      }
      for (const p of container.querySelectorAll(".flow-packet")) expect(p.textContent, `step ${s}`).toMatch(/\d/);
      if (s === 4) {
        const cells = [...container.querySelectorAll(".flow-cell")].map((c) => c.textContent);
        expect(cells).toEqual(["A", "0.0294", "B", "0.0252"]);
      }
      unmount();
    }
  });
});
