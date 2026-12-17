// 3.2.2 figures through their real components: Intuition (add every step or last step only) and See (forward and backward sweeps over the unrolled chain, in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u3-2-2.js";
import { subject } from "../../../../js/units/u3/text/u3-2-2.js";
import Intuition322 from "./u3-2-2-intuition.jsx";
import See322, { EDGES, GAP, STAGES, weight } from "./u3-2-2-see.jsx";
import { livePackets } from "./unrolled.jsx";
import { stageFlowProps } from "../StageFlow.jsx";
import { boxSize, crossesGap, labelGap, labelText, labelWidth } from "../flowGeometry.js";
import { BLANK_TEXT, notReal } from "../../test/figure-numbers.js";

// Prop capture (as u3-1-2): a pass-through Flow that records what See hands it.
const flowProps = vi.hoisted(() => []);
vi.mock("../Flow.jsx", async (importOriginal) => {
  const { createElement } = await import("react");
  const real = await importOriginal();
  return {
    ...real,
    Flow: function FlowSpy(props) {
      flowProps.push(props);
      return createElement(real.Flow, props);
    },
  };
});

const { values } = bind(subject);
const SEE_LABEL = "Backpropagation through time: step by step";
// Edges as Unrolled hands them to StageFlow: idle and live text both reserve the label slot.
const edgesAt = (step) => livePackets(EDGES, step).map((e, i) => ({ ...e, slot: [EDGES[i].idle, EDGES[i].live] }));
const layoutAt = (step, edges = edgesAt(step)) => stageFlowProps({ stages: [...STAGES, weight(step)], edges, step, values, gap: GAP });

const radio = (name) => screen.getByRole("radio", { name });
const liveText = () => document.querySelector('.u322 [aria-live="polite"][aria-atomic="true"]').textContent;
// Body rows: [step, expression, state, value] as printed.
const rows = (c) =>
  [...c.querySelectorAll(".u322-row")].map((li) => [
    li.querySelector(".u322-step").textContent,
    li.querySelector(".u322-expr").textContent,
    li.querySelector(".u322-state").textContent,
    li.querySelector(".u322-val").textContent,
  ]);
const outLines = (c) => [...c.querySelectorAll(".u322-line dd")].map((dd) => dd.textContent);
const barClasses = (c) => [...c.querySelectorAll(".u322-row .u322-svg rect:not(.u322-track)")].map((r) => r.getAttribute("class"));

let errors;
beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-motion");
});

