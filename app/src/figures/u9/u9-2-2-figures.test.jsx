// 9.2.2 figures through their real components: Intuition (four sliders, energy line, three carbon bars, live line) and See (eight-stage StageFlow, then the panels and SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-2-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-2-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition922 from "./u9-2-2-intuition.jsx";
import See922 from "./u9-2-2-see.jsx";

const { values } = bind(subject);

const live = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const slider = (name) => screen.getByRole("slider", { name: new RegExp(`^${name}`) });
const gpus = () => screen.getByRole("slider", { name: "GPUs" });
const watts = () => screen.getByRole("slider", { name: "Watts per GPU" });
const hours = () => screen.getByRole("slider", { name: "Hours" });
const pue = () => screen.getByRole("slider", { name: "PUE" });
const energy = () => document.querySelector(".u922-out code").textContent;
const barTexts = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const barLabels = () => [...document.querySelectorAll(".vbars-visual .vbars-label")].map((el) => el.textContent);
const fills = () => [...document.querySelectorAll(".vbars-visual .vbars-fill")].map((el) => el.style.transform);

const START_LIVE = "64 GPUs, 400 W, 168 hours, PUE 1.2: 5160.96 kWh. Hydro-heavy 154.8288 kg, World average 2322.432 kg, Coal-heavy 4128.768 kg.";

