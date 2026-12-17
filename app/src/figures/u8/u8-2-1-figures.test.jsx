// 8.2.1 figures via real components: Intuition (picker, bar pairs, live line), See (7-stage flow, panels, SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-2-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-2-1.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition821 from "./u8-2-1-intuition.jsx";
import See821 from "./u8-2-1-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const pick = (word) => screen.getByRole("radio", { name: word });
const visual = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const gaps = () => [...document.querySelectorAll(".vbars-gaprow")].map((r) => r.textContent);

// The Intuition has radios only (no sliders or number boxes), so pointerAnnounceSuite and emptyDraftSuite do not apply.
describe("Intuition: pick a word", () => {
  it("is a labelled group with five radios, the explainer's word picked, and no image", () => {
    const { container } = render(<Intuition821 values={values} />);
    expect(screen.getByRole("group", { name: "Test a word the explainer names" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(["The", "film", "was", "not", "good"]);
    expect(pick("not")).toBeChecked();
    expect(screen.getAllByRole("radio").filter((r) => r.checked)).toHaveLength(1);
  });

  it("starts on the worked deletion: 0.92 to 0.4 on removal, 0.85 alone, drops 0.52 and 0.07", () => {
    render(<Intuition821 values={values} />);
    expect(visual()).toEqual(["0.92", "0.4", "0.52", "0.92", "0.85", "0.07"]);
    expect(gaps()[0]).toContain("comprehensiveness");
    expect(gaps()[1]).toContain("sufficiency");
    expect(screen.getByText(/The explainer names/).textContent).toBe("The explainer names not. Pick a word to test.");
  });

  it("the live line speaks the picked word and both scores once", () => {
    render(<Intuition821 values={values} />);
    expect(lives()).toEqual(["not: removing it leaves 0.4, comprehensiveness 0.52; keeping only it leaves 0.85, sufficiency 0.07."]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("picking film changes the bars, the drops and the live line", async () => {
    const user = userEvent.setup();
    render(<Intuition821 values={values} />);
    await user.click(pick("film"));
    expect(pick("film")).toBeChecked();
    expect(pick("not")).not.toBeChecked();
    expect(visual()).toEqual(["0.92", "0.9", "0.02", "0.92", "0.52", "0.4"]);
    expect(lives()).toEqual(["film: removing it leaves 0.9, comprehensiveness 0.02; keeping only it leaves 0.52, sufficiency 0.4."]);
  });

  it("a word that changes nothing shows a drop of 0, and the keyboard moves the pick", async () => {
    const user = userEvent.setup();
    render(<Intuition821 values={values} />);
    await user.click(pick("was"));
    expect(visual()[2]).toBe("0");
    pick("was").focus();
    await user.keyboard("{ArrowRight}");
    expect(pick("not")).toBeChecked();
  });

  it("every bar keeps one scale, so a bar's length follows its probability", async () => {
    const user = userEvent.setup();
    render(<Intuition821 values={values} />);
    const scale = (i) => Number(/scaleX\(([^)]+)\)/.exec(document.querySelectorAll(".vbars-visual .vbars-fill")[i].getAttribute("style"))[1]);
    expect(scale(0)).toBeCloseTo(0.92, 12);
    expect(scale(1)).toBeCloseTo(0.4, 12);
    await user.click(pick("good"));
    expect(scale(1)).toBeCloseTo(0.88, 12);
    expect(scale(3)).toBeCloseTo(0.3, 12);
  });

  it("prints a note that the probabilities are illustrative", () => {
    render(<Intuition821 values={values} />);
    expect(screen.getByText(/^Illustrative:/)).toBeInTheDocument();
  });

  it("the figure prints only real numbers, and its control and group names are plain", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition821 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const w of ["The", "film", "was", "good"]) {
      await user.click(pick(w));
      check(w);
    }
  });
});

describe("See figure: seven stages", () => {
  const STAGES = ["Review", "Model", "Explainer", "Rationale", "Remove it", "Keep only it", "Scores"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const panelOn = () => [...document.querySelectorAll(".u821-panel")].findIndex((p) => p.hasAttribute("data-on"));

  it("draws the seven stages in order under the flow's accessible name", () => {
    render(<See821 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Deletion test on the worked review/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See821 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See821 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See821 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("5 words");
    expect(subs()[1]).toBe("predict");
    rerender(<See821 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("P 0.92");
    rerender(<See821 step={2} values={values} animate={false} />);
    expect(subs()[2]).toBe("top: not");
    rerender(<See821 step={4} values={values} animate={false} />);
    expect(subs()[4]).toBe("P 0.4");
    rerender(<See821 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("P 0.85");
    rerender(<See821 step={6} values={values} animate={false} />);
    expect(subs()[6]).toBe("0.52, 0.07");
  });

  it("the panels switch with the step: review at 0 and 1, ranking at 2 and 3, probabilities at 4 and 5, scores at 6", () => {
    const { rerender } = render(<See821 step={0} values={values} animate={false} />);
    for (const [step, panel] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 2], [5, 2], [6, 3]]) {
      rerender(<See821 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(panel);
    }
  });

  it("only the panel in view is exposed: the others are aria-hidden", () => {
    render(<See821 step={4} values={values} animate={false} />);
    const hidden = [...document.querySelectorAll(".u821-panel")].map((p) => p.getAttribute("aria-hidden"));
    expect(hidden).toEqual(["true", "true", null, "true"]);
  });

  it("the full-text bar is empty before the model runs, the other two bars until their steps", () => {
    const { rerender } = render(<See821 step={0} values={values} animate={false} />);
    const first = () => document.querySelectorAll(".u821-panel")[0].querySelector(".vbars-val").textContent;
    expect(first()).toBe("not run yet");
    rerender(<See821 step={1} values={values} animate={false} />);
    expect(first()).toBe("0.92");
    const probs = () => [...document.querySelectorAll(".u821-panel")[2].querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent);
    rerender(<See821 step={4} values={values} animate={false} />);
    expect(probs()).toEqual(["0.92", "0.4", "not run yet"]);
    rerender(<See821 step={5} values={values} animate={false} />);
    expect(probs()).toEqual(["0.92", "0.4", "0.85"]);
  });

  it("the ranking panel lists the explainer's order and tags the rationale only from step 3, with an illustrative note", () => {
    const { rerender } = render(<See821 step={2} values={values} animate={false} />);
    const items = () => [...document.querySelectorAll(".u821-rank-item")].map((li) => li.textContent);
    expect(items()).toEqual(["1not", "2good", "3film", "4The", "5was"]);
    expect(document.querySelector(".u821-chip")).toBeNull();
    rerender(<See821 step={3} values={values} animate={false} />);
    expect(items()[0]).toBe("1notrationale");
    expect(screen.getByText(/^Illustrative: the ranking/)).toBeInTheDocument();
  });

  it("the scores panel prints both drops with their words", () => {
    render(<See821 step={6} values={values} animate={false} />);
    const panel = document.querySelectorAll(".u821-panel")[3];
    expect(panel.querySelectorAll(".vbars-gaprow")).toHaveLength(2);
    expect(panel.querySelectorAll(".vbars-gaprow")[0].textContent).toContain("comprehensiveness");
    expect(panel.querySelectorAll(".vbars-gaprow")[0].textContent).toContain("0.52");
    expect(panel.querySelectorAll(".vbars-gaprow")[1].textContent).toContain("sufficiency");
    expect(panel.querySelectorAll(".vbars-gaprow")[1].textContent).toContain("0.07");
  });

  it("a box with values opens its dialog: Remove it shows the text without the word and the drop", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See821 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Remove it\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Remove it" });
    expect(dialog.textContent).toContain("Text: The film was good");
    expect(dialog.textContent).toContain("0.92 - 0.4 = 0.52");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the Explainer dialog says its ranking is illustrative", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See821 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Explainer\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Explainer" });
    expect(dialog.textContent).toContain("Ranked words: not, good, film, The, was");
    expect(dialog.textContent).toContain("illustrative");
  });

  it("SeeIt walks seven captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See821} values={values} label="Deletion test: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("The model reads the review: The film was not good.");
    expect(captions[4]).toBe("Remove “not” and run the model again: P(negative) falls to 0.4.");
    expect(captions[6]).toContain("comprehensiveness 0.52, sufficiency 0.07");
  });

  it("Play is idle on load: step 1 of 7, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See821} values={values} label="Deletion test: idle on load" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("the panels keep one height: all four share a single grid cell", () => {
    render(<See821 step={0} values={values} animate={false} />);
    const cells = [...document.querySelectorAll(".u821-panel")];
    expect(cells).toHaveLength(4);
    expect(new Set(cells.map((c) => c.parentElement)).size).toBe(1);
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See821 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See821 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const intuition = render(<Intuition821 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(intuition.container)).not.toMatch(re);
    intuition.unmount();
    const see = render(<See821 step={6} values={values} animate={false} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(see.container)).not.toMatch(re);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });
});