describe("Intuition figure: add every step or last step only", () => {
  it("renders with no console errors or warnings", () => {
    render(<Intuition322 values={values} />);
    expect(errors).toEqual([]);
  });

  it("is a group named for the weight gradient, with a legend over two radios; 'Add every step' starts checked", () => {
    render(<Intuition322 values={values} />);
    expect(screen.getByRole("group", { name: "Weight gradient as a sum over time steps" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Steps added into the gradient" })).toBeInTheDocument();
    expect(radio("Add every step")).toBeChecked();
    expect(radio("Last step only")).not.toBeChecked();
  });

  it("initial printed values: three rows (step, expression, state, term), the gradient, the update and the loss pair", () => {
    const { container } = render(<Intuition322 values={values} />);
    expect(rows(container)).toEqual([
      ["Step 1", "δ₁ × h₀ (h₀ = 0)", "added", "0.0000"],
      ["Step 2", "δ₂ × h₁", "added", "-0.1377"],
      ["Step 3", "δ₃ × h₂", "added", "-0.5108"],
    ]);
    expect(outLines(container)).toEqual(["-0.6485", "0.5 − 0.1 × (-0.6485) = 0.5649", "0.5718 to 0.5283"]);
  });

  it("the rows list is a real list and the printed values are the bound terms", () => {
    const { container } = render(<Intuition322 values={values} />);
    expect(container.querySelector("ul.u322-rows")).toBeInTheDocument();
    expect(container.querySelectorAll("li.u322-row")).toHaveLength(3);
  });

  it("choosing 'Last step only' marks steps 1 and 2 left out, and changes the gradient, update and loss", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition322 values={values} />);
    await user.click(radio("Last step only"));
    expect(rows(container).map((r) => r[2])).toEqual(["left out", "left out", "added"]);
    expect(outLines(container)).toEqual(["-0.5108", "0.5 − 0.1 × (-0.5108) = 0.5511", "0.5718 to 0.5378"]);
  });

  it("keyboard: arrow keys move the radio choice (native radio group) and the figure follows", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition322 values={values} />);
    radio("Add every step").focus();
    await user.keyboard("{ArrowDown}");
    expect(radio("Last step only")).toBeChecked();
    expect(outLines(container)[0]).toBe("-0.5108");
    await user.keyboard("{ArrowUp}");
    expect(radio("Add every step")).toBeChecked();
    expect(outLines(container)[0]).toBe("-0.6485");
  });

  it("every control changes at least one printed value: the radio choice changes the states, gradient and loss", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition322 values={values} />);
    const before = [rows(container), outLines(container)];
    await user.click(radio("Last step only"));
    const after = [rows(container), outLines(container)];
    expect(after).not.toEqual(before);
  });

  it("every printed number is a real number string at the start and after changing the control", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition322 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u322-val"), when).toEqual([]);
      expect(container.querySelectorAll(".u322-val"), when).toHaveLength(3);
      expect(container.querySelectorAll(".u322-line dd"), when).toHaveLength(3);
      for (const dd of container.querySelectorAll(".u322-line dd")) expect(dd.textContent.trim(), when).toMatch(/\d/);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    await user.click(radio("Last step only"));
    check("last step only");
    await user.click(radio("Add every step"));
    check("back to every step");
  });

  it("no text entry, so no invalid-entry state: there is no alert and no spinbutton", () => {
    render(<Intuition322 values={values} />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("the live region is polite and atomic, speaks the mode, gradient, weight and loss, and updates on each change", async () => {
    const user = userEvent.setup();
    render(<Intuition322 values={values} />);
    const live = document.querySelector('.u322 [aria-live="polite"][aria-atomic="true"]');
    expect(live).toBeInTheDocument();
    expect(liveText()).toBe("Add every step. Weight gradient -0.6485. The recurrent weight becomes 0.5649. The loss goes from 0.5718 to 0.5283.");
    await user.click(radio("Last step only"));
    expect(liveText()).toBe("Last step only. Weight gradient -0.5108. The recurrent weight becomes 0.5511. The loss goes from 0.5718 to 0.5378.");
  });

  it("states are in words, not colour alone: 'added' or 'left out' is printed, and the bars differ in fill, not only in hue", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition322 values={values} />);
    expect(barClasses(container)).toEqual(["u322-fill", "u322-fill", "u322-fill"]);
    await user.click(radio("Last step only"));
    expect(barClasses(container)).toEqual(["u322-skip", "u322-skip", "u322-fill"]);
    expect(rows(container).map((r) => r[2])).toEqual(["left out", "left out", "added"]);
  });

  it("the bar svg is hidden from assistive technology and each printed value is in text", () => {
    const { container } = render(<Intuition322 values={values} />);
    expect(container.querySelector(".u322-svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".u322-val")).toHaveLength(3);
  });

  it("the Intuition figure prints no hex colour and adds no transitions (CSS check, fixed token use)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const css = readFileSync(join(process.cwd(), "app/src/figures/u3/u3-2-2-intuition.css"), "utf8");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/transition\s*:/);
  });
});

