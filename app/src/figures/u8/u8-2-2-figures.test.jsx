// 8.2.2 figures via real components: Intuition (two sliders, weights map, strength cell, live line), See (7-stage two-lane flow, panels, SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-2-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-2-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition822 from "./u8-2-2-intuition.jsx";
import See822 from "./u8-2-2-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const weightSlider = () => screen.getByRole("slider", { name: "Weight on D" });
const valueSlider = () => screen.getByRole("slider", { name: "Value v on the range" });
const mapOf = (caption) => [...document.querySelectorAll(".matrix")].find((t) => t.querySelector("caption").textContent === caption);
const cells = (caption) => [...mapOf(caption).querySelectorAll("tbody td")].map((td) => td.textContent.replace(/^Marked\s*/, ""));
const purple = (caption) => [...mapOf(caption).querySelectorAll("tbody td")].map((td) => td.style.getPropertyValue("--fill-concept"));

describe("Intuition: weight on D and value on the range", () => {
  it("is a labelled group with two sliders and no image", () => {
    const { container } = render(<Intuition822 values={values} />);
    expect(screen.getByRole("group", { name: "Attention weights and colour strength" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(weightSlider()).toBeInTheDocument();
    expect(valueSlider()).toBeInTheDocument();
  });

  it("starts on weights [0.25, 0.25, 0.5], output [1, 1], and value 3 with t 0.25", () => {
    render(<Intuition822 values={values} />);
    expect(cells("Attention weights over the three value rows")).toEqual(["0.25", "0.25", "0.5"]);
    expect(screen.getByText(/^Output: \[1, 1\]\./)).toBeInTheDocument();
    expect(cells("One cell on the colour scale")).toEqual(["3", "0.25"]);
    expect(screen.getByText("t = (3 − 0) / (12 − 0) = 0.25")).toBeInTheDocument();
  });

  it("the weights map is purple (attention), and the strength cell is grey ink, never purple", () => {
    render(<Intuition822 values={values} />);
    expect(purple("Attention weights over the three value rows")).toEqual(["var(--c-w)", "var(--c-w)", "var(--c-w)"]);
    expect(purple("One cell on the colour scale")).toEqual(["", "var(--ink)"]);
  });

  it("moving the weight changes the map and keeps the output [1, 1]", () => {
    render(<Intuition822 values={values} />);
    fireEvent.change(weightSlider(), { target: { value: "1" } });
    expect(cells("Attention weights over the three value rows")).toEqual(["0", "0", "1"]);
    expect(screen.getByText(/^Output: \[1, 1\]\./)).toBeInTheDocument();
    fireEvent.change(weightSlider(), { target: { value: "0" } });
    expect(cells("Attention weights over the three value rows")).toEqual(["0.5", "0.5", "0"]);
    fireEvent.change(weightSlider(), { target: { value: "0.35" } });
    expect(cells("Attention weights over the three value rows")).toEqual(["0.325", "0.325", "0.35"]);
    expect(screen.getByText(/^Output: \[1, 1\]\./)).toBeInTheDocument();
  });

  it("moving the value changes v, t and the cell", () => {
    render(<Intuition822 values={values} />);
    fireEvent.change(valueSlider(), { target: { value: "12" } });
    expect(cells("One cell on the colour scale")).toEqual(["12", "1"]);
    fireEvent.change(valueSlider(), { target: { value: "0" } });
    expect(cells("One cell on the colour scale")).toEqual(["0", "0"]);
    fireEvent.change(valueSlider(), { target: { value: "5" } });
    expect(cells("One cell on the colour scale")).toEqual(["5", "0.4167"]);
  });

  it("the live line speaks both readings once, and follows a change", async () => {
    const user = userEvent.setup();
    render(<Intuition822 values={values} />);
    expect(lives()).toEqual(["Weight on D 0.5: weights [0.25, 0.25, 0.5], output [1, 1].", "Value 3: strength t 0.25."]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(2);
    await user.click(valueSlider());
    fireEvent.change(valueSlider(), { target: { value: "6" } });
    expect(lives()[1]).toContain("Value 6: strength t 0.5.");
    expect(lives()[0]).toBe("Weight on D 0.5: weights [0.25, 0.25, 0.5], output [1, 1].");
  });

  it("Shift with an arrow moves each slider by its big step", async () => {
    const user = userEvent.setup();
    render(<Intuition822 values={values} />);
    valueSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(cells("One cell on the colour scale")[0]).toBe("6");
    weightSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(cells("Attention weights over the three value rows")).toEqual(["0.125", "0.125", "0.75"]);
  });

  it("prints a note that the inputs are illustrative", () => {
    render(<Intuition822 values={values} />);
    expect(screen.getByText(/^Illustrative:/)).toBeInTheDocument();
  });

  it("the figure prints only real numbers, and its control and group names are plain", () => {
    const { container } = render(<Intuition822 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
    for (const g of screen.queryAllByRole("group")) expect(g, "group").toHaveAccessibleName(PLAIN_NAME);
  });
});

describe("See figure: seven stages in two lanes", () => {
  const STAGES = ["Emails", "Counts", "Row shares", "Scores", "Scale", "Softmax", "Output"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const panelOn = () => [...document.querySelectorAll(".u822-panel")].findIndex((p) => p.hasAttribute("data-on"));

  it("draws the seven stages under the flow's accessible name", () => {
    render(<See822 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /A confusion matrix, then an attention map/ })).toBeInTheDocument();
    expect(labels()).toEqual(expect.arrayContaining(STAGES));
    expect(labels().filter((l) => STAGES.includes(l))).toHaveLength(7);
  });

  it("each step marks its own box current", () => {
    const { rerender } = render(<See822 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See822 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See822 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("10 emails");
    expect(subs()[1]).toBe("count each pair");
    rerender(<See822 step={2} values={values} animate={false} />);
    expect(subs()[1]).toBe("[[3, 1], [1, 5]]");
    expect(subs()[2]).toBe("diagonal 0.75, 0.8333");
    rerender(<See822 step={5} values={values} animate={false} />);
    expect(subs()[5]).toBe("[0.6698, 0.3302]");
    rerender(<See822 step={6} values={values} animate={false} />);
    expect(subs()[6]).toBe("[1.3395, 1.321]");
  });

  it("the panel follows the step, and only that panel is exposed", () => {
    const { rerender } = render(<See822 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See822 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(step);
      const hidden = [...document.querySelectorAll(".u822-panel")].map((p) => p.getAttribute("aria-hidden"));
      expect(hidden.filter((h) => h === null)).toHaveLength(1);
    }
  });

  it("the counts and row shares are in the matrices, rows true and columns predicted", () => {
    const { rerender } = render(<See822 step={1} values={values} animate={false} />);
    const grab = (c) => [...[...document.querySelectorAll(".matrix")].find((t) => t.querySelector("caption").textContent === c).querySelectorAll("tbody td")].map((td) => td.textContent);
    expect(grab("Counts of true against predicted label")).toEqual(["3", "1", "1", "5"]);
    rerender(<See822 step={2} values={values} animate={false} />);
    expect(grab("Row shares: each row divided by its total")).toEqual(["0.75", "0.25", "0.1667", "0.8333"]);
    expect(document.querySelectorAll(".u822-panel")[2].textContent).toContain("Each row adds up to 1 and 1.");
  });

  it("the email matrices are grey ink; only the attention weights are purple", () => {
    const fills = (c) => [...[...document.querySelectorAll(".matrix")].find((t) => t.querySelector("caption").textContent === c).querySelectorAll("tbody td")].map((td) => td.style.getPropertyValue("--fill-concept"));
    render(<See822 step={5} values={values} animate={false} />);
    expect(new Set(fills("Counts of true against predicted label"))).toEqual(new Set(["var(--ink)"]));
    expect(new Set(fills("Row shares: each row divided by its total"))).toEqual(new Set(["var(--ink)"]));
    expect(new Set(fills("Scores: each query against each key"))).toEqual(new Set(["var(--ink)"]));
    expect(new Set(fills("Attention weights after the softmax"))).toEqual(new Set(["var(--c-w)"]));
    expect(document.querySelectorAll('[style*="--c-q"], [style*="--c-k"], [style*="--c-v"]')).toHaveLength(0);
  });

  it("the weights panel marks the brightest cell of row 1 in words", () => {
    render(<See822 step={5} values={values} animate={false} />);
    const t = [...document.querySelectorAll(".matrix")].find((x) => x.querySelector("caption").textContent === "Attention weights after the softmax");
    const marked = t.querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].textContent).toBe("Marked 0.6698");
  });

  it("the output panel prints the exact output and the hand-rounded one", () => {
    render(<See822 step={6} values={values} animate={false} />);
    const text = document.querySelectorAll(".u822-panel")[6].textContent;
    expect(text).toContain("exact: [1.3395, 1.321]");
    expect(text).toContain("rounded to four decimals first: [1.3396, 1.3208]");
  });

  it("a box with values opens its dialog: Softmax shows the exponentials", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See822 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Softmax\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Softmax" });
    expect(dialog.textContent).toContain("Weights = [0.6698, 0.3302]");
    expect(dialog.textContent).toContain("Sum = 3.0281");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the Emails dialog says the emails are illustrative", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See822 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Emails\b/ }));
    expect(screen.getByRole("dialog", { name: "Emails" }).textContent).toContain("illustrative");
  });

  it("SeeIt walks seven captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See822} values={values} label="Heatmaps: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[2]).toContain("[[0.75, 0.25], [0.1667, 0.8333]]");
    expect(captions[5]).toContain("[0.6698, 0.3302]");
    expect(captions[6]).toContain("[1.3395, 1.321]");
  });

  it("Play is idle on load: step 1 of 7, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See822} values={values} label="Heatmaps: idle on load" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("the panels keep one height: all seven share a single grid cell", () => {
    render(<See822 step={0} values={values} animate={false} />);
    const panels = [...document.querySelectorAll(".u822-panel")];
    expect(panels).toHaveLength(7);
    expect(new Set(panels.map((c) => c.parentElement)).size).toBe(1);
    expect(panels.every((p) => getComputedStyle(p.parentElement).display === "grid" || p.parentElement.className === "u822-panels")).toBe(true);
  });

  it("every step prints only real numbers", () => {
    const { container, rerender } = render(<See822 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See822 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition822 values={values} />), { every: true });
emptyDraftSuite(() => render(<Intuition822 values={values} />));
