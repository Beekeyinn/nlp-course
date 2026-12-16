// 6.1.4 figures through their real components: Intuition (examples and window sliders, prompt stack, toy bars, facts, live region) and See (StageFlow with StepData, then SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u6-1-4.js";
import { subject } from "../../../../js/units/u6/text/u6-1-4.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { fmt } from "../../../../js/ui/format.js";
import Intuition614 from "./u6-1-4-intuition.jsx";
import See614 from "./u6-1-4-see.jsx";

const { values } = bind(subject);

const exSlider = () => screen.getByRole("slider", { name: "Examples in the prompt" });
const winSlider = () => screen.getByRole("slider", { name: "Context window (tokens)" });
const exBox = () => screen.getByRole("spinbutton", { name: "Number of examples as a number" });
const winBox = () => screen.getByRole("spinbutton", { name: "Context window as a number" });
const facts = () => [...document.querySelectorAll(".u614-facts li")].map((li) => li.textContent);
const status = () => document.querySelector(".u614-facts strong").textContent;
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const alerts = () => screen.queryAllByRole("alert").map((el) => el.textContent);
const segmentRoles = () => [...document.querySelectorAll(".pstack-seg")].map((li) => li.getAttribute("data-role"));

const START_FACTS = ["Prompt tokens: 150", "With the reserve: 350 of 4096", "Room for examples: 3846", "Most examples that fit: 153"];
const START_LIVE = "4 examples in a window of 4096 tokens: the prompt with the reserve uses 350 tokens and fits with 3746 tokens spare. At most 153 examples fit.";