describe("Intuition figure: the two tables (parameter terms and a loss at every step)", () => {
  const tables = (c) => [...c.querySelectorAll("table.matrix")];
  const body = (t) => [...t.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((x) => x.textContent));
  const fix = (n) => n.toFixed(4);

  it("two real tables with captions and row and column headers", () => {
    const { container } = render(<Intuition322 values={values} />);
    const [a, b] = tables(container);
    expect(a.querySelector("caption").textContent).toBe("Gradient terms, one per step: δ × old state, δ × input, δ × 1");
    expect(b.querySelector("caption").textContent).toBe("A loss at every step");
    expect([...a.querySelectorAll("thead th[scope=col]")].map((x) => x.textContent)).toEqual(["Step", "Recurrent weight", "Input weight", "Bias"]);
    expect([...a.querySelectorAll("tbody th[scope=row]")].map((x) => x.textContent)).toEqual(["Step 1", "Step 2", "Step 3", "Sum"]);
    expect(b.querySelectorAll("tbody th[scope=row]")).toHaveLength(5);
  });

  it("parameter terms: delta x old state, delta x input, delta; each column adds up to its Sum row", () => {
    const { container } = render(<Intuition322 values={values} />);
    const rowsA = body(tables(container)[0]).map((r) => r.slice(1).map(Number));
    // Independent reference: gradients of a 3-step run with w_hh 0.5, w_xh 1, b 0, h0 0, inputs 1, 0.5, -1, target 0.5 on the last step.
    const d = [-0.0379703205508, -0.1808220969162, -0.7226990461082];
    const h = [0, 0.7615941559558, 0.7068159214];
    const x = [1, 0.5, -1];
    const cols = [d.map((v, i) => v * h[i]), d.map((v, i) => v * x[i]), d];
    cols.forEach((vals, c) => {
      vals.forEach((v, i) => expect(rowsA[i][c], `step ${i + 1} col ${c}`).toBeCloseTo(v, 3));
      expect(rowsA[3][c]).toBeCloseTo(vals.reduce((a, b) => a + b, 0), 3);
    });
    expect(rowsA[3].map((n) => n.toFixed(4))).toEqual([fix(values.gW), "0.5943", "-0.9415"]);
  });

  it("loss at every step: states, own error, error sent back, their sum and the step loss; total 0.6274 against 0.5718", () => {
    const { container } = render(<Intuition322 values={values} />);
    const rowsB = body(tables(container)[1]);
    expect(rowsB.map((r) => r[0])).toEqual(["State h", "Error h − y at this step", "Error sent back from the next step", "Gradient at h (the two added)", "Step loss ½(h − y)²"]);
    expect(rowsB[0].slice(1)).toEqual(["0.7616", "0.7068", "-0.5694"]);
    expect(rowsB[1].slice(1)).toEqual(["0.2616", "0.2068", "-1.0694"]);
    expect(rowsB[2].slice(1)).toEqual(["-0.0387", "-0.3613", "0.0000"]);
    expect(rowsB[3].slice(1)).toEqual(["0.2229", "-0.1545", "-1.0694"]);
    expect(rowsB[4].slice(1)).toEqual(["0.0342", "0.0214", "0.5718"]);
    expect(container.querySelector(".u322-total").textContent).toBe("Total loss 0.6274. A loss on the last step alone is 0.5718.");
  });

  it("the sent-back error of each row equals the gradient minus its own error", () => {
    const { container } = render(<Intuition322 values={values} />);
    const rowsB = body(tables(container)[1]).map((r) => r.slice(1).map(Number));
    for (let i = 0; i < 3; i += 1) expect(rowsB[1][i] + rowsB[2][i]).toBeCloseTo(rowsB[3][i], 3);
  });

  it("every cell is a real number and no placeholder shows; the radio choice does not change the tables", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition322 values={values} />);
    const before = tables(container).map((t) => t.textContent);
    expect(notReal(container, ".matrix tbody td")).toEqual([]);
    await user.click(radio("Last step only"));
    expect(tables(container).map((t) => t.textContent)).toEqual(before);
    expect(container.textContent).not.toMatch(BLANK_TEXT);
  });
});

