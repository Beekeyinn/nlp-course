// 6.2.1 figures, real components: Intuition (chunk picker and cell probe, live summaries), See (six-stage Flow in SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u6/text/u6-2-1.js";
import { bind } from "../../subjects/u6-2-1.js";
import Intuition621 from "./u6-2-1-intuition.jsx";
import See621 from "./u6-2-1-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const chunk = (n) => screen.getByRole("radio", { name: `Chunk ${n}` });
const cells = (n) => screen.getByRole("radio", { name: `${n} ${n === 1 ? "cell" : "cells"}` });
const vals = () => [...document.querySelectorAll(".u621-val")].map((el) => el.textContent);
const fills = () => [...document.querySelectorAll(".u621-meter .u621-fill")].map((el) => Number(el.getAttribute("width")));
const lines = () => [...document.querySelectorAll(".u621-line")].map((el) => el.textContent);
const outText = () => document.querySelector(".u621-out").textContent;
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);

describe("Intuition figure: chunk picker", () => {
  it("the chunk picker is a fieldset group named by its legend, with a radio for each chunk; chunk 1 is selected by default", () => {
    render(<Intuition621 values={values} />);
    const picker = screen.getByRole("group", { name: "Score a chunk against the query" });
    expect(within(picker).getAllByRole("radio")).toHaveLength(3);
    expect(chunk(1)).toBeChecked();
    expect(chunk(2)).not.toBeChecked();
  });

  it("chunk 1 prints the query, the chunk, the dot product 3, both lengths, the cosine 0.9487 and rank 1 of 3", () => {
    render(<Intuition621 values={values} />);
    expect(lines()[0]).toBe("Query [1, 1] against chunk 1 [2, 1]");
    expect(lines()[1]).toBe("Dot product 3. Lengths 1.4142 and 2.2361.");
    expect(vals()[0]).toBe("0.9487");
    expect(outText()).toBe("Rank 1 of 3 by cosine.");
  });

  it("chunk 2 prints dot product 3 and cosine 0.7071 at rank 2; chunk 3 prints dot product 0, cosine 0 at rank 3", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    await user.click(chunk(2));
    expect(lines()[1]).toBe("Dot product 3. Lengths 1.4142 and 3.");
    expect(vals()[0]).toBe("0.7071");
    expect(outText()).toBe("Rank 2 of 3 by cosine.");
    await user.click(chunk(3));
    expect(lines()[0]).toBe("Query [1, 1] against chunk 3 [-1, 1]");
    expect(lines()[1]).toBe("Dot product 0. Lengths 1.4142 and 1.4142.");
    expect(vals()[0]).toBe("0");
    expect(outText()).toBe("Rank 3 of 3 by cosine.");
  });

  it("the cosine bar is drawn to the cosine: 94.87 for chunk 1 and an empty bar for the zero cosine of chunk 3", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    expect(fills()[0]).toBeCloseTo(94.87, 1);
    await user.click(chunk(3));
    expect(fills()[0]).toBe(0);
  });

  it("the arrow keys move the chunk choice across the radio group and update every printed number", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    chunk(1).focus();
    await user.keyboard("{ArrowRight}");
    expect(chunk(2)).toBeChecked();
    expect(vals()[0]).toBe("0.7071");
    await user.keyboard("{ArrowLeft}");
    expect(chunk(1)).toBeChecked();
    expect(vals()[0]).toBe("0.9487");
  });

  it("the polite live summary names the dot product, the cosine and the rank of the chunk", () => {
    render(<Intuition621 values={values} />);
    expect(lives()[0]).toBe("Chunk 1: dot product 3, cosine 0.9487, rank 1 of 3.");
  });

  it("the live summary changes with the chunk", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    await user.click(chunk(2));
    expect(lives()[0]).toBe("Chunk 2: dot product 3, cosine 0.7071, rank 2 of 3.");
  });
});

