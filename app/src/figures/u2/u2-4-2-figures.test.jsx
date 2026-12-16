// 2.4.2 figures through their real components: Intuition (sentence, target picker, window slider and number box, live summary) and See (two-lane Flow in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-4-2.js";
import { subject } from "../../../../js/units/u2/text/u2-4-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { BLANK_TEXT, PLAIN_NAME } from "../../test/figure-numbers.js";
import Intuition242 from "./u2-4-2-intuition.jsx";
import See242 from "./u2-4-2-see.jsx";

const { values } = bind(subject);
const slider = (c) => c.querySelector('input[type="range"]');
const number = () => screen.getByRole("spinbutton", { name: "Words on each side as a number" });
const textBox = () => screen.getByRole("textbox", { name: "Sentence" });
const radios = () => screen.getAllByRole("radio");
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const pairItems = () => [...document.querySelectorAll(".u242-pairs .u242-pair")].map((el) => el.textContent);
const dtdd = (term) => {
  const dt = [...document.querySelectorAll(".u242-facts dt")].find((el) => el.textContent.startsWith(term));
  return dt?.nextElementSibling?.textContent;
};

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  vi.useRealTimers();
});

describe("Intuition figure: renders and reads the real bind output", () => {
  it("renders with the bound values without console errors", () => {
    render(<Intuition242 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("starts on the bound sentence, window 2 and target sat (word 3 of 6)", () => {
    render(<Intuition242 values={values} />);
    expect(textBox()).toHaveValue("the cat sat on the mat");
    expect(number()).toHaveValue(2);
    expect(radios()).toHaveLength(6);
    expect(radios()[2]).toBeChecked();
    expect(pairItems()).toEqual(["(sat, the)", "(sat, cat)", "(sat, on)", "(sat, the)"]);
  });

  it("initial printed facts: 5-word window, pairs 2 + 3 + 4 + 4 + 3 + 2 = 18, 6 CBOW examples", () => {
    render(<Intuition242 values={values} />);
    expect(dtdd("Window length")).toBe("5 words in a full window");
    expect(dtdd("Pairs per target")).toBe("2 + 3 + 4 + 4 + 3 + 2 = 18");
    expect(dtdd("Whole sentence")).toBe("18 skip-gram pairs, 6 CBOW examples");
    expect(document.querySelector(".u242-flow").textContent).toContain("the, cat, on, the");
    expect(document.querySelector(".u242-flow").textContent).toContain("sat");
  });

  it("initial live summary speaks the window, context and totals", () => {
    render(<Intuition242 values={values} />);
    expect(liveText()).toBe(
      "Window 2 on each side, target sat. Context: the, cat, on, the. 4 skip-gram pairs for this target. Whole sentence: 18 skip-gram pairs and 6 CBOW examples.",
    );
  });

  it("choosing the first the gives a separate target with its own pairs (two the are two targets)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition242 values={values} />);
    await user.click(radios()[0]);
    expect(pairItems()).toEqual(["(the, cat)", "(the, sat)"]);
    expect(dtdd("Window length")).toBe("5 words in a full window; this target has only 2 context words");
    await user.click(radios()[4]);
    expect(pairItems()).toEqual(["(the, sat)", "(the, on)", "(the, mat)"]);
  });

  it("the chips print their role in words, not colour alone", () => {
    const { container } = render(<Intuition242 values={values} />);
    const roles = [...container.querySelectorAll(".u242-chip .u242-role")].map((el) => el.textContent);
    // Target sat (index 2), C = 2: the, cat, on, the are context; mat is outside.
    expect(roles).toEqual(["context", "context", "target", "context", "context", "outside"]);
  });

  it("changing the window size changes the pairs, the window length and the live summary", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition242 values={values} />);
    fireEvent.change(slider(container), { target: { value: "1" } });
    expect(number()).toHaveValue(1);
    expect(pairItems()).toEqual(["(sat, cat)", "(sat, on)"]);
    expect(dtdd("Window length")).toBe("3 words in a full window");
    expect(liveText()).toContain("Window 1 on each side, target sat.");
    await user.click(radios()[1]);
    expect(liveText()).toContain("target cat");
  });
});

