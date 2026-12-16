// 3.1.2 figures through their real components: Intuition (two inputs of one neuron, sliders and number boxes, live region) and See (layered network in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u3/text/u3-1-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u3-1-2.js";
import Intuition312 from "./u3-1-2-intuition.jsx";
import See312 from "./u3-1-2-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const input = (n) => screen.getByRole("slider", { name: `Input ${n}` });
const box = (n) => screen.getByRole("spinbutton", { name: `Input ${n} as a number` });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const sumText = (c) => c.querySelector(".u312-sum").textContent;
const outs = (c) => [...c.querySelectorAll(".u312-out")].map((p) => p.textContent);
const foldRows = (c) => [...c.querySelectorAll(".u312-list dd")].map((d) => d.textContent);

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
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
  const CURRENT = [["Input 1", "Input 2"], ["Hidden 1", "Hidden 2"], ["Hidden 1", "Hidden 2"], ["Output"], ["Output"], ["Loss"], ["Output", "Loss"], ["Hidden 1", "Hidden 2"], []];
  const LIT_EDGES = [0, 4, 0, 2, 0, 1, 1, 2, 6];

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
    for (let s = 0; s < 9; s += 1) {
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

  it("SeeIt walks nine steps of captions with numbers filled and the lit neurons following each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See312} values={values} label="Feedforward network: step by step" />);
    const captions = [];
    for (let i = 0; i < 9; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 9`)).toBeInTheDocument();
      expect(current()).toEqual(CURRENT[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 8) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    expect(captions[0]).toBe("The input is x = [1, 2]. The hidden layer has 2 tanh neurons and the output layer has 1 sigmoid neuron.");
    expect(captions[2]).toBe("Tanh turns each pre-activation into a hidden value: h = [0.0997, 0.6044].");
    expect(captions[3]).toBe("The output neuron weighs the hidden values: z = 1·(0.0997) + (-1)·(0.6044) + (0.2) = -0.3047.");
    expect(captions[4]).toBe("Sigmoid turns z into the probability y = 0.4244 that the label is 1.");
    expect(captions[5]).toBe("The correct label is 1, so the loss is −ln(0.4244) = 0.8571.");
    expect(captions[6]).toBe("Backward from the loss: the output error is y − label = 0.4244 − 1 = -0.5756, which gives the gradient of the output weights, [-0.0574, -0.3479].");
    expect(captions[7]).toBe("The error goes back through the output weights and the tanh slopes: the hidden errors are [-0.5699, 0.3654].");
    expect(captions[8]).toBe("Every weight steps against its gradient with a learning rate of 0.5: the output moves from 0.4244 to 0.8549, and the loss falls from 0.8571 to 0.1567.");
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

pointerAnnounceSuite(() => render(<Intuition312 values={values} />));
emptyDraftSuite(() => render(<Intuition312 values={values} />));