describe("Intuition figure: cell probe", () => {
  it("the probe is a group named by its legend with six radios, one cell selected by default", () => {
    render(<Intuition621 values={values} />);
    const probe = screen.getByRole("group", { name: "Probe fewer or more cells" });
    expect(within(probe).getAllByRole("radio")).toHaveLength(6);
    expect(cells(1)).toBeChecked();
  });

  it("one cell prints 9 of 60 points scanned and recall 0.6 (3 of 5 true neighbours)", () => {
    render(<Intuition621 values={values} />);
    expect(vals()[1]).toBe("9 of 60 points");
    expect(vals()[2]).toBe("0.6000 (3 of 5 true neighbours)");
    expect(fills()[1]).toBeCloseTo(15, 6);
    expect(fills()[2]).toBeCloseTo(60, 6);
  });

  it("two cells print 20 of 60 points and recall 1 (5 of 5 true neighbours); six cells scan every point", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    await user.click(cells(2));
    expect(vals()[1]).toBe("20 of 60 points");
    expect(vals()[2]).toBe("1 (5 of 5 true neighbours)");
    await user.click(cells(6));
    expect(vals()[1]).toBe("60 of 60 points");
    expect(vals()[2]).toBe("1 (5 of 5 true neighbours)");
    expect(fills()[1]).toBeCloseTo(100, 6);
  });

  it("the arrow keys move the cell choice and the printed scan and recall follow", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    cells(1).focus();
    await user.keyboard("{ArrowRight}");
    expect(cells(2)).toBeChecked();
    expect(vals()[1]).toBe("20 of 60 points");
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(cells(6)).toBeChecked();
  });

  it("the polite live summary names the cells, the scan and the recall", () => {
    render(<Intuition621 values={values} />);
    expect(lives()[1]).toBe("Probing 1 of 6 cells scans 9 of 60 points and finds 3 of 5 true neighbours, recall 0.6000.");
  });

  it("the probe's live summary changes with the choice", async () => {
    const user = userEvent.setup();
    render(<Intuition621 values={values} />);
    await user.click(cells(2));
    expect(lives()[1]).toBe("Probing 2 of 6 cells scans 20 of 60 points and finds 5 of 5 true neighbours, recall 1.");
  });
});