describe("Intuition figure: controls, keyboard and validation", () => {
  it("the number box and the slider stay in step in both directions", () => {
    const { container } = render(<Intuition242 values={values} />);
    fireEvent.change(number(), { target: { value: "4" } });
    expect(slider(container)).toHaveValue("4");
    expect(number()).toHaveValue(4);
    fireEvent.change(slider(container), { target: { value: "3" } });
    expect(number()).toHaveValue(3);
    expect(dtdd("Window length")).toBe("7 words in a full window; this target has only 5 context words");
  });

  it("the slider runs 1 to 5 and starts at C = 2", () => {
    const { container } = render(<Intuition242 values={values} />);
    expect(slider(container)).toHaveAttribute("min", "1");
    expect(slider(container)).toHaveAttribute("max", "5");
    expect(slider(container)).toHaveValue("2");
  });

  it("typing a window size with the keyboard updates the slider and the live region at once", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition242 values={values} />);
    await user.clear(number());
    await user.type(number(), "3");
    expect(slider(container)).toHaveValue("3");
    expect(liveText()).toContain("Window 3 on each side, target sat.");
  });

  it("an out-of-range window gives an alert with aria-invalid, keeps the last good C, and a blur clears the alert", () => {
    const { container } = render(<Intuition242 values={values} />);
    fireEvent.change(number(), { target: { value: "6" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 5. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 1 to 5/);
    expect(slider(container)).toHaveValue("2");
    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(2);
  });

  it("zero is below the 1 to 5 range: alert, aria-invalid and C stays at 2", () => {
    const { container } = render(<Intuition242 values={values} />);
    fireEvent.change(number(), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 5");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(slider(container)).toHaveValue("2");
  });

  it("a fraction in the number box is invalid, but an emptied box is mid-edit and raises no alert", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition242 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 5");
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a sentence of 13 words is invalid; the figure keeps the last good words and the blur restores them", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition242 values={values} />);
    await user.clear(textBox());
    await user.type(textBox(), "a b c d e f g h i j k l m");
    expect(screen.getByRole("alert")).toHaveTextContent("Use 2 to 12 words made of letters or digits.");
    expect(textBox()).toHaveAttribute("aria-invalid", "true");
    // Typed one character at a time, the 12-word state was the last good one and is kept.
    expect(radios()).toHaveLength(12);
    fireEvent.blur(textBox());
    expect(textBox()).toHaveValue("a b c d e f g h i j k l");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("an empty sentence draft raises no alert", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition242 values={values} />);
    await user.clear(textBox());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a valid new sentence rebuilds the target chips and the pairs", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition242 values={values} />);
    await user.clear(textBox());
    await user.type(textBox(), "i read a good book{Enter}");
    expect(radios()).toHaveLength(5);
    expect(liveText()).toContain("Whole sentence: 14 skip-gram pairs and 5 CBOW examples.");
  });
});

describe("Intuition figure: the target follows its word when the sentence changes", () => {
  // Sentences are set in one change (a paste): typing letter by letter passes through half sentences that lose the word.
  const checkedWord = () => radios().find((r) => r.checked).closest("label").querySelector(".u242-word").textContent;

  it("a new sentence that still holds the target word keeps that word, wherever it now sits", () => {
    render(<Intuition242 values={values} />);
    expect(checkedWord()).toBe("sat");
    fireEvent.change(textBox(), { target: { value: "a dog sat down" } });
    expect(radios()).toHaveLength(4);
    expect(checkedWord()).toBe("sat");
    expect(radios()[2]).toBeChecked();
    fireEvent.change(textBox(), { target: { value: "yesterday the big cat sat" } });
    expect(checkedWord()).toBe("sat");
    expect(radios()[4]).toBeChecked();
  });

  it("a repeated target word keeps its own place when the new sentence still has it there", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition242 values={values} />);
    await user.click(radios()[4]); // the second the
    fireEvent.change(textBox(), { target: { value: "a b c d the e" } });
    expect(radios()[4]).toBeChecked();
    fireEvent.change(textBox(), { target: { value: "the cat sat" } });
    expect(radios()[0]).toBeChecked(); // the second the is gone: first place of the word
  });

  it("a sentence without the target word falls back to the first word", () => {
    render(<Intuition242 values={values} />);
    fireEvent.change(textBox(), { target: { value: "i read a good book" } });
    expect(radios()[0]).toBeChecked();
    expect(checkedWord()).toBe("i");
  });
});

