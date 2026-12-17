// 8.3.1 figures via real components: Intuition (two sliders, bars, live line), See (7-stage flow, panels, SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-3-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-3-1.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition831 from "./u8-3-1-intuition.jsx";
import See831 from "./u8-3-1-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const visual = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const range = (name) => screen.getByRole("slider", { name: new RegExp(`^${name}`) });
const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const scale = (i) => Number(/scaleX\(([^)]+)\)/.exec(document.querySelectorAll(".vbars-visual .vbars-fill")[i].getAttribute("style"))[1]);

describe("Intuition: a rare slice", () => {
  it("is a labelled group with two sliders and no image", () => {
    const { container } = render(<Intuition831 values={values} />);
    expect(screen.getByRole("group", { name: "A rare slice and the overall accuracy" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(range("Rare slice size")).toHaveValue("100");
    expect(range("Rare slice accuracy")).toHaveValue("0.5");
  });

  it("starts on the worked slices: 0.95, 0.5, overall 0.905, shares 10 and 52.6 percent", () => {
    render(<Intuition831 values={values} />);
    expect(visual()).toEqual(["0.95", "0.5", "0.905", "overall minus rare slice +0.405", "10 percent", "52.6 percent"]);
    expect(document.querySelector(".vbars-gaprow").textContent).toContain("gap between Rare slice, 100 cases and Overall");
    expect(screen.getByText("50 of the 95 errors come from the rare slice.")).toBeInTheDocument();
  });

  it("prints a note that the slices are illustrative, and labels both sliders illustrative", () => {
    render(<Intuition831 values={values} />);
    expect(screen.getByText(/^Illustrative\./)).toBeInTheDocument();
    expect(screen.getByText("Rare slice size in cases (illustrative)")).toBeInTheDocument();
    expect(screen.getByText("Rare slice accuracy (illustrative)")).toBeInTheDocument();
  });

  it("each slider has its own live line, and each speaks both settings", () => {
    render(<Intuition831 values={values} />);
    const start = "Rare slice 100 cases at accuracy 0.5: overall accuracy 0.905. The rare slice is 10 percent of the cases and 52.6 percent of the errors.";
    expect(lives()).toEqual([start, start]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(2);
  });

  it("a bigger rare slice lowers the overall accuracy and raises the share of errors", () => {
    render(<Intuition831 values={values} />);
    fireEvent.change(range("Rare slice size"), { target: { value: "300" } });
    // 700 common at 0.95, 300 rare at 0.5: (665 + 150) / 1000 = 0.815; errors 35 and 150
    expect(visual()).toEqual(["0.95", "0.5", "0.815", "overall minus rare slice +0.315", "30 percent", "81.1 percent"]);
    expect(lives()[0]).toBe("Rare slice 300 cases at accuracy 0.5: overall accuracy 0.815. The rare slice is 30 percent of the cases and 81.1 percent of the errors.");
    expect(screen.getByText("150 of the 185 errors come from the rare slice.")).toBeInTheDocument();
  });

  it("a better rare slice lifts the overall accuracy", () => {
    render(<Intuition831 values={values} />);
    fireEvent.change(range("Rare slice accuracy"), { target: { value: "0.9" } });
    // (855 + 90) / 1000 = 0.945; gap 0.945 - 0.9
    expect(visual()[2]).toBe("0.945");
    expect(visual()[3]).toBe("overall minus rare slice +0.045");
    expect(lives()[1]).toContain("overall accuracy 0.945");
    expect(lives()[0]).toContain("overall accuracy 0.905");
  });

  it("a rare slice above the overall accuracy prints a negative gap without a plus sign", () => {
    render(<Intuition831 values={values} />);
    fireEvent.change(range("Rare slice accuracy"), { target: { value: "1" } });
    expect(visual()[3]).toBe("overall minus rare slice −0.045"); // (855 + 100) / 1000 = 0.955, 0.955 - 1
  });

  it("no rare cases: the rare bar says no cases, the gap row goes, and the shares are 0 percent", () => {
    render(<Intuition831 values={values} />);
    fireEvent.change(range("Rare slice size"), { target: { value: "0" } });
    expect(visual()).toEqual(["0.95", "no cases", "0.95", "0 percent", "0 percent"]);
    expect(document.querySelector(".vbars-gaprow")).toBeNull();
    expect(screen.getByText("0 of the 50 errors come from the rare slice.")).toBeInTheDocument();
  });

  it("Shift with an arrow moves the size by a big step and announces it", async () => {
    const user = userEvent.setup();
    render(<Intuition831 values={values} />);
    range("Rare slice size").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(range("Rare slice size")).toHaveValue("300"); // 100 + a big step of 200
    expect(lives()[0]).toContain("Rare slice 300 cases");
  });

  it("every bar keeps one scale from 0 to 1, so a bar's length follows its accuracy", () => {
    render(<Intuition831 values={values} />);
    expect(scale(0)).toBeCloseTo(0.95, 12);
    expect(scale(1)).toBeCloseTo(0.5, 12);
    expect(scale(2)).toBeCloseTo(0.905, 12);
    expect(scale(3)).toBeCloseTo(0.1, 12);
    expect(scale(4)).toBeCloseTo(50 / 95, 12);
  });

  it("the overall bar is marked in words, not by colour alone", () => {
    render(<Intuition831 values={values} />);
    expect(document.querySelector(".vbars-row[data-mark] .vbars-chip").textContent).toBe("overall");
  });

  it("the figure prints only real numbers at every size and accuracy, and its control and group names are plain", () => {
    const { container } = render(<Intuition831 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const size of ["0", "100", "500"]) {
      for (const acc of ["0", "0.5", "1"]) {
        fireEvent.change(range("Rare slice size"), { target: { value: size } });
        fireEvent.change(range("Rare slice accuracy"), { target: { value: acc } });
        check(`${size} at ${acc}`);
      }
    }
  });

  it("the number boxes are named after their sliders", () => {
    render(<Intuition831 values={values} />);
    expect(box("Rare slice size")).toBeInTheDocument();
    expect(box("Rare slice accuracy")).toBeInTheDocument();
  });
});

describe("See figure: seven stages", () => {
  const STAGES = ["Clean run", "Add typos", "Perturbed run", "Drop", "Slices", "Overall", "Regression suite"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const panelOn = () => [...document.querySelectorAll(".u831-panel")].findIndex((p) => p.hasAttribute("data-on"));
  const panelVals = (i) => [...document.querySelectorAll(".u831-panel")[i].querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent);

  it("draws the seven stages in order under the flow's accessible name", () => {
    render(<See831 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Robustness check of the worked test set/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See831 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See831 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See831 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("accuracy 0.92");
    expect(subs()[3]).toBe("subtract");
    rerender(<See831 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("great to graet");
    rerender(<See831 step={2} values={values} animate={false} />);
    expect(subs()[2]).toBe("accuracy 0.78");
    rerender(<See831 step={3} values={values} animate={false} />);
    expect(subs()[3]).toBe("drop 0.14");
    rerender(<See831 step={4} values={values} animate={false} />);
    expect(subs()[4]).toBe("900 and 100 cases");
    rerender(<See831 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("accuracy 0.905");
    rerender(<See831 step={6} values={values} animate={false} />);
    expect(subs()[6]).toBe("95 cases");
  });

  it("one panel per step, so the panel in view follows the step", () => {
    const { rerender } = render(<See831 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See831 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(step);
    }
  });

  it("only the panel in view is exposed: the others are aria-hidden", () => {
    render(<See831 step={3} values={values} animate={false} />);
    const hidden = [...document.querySelectorAll(".u831-panel")].map((p) => p.getAttribute("aria-hidden"));
    expect(hidden).toEqual(["true", "true", "true", null, "true", "true", "true"]);
  });

  it("the panels print the worked numbers: clean, both, drop, slices, weighted, failures", () => {
    render(<See831 step={0} values={values} animate={false} />);
    expect(panelVals(0)).toEqual(["0.92"]);
    expect(panelVals(2)).toEqual(["0.92", "0.78"]);
    expect(panelVals(3)).toEqual(["0.92", "0.78", "0.14, 15.2 percent of the clean score"]);
    expect(panelVals(4)).toEqual(["0.95", "0.5"]);
    expect(panelVals(5)).toEqual(["855 of 900 = 0.95", "50 of 100 = 0.5", "905 of 1000 = 0.905"]);
    expect(panelVals(6)).toEqual(["45 of 900 cases", "50 of 100 cases"]);
  });

  it("the typo panel lists the illustrative before and after sentences", () => {
    render(<See831 step={1} values={values} animate={false} />);
    const panel = document.querySelectorAll(".u831-panel")[1];
    expect(panel.textContent).toContain("Illustrative inputs before and after a harmless typo");
    expect(panel.textContent).toContain("The food was great");
    expect(panel.textContent).toContain("The food was graet");
  });

  it("the failures panel says the rare slice is 10 percent of the cases and 52.6 percent of the errors", () => {
    render(<See831 step={6} values={values} animate={false} />);
    expect(document.querySelectorAll(".u831-panel")[6].textContent).toContain("The rare slice is 10 percent of the cases and 52.6 percent of the errors (50 / 95 = 0.5263).");
  });

  it("a box with values opens its dialog: Overall shows the weighted sum", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See831 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Overall\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Overall" });
    expect(dialog.textContent).toContain("900 × 0.95 = 855");
    expect(dialog.textContent).toContain("(855 + 50) / 1000 = 0.905");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the Add typos dialog says its edits are illustrative", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See831 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Add typos\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Add typos" });
    expect(dialog.textContent).toContain("Illustrative edits");
    expect(dialog.textContent).toContain("I love this phone to I lvoe this phone");
  });

  it("SeeIt walks seven captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See831} values={values} label="Robustness check: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Run the model on the clean test set: accuracy 0.92.");
    expect(captions[6]).toBe("Keep the 95 failing cases as a regression suite: 50 of them come from the rare slice.");
  });

  it("Play is idle on load: step 1 of 7, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See831} values={values} label="Robustness check: idle on load" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("the panels keep one height: all seven share a single grid cell", () => {
    render(<See831 step={0} values={values} animate={false} />);
    const cells = [...document.querySelectorAll(".u831-panel")];
    expect(cells).toHaveLength(7);
    expect(new Set(cells.map((c) => c.parentElement)).size).toBe(1);
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See831 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See831 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const intuition = render(<Intuition831 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(intuition.container)).not.toMatch(re);
    intuition.unmount();
    const see = render(<See831 step={6} values={values} animate={false} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(see.container)).not.toMatch(re);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });
});

pointerAnnounceSuite(() => render(<Intuition831 values={values} />), { every: true });
emptyDraftSuite(() => render(<Intuition831 values={values} />));
