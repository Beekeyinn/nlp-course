// 4.2.1 figures, real components: Intuition (radio picker, live summary), See (five-stage Flow in SeeIt).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u4/text/u4-2-1.js";
import { bind } from "../../subjects/u4-2-1.js";
import Intuition421 from "./u4-2-1-intuition.jsx";
import See421 from "./u4-2-1-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const radio = (n) => screen.getByRole("radio", { name: `Token ${n}` });
const weightTexts = () => [...document.querySelectorAll(".u421-val")].map((el) => el.textContent);
const scoreTexts = () => [...document.querySelectorAll(".u421-score")].map((el) => el.textContent);
const outText = () => document.querySelector(".u421-out").textContent;
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;

describe("Intuition figure: token picker", () => {
  it("the picker is a fieldset group named by its legend, with a radio for each token; token 2 is selected by default", () => {
    render(<Intuition421 values={values} />);
    const picker = screen.getByRole("group", { name: "Token that asks" });
    expect(within(picker).getAllByRole("radio")).toHaveLength(2);
    expect(radio(1)).not.toBeChecked();
    expect(radio(2)).toBeChecked();
  });

  it("the figure is a labelled group, not an image", () => {
    const { container } = render(<Intuition421 values={values} />);
    expect(screen.getByRole("group", { name: "Which tokens a token listens to" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it("token 2 prints its query, each key's score, weight and value, and the new vector as text", () => {
    render(<Intuition421 values={values} />);
    expect(document.querySelector(".u421-line").textContent).toContain("Query of token 2: [1, 2]");
    expect(scoreTexts()).toEqual(["score 1", "score 3"]);
    expect(weightTexts()).toEqual(["0.1956", "0.8044"]);
    expect(document.querySelectorAll(".u421-key")[1].textContent).toContain("Key of token 2 (itself): [1, 1]");
    expect(outText()).toContain("New vector for token 2");
    expect(outText()).toContain("[1.8044, 0.8044]");
  });

  it("clicking Token 1 updates the printed numbers and the new vector at once", async () => {
    const user = userEvent.setup();
    render(<Intuition421 values={values} />);
    await user.click(radio(1));
    expect(radio(1)).toBeChecked();
    expect(weightTexts()).toEqual(["0.3302", "0.6698"]);
    expect(scoreTexts()).toEqual(["score 1", "score 2"]);
    expect(outText()).toContain("[1.6698, 0.6698]");
  });

  it("the arrow keys move the choice across the radio group and update the figure", async () => {
    const user = userEvent.setup();
    render(<Intuition421 values={values} />);
    radio(2).focus();
    await user.keyboard("{ArrowLeft}");
    expect(radio(1)).toBeChecked();
    expect(weightTexts()).toEqual(["0.3302", "0.6698"]);
    await user.keyboard("{ArrowRight}");
    expect(radio(2)).toBeChecked();
    expect(weightTexts()).toEqual(["0.1956", "0.8044"]);
  });

  it("the polite live summary names the query, both weights and the new vector for token 2", () => {
    render(<Intuition421 values={values} />);
    expect(liveText()).toBe(
      "Token 2 asks with the query [1, 2]. Weight 0.1956 on token 1. Weight 0.8044 on token 2. Its new vector is [1.8044, 0.8044].",
    );
  });

  it("the live summary changes with the radio", async () => {
    const user = userEvent.setup();
    render(<Intuition421 values={values} />);
    await user.click(radio(1));
    expect(liveText()).toBe(
      "Token 1 asks with the query [1, 1]. Weight 0.3302 on token 1. Weight 0.6698 on token 2. Its new vector is [1.6698, 0.6698].",
    );
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Project", "Compare", "Scale", "Normalise", "Blend"];
  const PACKETS = ["q₂ = [1, 2]", "S₂ = [1, 3]", "scaled [0.7071, 2.1213]", "A₂ = [0.1956, 0.8044]"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const boxes = () => [...document.querySelectorAll(".flow-box")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => boxes().map((b) => b.querySelector(".flow-sub").textContent);
  // Edge i feeds box i + 1. Read by data-edge: lit edges paint last, so DOM position is not edge order.
  const EDGE_IDS = ["e0", "e1", "e2", "e3"];
  const activeEdges = () => [...document.querySelectorAll(".flow-edge[data-active]")].map((el) => EDGE_IDS.indexOf(el.dataset.edge));
  const activePackets = () => packets().flatMap((el, i) => (el.hasAttribute("data-active") ? [i] : []));
  const FLOW = () => screen.getByRole("group", { name: "Self-attention, five stages (boxes show the result for token 2)" });

  it("draws the five stages left to right, the four packet labels, and the flow's accessible name", () => {
    render(<See421 step={0} values={values} animate={false} />);
    expect(FLOW()).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    // xyflow translate(x, y): x strictly increasing, >= 0.
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
  });

  it("the hidden list names each arrow's two boxes and its packet", () => {
    render(<See421 step={0} values={values} animate={false} />);
    expect([...document.querySelectorAll("ul.sr-only li")].map((li) => li.textContent)).toEqual([
      "Project to Compare: q₂ = [1, 2]",
      "Compare to Scale: S₂ = [1, 3]",
      "Scale to Normalise: scaled [0.7071, 2.1213]",
      "Normalise to Blend: A₂ = [0.1956, 0.8044]",
    ]);
  });

  it("marks the current box with aria-current=step, and lights only the arrow into it and its packet", () => {
    const expected = [
      { box: "Project", edges: [] },
      { box: "Compare", edges: [0] },
      { box: "Scale", edges: [1] },
      { box: "Normalise", edges: [2] },
      { box: "Blend", edges: [3] },
    ];
    const { rerender } = render(<See421 step={0} values={values} animate={false} />);
    for (let step = 0; step < 5; step += 1) {
      rerender(<See421 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([expected[step].box]);
      expect(activeEdges(), `step ${step} edges`).toEqual(expected[step].edges);
      expect(activePackets(), `step ${step} packets`).toEqual(expected[step].edges);
    }
  });

  it("no arrow dot at step 0, one dot from step 1 on", () => {
    const { rerender } = render(<See421 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<See421 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });

  it("a box shows its operation until its step, then its live result for token 2", () => {
    const { rerender } = render(<See421 step={0} values={values} animate={false} />);
    expect(subs()).toEqual(["q₂ = [1, 2]", "Q·Kᵀ", "÷ √dₖ", "row softmax", "A·V"]);
    rerender(<See421 step={1} values={values} animate={false} />);
    expect(subs()).toEqual(["q₂ = [1, 2]", "row 2: [1, 3]", "÷ √dₖ", "row softmax", "A·V"]);
    rerender(<See421 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(["q₂ = [1, 2]", "row 2: [1, 3]", "row 2: [0.7071, 2.1213]", "row 2: [0.1956, 0.8044]", "row 2: [1.8044, 0.8044]"]);
  });

  it("each box's dialog shows its full matrices from m.*", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const want = {
      Project: ["[[1, 1], [1, 2]]", "[[1, 0], [1, 1]]", "[[1, 0], [2, 1]]"],
      Compare: ["[[1, 2], [1, 3]]"],
      Scale: ["[[0.7071, 1.4142], [0.7071, 2.1213]]", "1.4142"],
      Normalise: ["[[0.3302, 0.6698], [0.1956, 0.8044]]", "The rows add up to 1.0000 and 1.0000."],
      Blend: ["[[1.6698, 0.6698], [1.8044, 0.8044]]", "Output Z: n × dᵥ, one new vector per token."],
    };
    render(<See421 step={4} values={values} animate={false} />);
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name}\\b`) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("opening a box shows a dialog; Escape closes it and returns focus to the box", async () => {
    // jsdom skips figures.css (.flow-box pointer-events).
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See421 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Compare/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Compare" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("SeeIt walks the five captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See421} values={values} label="Self-attention: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toContain("[[1, 1], [1, 2]]");
    expect(captions[1]).toContain("[[1, 2], [1, 3]]");
    expect(captions[2]).toContain("1.4142");
    expect(captions[2]).toContain("[[0.7071, 1.4142], [0.7071, 2.1213]]");
    expect(captions[3]).toContain("[[0.3302, 0.6698], [0.1956, 0.8044]]");
    expect(captions[4]).toContain("[[1.6698, 0.6698], [1.8044, 0.8044]]");
  });
});

describe("R49 score line CSS", () => {
  const css = readFileSync(join(process.cwd(), "app/src/figures/u4/u4-2-1-intuition.css"), "utf8");
  const rule = /\.u421-score\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("the score label takes a full row: flex-basis 100%, and no margin-left: auto", () => {
    expect(rule).toMatch(/flex-basis:\s*100%/);
    expect(rule).not.toMatch(/margin-left:\s*auto/);
  });
});

// Text of a cell without its mark tags ("reading", "most", "blocked", "Marked"); a real number, or an empty corner.
const cellText = (td) =>
  [...td.childNodes]
    .filter((n) => !(n.nodeType === 1 && (/-mark$|^sr-only$/.test(n.className) || n.classList.contains("sr-only"))))
    .map((n) => n.textContent)
    .join("")
    .replace(/^Marked /, "")
    .trim();
const CELL = /^(−∞|-?\d+(\.\d+)?|\[-?\d+(\.\d+)?(, -?\d+(\.\d+)?)*\])?$/; // number, a blocked key's minus infinity, a row printed as a list, or an empty corner

describe("printed numbers and names", () => {
  it("Intuition: every printed number is real at the start and after each control change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition421 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, { numeric: ".u421-val" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const radio of screen.getAllByRole("radio")) {
      await user.click(radio);
      check(radio.closest("label").textContent);
    }
    for (const s of container.querySelectorAll(".u421-score")) expect(s.textContent).toMatch(/^score -?\d+(\.\d+)?$/);
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See421 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), `step ${s}`).toMatch(CELL);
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

describe("order part: swap two tokens, the output rows swap with them", () => {
  const box = () => screen.getByRole("checkbox", { name: "Swap tokens 1 and 2" });
  const table = () => screen.getByRole("table", { name: "Input rows and output rows by position" });
  const body = () => within(table()).getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell").map((c) => c.textContent));
  const live = () => document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')[1].textContent;

  it("starts in the original order: token 1 first with [1, 0] in and [1.6698, 0.6698] out", () => {
    render(<Intuition421 values={values} />);
    expect(screen.getByRole("group", { name: "Swapping two tokens" })).toBeInTheDocument();
    expect(box()).not.toBeChecked();
    expect(body()).toEqual([
      ["Token 1", "[1, 0]", "[1.6698, 0.6698]"],
      ["Token 2", "[1, 1]", "[1.8044, 0.8044]"],
    ]);
  });

  it("ticking the box swaps the input rows and the output rows together, with the same numbers", async () => {
    const user = userEvent.setup();
    render(<Intuition421 values={values} />);
    await user.click(box());
    expect(body()).toEqual([
      ["Token 2", "[1, 1]", "[1.8044, 0.8044]"],
      ["Token 1", "[1, 0]", "[1.6698, 0.6698]"],
    ]);
    expect(document.querySelector(".u421o-line").textContent).toContain("[1.6698, 0.6698] at position 2");
    expect(live()).toBe("Tokens swapped. Token 1 gets the output [1.6698, 0.6698] at position 2.");
    await user.click(box());
    expect(live()).toBe("Original order. Token 1 gets the output [1.6698, 0.6698] at position 1.");
  });

  it("is a real table with a caption, column headers and position row headers", () => {
    render(<Intuition421 values={values} />);
    expect(within(table()).getAllByRole("columnheader").map((h) => h.textContent.trim())).toEqual(["Position", "Token", "Input row", "Output row"]);
    expect(within(table()).getAllByRole("rowheader").map((h) => h.textContent)).toEqual(["Position 1", "Position 2"]);
  });

  it("prints only real numbers and plain names in both orders", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition421 values={values} />);
    for (let k = 0; k < 2; k += 1) {
      expect(numberProblems(container), `pass ${k}`).toEqual([]);
      expect(plainText(container), `pass ${k}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `pass ${k}`).toEqual([]);
      await user.click(box());
    }
  });
});
