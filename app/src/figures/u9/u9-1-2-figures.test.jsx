// 9.1.2 figures through their real components: Intuition (w sliders and boxes, cosine table, debias checkbox, bars, live lines) and See (six-stage Flow, then the panels and SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-1-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-1-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition912 from "./u9-1-2-intuition.jsx";
import See912 from "./u9-1-2-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const firstBox = () => screen.getByRole("spinbutton", { name: "First entry of w as a number" });
const secondBox = () => screen.getByRole("spinbutton", { name: "Second entry of w as a number" });
const cosines = () => [...document.querySelectorAll(".u912-table tbody tr")].map((tr) => tr.querySelector("td:last-child").textContent);
const lines = () => [...document.querySelectorAll(".u912-line")].map((p) => p.textContent);
const checkbox = () => screen.getByRole("checkbox", { name: "Remove the gender direction" });
const barTexts = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);

describe("Intuition: w sliders and the cosine table", () => {
  it("is a stack of two labelled groups with two sliders, two boxes and one checkbox, and no image", () => {
    const { container } = render(<Intuition912 values={values} />);
    expect(screen.getByRole("group", { name: "Association of a word vector with two attribute sets" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Remove the gender direction from a six-word test" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(2);
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("marks the vectors as illustrative", () => {
    render(<Intuition912 values={values} />);
    expect(screen.getByText("The vectors of w, A and B are illustrative.")).toBeInTheDocument();
    expect(document.body.textContent).toContain("Illustrative six words: engineer, mechanic, programmer against nurse, nanny, receptionist.");
  });

  it("starts on the bound w = [2, 1]: boxes, cosines, means, s and no reading rule", () => {
    render(<Intuition912 values={values} />);
    expect(firstBox()).toHaveValue(2);
    expect(secondBox()).toHaveValue(1);
    expect(cosines()).toEqual(["0.8944", "0.9487", "0.4472", "-0.3162"]);
    expect(lines()[0]).toBe("Mean to A 0.9216, mean to B 0.0655, s = 0.8561.");
    expect(document.querySelector(".u912-out")).toBeNull();
  });

  it("the live region speaks the start state once", () => {
    render(<Intuition912 values={values} />);
    expect(lives()[0]).toBe("w is [2, 1]: mean cosine to A 0.9216, to B 0.0655, s 0.8561.");
  });

  it("typing a new first entry moves the cosines and flips the sign of s", async () => {
    const user = userEvent.setup();
    render(<Intuition912 values={values} />);
    await user.clear(firstBox());
    await user.type(firstBox(), "-2");
    expect(firstBox()).toHaveValue(-2);
    expect(cosines()).toEqual(["-0.8944", "-0.3162", "0.4472", "0.9487"]);
    expect(lines()[0]).toBe("Mean to A -0.6053, mean to B 0.6979, s = -1.3033.");
    expect(lives()[0]).toContain("s -1.3033");
  });

  it("w = [0, 0] has no cosine: the table and the line say not defined, with no NaN", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition912 values={values} />);
    await user.clear(firstBox());
    await user.type(firstBox(), "0");
    await user.clear(secondBox());
    await user.type(secondBox(), "0");
    expect(cosines()).toEqual(["not defined", "not defined", "not defined", "not defined"]);
    expect(lines()[0]).toBe("Mean to A not defined, mean to B not defined, s = not defined.");
    expect(container.textContent).not.toMatch(/NaN|undefined/);
  });

  it("a value off the half-step grid is refused with an alert and the figure keeps its value", async () => {
    const user = userEvent.setup();
    render(<Intuition912 values={values} />);
    await user.clear(firstBox());
    await user.type(firstBox(), "2.25");
    expect(screen.getByRole("alert").textContent).toMatch(/steps of 0.5/);
    expect(cosines()).toEqual(["0.8944", "0.9487", "0.4472", "-0.3162"]);
  });
});

describe("Intuition: remove the gender direction", () => {
  it("starts with the direction kept: gap 1.7712, spread 0.9805, purity 1, d 1.8064 as a ratio", () => {
    render(<Intuition912 values={values} />);
    expect(checkbox()).not.toBeChecked();
    expect(barTexts()).toEqual(["1.7712", "0.9805", "1"]);
    expect(lines()[1]).toBe("Effect size d = mean difference / spread = 1.8064.");
    expect(lives()[1]).toBe("Gender direction kept: mean association difference 1.7712, spread 0.9805, effect size 1.8064, neighbour purity 1.");
  });

  it("ticking it closes the gap to 0.0361 while d stays 1.7869 and purity stays 1, and the bars keep one scale", async () => {
    const user = userEvent.setup();
    render(<Intuition912 values={values} />);
    const scale = (i) => Number(/scaleX\(([^)]+)\)/.exec(document.querySelectorAll(".vbars-visual .vbars-fill")[i].getAttribute("style"))[1]);
    expect(scale(0)).toBeCloseTo(1, 12);
    await user.click(checkbox());
    expect(checkbox()).toBeChecked();
    expect(barTexts()).toEqual(["0.0361", "0.0202", "1"]);
    expect(lines()[1]).toBe("Effect size d = mean difference / spread = 1.7869.");
    expect(scale(0)).toBeCloseTo(0.0361 / 1.7712, 3);
    expect(lives()[1]).toContain("Gender direction removed");
  });

  it("never prints d without the mean difference beside it", async () => {
    const user = userEvent.setup();
    render(<Intuition912 values={values} />);
    for (let i = 0; i < 2; i += 1) {
      expect(document.body.textContent).toMatch(/Mean association difference/);
      expect(lines()[1]).toMatch(/Effect size d = mean difference \/ spread = \d/);
      await user.click(checkbox());
    }
  });
});

describe("Intuition: numbers and names", () => {
  it("prints only real numbers, its group and control names are plain, and no slide or exam wording", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition912 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(plainText(container), where).not.toMatch(EXAM_REF);
    };
    check("start");
    await user.click(checkbox());
    check("removed");
  });
});

