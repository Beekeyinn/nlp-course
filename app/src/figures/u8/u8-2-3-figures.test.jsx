// 8.2.3 figures via real components: Intuition (three score sliders, occlusion and Shapley bars, live line), See (7-stage flow, panels, SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-2-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-2-3.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition823 from "./u8-2-3-intuition.jsx";
import See823 from "./u8-2-3-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const range = (name) => screen.getByRole("slider", { name });
const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const groups = () => [...document.querySelectorAll(".vbars")];
// printed values of one ValueBars group, by its accessible name
const vals = (name) => [...screen.getByRole("group", { name }).querySelectorAll(".vbars-visual .vbars-row:not(.vbars-gaprow) .vbars-val")].map((el) => el.textContent);
const gap = (name) => screen.getByRole("group", { name }).querySelector(".vbars-gaprow").textContent;
const SIGN = "−";

describe("Intuition: three scores", () => {
  it("is a labelled group with three sliders and three number boxes, no image, no radio", () => {
    const { container } = render(<Intuition823 values={values} />);
    expect(screen.getByRole("group", { name: "Share a prediction between two words" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider").map((s) => s.getAttribute("aria-label") ?? s.labels[0].textContent)).toEqual(["Score with only not", "Score with only bad", "Score with both words"]);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(3);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it("starts on the worked review: 0.4, 0.15 and 0.7, with the neither-word score printed", () => {
    render(<Intuition823 values={values} />);
    expect(range("Score with only not").value).toBe("0.4");
    expect(box("Score with only bad").value).toBe("0.15");
    expect(box("Score with both words").value).toBe("0.70");
    expect(screen.getByText(/^Illustrative scores\./)).toBeInTheDocument();
    expect(screen.getByText(/gives 0\.5 to an input with neither word/)).toBeInTheDocument();
  });

  it("occlusion 0.55, 0.3, sum 0.85 against the shift 0.2; Shapley 0.225, minus 0.025, sum and shift 0.2", () => {
    render(<Intuition823 values={values} />);
    expect(vals("Occlusion scores against the shift")).toEqual(["+0.55", "+0.3", "+0.85", "+0.2"]);
    expect(vals("Shapley values against the shift")).toEqual(["+0.225", `${SIGN}0.025`, "+0.2", "+0.2"]);
  });

  it("a negative score carries the word negative as well as its sign", () => {
    render(<Intuition823 values={values} />);
    const bars = screen.getByRole("group", { name: "Shapley values against the shift" });
    const rows = [...bars.querySelectorAll(".vbars-visual .vbars-row")];
    expect(rows[1].textContent).toContain("negative");
    expect(rows[0].textContent).not.toContain("negative");
    expect(rows[2].textContent).not.toContain("negative");
  });

  it("the brackets read the gap between sum and shift: 0.65 for occlusion, 0 for Shapley", () => {
    render(<Intuition823 values={values} />);
    expect(gap("Occlusion scores against the shift")).toContain("0.65");
    expect(gap("Occlusion scores against the shift")).toContain("gap");
    expect(gap("Shapley values against the shift")).toContain("0");
    expect(gap("Shapley values against the shift")).not.toContain("0.");
  });

  it("the Shapley sum equals the shift for any three scores, the occlusion sum does not", () => {
    render(<Intuition823 values={values} />);
    fireEvent.change(range("Score with only not"), { target: { value: "0.9" } });
    fireEvent.change(range("Score with only bad"), { target: { value: "0.6" } });
    fireEvent.change(range("Score with both words"), { target: { value: "1" } });
    // by hand: shift 1 - 0.5 = 0.5; occlusion 1 - 0.6 and 1 - 0.9; phi not 0.5 * ((0.9 - 0.5) + (1 - 0.6))
    expect(vals("Shapley values against the shift")).toEqual(["+0.4", "+0.1", "+0.5", "+0.5"]);
    expect(vals("Occlusion scores against the shift")).toEqual(["+0.4", "+0.1", "+0.5", "+0.5"]);
    fireEvent.change(range("Score with only bad"), { target: { value: "0.2" } });
    expect(vals("Occlusion scores against the shift")).toEqual(["+0.8", "+0.1", "+0.9", "+0.5"]);
    expect(gap("Occlusion scores against the shift")).toContain("0.4");
    expect(vals("Shapley values against the shift")[2]).toBe(vals("Shapley values against the shift")[3]);
  });

  it("every bar keeps one scale, so a bar's length follows its score", () => {
    render(<Intuition823 values={values} />);
    const scale = (name, i) => Number(/scaleX\(([^)]+)\)/.exec(screen.getByRole("group", { name }).querySelectorAll(".vbars-visual .vbars-fill")[i].getAttribute("style"))[1]);
    expect(scale("Occlusion scores against the shift", 0)).toBeCloseTo(0.55 / 2, 12);
    expect(scale("Occlusion scores against the shift", 2)).toBeCloseTo(0.85 / 2, 12);
    expect(scale("Shapley values against the shift", 2)).toBeCloseTo(0.2 / 2, 12);
  });

  it("the number box and Shift with an arrow move a score; a bad typed value alerts and keeps the last good one", async () => {
    const user = userEvent.setup();
    render(<Intuition823 values={values} />);
    range("Score with both words").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(range("Score with both words").value).toBe("0.9");
    const b = box("Score with only not");
    await user.clear(b);
    await user.type(b, "0.3");
    expect(range("Score with only not").value).toBe("0.3");
    await user.clear(b);
    await user.type(b, "0.33");
    expect(screen.getByRole("alert").textContent).toMatch(/steps of 0\.05/);
    expect(range("Score with only not").value).toBe("0.3");
  });

  it("the live line speaks all four scores, both methods and the shift once", () => {
    render(<Intuition823 values={values} />);
    expect(lives()).toEqual([
      `Neither word 0.5, only not 0.4, only bad 0.15, both 0.7. Occlusion: not +0.55, bad +0.3, sum +0.85. Shapley: not +0.225, bad ${SIGN}0.025, sum +0.2. The shift is +0.2.`,
    ]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("the live line follows a change", () => {
    render(<Intuition823 values={values} />);
    fireEvent.change(range("Score with both words"), { target: { value: "0.5" } });
    expect(lives()[0]).toContain("both 0.5.");
    expect(lives()[0]).toContain("The shift is 0.");
  });

  it("prints no real-model claim: the scores are labelled illustrative", () => {
    render(<Intuition823 values={values} />);
    expect(screen.getByText(/^Illustrative scores\./)).toBeInTheDocument();
  });

  it("the figure prints only real numbers, and its control and group names are plain", () => {
    const { container } = render(<Intuition823 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    fireEvent.change(range("Score with only bad"), { target: { value: "1" } });
    check("bad 1");
    fireEvent.change(range("Score with only not"), { target: { value: "0" } });
    check("not 0");
  });
});

describe("See figure: seven stages", () => {
  const STAGES = ["Scores", "Order 1", "Order 2", "Add gains", "Shapley", "Sum", "Occlusion"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const panelOn = () => [...document.querySelectorAll(".u823-panel")].findIndex((p) => p.hasAttribute("data-on"));
  const off = (root) => [...root.querySelectorAll("[data-off]")];

  it("draws the seven stages in order under the flow's accessible name", () => {
    render(<See823 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Shapley values and occlusion on the worked review/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See823 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See823 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(document.querySelectorAll(".flow-edge[data-active]").length, `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See823 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("four scores");
    expect(subs()[1]).toBe("not then bad");
    rerender(<See823 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("−0.1, 0.3");
    rerender(<See823 step={2} values={values} animate={false} />);
    expect(subs()[2]).toBe("−0.35, 0.55");
    rerender(<See823 step={3} values={values} animate={false} />);
    expect(subs()[3]).toBe("0.45, −0.05");
    rerender(<See823 step={4} values={values} animate={false} />);
    expect(subs()[4]).toBe("0.225, −0.025");
    rerender(<See823 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("0.2");
    rerender(<See823 step={6} values={values} animate={false} />);
    expect(subs()[6]).toBe("0.55, 0.3");
  });

  it("the panels switch with the step: scores at 0, gains at 1 and 2, the word table at 3 and 4, the bars at 5 and 6", () => {
    const { rerender } = render(<See823 step={0} values={values} animate={false} />);
    for (const [step, panel] of [[0, 0], [1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3]]) {
      rerender(<See823 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(panel);
    }
  });

  it("only the panel in view is exposed: the others are aria-hidden", () => {
    render(<See823 step={3} values={values} animate={false} />);
    expect([...document.querySelectorAll(".u823-panel")].map((p) => p.getAttribute("aria-hidden"))).toEqual(["true", "true", null, "true"]);
  });

  it("the scores panel prints the four scores and says they are illustrative", () => {
    render(<See823 step={0} values={values} animate={false} />);
    const panel = document.querySelectorAll(".u823-panel")[0];
    expect([...panel.querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent)).toEqual(["0.5", "0.4", "0.15", "0.7"]);
    expect(within(panel).getByText(/^Illustrative:/)).toBeInTheDocument();
  });

  it("the gains table fills one order per step, with signed gains, and keeps its rows", () => {
    const { rerender } = render(<See823 step={1} values={values} animate={false} />);
    const panel = () => document.querySelectorAll(".u823-panel")[1];
    const rows = () => [...panel().querySelectorAll("tbody tr")];
    expect(rows()).toHaveLength(4);
    expect(rows().map((r) => r.hasAttribute("data-off"))).toEqual([false, false, true, true]);
    expect(rows().map((r) => r.children[4].textContent)).toEqual([`${SIGN}0.1`, "+0.3", `${SIGN}0.35`, "+0.55"]);
    expect(rows()[0].children[0].textContent).toBe("not, then bad");
    rerender(<See823 step={2} values={values} animate={false} />);
    expect(rows().map((r) => r.hasAttribute("data-off"))).toEqual([false, false, false, false]);
    for (const r of rows()) expect(r.getAttribute("aria-hidden")).toBeNull();
  });

  it("the word table shows gains, then the total at step 3 and the Shapley value at step 4", () => {
    const { rerender } = render(<See823 step={3} values={values} animate={false} />);
    const panel = () => document.querySelectorAll(".u823-panel")[2];
    const cells = () => [...panel().querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => c.textContent));
    expect(cells()).toEqual([
      ["not", `${SIGN}0.1`, "+0.55", "+0.45", "+0.225"],
      ["bad", "+0.3", `${SIGN}0.35`, `${SIGN}0.05`, `${SIGN}0.025`],
    ]);
    // step 3: the Shapley column is hidden, the total shows
    expect(off(panel()).map((e) => e.textContent)).toEqual(["Shapley value", "+0.225", `${SIGN}0.025`]);
    rerender(<See823 step={4} values={values} animate={false} />);
    expect(off(panel())).toHaveLength(0);
  });

  it("the bars panel: Shapley sum equals the shift; occlusion appears only at step 6", () => {
    const { rerender } = render(<See823 step={5} values={values} animate={false} />);
    const panel = () => document.querySelectorAll(".u823-panel")[3];
    expect(off(panel())).toHaveLength(1);
    expect(panel().querySelector("[data-off]").textContent).toContain("Occlusion");
    rerender(<See823 step={6} values={values} animate={false} />);
    expect(off(panel())).toHaveLength(0);
    expect(vals("Shapley values against the shift")).toEqual(["+0.225", `${SIGN}0.025`, "+0.2", "+0.2"]);
    expect(vals("Occlusion scores against the shift")).toEqual(["+0.55", "+0.3", "+0.85", "+0.2"]);
  });

  it("a box with values opens its dialog: Occlusion shows the removal sums, Scores says illustrative", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See823 step={6} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Occlusion\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Occlusion" });
    expect(dialog.textContent).toContain("not: 0.7 - 0.15 = 0.55");
    expect(dialog.textContent).toContain("Sum: 0.55 + 0.3 = 0.85");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: /^Scores\b/ }));
    expect(screen.getByRole("dialog", { name: "Scores" }).textContent).toContain("illustrative");
  });

  it("SeeIt walks seven captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See823} values={values} label="Feature attribution: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toContain("0.5 with neither word, 0.4 with only not, 0.15 with only bad and 0.7 with both");
    expect(captions[4]).toContain("0.225 for not and -0.025 for bad");
    expect(captions[6]).toContain("add up to 0.85");
  });

  it("Play is idle on load: step 1 of 7, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See823} values={values} label="Feature attribution: idle on load" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("each table sits in a scroll box, so a narrow screen scrolls it rather than breaking words", () => {
    render(<See823 step={3} values={values} animate={false} />);
    const tables = [...document.querySelectorAll("table.u823-table")];
    expect(tables).toHaveLength(2);
    for (const t of tables) expect(t.parentElement.className).toBe("u823-scroll");
  });

  it("the panels keep one height: all four share a single grid cell", () => {
    render(<See823 step={0} values={values} animate={false} />);
    const cells = [...document.querySelectorAll(".u823-panel")];
    expect(cells).toHaveLength(4);
    expect(new Set(cells.map((c) => c.parentElement)).size).toBe(1);
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See823 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See823 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const intuition = render(<Intuition823 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(intuition.container)).not.toMatch(re);
    intuition.unmount();
    const see = render(<See823 step={6} values={values} animate={false} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(see.container)).not.toMatch(re);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(groups().length).toBeGreaterThan(0);
  });
});

pointerAnnounceSuite(() => render(<Intuition823 values={values} />));
emptyDraftSuite(() => render(<Intuition823 values={values} />));
