// 7.1.1 figures, real components: Intuition (word checkboxes with the sigmoid readout; always-positive slider with bars), See (six-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-1-1.js";
import { subject } from "../../../../js/units/u7/text/u7-1-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition711 from "./u7-1-1-intuition.jsx";
import See711 from "./u7-1-1-see.jsx";

const { values } = bind(subject);
const sig = (z) => 1 / (1 + Math.exp(-z));

const liveRegions = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const alerts = () => screen.queryAllByRole("alert").map((el) => el.textContent);
const box = (re) => screen.getByRole("checkbox", { name: re });
const posSlider = () => screen.getByRole("slider", { name: /Positive reviews out of 100/ });
const posBox = () => screen.getByRole("spinbutton", { name: "Positive reviews as a number" });
const bars = () => [...document.querySelectorAll(".vbars-row")].map((r) => [r.querySelector(".vbars-label").textContent, r.querySelector(".vbars-val").textContent]);
const zLine = () => document.querySelector(".u711-line code").textContent;
const pLine = () => document.querySelectorAll(".u711-line code")[1].textContent;
const outs = () => [...document.querySelectorAll(".u711-out")].map((el) => el.textContent);

describe("Intuition figure: words and the sigmoid", () => {
  it("is a labelled group with three word checkboxes and one share slider with a number box", () => {
    const { container } = render(<Intuition711 values={values} />);
    expect(screen.getByRole("group", { name: "Choose the words present in a review" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(box(/^great/)).toBeInTheDocument();
    expect(box(/^plot/)).toBeInTheDocument();
    expect(box(/^slow/)).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it("starts with all three words present: z 0.7, P(positive) 0.6682, label positive", () => {
    render(<Intuition711 values={values} />);
    expect(box(/^great/)).toBeChecked();
    expect(box(/^plot/)).toBeChecked();
    expect(box(/^slow/)).toBeChecked();
    expect(zLine()).toBe("1.2 + 0.5 − 1 + 0 = 0.7");
    expect(pLine()).toBe("0.6682");
    expect(outs()[0]).toBe("Label: positive");
    expect(liveRegions()[0]).toBe("Words present: great, plot, slow. z is 1.2 + 0.5 − 1 + 0 = 0.7. P(positive) is 0.6682. Label positive.");
  });

  it("the sigmoid curve is decoration: svg hidden from assistive tech, the numbers are printed beside it", () => {
    const { container } = render(<Intuition711 values={values} />);
    const svg = container.querySelector("svg.u711-svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.querySelector(".u711-pt")).not.toBeNull();
  });

  it("unticking slow moves z to 1.2 + 0.5 = 1.7 and P to the sigmoid of 1.7", async () => {
    const user = userEvent.setup();
    render(<Intuition711 values={values} />);
    await user.click(box(/^slow/));
    expect(zLine()).toBe("1.2 + 0.5 + 0 = 1.7");
    expect(pLine()).toBe(sig(1.7).toFixed(4));
    expect(outs()[0]).toBe("Label: positive");
  });

  it("ticking only slow gives z = −1 and the negative label", async () => {
    const user = userEvent.setup();
    render(<Intuition711 values={values} />);
    await user.click(box(/^great/));
    await user.click(box(/^plot/));
    expect(zLine()).toBe("−1 + 0 = −1");
    expect(pLine()).toBe(sig(-1).toFixed(4));
    expect(outs()[0]).toBe("Label: negative");
  });

  it("with no word ticked P is exactly 0.5: the label reads the tie rule, positive", async () => {
    const user = userEvent.setup();
    render(<Intuition711 values={values} />);
    await user.click(box(/^great/));
    await user.click(box(/^plot/));
    await user.click(box(/^slow/));
    expect(zLine()).toBe("0 (only the bias)");
    expect(pLine()).toBe("0.5000");
    expect(outs()[0]).toBe("Label: positive (P equals the threshold)");
  });

  it("the live region follows each toggle, once per change", async () => {
    const user = userEvent.setup();
    render(<Intuition711 values={values} />);
    await user.click(box(/^plot/));
    expect(liveRegions()[0]).toBe("Words present: great, slow. z is 1.2 − 1 + 0 = 0.2. P(positive) is 0.5498. Label positive.");
  });
});

describe("Intuition figure: always-positive baseline", () => {
  const groupName = "A model that always says positive, on reviews with a chosen share of positives";

  it("the slider runs from 50 to 99 positives and starts at the bound 90", () => {
    render(<Intuition711 values={values} />);
    expect(screen.getByRole("group", { name: groupName })).toBeInTheDocument();
    expect(posSlider()).toHaveAttribute("min", "50");
    expect(posSlider()).toHaveAttribute("max", "99");
    expect(posSlider()).toHaveValue("90");
    expect(posBox()).toHaveValue(90);
  });

  it("starts on accuracy 0.9 and negative recall 0, and says it finds 0 of the 10 negatives", () => {
    render(<Intuition711 values={values} />);
    expect(bars()).toEqual([
      ["Accuracy", "0.9"],
      ["Negative recall", "0"],
    ]);
    expect(outs()[1]).toBe("It finds 0 of the 10 negative reviews.");
    expect(liveRegions()[1]).toBe("90 positive and 10 negative reviews: accuracy 0.9, negative recall 0, 0 of 10 negatives found.");
  });

  it("typing 99 gives accuracy 0.99 and still finds no negative", () => {
    render(<Intuition711 values={values} />);
    fireEvent.change(posBox(), { target: { value: "99" } });
    expect(posSlider()).toHaveValue("99");
    expect(bars()[0]).toEqual(["Accuracy", "0.99"]);
    expect(outs()[1]).toBe("It finds 0 of the 1 negative review.");
  });

  it("the lowest share, 50 positives, gives accuracy 0.5", () => {
    render(<Intuition711 values={values} />);
    fireEvent.change(posSlider(), { target: { value: "50" } });
    expect(posBox()).toHaveValue(50);
    expect(bars()[0]).toEqual(["Accuracy", "0.5"]);
  });

  it("Shift with the left arrow moves the share by 10 (from 90 to 80)", async () => {
    const user = userEvent.setup();
    render(<Intuition711 values={values} />);
    posSlider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(posSlider()).toHaveValue("80");
    expect(bars()[0]).toEqual(["Accuracy", "0.8"]);
  });

  it("a value typed outside 50 to 99 alerts and keeps the last good share", async () => {
    const user = userEvent.setup();
    render(<Intuition711 values={values} />);
    await user.clear(posBox());
    await user.type(posBox(), "120");
    expect(posBox()).toHaveAttribute("aria-invalid", "true");
    expect(alerts().join(" ")).toMatch(/whole number from 50 to 99/);
    expect(posSlider()).toHaveValue("90");
  });
});

emptyDraftSuite(() => render(<Intuition711 values={values} />));

describe("See figure: review, tokens, weights, sum, sigmoid, label", () => {
  const LABELS = ["Review", "Tokens", "Weights", "Sum", "Sigmoid", "Label"];
  const FLOW_NAME = "Sentiment of one review, six stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("draws six stages in order under the flow's accessible name", () => {
    render(<See711 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(document.querySelectorAll(".flow-box")).toHaveLength(6);
  });

  it("marks the current box with aria-current=step and lights the arrows up to it", () => {
    const { rerender } = render(<See711 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See711 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
    }
    rerender(<See711 step={5} values={values} animate={false} />);
    expect(activeEdges()).toBeGreaterThan(0);
  });

  it("the sum box's dialog shows the worked sum and the value z, both with the bound numbers", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See711 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Sum/ }));
    const dialog = screen.getByRole("dialog", { name: "Sum" });
    expect(dialog.textContent).toContain("z = 1.2 + 0.5 + (−1) + 0");
    expect(dialog.textContent).toContain("z = 0.7");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the sigmoid box's dialog prints e to the minus z and P with the bound 4-dp values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See711 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Sigmoid/ }));
    const dialog = screen.getByRole("dialog", { name: "Sigmoid" });
    expect(dialog.textContent).toContain("exp(−z) = exp(−0.7) = 0.4966");
    expect(dialog.textContent).toContain("P(positive) = 0.6682");
    await user.keyboard("{Escape}");
  });

  it("numberProblems is clean at every step, and no group or box name speaks maths", () => {
    const { container, rerender } = render(<See711 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See711 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("SeeIt walkthrough of the review", () => {
  it("Play is idle on load: Play is offered, Pause is not, and the step stays at 1 of 6", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See711} values={values} label="Sentiment of one review: step by step" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("walks six captions, each filled with the bound numbers, and the caption text has no leftover braces", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See711} values={values} label="Sentiment of one review: step by step" />);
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
    expect(captions[0]).toContain("Read the review: great plot, but slow.");
    expect(captions[1]).toContain("the word but has no weight.");
    expect(captions[3]).toContain("z = 0.7.");
    expect(captions[4]).toContain("P(positive) = 0.6682.");
    expect(captions[5]).toContain("threshold 0.5: the label is positive.");
  });
});

describe("Figure text: no leaked placeholders, slide words or TeX", () => {
  it("the Intuition and See figures print no slide, exam or placeholder text", () => {
    const intuition = render(<Intuition711 values={values} />);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See711 step={0} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