describe("Intuition figure: live region and pointer drag", () => {
  it("keyboard focus on a target radio, then a mouse drag of the window slider: silent until pointerup", () => {
    const { container } = render(<Intuition242 values={values} />);
    radios()[0].focus();
    fireEvent.pointerDown(slider(container));
    fireEvent.blur(radios()[0]);
    slider(container).focus();
    fireEvent.change(slider(container), { target: { value: "4" } });
    expect(liveText()).toContain("Window 2 on each side");
    fireEvent.pointerUp(slider(container));
    expect(liveText()).toContain("Window 4 on each side");
  });

  it("keyboard focus on the number box, then a mouse drag of the window slider: silent until pointerup", () => {
    const { container } = render(<Intuition242 values={values} />);
    number().focus();
    fireEvent.pointerDown(slider(container));
    fireEvent.blur(number());
    slider(container).focus();
    fireEvent.change(slider(container), { target: { value: "5" } });
    expect(liveText()).toContain("Window 2 on each side");
    fireEvent.pointerUp(slider(container));
    expect(liveText()).toContain("Window 5 on each side");
  });

  it("during a pointer drag the live summary waits for the pointer release", () => {
    const { container } = render(<Intuition242 values={values} />);
    fireEvent.pointerDown(slider(container));
    fireEvent.change(slider(container), { target: { value: "4" } });
    expect(number()).toHaveValue(4);
    expect(liveText()).toContain("Window 2 on each side, target sat.");
    fireEvent.pointerUp(slider(container));
    expect(liveText()).toContain("Window 4 on each side, target sat.");
  });

  it("a pointercancel also ends the drag and speaks the last window", () => {
    const { container } = render(<Intuition242 values={values} />);
    fireEvent.pointerDown(slider(container));
    fireEvent.change(slider(container), { target: { value: "5" } });
    fireEvent.pointerCancel(slider(container));
    expect(liveText()).toContain("Window 5 on each side, target sat.");
  });

  it("the live region is polite and atomic", () => {
    render(<Intuition242 values={values} />);
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
  });
});

