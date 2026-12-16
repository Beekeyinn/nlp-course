// 1.4.1 figures through their real components: Intuition (radio choice, two meaning rows, live verdict) and See (five-stage Flow in SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-4-1.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u1/text/u1-4-1.js";
import Intuition141 from "./u1-4-1-intuition.jsx";
import See141 from "./u1-4-1-see.jsx";

const { values } = bind(subject);
const radio = (name) => screen.getByRole("radio", { name });
const verdict = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]');
const rows = (c) => [...c.querySelectorAll(".u141-row")].map((li) => ({
  name: li.querySelector(".u141-name").textContent,
  state: li.querySelector(".u141-state").textContent,
  mark: li.dataset.mark,
}));

const ADD_NOTHING = "Nothing more";
const ADD_ALL = "In fact, all 3 of them did";
const ADD_NONE = "In fact, none of them did";

describe("Intuition figure: what the speaker adds next", () => {
  it("is a group with a legend question and three native radios, nothing more checked first", () => {
    render(<Intuition141 values={values} />);
    expect(screen.getByRole("group", { name: "What survives when the speaker adds more" })).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "What does the speaker add next?" });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.closest("label").textContent)).toEqual([ADD_NOTHING, ADD_ALL, ADD_NONE]);
    expect(radio(ADD_NOTHING)).toBeChecked();
    expect(radio(ADD_ALL)).not.toBeChecked();
  });

  it("the meaning list is a named ul with two rows, implied first and entailed second", () => {
    const { container } = render(<Intuition141 values={values} />);
    expect(screen.getByRole("list", { name: "Meanings of the sentence" })).toBeInTheDocument();
    expect(rows(container).map((r) => r.name)).toEqual(["Not all passed", "At least one student passed"]);
  });

  it("initial printed state: Heard and Holds, with the verdict naming the sentence", () => {
    const { container } = render(<Intuition141 values={values} />);
    expect(rows(container)).toEqual([
      { name: "Not all passed", state: "Heard", mark: "on" },
      { name: "At least one student passed", state: "Holds", mark: "on" },
    ]);
    expect(verdict().textContent).toBe("The sentence says some of the 3 students passed. You also hear that not all passed.");
  });

  it("choosing all: the implied row is cancelled with no clash, the entailed row still holds", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition141 values={values} />);
    await user.click(radio(ADD_ALL));
    expect(rows(container)).toEqual([
      { name: "Not all passed", state: "Cancelled, no clash", mark: "cancel" },
      { name: "At least one student passed", state: "Holds", mark: "on" },
    ]);
    expect(verdict().textContent).toContain("No clash: not all passed was only implied");
  });

  it("choosing none: the implied row is still true and the entailed row is broken", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition141 values={values} />);
    await user.click(radio(ADD_NONE));
    expect(rows(container)).toEqual([
      { name: "Not all passed", state: "Still true", mark: "on" },
      { name: "At least one student passed", state: "Broken", mark: "broken" },
    ]);
    expect(verdict().textContent).toContain("Clash: the sentence entails that at least one student passed");
  });

  it("every choice changes the printed state and verdict (mutating the choice changes an output)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition141 values={values} />);
    const seen = new Set([JSON.stringify(rows(container)) + verdict().textContent]);
    for (const name of [ADD_ALL, ADD_NONE]) {
      await user.click(radio(name));
      seen.add(JSON.stringify(rows(container)) + verdict().textContent);
    }
    expect(seen.size).toBe(3);
  });

  it("keyboard: arrow keys move the radio choice and the state follows", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition141 values={values} />);
    radio(ADD_NOTHING).focus();
    await user.keyboard("{ArrowDown}");
    expect(radio(ADD_ALL)).toBeChecked();
    expect(rows(container)[0].state).toBe("Cancelled, no clash");
    await user.keyboard("{ArrowDown}");
    expect(radio(ADD_NONE)).toBeChecked();
    expect(rows(container)[1].state).toBe("Broken");
  });

  it("the live verdict is polite and atomic and updates on each choice", async () => {
    const user = userEvent.setup();
    render(<Intuition141 values={values} />);
    expect(verdict()).toHaveAttribute("aria-live", "polite");
    expect(verdict()).toHaveAttribute("aria-atomic", "true");
    const before = verdict().textContent;
    await user.click(radio(ADD_ALL));
    expect(verdict().textContent).not.toBe(before);
  });

  it("meaning is never colour-only: every row prints its state word", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition141 values={values} />);
    for (const name of [ADD_NOTHING, ADD_ALL, ADD_NONE]) {
      await user.click(radio(name));
      for (const r of rows(container)) expect(r.state.length).toBeGreaterThan(3);
    }
  });

  it("the count in the sentence follows the bound students value", () => {
    render(<Intuition141 values={{ ...values, students: 5 }} />);
    expect(screen.getByText(/Some of the 5 students passed\./)).toBeInTheDocument();
  });

  it("the figure has no number inputs, slider or drag, so no invalid entry, empty draft or pointer-wait case applies", () => {
    const { container } = render(<Intuition141 values={values} />);
    expect(container.querySelectorAll('input:not([type="radio"]), [role="slider"], [role="spinbutton"]')).toHaveLength(0);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Words", "Structure", "Literal meaning", "Context", "Intended meaning"];
  const PACKETS = ["5 words", "who did what", "2 readings", "one clue"];
  // Box and arrow lit at each step (step 0 lights only the first box, no arrow).
  const ACTIVE_PACKET = [null, "5 words", "who did what", "2 readings", "one clue"];
  const OPS = ["split the sentence", "find who did what", "list the readings", "look at the situation", "keep the reading that fits"];
  const OUTS = ["5 words", "student reads book", "2 readings", "one novel for the class", "1 book for all"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the sentence-to-meaning flow, with the five boxes left to right", () => {
    render(<See141 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "From the words of a sentence to its intended meaning" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it("draws the four packet labels in order, each on its arrow, filled with the bound numbers", () => {
    render(<See141 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See141 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See141 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("the literal-meaning box shows 2 readings once reached", () => {
    render(<See141 step={2} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-box")[2].querySelector(".flow-sub").textContent).toBe("2 readings");
  });

  it("opening a box shows a dialog with its plain-text numbers; Escape closes it and returns focus", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See141 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Literal meaning/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Literal meaning" });
    expect(dialog.textContent).toContain("Reading 1: all 3 students read the same book, 1 book in all.");
    expect(dialog.textContent).toContain("Reading 2: each student read a different book, 3 books in all.");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Words dialog prints the sentence and its word list", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See141 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Words/ }));
    const dialog = screen.getByRole("dialog", { name: "Words" });
    expect(dialog.textContent).toContain("The sentence: Every student read a book.");
    expect(dialog.textContent).toContain("Its words: Every, student, read, a, book.");
  });

  it("SeeIt walks the five captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See141} values={values} label="Semantics: from words to meaning, step by step" />);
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
    expect(captions[0]).toBe("Start with the sentence: it has 5 words.");
    expect(captions[2]).toBe("The literal meaning still allows 2 readings: 1 shared book, or 3 books with one each.");
    expect(captions[4]).toBe("The clue keeps the shared reading, so all 3 students read 1 book.");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See141} values={values} label="Semantics: from words to meaning, step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Literal meaning"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Structure"]);
  });

  it("animate=false renders the end state with every result filled", () => {
    render(<See141 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(OUTS);
    expect(current()).toEqual(["Intended meaning"]);
  });
});

describe("console hygiene", () => {
  let errors;
  beforeEach(() => {
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => errors.mockRestore());

  it("both figures render with no console errors", () => {
    render(<Intuition141 values={values} />);
    render(<See141 step={4} values={values} animate={false} />);
    expect(errors).not.toHaveBeenCalled();
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: the student count is read from the bound values (not the fallback) and every state prints, for every follow-up", async () => {
    const user = userEvent.setup();
    expect(Number.isInteger(values.students)).toBe(true);
    const { container, rerender } = render(<Intuition141 values={{ ...values, students: 7 }} />);
    expect(container.textContent).toContain("Some of the 7 students passed.");
    expect(radio("In fact, all 7 of them did")).toBeInTheDocument();
    rerender(<Intuition141 values={values} />);
    for (const add of [ADD_NOTHING, ADD_ALL, ADD_NONE]) {
      await user.click(radio(add));
      expect(numberProblems(container, { skip: ".u141-state" }), add).toEqual([]);
      expect(container.textContent, add).toContain(`Some of the ${values.students} students passed.`);
      expect(badNames(container), add).toEqual([]);
    }
  });

  it("See: every packet and filled box result prints a real number or its words, at every step", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See141 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      const packets = [...container.querySelectorAll(".flow-packet")].map((p) => p.textContent);
      expect(packets[0]).toBe(`${values.words} words`);
      expect(packets[2]).toBe(`${values.readings} readings`);
      const subs = [...container.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
      expect(subs[0]).toBe(`${values.words} words`);
      if (s >= 2) expect(subs[2]).toBe(`${values.readings} readings`);
      if (s >= 4) expect(subs[4]).toBe(`${values.shared} book for all`);
      unmount();
    }
  });
});
