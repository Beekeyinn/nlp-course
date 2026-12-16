// 2.2.4 figures through their real components: Intuition (three probability fields, bars, live summary) and See (six-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u2/text/u2-2-4.js";
import { bind } from "../../subjects/u2-2-4.js";
import { SLIDE_REF, EXAM_REF } from "../../../../tests/lib/patterns.js";
import { BLANK_TEXT, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition224 from "./u2-2-4-intuition.jsx";
import See224 from "./u2-2-4-see.jsx";

const { values } = bind(subject);
const field = (n) => screen.getByRole("slider", { name: `Word ${n} probability` });
const num = (n) => screen.getByRole("spinbutton", { name: `Word ${n} probability as a number` });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const barText = (c) => [...c.querySelectorAll(".u224-bar .u224-val")].map((el) => el.textContent);
const chainText = (c) => [...c.querySelectorAll(".u224-chain")].map((el) => el.textContent);
const sumText = (c) => c.querySelector(".u224-sum").textContent;
const fillWidths = (c) => [...c.querySelectorAll(".u224-bar .u224-fill")].map((el) => Number(el.getAttribute("width")));

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

describe("Intuition figure: three probability fields", () => {
  it("renders with the group named, three sliders and number boxes starting at the bound probabilities", () => {
    render(<Intuition224 values={values} />);
    expect(screen.getByRole("group", { name: "Perplexity of three word probabilities" })).toBeInTheDocument();
    expect(field(1)).toHaveAttribute("type", "range");
    expect(field(1)).toHaveValue("0.5");
    expect(field(2)).toHaveValue("0.25");
    expect(field(3)).toHaveValue("0.5");
    expect(num(2)).toHaveValue(0.25);
    for (const s of [field(1), field(2), field(3)]) {
      expect(s).toHaveAttribute("min", "0");
      expect(s).toHaveAttribute("max", "1");
    }
  });

  it("prints the initial chain and perplexity: 0.5 × 0.25 × 0.5 = 0.0625 and PP = 2.5198", () => {
    const { container } = render(<Intuition224 values={values} />);
    expect(chainText(container)[0]).toBe("0.5 × 0.25 × 0.5 = 0.0625");
    // MathText keeps KaTeX annotation text (PP\mathrm{PP}) in textContent, so match the plain tail only
    expect(chainText(container)[1]).toContain("= 0.0625 to the power −1/3 = 2.5198");
    expect(sumText(container)).toBe("The model is about as unsure as choosing between 2.52 equally likely words at each step.");
  });

  it("prints one bar per word showing its choices, and the perplexity bar", () => {
    const { container } = render(<Intuition224 values={values} />);
    // whole numbers print plain ("2 choices"), the rest at 4 dp
    expect(barText(container)).toEqual(["2 choices", "4 choices", "2 choices", "2.5198"]);
    expect(container.querySelectorAll(".u224-fill-pp")).toHaveLength(1);
  });

  it("the bar widths share one scale, and the perplexity bar is the accent fill", () => {
    const { container } = render(<Intuition224 values={values} />);
    const w = fillWidths(container);
    expect(w).toHaveLength(4);
    expect(w[1]).toBeCloseTo(100, 6); // the largest value (4 choices) fills the track
    expect(w[3]).toBeCloseTo((2.5198 / 4) * 100, 1);
  });

  it("the bar list is a labelled list and every bar row prints its value as text", () => {
    const { container } = render(<Intuition224 values={values} />);
    const list = screen.getByRole("list", { name: "Choices per word and perplexity, one scale" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(container.querySelectorAll(".u224-svg")).toHaveLength(4);
    expect([...container.querySelectorAll(".u224-svg")].every((s) => s.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("the slider and the number box move together, and the chain and the bars follow", () => {
    const { container } = render(<Intuition224 values={values} />);
    fireEvent.change(field(2), { target: { value: "0.5" } });
    expect(num(2)).toHaveValue(0.5);
    expect(chainText(container)[0]).toBe("0.5 × 0.5 × 0.5 = 0.1250");
    expect(barText(container)[1]).toBe("2 choices");
    // (0.125)^(-1/3) = 2
    expect(chainText(container)[1]).toContain("= 0.1250 to the power −1/3 = 2");
    fireEvent.change(num(1), { target: { value: "1" } });
    expect(field(1)).toHaveValue("1");
    expect(chainText(container)[0]).toBe("1 × 0.5 × 0.5 = 0.2500");
  });

  it("every control changes at least one printed output (mutating each input moves the perplexity or the chain)", () => {
    const { container } = render(<Intuition224 values={values} />);
    const pp = () => barText(container)[3];
    const before = pp();
    fireEvent.change(field(1), { target: { value: "0.8" } });
    expect(pp()).not.toBe(before);
    const mid = pp();
    fireEvent.change(field(2), { target: { value: "0.9" } });
    expect(pp()).not.toBe(mid);
    const mid2 = pp();
    fireEvent.change(field(3), { target: { value: "0.1" } });
    expect(pp()).not.toBe(mid2);
  });

  it("Shift with an arrow key moves a probability by 0.1 and clamps at 0", async () => {
    const user = userEvent.setup();
    render(<Intuition224 values={values} />);
    field(1).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(field(1)).toHaveValue("0.6");
    expect(num(1)).toHaveValue(0.6);
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(field(1)).toHaveValue("0");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(field(1)).toHaveValue("0.1");
    // Home and End on a range are native and unreliable in jsdom (user-event selection stub): checked in the browser pass.
  });

  it("an invalid number shows an alert with aria-invalid and keeps the last good value", () => {
    const { container } = render(<Intuition224 values={values} />);
    fireEvent.change(num(1), { target: { value: "1.5" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a number from 0 to 1. The figure keeps the last good value.");
    expect(num(1)).toHaveAttribute("aria-invalid", "true");
    expect(num(1)).toHaveAccessibleDescription(/Use a number from 0 to 1/);
    expect(field(1)).toHaveValue("0.5");
    expect(chainText(container)[0]).toBe("0.5 × 0.25 × 0.5 = 0.0625");
  });

  it("a negative entry is invalid too, and an emptied box shows no alert and keeps the value", async () => {
    const user = userEvent.setup();
    render(<Intuition224 values={values} />);
    fireEvent.change(num(3), { target: { value: "-0.2" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0 to 1");
    await user.clear(num(3));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field(3)).toHaveValue("0.5");
  });

  it("blur clears an invalid draft, restoring the box to the last good value", () => {
    render(<Intuition224 values={values} />);
    fireEvent.change(num(1), { target: { value: "2" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.blur(num(1));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(num(1)).toHaveValue(0.5);
  });

  it("a probability of 0 is accepted: the perplexity reads infinite in words, never Infinity or NaN", () => {
    const { container } = render(<Intuition224 values={values} />);
    fireEvent.change(num(2), { target: { value: "0" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(barText(container)).toEqual(["2 choices", "infinite choices", "2 choices", "infinite"]);
    expect(container.textContent).not.toMatch(/Infinity|NaN|undefined/);
    expect(sumText(container)).toMatch(/A zero probability makes the product 0, so the perplexity is infinite/);
    expect(chainText(container)[0]).toBe("0.5 × 0 × 0.5 = 0");
    expect(fillWidths(container)[1]).toBe(100);
    expect(fillWidths(container)[3]).toBe(100);
    expect(liveText()).toBe("Probabilities 0.5, 0, 0.5. Product 0. Perplexity infinite.");
  });

  it("the other two probabilities accept exactly 0 too", () => {
    const { container } = render(<Intuition224 values={values} />);
    fireEvent.change(field(1), { target: { value: "0" } });
    expect(barText(container)[3]).toBe("infinite");
    fireEvent.change(field(1), { target: { value: "0.5" } });
    fireEvent.change(field(3), { target: { value: "0" } });
    expect(barText(container)[3]).toBe("infinite");
    expect(container.textContent).not.toMatch(/Infinity|NaN/);
  });

  it("the live summary speaks the probabilities, the product and the perplexity, and updates on keyboard input", async () => {
    const user = userEvent.setup();
    render(<Intuition224 values={values} />);
    expect(liveText()).toBe("Probabilities 0.5, 0.25, 0.5. Product 0.0625. Perplexity 2.5198.");
    field(2).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toBe("Probabilities 0.5, 0.35, 0.5. Product 0.0875. Perplexity 2.2525.");
  });

  it("during a pointer drag the live summary waits for the pointer release", () => {
    render(<Intuition224 values={values} />);
    fireEvent.pointerDown(field(1));
    fireEvent.change(field(1), { target: { value: "0.9" } });
    expect(num(1)).toHaveValue(0.9);
    expect(liveText()).toBe("Probabilities 0.5, 0.25, 0.5. Product 0.0625. Perplexity 2.5198.");
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Probabilities 0.9, 0.25, 0.5.");
  });

  it("a pointer cancel also ends a drag and speaks the value", () => {
    render(<Intuition224 values={values} />);
    fireEvent.pointerDown(field(2));
    fireEvent.change(field(2), { target: { value: "0.4" } });
    expect(liveText()).toContain("Probabilities 0.5, 0.25, 0.5.");
    fireEvent.pointerCancel(window);
    expect(liveText()).toContain("Probabilities 0.5, 0.4, 0.5.");
  });

  it("keyboard focus on one slider, then a mouse drag of another slider: silent until pointerup", () => {
    render(<Intuition224 values={values} />);
    field(1).focus();
    fireEvent.pointerDown(field(3));
    fireEvent.blur(field(1)); // focus moves to the dragged slider on mousedown
    field(3).focus();
    const before = liveText();
    fireEvent.change(field(3), { target: { value: "0.6" } });
    fireEvent.change(field(3), { target: { value: "0.9" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(field(3));
    expect(liveText()).toContain("Probabilities 0.5, 0.25, 0.9.");
  });

  it("keyboard focus on a number box, then a mouse drag of a slider: silent until pointerup", () => {
    render(<Intuition224 values={values} />);
    num(1).focus();
    fireEvent.pointerDown(field(2));
    fireEvent.blur(num(1));
    field(2).focus();
    const before = liveText();
    fireEvent.change(field(2), { target: { value: "0.7" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(field(2));
    expect(liveText()).toContain("Probabilities 0.5, 0.7, 0.5.");
  });

  it("every slider and number box has a plain accessible name (no spoken maths, no raw TeX)", () => {
    render(<Intuition224 values={values} />);
    for (const n of [1, 2, 3]) {
      expect(field(n)).toHaveAccessibleName(PLAIN_NAME);
      expect(num(n)).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("every printed number is a real number, whole counts plain, at the start and after each control", () => {
    const { container } = render(<Intuition224 values={values} />);
    const SHOWN = /^(\d+(\.\d+)?|\d\.\d{2}e-\d+|infinite)( choices)?$/;
    const check = (when) => {
      for (const t of barText(container)) expect(t, when).toMatch(SHOWN);
      for (const t of barText(container)) expect(t, when).not.toMatch(/^\d+\.0{4}/); // whole numbers never print at 4 dp
      for (const t of chainText(container)) expect(t.replace(/PP.*?PP(?=\s*=)/, ""), when).not.toMatch(/NaN|undefined|Infinity/);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const [n, v] of [[1, "0.01"], [2, "1"], [3, "0.05"], [1, "0"], [2, "0.5"], [1, "1"], [3, "0"], [3, "0.5"]]) {
      fireEvent.change(field(n), { target: { value: v } });
      check(`slider ${n} = ${v}`);
    }
    for (const [n, v] of [[1, "0.2"], [2, "0.001"], [3, "0"]]) {
      fireEvent.change(num(n), { target: { value: v } });
      check(`number ${n} = ${v}`);
    }
  });

  it("meaning is not colour alone: each row prints its word name and value, and the perplexity row is labelled", () => {
    const { container } = render(<Intuition224 values={values} />);
    const names = [...container.querySelectorAll(".u224-bar .u224-name")].map((el) => el.textContent);
    expect(names).toEqual(["Word 1", "Word 2", "Word 3", "Perplexity"]);
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in the rendered figure", () => {
    const { container } = render(<Intuition224 values={values} />);
    const text = container.textContent;
    expect(text).not.toMatch(SLIDE_REF);
    expect(text).not.toMatch(EXAM_REF);
  });
});

describe("See figure: six-stage Flow", () => {
  const STAGES = ["Sentence + markers", "P(w | previous)", "ln P", "Average, flip sign", "exp(H)", "Perplexity"];
  const PACKETS = ["5 tokens", "P: 4 numbers", "ln P: 4 numbers", "H: 1 number", "PP: 1 number"];
  // Box i and the arrow into it light at step i: the packet on arrow i-1 is the one that lights.
  const ACTIVE_PACKET = [null, "5 tokens", "P: 4 numbers", "ln P: 4 numbers", "H: 1 number", "PP: 1 number"];
  const OPS = ["test sentence", "look up each pair", "take the logs", "−(1/N) Σ ln P", "e to the H", "read as choices"];
  const OUTS = ["4 predicted tokens", "1, 0.6667, 0.5000, 1", "0, -0.4055, -0.6931, 0", "H = 0.2747", "1.3161", "about 1.3161 choices"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the six stages, with the boxes in order and the same width", () => {
    render(<See224 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "From test sentence to perplexity, six stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(6);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
  });

  it("draws the five packet labels, each on its arrow", () => {
    render(<See224 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(5);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See224 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See224 step={s} values={values} animate={false} />);
      const expected = OPS.map((op, i) => (s >= i ? OUTS[i] : op));
      expect(subs(), `step ${s}`).toEqual(expected);
      unmount();
    }
  });

  it("opening a box shows its dialog with the live maths; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See224 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /P\(w \| previous\)/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "P(w | previous)" });
    expect(dialog.textContent).toContain("P(like | I) = 2 / 3 = 0.6667");
    expect(dialog.textContent).toContain("P(NLP | like) = 1 / 2 = 0.5000");
    expect(dialog.textContent).toContain("The product is 0.3333.");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Average dialog shows H in nats and in bits; the exp dialog shows e^H and 2^H", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See224 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Average, flip sign/ }));
    const avg = screen.getByRole("dialog", { name: "Average, flip sign" });
    expect(avg.textContent).toContain("= 0.2747 nats");
    expect(avg.textContent).toContain("in bits = 0.3962");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /exp\(H\)/ }));
    const exp = screen.getByRole("dialog", { name: "exp(H)" });
    expect(exp.textContent).toContain("= 1.3161");
    expect(exp.textContent).toContain("with H in bits = 1.3161");
  });

  it("the Perplexity dialog reads the number as equally likely words", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See224 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Perplexity/ }));
    const dialog = screen.getByRole("dialog", { name: "Perplexity" });
    expect(dialog.textContent).toContain("picking between 1.3161 equally likely words at each step");
  });

  it("SeeIt walks the six captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See224} values={values} label="Perplexity: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toBe("Wrap the test sentence in markers: <s> I like NLP </s>. The 4 tokens after the start marker are predicted.");
    expect(captions[2]).toBe("Take the natural log of each probability: 0, -0.4055, -0.6931 and 0.");
    expect(captions[3]).toBe("Add the logs, flip the sign and divide by 4: H = 0.2747 nats, which is 0.3962 bits.");
    expect(captions[5]).toBe("Read it as choices: the model is about as unsure as picking between 1.3161 equally likely words at each step.");
  });

  it("SeeIt: Back is disabled on the first step and the arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See224} values={values} label="Perplexity: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["ln P"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["P(w | previous)"]);
  });

  it("animate=false shows the end state of the same step without an animated packet", () => {
    render(<See224 step={5} values={values} animate={false} />);
    expect(current()).toEqual(["Perplexity"]);
    expect(packets().filter((el) => el.hasAttribute("data-active"))).toHaveLength(1);
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 6; step += 1) {
      const { container, unmount } = render(<See224 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition224 values={values} />));
emptyDraftSuite(() => render(<Intuition224 values={values} />));