describe("See figure: unrolled forward sweep, backward sweep and the shared weight", () => {
  // Independent reference (not js/core): scalar tanh RNN, loss 1/2 (h3 - y)^2, backward right to left.
  const bptt = ({ whh, wxh, b }, xs, y, eta) => {
    const h = [0];
    for (const x of xs) h.push(Math.tanh(whh * h.at(-1) + wxh * x + b));
    const slope = xs.map((_, t) => 1 - h[t + 1] ** 2);
    const dh = [];
    dh[3] = h[3] - y;
    const delta = [];
    const terms = [];
    for (let t = 3; t >= 1; t -= 1) {
      delta[t - 1] = dh[t] * slope[t - 1];
      terms[t - 1] = delta[t - 1] * h[t - 1];
      dh[t - 1] = whh * delta[t - 1];
    }
    const gW = terms.reduce((a, c) => a + c, 0);
    return { h: h.slice(1), slope, dh, delta, terms, gW, next: whh - eta * gW, loss: 0.5 * (h[3] - y) ** 2, running: [terms[2], terms[2] + terms[1], gW] };
  };
  const { rnn } = subject.data;
  const R = bptt(rnn.p, rnn.xs, rnn.y, rnn.eta);
  const f4 = (x) => x.toFixed(4);

  const NAME = "Backpropagation through time: forward sweep, loss, backward sweep and the shared weight";
  const ORDER = ["Forward t = 1", "Forward t = 2", "Forward t = 3", "Loss", "Backward t = 3", "Backward t = 2", "Backward t = 1", "Shared weight wₕₕ"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (id) => [...document.querySelectorAll(`[data-node="${id}"] .flow-line`)].map((el) => el.textContent);
  const edgeList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const strip = () => screen.getByRole("group", { name: "Data at this step" }).textContent;
  const x = (el) => Number(/translate\(\s*(-?[\d.]+)px/.exec(el.style.transform)?.[1]);
  const y = (el) => Number(/translate\(\s*-?[\d.]+px,\s*(-?[\d.]+)px/.exec(el.style.transform)?.[1]);
  const at = (id) => document.querySelector(`.react-flow__node[data-id="${id}"]`);

  it("renders with no console errors or warnings; a named group with every box", () => {
    render(<See322 step={0} values={values} animate={false} />);
    expect(errors).toEqual([]);
    expect(screen.getByRole("group", { name: NAME })).toBeInTheDocument();
    expect([...labels()].sort()).toEqual([...ORDER].sort());
  });

  it("forward boxes run left to right, backward boxes sit below them and run from the right end back to the left", () => {
    render(<See322 step={0} values={values} animate={false} />);
    const f = [1, 2, 3].map((n) => x(at(`f${n}`)));
    const b = [1, 2, 3].map((n) => x(at(`b${n}`)));
    expect(f).toEqual([...f].sort((p, q) => p - q));
    expect(new Set(f).size).toBe(3);
    expect(b).toEqual(f); // backward step t sits under forward step t
    expect(y(at("b1"))).toBeGreaterThan(y(at("f1")));
    expect(x(at("loss"))).toBeGreaterThan(x(at("b3")));
    expect(y(at("w"))).toBeGreaterThan(y(at("b1")));
  });

  it("the edge list reads the backward edges right to left and the terms into the shared weight", () => {
    render(<See322 step={0} values={values} animate={false} />);
    const list = edgeList();
    expect(list).toContain("Forward t = 1 to Forward t = 2: h₁");
    expect(list).toContain("Loss to Backward t = 3: ∂L/∂h₃");
    expect(list).toContain("Backward t = 3 to Backward t = 2: wₕₕ·δ₃");
    expect(list).toContain("Backward t = 2 to Backward t = 1: wₕₕ·δ₂");
    for (const n of [1, 2, 3]) expect(list).toContain(`Backward t = ${n} to Shared weight wₕₕ: term`);
    expect(list).toContain("Forward, left to right: Forward t = 1, Forward t = 2, Forward t = 3");
    expect(list).toContain("Backward, right to left: Backward t = 3, Backward t = 2, Backward t = 1");
  });

  it("the current box follows eight steps: three forward, the loss, three backward, then the weight update", () => {
    const CUR = [["Forward t = 1"], ["Forward t = 2"], ["Forward t = 3"], ["Loss"], ["Backward t = 3", "Shared weight wₕₕ"], ["Backward t = 2", "Shared weight wₕₕ"], ["Backward t = 1", "Shared weight wₕₕ"], ["Shared weight wₕₕ"]];
    for (let s = 0; s < 8; s += 1) {
      const { unmount } = render(<See322 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...CUR[s]].sort());
      unmount();
    }
  });

  it("forward boxes show x, h and the slope once reached, matching an independent run", () => {
    const { rerender } = render(<See322 step={0} values={values} animate={false} />);
    expect(lines("f2")).toEqual([]);
    for (let t = 0; t < 3; t += 1) {
      rerender(<See322 step={t} values={values} animate={false} />);
      expect(lines(`f${t + 1}`)).toEqual([`x${"₁₂₃"[t]} = ${f4(rnn.xs[t])}`, `h${"₁₂₃"[t]} = ${f4(R.h[t])}`, `slope = ${f4(R.slope[t])}`]);
    }
  });

  it("the backward sweep fills the boxes right to left with the gradient, delta and term of each step", () => {
    const { rerender } = render(<See322 step={3} values={values} animate={false} />);
    expect(lines("loss")).toEqual([`target y = ${f4(rnn.y)}`, `L = ${f4(R.loss)}`, `∂L/∂h₃ = ${f4(R.dh[3])}`]);
    expect(lines("b3")).toEqual([]);
    for (const [step, t] of [[4, 2], [5, 1], [6, 0]]) {
      rerender(<See322 step={step} values={values} animate={false} />);
      expect(lines(`b${t + 1}`), `step ${step}`).toEqual([`∂L/∂h${"₁₂₃"[t]} = ${f4(R.dh[t + 1])}`, `δ${"₁₂₃"[t]} = ${f4(R.delta[t])}`, `δ${"₁₂₃"[t]}·h${"₀₁₂"[t]} = ${f4(R.terms[t])}`]);
    }
  });

  it("the factor passed back each step rides on the reversed edge as a live number", () => {
    const { rerender } = render(<See322 step={4} values={values} animate={false} />);
    expect(edgeList()).toContain(`Loss to Backward t = 3: ∂L/∂h₃ = ${f4(R.dh[3])}`);
    expect(edgeList()).toContain("Backward t = 3 to Backward t = 2: wₕₕ·δ₃");
    rerender(<See322 step={5} values={values} animate={false} />);
    expect(edgeList()).toContain(`Backward t = 3 to Backward t = 2: wₕₕ·δ₃ = ${f4(R.dh[2])}`);
    rerender(<See322 step={6} values={values} animate={false} />);
    expect(edgeList()).toContain(`Backward t = 2 to Backward t = 1: wₕₕ·δ₂ = ${f4(R.dh[1])}`);
  });

  it("the shared weight accumulates one term per backward step, ends at the weight gradient, then updates", () => {
    const { rerender } = render(<See322 step={3} values={values} animate={false} />);
    expect(lines("w")).toEqual([]);
    for (const [step, k] of [[4, 1], [5, 2], [6, 3]]) {
      rerender(<See322 step={step} values={values} animate={false} />);
      expect(lines("w"), `step ${step}`).toEqual(["wₕₕ = 0.5000", `terms added: ${k} of 3`, `running sum = ${f4(R.running[k - 1])}`]);
    }
    expect(f4(R.running[2])).toBe(f4(R.gW));
    rerender(<See322 step={7} values={values} animate={false} />);
    expect(lines("w")).toEqual([`gradient = ${f4(R.gW)}`, "rate η = 0.1000", `new wₕₕ = ${f4(R.next)}`]);
  });

  it("the In/Out strip names what goes in and what comes out at each step", () => {
    const { rerender } = render(<See322 step={0} values={values} animate={false} />);
    expect(strip()).toContain(`h₁ = ${f4(R.h[0])}`);
    expect(strip()).toContain(`slope = ${f4(R.slope[0])}`);
    rerender(<See322 step={3} values={values} animate={false} />);
    expect(strip()).toContain(`L = ${f4(R.loss)}`);
    rerender(<See322 step={5} values={values} animate={false} />);
    expect(strip()).toContain(`∂L/∂h₂ = ${f4(R.dh[2])}`);
    expect(strip()).toContain(`δ₂ = ${f4(R.delta[1])}`);
    expect(strip()).toContain(`δ₂·h₁ = ${f4(R.terms[1])}`);
    rerender(<See322 step={7} values={values} animate={false} />);
    expect(strip()).toContain(`new wₕₕ = ${f4(R.next)}`);
  });

  it("every printed value is a real number at each of the eight steps: no blank, NaN or undefined", () => {
    for (let step = 0; step < 8; step++) {
      const { unmount, container } = render(<See322 step={step} values={values} animate={false} />);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      const nums = [...container.querySelectorAll(".flow-line, .flow-packet")].map((n) => n.textContent).filter((t) => t.includes("="));
      expect(nums.length, `step ${step}`).toBeGreaterThan(0);
      for (const t of nums) expect(t, `step ${step}`).toMatch(/= -?\d+\.\d{4}$/);
      unmount();
    }
  });

  it("changing the bound weight or target changes the numbers shown, and they match a fresh independent run", () => {
    const base = render(<See322 step={6} values={values} animate={false} />).container.textContent;
    const alt = (patch) => bind({ ...subject, data: { ...subject.data, rnn: { ...rnn, ...patch } } }).values;
    const p2 = { ...rnn.p, whh: 0.9 };
    const { container } = render(<See322 step={6} values={alt({ p: p2 })} animate={false} />);
    expect(container.textContent).not.toBe(base);
    const R2 = bptt(p2, rnn.xs, rnn.y, rnn.eta);
    expect(container.querySelector('[data-node="b1"]').textContent).toContain(f4(R2.delta[0]));
    expect(container.querySelector('[data-node="w"]').textContent).toContain(f4(R2.gW));
    const { container: c3 } = render(<See322 step={3} values={alt({ y: -0.5 })} animate={false} />);
    expect(c3.querySelector('[data-node="loss"]').textContent).toContain(f4(bptt(rnn.p, rnn.xs, -0.5, rnn.eta).loss));
  });

  it("opening a backward box shows its live maths; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See322 step={6} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Backward t = 2/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Backward, step 2" });
    expect(dialog.textContent).toContain(`= ${f4(R.delta[1])}`);
    expect(dialog.textContent).toContain(`= ${f4(R.terms[1])}`);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("with animation on, a forward step moves the packet dot; with animate=false nothing moves", () => {
    const { container, rerender } = render(<See322 step={4} values={values} animate />);
    rerender(<See322 step={5} values={values} animate />);
    expect(container.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
    rerender(<See322 step={6} values={values} animate={false} />);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("Loss shares the backward row: its top edge is the same y as b1, b2 and b3", () => {
    render(<See322 step={0} values={values} animate={false} />);
    for (const id of ["b1", "b2", "b3"]) expect(y(at("loss")), id).toBe(y(at(id)));
  });

  it("the shared weight box is centred under b2 (centres within 1px)", () => {
    render(<See322 step={0} values={values} animate={false} />);
    const centre = (el) => x(el) + parseFloat(el.style.width) / 2;
    expect(Math.abs(centre(at("w")) - centre(at("b2")))).toBeLessThanOrEqual(1);
  });

  it("node positions and sizes are identical at every one of the eight steps", () => {
    const layout = () => Object.fromEntries([...document.querySelectorAll(".react-flow__node")].map((el) => [el.dataset.id, [x(el), y(el), el.style.width, el.style.height]]));
    const { rerender } = render(<See322 step={0} values={values} animate={false} />);
    const first = layout();
    expect(Object.keys(first).sort()).toEqual(["b1", "b2", "b3", "f1", "f2", "f3", "loss", "w"]);
    for (let s = 1; s < 8; s += 1) {
      rerender(<See322 step={s} values={values} animate={false} />);
      expect(layout(), `step ${s}`).toEqual(first);
    }
  });

  it("the elbow edges (f3 to Loss, b1 to the weight, b3 to the weight) are elbow paths with exactly one bend", () => {
    const { container } = render(<See322 step={0} values={values} animate={false} />);
    for (const id of ["ffl", "tw1", "tw3"]) {
      const path = container.querySelector(`.flow-edge[data-edge="${id}"]`);
      expect(path.tagName.toLowerCase(), id).toBe("path");
      expect(path.getAttribute("data-route"), id).toBe("elbow");
      expect(path.getAttribute("d").match(/Q/g) ?? [], id).toHaveLength(1);
    }
  });

});

// Width fit: jsdom has no layout, so the scroller's clientWidth (the column the Flow measures) is stubbed.
describe("See figure: width fit at the scroller's width (scale, never a sideways scroll)", () => {
  const withView = (px, fn) => {
    const orig = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
    Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get() { return this.classList?.contains("flow-scroll") ? px : 0; } });
    try {
      return fn();
    } finally {
      if (orig) Object.defineProperty(Element.prototype, "clientWidth", orig);
      else delete Element.prototype.clientWidth;
    }
  };
  const fit = (px) =>
    withView(px, () => {
      const { container, unmount } = render(<See322 step={0} values={values} animate={false} />);
      const canvas = container.querySelector(".flow-canvas");
      const out = { width: canvas.style.width, height: canvas.style.height, transform: canvas.style.transform, wrapEdges: container.querySelectorAll('.flow-edge[data-route="wrap"]').length };
      unmount();
      return out;
    });

  it.each([
    [902, "scale(0.854)"],
    [988, "scale(0.935)"],
  ])("at %d px the row is scaled to %s, natural 1056 by 488 underneath", (px, transform) => {
    expect(fit(px)).toMatchObject({ transform, width: "1056px", height: "488px", wrapEdges: 0 });
  });

  it.each([1062, 1118, 1204, 1278])("at %d px the row fits at natural size: no transform, 1056 by 488", (px) => {
    expect(fit(px)).toMatchObject({ transform: "", width: "1056px", height: "488px", wrapEdges: 0 });
  });

  it("wrap={false} reaches Flow: every Flow See draws gets wrap false, and at 700 px nothing is cut into bands", () => {
    flowProps.length = 0;
    expect(fit(700)).toMatchObject({ wrapEdges: 0, transform: "" });
    expect(flowProps.length).toBeGreaterThan(0);
    for (const p of flowProps) expect(p.wrap).toBe(false);
  });
});

// Stability: the gap holds its chips, so the shared weight stays centred under b2 at every step.
describe("See figure: chips fit the gaps, boxes fit their height", () => {
  const W = STAGES[0].width; // box width
  const WW = weight(0).width; // weight box width
  const H_MAX = 108; // all boxes: H in the source
  const G = 140; // backward gap (u3-2-2-see.jsx G, not exported)
  const at = (nodes, id) => nodes.find((n) => n.id === id);

  it("every forward chip that crosses a gap fits it: labelGap(text) <= GAP at all 8 steps", () => {
    for (let s = 0; s < 8; s += 1) {
      const crossing = layoutAt(s).edges.filter((e) => crossesGap(e) && labelText(e));
      expect(crossing.map((e) => e.id), `step ${s}`).toEqual(["ff1", "ff2"]);
      for (const e of crossing) expect(labelGap(labelText(e)), `${e.id} step ${s}`).toBeLessThanOrEqual(GAP);
    }
  });

  it("the shared weight stays centred under b2 with a 13-character forward chip; 14 characters drifts it off", () => {
    const chip = (n) => "a".repeat(n);
    const withChip = (n) => edgesAt(0).map((e) => (e.id === "ff1" || e.id === "ff2" ? { ...e, slot: [chip(n)] } : e));
    const widest = layoutAt(0, withChip(13)).nodes;
    expect(labelGap(chip(13))).toBeLessThanOrEqual(GAP);
    const w = at(widest, "w");
    const b2 = at(widest, "b2");
    expect(w.position.x).toBe(b2.position.x + (W - WW) / 2);
    expect(w.position.x + WW / 2).toBe(b2.position.x + W / 2);
    // Limit: one more character widens the gap past GAP, so b2 moves and the weight no longer sits under it.
    expect(labelGap(chip(14))).toBeGreaterThan(GAP);
    const drift = at(layoutAt(0, withChip(14)).nodes, "b2");
    expect(drift.position.x).not.toBe(b2.position.x);
  });

  it("each backward chip text fits the backward gap: labelWidth(text) <= G (140) at all 8 steps", () => {
    for (let s = 0; s < 8; s += 1) {
      const back = layoutAt(s).edges.filter((e) => /^(bl|bb|tw)/.test(e.id));
      expect(back.map((e) => e.id), `step ${s}`).toEqual(["bl3", "bb2", "bb1", "tw3", "tw2", "tw1"]);
      for (const e of back) for (const text of e.slot) expect(labelWidth(text), `${e.id} "${text}" step ${s}`).toBeLessThanOrEqual(G);
    }
  });

  it("every box, its height left to size, is at most 108 tall and no wider than its box, at all 8 steps", () => {
    for (let s = 0; s < 8; s += 1) {
      for (const n of layoutAt(s).nodes) {
        const size = boxSize({ ...n, height: undefined });
        expect(size.h, `${n.id} step ${s}`).toBeLessThanOrEqual(H_MAX);
        expect(size.w, `${n.id} step ${s}`).toBeLessThanOrEqual(n.width);
      }
    }
  });
});

describe("SeeIt around the See figure", () => {
  const CAPTIONS = [
    "Forward, step 1: the input 1 and the starting memory 0 give h1 = 0.7616. The slope 0.4200 is kept for the way back.",
    "Forward, step 2: the input 0.5 and h1 give h2 = 0.7068, with slope 0.5004.",
    "Forward, step 3: the input -1 and h2 give h3 = -0.5694, with slope 0.6758.",
    "Compare h3 with the target 0.5: the loss is 0.5718 and the gradient at h3 is -1.0694.",
    "Backward, step 3: the gradient -1.0694 times the slope 0.6758 gives δ3 = -0.7227. Its term for the shared weight is δ3 times h2, which is -0.5108.",
    "Backward, step 2: δ3 passes back times 0.5, so the gradient at h2 is -0.3613. Times the slope 0.5004 it gives δ2 = -0.1808, and its term -0.1377 joins the running sum, now -0.6485.",
    "Backward, step 1: the gradient at h1 is -0.0904 and δ1 = -0.0380. Its term 0.0000 completes the weight gradient -0.6485.",
    "Move the recurrent weight against the gradient with a learning rate of 0.1: 0.5 becomes 0.5649, and the loss falls from 0.5718 to 0.5283.",
  ];

  it("walks the eight captions, each filled with the printed numbers, and the figure follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See322} values={values} label={SEE_LABEL} />);
    const fig = screen.getByRole("figure", { name: SEE_LABEL });
    const seen = [];
    for (let i = 0; i < 8; i += 1) {
      expect(within(fig).getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      seen.push(container.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(seen).toEqual(CAPTIONS);
    for (const c of seen) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(container.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Shared weight wₕₕ");
  });

  it("Back is disabled on the first step; the arrow keys step the figure, and Right does not run past the last step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See322} values={values} label={SEE_LABEL} />);
    const fig = screen.getByRole("figure", { name: SEE_LABEL });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Forward t = 3");
    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Forward t = 2");
    for (let i = 0; i < 9; i += 1) await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 8 of 8")).toBeInTheDocument();
  });
});
