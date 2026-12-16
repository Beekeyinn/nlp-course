// 5.3.1 figures through their real components: Intuition (token checkboxes, presets, readout, live summary) and See (StageFlow in SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u5-3-1.js";
import { subject } from "../../../../js/units/u5/text/u5-3-1.js";
import { fmt } from "../../../../js/ui/format.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition531 from "./u5-3-1-intuition.jsx";
import See531 from "./u5-3-1-see.jsx";

const { values } = bind(subject);
const ROWS = values.rows; // 9 tokens, instruction side first; p and loss come from bind
const N = ROWS.length;
const usual = ROWS.map((r) => r.mask === 1);
const checks = () => screen.getAllByRole("checkbox");
const readoutCells = () => [...document.querySelectorAll(".u531-read dd")].map((el) => el.textContent);
const liveText = () => document.querySelector(".u531 [aria-live=\"polite\"][aria-atomic=\"true\"]").textContent;
const tickedNow = () => checks().map((c) => c.checked);
const lossOf = (p) => -Math.log(p); // independent of js/core

// The readout the figure must print for a given tick state, computed here from the probabilities.
function expectedReadout(ticks) {
  const on = ROWS.filter((_, i) => ticks[i]);
  const count = on.length;
  const total = on.reduce((t, r) => t + lossOf(r.p), 0);
  return {
    count: `${count} of ${N}`,
    sum: fmt(total),
    mean: count === 0 ? "not defined" : fmt(total / count),
  };
}
function expectReadout(ticks, where = "") {
  const want = expectedReadout(ticks);
  const got = readoutCells();
  expect(got, where).toEqual([want.count, want.sum, want.mean]);
}

const SEE_LABELS = ["Training pair", "Chat template", "Loss mask", "Loss on response tokens", "Weight update"];
const SEE_LIT = [["Training pair"], ["Chat template"], ["Loss mask"], ["Loss on response tokens"], ["Weight update"]];
const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
const lines = (name) => [...box(name).querySelectorAll(".flow-line")].map((l) => l.textContent);
const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
const activePackets = () => [...document.querySelectorAll(".flow-packet")].filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
const seeCaption = () => document.querySelector(".seeit-caption").textContent;
const stepCount = () => screen.getByText(/^Step \d+ of 5$/).textContent;

const CAPTIONS = [
  "Take one training pair: the instruction Name a fruit and the response A red apple.",
  "The chat template adds role tokens, giving 9 tokens: <user> Name a fruit <assistant> A red apple <end>.",
  "The loss mask gives each instruction-side token a 0 and each response-side token a 1: 0 0 0 0 0 1 1 1 1.",
  "Each token with a 1 gets minus ln p; the 4 response losses sum to 4.4228 and average to 1.1057.",
  "The mean loss 1.1057 drives the weight update, and the next training pair is scored the same way.",
];

afterEach(() => {
  vi.restoreAllMocks();
  delete window.matchMedia;
});

