// 4.4.3 figures through their real components: Intuition (n slider on log scale, number box, three bar groups, live summary) and See (five-stage Flow in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-4-3.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLAIN_NAME, BLANK_TEXT } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u4/text/u4-4-3.js";
import Intuition443 from "./u4-4-3-intuition.jsx";
import See443 from "./u4-4-3-see.jsx";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Sequence length n" });
const number = () => screen.getByRole("spinbutton", { name: "Sequence length n as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const printed = (c) => [...c.querySelectorAll(".u443-val")].map((el) => el.textContent);
const verdict = (c) => c.querySelector(".u443-verdict").textContent;
const NUMERIC = /^\d{1,3}(,\d{3})*$/;

describe("Intuition figure: n slider and number box", () => {
  let errors;
  beforeEach(() => {
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    errors.mockRestore();
  });

  it("renders with no console errors, the slider on log2(n) from 0 to 13, starting at n = 100", () => {
    render(<Intuition443 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", String(Math.log2(2 * 4096)));
    expect(slider()).toHaveValue(String(Math.log2(100)));
    expect(number()).toHaveValue(100);
    expect(slider()).toHaveAttribute("aria-valuetext", "n = 100");
  });

  it("initial printed numbers are real counts: 100 steps, 1 step, 10,000 pairs, 5,120,000 and 26,214,400 operations", () => {
    const { container } = render(<Intuition443 values={values} />);
    expect(printed(container)).toEqual(["100", "1", "10,000", "5,120,000", "26,214,400"]);
    expect(verdict(container)).toBe("Attention is cheaper: recurrence does 5.12 times as many operations.");
  });

  it("the printed numbers match the bound values exactly, not just the shape", () => {
    const { container } = render(<Intuition443 values={values} />);
    const rows = printed(container);
    expect(rows[2]).toBe(values.c.pairsShort);
    expect(rows[3]).toBe(values.c.attnShort);
    expect(rows[4]).toBe(values.c.recShort);
  });

  it("every printed number is a real number string at the start and after each control change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition443 values={values} />);
    const check = () => {
      const vals = printed(container);
      expect(vals).toHaveLength(5);
      for (const t of vals) expect(t).toMatch(NUMERIC);
      expect(verdict(container)).not.toMatch(BLANK_TEXT);
      expect(liveText()).not.toMatch(BLANK_TEXT);
    };
    check();
    slider().focus();
    await user.keyboard("{ArrowRight}");
    check();
    await user.keyboard("{Home}");
    check();
    await user.keyboard("{End}");
    check();
    fireEvent.change(number(), { target: { value: "512" } });
    check();
    fireEvent.change(number(), { target: { value: "1" } });
    check();
  });

  it("the slider and number box have plain accessible names, no spoken maths", () => {
    render(<Intuition443 values={values} />);
    expect(slider()).toHaveAccessibleName("Sequence length n");
    expect(number()).toHaveAccessibleName("Sequence length n as a number");
    for (const el of [slider(), number()]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("the grid lines are informative, so their stroke is --ink-muted (6.5:1 and up), not the near-invisible --line", () => {
    const css = readFileSync(join(process.cwd(), "app/src/figures/u4/u4-4-3-intuition.css"), "utf8");
    const rule = /\.u443-grid\s*\{([^}]*)\}/.exec(css)[1];
    expect(rule).toMatch(/stroke:\s*var\(--ink-muted\)/);
    expect(rule).not.toMatch(/--line|#[0-9a-f]{3,6}/i);
  });

  it("ArrowRight doubles n, ArrowLeft halves it; Shift+Arrow and PageUp move by eight; Home is 1 and End is 8192", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(number()).toHaveValue(200);
    await user.keyboard("{ArrowLeft}");
    expect(number()).toHaveValue(100);
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(number()).toHaveValue(800);
    await user.keyboard("{PageDown}");
    expect(number()).toHaveValue(100);
    await user.keyboard("{Home}");
    expect(number()).toHaveValue(1);
    await user.keyboard("{End}");
    expect(number()).toHaveValue(8192);
    await user.keyboard("{ArrowRight}");
    expect(number()).toHaveValue(8192);
  });

  it("typing a whole number moves the slider; Shift+Arrow in the box moves n by 100", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    fireEvent.change(number(), { target: { value: "2048" } });
    expect(slider()).toHaveValue(String(Math.log2(2048)));
    number().focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(number()).toHaveValue(2148);
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}{Shift>}{ArrowDown}{/Shift}");
    expect(number()).toHaveValue(1948);
  });

  it("at n = 512 (equal to d) the verdict says both layers cost the same, and bars and printed counts agree", () => {
    const { container } = render(<Intuition443 values={values} />);
    fireEvent.change(number(), { target: { value: "512" } });
    expect(verdict(container)).toBe("At this length both layers do the same number of operations.");
    // 512 cubed for both layers: 134,217,728.
    expect(printed(container)).toEqual(["512", "1", "262,144", "134,217,728", "134,217,728"]);
  });

  it("n = 4096 prints the long-length counts and names recurrence as cheaper by 8 times", () => {
    const { container } = render(<Intuition443 values={values} />);
    fireEvent.change(number(), { target: { value: "4096" } });
    expect(printed(container)).toEqual(["4,096", "1", "16,777,216", values.c.attnLong, values.c.recLong]);
    expect(verdict(container)).toBe("Recurrence is cheaper: attention does 8 times as many operations.");
  });

  it("an out-of-range or fractional entry shows an alert, marks the box invalid and keeps the last good n", () => {
    const { container } = render(<Intuition443 values={values} />);
    fireEvent.change(number(), { target: { value: "0" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 8,192. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 1 to 8,192/);
    expect(slider()).toHaveValue(String(Math.log2(100)));
    expect(printed(container)[0]).toBe("100");
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number");
    fireEvent.change(number(), { target: { value: "9000" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(number(), { target: { value: "64" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
  });

  it("an emptied number box is half-typed, not an error: no alert, and the last good n stays", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition443 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(printed(container)[0]).toBe("100");
  });

  it("the live summary speaks on keyboard input at once, naming n, the steps and the verdict", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(liveText()).toBe(
      "Sequence length 200. Sequential steps: recurrent 200, attention 1. Pair scores in attention: 40,000. Operations: attention 20,480,000, recurrent 52,428,800. Attention is cheaper: recurrence does 2.56 times as many operations.",
    );
  });

  it("during a pointer drag the live summary waits for pointer release", () => {
    render(<Intuition443 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: String(Math.log2(1024)) } });
    expect(number()).toHaveValue(1024);
    expect(liveText()).toContain("Sequence length 100.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Sequence length 1,024.");
  });

  it("a drag released elsewhere (pointercancel or a window blur) also speaks the final value; a slider blur alone does not", () => {
    render(<Intuition443 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: String(Math.log2(512)) } });
    expect(liveText()).toContain("Sequence length 100.");
    fireEvent.pointerCancel(slider());
    expect(liveText()).toContain("Sequence length 512.");
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: String(Math.log2(64)) } });
    fireEvent.blur(slider());
    expect(liveText()).toContain("Sequence length 512.");
    fireEvent.blur(window);
    expect(liveText()).toContain("Sequence length 64.");
  });

  it("bars are aria-hidden and every row names its kind in words, not colour alone", () => {
    const { container } = render(<Intuition443 values={values} />);
    expect([...container.querySelectorAll("svg.u443-svg")].every((s) => s.getAttribute("aria-hidden") === "true")).toBe(true);
    const keys = [...container.querySelectorAll(".u443-key")].map((k) => k.textContent);
    expect(keys).toEqual(["Recurrent", "Attention", "Attention", "Attention", "Recurrent"]);
    expect(screen.getByRole("group", { name: "Costs of recurrence and attention as the sequence grows" })).toBeInTheDocument();
  });

  it("the sequential-step bars use the recurrent and attention fills", () => {
    const { container } = render(<Intuition443 values={values} />);
    const fills = [...container.querySelectorAll(".u443-svg rect:not(.u443-track)")].map((r) => r.getAttribute("class"));
    expect(fills).toEqual(["u443-fill-rec", "u443-fill-attn", "u443-fill-attn", "u443-fill-attn", "u443-fill-rec"]);
  });

  it("the bar widths follow one log scale: a larger count is never a shorter bar", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition443 values={values} />);
    slider().focus();
    await user.keyboard("{ArrowRight}");
    const widths = () => [...container.querySelectorAll(".u443-svg rect:not(.u443-track)")].map((r) => Number(r.getAttribute("width")));
    const before = widths();
    expect(before.every((w) => Number.isFinite(w) && w >= 0 && w <= 100)).toBe(true);
    await user.keyboard("{ArrowRight}");
    const after = widths();
    after.forEach((w, i) => expect(w).toBeGreaterThanOrEqual(before[i]));
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Steps", "Attention cost", "Recurrent cost", "Longer input", "Score memory"];
  const PACKETS = ["n, d", "n, d", "n = 4096", "n, h, b"];
  // Packet on the arrow lit at each step (step 0 lights none).
  const ACTIVE_PACKET = [null, "n, d", "n, d", "n = 4096", "n, h, b"];
  const OPS = ["recurrent vs attention", "n²d", "nd²", "n = 4096", "n²·h·b"];
  const OUTS = ["100 against 1", "5,120,000", "26,214,400", "attention ×8", "1 GiB"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the five stages, with the boxes left to right and 160 px wide", () => {
    render(<See443 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Counting steps, operations and memory for recurrence and attention, five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
  });

  it("draws the four packet labels in order, each on its arrow", () => {
    render(<See443 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See443 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets()
        .filter((el) => el.hasAttribute("data-active"))
        .map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result, and the results are real numbers", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See443 step={s} values={values} animate={false} />);
      const expected = OPS.map((op, i) => (s >= i ? OUTS[i] : op));
      expect(subs(), `step ${s}`).toEqual(expected);
      unmount();
    }
    expect(OUTS.slice(0, 3).join(" ")).not.toMatch(/NaN|undefined|—/);
  });

  it("the Attention cost dialog shows n²d with the numbers and the pair count", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See443 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Attention cost/ }));
    const dialog = screen.getByRole("dialog", { name: "Cost of attention" });
    expect(dialog.textContent).toContain("= 5,120,000");
    expect(dialog.textContent).toContain("10,000 pair scores");
  });

  it("the Score memory dialog shows the bytes and the GiB value, and the doubled count", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See443 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Score memory/ }));
    const dialog = screen.getByRole("dialog", { name: "Memory of the score tables" });
    expect(dialog.textContent).toContain("= 1,073,741,824 bytes = 1 GiB");
    expect(dialog.textContent).toContain("Doubling n gives 4,294,967,296 bytes = 4 GiB.");
  });

  it("opening a box shows a dialog; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See443 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Recurrent cost/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Cost of recurrence" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("every printed number in the See figure is real at each step: boxes, packets and captions", async () => {
    const SUB = /^(?:[\d,]+|\d+ against \d+|attention ×\d+|[\d,]+ GiB|\d+ GiB|recurrent vs attention|n²d|nd²|n = 4096|n²·h·b)$/;
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See443 step={s} values={values} animate={false} />);
      for (const t of subs()) {
        expect(t, `step ${s}`).not.toMatch(BLANK_TEXT);
        expect(t, `step ${s}`).toMatch(SUB);
      }
      unmount();
    }
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See443} values={values} label="Counting steps and operations: step by step" />);
    for (let i = 0; i < 5; i += 1) {
      expect(document.querySelector(".seeit-caption").textContent).not.toMatch(BLANK_TEXT);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
  });

  it("the end state (step 4, animate false) prints the final result on every box", () => {
    render(<See443 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(OUTS);
    // One packet dot at a time, from step 1 on (same contract as the 4.2.4 figure).
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });

  it("SeeIt walks the five captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See443} values={values} label="Counting steps and operations: step by step" />);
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
    expect(captions[1]).toBe("Attention scores every pair: 100·100·512 = 5,120,000 operations.");
    expect(captions[4]).toBe(
      "With 32 heads and 2 bytes per number, the score tables for n = 4096 hold 1,073,741,824 bytes, 1 GiB; doubling n gives 4 GiB.",
    );
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See443} values={values} label="Counting steps and operations: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Recurrent cost"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Attention cost"]);
  });
});