describe("Intuition figure: every printed number is real", () => {
  it("for every window and target the counts are whole numbers, the per-target sum equals the total and nothing prints NaN or undefined", () => {
    const { container } = render(<Intuition242 values={values} />);
    const total = () => {
      const m = /^([\d + ]+) = (\d+)$/.exec(dtdd("Pairs per target"));
      expect(m, dtdd("Pairs per target")).not.toBeNull();
      return [m[1].split(" + ").map(Number), Number(m[2])];
    };
    for (let C = 1; C <= 5; C++) {
      fireEvent.change(slider(container), { target: { value: String(C) } });
      for (const r of radios()) {
        fireEvent.click(r);
        const where = `C=${C} ${r.closest("label").textContent}`;
        const [parts, sum] = total();
        expect(parts.reduce((t, x) => t + x, 0), where).toBe(sum);
        for (const n of [...parts, sum]) expect(Number.isInteger(n), where).toBe(true);
        for (const el of container.querySelectorAll(".u242-count")) expect(el.textContent, where).toMatch(/^\d+ (pairs?|example) for this target$/);
        expect(dtdd("Window length"), where).toMatch(new RegExp(`^${2 * C + 1} words in a full window`));
        expect(dtdd("Whole sentence"), where).toBe(`${sum} skip-gram pairs, 6 CBOW examples`);
        expect(container.textContent, where).not.toMatch(/NaN|undefined|null|Infinity|\{\{/);
        expect(liveText(), where).not.toMatch(/NaN|undefined|null|Infinity/);
      }
    }
  });
});

describe("Intuition figure: lists and labels", () => {
  it("every control has a plain accessible name: no spoken maths, no raw TeX", () => {
    render(<Intuition242 values={values} />);
    const controls = [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton"), ...screen.getAllByRole("textbox"), ...screen.getAllByRole("radio")];
    expect(controls.length).toBe(9);
    for (const el of controls) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("the skip-gram and CBOW cards are real headed sections, the pairs are a list, and the CBOW arrow is hidden", () => {
    const { container } = render(<Intuition242 values={values} />);
    expect(container.querySelector("ul.u242-pairs")).not.toBeNull();
    const arrow = [...container.querySelectorAll(".u242-flow [aria-hidden]")];
    expect(arrow).toHaveLength(1);
    expect(arrow[0].textContent).toContain("→");
    expect(container.querySelector("table")).toBeNull();
  });

  it("the group is named for the context window figure and the target picker is a fieldset", () => {
    render(<Intuition242 values={values} />);
    expect(screen.getByRole("group", { name: "Context window on a sentence" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Target word" })).toBeInTheDocument();
  });
});

describe("See figure: skip-gram and CBOW lanes", () => {
  const LABELS = ["Window", "Skip-gram one-hot", "Table E", "Centre vector", "Dot with U", "Sigmoid", "CBOW one-hots", "Rows of E", "Average", "Dot with U", "Sigmoid"];
  const IDS = ["window", "sg-onehot", "sg-E", "sg-centre", "sg-U", "sg-sigmoid", "cb-onehot", "cb-E", "cb-avg", "cb-U", "cb-sigmoid"];
  // Step each box is reached; arrows light with their target box.
  const AT = [0, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
  const PACKETS = ["1 word", "slot 3", "1 × 2", "e: 1 × 2", "2 scores", "4 words", "4 slots", "4 × 2", "v: 1 × 2", "2 scores"];

  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll(".flow-box[aria-current='step']")].map((el) => el.dataset.node);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const marked = (id) => [...node(id).querySelectorAll(".flow-cell[data-hi]")].map((c) => c.textContent);
  const lines = (id) => [...node(id).querySelectorAll(".flow-line")].map((l) => l.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a named group with both lanes: skip-gram boxes, then CBOW boxes, eleven in all, ten arrows with their packets", () => {
    render(<See242 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Word2Vec on one sentence: skip-gram and CBOW, one-hot to probabilities" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(10);
    expect([...document.querySelectorAll(".flow-packet")].map((el) => el.textContent)).toEqual(PACKETS);
  });

  it("the skip-gram lane sits above the CBOW lane and each lane runs left to right", () => {
    render(<See242 step={0} values={values} animate={false} />);
    const pos = (id) => {
      const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(document.querySelector(`.react-flow__node[data-id="${id}"]`).style.transform);
      return { x: Number(m[1]), y: Number(m[2]) };
    };
    const sg = ["sg-onehot", "sg-E", "sg-centre", "sg-U", "sg-sigmoid"].map(pos);
    const cb = ["cb-onehot", "cb-E", "cb-avg", "cb-U", "cb-sigmoid"].map(pos);
    for (const lane of [sg, cb]) for (let i = 1; i < lane.length; i += 1) expect(lane[i].x).toBeGreaterThan(lane[i - 1].x);
    expect(sg.map((p) => p.x)).toEqual(cb.map((p) => p.x)); // same column = same stage
    expect(cb[0].y).toBeGreaterThan(sg[0].y);
  });

  it("each step lights the same stage in both lanes and the arrows into them", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See242 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual(IDS.filter((_, i) => AT[i] === s));
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 2);
      expect(document.querySelectorAll(".flow-packet[data-active]"), `step ${s} packets`).toHaveLength(s === 0 ? 0 : 2);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result, and shows no numbers before", () => {
    render(<See242 step={0} values={values} animate={false} />);
    expect(subs()).toEqual(["5 words", "centre word", "pick one row", "used as it is", "score = e · u", "σ(score)", "context words", "pick the rows", "mean of the rows", "score = v · u", "σ(score)"]);
    expect(document.querySelectorAll(".flow-grid")).toHaveLength(0);
  });

  it("step 1: skip-gram has one one-hot with the 1 at slot 3, CBOW has four, one per context word", () => {
    render(<See242 step={1} values={values} animate={false} />);
    expect(cells("sg-onehot")).toEqual(["0", "0", "1", "0", "0"]);
    expect(marked("sg-onehot")).toEqual(["1"]);
    expect(cells("cb-onehot")).toEqual([
      ...["1", "0", "0", "0", "0"], // the
      ...["0", "1", "0", "0", "0"], // cat
      ...["0", "0", "0", "1", "0"], // on
      ...["1", "0", "0", "0", "0"], // the again
    ]);
    expect(lines("cb-onehot")).toEqual(["the, cat, on, the"]);
    expect(subs().slice(1, 2)).toEqual(["sat: slot 3"]);
  });

  it("step 2: skip-gram reads the sat row of table E (framed), CBOW reads four rows", () => {
    render(<See242 step={2} values={values} animate={false} />);
    expect(cells("sg-E")).toHaveLength(15);
    expect(cells("sg-E").slice(6, 9)).toEqual(["sat", "1", "0.5000"]);
    expect(marked("sg-E")).toEqual(["sat", "1", "0.5000"]);
    expect(cells("cb-E")).toEqual(["the", "0.2000", "0.6000", "cat", "0.8000", "0.4000", "on", "0.4000", "-0.2000", "the", "0.2000", "0.6000"]);
  });

  it("step 3: skip-gram keeps the centre vector, CBOW averages the four rows", () => {
    render(<See242 step={3} values={values} animate={false} />);
    expect(cells("sg-centre")).toEqual(["1", "0.5000"]);
    expect(cells("cb-avg")).toEqual(["0.4000", "0.3500"]);
  });

  it("step 4: both lanes score the true word and the random word against rows of U", () => {
    render(<See242 step={4} values={values} animate={false} />);
    expect(cells("sg-U")).toEqual(["cat", "0.5000", "1", "mat", "-1", "0.5000"]);
    expect(lines("sg-U")).toEqual(["cat (true): 1", "mat (random): -0.7500"]);
    expect(cells("cb-U")).toEqual(["sat", "1", "0.5000", "mat", "-1", "0.5000"]);
    expect(lines("cb-U")).toEqual(["sat (true): 0.5750", "mat (random): -0.2250"]);
  });

  it("step 5: both lanes end in two probabilities and a loss", () => {
    render(<See242 step={5} values={values} animate={false} />);
    expect(cells("sg-sigmoid")).toEqual(["cat", "0.7311", "mat", "0.3208"]);
    expect(lines("sg-sigmoid")).toEqual(["loss 0.7001"]);
    expect(cells("cb-sigmoid")).toEqual(["sat", "0.6399", "mat", "0.4440"]);
    expect(lines("cb-sigmoid")).toEqual(["loss 1.0334"]);
    expect([subs()[5], subs()[10]]).toEqual(["0.7311, 0.3208", "0.6399, 0.4440"]);
  });

  it("a box is done once passed, and each grid has a text equivalent that names its size and marked row", () => {
    render(<See242 step={4} values={values} animate={false} />);
    expect(node("sg-onehot").dataset.state).toBe("done");
    expect(node("sg-sigmoid").dataset.state).toBe("idle");
    expect(node("sg-E").textContent).toContain("Table E, one row per word, 5 by 3");
    expect(node("sg-E").textContent).toContain("marked: row 3");
    expect(node("cb-avg").textContent).toContain("Context vector, the mean of the rows, 1 by 2");
  });

  it("every printed value is a real number at each step: no blank, NaN or undefined", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount, container } = render(<See242 step={s} values={values} animate={false} />);
      expect(container.textContent, `step ${s}`).not.toMatch(BLANK_TEXT);
      for (const c of container.querySelectorAll(".flow-cell")) expect(c.textContent.trim(), `step ${s}`).not.toBe("");
      unmount();
    }
  });

  it("changing the random word's row changes both lanes' scores and probabilities", () => {
    const moved = bind({ ...subject, data: { ...subject.data, sgns: { ...subject.data.sgns, uNeg: [1, 1] } } }).values;
    render(<See242 step={5} values={moved} animate={false} />);
    expect(cells("sg-sigmoid")).not.toEqual(["cat", "0.7311", "mat", "0.3208"]);
    expect(cells("cb-sigmoid")).not.toEqual(["sat", "0.6399", "mat", "0.4440"]);
    expect(cells("sg-sigmoid")).toEqual(["cat", "0.7311", "mat", "0.8176"]); // sigma(1.5)
  });

  it("changing the centre vector changes the skip-gram row and its scores; the CBOW rows do not move", () => {
    const moved = bind({ ...subject, data: { ...subject.data, sgns: { ...subject.data.sgns, e: [2, 0] } } }).values;
    render(<See242 step={4} values={moved} animate={false} />);
    expect(cells("sg-E").slice(6, 9)).toEqual(["sat", "2", "0"]);
    expect(lines("sg-U")[0]).toBe("cat (true): 1");
    expect(cells("cb-avg")).toEqual(["0.4000", "0.3500"]);
  });

  it("opening a box with a real mouse click shows its dialog; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See242 step={0} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Window/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Window" });
    expect(dialog.textContent).toContain("2·2 + 1 = 5 words");
    expect(dialog.textContent).toContain("Target: sat, word 3 of 6");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the two Sigmoid dialogs list their own probabilities and loss", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See242 step={5} values={values} animate={false} />);
    await user.click(node("sg-sigmoid"));
    let dialog = screen.getByRole("dialog", { name: "Skip-gram: sigmoid" });
    expect(dialog.textContent).toContain("σ(1) = 0.7311");
    expect(dialog.textContent).toContain("σ(-0.75) = 0.3208");
    expect(dialog.textContent).toContain("= 0.7001");
    await user.keyboard("{Escape}");
    await user.click(node("cb-sigmoid"));
    dialog = screen.getByRole("dialog", { name: "CBOW: sigmoid" });
    expect(dialog.textContent).toContain("σ(0.5750) = 0.6399");
    expect(dialog.textContent).toContain("= 1.0334");
  });

  it("the arrows are listed in words for assistive tech", () => {
    render(<See242 step={0} values={values} animate={false} />);
    const items = [...screen.getByRole("list", { name: "Data flow" }).querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toHaveLength(10);
    expect(items[0]).toBe("Window to Skip-gram one-hot: 1 word");
    expect(items[5]).toBe("Window to CBOW one-hots: 4 words");
  });

  it("SeeIt walks the six captions, filled with numbers, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See242} values={values} label="Context window: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual(IDS.filter((_, k) => AT[k] === i));
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Place the window of 5 words on the target sat: it holds the cat sat on the. Skip-gram starts from sat, CBOW from the 4 words around it.");
    expect(captions[2]).toBe("Each 1 picks a row of table E, which has 5 rows and 2 columns. Skip-gram reads one row, e = [1, 0.5]. CBOW reads 4 rows.");
    expect(captions[3]).toBe("Skip-gram keeps the centre vector as it is, [1, 0.5]. CBOW averages its 4 rows into one context vector, [0.4000, 0.3500].");
    expect(captions[4]).toBe("Dot the vector with a row of U for the true word and for a random word, mat. Skip-gram scores 1 and -0.75. CBOW scores 0.5750 and -0.2250.");
    expect(captions[5]).toBe("The sigmoid turns each pair of scores into probabilities. Skip-gram gives 0.7311 and 0.3208. CBOW gives 0.6399 and 0.4440.");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See242} values={values} label="Context window: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["sg-E", "cb-E"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["sg-onehot", "cb-onehot"]);
  });

  it("visible text has no slide, lecture, class-material or sample-exam wording", () => {
    const { container } = render(<See242 step={5} values={values} animate={false} />);
    expect(SLIDE_REF.test(container.textContent)).toBe(false);
    expect(EXAM_REF.test(container.textContent)).toBe(false);
    expect(RAW_TEX.test(container.textContent)).toBe(false);
  });
});