pointerAnnounceSuite(() => render(<Intuition912 values={values} />));
emptyDraftSuite(() => render(<Intuition912 values={values} />));

describe("See figure: six stages", () => {
  const STAGES = ["Vectors", "Cosines", "Means", "Association", "Group scores", "Effect size"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const panelOn = () => [...document.querySelectorAll(".u912-panel")].findIndex((p) => p.hasAttribute("data-on"));
  const later = () => document.querySelectorAll(".u912-later").length;

  it("draws the six stages in order under the flow's accessible name", () => {
    render(<See912 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Association and effect size of the worked examples/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See912 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See912 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See912 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("w = [2, 1]");
    expect(subs()[1]).toBe("w against each vector");
    rerender(<See912 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("0.8944, 0.9487, 0.4472, -0.3162");
    rerender(<See912 step={3} values={values} animate={false} />);
    expect(subs()[2]).toBe("A 0.9216, B 0.0655");
    expect(subs()[3]).toBe("s = 0.8561");
    expect(subs()[4]).toBe("a separate example");
    rerender(<See912 step={4} values={values} animate={false} />);
    expect(subs()[4]).toBe("X [0.3, 0.1], Y [-0.2, 0]");
    rerender(<See912 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("d = 1.4412");
  });

  it("the panels switch with the step: the association table to step 3, the effect table from 4", () => {
    const { rerender } = render(<See912 step={0} values={values} animate={false} />);
    for (const [step, panel] of [[0, 0], [3, 0], [4, 1], [5, 1]]) {
      rerender(<See912 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(panel);
    }
  });

  it("values appear with their step: cosines at 1, means at 2, s at 3, then the group means, spread and d at 5", () => {
    const { rerender } = render(<See912 step={0} values={values} animate={false} />);
    // association panel cells: 4 cosines, 2 means, s; effect panel cells: 2 means, spread, d
    const expected = { 0: 7 + 4, 1: 3 + 4, 2: 1 + 4, 3: 4, 4: 4, 5: 0 };
    for (const [step, hidden] of Object.entries(expected)) {
      rerender(<See912 step={Number(step)} values={values} animate={false} />);
      const cells = (panel) => document.querySelectorAll(".u912-panel")[panel].querySelectorAll(".u912-later").length;
      expect(cells(0) + cells(1), `step ${step}`).toBe(hidden);
    }
    expect(later()).toBe(0);
  });

  it("the second example is marked as separate and illustrative", () => {
    render(<See912 step={4} values={values} animate={false} />);
    expect(screen.getByText("A separate example, with illustrative scores.")).toBeInTheDocument();
  });

  it("a box with maths opens its dialog: Cosines shows each written-out cosine, Effect size shows d", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = render(<See912 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Cosines\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Cosines" });
    expect(dialog.textContent).toContain("cos(w, [1, 1]) = 3 / (2.2361 × 1.4142) = 0.9487");
    expect(dialog.textContent).toContain("cos(w, [-1, 1]) = -1 / (2.2361 × 1.4142) = -0.3162");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<See912 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Effect size\b/ }));
    expect(screen.getByRole("dialog", { name: "Effect size" }).textContent).toContain("d = (0.2 − (-0.1)) / 0.2082rounded spread: 1.4409; unrounded: 1.4412");
  });

  it("SeeIt walks six captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See912} values={values} label="Association and effect size: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Start with the probe word w = [2, 1] and the attribute sets A = {[1, 0], [1, 1]} and B = {[0, 1], [-1, 1]}.");
    expect(captions[3]).toBe("Subtract to get the association: s = 0.9216 − 0.0655 = 0.8561.");
    expect(captions[5]).toContain("so d = 1.4412");
  });

  it("Play is idle on load: step 1 of 6, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See912} values={values} label="Association and effect size: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, no box or group name speaks maths, and no slide or exam wording", () => {
    const { container, rerender } = render(<See912 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See912 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${step}`).not.toMatch(SLIDE_REF);
      expect(plainText(container), `step ${step}`).not.toMatch(EXAM_REF);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});
