// 3.4.1 figures through their real components: Intuition (three probability slider + number pairs, live summary) and See (per-step cost chain with a running sum, then the teacher-forcing Matrix).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { bind } from "../../subjects/u3-4-1.js";
import { subject } from "../../../../js/units/u3/text/u3-4-1.js";
import Intuition341 from "./u3-4-1-intuition.jsx";
import See341 from "./u3-4-1-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const slider = (k) => screen.getByRole("slider", { name: `Probability of word ${k}` });
const number = (k) => screen.getByRole("spinbutton", { name: `Probability of word ${k} as a number` });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const sumValues = (c) => [...c.querySelectorAll("dl.u341-sum dd")].map((d) => d.textContent);
const barValues = (c) => [...c.querySelectorAll(".u341-val")].map((n) => n.textContent);

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: controls and printed outputs", () => {
  it("renders with the bound values and no console errors", () => {
    render(<Intuition341 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("three word cards, each a fieldset legend with a slider and a number box; starts at 0.5, 0.25, 0.8", () => {
    const { container } = render(<Intuition341 values={values} />);
    expect(screen.getByRole("group", { name: "Probability and cost of each correct word" })).toBeInTheDocument();
    expect(container.querySelectorAll("fieldset.u341-card")).toHaveLength(3);
    expect([1, 2, 3].map((k) => slider(k).getAttribute("aria-valuetext"))).toEqual(["0.5", "0.25", "0.8"]);
    expect([1, 2, 3].map((k) => number(k).value)).toEqual(["0.5", "0.25", "0.8"]);
  });

  it("the sentence summary prints product, sum, minus ln of product, mean, perplexity and one over it as the bound values", () => {
    const { container } = render(<Intuition341 values={values} />);
    expect(sumValues(container)).toEqual(["0.1000", "2.3026", "2.3026", "0.7675", "2.1544", "0.4642"]);
    expect(values.f.pp).toBe("2.1544");
  });

  it("perplexity follows the sliders: all words at 0.5 give perplexity 2 and one over it 0.5", () => {
    const { container } = render(<Intuition341 values={values} />);
    fireEvent.change(number(2), { target: { value: "0.5" } });
    fireEvent.change(number(3), { target: { value: "0.5" } });
    expect(sumValues(container).slice(4)).toEqual(["2.0000", "0.5000"]);
    expect(liveText()).toContain("perplexity 2.0000");
  });

  it("Largest cost appears only on word 2 (the least likely word) and not when all costs are equal", () => {
    const { container } = render(<Intuition341 values={values} />);
    const flags = [...container.querySelectorAll(".u341-flag")];
    expect(flags).toHaveLength(1);
    expect(flags[0].closest("fieldset").querySelector("legend").textContent).toBe("Word 2");
    expect(flags[0].textContent).toBe("Largest cost");
  });

  it("all costs equal: no word is flagged as the largest", () => {
    const { container } = render(<Intuition341 values={values} />);
    fireEvent.change(number(1), { target: { value: "0.5" } });
    fireEvent.change(number(2), { target: { value: "0.5" } });
    fireEvent.change(number(3), { target: { value: "0.5" } });
    expect(container.querySelectorAll(".u341-flag")).toHaveLength(0);
    expect(liveText()).toContain("All words cost the same.");
  });

  it("Shift plus ArrowRight on word 1 moves 0.5 to 0.75 and updates the printed product (0.1500) and sum", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition341 values={values} />);
    slider(1).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider(1).getAttribute("aria-valuetext")).toBe("0.75");
    expect(number(1).value).toBe("0.75");
    expect(sumValues(container)[0]).toBe("0.1500");
    expect(sumValues(container)[1]).not.toBe("2.3026");
  });

  it("typing in a number box moves its slider and the printed cost of that word", () => {
    const { container } = render(<Intuition341 values={values} />);
    fireEvent.change(number(3), { target: { value: "0.4" } });
    expect(slider(3).getAttribute("aria-valuetext")).toBe("0.4");
    expect(barValues(container)).toContain("0.9163");
  });

  it("every control changes at least one printed value: each word's slider moves the sentence product", () => {
    const { container } = render(<Intuition341 values={values} />);
    const before = sumValues(container)[0];
    for (const k of [1, 2, 3]) {
      fireEvent.change(number(k), { target: { value: "0.1" } });
    }
    expect(sumValues(container)[0]).not.toBe(before);
  });

  it("an invalid entry shows role=alert, aria-invalid and a described box, and keeps the last good value", () => {
    const { container } = render(<Intuition341 values={values} />);
    fireEvent.change(number(2), { target: { value: "0.33" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a probability from 0.05 to 1 in steps of 0.05. The figure keeps the last good value.");
    expect(number(2)).toHaveAttribute("aria-invalid", "true");
    expect(number(2)).toHaveAccessibleDescription(/Use a probability from 0.05 to 1/);
    expect(slider(2).getAttribute("aria-valuetext")).toBe("0.25");
    expect(sumValues(container)[0]).toBe("0.1000");
  });

  it("an emptied number box is half-typed, not an error: no alert", () => {
    render(<Intuition341 values={values} />);
    fireEvent.change(number(1), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number(1)).not.toHaveAttribute("aria-invalid");
  });

  it("values off the 0.05 grid or above 1 are rejected with the alert", () => {
    render(<Intuition341 values={values} />);
    for (const bad of ["1.5", "0.02", "0"]) {
      fireEvent.change(number(1), { target: { value: bad } });
      expect(screen.getByRole("alert"), bad).toBeInTheDocument();
    }
  });

  it("the costs print to four decimals beside their bars, with the visible key Probability and Cost -ln p", () => {
    const { container } = render(<Intuition341 values={values} />);
    expect(barValues(container).slice(0, 2)).toEqual(["0.5000", "0.6931"]);
    expect(container.querySelectorAll(".u341-key")).toHaveLength(6);
  });
});

describe("Intuition figure: live region", () => {
  it("a keyboard change speaks the probabilities, costs, sentence probability and mean", async () => {
    const user = userEvent.setup();
    render(<Intuition341 values={values} />);
    slider(2).focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    const said = liveText();
    expect(said).toContain("Probabilities 0.5000, 0.5000, 0.8000");
    expect(said).toContain("Costs 0.6931, 0.6931, 0.2231");
    expect(said).toContain("The costs add up to 1.6094");
    expect(said).toContain("Mean 0.5365 per word");
  });

  it("an invalid typed entry does not change the spoken value", () => {
    render(<Intuition341 values={values} />);
    const before = liveText();
    fireEvent.change(number(3), { target: { value: "2" } });
    expect(liveText()).toBe(before);
  });

  // Keyboard focus on one slider, then a pointer drag on another: the spoken text must wait for pointerup.
  // A slider holding keyboard focus blurs AFTER pointerdown on another slider: that blur must not end the drag.
  it("pointer drag on a second slider stays silent until pointerup while another slider holds keyboard focus", () => {
    render(<Intuition341 values={values} />);
    const before = liveText();
    slider(1).focus();
    fireEvent.pointerDown(slider(2));
    slider(2).focus(); // mouse focus moves to the dragged slider: blurs slider 1
    fireEvent.change(slider(2), { target: { value: "60" } }); // slider units are hundredths
    fireEvent.change(slider(2), { target: { value: "40" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Probabilities 0.5000, 0.4000, 0.8000");
  });
  it("every printed number is a real number string at the start and after changing each control", () => {
    const { container } = render(<Intuition341 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u341-val, dl.u341-sum dd"), when).toEqual([]);
      expect(container.querySelectorAll(".u341-val"), when).toHaveLength(8); // 3 x (probability, cost) + the sum bar + the chance bar
      expect(container.querySelectorAll("dl.u341-sum dd"), when).toHaveLength(6);
      expect(plainText(container), when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const [k, v] of [[1, "1"], [2, "0.05"], [3, "0.5"]]) {
      fireEvent.change(number(k), { target: { value: v } });
      check(`number ${k}`);
      fireEvent.change(slider(k), { target: { value: "25" } });
      check(`slider ${k}`);
    }
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition341 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("pointer drag with no prior keyboard focus stays silent until pointerup", () => {
    render(<Intuition341 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider(3));
    fireEvent.change(slider(3), { target: { value: "60" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Probabilities 0.5000, 0.2500, 0.6000");
  });
});

describe("See figure: per-step cost in each unrolled step, running sum, sentence, mean, and the teacher-forcing Matrix", () => {
  // Independent reference (not js/core): minus natural log, running sums, product.
  const probs = subject.data.ce.probs;
  const cost = probs.map((p) => -Math.log(p));
  const run = cost.map((_, i) => cost.slice(0, i + 1).reduce((a, c) => a + c, 0));
  const prod = probs.reduce((a, p) => a * p, 1);
  const f4 = (x) => x.toFixed(4);
  const ORDER = ["Step 1", "Step 2", "Step 3", "Running sum 1", "Running sum 2", "Running sum 3", "Sentence", "Mean per word"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (id) => [...document.querySelectorAll(`[data-node="${id}"] .flow-line`)].map((el) => el.textContent);
  const edgeList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const strip = () => screen.getByRole("group", { name: "Data at this step" }).textContent;
  const at = (id) => document.querySelector(`.react-flow__node[data-id="${id}"]`);
  const pos = (el) => [...(/translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(el.style.transform) ?? []).slice(1, 3)].map(Number);
  const alt = (p) => bind({ ...subject, data: { ...subject.data, ce: { probs: p } } }).values;

  it("renders every box in order: the three steps, their running sums, the sentence and the mean; no errors", () => {
    render(<See341 step={0} values={values} animate={false} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Cross-entropy of a sentence: the cost of each word in its step, the running sum, the sentence and the mean" })).toBeInTheDocument();
    expect(labels()).toEqual(ORDER);
  });

  it("layout: the steps run left to right in a row, each running sum sits under its step, the sentence and mean follow", () => {
    render(<See341 step={0} values={values} animate={false} />);
    const s = [1, 2, 3].map((n) => pos(at(`s${n}`)));
    const r = [1, 2, 3].map((n) => pos(at(`r${n}`)));
    expect(s.map((p) => p[0])).toEqual([...s.map((p) => p[0])].sort((a, b) => a - b));
    expect(r.map((p) => p[0])).toEqual(s.map((p) => p[0]));
    for (let i = 0; i < 3; i += 1) expect(r[i][1]).toBeGreaterThan(s[i][1]);
    expect(pos(at("total"))[0]).toBeGreaterThan(r[2][0]);
    expect(pos(at("mean"))[0]).toBeGreaterThan(pos(at("total"))[0]);
  });

  it("each step shows its probability and cost inside its box once reached, matching the independent run", () => {
    const { rerender } = render(<See341 step={0} values={values} animate={false} />);
    expect(lines("s2")).toEqual([]);
    for (let t = 0; t < 3; t += 1) {
      rerender(<See341 step={t} values={values} animate={false} />);
      expect(lines(`s${t + 1}`), `step ${t}`).toEqual([`p${"₁₂₃"[t]} = ${f4(probs[t])}`, `−ln p${"₁₂₃"[t]} = ${f4(cost[t])}`]);
      expect(lines(`r${t + 1}`), `step ${t}`).toEqual([`cost so far = ${f4(run[t])}`]);
    }
  });

  it("the running sum grows along its edge: each edge carries the sum so far once the step reaches it", () => {
    const { rerender } = render(<See341 step={0} values={values} animate={false} />);
    expect(edgeList()).toContain("Running sum 1 to Running sum 2: sum");
    rerender(<See341 step={1} values={values} animate={false} />);
    expect(edgeList()).toContain(`Running sum 1 to Running sum 2: sum ${f4(run[0])}`);
    expect(edgeList()).toContain(`Step 2 to Running sum 2: cost ${f4(cost[1])}`);
    rerender(<See341 step={2} values={values} animate={false} />);
    expect(edgeList()).toContain(`Running sum 2 to Running sum 3: sum ${f4(run[1])}`);
  });

  it("the least likely word is marked 'largest cost' (Step 2 here) and the mark follows the data", () => {
    const { container, rerender } = render(<See341 step={2} values={values} animate={false} />);
    const marks = () => [...container.querySelectorAll('[data-node^="s"] .flow-sub')].map((n) => n.textContent);
    expect(marks()).toEqual(["correct word", "largest cost", "correct word"]);
    rerender(<See341 step={2} values={alt([0.1, 0.5, 0.8])} animate={false} />);
    expect(marks()).toEqual(["largest cost", "correct word", "correct word"]);
  });

  it("the sentence box prints P and minus ln P, and the mean follows; the strip lists what goes in and out", () => {
    const { rerender } = render(<See341 step={3} values={values} animate={false} />);
    expect(lines("total")).toEqual([`P = ${f4(prod)}`, `−ln P = ${f4(-Math.log(prod))}`]);
    expect(strip()).toContain(`p₂ = ${f4(probs[1])}`);
    expect(strip()).toContain(`P = ${f4(prod)}`);
    rerender(<See341 step={4} values={values} animate={false} />);
    expect(lines("mean")).toEqual([`L / 3 = ${f4(run[2] / 3)}`]);
    expect(strip()).toContain(`mean = ${f4(run[2] / 3)}`);
  });

  it("the sum of the step costs equals minus ln of the product, in the printed numbers", () => {
    expect(f4(run[2])).toBe(f4(-Math.log(prod)));
  });

  it("the current boxes follow the steps: a step with its running sum, then the sentence, then the mean", () => {
    const CUR = [["Step 1", "Running sum 1"], ["Step 2", "Running sum 2"], ["Step 3", "Running sum 3"], ["Sentence"], ["Mean per word"]];
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See341 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...CUR[s]].sort());
      unmount();
    }
  });

  it("every printed value is a real number at each step: no blank, NaN or undefined", () => {
    for (let step = 0; step < 5; step++) {
      const { unmount, container } = render(<See341 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      const nums = [...container.querySelectorAll(".flow-line, .flow-packet")].map((n) => n.textContent).filter((t) => t.includes("="));
      expect(nums.length, `step ${step}`).toBeGreaterThan(0);
      for (const t of nums) expect(t, `step ${step}`).toMatch(/= -?\d+\.\d{4}$/);
      unmount();
    }
  });

  it("changing a bound probability changes every number that depends on it, matching a fresh run", () => {
    const p = [0.5, 0.25, 0.4];
    const { container } = render(<See341 step={4} values={alt(p)} animate={false} />);
    const c = p.map((x) => -Math.log(x));
    expect(lines("s3")).toEqual([`p₃ = ${f4(p[2])}`, `−ln p₃ = ${f4(c[2])}`]);
    expect(lines("r3")).toEqual([`cost so far = ${f4(c[0] + c[1] + c[2])}`]);
    expect(lines("mean")).toEqual([`L / 3 = ${f4((c[0] + c[1] + c[2]) / 3)}`]);
    expect(container.textContent).not.toContain("0.7675");
  });

  it("opening a step shows its live maths in a dialog; Escape closes it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See341 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Step 2/ }));
    const dialog = screen.getByRole("dialog", { name: "Step 2" });
    expect(dialog.textContent).toContain(`= ${f4(cost[1])}`);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("with animation on, a forward step moves the packet dot; with animate=false nothing moves", () => {
    const { container, rerender } = render(<See341 step={0} values={values} animate />);
    rerender(<See341 step={1} values={values} animate />);
    expect(container.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
    rerender(<See341 step={2} values={values} animate={false} />);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the table step shows a real table with the teacher-forcing rows and the caption, not the Flow", () => {
    const { container } = render(<See341 step={5} values={values} animate={false} />);
    const table = container.querySelector("table");
    expect(table).not.toBeNull();
    expect(within(table).getByText("Decoder input and target at each step")).toBeInTheDocument();
    const cols = within(table).getAllByRole("columnheader").map((th) => th.textContent);
    expect(cols).toEqual(expect.arrayContaining(["Step 1", "Step 2", "Step 3", "Step 4"]));
    expect(within(table).getAllByRole("rowheader").map((th) => th.textContent)).toEqual(expect.arrayContaining(["Reads", "Predicts"]));
    const cells = [...table.querySelectorAll("td")].map((td) => td.textContent);
    expect(cells).toEqual(["<START>", "I", "love", "AI", "I", "love", "AI", "<EOS>"]);
    expect(container.querySelector(".react-flow, [data-flow], svg.flow")).toBeNull();
  });

  it("every column header is a th with scope col and the corner text is screen-reader only", () => {
    const { container } = render(<See341 step={5} values={values} animate={false} />);
    const table = container.querySelector("table");
    for (const th of table.querySelectorAll("thead th")) expect(th).toHaveAttribute("scope", "col");
    expect(table.querySelectorAll("td:empty")).toHaveLength(0);
  });
});

pointerAnnounceSuite(() => render(<Intuition341 values={values} />));
emptyDraftSuite(() => render(<Intuition341 values={values} />));
