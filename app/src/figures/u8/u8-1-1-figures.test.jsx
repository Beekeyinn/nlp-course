// 8.1.1 figures through real components: Intuition (threshold slider, OutcomeTable, bars, message table, live line) and See (6-stage flow, class matrix, SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-1-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-1-1.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition811 from "./u8-1-1-intuition.jsx";
import See811 from "./u8-1-1-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const box = () => screen.getByRole("spinbutton", { name: "Threshold as a number" });
const setT = (v) => fireEvent.change(box(), { target: { value: String(v) } });
const counts = () => [...document.querySelectorAll(".otable-cell")].map((c) => c.textContent.replace(/, [a-z ]+$/, "").replace(/\s+/g, " ").trim());
const visual = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const outcomes = () => [...document.querySelectorAll(".u811-out")].map((el) => el.textContent);

describe("Intuition: the threshold slider", () => {
  it("is a labelled group with one slider and one number box, starting at 0.5, and no image", () => {
    const { container } = render(<Intuition811 values={values} />);
    expect(screen.getByRole("group", { name: "Move the threshold of a spam filter" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(box()).toHaveValue(0.5);
    expect(screen.getByText(/^Illustrative scores\./)).toBeInTheDocument();
  });

  it("at the start the table shows TP 4, FP 2, FN 1, TN 3 and the four bars read 0.6667, 0.8, 0.7273 and 0.7", () => {
    render(<Intuition811 values={values} />);
    expect(counts()).toEqual(["TP 4", "FN 1", "FP 2", "TN 3"]);
    expect(visual()).toEqual(["4/6 = 0.6667", "4/5 = 0.8", "0.7273", "7/10 = 0.7"]);
  });

  it("the live line speaks the threshold, the four counts and the four scores once", () => {
    render(<Intuition811 values={values} />);
    expect(lives()).toEqual(["Threshold 0.5: TP 4, FP 2, FN 1, TN 3. Precision 0.6667, recall 0.8, F1 0.7273, accuracy 0.7."]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("typing 0.8 flags two messages: precision 1, recall 0.4, and the live line follows", () => {
    render(<Intuition811 values={values} />);
    setT(0.8);
    expect(counts()).toEqual(["TP 2", "FN 3", "FP 0", "TN 5"]);
    expect(visual()[0]).toBe("2/2 = 1");
    expect(visual()[1]).toBe("2/5 = 0.4");
    expect(lives()[0]).toContain("Threshold 0.8: TP 2, FP 0, FN 3, TN 5.");
  });

  it("at 1 nothing is flagged, so precision prints 0 with its reason, never NaN", () => {
    const { container } = render(<Intuition811 values={values} />);
    setT(1);
    expect(counts()).toEqual(["TP 0", "FN 5", "FP 0", "TN 5"]);
    expect(visual()[0]).toBe("0 (nothing flagged)");
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
  });

  it("a value off the grid is refused with an alert and the threshold stays at 0.5", () => {
    render(<Intuition811 values={values} />);
    setT(0.34);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(lives()[0]).toContain("Threshold 0.5:");
  });

  it("the slider sets a step and Shift with an arrow moves by 0.2", async () => {
    const user = userEvent.setup();
    render(<Intuition811 values={values} />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "0.6" } });
    expect(lives()[0]).toContain("Threshold 0.6:");
    screen.getByRole("slider").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(lives()[0]).toContain("Threshold 0.8:");
  });

  it("the message table names each outcome in words and moves one row between 0.5 and 0.4", () => {
    render(<Intuition811 values={values} />);
    expect(outcomes()).toEqual(["TP", "TP", "FP", "TP", "TP", "FP", "TN", "FN", "TN", "TN"]);
    setT(0.4);
    expect(outcomes()).toEqual(["TP", "TP", "FP", "TP", "TP", "FP", "FP", "FN", "TN", "TN"]);
    expect(screen.getByRole("table", { name: "The ten messages, by score" })).toBeInTheDocument();
  });

  it("the Intuition table never marks a cell, so it reserves no Marked line", () => {
    render(<Intuition811 values={values} />);
    expect(document.querySelectorAll(".otable-pad")).toHaveLength(0);
    expect(document.querySelectorAll(".matrix-mark")).toHaveLength(0);
  });

  it("prints only real numbers at every threshold, with plain control and group names", () => {
    const { container } = render(<Intuition811 values={values} />);
    for (let i = 0; i <= 10; i += 1) {
      setT(i / 10);
      expect(numberProblems(container), `t=${i / 10}`).toEqual([]);
      expect(plainText(container)).not.toMatch(BLANK_TEXT);
      expect(lives()[0]).not.toMatch(BLANK_TEXT);
      expect(badNames(container)).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition811 values={values} />));
emptyDraftSuite(() => render(<Intuition811 values={values} />));

describe("See figure: six stages over eight steps", () => {
  const STAGES = ["Counts", "Precision", "Recall", "F1", "Per class", "Macro F1"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const panelOn = () => [...document.querySelectorAll(".u811s-panel")].findIndex((p) => p.hasAttribute("data-on"));
  const live = () => document.querySelectorAll(".u811s-panel")[panelOn()];
  const BOXES = ["Counts", "Precision", "Recall", "F1", "Per class", "Per class", "Per class", "Macro F1"];

  it("draws the six stages in order under the flow's accessible name", () => {
    render(<See811 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Precision, recall and F1 of the worked tagger/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each of the eight steps marks its own box current; the three class steps keep Per class lit", () => {
    const { rerender } = render(<See811 step={0} values={values} animate={false} />);
    for (let step = 0; step < 8; step += 1) {
      rerender(<See811 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([BOXES[step]]);
    }
  });

  it("one panel is on per step, in order, and the others are aria-hidden", () => {
    const { rerender } = render(<See811 step={0} values={values} animate={false} />);
    for (let step = 0; step < 8; step += 1) {
      rerender(<See811 step={step} values={values} animate={false} />);
      expect(panelOn()).toBe(step);
      const hidden = [...document.querySelectorAll(".u811s-panel")].map((p) => p.getAttribute("aria-hidden"));
      expect(hidden.filter((h) => h === null)).toHaveLength(1);
      expect(hidden[step]).toBeNull();
    }
  });

  it("all eight panels share one grid cell, so the controls never move", () => {
    render(<See811 step={0} values={values} animate={false} />);
    const cells = [...document.querySelectorAll(".u811s-panel")];
    expect(cells).toHaveLength(8);
    expect(new Set(cells.map((c) => c.parentElement)).size).toBe(1);
  });

  it("the tagger steps mark TP, FP, FN, then nothing, with the same four cells and the same pad count", () => {
    const { rerender } = render(<See811 step={0} values={values} animate={false} />);
    const marked = () => [...live().querySelectorAll(".matrix-mark")].length;
    const pads = () => live().querySelectorAll(".otable-pad").length;
    const cellText = () => [...live().querySelectorAll(".otable-cell")].map((c) => c.textContent.replace(/, [a-z ]+$/, "").trim());
    const expected = [[1, 3], [1, 3], [1, 3], [0, 4]];
    expected.forEach(([m, p], step) => {
      rerender(<See811 step={step} values={values} animate={false} />);
      expect(marked(), `step ${step} marks`).toBe(m);
      expect(pads(), `step ${step} pads`).toBe(p);
      expect(cellText(), `step ${step}`).toEqual(["TP 6", "FN 4", "FP 2", "TN not counted"]);
    });
  });

  it("the tagger steps mark the TP, FP and FN cells in turn, and F1 marks none", () => {
    const { rerender } = render(<See811 step={0} values={values} animate={false} />);
    const markedName = () => [...live().querySelectorAll(".matrix-mark")].map((m) => m.closest("td").querySelector(".otable-name").textContent);
    expect(markedName()).toEqual(["TP"]);
    rerender(<See811 step={1} values={values} animate={false} />);
    expect(markedName()).toEqual(["FP"]);
    rerender(<See811 step={2} values={values} animate={false} />);
    expect(markedName()).toEqual(["FN"]);
    rerender(<See811 step={3} values={values} animate={false} />);
    expect(markedName()).toEqual([]);
  });

  it("the arrow into a box lights with its step: steps 1 to 3 and 7 light one arrow, steps 0, 4, 5 and 6 none", () => {
    const { rerender } = render(<See811 step={0} values={values} animate={false} />);
    const lit = [0, 1, 1, 1, 0, 0, 0, 1];
    for (let step = 0; step < 8; step += 1) {
      rerender(<See811 step={step} values={values} animate={false} />);
      expect(document.querySelectorAll(".flow-edge[data-active]").length, `step ${step}`).toBe(lit[step]);
    }
  });

  it("the tagger lines print the live arithmetic", () => {
    const { rerender } = render(<See811 step={0} values={values} animate={false} />);
    const line = () => live().querySelector(".u811s-line").textContent;
    expect(line()).toBe("Returned 8, right 6, missed 4.");
    rerender(<See811 step={1} values={values} animate={false} />);
    expect(line()).toBe("P = 6 / 8 = 0.75");
    rerender(<See811 step={2} values={values} animate={false} />);
    expect(line()).toBe("R = 6 / 10 = 0.6");
    rerender(<See811 step={3} values={values} animate={false} />);
    expect(line()).toBe("F1 = 0.9 / 1.35 = 0.6667");
  });

  it("each class step boxes that class's true positives and says the class's scores", () => {
    const { rerender } = render(<See811 step={4} values={values} animate={false} />);
    const tp = () => [...live().querySelectorAll(".u811s-cell[data-tp]")].map((c) => c.firstChild.textContent);
    expect(tp()).toEqual(["9"]);
    expect(live().querySelector(".u811s-line").textContent).toBe("Class A: precision 0.6923, recall 0.9, F1 0.7826.");
    rerender(<See811 step={5} values={values} animate={false} />);
    expect(tp()).toEqual(["4"]);
    expect(live().querySelector(".u811s-line").textContent).toBe("Class B: precision 0.5000, recall 0.5, F1 0.5000.");
    rerender(<See811 step={6} values={values} animate={false} />);
    expect(tp()).toEqual(["2"]);
    expect(live().querySelector(".u811s-line").textContent).toContain("Class C: precision 0.6667, recall 0.3333, F1 0.4444.");
  });

  it("every matrix cell carries a screen-reader role, so shading is never the only signal", () => {
    render(<See811 step={4} values={values} animate={false} />);
    const roles = [...live().querySelectorAll(".u811s-cell .sr-only")].map((s) => s.textContent);
    expect(roles).toHaveLength(9);
    expect(roles.filter((r) => /true positive/.test(r))).toHaveLength(1);
    expect(roles.filter((r) => /false negative/.test(r))).toHaveLength(2);
    expect(roles.filter((r) => /false positive/.test(r))).toHaveLength(2);
  });

  it("the last step shows the class F1 bars, the macro mean and the accuracy with the gap", () => {
    render(<See811 step={7} values={values} animate={false} />);
    const bars = [...live().querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent);
    expect(bars.slice(0, 5)).toEqual(["0.7826", "0.5000", "0.4444", "0.5757", "0.625"]);
    expect(live().querySelector(".vbars-gaprow").textContent).toContain("0.0493");
  });

  it("a box with values opens its dialog: Precision shows the fraction, Escape closes it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See811 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Precision\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Precision" });
    expect(dialog.textContent).toContain("P = 6 / 8 = 0.75.");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("SeeIt walks eight captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See811} values={values} label="Precision, recall and F1: step by step" />);
    const captions = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      expect(current()).toEqual([BOXES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toContain("TP = 6, FP = 2 and FN = 4");
    expect(captions[7]).toContain("macro F1, 0.5757, below the accuracy 0.625");
  });

  it("Play is idle on load: step 1 of 8, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See811} values={values} label="Precision, recall and F1: idle on load" />);
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("a step past the end is held at the last panel and a negative step at the first", () => {
    const { rerender } = render(<See811 step={99} values={values} animate={false} />);
    expect(panelOn()).toBe(7);
    rerender(<See811 step={-3} values={values} animate={false} />);
    expect(panelOn()).toBe(0);
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See811 step={0} values={values} animate={false} />);
    for (let step = 0; step < 8; step += 1) {
      rerender(<See811 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const a = render(<Intuition811 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(a.container)).not.toMatch(re);
    a.unmount();
    const b = render(<See811 step={7} values={values} animate={false} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(b.container)).not.toMatch(re);
  });
});
