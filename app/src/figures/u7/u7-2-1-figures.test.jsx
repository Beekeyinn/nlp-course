// 7.2.1 figures through their real components: Intuition (exponent slider and number box, raw and flattened bars, live region) and See (six-stage StageFlow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-2-1.js";
import { subject } from "../../../../js/units/u7/text/u7-2-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition721 from "./u7-2-1-intuition.jsx";
import See721 from "./u7-2-1-see.jsx";

const { values } = bind(subject);

const alphaSlider = () => screen.getByRole("slider", { name: "Sampling exponent α" });
const alphaBox = () => screen.getByRole("spinbutton", { name: "Exponent α as a number" });
const liveTexts = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const outText = () => document.querySelector(".u721-out").textContent;
const barGroups = () => [...document.querySelectorAll(".vbars .vbars-visual")].length;

const START_OUT = "The smallest language gets 0.1473 of the samples, against 0.01 raw.";
const START_LIVE = "Exponent 0.3: large language 0.568, medium language 0.2847, small language 0.1473.";

describe("Intuition figure: exponent slider and number box", () => {
  it("is a labelled group, not an image, with one range slider and one number box for alpha", () => {
    const { container } = render(<Intuition721 values={values} />);
    expect(screen.getByRole("group", { name: "Sampling shares of three languages for a chosen exponent" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(alphaSlider()).toHaveAttribute("min", "0");
    expect(alphaSlider()).toHaveAttribute("max", "1");
    expect(alphaSlider()).toHaveAttribute("step", "0.1");
    expect(alphaBox()).toBeInTheDocument();
  });

  it("starts on the bound exponent 0.3: the slider, the box and the printed sentence", () => {
    render(<Intuition721 values={values} />);
    expect(alphaSlider()).toHaveValue("0.3");
    expect(alphaBox()).toHaveValue(0.3);
    expect(outText()).toBe(START_OUT);
  });

  it("the live region speaks the start state once, with the three flattened shares", () => {
    render(<Intuition721 values={values} />);
    expect(liveTexts()).toEqual([START_LIVE]);
  });

  it("two value groups: raw shares at alpha 1 and flattened shares at alpha 0.3, each with three bars and the smallest marked", () => {
    const { container } = render(<Intuition721 values={values} />);
    expect(barGroups()).toBeGreaterThan(0);
    const titles = [...container.querySelectorAll(".vbars .vbars-title, .vbars h3, .vbars h4, .vbars-group-title")].map((el) => el.textContent);
    expect(titles).toEqual(["Raw shares (α = 1)", "Flattened shares (α = 0.3)"]);
    expect(screen.getByRole("group", { name: "Raw shares and flattened shares of three languages" })).toBeInTheDocument();
    expect(screen.getAllByText("smallest")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Raw shares and flattened shares of three languages" }).textContent).toContain("large language (90)");
  });

  it("the bars print the bound shares, raw then flattened, and draw the flattened smallest bar to its share", () => {
    const { container } = render(<Intuition721 values={values} />);
    const spoken = [...container.querySelectorAll(".vbars .sr-only dl")].map((dl) => [...dl.querySelectorAll("dd")].map((d) => d.textContent));
    expect(spoken).toEqual([
      ["0.9", "0.09", "0.01, smallest"],
      ["0.568", "0.2847", "0.1473, smallest"],
    ]);
    const fills = [...container.querySelectorAll(".vbars-fill")].map((el) => Number(/scaleX\(([\d.]+)\)/.exec(el.style.transform)[1]));
    expect(fills).toHaveLength(6);
    // Raw group first (large, medium, small), then the flattened group; each bar is drawn to its share of a full track.
    expect(fills[0]).toBeCloseTo(values.p[0], 4);
    expect(fills[2]).toBeCloseTo(values.p[2], 4);
    expect(fills[3]).toBeCloseTo(values.q[0], 4);
    expect(fills[5]).toBeCloseTo(values.q[2], 4);
  });

  it("typing 0 in the box makes the shares equal: one third each, spoken and printed", async () => {
    const user = userEvent.setup();
    render(<Intuition721 values={values} />);
    await user.clear(alphaBox());
    await user.type(alphaBox(), "0");
    expect(alphaSlider()).toHaveValue("0");
    expect(outText()).toBe("The smallest language gets 0.3333 of the samples, against 0.01 raw.");
    expect(liveTexts().at(-1)).toBe("Exponent 0.0: large language 0.3333, medium language 0.3333, small language 0.3333.");
  });

  it("the slider at 1 keeps the raw shares: 0.01 of the samples, spoken as 0.9, 0.09, 0.01", () => {
    render(<Intuition721 values={values} />);
    fireEvent.change(alphaSlider(), { target: { value: "1" } });
    expect(alphaBox()).toHaveValue(1);
    expect(outText()).toBe("The smallest language gets 0.01 of the samples, against 0.01 raw.");
    expect(liveTexts().at(-1)).toBe("Exponent 1.0: large language 0.9, medium language 0.09, small language 0.01.");
  });

  it("every control changes a printed value: the slider and the box each move the sentence", async () => {
    const user = userEvent.setup();
    render(<Intuition721 values={values} />);
    const before = outText();
    fireEvent.change(alphaSlider(), { target: { value: "0.5" } });
    const afterSlider = outText();
    expect(afterSlider).not.toBe(before);
    await user.clear(alphaBox());
    await user.type(alphaBox(), "0.8");
    expect(outText()).not.toBe(afterSlider);
  });
});

pointerAnnounceSuite(() => render(<Intuition721 values={values} />));
emptyDraftSuite(() => render(<Intuition721 values={values} />));

describe("See figure: six stages, one current box, the step's maths in a dialog", () => {
  const LABELS = ["Sizes", "Raw share p", "Power α", "Sum", "Share q", "Small language"];
  const FLOW_NAME = "Flattening the sampling shares of three languages, six stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);

  it("draws six stages in order under the flow's accessible name", () => {
    render(<See721 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(document.querySelectorAll(".flow-box")).toHaveLength(6);
  });

  it("at each step the matching box is current, and one arrow is lit after the first step", () => {
    const { rerender } = render(<See721 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See721 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
      expect(activeEdges(), `step ${step} edges`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See721 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("divide each by the total");
    rerender(<See721 step={5} values={values} animate={false} />);
    expect(subs()[0]).toBe("90, 9, 1 of 100");
    expect(subs()[1]).toBe("0.9, 0.09, 0.01");
    expect(subs()[2]).toBe("0.9689, 0.4856, 0.2512");
    expect(subs()[3]).toBe("sum = 1.7057");
    expect(subs()[4]).toBe("0.568, 0.2847, 0.1473");
    expect(subs()[5]).toBe("0.01 to 0.1473");
  });

  it("each box's dialog shows its own maths with the bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See721 step={5} values={values} animate={false} />);
    const want = {
      "Raw share p": ["90 / 100 = 0.9", "9 / 100 = 0.09", "1 / 100 = 0.01"],
      "Power α": ["α = 0.3", "0.9 to the power 0.3 = 0.9689", "0.09 to the power 0.3 = 0.4856", "0.01 to the power 0.3 = 0.2512"],
      Sum: ["0.9689 + 0.4856 + 0.2512", "sum = 1.7057"],
      "Share q": ["0.9689 / 1.7057 = 0.568", "0.4856 / 1.7057 = 0.2847", "0.2512 / 1.7057 = 0.1473"],
      "Small language": ["before: 0.01", "after: 0.1473", "about 14.7 times as often"],
    };
    for (const [name, parts] of Object.entries(want)) {
      // A box's name is its label then its live result, so match the label as a prefix (\b does not follow α).
      await user.click(screen.getByRole("button", { name: (n) => n.startsWith(`${name} `) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("SeeIt walks six captions, filled with numbers, and the step counter follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See721} values={values} label="Flattening the sampling shares: step by step" />);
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
    expect(captions[0]).toBe("Start with the text sizes: 90, 9, 1, a total of 100.");
    expect(captions[1]).toBe("Divide each size by the total to get the raw shares 0.9, 0.09, 0.01.");
    expect(captions[2]).toBe("Raise each share to the power 0.3: 0.9689, 0.4856, 0.2512.");
    expect(captions[3]).toBe("Add the powered shares: 1.7057.");
    expect(captions[4]).toBe("Divide each by the sum to get the flattened shares 0.568, 0.2847, 0.1473.");
    expect(captions[5]).toBe("The small language moves from 0.01 to 0.1473, about 14.7 times as often.");
  });

  it("Play is idle on load: the figure offers Play and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See721} values={values} label="Flattening the sampling shares: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("animate=false shows the end state: the last box is current and its result is printed", () => {
    render(<See721 step={5} values={values} animate={false} />);
    expect(current()).toEqual(["Small language"]);
    expect(document.querySelectorAll(".flow-box")[5].querySelector(".flow-sub").textContent).toBe("0.01 to 0.1473");
  });

  it("numberProblems is clean at every step, and no group or box name speaks maths", () => {
    const { container, rerender } = render(<See721 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See721 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${step}`).not.toMatch(SLIDE_REF);
      expect(plainText(container), `step ${step}`).not.toMatch(EXAM_REF);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("Figure text: no leaked placeholders, slide words or exam words", () => {
  it("the Intuition and See figures print no slide, exam or placeholder text", () => {
    const intuition = render(<Intuition721 values={values} />);
    expect(numberProblems(intuition.container)).toEqual([]);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See721 step={5} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });

  it("the Intuition figure has one slider and one number box, with no checkboxes or radios", () => {
    render(<Intuition721 values={values} />);
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(1);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });
});