pointerAnnounceSuite(() => render(<Intuition443 values={values} />));
emptyDraftSuite(() => render(<Intuition443 values={values} />));

describe("Intuition extra panels: five attention variants at the slider's n, and a sliding window", () => {
  const cmp = () => screen.getByRole("group", { name: /Five ways to compute attention/ });
  const win = () => screen.getByRole("group", { name: /A causal window of 3 on 8 tokens/ });
  const rowsOf = (t) => [...t.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((c) => c.textContent));

  it("the comparison is a real table with a caption, four named columns and five method rows", () => {
    render(<Intuition443 values={values} />);
    const t = within(cmp()).getByRole("table", { name: "Attention variants compared at the current sequence length" });
    expect(within(t).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Method",
      "Tokens each query reads",
      "Operations in the attention part",
      "n by n table in memory",
      "Same output as full attention",
    ]);
    expect(rowsOf(t).map((r) => r[0])).toEqual(["Full attention", "Sliding window, w = 128", "Linear attention", "Multi-query or grouped-query", "FlashAttention"]);
  });

  it("at n = 100 the counts are the core's: attention 5,120,000, the window the same (n is below w), linear 26,214,400", () => {
    render(<Intuition443 values={values} />);
    const rows = rowsOf(within(cmp()).getByRole("table"));
    expect(rows[0].slice(1, 3)).toEqual(["100", "5,120,000"]);
    expect(rows[1].slice(1, 3)).toEqual(["100", "5,120,000"]); // n below w: the window covers everything
    expect(rows[2].slice(1, 3)).toEqual(["All, through a d by d summary", "26,214,400"]);
    expect(rows[4].slice(1, 3)).toEqual(["100", "5,120,000"]);
  });

  it("the table follows the slider: at n = 4096 the window reads 128 and costs 4096 * 128 * 512, linear costs 1,073,741,824", () => {
    render(<Intuition443 values={values} />);
    fireEvent.change(number(), { target: { value: "4096" } });
    const rows = rowsOf(within(cmp()).getByRole("table"));
    expect(rows[0].slice(1, 3)).toEqual(["4,096", "8,589,934,592"]);
    expect(rows[1].slice(1, 3)).toEqual(["128", (4096 * 128 * 512).toLocaleString("en-US")]);
    expect(rows[2][2]).toBe("1,073,741,824");
    expect(within(cmp()).getByText("Five ways to compute attention at n = 4,096 and d = 512")).toBeInTheDocument();
  });

  it("exactness is stated in words: only full attention and FlashAttention print Yes in the last column", () => {
    render(<Intuition443 values={values} />);
    const rows = rowsOf(within(cmp()).getByRole("table"));
    expect(rows.map((r) => r[4].startsWith("Yes"))).toEqual([true, false, false, false, true]);
  });

  it("the window grid reads 1,2,3,3,3,3,3,3 tokens per row and says 21 against 36 and 64", () => {
    render(<Intuition443 values={values} />);
    const t = within(win()).getByRole("table", { name: "Sliding window of 3: row token reads column token" });
    const rows = rowsOf(t);
    expect(rows).toHaveLength(8);
    expect(rows.map((r) => Number(r.at(-1)))).toEqual([1, 2, 3, 3, 3, 3, 3, 3]);
    expect(rows[0].slice(1, 9)).toEqual(["reads", "skipped", "skipped", "skipped", "skipped", "skipped", "skipped", "skipped"]);
    expect(rows[5].slice(1, 9).filter((c) => c === "reads")).toHaveLength(3);
    expect(win().querySelector("p.u443x-live").textContent).toBe("The window keeps 21 pairs, against 36 for full causal attention and 64 for full attention.");
  });

  it("every cell has text, nothing is blank, NaN or undefined, and the wording is clean", () => {
    const { container } = render(<Intuition443 values={values} />);
    for (const td of container.querySelectorAll(".u443x td")) expect(td.textContent.trim()).not.toBe("");
    expect(container.querySelector(".u443x").parentElement.textContent).not.toMatch(BLANK_TEXT);
  });

  it("without the window values the panels fall back to the defaults and the main figure still renders", () => {
    const { winN, winW, winTableW, ...rest } = values;
    render(<Intuition443 values={rest} />);
    expect(slider()).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /A causal window of 3 on 8 tokens/ })).toBeInTheDocument();
  });
});
