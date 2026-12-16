// 4.2.2 figures through their real components: Intuition (slider, number box, live summary) and See (five-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-2-2.js";
import { subject } from "../../../../js/units/u4/text/u4-2-2.js";
import Intuition422 from "./u4-2-2-intuition.jsx";
import See422 from "./u4-2-2-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: /Key size/ });
const number = () => screen.getByRole("spinbutton", { name: "Key size as a number" });
const weightTexts = () => [...document.querySelectorAll(".u422-val")].map((el) => el.textContent);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;

describe("Intuition figure: slider and number box", () => {
  it("the slider has a visible label and the number box has its own accessible name", () => {
    render(<Intuition422 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAccessibleName(/Key size/);
    expect(number()).toHaveValue(64);
    expect(slider()).toHaveValue("64");
  });

  it("starts at d_k = 64: no scaling gives 0.9997 and 0.0003, dividing by the root gives 0.7311 and 0.2689", () => {
    render(<Intuition422 values={values} />);
    expect(weightTexts()).toEqual(["0.9997", "0.0003", "0.7311", "0.2689"]);
    expect([...document.querySelectorAll(".u422-gap")].map((el) => el.textContent)).toEqual(["score gap 8.00", "score gap 1.00"]);
  });

  it("moving the slider changes the unscaled row; the scaled row stays put at every key size", () => {
    render(<Intuition422 values={values} />);
    fireEvent.change(slider(), { target: { value: "16" } });
    expect(number()).toHaveValue(16);
    expect(weightTexts()).toEqual(["0.9820", "0.0180", "0.7311", "0.2689"]);
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(weightTexts()).toEqual(["0.7311", "0.2689", "0.7311", "0.2689"]);
    fireEvent.change(slider(), { target: { value: "256" } });
    expect(weightTexts()[2]).toBe("0.7311");
  });

  it("Shift with an arrow key moves by 10 and clamps at 1 and 256", async () => {
    const user = userEvent.setup();
    render(<Intuition422 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("74");
    fireEvent.change(slider(), { target: { value: "250" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("256");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("256");

    fireEvent.change(slider(), { target: { value: "5" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
  });

  it("an out-of-range entry shows an alert, keeps the last good value, and blur restores the box", () => {
    render(<Intuition422 values={values} />);
    fireEvent.change(number(), { target: { value: "999" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 256. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number/);
    expect(slider()).toHaveValue("64");
    expect(weightTexts()[2]).toBe("0.7311");

    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(64);
  });

  it("an emptied number box is mid-edit, not an error: no alert, the slider keeps its value, blur restores the box", async () => {
    const user = userEvent.setup();
    render(<Intuition422 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue("64");
    expect(weightTexts()[2]).toBe("0.7311");
    fireEvent.blur(number());
    expect(number()).toHaveValue(64);
  });

  it("a non-empty invalid entry (0) still alerts and keeps the last good value", () => {
    render(<Intuition422 values={values} />);
    fireEvent.change(number(), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 256");
    expect(slider()).toHaveValue("64");
  });

  it("the polite live summary speaks the key size and both weight pairs, and updates on keyboard input", () => {
    render(<Intuition422 values={values} />);
    expect(liveText()).toBe("Key size 64. With no scaling the weights are 0.9997 and 0.0003. After dividing by the square root they are 0.7311 and 0.2689. The slope is 0.0003 without scaling and 0.1966 with it.");
    fireEvent.change(slider(), { target: { value: "16" } });
    expect(liveText()).toContain("Key size 16. With no scaling the weights are 0.9820 and 0.0180.");
  });

  it("during a pointer drag the live summary waits for pointer release", () => {
    render(<Intuition422 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "32" } });
    expect(weightTexts()[0]).toBe("0.9965"); // sqrt(32) gap, no scaling
    expect(liveText()).toContain("Key size 64.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Key size 32.");
  });

  it("a drag released outside the slider still updates the live summary (window pointerup)", () => {
    render(<Intuition422 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "32" } });
    expect(liveText()).toContain("Key size 64.");
    fireEvent.pointerUp(document.body);
    expect(liveText()).toContain("Key size 32.");
  });

  it("a pointercancel outside the slider also ends the drag and updates the live summary", () => {
    render(<Intuition422 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "8" } });
    fireEvent.pointerCancel(document.body);
    expect(liveText()).toContain("Key size 8.");
  });

  it("a key press during a drag ends the drag and updates the live summary", () => {
    render(<Intuition422 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "32" } });
    fireEvent.keyDown(slider(), { key: "ArrowRight", shiftKey: true });
    expect(liveText()).toContain("Key size 42.");
    fireEvent.change(slider(), { target: { value: "20" } });
    expect(liveText()).toContain("Key size 20.");
  });

  it("blurring the slider during a drag stays silent; the window losing focus updates the live summary", () => {
    render(<Intuition422 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "32" } });
    fireEvent.blur(slider());
    expect(liveText()).toContain("Key size 64.");
    fireEvent.blur(window);
    expect(liveText()).toContain("Key size 32.");
  });

  it("each weight row is a labelled list: its name is the row heading and includes the score gap", () => {
    render(<Intuition422 values={values} />);
    const noScaling = screen.getByRole("list", { name: /^No scaling/ });
    expect(noScaling).toHaveAccessibleName(/score gap 8\.00/);
    const scaled = screen.getByRole("list", { name: /^Divided by/ });
    expect(scaled).toHaveAccessibleName(/score gap 1\.00/);
    expect(within(noScaling).getAllByRole("listitem")).toHaveLength(2);
  });

  it("the interactive part is a labelled group, not an image", () => {
    const { container } = render(<Intuition422 values={values} />);
    expect(screen.getByRole("group", { name: "Softmax weights against key size" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Project", "Compare", "Scale + mask", "Normalise", "Aggregate"];
  const PACKETS = ["q = [2, 1]", "S = [2, 1]", "scaled [1.4142, 0.7071]", "A = [0.6698, 0.3302]"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);

  it("draws the five stages left to right and the four packet labels with their live values", () => {
    render(<See422 step={0} values={values} animate={false} />);
    expect(labels()).toEqual(STAGES);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    // xyflow places each node with a translate(x, y) transform; left-to-right means strictly increasing x, all >= 0.
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it("marks the current box with aria-current=step and lights only its arrow", () => {
    const { rerender } = render(<See422 step={2} values={values} animate={false} />);
    expect(current()).toEqual(["Scale + mask"]);
    expect(packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent)).toEqual(["S = [2, 1]"]);
    rerender(<See422 step={0} values={values} animate={false} />);
    expect(current()).toEqual(["Project"]);
    expect(packets().filter((el) => el.hasAttribute("data-active"))).toHaveLength(0);
  });

  it("no arrow dot at step 0, one dot from step 1 on", () => {
    const { rerender } = render(<See422 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<See422 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });

  it("a box shows its operation until its step, then its live result", () => {
    const { rerender } = render(<See422 step={0} values={values} animate={false} />);
    const compare = () => document.querySelectorAll(".flow-box")[1].querySelector(".flow-sub").textContent;
    expect(compare()).toBe("Q·Kᵀ");
    rerender(<See422 step={1} values={values} animate={false} />);
    expect(compare()).toBe("S = [2, 1]");
  });

  it("opening a box shows a dialog with the live numbers; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See422 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Compare/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Compare" });
    expect(dialog.textContent).toContain("= 2");
    expect(dialog.textContent).toContain("= 1");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("SeeIt walks the five captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See422} values={values} label="Scaled dot-product attention: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[2]).toBe("Divide each score by 1.4142: 2 becomes 1.4142 and 1 becomes 0.7071.");
    expect(captions[3]).toBe("Softmax turns the scaled scores into the weights 0.6698 and 0.3302.");
    expect(captions[4]).toContain("[2.3396, 2.6604] by hand, [2.3395, 2.6605] exact.");
  });
});

describe("pointer drag across controls", () => {
  it("keyboard focus on the number box, then a real press and drag on the slider: the live region stays silent until pointerup", async () => {
    const user = userEvent.setup();
    render(<Intuition422 values={values} />);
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
    const { container } = render(<Intuition422 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, { numeric: ".u422-val" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["1", "2", "64", "256"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["16", "256", "1"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
    for (const s of document.querySelectorAll(".u422-gap")) expect(s.textContent).toMatch(/^score gap \d+\.\d{2}$/);
  });

  it("the slider has the plain name Key size (the label's rendered maths would speak d sub k), the number box keeps its own", () => {
    render(<Intuition422 values={values} />);
    expect(slider()).toHaveAccessibleName("Key size");
    expect(number()).toHaveAccessibleName("Key size as a number");
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See422 step={s} values={values} animate={false} />);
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

describe("student-facing wording", () => {
  it("no authored or bound string names the class slides, lectures or class materials (SLIDE_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(values)).not.toMatch(SLIDE_REF);
  });
});

pointerAnnounceSuite(() => render(<Intuition422 values={values} />));
emptyDraftSuite(() => render(<Intuition422 values={values} />));

describe("slope part: the slope a(1-a) beside each row", () => {
  const slopes = () => [...document.querySelectorAll(".u422s-n")].map((el) => el.textContent);
  // Closed forms: slope of softmax([g, 0])[0] is a(1-a) with a = 1/(1+e^-g).
  const slope = (g) => {
    const a = 1 / (1 + Math.exp(-g));
    return (a * (1 - a)).toFixed(4);
  };

  it("is a named group with a decorative curve, and starts at d_k = 64: 0.0003 without scaling, 0.1966 with it", () => {
    const { container } = render(<Intuition422 values={values} />);
    expect(screen.getByRole("group", { name: "Slope of the weight" })).toBeInTheDocument();
    expect(container.querySelector(".u422s-svg")).toHaveAttribute("aria-hidden", "true");
    expect(slopes()).toEqual([slope(8), slope(1)]);
    expect(slopes()).toEqual(["0.0003", "0.1966"]);
  });

  it("each row prints its score gap and slope as text", () => {
    render(<Intuition422 values={values} />);
    const items = [...document.querySelectorAll(".u422s-item")].map((el) => el.textContent.replace(/^[●◆]\s*/, ""));
    expect(items[0]).toContain("score gap 8.00, slope 0.0003");
    expect(items[1]).toContain("score gap 1.00, slope 0.1966");
  });

  it.each([
    [1, [1, 1]],
    [16, [4, 1]],
    [100, [10, 1]],
    [256, [16, 1]],
  ])("at d_k = %i the slopes follow the gaps %j", (dk, gaps) => {
    render(<Intuition422 values={values} />);
    fireEvent.change(slider(), { target: { value: String(dk) } });
    expect(slopes()).toEqual(gaps.map(slope));
  });

  it("the polite summary speaks both slopes and prints only real numbers", () => {
    const { container } = render(<Intuition422 values={values} />);
    fireEvent.change(slider(), { target: { value: "16" } });
    expect(liveText()).toContain("The slope is 0.0177 without scaling and 0.1966 with it.");
    expect(numberProblems(container, { numeric: ".u422s-n, .u422-val" })).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });
});