pointerAnnounceSuite(() => render(<Intuition242 values={values} />));
emptyDraftSuite(() => render(<Intuition242 values={values} />));

describe("Intuition figure: shared 650 ms pause for the live summary", () => {
  it("keeps the old summary while typing, speaks the new one after 650 ms, and a keystroke restarts the wait", () => {
    vi.useFakeTimers();
    render(<Intuition242 values={values} />);
    const before = liveText();
    fireEvent.change(textBox(), { target: { value: "i read" } });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.change(textBox(), { target: { value: "i read a good book" } });
    act(() => {
      vi.advanceTimersByTime(649);
    });
    expect(liveText()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(liveText()).toContain('Whole sentence: 14 skip-gram pairs and 5 CBOW examples.');
  });

  it("Enter and blur speak at once, and unmount drops a pending summary", () => {
    vi.useFakeTimers();
    const first = render(<Intuition242 values={values} />);
    const before = liveText();
    fireEvent.change(textBox(), { target: { value: "i read a good book" } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(textBox(), { key: "Enter" });
    expect(liveText()).toContain('Whole sentence: 14 skip-gram pairs and 5 CBOW examples.');
    expect(vi.getTimerCount()).toBe(0);
    first.unmount();
    const second = render(<Intuition242 values={values} />);
    fireEvent.change(textBox(), { target: { value: "i read" } });
    fireEvent.blur(textBox());
    expect(liveText()).not.toBe(before);
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.change(textBox(), { target: { value: "i read a good book" } });
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
