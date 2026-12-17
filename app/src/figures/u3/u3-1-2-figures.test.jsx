// 3.1.2 figures through their real components: Intuition (two inputs of one neuron, sliders and number boxes, live region) and See (layered network in SeeIt).
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u3/text/u3-1-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { fmt } from "../../../../js/ui/format.js";
import { bind } from "../../subjects/u3-1-2.js";
import Intuition312 from "./u3-1-2-intuition.jsx";
import See312 from "./u3-1-2-see.jsx";
import { cell, raw } from "../net/layers.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal } from "../../test/figure-numbers.js";

// konva and react-konva are only imported by KonvaStage.jsx: mocked, so jsdom never loads the library (as in canvas/konva2d.test.jsx).
// The mock mirrors the real pick(): a colour token the shapes name but the sheet does not define throws.
// calls records each render's props, so the loss plot's shapes can be checked (the plot's own tests read them).
const konva = vi.hoisted(() => ({ calls: [] }));
vi.mock("../canvas/KonvaStage.jsx", async () => {
  const { createElement } = await import("react");
  return {
    default: function KonvaStageMock(props) {
      konva.calls.push(props);
      const missing = props.shapes.find((s) => s.colour && !props.colours[s.colour]);
      if (missing) throw new Error(`Konva2D: no colour for token ${missing.colour}`);
      return createElement("span", { "data-testid": "konva-stage" });
    },
  };
});

const { values } = bind(subject);
const input = (n) => screen.getByRole("slider", { name: `Input ${n}` });
const box = (n) => screen.getByRole("spinbutton", { name: `Input ${n} as a number` });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const sumText = (c) => c.querySelector(".u312-sum").textContent;
const outs = (c) => [...c.querySelectorAll(".u312-out")].map((p) => p.textContent);
const foldRows = (c) => [...c.querySelectorAll(".u312-list dd")].map((d) => d.textContent);

// Token sheet for the loss plot (Konva2D reads --ink-muted, --ink, --accent, --font-mono); the width stub gives it a stage.
const sheet = document.createElement("style");
beforeAll(() => {
  sheet.textContent = ":root { --accent: #d9622b; --ink: #1a1a1a; --ink-muted: #555555; --font-mono: monospace; }";
  document.head.append(sheet);
});
afterAll(() => sheet.remove());

let errors;
let getContext;
const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
beforeEach(() => {
  konva.calls.length = 0;
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
  getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({}); // 2D context "available" for the loss plot
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => 320 });
});
afterEach(() => {
  errors.mockRestore();
  getContext.mockRestore();
  Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
  setMedia("(forced-colors: active)", false);
});

