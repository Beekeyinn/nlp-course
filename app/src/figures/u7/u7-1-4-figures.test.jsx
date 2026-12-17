// 7.1.4 figures through their real components: Intuition (drop-stop-words checkbox, counted words, score bars, live line) and See (seven-stage Flow, then the panels and SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u7/text/u7-1-4.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-1-4.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition714 from "./u7-1-4-intuition.jsx";
import See714 from "./u7-1-4-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const dropBox = () => screen.getByRole("checkbox", { name: "Drop stop words" });
const items = () => [...document.querySelectorAll(".u714-item")].map((li) => li.querySelector(".u714-words").textContent);
const line = () => document.querySelector(".u714-line").textContent;
const barValues = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const barScale = (i) => Number(/scaleX\(([^)]+)\)/.exec(document.querySelectorAll(".vbars-visual .vbars-fill")[i].getAttribute("style"))[1]);

describe("Intuition: drop stop words", () => {
  it("is a labelled group with one checkbox, on at the start, and no image", () => {
    const { container } = render(<Intuition714 values={values} />);
    expect(screen.getByRole("group", { name: "Score sentences by word frequency" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(dropBox()).toBeChecked();
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("starts on the dropped counts: each sentence lists its content words with their counts", () => {
    render(<Intuition714 values={values} />);
    expect(items()).toEqual([
      "nepal ×2, many ×2, tall ×1, mountains ×2",
      "many ×2, people ×1, nepal ×2, visit ×1, mountains ×2, trekking ×1, climbing ×1",
      "kathmandu ×1, capital ×1",
    ]);
    expect(line()).toBe("Counted more than once: nepal 2, many 2, mountains 2.");
  });

  it("the bars print the sum, the word count and the mean, and mark the chosen sentence by word", () => {
    render(<Intuition714 values={values} />);
    expect(barValues()).toEqual(["7 / 4 = 1.75", "10 / 7 = 1.4286", "2 / 2 = 1"]);
    expect(document.querySelectorAll(".vbars-chip")).toHaveLength(1);
    expect(document.querySelector('[data-mark] .vbars-label').textContent).toContain("Sentence 1chosen");
  });

  it("the live line speaks the scores and the chosen sentence once", () => {
    render(<Intuition714 values={values} />);
    expect(lives()).toEqual(["Stop words dropped: scores 1.75, 1.4286, 1; sentence 1 is chosen."]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("unticking the box keeps the stop words: the counts, the scores and the live line change", async () => {
    const user = userEvent.setup();
    render(<Intuition714 values={values} />);
    await user.click(dropBox());
    expect(dropBox()).not.toBeChecked();
    expect(items()[2]).toBe("kathmandu ×1, is ×1, the ×2, capital ×1");
    expect(line()).toBe("Counted more than once: nepal 2, many 2, mountains 2, the 2.");
    expect(barValues()).toEqual(["8 / 5 = 1.6", "15 / 11 = 1.3636", "5 / 4 = 1.25"]);
    expect(lives()).toEqual(["Stop words kept: scores 1.6, 1.3636, 1.25; sentence 1 is chosen."]);
  });

  it("the bars share one scale in both modes, so a bar keeps its length when only the words change", async () => {
    const user = userEvent.setup();
    render(<Intuition714 values={values} />);
    expect(barScale(0)).toBeCloseTo(1, 12);
    expect(barScale(1)).toBeCloseTo(values.on.scores[1] / values.on.scores[0], 12);
    await user.click(dropBox());
    expect(barScale(0)).toBeCloseTo(values.off.scores[0] / values.on.scores[0], 12);
    expect(barScale(2)).toBeCloseTo(values.off.scores[2] / values.on.scores[0], 12);
  });

  it("the figure prints only real numbers, and its control and group names are plain", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition714 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    await user.click(dropBox());
    check("kept");
  });
});

describe("See figure: seven stages", () => {
  const STAGES = ["Document", "Split", "Stop words", "Count", "Score", "Pick", "ROUGE-1"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("draws the seven stages in order under the flow's accessible name", () => {
    render(<See714 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Frequency summary of the worked document/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See714 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See714 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See714 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("3 sentences");
    expect(subs()[1]).toBe("cut at full stops");
    rerender(<See714 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("5, 11, 4 words");
    rerender(<See714 step={2} values={values} animate={false} />);
    expect(subs()[2]).toBe("4, 7, 2 left");
    rerender(<See714 step={4} values={values} animate={false} />);
    expect(subs()[3]).toBe("highest count 2");
    expect(subs()[4]).toBe("1.75, 1.4286, 1");
    rerender(<See714 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("sentence 1");
    rerender(<See714 step={6} values={values} animate={false} />);
    expect(subs()[6]).toBe("P 0.6, R 0.4286");
  });

  it("the panels switch with the step: the list to step 3, the bars at 4 and 5, the overlap at 6", () => {
    const panelOn = () => [...document.querySelectorAll(".u714-panel")].findIndex((p) => p.hasAttribute("data-on"));
    const { rerender } = render(<See714 step={0} values={values} animate={false} />);
    for (const [step, panel] of [[0, 0], [3, 0], [4, 1], [5, 1], [6, 2]]) {
      rerender(<See714 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(panel);
    }
  });

  it("the chosen mark appears on the bars only from the Pick step", () => {
    const { rerender } = render(<See714 step={4} values={values} animate={false} />);
    expect(document.querySelectorAll(".vbars-chip")).toHaveLength(0);
    rerender(<See714 step={5} values={values} animate={false} />);
    expect(document.querySelectorAll(".vbars-chip")).toHaveLength(1);
  });

  it("the overlap panel is shown only at the last step, and its shared words and ratios are printed then", () => {
    const overlap = () => document.querySelectorAll(".u714-panel")[2];
    const { rerender } = render(<See714 step={5} values={values} animate={false} />);
    expect(overlap().getAttribute("aria-hidden")).toBe("true");
    expect(overlap().hasAttribute("data-on")).toBe(false);
    rerender(<See714 step={6} values={values} animate={false} />);
    expect(overlap().getAttribute("aria-hidden")).toBeNull();
    expect(overlap().hasAttribute("data-on")).toBe(true);
    const counts = Object.fromEntries([...document.querySelectorAll(".tmatch-counts > div")].map((d) => [d.querySelector("dt").textContent, d.querySelector("dd").textContent]));
    expect(counts["Shared words"]).toBe("3");
    expect(counts["summary total"]).toBe("5");
    expect(counts["reference total"]).toBe("7");
    expect(counts.Precision).toBe("0.6");
    expect(counts.Recall).toBe("0.4286");
    expect(counts.F).toBe("0.5");
  });

  it("a box with maths opens its dialog: the Score box shows each sentence's sum over its content words", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See714 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Score\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Score" });
    expect(dialog.textContent).toContain("Sentence 1: 7 / 4 = 1.75");
    expect(dialog.textContent).toContain("Sentence 3: 2 / 2 = 1");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the ROUGE-1 dialog names the shared words and the counts", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See714 step={6} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^ROUGE-1\b/ }));
    const dialog = screen.getByRole("dialog", { name: "ROUGE-1" });
    expect(dialog.textContent).toContain("Shared words: nepal, tall, mountains = 3");
    expect(dialog.textContent).toContain("F = 0.5");
  });

  it("SeeIt walks seven captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See714} values={values} label="Frequency summary: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Read the document: 3 sentences.");
    expect(captions[4]).toContain("1.75, 1.4286 and 1");
    expect(captions[6]).toContain("3 shared words, precision 0.6, recall 0.4286, F 0.5");
  });

  it("Play is idle on load: step 1 of 7, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See714} values={values} label="Frequency summary: idle on load" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See714 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See714 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const intuition = render(<Intuition714 values={values} />);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(BLANK_TEXT);
    intuition.unmount();
    const see = render(<See714 step={6} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(BLANK_TEXT);
  });
});