describe("See figure: six-stage Flow", () => {
  const STAGES = ["Embed", "Dot product", "Lengths", "Cosine", "Top-k", "Index"];
  const PACKETS = ["q, c1, c2, c3", "dots 3, 3, 0", "lengths 2.2361, 3, 1.4142", "cosines [0.9487, 0.7071, 0]", "top-2 ids 1, 2"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const boxes = () => [...document.querySelectorAll(".flow-box")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => boxes().map((b) => b.querySelector(".flow-sub").textContent);
  // Edge i feeds box i + 1. Read by data-edge: lit edges paint last, so DOM position is not edge order.
  const EDGE_IDS = ["e0", "e1", "e2", "e3", "e4"];
  const activeEdges = () => [...document.querySelectorAll(".flow-edge[data-active]")].map((el) => EDGE_IDS.indexOf(el.dataset.edge));
  const activePackets = () => packets().flatMap((el, i) => (el.hasAttribute("data-active") ? [i] : []));
  const FLOW = () => screen.getByRole("group", { name: /Semantic search on the worked example, six stages/ });

  it("draws the six stages left to right, the five packet labels, and the flow's accessible name", () => {
    render(<See621 step={0} values={values} animate={false} />);
    expect(FLOW()).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(6);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(6);
  });

  it("the hidden list names each arrow's two boxes and its packet", () => {
    render(<See621 step={0} values={values} animate={false} />);
    expect([...document.querySelectorAll("ul.sr-only li")].map((li) => li.textContent)).toEqual([
      "Embed to Dot product: q, c1, c2, c3",
      "Dot product to Lengths: dots 3, 3, 0",
      "Lengths to Cosine: lengths 2.2361, 3, 1.4142",
      "Cosine to Top-k: cosines [0.9487, 0.7071, 0]",
      "Top-k to Index: top-2 ids 1, 2",
    ]);
  });

  it("marks the current box with aria-current=step, and lights only the arrow into it and its packet", () => {
    const { rerender } = render(<See621 step={0} values={values} animate={false} />);
    for (let step = 0; step < 6; step += 1) {
      rerender(<See621 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      const edges = step === 0 ? [] : [step - 1];
      expect(activeEdges(), `step ${step} edges`).toEqual(edges);
      expect(activePackets(), `step ${step} packets`).toEqual(edges);
    }
  });

  it("a box shows its operation until its step, then its live result for token 1 (the query)", () => {
    const { rerender } = render(<See621 step={0} values={values} animate={false} />);
    expect(subs()).toEqual(["q = [1, 1]", "q · c", "|q|, |c|", "dot ÷ lengths", "sort, keep k", "probe a few cells"]);
    rerender(<See621 step={1} values={values} animate={false} />);
    expect(subs()[0]).toBe("q = [1, 1]");
    expect(subs()[1]).toBe("3, 3, 0");
    expect(subs()[2]).toBe("|q|, |c|");
    rerender(<See621 step={5} values={values} animate={false} />);
    expect(subs()[4]).toBe("chunk 1, chunk 2");
    expect(subs()[5]).toBe("50,100 of 1,000,000");
  });

  it("each box's dialog shows its own maths: the lengths, the cosines and the index count", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const want = {
      Embed: ["q = [1, 1]", "c1 = [2, 1]", "c3 = [-1, 1]"],
      "Dot product": ["q·c1 = 3", "Multiply matching numbers, then add."],
      Lengths: ["|q| = 1.4142", "|c1| = 2.2361", "|c3| = 1.4142"],
      Cosine: ["cos(q, c1) = 0.9487", "cos(q, c3) = 0", "Same direction scores 1; a right angle scores 0."],
      "Top-k": ["Sorted by cosine, highest first.", "Top-2: chunk 1 then chunk 2."],
      Index: ["Exact: 1,000,000 × 384 = 384,000,000 multiplications.", "IVF: 5 × 10,000 + 100 = 50,100 comparisons.", "About 20 times fewer."],
    };
    render(<See621 step={5} values={values} animate={false} />);
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("opening a box shows a dialog; Escape closes it and returns focus to the box", async () => {
    // jsdom skips figures.css (.flow-box pointer-events).
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See621 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Dot product/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Dot product" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("SeeIt walks the six captions, filled with the worked numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See621} values={values} label="Semantic search: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toContain("q = [1, 1]");
    expect(captions[0]).toContain("[-1, 1]");
    expect(captions[1]).toContain("3, 3 and 0");
    expect(captions[2]).toContain("1.4142");
    expect(captions[2]).toContain("2.2361, 3 and 1.4142");
    expect(captions[3]).toContain("[0.9487, 0.7071, 0]");
    expect(captions[4]).toContain("chunk 1, then chunk 2");
    expect(captions[5]).toContain("50,100 of 1,000,000");
    expect(captions[5]).toContain("about 20 times fewer");
  });

  it("animate=false shows the end state at the last step with no pending motion", () => {
    render(<See621 step={5} values={values} animate={false} />);
    expect(current()).toEqual(["Index"]);
    expect(activeEdges()).toEqual([4]);
  });
});

describe("printed numbers and names", () => {
  it("Intuition: every printed number is real at the start and after each control change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition621 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(vals()[0], where).toMatch(/^-?\d+(\.\d{4})?$/);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const radio of [...screen.getAllByRole("radio")]) {
      await user.click(radio);
      check(radio.closest("label").textContent);
    }
  });

  it("See: every box line, packet, subtitle and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See621 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      if (s === last) {
        for (const box of container.querySelectorAll(".flow-box")) {
          await user.click(box);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog), `dialog ${box.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${box.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });
});
