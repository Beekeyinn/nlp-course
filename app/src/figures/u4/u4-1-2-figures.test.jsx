// 4.1.2 figures through their real components: Intuition (score-gap slider, number box, live summary) and See (four-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { subject } from "../../../../js/units/u4/text/u4-1-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-1-2.js";
import Intuition412 from "./u4-1-2-intuition.jsx";
import See412 from "./u4-1-2-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Score gap (key 1 minus key 2)" });
const number = () => screen.getByRole("spinbutton", { name: "Score gap as a number" });
const weightTexts = () => [...document.querySelectorAll(".u412-val")].map((el) => el.textContent);
const scoreTexts = () => [...document.querySelectorAll(".u412-score")].map((el) => el.textContent);
const outText = () => document.querySelector(".u412-out").textContent;
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
// Independent closed forms for a score gap g between key 1 and key 2 (scores [g, 0]).
const w1 = (g) => 1 / (1 + Math.exp(-g));
const out = (g) => w1(g) * 10 + (1 - w1(g)) * 20;
const p4 = (x) => x.toFixed(4);

describe("Intuition figure: slider and number box", () => {
  it("the slider and the number box have their own accessible names and start at the gap 2", () => {
    render(<Intuition412 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "-6");
    expect(slider()).toHaveAttribute("max", "6");
    expect(slider()).toHaveAttribute("step", "0.5");
    expect(slider()).toHaveValue("2");
    expect(number()).toHaveValue(2);
    expect(number()).toHaveAttribute("min", "-6");
    expect(number()).toHaveAttribute("max", "6");
    expect(number()).toHaveAttribute("step", "0.5");
  });

  it("starts printed at gap 2: weights 0.8808 and 0.1192, scores 2.0 and 0.0, output 11.1920 between 10 and 20", () => {
    render(<Intuition412 values={values} />);
    expect(weightTexts()).toEqual([p4(w1(2)), p4(1 - w1(2))]);
    expect(weightTexts()).toEqual(["0.8808", "0.1192"]);
    expect(scoreTexts()).toEqual(["score 2.0", "score 0.0"]);
    expect(outText()).toBe("11.1920");
    expect(document.querySelectorAll(".u412-box")[1].textContent).toContain("Output 11.1920 between the values 10 and 20");
  });

  it("moving the slider reprints the weights and the output (-6, 0 and 6)", () => {
    render(<Intuition412 values={values} />);
    fireEvent.change(slider(), { target: { value: "-6" } });
    expect(number()).toHaveValue(-6);
    expect(weightTexts()).toEqual(["0.0025", "0.9975"]);
    expect(outText()).toBe("19.9753");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(weightTexts()).toEqual(["0.5000", "0.5000"]);
    expect(outText()).toBe("15.0000");
    fireEvent.change(slider(), { target: { value: "6" } });
    expect(weightTexts()).toEqual(["0.9975", "0.0025"]);
    expect(outText()).toBe("10.0247");
    expect(p4(out(6))).toBe("10.0247"); // closed form agrees
  });

  it("a value above the range clamps to 6 on the slider and the number box", () => {
    render(<Intuition412 values={values} />);
    fireEvent.change(slider(), { target: { value: "9" } });
    expect(slider()).toHaveValue("6");
    expect(number()).toHaveValue(6);
  });

  it("Shift with an arrow key moves by 2 and clamps at -6 and 6", async () => {
    const user = userEvent.setup();
    render(<Intuition412 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("4");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("2");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");

    fireEvent.change(slider(), { target: { value: "5" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("6");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("6");

    fireEvent.change(slider(), { target: { value: "-5" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("-6");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("-6");
  });

  it("an entry off the 0.5 steps or out of range shows an alert, keeps the last good value, and blur restores the box", () => {
    render(<Intuition412 values={values} />);
    fireEvent.change(number(), { target: { value: "7" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a number from -6 to 6 in steps of 0.5. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/Use a number from -6 to 6/);
    expect(slider()).toHaveValue("2");
    expect(weightTexts()[0]).toBe("0.8808");

    fireEvent.change(number(), { target: { value: "0.3" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(slider()).toHaveValue("2");

    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(2);
  });

  it("an emptied number box is mid-edit: no alert, last good value kept, blur restores the box", async () => {
    const user = userEvent.setup();
    render(<Intuition412 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid", "true");
    expect(slider()).toHaveValue("2");
    expect(weightTexts()).toEqual(["0.8808", "0.1192"]);
    fireEvent.blur(number());
    expect(number()).toHaveValue(2);
  });

  it("a valid typed half-step moves the slider and the output", () => {
    render(<Intuition412 values={values} />);
    fireEvent.change(number(), { target: { value: "-1.5" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("-1.5");
    expect(weightTexts()).toEqual([p4(w1(-1.5)), p4(1 - w1(-1.5))]);
    expect(outText()).toBe(p4(out(-1.5)));
  });

  it("the polite live summary speaks the gap, both weights and the output, and updates on keyboard input", () => {
    render(<Intuition412 values={values} />);
    expect(liveText()).toBe("Score gap 2.0. Weights 0.8808 and 0.1192. Output 11.1920, between 10 and 20.");
    fireEvent.change(slider(), { target: { value: "-6" } });
    expect(liveText()).toBe("Score gap -6.0. Weights 0.0025 and 0.9975. Output 19.9753, between 10 and 20.");
  });

  it("during a pointer drag the live summary waits for pointer release", () => {
    render(<Intuition412 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "4" } });
    expect(weightTexts()[0]).toBe(p4(w1(4)));
    expect(liveText()).toContain("Score gap 2.0.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Score gap 4.0.");
    expect(liveText()).toContain(`Weights ${p4(w1(4))} and ${p4(1 - w1(4))}.`);
  });

  it("the interactive part is a labelled group; the number line is hidden from assistive tech; no image role", () => {
    const { container } = render(<Intuition412 values={values} />);
    expect(screen.getByRole("group", { name: "Soft lookup against the score gap" })).toBeInTheDocument();
    expect(container.querySelector(".u412-plot")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[role="img"]')).toBeNull();
  });
});

describe("Intuition figure: number box validation (R49)", () => {
  // "0x1", "+1", "1." are not valid floats: a number box reads them as "" (empty), so they follow the empty-box rule.
  it.each(["1e0"])("rejects %j with an alert and leaves the gap, weights and output unchanged", (text) => {
    render(<Intuition412 values={values} />);
    fireEvent.change(number(), { target: { value: text } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from -6 to 6 in steps of 0.5");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(slider()).toHaveValue("2");
    expect(weightTexts()).toEqual(["0.8808", "0.1192"]);
    expect(outText()).toBe("11.1920");
  });

  it.each([
    ["2", 2],
    ["-1.5", -1.5],
    ["0.5", 0.5],
    [".5", 0.5],
  ])("accepts %j as gap %d", (text, gap) => {
    render(<Intuition412 values={values} />);
    fireEvent.change(number(), { target: { value: text } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue(String(gap));
    expect(weightTexts()).toEqual([p4(w1(gap)), p4(1 - w1(gap))]);
  });

  it.each(["1.3", "7"])("still rejects %j: off the 0.5 steps or outside -6 to 6", (text) => {
    render(<Intuition412 values={values} />);
    fireEvent.change(number(), { target: { value: text } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(slider()).toHaveValue("2");
  });
});

describe("See figure: four-stage Flow", () => {
  const STAGES = ["Score", "Exponentiate", "Normalise", "Blend"];
  const PACKETS = ["s: n scores", "eˢ: n terms", "a: n shares"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litPackets = () => packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);

  it("draws the four stages left to right and the three packet labels", () => {
    render(<See412 step={0} values={values} animate={false} />);
    expect(labels()).toEqual(STAGES);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    // xyflow places each node with a translate(x, y) transform; left-to-right means strictly increasing x, all >= 0.
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(4);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(4);
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
  });

  it("step k marks box k with aria-current=step and lights only the arrow into it", () => {
    const { rerender } = render(<See412 step={0} values={values} animate={false} />);
    expect(current()).toEqual(["Score"]);
    expect(litPackets()).toEqual([]);
    expect(document.querySelectorAll(".flow-edge[data-active]")).toHaveLength(0);
    for (let k = 1; k < 4; k += 1) {
      rerender(<See412 step={k} values={values} animate={false} />);
      expect(current()).toEqual([STAGES[k]]);
      expect(litPackets()).toEqual([PACKETS[k - 1]]);
      expect(document.querySelectorAll(".flow-edge[data-active]")).toHaveLength(1);
    }
  });

  it("no arrow dot at step 0, one dot from step 1 on", () => {
    const { rerender } = render(<See412 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<See412 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });

  it("a box shows its operation until its step, then its live result", () => {
    const { rerender } = render(<See412 step={0} values={values} animate={false} />);
    expect(subs()).toEqual(["s = [2, 0]", "eˢ for each score", "divide by the sum", "weights · values"]);
    rerender(<See412 step={1} values={values} animate={false} />);
    expect(subs()).toEqual(["s = [2, 0]", "[7.3891, 1.0000]", "divide by the sum", "weights · values"]);
    rerender(<See412 step={3} values={values} animate={false} />);
    expect(subs()).toEqual(["s = [2, 0]", "[7.3891, 1.0000]", "[0.8808, 0.1192]", "11.1920"]);
  });

  it("opening Blend shows a dialog with the live numbers; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See412 step={3} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Blend/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Blend" });
    expect(dialog.textContent).toContain("0.8808·10 + 0.1192·20 = 11.1920");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Exponentiate and Normalise dialogs carry the live exps, sum and weights", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See412 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Exponentiate/ }));
    const exp = screen.getByRole("dialog", { name: "Exponentiate" });
    expect(exp.textContent).toContain("7.3891");
    expect(exp.textContent).toContain("1.0000");
    expect(exp.textContent).toContain("sum = 8.3891");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Normalise/ }));
    const norm = screen.getByRole("dialog", { name: "Normalise" });
    expect(norm.textContent).toContain("0.8808");
    expect(norm.textContent).toContain("0.1192");
    expect(norm.textContent).toContain("The weights add up to 1.0000.");
  });

  it("SeeIt walks the four captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See412} values={values} label="Soft lookup: step by step" />);
    const captions = [];
    for (let i = 0; i < 4; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 4`)).toBeInTheDocument();
      expect(document.querySelectorAll('.flow-box[aria-current="step"] .flow-label').length).toBe(1);
      expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe(STAGES[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 3) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[1]).toContain("7.3891");
    expect(captions[1]).toContain("8.3891");
    expect(captions[2]).toContain("0.8808");
    expect(captions[2]).toContain("0.1192");
    expect(captions[3]).toContain("11.1920");
  });

  it("the arrow keys step the figure: Right goes forward, Left goes back", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See412} values={values} label="Soft lookup: step by step" />);
    within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
  });
});

describe("pointer drag across controls", () => {
  it("keyboard focus on the number box, then a real press and drag on the slider: the live region stays silent until pointerup", async () => {
    const user = userEvent.setup();
    render(<Intuition412 values={values} />);
    const before = liveText();
    number().focus();
    await user.pointer({ keys: "[MouseLeft>]", target: slider() }); // pointerdown, number blur, slider focus
    expect(slider()).toHaveFocus();
    const far = slider().value === slider().max ? slider().min : slider().max;
    fireEvent.change(slider(), { target: { value: far } });
    expect(liveText()).toBe(before);
    await user.pointer({ keys: "[/MouseLeft]" });
    expect(liveText()).not.toBe(before);
  });

  it("a drag released or cancelled outside the slider still speaks (window pointer events)", () => {
    for (const end of ["pointerUp", "pointerCancel"]) {
      const { unmount } = render(<Intuition412 values={values} />);
      const before = liveText();
      fireEvent.pointerDown(slider());
      const far = slider().value === slider().max ? slider().min : slider().max;
      fireEvent.change(slider(), { target: { value: far } });
      expect(liveText(), end).toBe(before);
      fireEvent[end](document.body);
      expect(liveText(), end).not.toBe(before);
      unmount();
    }
  });

  it("a key press during a drag ends the drag: the next change speaks at once", () => {
    render(<Intuition412 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider());
    const start = slider().value;
    const far = start === slider().max ? slider().min : slider().max;
    fireEvent.change(slider(), { target: { value: far } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(slider(), { key: "Shift" });
    const next = [slider().min, slider().max, String(Math.round((Number(slider().min) + Number(slider().max)) / 2))].find((v) => v !== start && v !== far);
    fireEvent.change(slider(), { target: { value: next } });
    expect(liveText()).not.toBe(before);
  });
});

// Text of a cell without its mark tags ("reading", "most", "blocked", "Marked"); a real number, or an empty corner.
const cellText = (td) =>
  [...td.childNodes]
    .filter((n) => !(n.nodeType === 1 && (/-mark$|^sr-only$/.test(n.className) || n.classList.contains("sr-only"))))
    .map((n) => n.textContent)
    .join("")
    .replace(/^Marked /, "")
    .trim();
const CELL = /^(−∞|-?\d+(\.\d+)?|\[-?\d+(\.\d+)?(, -?\d+(\.\d+)?)*\])?$/; // number, a blocked key's minus infinity, a row printed as a list, or an empty corner

describe("printed numbers and names", () => {
  it("Intuition: every printed number is real at the start and after each control change", () => {
    const { container } = render(<Intuition412 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, { numeric: ".u412-val, .u412-out" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["-6", "-0.5", "0", "6"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["3.5", "-6", "0"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
    for (const s of document.querySelectorAll(".u412-score")) expect(s.textContent).toMatch(/^score -?\d+\.\d$/);
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See412 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), `step ${s}`).toMatch(CELL);
      if (s === last) {
        for (const box of container.querySelectorAll(".flow-box")) {
          await user.click(box);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog), `dialog ${box.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${box.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition412 values={values} />));
emptyDraftSuite(() => render(<Intuition412 values={values} />));

describe("source-attention part: pick a score, read weights and context", () => {
  // Independent closed forms for s = [1, 0] against H = [[1,0],[0,1],[2,1]].
  const E = Math.E;
  const dotSum = E + 1 + E * E;
  const dotW = [E / dotSum, 1 / dotSum, (E * E) / dotSum];
  const radio = (name) => screen.getByRole("radio", { name });
  const rowWeights = () => [...document.querySelectorAll(".u412a-w")].map((el) => el.textContent);
  const alignText = () => [...document.querySelectorAll(".u412a-e")].map((el) => el.textContent);
  const context = () => document.querySelector(".u412a-out code").textContent;
  const alignLive = () => document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')[1].textContent;

  it("is a named group with three radios, dot product chosen at the start", () => {
    render(<Intuition412 values={values} />);
    expect(screen.getByRole("group", { name: "Attention over a source sentence" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(["Additive", "Dot product", "Scaled dot product"]);
    expect(radio("Dot product")).toBeChecked();
  });

  it("starts on the dot product: alignment [1, 0, 2], weights from softmax, context [1.5752, 0.7553]", () => {
    render(<Intuition412 values={values} />);
    expect(alignText()).toEqual(["alignment 1.0000", "alignment 0.0000", "alignment 2.0000"]);
    expect(rowWeights()).toEqual(dotW.map(p4));
    expect(rowWeights()).toEqual(["0.2447", "0.0900", "0.6652"]);
    expect(context()).toBe("[1.5752, 0.7553]");
    expect(p4(dotW[0] + 2 * dotW[2])).toBe("1.5752"); // closed form for the first entry
  });

  it("the additive score gives flatter weights and its own context vector", async () => {
    const user = userEvent.setup();
    render(<Intuition412 values={values} />);
    await user.click(radio("Additive"));
    expect(radio("Additive")).toBeChecked();
    expect(alignText()).toEqual(["alignment 0.9640", "alignment 1.5232", "alignment 1.7566"]);
    expect(rowWeights()).toEqual(["0.2017", "0.3528", "0.4455"]);
    expect(context()).toBe("[1.0928, 0.7983]");
  });

  it("the scaled dot product divides each alignment by the square root of 2", async () => {
    const user = userEvent.setup();
    render(<Intuition412 values={values} />);
    await user.click(radio("Scaled dot product"));
    expect(alignText()).toEqual(["alignment 0.7071", "alignment 0.0000", "alignment 1.4142"]);
    expect(rowWeights()).toEqual(["0.2840", "0.1400", "0.5760"]);
  });

  it("the weights of every score add up to 1, and the polite summary names the score, weights and context", async () => {
    const user = userEvent.setup();
    render(<Intuition412 values={values} />);
    for (const name of ["Additive", "Dot product", "Scaled dot product"]) {
      await user.click(radio(name));
      expect(rowWeights().reduce((t, x) => t + Number(x), 0)).toBeCloseTo(1, 3);
      expect(alignLive()).toMatch(new RegExp(`^${name} score\\. Weights \\d\\.\\d{4}, \\d\\.\\d{4}, \\d\\.\\d{4}\\. Context vector \\[`));
    }
  });

  it("prints only real numbers and plain names", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition412 values={values} />);
    for (const name of ["Additive", "Dot product", "Scaled dot product"]) {
      await user.click(radio(name));
      expect(numberProblems(container, { numeric: ".u412a-w" }), name).toEqual([]);
      expect(plainText(container), name).not.toMatch(BLANK_TEXT);
      expect(badNames(container), name).toEqual([]);
    }
  });
});

describe("comparison table: three scores side by side", () => {
  const table = () => screen.getByRole("table", { name: "Three ways to score a decoder state against the source states" });

  it("is a real table with a caption, three column headers and a row header for every property", () => {
    render(<Intuition412 values={values} />);
    const cols = within(table()).getAllByRole("columnheader").map((h) => h.textContent.trim());
    expect(cols.slice(1)).toEqual(["Additive (Bahdanau)", "Dot product (Luong)", "Scaled dot product (Transformer)"]);
    const rows = within(table()).getAllByRole("rowheader").map((h) => h.textContent);
    expect(rows).toEqual([
      "Score",
      "Extra parameters, size 2",
      "Extra parameters, size 64",
      "Same size needed for the two vectors",
      "All scores computed by",
      "Weights on the three source states",
      "Introduced in",
    ]);
  });

  it("the parameter counts come from the core: 10 at size 2 and 8256 at size 64, none for the dot products", () => {
    render(<Intuition412 values={values} />);
    const row = (label) => within(screen.getByRole("rowheader", { name: label }).closest("tr")).getAllByRole("cell").map((c) => c.textContent);
    expect(row("Extra parameters, size 2")).toEqual(["10", "0", "0"]);
    expect(row("Extra parameters, size 64")).toEqual(["8256", "0", "0"]);
  });

  it("the weights row matches the three scores", () => {
    render(<Intuition412 values={values} />);
    const cells = within(screen.getByRole("rowheader", { name: "Weights on the three source states" }).closest("tr")).getAllByRole("cell").map((c) => c.textContent);
    expect(cells).toEqual(["[0.2017, 0.3528, 0.4455]", "[0.2447, 0.0900, 0.6652]", "[0.2840, 0.1400, 0.5760]"]);
  });
});
