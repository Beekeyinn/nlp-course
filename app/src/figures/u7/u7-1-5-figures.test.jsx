// 7.1.5 figures, real components: Intuition (slot grid, value bars), See (six-stage StageFlow in SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u7/text/u7-1-5.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-1-5.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition715 from "./u7-1-5-intuition.jsx";
import See715 from "./u7-1-5-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const box = (name) => screen.getByRole("checkbox", { name });
const barTexts = () => [...document.querySelectorAll(".vbars-val")].map((el) => el.textContent);
const fillScale = (i) => Number(/scaleX\(([^)]+)\)/.exec(document.querySelectorAll(".vbars-fill")[i].style.transform)[1]);
const checkedCount = () => screen.getAllByRole("checkbox").filter((c) => c.checked).length;
const snapshot = () => barTexts().join("|") + "|" + lives().join("|");

describe("Intuition: slot grid and value bars", () => {
  it("starts on the worked grid: 9 of 12 slots right, slot accuracy 0.75; 2 of 4 turns, joint goal 0.5", () => {
    render(<Intuition715 values={values} />);
    expect(checkedCount()).toBe(9);
    expect(barTexts()).toEqual(["9 / 12 = 0.75", "2 / 4 = 0.5"]);
    expect(lives()[0]).toBe("Slot accuracy 9 of 12, 0.75. Joint goal accuracy 2 of 4 turns, 0.5.");
  });

  it("the grid is 4 turns by 3 slots, and the rows say which turns are full", () => {
    const { container } = render(<Intuition715 values={values} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(12);
    const rows = [...container.querySelectorAll("tbody tr")];
    expect(rows.map((r) => r.querySelector("th").textContent)).toEqual(["Turn 1", "Turn 2", "Turn 3", "Turn 4"]);
    expect(rows.map((r) => r.className)).toEqual(["u715-yes", "u715-yes", "u715-no", "u715-no"]);
    expect(rows.map((r) => r.querySelector("td:last-child").textContent)).toEqual(["yes", "yes", "no", "no"]);
  });

  it("the bars are drawn to the share of the value: slot 0.75 and joint 0.5", () => {
    render(<Intuition715 values={values} />);
    expect(fillScale(0)).toBeCloseTo(0.75, 9);
    expect(fillScale(1)).toBeCloseTo(0.5, 9);
  });

  it("ticking turn 4 food makes it right: 10 of 12, 0.8333; joint stays 2 of 4", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    await user.click(box("food, turn 4"));
    expect(lives()[0]).toBe("Turn 4, food is now right. Slot accuracy 10 of 12, 0.8333. Joint goal accuracy 2 of 4 turns, 0.5.");
    expect(barTexts()).toEqual(["10 / 12 = 0.8333", "2 / 4 = 0.5"]);
    expect(fillScale(0)).toBeCloseTo(10 / 12, 9);
  });

  it("clearing turn 1 price drops turn 1 out of the full turns: 8 of 12, joint 1 of 4 turns", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    await user.click(box("price, turn 1"));
    expect(lives()[0]).toBe("Turn 1, price is now wrong. Slot accuracy 8 of 12, 0.6667. Joint goal accuracy 1 of 4 turns, 0.25.");
    expect(barTexts()).toEqual(["8 / 12 = 0.6667", "1 / 4 = 0.25"]);
  });

  it("making turn 3 full lifts the joint goal to 3 of 4 turns, 0.75", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    await user.click(box("area, turn 3"));
    expect(barTexts()).toEqual(["10 / 12 = 0.8333", "3 / 4 = 0.75"]);
    expect(fillScale(1)).toBeCloseTo(0.75, 9);
  });

  it("reset restores the worked grid and says so", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    // Two clears in the same turn: the count drops (9 to 7), so a reset that keeps the edited grid is caught.
    await user.click(box("price, turn 1"));
    await user.click(box("food, turn 1"));
    expect(checkedCount()).toBe(7);
    await user.click(screen.getByRole("button", { name: "Reset to the worked grid" }));
    expect(checkedCount()).toBe(9);
    expect(barTexts()).toEqual(["9 / 12 = 0.75", "2 / 4 = 0.5"]);
    expect(lives()[0]).toBe("Grid reset. Slot accuracy 9 of 12, 0.75. Joint goal accuracy 2 of 4 turns, 0.5.");
  });

  it("every checkbox changes a printed value", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    for (const c of screen.getAllByRole("checkbox")) {
      const before = snapshot();
      await user.click(c);
      expect(snapshot(), c.closest("label").textContent).not.toBe(before);
    }
  });

  it("the value bars speak each value once, with its word", () => {
    const { container } = render(<Intuition715 values={values} />);
    const dd = [...container.querySelectorAll(".sr-only dd")].map((d) => d.textContent);
    expect(dd).toEqual(["9 / 12 = 0.75", "2 / 4 = 0.5"]);
  });
});

describe("printed numbers and names", () => {
  it("Intuition prints real numbers and plain names at the start and after each control", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition715 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const c of screen.getAllByRole("checkbox")) {
      await user.click(c);
      check(c.closest("label").textContent);
    }
    await user.click(screen.getByRole("button", { name: "Reset to the worked grid" }));
    check("reset");
  });

  it("the Intuition figure prints no slide, exam, placeholder or missing-value text", () => {
    const { container } = render(<Intuition715 values={values} />);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
  });
});