describe("Intuition figure: token checkboxes and presets", () => {
  it("renders without console errors or warnings", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Intuition531 values={values} />);
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("is a labelled group with one native checkbox per token, a readout, and no slider or text entry", () => {
    const { container } = render(<Intuition531 values={values} />);
    expect(screen.getByRole("group", { name: "Choose which tokens count in the loss" })).toBeInTheDocument();
    expect(checks()).toHaveLength(N);
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("starts with the usual choice: response tokens ticked, instruction tokens not; readout 4 of 9, 4.4228, 1.1057", () => {
    render(<Intuition531 values={values} />);
    expect(tickedNow()).toEqual(usual);
    expect(readoutCells()).toEqual(["4 of 9", "4.4228", "1.1057"]);
    expect(liveText()).toBe("4 of 9 tokens in the loss. Sum 4.4228. Mean 1.1057.");
  });

  it("the two sides are named groups by their visible titles, inside the legend Tokens in the loss", () => {
    render(<Intuition531 values={values} />);
    expect(screen.getByRole("group", { name: "Tokens in the loss" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Instruction side" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Response side" })).toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Instruction side" })).getAllByRole("checkbox")).toHaveLength(5);
    expect(within(screen.getByRole("group", { name: "Response side" })).getAllByRole("checkbox")).toHaveLength(4);
  });

  it("each checkbox name carries the token, its toy probability and its loss, printed as text", () => {
    render(<Intuition531 values={values} />);
    ROWS.forEach((r, i) => {
      const name = checks()[i].labels[0].textContent;
      expect(name, r.word).toContain(r.word);
      expect(name, r.word).toContain(`p ${fmt(r.p)}`);
      expect(name, r.word).toContain(`loss ${fmt(lossOf(r.p))}`);
    });
  });

  it("every checkbox changes the printed count, sum and mean when toggled, and toggling back restores the readout", async () => {
    const user = userEvent.setup();
    render(<Intuition531 values={values} />);
    const start = tickedNow();
    for (let i = 0; i < N; i += 1) {
      await user.click(checks()[i]);
      const ticks = start.map((b, j) => (j === i ? !b : b));
      expect(tickedNow()[i], `box ${i}`).toBe(!start[i]);
      expectReadout(ticks, `after toggling ${ROWS[i].word}`);
      expect(readoutCells()[0], `count after ${ROWS[i].word}`).not.toBe(expectedReadout(start).count);
      await user.click(checks()[i]);
    }
    expect(tickedNow()).toEqual(start);
    expectReadout(start, "restored");
  });

  it("All tokens ticks every box and prints 9 of 9, 13.4666, 1.4963; Response tokens only restores the usual choice", async () => {
    const user = userEvent.setup();
    render(<Intuition531 values={values} />);
    await user.click(screen.getByRole("button", { name: "All tokens" }));
    expect(tickedNow().every(Boolean)).toBe(true);
    expect(readoutCells()).toEqual(["9 of 9", "13.4666", "1.4963"]);
    expect(liveText()).toBe("9 of 9 tokens in the loss. Sum 13.4666. Mean 1.4963.");
    await user.click(screen.getByRole("button", { name: "Response tokens only" }));
    expect(tickedNow()).toEqual(usual);
    expect(readoutCells()).toEqual(["4 of 9", "4.4228", "1.1057"]);
  });

  it("with no token ticked the mean is not defined: the readout, a visible note and the live line say so, and no NaN or dash is printed", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition531 values={values} />);
    for (const c of checks()) if (c.checked) await user.click(c);
    expect(readoutCells()).toEqual(["0 of 9", "0.0000", "not defined"]);
    expect(screen.getByText("Tick at least one token: a mean over no tokens is not defined.")).toBeInTheDocument();
    expect(liveText()).toBe("No token is in the loss, so there is no mean.");
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(plainText(container)).not.toMatch(/NaN/);
    await user.click(screen.getByRole("button", { name: "Response tokens only" }));
    expect(screen.queryByText(/Tick at least one token/)).toBeNull();
    expect(readoutCells()[2]).toBe("1.1057");
  });

  it("the live region speaks on every change (after each tick and preset)", async () => {
    const user = userEvent.setup();
    render(<Intuition531 values={values} />);
    const live = document.querySelector(".u531 [aria-live]");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
    let before = liveText();
    await user.click(checks()[0]);
    expect(liveText()).not.toBe(before);
    expect(liveText()).toBe("5 of 9 tokens in the loss. Sum 5.2214. Mean 1.0443.");
    before = liveText();
    await user.click(screen.getByRole("button", { name: "All tokens" }));
    expect(liveText()).not.toBe(before);
  });

  it("keyboard: Tab reaches the presets then the boxes; Space toggles a focused box and Enter presses a preset", async () => {
    const user = userEvent.setup();
    render(<Intuition531 values={values} />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Response tokens only" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "All tokens" })).toHaveFocus();
    await user.tab();
    expect(checks()[0]).toHaveFocus();
    await user.keyboard(" ");
    expect(checks()[0]).toBeChecked();
    expect(checks()[0]).toHaveFocus();
    expect(readoutCells()[0]).toBe("5 of 9");
    expect(liveText()).toContain("5 of 9 tokens in the loss.");
    screen.getByRole("button", { name: "All tokens" }).focus();
    await user.keyboard("{Enter}");
    expect(readoutCells()[0]).toBe("9 of 9");
  });

  it("no invalid entry exists, so no alert is ever raised by a tick", async () => {
    const user = userEvent.setup();
    render(<Intuition531 values={values} />);
    expect(screen.queryByRole("alert")).toBeNull();
    for (const c of checks()) await user.click(c);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("the tokens are a plain list of nine items; the tick state is a native checkbox (a shape cue, not hue alone)", () => {
    render(<Intuition531 values={values} />);
    expect(screen.getAllByRole("list")).toHaveLength(2);
    expect(screen.getAllByRole("listitem")).toHaveLength(N);
    expect(checks().every((c) => c.type === "checkbox")).toBe(true);
    for (const el of document.querySelectorAll(".u531-chip")) expect(el.textContent).toMatch(/p \d\.\d{4}/);
  });

  it("every printed value is real and every group name is plain, after the start and after each control change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition531 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    await user.click(screen.getByRole("button", { name: "All tokens" }));
    check("all");
    await user.click(checks()[6]);
    check("one off");
    for (const c of checks()) if (c.checked) await user.click(c);
    check("none");
  });
});

describe("See figure: five stages in one row", () => {
  it("draws the five stages in order and lights the stage for each step", () => {
    SEE_LIT.forEach((names, s) => {
      const { unmount } = render(<See531 step={s} values={values} animate={false} />);
      expect(labels(), `step ${s}`).toEqual(SEE_LABELS);
      expect(current(), `step ${s}`).toEqual(names);
      unmount();
    });
  });

  it("lights the arrows into the stage: none at step 0, one per step after, two with the loop at the last step", () => {
    const expected = [0, 1, 1, 1, 2];
    expected.forEach((n, s) => {
      const { unmount } = render(<See531 step={s} values={values} animate={false} />);
      expect(activeEdges(), `step ${s}`).toBe(n);
      unmount();
    });
  });

  it("the packets on the lit arrows name the shapes and values that travel", () => {
    const want = [[], ["words: 1×6"], ["tokens: 1×9"], ["mask: 1×9"], ["loss: 1.1057", "next pair"]];
    want.forEach((packets, s) => {
      const { unmount } = render(<See531 step={s} values={values} animate={false} />);
      expect(activePackets(), `step ${s}`).toEqual(packets);
      unmount();
    });
  });

  it("before its step a box shows its operation; from its step on it shows the live result", () => {
    const { rerender } = render(<See531 step={0} values={values} animate={false} />);
    expect(subOf("Training pair")).toBe("6 words in two parts");
    expect(subOf("Chat template")).toBe("add role tokens");
    expect(subOf("Loss mask")).toBe("set 0 or 1 per token");
    expect(subOf("Weight update")).toBe("change the weights");
    rerender(<See531 step={2} values={values} animate={false} />);
    expect(subOf("Chat template")).toBe("9 tokens");
    expect(subOf("Loss mask")).toBe("4 ones, 5 zeros");
    expect(subOf("Loss on response tokens")).toBe("minus ln p where mask is 1");
    rerender(<See531 step={4} values={values} animate={false} />);
    expect(subOf("Loss on response tokens")).toBe("mean = 1.1057");
    expect(subOf("Weight update")).toBe("new values, same shapes");
  });

  it("the loss box lists the sum and mean over the response tokens, and its grid marks instruction rows left out", () => {
    render(<See531 step={3} values={values} animate={false} />);
    expect(lines("Loss on response tokens")).toEqual(["sum 4.4228 over 4 tokens"]);
    const grid = box("Loss on response tokens").querySelector(".sr-only").textContent;
    expect(grid).toContain("Tokens, their probability and their loss, 9 by 3");
    expect(grid).toContain("row 1: <user>, 0.4500, left out");
    expect(grid).toContain("row 5: <assistant>, 0.1500, left out");
    expect(grid).toContain("row 6: A, 0.4000, 0.9163");
    expect(grid).toContain("row 8: apple, 0.3000, 1.2040");
  });

  it("the mask grid prints 0 or 1 per token as words and numbers, not colour", () => {
    render(<See531 step={2} values={values} animate={false} />);
    const grid = box("Loss mask").querySelector(".sr-only").textContent;
    expect(grid).toContain("Tokens and their mask value, 9 by 2");
    expect(grid).toContain("row 5: <assistant>, 0");
    expect(grid).toContain("row 6: A, 1");
    expect(grid).toContain("row 9: <end>, 1");
  });

  it("the token grid names the side of each token in words", () => {
    render(<See531 step={1} values={values} animate={false} />);
    const grid = box("Chat template").querySelector(".sr-only").textContent;
    expect(grid).toContain("Tokens and the side each one is on, 9 by 2");
    expect(grid).toContain("row 1: <user>, instruction");
    expect(grid).toContain("row 6: A, response");
  });

  it("the In and Out strip prints strings at each step: losses and mean at step 4, weights and next pair at step 5", () => {
    const { container, rerender } = render(<See531 step={3} values={values} animate={false} />);
    const strip = () => container.querySelector(".stepdata").textContent;
    expect(strip()).toContain("Response losses = 0.9163, 1.6094, 1.2040, 0.6931");
    expect(strip()).toContain("Mean loss = 1.1057");
    rerender(<See531 step={4} values={values} animate={false} />);
    expect(container.querySelector(".stepdata").textContent).toContain("Weights = new values, same shapes");
    expect(container.querySelector(".stepdata").textContent).toContain("Next = the next training pair");
  });

  // Each strip side read on its own: step 0 has no In side (null), the In and Out cells swap at step 3.
  const cellsOf = (container, title) => {
    const dl = [...container.querySelectorAll(".stepdata .stepdata-side")].find((d) => d.querySelector("dt").textContent === title);
    return dl ? [...dl.querySelectorAll("dd")].map((dd) => dd.textContent) : null;
  };
  const STRIP = [
    { In: null, Out: ["Instruction = Name a fruit", "Response = A red apple"] },
    { In: ["Instruction = Name a fruit", "Response = A red apple"], Out: ["Tokens = <user> Name a fruit <assistant> A red apple <end>"] },
    { In: ["Tokens = <user> Name a fruit <assistant> A red apple <end>"], Out: ["Mask = 0 0 0 0 0 1 1 1 1"] },
    {
      In: ["Mask = 0 0 0 0 0 1 1 1 1", "Response probabilities = A 0.4000, red 0.2000, apple 0.3000, <end> 0.5000"],
      Out: ["Response losses = 0.9163, 1.6094, 1.2040, 0.6931", "Mean loss = 1.1057"],
    },
    { In: ["Mean loss = 1.1057"], Out: ["Weights = new values, same shapes", "Next = the next training pair"] },
  ];
  it.each(STRIP.map((want, s) => [s, want]))("step %i: the In and Out cells of the data strip are pinned on their own", (s, want) => {
    const { container, unmount } = render(<See531 step={s} values={values} animate={false} />);
    expect(cellsOf(container, "In"), `In at step ${s}`).toEqual(want.In);
    expect(cellsOf(container, "Out"), `Out at step ${s}`).toEqual(want.Out);
    unmount();
  });

  it("every box is a button with its maths dialog; opening one shows its lines and Escape returns focus to it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See531 step={2} values={values} animate={false} />);
    expect([...document.querySelectorAll(".flow-box")].map((b) => b.tagName)).toEqual(Array(5).fill("BUTTON"));
    const b = screen.getByRole("button", { name: /Loss mask/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Loss mask" });
    expect(dialog.textContent).toContain("Mask: <user> 0, Name 0, a 0, fruit 0, <assistant> 0, A 1, red 1, apple 1, <end> 1");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the sr-only Data flow list names each arrow and the loop back to the next pair", () => {
    render(<See531 step={0} values={values} animate={false} />);
    const words = within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(words).toEqual([
      "Training pair to Chat template: words: 1×6",
      "Chat template to Loss mask: tokens: 1×9",
      "Loss mask to Loss on response tokens: mask: 1×9",
      "Loss on response tokens to Weight update: loss: 1.1057",
      "from Weight update back to Training pair: next pair",
    ]);
  });

  it("the end state with animate off: the last step lights its stages and arrows at once", () => {
    render(<See531 step={4} values={values} animate={false} />);
    expect(current()).toEqual(["Weight update"]);
    expect(activeEdges()).toBe(2);
    expect(activePackets()).toEqual(["loss: 1.1057", "next pair"]);
  });

  it("prints real values at every step, in every box line, grid, packet, strip cell and dialog", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See531 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      if (s === 4) {
        for (const b of container.querySelectorAll(".flow-box")) {
          await user.click(b);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog), `dialog ${b.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${b.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });

  it("the figure has no real table: its grids are aria-hidden drawings with sr-only text carrying the same rows", () => {
    const { container } = render(<See531 step={3} values={values} animate={false} />);
    expect(container.querySelector("table")).toBeNull();
    for (const g of container.querySelectorAll(".flow-grid")) expect(g).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("td")).toBeNull();
  });
});

describe("See figure inside SeeIt: the stepper contract", () => {
  it("walks the five captions with Next, the lit stage follows each step, and the caption is a polite live region", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See531} values={values} label="One instruction and response pair through the loss mask" />);
    const caption = document.querySelector(".seeit-caption");
    expect(caption).toHaveAttribute("aria-live", "polite");
    const next = within(screen.getByRole("figure", { name: /loss mask/ })).getByRole("button", { name: "Next" });
    for (let i = 0; i < 5; i += 1) {
      expect(stepCount()).toBe(`Step ${i + 1} of 5`);
      expect(seeCaption()).toBe(CAPTIONS[i]);
      expect(current(), `step ${i}`).toEqual(SEE_LIT[i]);
      if (i < 4) await user.click(next);
    }
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(seeCaption()).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("Back returns to the previous step and its lit stage", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See531} values={values} label="One instruction and response pair through the loss mask" />);
    const fig = screen.getByRole("figure", { name: /loss mask/ });
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    expect(current()).toEqual(["Loss mask"]);
    await user.click(within(fig).getByRole("button", { name: "Back" }));
    expect(stepCount()).toBe("Step 2 of 5");
    expect(current()).toEqual(["Chat template"]);
  });

  it("the arrow keys move the steps when focus is on the figure's Next button", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See531} values={values} label="One instruction and response pair through the loss mask" />);
    const next = within(screen.getByRole("figure", { name: /loss mask/ })).getByRole("button", { name: "Next" });
    next.focus();
    await user.keyboard("{ArrowRight}");
    expect(stepCount()).toBe("Step 2 of 5");
    await user.keyboard("{ArrowLeft}");
    expect(stepCount()).toBe("Step 1 of 5");
  });

  it("under reduced motion, Play is off with its note and the figure holds at the stepped end state", () => {
    window.matchMedia = vi.fn().mockImplementation((q) => ({
      matches: q === "(prefers-reduced-motion: reduce)",
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }));
    render(<SeeIt steps={subject.seeIt.steps} Figure={See531} values={values} label="One instruction and response pair through the loss mask" />);
    const play = screen.getByRole("button", { name: "Play steps" });
    expect(play).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Play is off while reduced motion is on. Use Back and Next.")).toBeInTheDocument();
    expect(current()).toEqual(["Training pair"]);
  });

  it("every step of SeeIt renders with no console errors", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<SeeIt steps={subject.seeIt.steps} Figure={See531} values={values} label="One instruction and response pair through the loss mask" />);
    const next = within(screen.getByRole("figure", { name: /loss mask/ })).getByRole("button", { name: "Next" });
    for (let i = 0; i < 4; i += 1) await user.click(next);
    expect(err).not.toHaveBeenCalled();
  });
});
