// 7.2.2 figures through their real components: Intuition (target accuracy slider with gap and retention bars; language checkboxes with the English-fitted scatter) and See (six-stage StageFlow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-2-2.js";
import { subject } from "../../../../js/units/u7/text/u7-2-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition722 from "./u7-2-2-intuition.jsx";
import See722 from "./u7-2-2-see.jsx";

const { values } = bind(subject);

const targetBox = () => screen.getByRole("spinbutton", { name: "Target-language accuracy as a number" });
const targetSlider = () => screen.getByRole("slider", { name: "Target-language accuracy" });
const check = (lang) => screen.getByRole("checkbox", { name: new RegExp(`^${lang}\\b`) });
const liveTexts = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const lineText = () => document.querySelector(".u722-line code").textContent;
const outText = () => document.querySelector(".u722-out").textContent;
const listItems = () => [...document.querySelectorAll("ul.sr-only li")].map((li) => li.textContent);

const START_TARGET_LIVE = "Target accuracy 0.70, English 0.90. Gap 0.20. Retention 0.7778.";
const START_SCATTER_LIVE = "Showing English, Hindi, Nepali. 5 of 6 vectors on the right side of the line.";

describe("Intuition figure: target accuracy and the English-fitted scatter", () => {
  it("is two labelled groups, not an image, with one range slider and one number box for the target accuracy", () => {
    const { container } = render(<Intuition722 values={values} />);
    expect(screen.getByRole("group", { name: "Accuracy in a target language after English fine-tuning, with gap and retention" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Toy sentence vectors and the line fitted on English" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(targetSlider()).toHaveAttribute("min", "0.4");
    expect(targetSlider()).toHaveAttribute("max", "0.9");
    expect(targetSlider()).toHaveAttribute("step", "0.01");
    expect(targetBox()).toBeInTheDocument();
  });

  it("starts on the Nepali accuracy 0.70: the slider, the box, the bars and the printed sums", () => {
    render(<Intuition722 values={values} />);
    expect(targetSlider()).toHaveValue("0.7");
    expect(targetBox()).toHaveValue(0.7);
    expect(lineText()).toBe("gap 0.90 − 0.70 = 0.20; retention 0.70 / 0.90 = 0.7778");
    const bars = document.querySelectorAll(".vbars .sr-only dd");
    expect(bars.length).toBeGreaterThan(0);
  });

  it("the live region for the target speaks the start state once, with the gap and the retention", () => {
    render(<Intuition722 values={values} />);
    expect(liveTexts()[0]).toBe(START_TARGET_LIVE);
  });

  it("typing 0.5 in the box moves the sums and speaks the new gap and retention", () => {
    render(<Intuition722 values={values} />);
    fireEvent.change(targetBox(), { target: { value: "0.5" } });
    expect(targetSlider()).toHaveValue("0.5");
    expect(lineText()).toBe("gap 0.90 − 0.50 = 0.40; retention 0.50 / 0.90 = 0.5556");
    expect(liveTexts()[0]).toBe("Target accuracy 0.50, English 0.90. Gap 0.40. Retention 0.5556.");
  });

  it("every control changes a printed value: the slider and the language checkboxes both move the printed text", () => {
    render(<Intuition722 values={values} />);
    const before = lineText();
    fireEvent.change(targetSlider(), { target: { value: "0.5" } });
    expect(lineText()).not.toBe(before);
    const outBefore = outText();
    fireEvent.click(check("Nepali"));
    expect(outText()).not.toBe(outBefore);
  });

  it("the scatter starts with all three languages: 5 of 6 on the right side, spoken once", () => {
    render(<Intuition722 values={values} />);
    expect(outText()).toBe("Right side of the line: 5 of 6");
    expect(liveTexts()[1]).toBe(START_SCATTER_LIVE);
    expect(liveTexts()).toHaveLength(2);
  });

  it("unticking Nepali leaves English and Hindi, 4 of 4 on the right side, and the sr list drops the Nepali rows", () => {
    render(<Intuition722 values={values} />);
    fireEvent.click(check("Nepali"));
    expect(check("Nepali")).not.toBeChecked();
    expect(outText()).toBe("Right side of the line: 4 of 4");
    expect(liveTexts()[1]).toBe("Showing English, Hindi. 4 of 4 vectors on the right side of the line.");
    expect(listItems().some((t) => t.startsWith("Nepali"))).toBe(false);
  });

  it("unticking every language says so, and ticking one again restores its vectors", () => {
    render(<Intuition722 values={values} />);
    for (const lang of ["English", "Hindi", "Nepali"]) fireEvent.click(check(lang));
    expect(outText()).toBe("No language shown");
    expect(liveTexts()[1]).toBe("No language shown. Tick a language to see its vectors.");
    fireEvent.click(check("Hindi"));
    expect(outText()).toBe("Right side of the line: 2 of 2");
  });

  it("the marks: two circles (English), two squares (Hindi), two triangles (Nepali); three filled for the positive sentences", () => {
    const { container } = render(<Intuition722 values={values} />);
    expect(container.querySelectorAll("svg circle.u722-mk")).toHaveLength(2);
    expect(container.querySelectorAll("svg rect.u722-mk")).toHaveLength(2);
    expect(container.querySelectorAll("svg polygon.u722-mk")).toHaveLength(2);
    expect(container.querySelectorAll(".u722-mk.is-fill")).toHaveLength(3);
    expect(container.querySelectorAll(".u722-wrong")).toHaveLength(1);
    expect([...container.querySelectorAll(".u722-shape")].map((el) => el.textContent)).toEqual(["circle", "square", "triangle"]);
  });

  it("the sr list names all six vectors, and the one wrong-side Nepali positive is spoken as wrong side", () => {
    render(<Intuition722 values={values} />);
    const items = listItems();
    expect(items).toHaveLength(6);
    expect(items).toContain("Nepali, positive sentence, wrong side");
    expect(items.filter((t) => t.endsWith("wrong side"))).toHaveLength(1);
  });

  it("the hint says filled marks are positive, open marks negative, and + marks the positive side of the line", () => {
    const { container } = render(<Intuition722 values={values} />);
    const hint = [...container.querySelectorAll(".u722-hint")].at(-1).textContent;
    expect(hint).toMatch(/Filled marks are positive sentences and open marks are negative/);
    expect(hint).toMatch(/fitted on English/);
    expect(hint).toMatch(/\+ marks its positive side/);
  });

  it("the fieldset legend names the languages shown", () => {
    render(<Intuition722 values={values} />);
    expect(screen.getByRole("group", { name: "Languages shown" })).toBeInTheDocument();
  });
});

pointerAnnounceSuite(() => render(<Intuition722 values={values} />));
emptyDraftSuite(() => render(<Intuition722 values={values} />));

describe("See figure: six stages, one current box, the step's maths in a dialog", () => {
  const LABELS = ["English labels", "Fine-tune", "Line", "Apply", "Accuracy", "Gap and retention"];
  const FLOW_NAME = "Cross-lingual transfer from English labels to gap and retention, six stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("draws six stages in order under the flow's accessible name", () => {
    render(<See722 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(document.querySelectorAll(".flow-box")).toHaveLength(6);
  });

  it("at each step the matching box is current, and one arrow is lit after the first step", () => {
    const { rerender } = render(<See722 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See722 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
      expect(activeEdges(), `step ${step} edges`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box's dialog shows its own maths with the bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See722 step={5} values={values} animate={false} />);
    const want = {
      "Fine-tune": ["English vectors used: 2.", "Fitted weights: w = (1, 1), b = 0."],
      "Line": ["Line: x + y = 0", "Weights: w = (1, 1), b = 0."],
      "Apply": ["Hindi: 2 of 2 on the right side.", "Nepali: 1 of 2 on the right side.", "All languages: 5 of 6.", "Nepali positive vector (0.6, −0.9): 0.6 − 0.9 = −0.3; below zero, so it is called negative."],
      "Gap and retention": [
        "Hindi: gap 0.90 − 0.82 = 0.08",
        "Hindi: retention 0.82 / 0.90 = 0.9111",
        "Nepali: gap 0.90 − 0.70 = 0.20",
        "Nepali: retention 0.70 / 0.90 = 0.7778",
      ],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name}\\b`) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("SeeIt walks six captions, filled with numbers, and the step counter follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See722} values={values} label="Cross-lingual transfer: step by step" />);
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
    expect(captions[0]).toBe("Start with 2 labelled English vectors, positive or negative.");
    expect(captions[2]).toBe("The fitted line is x + y = 0.");
    expect(captions[3]).toContain("Hindi has 2 of 2 on the right side, Nepali 1 of 2.");
    expect(captions[4]).toContain("Hindi 0.82, Nepali 0.70, against English 0.90.");
    expect(captions[5]).toContain("Nepali has gap 0.20 and retention 0.7778; Hindi has gap 0.08 and retention 0.9111.");
  });

  it("Play is idle on load: the figure offers Play and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See722} values={values} label="Cross-lingual transfer: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("animate=false shows the end state: the last box is current", () => {
    render(<See722 step={5} values={values} animate={false} />);
    expect(current()).toEqual(["Gap and retention"]);
  });

  it("numberProblems is clean at every step, and no group or box name speaks maths", () => {
    const { container, rerender } = render(<See722 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See722 step={step} values={values} animate={false} />);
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
    const intuition = render(<Intuition722 values={values} />);
    expect(numberProblems(intuition.container)).toEqual([]);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See722 step={0} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });

  it("the printed retention and gap are the strings the subject test pins", () => {
    render(<Intuition722 values={values} />);
    expect(lineText()).toContain(values.f.keep.Nepali);
    expect(lineText()).toContain(values.a.gap.Nepali);
  });
});
