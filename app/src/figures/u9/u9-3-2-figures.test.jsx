// 9.3.2 figures through their real components: Intuition (two sliders, p^n line, CurvePlot, live line) and See (five-box loop, nine steps, panels, SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-3-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-3-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition932 from "./u9-3-2-intuition.jsx";
import See932 from "./u9-3-2-see.jsx";

const { values } = bind(subject);

const live = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const pSlider = () => screen.getByRole("slider", { name: "Success per step" });
const nSlider = () => screen.getByRole("slider", { name: "Steps" });
const out = () => document.querySelector(".u932-out code").textContent;
const names = () => [...document.querySelectorAll(".cplot-name")].map((el) => el.textContent);
const marks = () => [...document.querySelectorAll(".cplot-mark text")].map((el) => el.textContent);

describe("Intuition: success per step and steps to the chance that all succeed", () => {
  it("is a labelled group with two sliders and two number boxes", () => {
    const { container } = render(<Intuition932 values={values} />);
    expect(screen.getByRole("group", { name: "Chance that every step of an agent run succeeds" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(2);
  });

  it("starts on 0.95 and 10 steps: 0.5987, and 0.9044 at 0.99", () => {
    render(<Intuition932 values={values} />);
    expect(pSlider()).toHaveValue("0.95");
    expect(nSlider()).toHaveValue("10");
    expect(out()).toBe("0.5987");
    expect(screen.getByText("At 0.99 per step, 10 steps give 0.9044.")).toBeInTheDocument();
  });

  it("the ranges come from the data: 0.8 to 0.99 in hundredths, 1 to 20 steps", () => {
    render(<Intuition932 values={values} />);
    expect(pSlider()).toHaveAttribute("min", "0.8");
    expect(pSlider()).toHaveAttribute("max", "0.99");
    expect(pSlider()).toHaveAttribute("step", "0.01");
    expect(nSlider()).toHaveAttribute("min", "1");
    expect(nSlider()).toHaveAttribute("max", "20");
  });

  it("plots the chosen rate solid and 0.99 dashed, marked at the chosen steps in print", () => {
    const { container } = render(<Intuition932 values={values} />);
    expect(names()).toEqual(["p = 0.95", "p = 0.99"]);
    expect(container.querySelectorAll("[data-series][data-dash]")).toHaveLength(1);
    expect(marks()).toEqual(["10 steps: 0.5987"]);
  });

  it("20 steps at 0.95 gives 0.3585 and the mark follows", () => {
    render(<Intuition932 values={values} />);
    fireEvent.change(nSlider(), { target: { value: "20" } });
    expect(out()).toBe("0.3585");
    expect(marks()).toEqual(["20 steps: 0.3585"]);
  });

  it("5 steps gives 0.7738, and one step gives the rate itself", () => {
    render(<Intuition932 values={values} />);
    fireEvent.change(nSlider(), { target: { value: "5" } });
    expect(out()).toBe("0.7738");
    fireEvent.change(nSlider(), { target: { value: "1" } });
    expect(out()).toBe("0.95");
    expect(marks()).toEqual(["1 step: 0.95"]);
  });

  it("moving the rate to 0.9 changes the value and the name; 0.99 drops the second line", () => {
    render(<Intuition932 values={values} />);
    fireEvent.change(pSlider(), { target: { value: "0.9" } });
    expect(out()).toBe("0.3487");
    expect(names()).toEqual(["p = 0.9", "p = 0.99"]);
    fireEvent.change(pSlider(), { target: { value: "0.99" } });
    expect(out()).toBe("0.9044");
    expect(names()).toEqual(["p = 0.99"]);
  });

  it("a change to one input keeps the other", () => {
    render(<Intuition932 values={values} />);
    fireEvent.change(pSlider(), { target: { value: "0.9" } });
    expect(nSlider()).toHaveValue("10");
    fireEvent.change(nSlider(), { target: { value: "4" } });
    expect(pSlider()).toHaveValue("0.9");
    expect(out()).toBe("0.6561");
  });

  it("typing 7 steps in the box moves the value; a fraction is refused", async () => {
    const user = userEvent.setup();
    render(<Intuition932 values={values} />);
    const box = screen.getByRole("spinbutton", { name: "Steps as a number" });
    await user.clear(box);
    await user.type(box, "7");
    expect(nSlider()).toHaveValue("7");
    expect(out()).toBe(String(+(0.95 ** 7).toFixed(4)));
    await user.clear(box);
    await user.type(box, "7.5");
    expect(screen.getAllByRole("alert").some((a) => a.textContent.trim() !== "")).toBe(true);
  });

  it("the live region speaks the start state once and follows a change", () => {
    render(<Intuition932 values={values} />);
    expect(live()).toEqual(["Success per step 0.95, 10 steps: 0.5987."]);
    fireEvent.change(nSlider(), { target: { value: "20" } });
    expect(live().at(-1)).toBe("Success per step 0.95, 20 steps: 0.3585.");
  });

  it("every control changes a printed value", () => {
    render(<Intuition932 values={values} />);
    let before = document.body.textContent;
    for (const [get, v] of [[pSlider, "0.85"], [nSlider, "3"]]) {
      fireEvent.change(get(), { target: { value: v } });
      expect(document.body.textContent).not.toBe(before);
      before = document.body.textContent;
    }
  });

  it("prints the illustrative mark and the plot's text alternative", () => {
    render(<Intuition932 values={values} />);
    expect(screen.getByText("The success rates are illustrative.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /^Chance that every step succeeds, against the number of steps/ })).toBeInTheDocument();
  });

  it("the plot's name mentions the dashed line only while the reference is drawn", () => {
    render(<Intuition932 values={values} />);
    expect(screen.getByRole("group", { name: /and a higher rate as a dashed line$/ })).toBeInTheDocument();
    fireEvent.change(pSlider(), { target: { value: "0.99" } });
    const plot = document.querySelector("figure.cplot");
    expect(plot.getAttribute("aria-label")).toBe("Chance that every step succeeds, against the number of steps, for the chosen rate");
    expect(plot.getAttribute("aria-label")).not.toMatch(/dashed/);
  });
});

describe("Intuition: the CurvePlot props and its spoken form", () => {
  const spoken = () => document.querySelector("p.sr-only:not([aria-live])").textContent;
  const ticks = () => [...document.querySelectorAll(".cplot-tick")].map((el) => el.textContent);
  const axnames = () => [...document.querySelectorAll(".cplot-axname")].map((el) => el.textContent);

  it("labels both axes and formats the ticks in the subject's number style", () => {
    render(<Intuition932 values={values} />);
    expect(axnames()).toEqual(["steps", "chance all succeed"]);
    expect(ticks()).toEqual(["0", "1", "1", String(values.nMax)]);
  });

  it("the sr-only summary names the axes, both series with their stroke, and their end values", () => {
    render(<Intuition932 values={values} />);
    const text = spoken();
    expect(text).toContain("chance all succeed against steps.");
    expect(text).toContain(`steps runs from 1 to ${values.nMax}`);
    expect(text).toContain("p = 0.95, solid line, ends at steps " + values.nMax);
    expect(text).toContain("p = 0.99, dashed line, ends at steps " + values.nMax);
    expect(text).not.toMatch(/NaN|undefined|\{\{/);
  });

  it("the summary's end values are the core curve at the last step", () => {
    render(<Intuition932 values={values} />);
    const end = (p) => String(+(p ** values.nMax).toFixed(4));
    expect(spoken()).toContain(`p = 0.95, solid line, ends at steps ${values.nMax}, chance all succeed ${end(0.95)}.`);
    expect(spoken()).toContain(`p = 0.99, dashed line, ends at steps ${values.nMax}, chance all succeed ${end(0.99)}.`);
  });

  it("the mark is spoken once, in a description list", () => {
    render(<Intuition932 values={values} />);
    const terms = [...document.querySelectorAll("dl.sr-only dt")].map((el) => el.textContent);
    const defs = [...document.querySelectorAll("dl.sr-only dd")].map((el) => el.textContent);
    expect(terms).toEqual(["p = 0.95 at 10"]);
    expect(defs).toEqual(["10 steps: 0.5987"]);
  });

  it("the spoken form follows the controls and drops the second series at 0.99", () => {
    render(<Intuition932 values={values} />);
    fireEvent.change(pSlider(), { target: { value: "0.99" } });
    expect(spoken()).not.toContain("dashed line");
    expect(spoken()).toContain("p = 0.99, solid line");
    fireEvent.change(pSlider(), { target: { value: "0.9" } });
    expect(spoken()).toContain("p = 0.9, solid line");
    expect(spoken()).toContain("p = 0.99, dashed line");
  });

  it("the svg is hidden from assistive tech and the figure is one named group", () => {
    const { container } = render(<Intuition932 values={values} />);
    expect(container.querySelector("svg.cplot-svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("figure.cplot")).toHaveLength(1);
  });
});

pointerAnnounceSuite(() => render(<Intuition932 values={values} />));
emptyDraftSuite(() => render(<Intuition932 values={values} />));

describe("See figure: five boxes, nine steps, state and p^k beneath", () => {
  const FLOW_NAME = "One agent run on the deadline task: goal, decide, tool, observe, then an approval gate";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const shown = () => [...document.querySelectorAll(".u932-panel")].filter((p) => p.getAttribute("aria-hidden") !== "true");
  const rows = (panel) => [...panel.querySelectorAll(".u9r-words")].map((el) => el.textContent);
  const ACT = ["Goal", "Decide", "Tool", "Observe", "Decide", "Tool", "Observe", "Decide", "Approval gate"];

  it("draws five boxes under the flow's accessible name, with a loop and a skip edge", () => {
    const { container } = render(<See932 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(["Goal", "Decide", "Tool", "Observe", "Approval gate"]);
    expect(container.querySelector('[data-route="loop"]')).not.toBeNull();
    expect(container.querySelector('[data-route="skip"]')).not.toBeNull();
  });

  it("at each step the matching box is current, Decide three times", () => {
    const { rerender } = render(<See932 step={0} values={values} animate={false} />);
    for (let step = 0; step < ACT.length; step += 1) {
      rerender(<See932 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([ACT[step]]);
    }
  });

  it("each box shows its job until reached, then its latest result", () => {
    const { rerender } = render(<See932 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("pick the next action");
    rerender(<See932 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("look up policy");
    rerender(<See932 step={4} values={values} animate={false} />);
    expect(subs()[1]).toBe("compute deadline");
    rerender(<See932 step={8} values={values} animate={false} />);
    expect(subs()).toEqual(["review policy", "send email", "day 15", "stores day 15", "send held"]);
  });

  it("a box's dialog lists only what has happened by the current step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = render(<See932 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: (n) => n.startsWith("Decide ") }));
    let dialog = screen.getByRole("dialog", { name: "Decide" });
    expect(dialog.textContent).toContain('1: retrieve_handbook("review policy")');
    expect(dialog.textContent).not.toContain("calculate_deadline");
    await user.keyboard("{Escape}");
    rerender(<See932 step={8} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: (n) => n.startsWith("Decide ") }));
    dialog = screen.getByRole("dialog", { name: "Decide" });
    expect(dialog.textContent).toContain("2: calculate_deadline(5, 10)");
    expect(dialog.textContent).toContain('3: send_email("Reviews close on day 15")');
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: (n) => n.startsWith("Approval gate") }));
    expect(screen.getByRole("dialog", { name: "Approval gate" }).textContent).toContain("Steps so far: 8");
  });

  it("one panel is exposed at every step and all nine stay in the DOM, so the height never changes", () => {
    const { rerender } = render(<See932 step={0} values={values} animate={false} />);
    for (let step = 0; step < 9; step += 1) {
      rerender(<See932 step={step} values={values} animate={false} />);
      expect(document.querySelectorAll(".u932-panel"), `step ${step}`).toHaveLength(9);
      expect(shown(), `step ${step}`).toHaveLength(1);
    }
  });

  it("the panel prints the step, the state and the running power", () => {
    const { rerender } = render(<See932 step={0} values={values} animate={false} />);
    expect(rows(shown()[0])).toEqual(["goal: find the review policy and email the deadline", "goal only", "0.95⁰ = 1"]);
    rerender(<See932 step={3} values={values} animate={false} />);
    expect(rows(shown()[0])).toEqual(["observe: store days_allowed = 10", "days_allowed = 10", "0.95³ = 0.8574"]);
    rerender(<See932 step={8} values={values} animate={false} />);
    expect(rows(shown()[0])).toEqual(["gate: hold the send until a person approves it", "days_allowed = 10, deadline = 15", "0.95⁸ = 0.6634"]);
  });

  it("SeeIt walks nine captions filled with numbers, and the step counter follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See932} values={values} label="Agentic AI: step by step" />);
    const captions = [];
    for (let i = 0; i < 9; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 9`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 8) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(20);
    }
    expect(captions[1]).toBe('Decide: with only the goal in the state, the model picks retrieve_handbook("review policy"); success so far 0.95.');
    expect(captions[5]).toBe("Tool: the runtime adds 5 + 10 and returns day 15; success so far 0.7738.");
    expect(captions[8]).toContain("after 8 steps the success so far is 0.6634.");
  });

  it("Play is idle on load", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See932} values={values} label="Agentic AI: idle on load" />);
    expect(screen.getByText("Step 1 of 9")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, with plain control names", () => {
    const { container, rerender } = render(<See932 step={0} values={values} animate={false} />);
    for (let step = 0; step < 9; step += 1) {
      rerender(<See932 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("prints the illustrative mark", () => {
    render(<See932 step={0} values={values} animate={false} />);
    expect(screen.getByText("The success rate of each step is illustrative.")).toBeInTheDocument();
  });
});

describe("Figure text: no leaked placeholders, source words or exam words", () => {
  it("the Intuition and See figures print none", () => {
    const intuition = render(<Intuition932 values={values} />);
    expect(numberProblems(intuition.container)).toEqual([]);
    const text = plainText(intuition.container);
    expect(text).not.toMatch(SLIDE_REF);
    expect(text).not.toMatch(EXAM_REF);
    expect(text).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See932 step={8} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