describe("Intuition: run inputs to energy and carbon", () => {
  it("is a labelled group, not an image, with four sliders and four number boxes", () => {
    const { container } = render(<Intuition922 values={values} />);
    expect(screen.getByRole("group", { name: "Energy and carbon of a training run, from GPUs, power, hours and PUE" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(4);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(4);
    expect(slider("GPUs")).toBe(gpus());
  });

  it("starts on the worked run: 64 GPUs, 400 W, 168 hours, PUE 1.2", () => {
    render(<Intuition922 values={values} />);
    expect(gpus()).toHaveValue("64");
    expect(watts()).toHaveValue("400");
    expect(hours()).toHaveValue("168");
    expect(pue()).toHaveValue("1.2");
  });

  it("prints 5160.96 kWh and the three carbon figures, each grid named with its grams per kWh", () => {
    render(<Intuition922 values={values} />);
    expect(energy()).toBe("5160.96");
    expect(barTexts()).toEqual(["154.8288 kg", "2322.432 kg", "4128.768 kg"]);
    expect(barLabels()).toEqual(["Hydro-heavy grid, 30 g per kWh", "World average grid, 450 g per kWh", "Coal-heavy grid, 800 g per kWh"]);
  });

  it("the three bars share one scale: the coal bar is full, the others are 30/800 and 450/800 of it", () => {
    render(<Intuition922 values={values} />);
    expect(fills()).toEqual(["scaleX(0.0375)", "scaleX(0.5625)", "scaleX(1)"]);
  });

  it("halving the GPUs halves the energy and every carbon bar", () => {
    render(<Intuition922 values={values} />);
    fireEvent.change(gpus(), { target: { value: "32" } });
    expect(energy()).toBe("2580.48");
    expect(barTexts()).toEqual(["77.4144 kg", "1161.216 kg", "2064.384 kg"]);
  });

  it("each input moves the energy: watts 200 gives 2580.48, hours 84 gives 2580.48, PUE 2 gives 8601.6", () => {
    const { unmount } = render(<Intuition922 values={values} />);
    fireEvent.change(watts(), { target: { value: "200" } });
    expect(energy()).toBe("2580.48");
    unmount();
    const second = render(<Intuition922 values={values} />);
    fireEvent.change(hours(), { target: { value: "84" } });
    expect(energy()).toBe("2580.48");
    second.unmount();
    render(<Intuition922 values={values} />);
    fireEvent.change(pue(), { target: { value: "2" } });
    expect(energy()).toBe("8601.6");
  });

  it("a change to one input keeps the others", () => {
    render(<Intuition922 values={values} />);
    fireEvent.change(gpus(), { target: { value: "8" } });
    fireEvent.change(hours(), { target: { value: "24" } });
    expect(gpus()).toHaveValue("8");
    expect(hours()).toHaveValue("24");
    expect(watts()).toHaveValue("400");
    expect(energy()).toBe(String(+(8 * 0.4 * 24 * 1.2).toFixed(4)));
  });

  it("PUE steps in tenths from 1 to 2; the ranges come from the data", () => {
    render(<Intuition922 values={values} />);
    expect(pue()).toHaveAttribute("min", "1");
    expect(pue()).toHaveAttribute("max", "2");
    expect(pue()).toHaveAttribute("step", "0.1");
    expect(gpus()).toHaveAttribute("max", "256");
    expect(watts()).toHaveAttribute("step", "50");
  });

  it("typing 100 GPUs in the box moves the energy; a fraction is refused", async () => {
    const user = userEvent.setup();
    render(<Intuition922 values={values} />);
    const box = screen.getByRole("spinbutton", { name: "GPUs as a number" });
    await user.clear(box);
    await user.type(box, "100");
    expect(gpus()).toHaveValue("100");
    expect(energy()).toBe("8064");
    await user.clear(box);
    await user.type(box, "12.5");
    expect(screen.getAllByRole("alert").some((a) => a.textContent.trim() !== "")).toBe(true);
  });

  it("the live region speaks the start state once", () => {
    render(<Intuition922 values={values} />);
    expect(live()).toEqual([START_LIVE]);
  });

  it("the live region follows a change", () => {
    render(<Intuition922 values={values} />);
    fireEvent.change(gpus(), { target: { value: "32" } });
    expect(live().at(-1)).toBe("32 GPUs, 400 W, 168 hours, PUE 1.2: 2580.48 kWh. Hydro-heavy 77.4144 kg, World average 1161.216 kg, Coal-heavy 2064.384 kg.");
  });

  it("every control changes a printed value", () => {
    render(<Intuition922 values={values} />);
    let before = document.body.textContent;
    for (const [get, v] of [[gpus, "10"], [watts, "250"], [hours, "50"], [pue, "1.5"]]) {
      fireEvent.change(get(), { target: { value: v } });
      expect(document.body.textContent).not.toBe(before);
      before = document.body.textContent;
    }
  });

  it("prints the illustrative mark", () => {
    render(<Intuition922 values={values} />);
    expect(screen.getByText("The GPU count, power, hours, PUE and the three grid figures are illustrative.")).toBeInTheDocument();
  });
});

pointerAnnounceSuite(() => render(<Intuition922 values={values} />));
emptyDraftSuite(() => render(<Intuition922 values={values} />));

describe("See figure: eight stages, one current box, the step's values in a dialog", () => {
  const LABELS = ["Power", "Hours", "PUE", "Carbon", "Compute", "Speed", "Seconds", "GPU-hours"];
  const FLOW_NAME = "One training run from GPUs to carbon, then to GPU-hours, eight stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const shown = () => [...document.querySelectorAll(".u922-panel")].filter((p) => p.getAttribute("aria-hidden") !== "true");
  const rowsShown = (panel) => [...panel.querySelectorAll(".u9r-row")].filter((r) => r.getAttribute("aria-hidden") !== "true").map((r) => r.querySelector(".u9r-id").textContent);

  it("draws eight stages in order under the flow's accessible name", () => {
    render(<See922 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("at each step the matching box is current", () => {
    const { rerender } = render(<See922 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See922 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See922 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("× hours run");
    rerender(<See922 step={7} values={values} animate={false} />);
    expect(subs()).toEqual(["25.6 kW", "4300.8 kWh", "5160.96 kWh", "154.8288 to 4128.768 kg", "4.2 × 10²²", "1.248 × 10¹⁴", "3.3654 × 10⁸", "93483"]);
  });

  it("each box's dialog shows its own values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See922 step={7} values={values} animate={false} />);
    const want = {
      Power: ["GPUs: 64", "One GPU: 400 W = 0.4 kW", "64 × 0.4 = 25.6 kW"],
      Hours: ["Hours: 168", "25.6 × 168 = 4300.8 kWh"],
      PUE: ["PUE: 1.2", "4300.8 × 1.2 = 5160.96 kWh"],
      Carbon: ["hydro-heavy: 5160.96 × 30 / 1000 = 154.8288 kg", "world average: 5160.96 × 450 / 1000 = 2322.432 kg", "coal-heavy: 5160.96 × 800 / 1000 = 4128.768 kg"],
      Compute: ["N: 7 × 10⁹ parameters", "D: 10¹² tokens", "Tokens per parameter: 142.8571", "6 × 7 × 10⁹ × 10¹² = 4.2 × 10²² FLOPs"],
      Speed: ["Peak: 312 TFLOPS = 3.12 × 10¹⁴ FLOPs per second", "Utilisation: 0.4", "3.12 × 10¹⁴ × 0.4 = 1.248 × 10¹⁴ FLOPs per second"],
      Seconds: ["4.2 × 10²² / (1.248 × 10¹⁴) = 3.3654 × 10⁸ seconds"],
      "GPU-hours": ["3.3654 × 10⁸ / 3600 ≈ 93483 GPU-hours"],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: (n) => n.startsWith(`${name} `) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("one panel is exposed at every step and all three stay in the DOM, so the height never changes", () => {
    const { rerender } = render(<See922 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See922 step={step} values={values} animate={false} />);
      expect(document.querySelectorAll(".u922-panel"), `step ${step}`).toHaveLength(3);
      expect(shown(), `step ${step}`).toHaveLength(1);
    }
  });

  it("the energy rows appear step by step: power, then chip energy, then energy drawn", () => {
    const { rerender } = render(<See922 step={0} values={values} animate={false} />);
    expect(rowsShown(shown()[0])).toEqual(["Power"]);
    rerender(<See922 step={1} values={values} animate={false} />);
    expect(rowsShown(shown()[0])).toEqual(["Power", "Chip energy"]);
    rerender(<See922 step={2} values={values} animate={false} />);
    expect(rowsShown(shown()[0])).toEqual(["Power", "Chip energy", "Energy drawn"]);
    expect([...shown()[0].querySelectorAll(".u9r-words")].map((el) => el.textContent)).toEqual(["64 × 0.4 kW = 25.6 kW", "25.6 kW × 168 hours = 4300.8 kWh", "4300.8 kWh × PUE 1.2 = 5160.96 kWh"]);
  });

  it("the carbon panel prints three named grids on one scale", () => {
    render(<See922 step={3} values={values} animate={false} />);
    const panel = shown()[0];
    expect([...panel.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent)).toEqual(["154.8288 kg", "2322.432 kg", "4128.768 kg"]);
    expect([...panel.querySelectorAll(".vbars-visual .vbars-label")].map((el) => el.textContent)).toEqual(["Hydro-heavy grid, 30 g per kWh", "World average grid, 450 g per kWh", "Coal-heavy grid, 800 g per kWh"]);
  });

  it("the compute rows appear one by one from step 4 to step 7", () => {
    const { rerender } = render(<See922 step={4} values={values} animate={false} />);
    expect(rowsShown(shown()[0])).toEqual(["Compute"]);
    rerender(<See922 step={5} values={values} animate={false} />);
    expect(rowsShown(shown()[0])).toEqual(["Compute", "Speed reached"]);
    rerender(<See922 step={7} values={values} animate={false} />);
    expect(rowsShown(shown()[0])).toEqual(["Compute", "Speed reached", "Time", "GPU-hours"]);
    expect([...shown()[0].querySelectorAll(".u9r-words")].map((el) => el.textContent)).toEqual([
      "6 × 7 × 10⁹ × 10¹² = 4.2 × 10²² FLOPs",
      "3.12 × 10¹⁴ × 0.4 = 1.248 × 10¹⁴ FLOPs per second",
      "4.2 × 10²² / (1.248 × 10¹⁴) = 3.3654 × 10⁸ seconds",
      "3.3654 × 10⁸ / 3600 ≈ 93483 GPU-hours",
    ]);
  });

  it("SeeIt walks eight captions filled with numbers, and the step counter follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See922} values={values} label="Environmental impact: step by step" />);
    const captions = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(20);
    }
    expect(captions[0]).toBe("Start with 64 GPUs that each draw 0.4 kW: together 25.6 kW.");
    expect(captions[2]).toBe("Add the data centre overhead, PUE 1.2: 4300.8 × 1.2 = 5160.96 kWh.");
    expect(captions[3]).toBe("Multiply by each grid's grams per kWh: 154.8288 kg, 2322.432 kg and 4128.768 kg.");
    expect(captions[4]).toBe("Turn to compute: 7 × 10⁹ parameters on 10¹² tokens need 6ND = 4.2 × 10²² FLOPs.");
    expect(captions[7]).toBe("Divide by 3600 seconds per hour: about 93483 GPU-hours.");
  });

  it("Play is idle on load: Play is offered and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See922} values={values} label="Environmental impact: idle on load" />);
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, with plain control names", () => {
    const { container, rerender } = render(<See922 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See922 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("prints the illustrative mark", () => {
    render(<See922 step={0} values={values} animate={false} />);
    expect(screen.getByText("The run, the grids and the model size are an illustrative example.")).toBeInTheDocument();
  });
});

describe("Figure text: no leaked placeholders, source words or exam words", () => {
  it("the Intuition and See figures print none", () => {
    const intuition = render(<Intuition922 values={values} />);
    expect(numberProblems(intuition.container)).toEqual([]);
    const text = plainText(intuition.container);
    expect(text).not.toMatch(SLIDE_REF);
    expect(text).not.toMatch(EXAM_REF);
    expect(text).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See922 step={7} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
