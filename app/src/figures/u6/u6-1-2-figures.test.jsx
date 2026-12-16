// 6.1.2 figures through their real components: Intuition612 (example slider, prompt stack, toy bars, live region) and See612 (six steps, stacks, toy bars, budget table).
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { BLANK_TEXT, badNames, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { bind } from "../../subjects/u6-1-2.js";
import { subject } from "../../../../js/units/u6/text/u6-1-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition612 from "./u6-1-2-intuition.jsx";
import See612 from "./u6-1-2-see.jsx";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Examples in the prompt" });
const number = () => screen.getByRole("spinbutton", { name: "Number of examples as a number" });
const facts = () => [...document.querySelectorAll(".u612-facts li")].map((li) => li.textContent.replace(/\s+/g, " ").trim());
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const stackLabel = (root = document) => root.querySelector(".pstack-title")?.textContent;
const stackItems = (root = document) => root.querySelectorAll(".pstack-seg").length;
const stackTotal = (root = document) => {
  const all = root.querySelectorAll(".pstack-total");
  return all[all.length - 1]?.textContent;
};
const tbarCaptions = () => [...document.querySelectorAll("table.tbars > caption")].map((c) => c.textContent);
// The bar table prints each probability as a 4-dp cell; the token names sit beside them (row headers or cells).
const tbarCells = () => [...document.querySelectorAll("table.tbars tbody td")].map((td) => td.textContent.trim()).filter((t) => /^\d\.\d{4}$/.test(t)).map((p) => [p]);
const panels = () => [...document.querySelectorAll(".u612-panel")];
const budgetRows = () => [...document.querySelectorAll("table.u612-map tbody tr")].map((tr) => [tr.querySelector("th").textContent, tr.querySelector("td").textContent]);

// Toy classes and their probabilities by example count (4 dp, from the bound values).
const CLASSES = ["Positive", "Neutral", "Negative", "(rambling text)"];
const PROBS = { 0: ["0.0932", "0.1030", "0.4617", "0.3420"], 2: ["0.1848", "0.2043", "0.5552", "0.0557"], 4: ["0.1689", "0.1454", "0.6516", "0.0341"] };

// Intuition: starts at the prompt's own k = 4, slider 0 to 4, Shift with an arrow moves by 2.
describe("Intuition figure: example slider, prompt stack and toy bars", () => {
  it("is a labelled group, not an image, with a range slider and a whole-number box from 0 to 4", () => {
    const { container } = render(<Intuition612 values={values} />);
    expect(screen.getByRole("group", { name: "A prompt with a chosen number of examples, and the toy model's answer" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "4");
    expect(slider()).toHaveAttribute("step", "1");
    expect(number()).toHaveAttribute("min", "0");
    expect(number()).toHaveAttribute("max", "4");
  });

  it("starts at four examples with the printed facts: 150 tokens, 3.00 times zero-shot, 100 extra, 153 fit", () => {
    render(<Intuition612 values={values} />);
    expect(slider()).toHaveValue("4");
    expect(number()).toHaveValue(4);
    expect(facts()).toEqual([
      "Prompt tokens: 150",
      "Times the zero-shot prompt: 3.00",
      "Extra tokens on every call: 100",
      "Most examples that fit the window: 153",
    ]);
  });

  it("the prompt stack shows the instruction, four examples and the query, and its running total ends at 150", () => {
    render(<Intuition612 values={values} />);
    expect(stackLabel(document.querySelector(".u612-cols"))).toBe("Prompt with 4 examples");
    expect(stackItems()).toBe(6);
    expect(stackTotal()).toBe("150");
  });

  it("the toy bars show the 4-example distribution with Negative chosen, and the live summary states it", () => {
    render(<Intuition612 values={values} />);
    expect(tbarCaptions()).toEqual(["Toy next-token probabilities with 4 examples"]);
    expect(tbarCells().map((r) => r[0])).toEqual(PROBS[4]);
    expect(document.querySelector("table.tbars").textContent).toContain("Negative");
    expect(liveText()).toBe("4 examples: the prompt uses 150 tokens, 3.00 times the zero-shot prompt. The toy model gives Negative the highest probability, 0.6516.");
  });

  it("moving to zero examples prints the zero-shot prompt: 50 tokens, ratio 1.00, no extra tokens, and Negative at 0.4617", () => {
    render(<Intuition612 values={values} />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(number()).toHaveValue(0);
    expect(facts()).toEqual([
      "Prompt tokens: 50",
      "Times the zero-shot prompt: 1.00",
      "Extra tokens on every call: 0",
      "Most examples that fit the window: 153",
    ]);
    expect(stackItems()).toBe(2);
    expect(stackTotal()).toBe("50");
    expect(tbarCells().map((r) => r[0])).toEqual(PROBS[0]);
    expect(liveText()).toBe("0 examples: the prompt uses 50 tokens, 1.00 times the zero-shot prompt. The toy model gives Negative the highest probability, 0.4617.");
  });

  it("every count from 0 to 4 prints its own total, and the stack ends at that total", () => {
    render(<Intuition612 values={values} />);
    const totals = [50, 75, 100, 125, 150];
    for (let n = 0; n <= 4; n += 1) {
      fireEvent.change(slider(), { target: { value: String(n) } });
      expect(facts()[0], `n=${n}`).toBe(`Prompt tokens: ${totals[n]}`);
      expect(stackTotal(), `n=${n}`).toBe(String(totals[n]));
      expect(stackItems(), `n=${n}`).toBe(n + 2);
      if (PROBS[n]) expect(tbarCells().map((r) => r[0]), `n=${n}`).toEqual(PROBS[n]);
    }
  });

  it("a whole number typed in the number box moves the slider, the facts and the stack", () => {
    render(<Intuition612 values={values} />);
    fireEvent.change(number(), { target: { value: "2" } });
    expect(slider()).toHaveValue("2");
    expect(facts()[0]).toBe("Prompt tokens: 100");
    expect(stackItems()).toBe(4);
    expect(tbarCells().map((r) => r[0])).toEqual(PROBS[2]);
  });

  it("Shift with an arrow moves by 2 and clamps at 0 and 4", async () => {
    const user = userEvent.setup();
    render(<Intuition612 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("2");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("2");
  });

  it("the hint says the toy distribution is hand-made, so only the direction of change is read", () => {
    render(<Intuition612 values={values} />);
    expect(document.querySelector(".u612-hint").textContent).toContain("The toy distribution is hand-made");
  });

  it("every printed number is real at the start and after each control change, and no visible text leaks a placeholder or a slide reference", () => {
    const { container } = render(<Intuition612 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(plainText(container), where).not.toMatch(EXAM_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["0", "2"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition612 values={values} />));
emptyDraftSuite(() => render(<Intuition612 values={values} />));

// See: six steps (0 to 5). Panels: 0 sizer (full stack, hidden), 1 stack, 2 toy bars, 3 budget table.
describe("See figure: prompt built step by step, toy answer, budget check", () => {
  it("the sizer holds the full stack hidden from assistive tech, so every step has one height", () => {
    const { container } = render(<See612 step={0} values={values} />);
    const [sizer] = panels();
    expect(sizer).toHaveAttribute("aria-hidden", "true");
    expect(stackItems(sizer)).toBe(6);
    expect(container.querySelectorAll(".u612-panel")).toHaveLength(4);
  });

  it("step 0: only the instruction is in the prompt so far, and the first panel is the one on screen", () => {
    render(<See612 step={0} values={values} />);
    const [, stack] = panels();
    expect(stack).toHaveAttribute("data-on");
    expect(stackLabel(stack)).toBe("Prompt so far: the instruction");
    expect(stackItems(stack)).toBe(1);
    expect(panels()[2]).not.toHaveAttribute("data-on");
    expect(panels()[3]).not.toHaveAttribute("data-on");
  });

  it("step 1: the instruction and the four examples, with no query yet", () => {
    render(<See612 step={1} values={values} />);
    const [, stack] = panels();
    expect(stackLabel(stack)).toBe("Prompt so far: instruction and examples");
    expect(stackItems(stack)).toBe(5);
    expect(stackTotal(stack)).toBe("130");
    expect(stack.querySelectorAll(".pstack-seg[data-role='query']")).toHaveLength(0);
  });

  it("steps 2 and 3: the full prompt of six parts, ending at 150 tokens; step 3 names the window", () => {
    const { rerender } = render(<See612 step={2} values={values} />);
    expect(stackLabel(panels()[1])).toBe("Prompt: instruction, examples and query");
    expect(stackItems(panels()[1])).toBe(6);
    expect(stackTotal(panels()[1])).toBe("150");
    rerender(<See612 step={3} values={values} />);
    expect(stackLabel(panels()[1])).toBe("Prompt against the window");
    expect(stackItems(panels()[1])).toBe(6);
  });

  it("step 4: the two toy bar tables, zero examples beside four, with the printed probabilities", () => {
    render(<See612 step={4} values={values} />);
    expect(panels()[2]).toHaveAttribute("data-on");
    expect(tbarCaptions()).toEqual(["Toy probabilities, no examples", "Toy probabilities, 4 examples"]);
    const tables = [...document.querySelectorAll("table.tbars")];
    expect([...tables[0].querySelectorAll("tbody tr td:nth-child(2)")].map((td) => td.textContent.trim())).toEqual(PROBS[0]);
    expect([...tables[1].querySelectorAll("tbody tr td:nth-child(2)")].map((td) => td.textContent.trim())).toEqual(PROBS[4]);
  });

  it("step 5: the budget table, every row a printed real number, with the window, room, fit and totals", () => {
    render(<See612 step={5} values={values} />);
    expect(panels()[3]).toHaveAttribute("data-on");
    expect(document.querySelector("table.u612-map caption").textContent).toBe("How many examples fit");
    expect(budgetRows()).toEqual([
      ["Window", "4096"],
      ["Room after instructions, query and the reserved answer", "3846"],
      ["Tokens in one example", "25"],
      ["Room divided by one example", "153.84"],
      ["Examples that fit, rounded down", "153"],
      ["Tokens used with those examples, plus the reserve", "4075"],
      ["Tokens with one more example, plus the reserve", "4100"],
    ]);
    for (const td of document.querySelectorAll("table.u612-map td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the budget table's row headers are scoped, and the table has a caption", () => {
    render(<See612 step={5} values={values} />);
    expect([...document.querySelectorAll("table.u612-map tbody th")].every((th) => th.getAttribute("scope") === "row")).toBe(true);
  });

  it("steps past the ends clamp: a step above 5 shows step 5, a step below 0 shows step 0", () => {
    const { rerender } = render(<See612 step={9} values={values} />);
    expect(panels()[3]).toHaveAttribute("data-on");
    rerender(<See612 step={-3} values={values} />);
    expect(panels()[1]).toHaveAttribute("data-on");
    expect(stackItems(panels()[1])).toBe(1);
  });

  it("every step prints real numbers, with no placeholder text, slide reference or exam label", () => {
    for (let s = 0; s <= 5; s += 1) {
      const { container, unmount } = render(<See612 step={s} values={values} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${s}`).not.toMatch(SLIDE_REF);
      expect(plainText(container), `step ${s}`).not.toMatch(EXAM_REF);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });
});