describe("Intuition figure: examples and window", () => {
  it("is a labelled group, not an image, with two range sliders and two number boxes", () => {
    const { container } = render(<Intuition614 values={values} />);
    expect(screen.getByRole("group", { name: "A prompt with a chosen number of examples in a chosen window, and the toy model's answer" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(exSlider()).toHaveAttribute("min", "0");
    expect(exSlider()).toHaveAttribute("max", "4");
    expect(winSlider()).toHaveAttribute("min", "256");
    expect(winSlider()).toHaveAttribute("max", "8192");
    expect(winSlider()).toHaveAttribute("step", "256");
    expect(exBox()).toBeInTheDocument();
    expect(winBox()).toBeInTheDocument();
  });

  it("starts on the bound values: four examples in a 4096-token window", () => {
    render(<Intuition614 values={values} />);
    expect(exSlider()).toHaveValue("4");
    expect(exBox()).toHaveValue(4);
    expect(winSlider()).toHaveValue("4096");
    expect(winBox()).toHaveValue(4096);
    expect(facts()).toEqual(START_FACTS.concat([`Status: Fits, 3746 tokens spare`]));
    expect(status()).toBe("Fits, 3746 tokens spare");
  });

  it("the prompt stack starts with the instruction, four examples and the query: 150 tokens in all", () => {
    render(<Intuition614 values={values} />);
    expect(segmentRoles()).toEqual(["instruction", "example", "example", "example", "example", "query"]);
    expect(screen.getByRole("group", { name: "Prompt with 4 examples in a 4096-token window" })).toBeInTheDocument();
  });

  it("the toy bars are a real table with the four classes, one row chosen and marked by word, with the bound 4-dp probabilities", () => {
    render(<Intuition614 values={values} />);
    const bars = document.querySelector("table.tbars");
    expect(bars.querySelector("caption").textContent).toBe("Toy next-token probabilities with 4 examples");
    const rows = [...bars.querySelectorAll("tbody tr")];
    expect(rows).toHaveLength(values.s.classes.length);
    const top = values.byK[4].top;
    rows.forEach((tr, i) => {
      expect(tr.textContent, `row ${i}`).toContain(values.s.classes[i]);
      expect(tr.querySelector(".tbars-num").textContent, `row ${i}`).toBe(values.f.byK[4].probs[i]);
    });
    expect(rows[top].getAttribute("data-chosen")).not.toBeNull();
    expect(rows[top].textContent).toContain("chosen");
    expect(rows.filter((tr) => tr.getAttribute("data-chosen") !== null)).toHaveLength(1);
  });

  it("the live region speaks the start state, once, with the reserve, the spare room and the largest fit", () => {
    render(<Intuition614 values={values} />);
    expect(liveText()).toBe(START_LIVE);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("the hint says the weights are the same at every setting and the toy distribution is hand-made", () => {
    render(<Intuition614 values={values} />);
    const hint = document.querySelector(".u614-hint").textContent;
    expect(hint).toMatch(/weights are the same at every setting/);
    expect(hint).toMatch(/hand-made/);
  });

  it("zero examples by the box: prompt tokens 50, the stack shows two segments, and the live text follows", () => {
    render(<Intuition614 values={values} />);
    fireEvent.change(exBox(), { target: { value: "0" } });
    expect(exSlider()).toHaveValue("0");
    expect(facts()[0]).toBe("Prompt tokens: 50");
    expect(facts()[1]).toBe("With the reserve: 250 of 4096");
    expect(status()).toBe("Fits, 3846 tokens spare");
    expect(segmentRoles()).toEqual(["instruction", "query"]);
    expect(liveText()).toBe("0 examples in a window of 4096 tokens: the prompt with the reserve uses 250 tokens and fits with 3846 tokens spare. At most 153 examples fit.");
    const top0 = values.byK[0].top;
    expect(document.querySelectorAll("table.tbars tbody tr")[top0].getAttribute("data-chosen")).not.toBeNull();
  });

  it("a 256-token window with four examples is over the window by 94 tokens, and no example fits", () => {
    render(<Intuition614 values={values} />);
    fireEvent.change(winBox(), { target: { value: "256" } });
    expect(winSlider()).toHaveValue("256");
    expect(facts()).toEqual(["Prompt tokens: 150", "With the reserve: 350 of 256", "Room for examples: 6", "Most examples that fit: 0", "Status: Over the window by 94 tokens"]);
    expect(status()).toBe("Over the window by 94 tokens");
    expect(liveText()).toBe("4 examples in a window of 256 tokens: the prompt with the reserve uses 350 tokens and is over the window by 94 tokens. At most 0 examples fit.");
  });

  it("the largest window, 8192, lets 317 examples fit", () => {
    render(<Intuition614 values={values} />);
    fireEvent.change(winSlider(), { target: { value: "8192" } });
    expect(winBox()).toHaveValue(8192);
    expect(facts()[2]).toBe(`Room for examples: ${8192 - 30 - 20 - 200}`);
    expect(facts()[3]).toBe("Most examples that fit: 317");
  });

  it("every control changes a printed value: each slider and each box moves the facts", () => {
    render(<Intuition614 values={values} />);
    const before = facts().join("|");
    fireEvent.change(exSlider(), { target: { value: "2" } });
    const afterExamples = facts().join("|");
    expect(afterExamples).not.toBe(before);
    fireEvent.change(winBox(), { target: { value: "512" } });
    expect(facts().join("|")).not.toBe(afterExamples);
  });

  it("a window typed off the 256-token step alerts and keeps the last good window", async () => {
    const user = userEvent.setup();
    render(<Intuition614 values={values} />);
    await user.clear(winBox());
    await user.type(winBox(), "1000");
    expect(winBox()).toHaveAttribute("aria-invalid", "true");
    expect(alerts().join(" ")).toMatch(/in steps of 256/);
    expect(winSlider()).toHaveValue("4096");
    expect(facts()[1]).toBe("With the reserve: 350 of 4096");
  });

  it("Shift with an arrow key moves the examples by 2 and the window by 4 steps of 256 (1024 tokens)", async () => {
    const user = userEvent.setup();
    render(<Intuition614 values={values} />);
    exSlider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(exSlider()).toHaveValue("2");
    expect(facts()[0]).toBe("Prompt tokens: 100");
    winSlider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(winSlider()).toHaveValue("3072");
    expect(facts()[1]).toBe("With the reserve: 300 of 3072");
  });

  it("the two sliders and the facts list carry plain accessible names", () => {
    render(<Intuition614 values={values} />);
    expect(exSlider()).toHaveAccessibleName("Examples in the prompt");
    expect(winSlider()).toHaveAccessibleName("Context window (tokens)");
    expect(document.querySelector(".u614-facts").tagName).toBe("UL");
  });
});

pointerAnnounceSuite(() => render(<Intuition614 values={values} />));
emptyDraftSuite(() => render(<Intuition614 values={values} />));

describe("See figure: examples, pattern, query, frozen model, toy output", () => {
  const LABELS = ["Examples", "Pattern", "New query", "Frozen model", "Toy output"];
  const FLOW_NAME = "In-context learning: examples, pattern, query, a frozen model and its output";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const dataOn = () => [...document.querySelectorAll(".u614-data-step[data-on]")];
  const FLOW = () => screen.getByRole("group", { name: FLOW_NAME });

  it("draws five stages in order under the flow's accessible name", () => {
    render(<See614 step={0} values={values} animate={false} />);
    expect(FLOW()).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(document.querySelectorAll(".flow-box")).toHaveLength(5);
  });

  it("marks the current box with aria-current=step and lights one arrow per step; the loop returns to the examples", () => {
    const expected = [
      { box: "Examples", edges: 0 },
      { box: "Pattern", edges: 1 },
      { box: "New query", edges: 1 },
      { box: "Frozen model", edges: 1 },
      { box: "Toy output", edges: 1 },
      { box: "Examples", edges: 1 },
    ];
    const { rerender } = render(<See614 step={0} values={values} animate={false} />);
    for (let step = 0; step < expected.length; step += 1) {
      rerender(<See614 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([expected[step].box]);
      expect(activeEdges(), `step ${step} edges`).toBe(expected[step].edges);
    }
  });

  it("the card with the step's data is the only one shown, and it names the values carried at each step", () => {
    const { rerender } = render(<See614 step={0} values={values} animate={false} />);
    const want = [
      "Examples = 4",
      "Labels = Positive, Neutral, Positive, Negative",
      "Prompt tokens = 150",
      "Weights = unchanged",
      `Negative = ${values.f.p4[2]}`,
      "Extra tokens per call = 100",
    ];
    for (let step = 0; step < want.length; step += 1) {
      rerender(<See614 step={step} values={values} animate={false} />);
      const on = dataOn();
      expect(on, `step ${step}`).toHaveLength(1);
      expect(on[0].textContent, `step ${step}`).toContain(want[step]);
    }
  });

  it("each box's dialog shows its own maths with the bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See614 step={5} values={values} animate={false} />);
    const want = {
      "Examples": ["4 examples of 25 tokens each: 100 tokens.", "Labels: Positive, Neutral, Positive, Negative."],
      "Frozen model": ["Weights updated: 0. Input: 150 tokens, 100 longer than with no examples."],
      "Toy output": [`With 4 examples: Negative ${values.f.p4[2]}, rambling ${values.f.p4[3]}.`, `With none: Negative ${values.f.p0[2]}, rambling ${values.f.p0[3]}.`],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("SeeIt walks six captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See614} values={values} label="In-context learning: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(20);
    }
    expect(captions[0]).toContain("4 labelled examples in the prompt, 25 tokens each: 100 tokens before the query.");
    expect(captions[2]).toContain("the prompt is 150 tokens.");
    expect(captions[4]).toContain(`Negative at ${values.f.p4[2]}`);
    expect(captions[5]).toContain("at 100 extra tokens per call.");
  });

  it("Play is idle on load: the figure offers Play and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See614} values={values} label="In-context learning: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("animate=false shows the end state: the first box is current and the loop arrow is lit", () => {
    render(<See614 step={5} values={values} animate={false} />);
    expect(current()).toEqual(["Examples"]);
    expect(activeEdges()).toBe(1);
    expect(dataOn()[0].textContent).toContain("Extra tokens per call = 100");
  });

  it("numberProblems is clean at every step, and no group or box name speaks maths", () => {
    const { container, rerender } = render(<See614 step={0} values={values} animate={false} />);
    for (let step = 0; step < 6; step += 1) {
      rerender(<See614 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${step}`).not.toMatch(SLIDE_REF);
      expect(plainText(container), `step ${step}`).not.toMatch(EXAM_REF);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("Figure text: no leaked placeholders, slide words or TeX", () => {
  it("the Intuition and See figures print no slide, exam or placeholder text", () => {
    const intuition = render(<Intuition614 values={values} />);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See614 step={0} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });

  it("the printed fractions in the figures are 4-decimal strings, the same ones the subject test pins", () => {
    render(<Intuition614 values={values} />);
    expect(document.querySelector("table.tbars .tbars-num").textContent).toBe(fmt(values.byK[4].probs[0], 4));
  });
});

