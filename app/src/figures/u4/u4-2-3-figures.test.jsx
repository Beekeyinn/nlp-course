// 4.2.3 figures through their real components: Intuition (token slider, number box, head cards, live summary) and See (two-lane Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-2-3.js";
import { subject } from "../../../../js/units/u4/text/u4-2-3.js";
import Intuition423 from "./u4-2-3-intuition.jsx";
import See423 from "./u4-2-3-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: /Token/ });
const number = () => screen.getByRole("spinbutton", { name: "Token x as a number" });
const cards = () => [...document.querySelectorAll(".u423-head")];
const tiles = (i) => [...cards()[i].querySelectorAll(".u423-tile")].map((el) => el.textContent);
const barVals = () => [...document.querySelectorAll(".u423-val")].map((el) => el.textContent);
const outs = () => [...document.querySelectorAll(".u423-out")].map((el) => el.textContent);
const joined = () => document.querySelector(".u423-joined").textContent;
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const GOLDEN_LIVE = "x is 3. Head 1: score 18, weight 1, output 3. Head 2: score 18, weight 1, output 9. Joined output [3, 9].";

describe("Intuition figure: token slider and number box", () => {
  it("is a labelled group, not an image, with a range slider and a number box", () => {
    const { container } = render(<Intuition423 values={values} />);
    expect(screen.getByRole("group", { name: "Two scalar heads and one token" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "-9");
    expect(slider()).toHaveAttribute("max", "9");
    expect(slider()).toHaveAttribute("step", "1");
    expect(document.querySelector("label.nslider-label").textContent).toContain("Token");
  });

  it("starts at the printed golden numbers for x = 3", () => {
    render(<Intuition423 values={values} />);
    expect(slider()).toHaveValue("3");
    expect(number()).toHaveValue(3);
    expect(tiles(0)).toEqual(["q = 6", "k = 3", "v = 3"]);
    expect(tiles(1)).toEqual(["q = 3", "k = 6", "v = 9"]);
    expect(barVals()).toEqual(["18", "1", "18", "1"]);
    expect(outs()).toEqual(["3", "9"]);
    expect(joined()).toBe("[3, 9]");
  });

  it("the live summary starts with the golden numbers", () => {
    render(<Intuition423 values={values} />);
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("moving the slider to 5 updates both head cards, the bars, the joined output and the live summary", () => {
    render(<Intuition423 values={values} />);
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(number()).toHaveValue(5);
    expect(tiles(0)).toEqual(["q = 10", "k = 5", "v = 5"]);
    expect(tiles(1)).toEqual(["q = 5", "k = 10", "v = 15"]);
    expect(barVals()).toEqual(["50", "1", "50", "1"]);
    expect(outs()).toEqual(["5", "15"]);
    expect(joined()).toBe("[5, 15]");
    expect(liveText()).toBe("x is 5. Head 1: score 50, weight 1, output 5. Head 2: score 50, weight 1, output 15. Joined output [5, 15].");
  });

  it("a negative whole number in the number box updates the cards and keeps its sign", () => {
    render(<Intuition423 values={values} />);
    fireEvent.change(number(), { target: { value: "-4" } });
    expect(slider()).toHaveValue("-4");
    expect(tiles(0)).toEqual(["q = -8", "k = -4", "v = -4"]);
    expect(tiles(1)).toEqual(["q = -4", "k = -8", "v = -12"]);
    expect(outs()).toEqual(["-4", "-12"]);
  });

  it("Shift with an arrow key moves by 3 and clamps at -9 and 9", async () => {
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("6");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("9");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("9");

    fireEvent.change(slider(), { target: { value: "-7" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("-9");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("-9");
  });

  it("Shift with an arrow key works from the number box too", async () => {
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
    number().focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(number()).toHaveValue(6);
    expect(tiles(0)[0]).toBe("q = 12");
  });

  it("zero is printed as 0, never -0, from the slider, Shift+Arrow and the number box", async () => {
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    expect(tiles(0)).toEqual(["q = 0", "k = 0", "v = 0"]);
    expect(outs()).toEqual(["0", "0"]);
    expect(liveText()).toContain("x is 0.");
    expect(document.querySelector(".u423").textContent).not.toMatch(/-0(?![.\d])/);

    fireEvent.change(number(), { target: { value: "-0" } });
    expect(tiles(0)).toEqual(["q = 0", "k = 0", "v = 0"]);
    expect(document.querySelector(".u423-heads").textContent).not.toMatch(/-0(?![.\d])/);
    expect(liveText()).not.toMatch(/-0(?![.\d])/);
  });

  it("an out-of-range entry shows an alert, keeps the last good value and the live summary, and blur clears the alert", () => {
    render(<Intuition423 values={values} />);
    fireEvent.change(number(), { target: { value: "10" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from -9 to 9. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number/);
    expect(slider()).toHaveValue("3");
    expect(tiles(0)[0]).toBe("q = 6");
    expect(liveText()).toBe(GOLDEN_LIVE);

    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(3);
  });

  it("a fraction is an invalid entry", () => {
    render(<Intuition423 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("whole number");
    expect(slider()).toHaveValue("3");
  });

  it("an emptied number box shows no alert and keeps the last value", async () => {
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue("3");
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("a lone minus sign while typing shows no alert", async () => {
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
    await user.clear(number());
    await user.type(number(), "-");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("3");
  });

  it("99 is out of range: alert, x stays at the last good value", () => {
    render(<Intuition423 values={values} />);
    fireEvent.change(number(), { target: { value: "99" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from -9 to 9");
    expect(slider()).toHaveValue("3");
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("letters cannot reach the component: type=number keeps the box empty, so no alert and x is unchanged", async () => {
    // Real gap: the alert rule covers "abc" only if the box delivers the text. type=number strips letters in jsdom and Chrome.
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
    await user.clear(number());
    await user.type(number(), "abc");
    expect(number().value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("3");
  });

  it("the live summary speaks x and each head's score, weight and output, and the joined output", () => {
    const { container } = render(<Intuition423 values={values} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("during a pointer drag the live summary waits for the release", () => {
    render(<Intuition423 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "6" } });
    expect(tiles(0)[0]).toBe("q = 12"); // the cards follow the drag
    expect(liveText()).toContain("x is 3.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("x is 6.");
  });

  it("the bars are hidden from assistive tech, and every bar value is also printed as text", () => {
    const { container } = render(<Intuition423 values={values} />);
    const svgs = [...container.querySelectorAll(".u423-svg")];
    expect(svgs).toHaveLength(4);
    for (const s of svgs) expect(s).toHaveAttribute("aria-hidden", "true");
    expect(barVals()).toHaveLength(4);
  });
});

describe("See figure: two head lanes merging in Concatenate", () => {
  const H1 = ["Head 1: project", "Head 1: score", "Head 1: softmax", "Head 1: blend"];
  const H2 = ["Head 2: project", "Head 2: score", "Head 2: softmax", "Head 2: blend"];
  const ORDER = ["Input x", ...H1, ...H2, "Concatenate"];
  // Lit boxes per step: both heads move together.
  const LIT = [
    ["Input x", "Head 1: project", "Head 2: project"],
    ["Head 1: score", "Head 2: score"],
    ["Head 1: softmax", "Head 2: softmax"],
    ["Head 1: blend", "Head 2: blend"],
    ["Concatenate"],
  ];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
  const lines = (name) => [...box(name).querySelectorAll(".flow-line")].map((l) => l.textContent);
  const activePackets = () => [...document.querySelectorAll(".flow-packet")].filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const xy = (name) => {
    const n = [...document.querySelectorAll(".react-flow__node")].find((el) => el.querySelector(".flow-label")?.textContent === name);
    const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform);
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  const words = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);

  it("draws ten boxes: the input, four boxes per head lane, then Concatenate, in that order", () => {
    render(<See423 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Multi-head attention: two head lanes merging in Concatenate" })).toBeInTheDocument();
    expect(labels()).toEqual(ORDER);
  });

  it("the lanes are parallel: same columns, head 2 below head 1, Concatenate to the right of both and between them", () => {
    render(<See423 step={0} values={values} animate={false} />);
    for (let i = 0; i < 4; i += 1) {
      expect(xy(H2[i]).x).toBe(xy(H1[i]).x);
      expect(xy(H2[i]).y).toBeGreaterThan(xy(H1[i]).y);
      if (i > 0) expect(xy(H1[i]).x).toBeGreaterThan(xy(H1[i - 1]).x);
    }
    expect(xy("Input x").x).toBeLessThan(xy("Head 1: project").x);
    expect(xy("Concatenate").x).toBeGreaterThan(xy("Head 1: blend").x);
    expect(xy("Concatenate").y).toBeGreaterThan(xy("Head 1: blend").y);
    expect(xy("Concatenate").y).toBeLessThan(xy("Head 2: blend").y);
    expect(xy("Input x").y).toBe(xy("Concatenate").y);
  });

  it("the sr-only list names every arrow of both lanes with its packet, and both heads feed Concatenate", () => {
    render(<See423 step={0} values={values} animate={false} />);
    expect(words()).toEqual([
      "Input x to Head 1: project: x: 1×1",
      "Head 1: project to Head 1: score: q,k,v: 1×1",
      "Head 1: score to Head 1: softmax: s: 1×1",
      "Head 1: softmax to Head 1: blend: a: 1×1",
      "Head 1: blend to Concatenate: z: 1×1",
      "Input x to Head 2: project: x: 1×1",
      "Head 2: project to Head 2: score: q,k,v: 1×1",
      "Head 2: score to Head 2: softmax: s: 1×1",
      "Head 2: softmax to Head 2: blend: a: 1×1",
      "Head 2: blend to Concatenate: z: 1×1",
    ]);
  });

  it("each step lights both heads together: the boxes, and an arrow into each", () => {
    LIT.forEach((names, s) => {
      const { unmount } = render(<See423 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...names].sort());
      expect(activeEdges(), `step ${s}`).toBe(2);
      unmount();
    });
    const { unmount } = render(<See423 step={2} values={values} animate={false} />);
    expect(activePackets()).toEqual(["s: 1×1", "s: 1×1"]);
    unmount();
  });

  it("before its step a box shows its operation; from its step on it shows the live result, in each head", () => {
    const { rerender } = render(<See423 step={0} values={values} animate={false} />);
    expect(subOf("Input x")).toBe("x = 3");
    expect(lines("Head 1: project")).toEqual(["q = 6", "k = 3", "v = 3"]);
    expect(lines("Head 2: project")).toEqual(["q = 3", "k = 6", "v = 9"]);
    expect(subOf("Head 1: score")).toBe("q · k");
    expect(subOf("Concatenate")).toBe("side by side");
    rerender(<See423 step={1} values={values} animate={false} />);
    expect(subOf("Head 1: score")).toBe("s = 18");
    expect(subOf("Head 2: score")).toBe("s = 18");
    rerender(<See423 step={2} values={values} animate={false} />);
    expect(subOf("Head 1: softmax")).toBe("a = 1");
    rerender(<See423 step={3} values={values} animate={false} />);
    expect(subOf("Head 1: blend")).toBe("z = 3");
    expect(subOf("Head 2: blend")).toBe("z = 9");
    rerender(<See423 step={4} values={values} animate={false} />);
    expect(subOf("Concatenate")).toBe("[3, 9]");
  });

  it("mutating the bound input changes what both lanes show", () => {
    const edited = structuredClone(subject);
    edited.data.examples.q3.x = 2;
    const v = bind(edited).values;
    render(<See423 step={4} values={v} animate={false} />);
    expect(lines("Head 1: project")).toEqual(["q = 4", "k = 2", "v = 2"]);
    expect(lines("Head 2: project")).toEqual(["q = 2", "k = 4", "v = 6"]);
    expect(subOf("Head 1: score")).toBe("s = 8");
    expect(subOf("Concatenate")).toBe("[2, 6]");
  });

  it("opening a box shows a dialog with the live numbers; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See423 step={1} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Head 1: score/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Head 1: score" });
    expect(dialog.textContent).toContain("6·3 = 18");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the Concatenate dialog shows the joined numbers and the project dialogs show each head's projections", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See423 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Concatenate/ }));
    expect(screen.getByRole("dialog", { name: "Concatenate" }).textContent).toContain("[3, 9]");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Head 1: project/ }));
    let dialog = screen.getByRole("dialog", { name: "Head 1: project" });
    expect(dialog.textContent).toContain("3·2 = 6"); // query
    expect(dialog.textContent).toContain("3·1 = 3"); // key
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Head 2: project/ }));
    dialog = screen.getByRole("dialog", { name: "Head 2: project" });
    expect(dialog.textContent).toContain("3·3 = 9"); // value
    await user.keyboard("{Escape}");
  });

  it("every box has maths, so every box is a dialog button at step 0", () => {
    render(<See423 step={0} values={values} animate={false} />);
    expect([...document.querySelectorAll(".flow-box")].map((b) => b.tagName)).toEqual(Array(10).fill("BUTTON"));
  });

  it("SeeIt walks the five captions, filled with the golden numbers, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See423} values={values} label="Multi-head attention: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current().sort()).toEqual([...LIT[i]].sort());
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    expect(captions).toEqual([
      "Each head multiplies x = 3 by its own weights: head 1 gives q = 6, k = 3, v = 3; head 2 gives q = 3, k = 6, v = 9.",
      "Each head scores its one token against itself: the scores are 18 and 18.",
      "Softmax over a single score gives the weight 1 in both heads, whatever the score was.",
      "Weight times value gives each head's output: 3 and 9.",
      "Place the head outputs side by side: [3, 9].",
    ]);
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("the arrow keys move the SeeIt steps when focus is on the figure's Next button", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See423} values={values} label="Multi-head attention: step by step" />);
    const next = within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" });
    next.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
  });
});

describe("pointer drag across controls", () => {
  it("keyboard focus on the number box, then a real press and drag on the slider: the live region stays silent until pointerup", async () => {
    const user = userEvent.setup();
    render(<Intuition423 values={values} />);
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
      const { unmount } = render(<Intuition423 values={values} />);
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
    render(<Intuition423 values={values} />);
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
    const { container } = render(<Intuition423 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, { numeric: ".u423-val, .u423-out", skip: "svg *" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["-9", "-1", "0", "9"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["4", "-9", "0"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
    for (const t of document.querySelectorAll(".u423-tile")) expect(t.textContent).toMatch(/^[qkv] = -?\d+(\.\d+)?$/);
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See423 step={s} values={values} animate={false} />);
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

pointerAnnounceSuite(() => render(<Intuition423 values={values} />));
emptyDraftSuite(() => render(<Intuition423 values={values} />));