describe("See figure: six stages", () => {
  const STAGES = ["User words", "NLU", "State tracker", "Policy", "NLG", "Evaluation"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("draws the six stages in the order the pipeline runs", () => {
    render(<See715 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /A dialogue turn through the pipeline, then scored/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it, by its packet label", () => {
    const BOXES = STAGES;
    // Packet on the lit arrow per step (step 0 lights none): the edge into the box just reached.
    const PACKETS = [null, "words", "intent, 3 slot values", "slots so far", "action", "tracked slots, each of 4 turns"];
    const litPackets = () => [...document.querySelectorAll(".flow-packet[data-active]")].map((el) => el.textContent);
    const { rerender } = render(<See715 step={0} values={values} animate={false} />);
    for (let step = 0; step < BOXES.length; step += 1) {
      rerender(<See715 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([BOXES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(PACKETS[step] === null ? 0 : 1);
      expect(litPackets(), `step ${step} packet`).toEqual(PACKETS[step] === null ? [] : [PACKETS[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See715 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("words to intent and slots");
    expect(subs()[2]).toBe("keep the slots so far");
    rerender(<See715 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("find-restaurant");
    rerender(<See715 step={2} values={values} animate={false} />);
    expect(subs()[2]).toBe("price = cheap, food = Nepali, area = north");
    rerender(<See715 step={3} values={values} animate={false} />);
    expect(subs()[3]).toBe("offer-restaurant");
    rerender(<See715 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("slot 0.75, joint 0.5");
  });

  it("the Evaluation maths panel prints the sums and the two ratios", async () => {
    // jsdom does not load figures.css; .flow-box is pointer-events:auto there, and the browser pass clicks it for real.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See715 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Evaluation/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Right slots: 3 + 3 + 2 + 1 = 9 of 12.")).toBeInTheDocument();
    expect(within(dialog).getByText("Slot accuracy = 9 / 12 = 0.75.")).toBeInTheDocument();
    expect(within(dialog).getByText("Turns with every slot right: 2 of 4.")).toBeInTheDocument();
    expect(within(dialog).getByText("Joint goal accuracy = 2 / 4 = 0.5.")).toBeInTheDocument();
  });

  it("the state box and the Evaluation box both read the same tracked slots", () => {
    const { container } = render(<See715 step={5} values={values} animate={false} />);
    expect(plainText(container)).toContain("price = cheap, food = Nepali, area = north");
    expect(plainText(container)).toContain("slot 0.75, joint 0.5");
  });

  it("SeeIt walks the six captions with the current box following", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See715} values={values} label="Dialogue systems: step by step" />);
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      expect(document.querySelector(".seeit-caption").textContent).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    expect(document.querySelector(".seeit-caption").textContent).toBe(
      "Scoring 4 turns: 9 of 12 slots right gives slot accuracy 0.75; 2 of 4 turns fully right gives joint goal accuracy 0.5.",
    );
  });

  it("Play is idle on load: the step is 1 of 6, Play is offered, Pause is not", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See715} values={values} label="Dialogue systems: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numbers and names are real at every step, and no slide, exam or placeholder text shows", () => {
    for (let s = 0; s < 6; s += 1) {
      const { container, unmount } = render(<See715 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${s}`).not.toMatch(SLIDE_REF);
      expect(plainText(container), `step ${s}`).not.toMatch(EXAM_REF);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });
});

// The Intuition has checkboxes only (no sliders or number boxes), so pointerAnnounceSuite and emptyDraftSuite do not apply.
describe("Intuition controls", () => {
  it("the Intuition has twelve checkboxes and no radios, sliders or number boxes", () => {
    render(<Intuition715 values={values} />);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
    expect(screen.getAllByRole("checkbox")).toHaveLength(12);
  });
});

// WCAG 2.5.3: the visible label is constant ("price, turn 3") and is the accessible name; the checked state carries right or wrong, and the visible word follows it.
describe("checkbox names and state", () => {
  it("a slot checkbox keeps one visible label that is its accessible name while its state and word flip", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    const c = box("area, turn 3");
    const cell = c.closest("label");
    expect(c).not.toBeChecked();
    expect(cell).toHaveTextContent("area, turn 3");
    expect(cell).toHaveTextContent("wrong");
    await user.click(c);
    expect(box("area, turn 3")).toBeChecked();
    expect(cell).toHaveTextContent("right");
    await user.click(c);
    expect(box("area, turn 3")).not.toBeChecked();
    expect(cell).toHaveTextContent("wrong");
    for (const x of screen.getAllByRole("checkbox")) expect(x.closest("label").textContent.startsWith(x.labels[0].querySelector(".u715-name").textContent)).toBe(true);
  });

  it("a second Reset press is announced again: the live text is cleared, then set", async () => {
    const user = userEvent.setup();
    render(<Intuition715 values={values} />);
    const live = document.querySelector(".u715 p.sr-only");
    const btn = screen.getByRole("button", { name: "Reset to the worked grid" });
    await user.click(btn);
    const seen = [];
    const mo = new MutationObserver((rs) => seen.push(...rs));
    mo.observe(live, { childList: true, characterData: true, subtree: true });
    await user.click(btn);
    seen.push(...mo.takeRecords());
    mo.disconnect();
    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(live.textContent).toMatch(/^Grid reset\. Slot accuracy 9 of 12/);
  });
});