describe("Intuition figure: one neuron, two inputs", () => {
  it("renders with no console errors and is a labelled group", () => {
    render(<Intuition312 values={values} />);
    expect(screen.getByRole("group", { name: "One neuron: inputs, sum and activation" })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
  });

  it("two sliders named Input 1 and Input 2, 0.5 steps from -4 to 4, starting at the worked-example inputs", () => {
    render(<Intuition312 values={values} />);
    for (const n of [1, 2]) {
      expect(input(n)).toHaveAttribute("type", "range");
      expect(input(n)).toHaveAttribute("min", "-4");
      expect(input(n)).toHaveAttribute("max", "4");
      expect(input(n)).toHaveAttribute("step", "0.5");
    }
    expect(input(1)).toHaveValue("1");
    expect(input(2)).toHaveValue("2");
    expect(box(1)).toHaveValue(1);
    expect(box(2)).toHaveValue(2);
  });

  it("the printed sum starts at z = 0.1000 with the weights and bias shown", () => {
    const { container } = render(<Intuition312 values={values} />);
    expect(sumText(container)).toBe("z = 0.5 × 1 + (-0.25) × 2 + 0.1 = 0.1000");
    expect(outs(container)).toEqual(["tanh(z) = 0.0997", "sigmoid(z) = 0.5250"]);
  });

  it("the fold list is a real list of three values: -0.7000, -0.7000, -0.6044", () => {
    const { container } = render(<Intuition312 values={values} />);
    expect(container.querySelectorAll(".u312-list dt")).toHaveLength(3);
    expect(foldRows(container)).toEqual(["-0.7000", "-0.7000", "-0.6044"]);
  });

  it("the SVG plots are hidden from assistive tech and each plot is a figure with a caption", () => {
    const { container } = render(<Intuition312 values={values} />);
    const svgs = [...container.querySelectorAll("svg.u312-svg")];
    expect(svgs).toHaveLength(2);
    for (const s of svgs) expect(s).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("figure.u312-plot figcaption")).toHaveLength(2);
  });

  it("the hint says how to move the inputs and what Shift does", () => {
    const { container } = render(<Intuition312 values={values} />);
    expect(container.querySelector(".u312-hint").textContent).toContain("Shift with an arrow key moves by 2.");
  });

  it("moving input 1 changes z and the printed outputs", () => {
    const { container } = render(<Intuition312 values={values} />);
    fireEvent.change(input(1), { target: { value: "2" } });
    expect(box(1)).toHaveValue(2);
    expect(sumText(container)).toBe("z = 0.5 × 2 + (-0.25) × 2 + 0.1 = 0.6000");
    expect(outs(container)[0]).toBe("tanh(z) = 0.5370");
  });

  it("moving input 2 changes z and the printed outputs", () => {
    const { container } = render(<Intuition312 values={values} />);
    fireEvent.change(input(2), { target: { value: "1" } });
    expect(sumText(container)).toBe("z = 0.5 × 1 + (-0.25) × 1 + 0.1 = 0.3500");
  });

  it("typing a number moves the slider and changes z", () => {
    const { container } = render(<Intuition312 values={values} />);
    fireEvent.change(box(1), { target: { value: "3" } });
    expect(input(1)).toHaveValue("3");
    expect(sumText(container)).toBe("z = 0.5 × 3 + (-0.25) × 2 + 0.1 = 1.1000");
  });

  it("Shift with an arrow key moves an input by 2 and clamps at -4 and 4", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition312 values={values} />);
    input(1).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(input(1)).toHaveValue("3");
    expect(sumText(container)).toBe("z = 0.5 × 3 + (-0.25) × 2 + 0.1 = 1.1000");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(input(1)).toHaveValue("4");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(input(1)).toHaveValue("4");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(input(1)).toHaveValue("-2");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(input(1)).toHaveValue("-4");
  });

  it("a plain arrow key on the slider keeps the number box in step (jsdom arrow stepping)", async () => {
    const user = userEvent.setup();
    render(<Intuition312 values={values} />);
    input(2).focus();
    await user.keyboard("{ArrowRight}");
    // jsdom may not step a range natively; the box must still agree with the slider value it reports.
    expect(box(2)).toHaveValue(Number(input(2).value));
  });

  it("an out-of-range entry shows an alert, marks the box invalid, and keeps the last good value", () => {
    const { container } = render(<Intuition312 values={values} />);
    fireEvent.change(box(1), { target: { value: "9" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from -4 to 4 in steps of 0.5. The figure keeps the last good value.");
    expect(box(1)).toHaveAttribute("aria-invalid", "true");
    expect(box(1)).toHaveAccessibleDescription(/steps of 0.5/);
    expect(input(1)).toHaveValue("1");
    expect(sumText(container)).toBe("z = 0.5 × 1 + (-0.25) × 2 + 0.1 = 0.1000");
  });

  it("a value off the 0.5 grid (1.3) is an invalid entry", () => {
    render(<Intuition312 values={values} />);
    fireEvent.change(box(2), { target: { value: "1.3" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(input(2)).toHaveValue("2");
  });

  it("an emptied number box is mid-edit, not an error; blur clears the draft", () => {
    render(<Intuition312 values={values} />);
    fireEvent.change(box(1), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box(1)).not.toHaveAttribute("aria-invalid");
    fireEvent.blur(box(1));
    expect(box(1)).toHaveValue(1);
  });

  it("the live region speaks the inputs, z, tanh and sigmoid, and updates on keyboard input", async () => {
    const user = userEvent.setup();
    render(<Intuition312 values={values} />);
    expect(liveText()).toBe("Input 1 is 1, input 2 is 2. The sum z is 0.1000. Tanh gives 0.0997 and sigmoid gives 0.5250.");
    input(1).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toBe("Input 1 is 3, input 2 is 2. The sum z is 1.1000. Tanh gives 0.8005 and sigmoid gives 0.7503.");
  });

  it("during a pointer drag the live region waits for release, then speaks the final value", () => {
    render(<Intuition312 values={values} />);
    fireEvent.pointerDown(input(1));
    fireEvent.change(input(1), { target: { value: "4" } });
    expect(box(1)).toHaveValue(4);
    expect(liveText()).toContain("Input 1 is 1, input 2 is 2.");
    fireEvent.pointerUp(input(1));
    expect(liveText()).toContain("Input 1 is 4, input 2 is 2.");
  });

  // Press on input 2 blurs input 1: that blur must not end input 2's drag.
  it("a pointer drag that starts after focus on the other slider stays silent until release", () => {
    render(<Intuition312 values={values} />);
    input(1).focus();
    fireEvent.pointerDown(input(2));
    input(2).focus(); // browser order: pointerdown, then focus moves (blur on input 1)
    fireEvent.change(input(2), { target: { value: "3" } });
    expect(liveText()).toContain("Input 1 is 1, input 2 is 2.");
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Input 1 is 1, input 2 is 3.");
  });

  it("every printed number is a real number string at the start and after changing each control", () => {
    const { container } = render(<Intuition312 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u312-num"), when).toEqual([]);
      expect(container.querySelectorAll(".u312-num"), when).toHaveLength(6); // z, two outputs, three fold rows
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    fireEvent.change(box(1), { target: { value: "-3" } });
    check("input 1 box");
    fireEvent.change(input(2), { target: { value: "3.5" } });
    check("input 2 slider");
    fireEvent.change(box(2), { target: { value: "-4" } });
    check("input 2 box");
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition312 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("renders the sum and the outputs as plain numbers and the words tanh and sigmoid (no colour-only meaning)", () => {
    const { container } = render(<Intuition312 values={values} />);
    const text = container.textContent;
    expect(text).toContain("tanh(z)");
    expect(text).toContain("sigmoid(z)");
    expect(text).toContain("Without the bend, two layers fold into one");
  });

  it("visible text has no slide, lecture, class-material or sample-exam wording", () => {
    const { container } = render(<Intuition312 values={values} />);
    expect(SLIDE_REF.test(container.textContent)).toBe(false);
    expect(EXAM_REF.test(container.textContent)).toBe(false);
    expect(RAW_TEX.test(container.textContent)).toBe(false);
  });
});

describe("See figure: the real network, layer by layer", () => {
  const NAMES = ["Input 1", "Input 2", "Hidden 1", "Hidden 2", "Output", "Loss"];
  // Same order as the links: W1 row by row (hidden 1 from input 1 and 2, then hidden 2), then W2, then the loss edge.
  const WEIGHTS = ["0.5", "-0.25", "0.1", "0.3", "1", "-1", "y"];
  // Steps 9-12 repeat the update: the network stays in its step-8 state (no neuron lit, the six update edges lit); the loss plot carries them.
  const CURRENT = [["Input 1", "Input 2"], ["Hidden 1", "Hidden 2"], ["Hidden 1", "Hidden 2"], ["Output"], ["Output"], ["Loss"], ["Output", "Loss"], ["Hidden 1", "Hidden 2"], [], [], [], [], []];
  const LIT_EDGES = [0, 4, 0, 2, 0, 1, 1, 2, 6, 6, 6, 6, 6];

  const names = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (name) => {
    const box = [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
    return [...box.querySelectorAll(".flow-line")].map((l) => l.textContent);
  };
  const weights = () => [...document.querySelectorAll(".layernet-w")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const states = () => [...document.querySelectorAll(".flow-box")].map((b) => b.dataset.state);

  it("is a named group with the six neurons in layer order and a weight on each of the seven edges", () => {
    render(<See312 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Feedforward network: layers, weights and loss" })).toBeInTheDocument();
    expect(names()).toEqual(NAMES);
    expect(weights()).toEqual(WEIGHTS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(7);
    expect([...document.querySelectorAll(".layernet-head")].map((h) => h.textContent)).toEqual(["Input", "Hidden layer: tanh", "Output layer: sigmoid", "Loss"]);
  });

  it("the columns run left to right and the two neurons of a layer share one x", () => {
    render(<See312 step={0} values={values} animate={false} />);
    const pos = [...document.querySelectorAll(".layernet-node")].map((n) => [Number.parseFloat(n.style.left), Number.parseFloat(n.style.top)]);
    expect(pos[0][0]).toBe(pos[1][0]);
    expect(pos[2][0]).toBe(pos[3][0]);
    expect(pos[0][0]).toBeLessThan(pos[2][0]);
    expect(pos[2][0]).toBeLessThan(pos[4][0]);
    expect(pos[4][0]).toBeLessThan(pos[5][0]);
    expect(pos[0][1]).toBeLessThan(pos[1][1]);
    expect(pos[2][1]).toBeLessThan(pos[3][1]);
  });

  it("each step lights its neurons (aria-current) and only the edges that feed them", () => {
    for (let s = 0; s < 13; s += 1) {
      const { unmount } = render(<See312 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual(CURRENT[s]);
      expect(litEdges(), `step ${s} edges`).toBe(LIT_EDGES[s]);
      expect(document.querySelectorAll(".layernet-w[data-active]"), `step ${s} labels`).toHaveLength(LIT_EDGES[s]);
      unmount();
    }
  });

  it("a neuron shows its bias at once, its sum at its step, then its activation", () => {
    const at = (s) => {
      const { unmount } = render(<See312 step={s} values={values} animate={false} />);
      const out = { h1: lines("Hidden 1"), h2: lines("Hidden 2"), o: lines("Output"), l: lines("Loss"), i1: lines("Input 1") };
      unmount();
      return out;
    };
    expect(at(0)).toEqual({ h1: ["bias 0.1"], h2: ["bias 0"], o: ["bias 0.2"], l: ["label 1"], i1: ["x = 1"] });
    expect(at(1).h1).toEqual(["bias 0.1", "sum a = 0.1000"]);
    expect(at(1).h2).toEqual(["bias 0", "sum a = 0.7000"]);
    expect(at(2).h1).toEqual(["bias 0.1", "sum a = 0.1000", "tanh h = 0.0997"]);
    expect(at(2).h2).toEqual(["bias 0", "sum a = 0.7000", "tanh h = 0.6044"]);
    expect(at(3).o).toEqual(["bias 0.2", "sum z = -0.3047"]);
    expect(at(4).o).toEqual(["bias 0.2", "sum z = -0.3047", "sigmoid y = 0.4244"]);
    expect(at(5).l).toEqual(["label 1", "L = 0.8571"]);
  });

  it("a finished neuron is done (solid border plus a check read as done), a waiting one idle", () => {
    render(<See312 step={3} values={values} animate={false} />);
    expect(states()).toEqual(["done", "done", "done", "done", "active", "idle"]);
    expect(document.querySelectorAll(".flow-done")).toHaveLength(4);
    expect(document.body.textContent).toContain("(done)");
  });

  it("the dot rides only the lit edges, one per edge", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See312 step={s} values={values} animate={false} />);
      expect(document.querySelectorAll(".flow-dot"), `step ${s}`).toHaveLength(LIT_EDGES[s]);
      unmount();
    }
  });

  it("every printed number is real at each step: no blank, NaN or undefined, and every body line is non-empty", () => {
    for (let step = 0; step < 6; step++) {
      const { unmount, container } = render(<See312 step={step} values={values} animate={false} />);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      for (const l of container.querySelectorAll(".flow-line")) {
        expect(l.textContent.trim(), `step ${step}`).not.toBe("");
        for (const n of l.textContent.match(/-?\d+(?:\.\d+)?/g) ?? []) expect(Number.isFinite(Number(n))).toBe(true);
      }
      expect(notReal(container, ".layernet-w").filter((t) => t !== "y"), `step ${step}`).toEqual([]);
      unmount();
    }
  });

  it("the connections are listed in words for assistive tech, weight included", () => {
    render(<See312 step={0} values={values} animate={false} />);
    const items = [...screen.getByRole("list", { name: "Connections" }).querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toHaveLength(7);
    expect(items[0]).toBe("Input 1 to Hidden 1: 0.5");
    expect(items[1]).toBe("Input 2 to Hidden 1: -0.25");
    expect(items[6]).toBe("Output to Loss: y");
  });

  it("changing the input changes the numbers drawn in the hidden neurons and the output", () => {
    const moved = bind({ ...subject, data: { ...subject.data, ffn: { ...subject.data.ffn, x: [2, 1] } } }).values;
    render(<See312 step={5} values={moved} animate={false} />);
    // a = W1 [2, 1] + b1 = [0.85, 0.5]
    expect(lines("Input 1")).toEqual(["x = 2"]);
    expect(lines("Hidden 1")[1]).toBe("sum a = 0.8500");
    expect(lines("Hidden 2")[1]).toBe("sum a = 0.5000");
    expect(lines("Output")[1]).not.toBe("sum z = -0.3047");
    expect(lines("Loss")[1]).not.toBe("L = 0.8571");
  });

  it("opening the Loss neuron shows its maths with live numbers; Escape closes it and returns focus", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See312 step={5} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Loss/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Loss" });
    expect(dialog.textContent).toContain("label = 1");
    expect(dialog.textContent).toContain("= −ln(0.4244) = 0.8571");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the Output dialog shows the swap to e^{0.3047} and 1 / (1 + 1.3562) = 0.4244", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See312 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Output/ }));
    const dialog = screen.getByRole("dialog", { name: "Output" });
    expect(dialog.textContent).toContain("= 1 / (1 + 1.3562) = 0.4244");
    expect(dialog.textContent).toContain("= -0.3047");
  });

  it("the Hidden 1 dialog prints the weighted sum and the tanh with their inputs", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See312 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Hidden 1/ }));
    const dialog = screen.getByRole("dialog", { name: "Hidden 1" });
    expect(dialog.textContent).toContain("(0.5)·(1) + (-0.25)·(2) + (0.1) = 0.1000");
    expect(dialog.textContent).toContain("tanh(0.1000) = 0.0997");
  });

  it("SeeIt walks thirteen steps of captions with numbers filled and the lit neurons following each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See312} values={values} label="Feedforward network: step by step" />);
    const captions = [];
    for (let i = 0; i < 13; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 13`)).toBeInTheDocument();
      expect(current()).toEqual(CURRENT[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 12) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    expect(captions[0]).toBe("The input is x = [1, 2]. The hidden layer has 2 tanh neurons and the output layer has 1 sigmoid neuron.");
    expect(captions[2]).toBe("Tanh turns each pre-activation into a hidden value: h = [0.0997, 0.6044].");
    expect(captions[3]).toBe("The output neuron weighs the hidden values: z = 1·(0.0997) + (-1)·(0.6044) + (0.2) = -0.3047.");
    expect(captions[4]).toBe("Sigmoid turns z into the probability y = 0.4244 that the label is 1.");
    expect(captions[5]).toBe("The correct label is 1, so the loss is −ln(0.4244) = 0.8571.");
    expect(captions[6]).toBe("Backward from the loss: the output error is y − label = 0.4244 − 1 = -0.5756, which gives the gradient of the output weights, [-0.0574, -0.3479].");
    expect(captions[7]).toBe("The error goes back through the output weights and the tanh slopes: the hidden errors are [-0.5699, 0.3654].");
    expect(captions[8]).toBe("Every weight steps against its gradient with a learning rate of 0.5: the output moves from 0.4244 to 0.8549, and the loss falls from 0.8571 to 0.1567.");
    // Steps 9-12 repeat the update; the loss numbers are the bound train losses, printed to four places.
    const L = values.f.train.losses;
    expect(captions[9]).toBe(`Repeat the same step from the new weights: a second update takes the loss from ${L[1]} to ${L[2]}.`);
    expect(captions[10]).toBe(`A third update takes the loss to ${L[3]}.`);
    expect(captions[11]).toBe(`A fourth update takes the loss to ${L[4]}.`);
    expect(captions[12]).toBe(`A fifth update takes the loss to ${L[5]}: the loss keeps falling, but each drop is smaller than the one before.`);
    for (const c of captions) expect(c).not.toMatch(/\{\{|NaN|undefined/);
  });

  it("backward steps print the errors in their neurons, and the last step prints each weight as old → new", () => {
    const at = (s) => {
      const { unmount } = render(<See312 step={s} values={values} animate={false} />);
      const out = { o: lines("Output"), h1: lines("Hidden 1"), h2: lines("Hidden 2"), w: weights() };
      unmount();
      return out;
    };
    expect(at(5).o.some((l) => l.startsWith("error"))).toBe(false);
    expect(at(6).o).toContain("error δ = -0.5756");
    expect(at(6).h1.some((l) => l.startsWith("error"))).toBe(false);
    expect(at(7).h1).toContain("error δ = -0.5699");
    expect(at(7).h2).toContain("error δ = 0.3654");
    expect(at(7).w).toEqual(WEIGHTS);
    expect(at(8).w).toEqual(["0.5 → 0.7849", "-0.25 → 0.3199", "0.1 → -0.0827", "0.3 → -0.0654", "1 → 1.0287", "-1 → -0.8261", "y"]);
  });

  it("visible text has no slide, lecture, class-material or sample-exam wording", () => {
    const { container } = render(<See312 step={8} values={values} animate={false} />);
    expect(SLIDE_REF.test(container.textContent)).toBe(false);
    expect(EXAM_REF.test(container.textContent)).toBe(false);
    expect(RAW_TEX.test(container.textContent)).toBe(false);
  });
});

describe("See figure: the loss plot and weights after the first update (steps 9-12)", () => {
  const numText = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
  // Step 9 is the second update: step s carries update n = s - 7 (the last network step, 8, is update 1).
  const updateOf = (step) => step - 7;
  const weights = () => [...document.querySelectorAll(".layernet-w")].map((el) => el.textContent);
  const plot = (c) => c.querySelector(".u312-loss");

  it("the loss plot is absent on the network steps 0-8", () => {
    for (let s = 0; s <= 8; s += 1) {
      const { container, unmount } = render(<See312 step={s} values={values} animate={false} />);
      expect(plot(container), `step ${s}`).toBeNull();
      unmount();
    }
  });

  it("at steps 9-12 the plot sits under the network, and its legend prints the update just taken (no describe line)", () => {
    const L = values.f.train.losses;
    for (let s = 9; s <= 12; s += 1) {
      const n = updateOf(s);
      const { container, unmount } = render(<See312 step={s} values={values} animate={false} />);
      const p = plot(container);
      expect(p, `step ${s}`).not.toBeNull();
      const items = within(within(p).getByRole("list", { name: "Loss after each update, values" })).getAllByRole("listitem");
      expect(items[0], `step ${s}`).toHaveTextContent(`Loss after update ${n}`);
      expect(items[0], `step ${s}`).toHaveTextContent(L[n]);
      expect(items[1]).toHaveTextContent("Earlier updates");
      expect(p.querySelector(".gfx-describe"), `step ${s}`).toBeNull();
      unmount();
    }
  });

  it("the loss plot is capped at 24rem wide, so its height is the same on every step", () => {
    const lossCss = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "u3-1-2-loss.css"), "utf8");
    expect(lossCss).toMatch(/\.u312-loss\s*\{[^}]*max-width:\s*24rem/);
  });

  it("the plain twin of the loss plot lists update 0 and each update up to n (forced colours)", () => {
    setMedia("(forced-colors: active)", true);
    const L = values.f.train.losses;
    for (let s = 9; s <= 12; s += 1) {
      const n = updateOf(s);
      const { container, unmount } = render(<See312 step={s} values={values} animate={false} />);
      const table = within(plot(container)).getByRole("table", { name: "Loss after each update" });
      const body = within(table).getAllByRole("row").slice(1); // the header row is not an update
      expect(body, `step ${s}`).toHaveLength(n + 1);
      expect(body[0]).toHaveTextContent("0 (start)");
      expect(body[0]).toHaveTextContent(L[0]);
      expect(body[n]).toHaveTextContent(L[n]);
      unmount();
    }
  });

  it("the edge labels at steps 9-12 print each weight, an arrow, and its value after n updates (from the bound train weights)", () => {
    const { W1, W2 } = values.train;
    for (let s = 9; s <= 12; s += 1) {
      const n = updateOf(s);
      const { unmount } = render(<See312 step={s} values={values} animate={false} />);
      const exp = [
        `${values.W1[0][0]} → ${numText(W1[n][0][0])}`,
        `${values.W1[0][1]} → ${numText(W1[n][0][1])}`,
        `${values.W1[1][0]} → ${numText(W1[n][1][0])}`,
        `${values.W1[1][1]} → ${numText(W1[n][1][1])}`,
        `${values.W2[0][0]} → ${numText(W2[n][0])}`,
        `${values.W2[0][1]} → ${numText(W2[n][1])}`,
        "y",
      ];
      expect(weights(), `step ${s}`).toEqual(exp);
      unmount();
    }
  });
});

describe("See figure: the loss plot drawing, the network values and the captions at steps 9-12", () => {
  const T = values.train; // raw numbers from js/core, the source the plot and the network both print
  const N = T.losses.length;
  // Plot box in u3-1-2-loss.jsx: updates spread over x 84 to 304, losses over y 150 (zero) to 30 (the top loss).
  const X = (i) => 84 + (220 * i) / (N - 1);
  const Y = (l) => 150 + (30 - 150) * (l / Math.max(...T.losses));
  const updateOf = (step) => step - 7;
  const lines = (name) => {
    const box = [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
    return [...box.querySelectorAll(".flow-line")].map((l) => l.textContent);
  };
  // Props the plot hands to the Konva stage at this step (the stage loads lazily, so wait for it).
  async function plotAt(step) {
    konva.calls.length = 0;
    const r = render(<See312 step={step} values={values} animate={false} />);
    await waitFor(() => expect(konva.calls.length).toBeGreaterThan(0));
    const props = konva.calls.at(-1);
    r.unmount();
    return props;
  }

  it("the curve runs through the updates shown so far, each at its place in the plot", async () => {
    for (let s = 9; s <= 12; s += 1) {
      const n = updateOf(s);
      const p = await plotAt(s);
      const curve = p.shapes.find((sh) => sh.type === "line" && sh.colour === "--ink" && sh.width === 2);
      expect(curve.points.length / 2, `step ${s}`).toBe(n + 1);
      for (let i = 0; i <= n; i += 1) {
        expect(curve.points[2 * i], `step ${s} x ${i}`).toBeCloseTo(X(i), 6);
        expect(curve.points[2 * i + 1], `step ${s} y ${i}`).toBeCloseTo(Y(T.losses[i]), 6);
      }
    }
    // By the last step every loss the bind computed is on the curve: steps + 2 points.
    expect(N).toBe(T.steps + 2);
    const last = await plotAt(12);
    expect(last.shapes.find((sh) => sh.type === "line" && sh.colour === "--ink" && sh.width === 2).points.length / 2).toBe(T.steps + 2);
  });

  it("the large accent dot is the update just taken; earlier updates are small ink dots", async () => {
    for (let s = 9; s <= 12; s += 1) {
      const n = updateOf(s);
      const p = await plotAt(s);
      const dots = p.shapes.filter((sh) => sh.type === "circle");
      expect(dots, `step ${s}`).toHaveLength(n + 1);
      dots.forEach((d, i) => {
        expect(d.x).toBeCloseTo(X(i), 6);
        expect(d.y).toBeCloseTo(Y(T.losses[i]), 6);
        expect(d.r, `step ${s} dot ${i}`).toBe(i === n ? 6 : 3);
        expect(d.colour, `step ${s} dot ${i}`).toBe(i === n ? "--accent" : "--ink");
      });
    }
  });

  it("every plot label is at least 12 px, and the value over the big dot is the loss of the update just taken", async () => {
    const p = await plotAt(10);
    const texts = p.shapes.filter((sh) => sh.type === "text");
    for (const t of texts) expect(t.size, t.text).toBeGreaterThanOrEqual(12);
    const value = texts.find((t) => t.text === values.f.train.losses[3]);
    expect(value, "value label").toBeDefined();
    expect(value.colour).toBe("--ink");
  });

  it("at steps 9-12 the network prints the train values of the update just taken: y, L, z and the errors", () => {
    for (let s = 9; s <= 12; s += 1) {
      const done = s - 7; // same index the plot uses for its large dot
      const { unmount } = render(<See312 step={s} values={values} animate={false} />);
      expect(lines("Output"), `step ${s}`).toEqual([
        `bias ${raw(values.b2[0])} → ${cell(T.b2[done])}`,
        `sum z = ${cell(T.zOut[done])}`,
        `sigmoid y = ${cell(T.ys[done])}`,
        `error δ = ${cell(T.d2[done])}`,
      ]);
      expect(lines("Loss"), `step ${s}`).toEqual([`label ${values.label}`, `L = ${cell(T.losses[done])}`]);
      expect(lines("Hidden 2"), `step ${s}`).toEqual([
        `bias ${raw(values.b1[1])} → ${cell(T.b1[done][1])}`,
        `sum a = ${cell(T.a1[done][1])}`,
        `tanh h = ${cell(T.h1[done][1])}`,
        `error δ = ${cell(T.d1[done][1])}`,
      ]);
      unmount();
    }
  });

  it("at steps 0-8 the network still prints the starting example, not the train arrays", () => {
    const { unmount } = render(<See312 step={8} values={values} animate={false} />);
    expect(lines("Output")).toContain(`sigmoid y = ${cell(values.y)}`);
    expect(lines("Output")).toContain(`error δ = ${cell(values.back.d2)}`);
    expect(lines("Loss")).toContain(`L = ${cell(values.loss)}`);
    unmount();
  });

  it("the host bar scrolls into view once on each flip between the network and the plot, and never on other steps", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const frame = (step) => (
      <div className="seeit">
        <div className="seeit-bar" />
        <See312 step={step} values={values} animate={false} />
      </div>
    );
    const { rerender } = render(frame(9));
    expect(spy, "first render, plot already shown").not.toHaveBeenCalled();
    rerender(frame(8));
    expect(spy, "9 to 8").toHaveBeenCalledTimes(1);
    rerender(frame(7));
    rerender(frame(8));
    expect(spy, "steps within the network side").toHaveBeenCalledTimes(1);
    rerender(frame(9));
    expect(spy, "8 to 9").toHaveBeenCalledTimes(2);
    rerender(frame(10));
    rerender(frame(12));
    expect(spy, "steps within the plot side").toHaveBeenCalledTimes(2);
    expect(spy.mock.contexts[0]).toHaveClass("seeit-bar");
  });

  it("the dialogs at steps 9-12 carry ', first update' and keep the first update's worked lines; step 8 is untitled", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { unmount } = render(<See312 step={8} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Output/ }));
    expect(screen.getByRole("dialog", { name: "Output" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    unmount();
    const again = render(<See312 step={9} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Output/ }));
    const dialog = screen.getByRole("dialog", { name: "Output, first update" });
    expect(dialog.textContent).toContain("= 1 / (1 + 1.3562) = 0.4244");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Loss/ }));
    expect(screen.getByRole("dialog", { name: "Loss, first update" })).toBeInTheDocument();
    again.unmount();
  });

  it("caption 12's claim holds: the loss falls at every update, and each drop is smaller than the one before", () => {
    const L = T.losses;
    const drops = L.slice(1).map((l, i) => L[i] - l);
    expect(drops.length).toBeGreaterThanOrEqual(5); // updates 1 to 5, the caption's fifth update included
    drops.forEach((d) => expect(d).toBeGreaterThan(0));
    for (let i = 1; i < 5; i += 1) expect(drops[i], `drop ${i + 1} against drop ${i}`).toBeLessThan(drops[i - 1]);
  });
});

pointerAnnounceSuite(() => render(<Intuition312 values={values} />));
emptyDraftSuite(() => render(<Intuition312 values={values} />));
