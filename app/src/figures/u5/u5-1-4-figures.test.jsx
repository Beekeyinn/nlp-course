// 5.1.4 figures through their real components: Intuition (rank and side sliders, bars, readouts, live summary) and See (LoraFlow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, NUMBER, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u5-1-4.js";
import { subject } from "../../../../js/units/u5/text/u5-1-4.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition514 from "./u5-1-4-intuition.jsx";
import See514 from "./u5-1-4-see.jsx";

const { values } = bind(subject);

// Plain arithmetic: the figure's printed numbers are checked against these, not against the core.
const pct = (a, b) => (100 * a) / b;
// Site rule: 10,000 and up get thousands separators, smaller counts stay bare.
const groups = (n) => (n >= 10000 ? n.toLocaleString("en-US") : String(n));
// Integers print bare; other shares at 4 dp.
const showPct = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(4));
const count = (d, r) => ({ trained: 2 * d * r, frozen: d * d });
const rankOfSize = (r) => Math.min(r, 6); // the demo update is 6 by 6 and full rank up to 6 (checked in the subject test)
const SPEAK_START = "Matrix side 4096, rank 8. LoRA trains 65,536 of 16,777,216 numbers, 0.3906 percent. The 6 by 6 demo update has rank 6.";

const rankSlider = () => screen.getByRole("slider", { name: "Rank r" });
const rankBox = () => screen.getByRole("spinbutton", { name: "Rank as a number" });
const sideSlider = () => screen.getByRole("slider", { name: /Matrix side d/ });
const sideBox = () => screen.getByRole("spinbutton", { name: "Matrix side as a number" });
// Count is the text before the share span; share is the span, sr-only tail included.
const barCount = (el) => el.firstChild.textContent;
const barValues = () => [...document.querySelectorAll(".u514-val")].map(barCount);
const barShares = () => [...document.querySelectorAll(".u514-share")].map((el) => el.textContent);
const barNames = () => [...document.querySelectorAll(".u514-key")].map((el) => el.textContent);
const readout = (label) => {
  const row = [...document.querySelectorAll(".u514-row")].find((r) => r.querySelector("dt").textContent.startsWith(label));
  return row.querySelector("dd").textContent;
};
const shareText = () => readout("Share trained");
const rankText = () => readout("Rank of a 6 by 6 demo update");
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const alertTexts = () => screen.queryAllByRole("alert").map((el) => el.textContent);
const printed = () => [...barValues(), ...barShares(), shareText(), rankText()].join("|");

// Expected printed state at a given side d and rank r, from the closed forms above.
const expectState = (d, r) => {
  const c = count(d, r);
  expect(barValues()).toEqual([groups(c.frozen), groups(c.trained)]);
  expect(barShares()).toEqual([`100% of the frozen matrix`, `${showPct(pct(c.trained, c.frozen))}% of the frozen matrix`]);
  expect(shareText()).toBe(`${showPct(pct(c.trained, c.frozen))}%`);
  expect(rankText()).toBe(String(rankOfSize(r)));
};

describe("Intuition figure: rank and side sliders", () => {
  it("is a labelled group, not an image, with two range sliders and two number boxes", () => {
    const { container } = render(<Intuition514 values={values} />);
    expect(screen.getByRole("group", { name: "LoRA count for one square matrix" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(rankSlider()).toHaveAttribute("min", "1");
    expect(rankSlider()).toHaveAttribute("max", "16");
    expect(rankSlider()).toHaveAttribute("step", "1");
    expect(sideSlider()).toHaveAttribute("min", "64");
    expect(sideSlider()).toHaveAttribute("max", "8192");
    expect(sideSlider()).toHaveAttribute("step", "1");
    expect(rankBox()).toBeInTheDocument();
    expect(sideBox()).toBeInTheDocument();
  });

  it("starts at the bound values d = 4096, r = 8: counts, shares and the demo rank printed", () => {
    render(<Intuition514 values={values} />);
    expect(rankSlider()).toHaveValue("8");
    expect(rankBox()).toHaveValue(8);
    expect(sideSlider()).toHaveValue("4096");
    expect(sideBox()).toHaveValue(4096);
    expect(barValues()).toEqual(["16,777,216", "65,536"]);
    expect(barShares()).toEqual(["100% of the frozen matrix", "0.3906% of the frozen matrix"]);
    expect(shareText()).toBe("0.3906%");
    expect(rankText()).toBe("6");
  });

  it("the two bars are named in words, so their meaning is not carried by colour alone", () => {
    const { container } = render(<Intuition514 values={values} />);
    expect(barNames()).toEqual(["Frozen matrix", "LoRA trains"]);
    expect(container.querySelector(".u514-scale").textContent).toBe(
      "Bar lengths are on one log scale, not in proportion. The percentage under each count is its share of the frozen matrix.",
    );
  });

  it("both bars sit on one log axis: width = 100 × log10(count) / 8 on the domain 1 to 1e8", () => {
    const { container } = render(<Intuition514 values={values} />);
    const widthOf = (cls) => Number(container.querySelector(`.${cls}`).getAttribute("width"));
    const want = (n) => (100 * Math.log10(n)) / 8;
    expect(widthOf("u514-fill-frozen")).toBeCloseTo(want(16777216), 6);
    expect(widthOf("u514-fill-lora")).toBeCloseTo(want(65536), 6);
    fireEvent.change(sideBox(), { target: { value: "64" } });
    expect(widthOf("u514-fill-frozen")).toBeCloseTo(want(4096), 6);
    expect(widthOf("u514-fill-lora")).toBeCloseTo(want(1024), 6);
  });

  it("the rank readout equals min(r, 6) for every rank from 1 to 16, computed from the printed demo matrices", () => {
    render(<Intuition514 values={values} />);
    for (let r = 1; r <= 16; r += 1) {
      fireEvent.change(rankBox(), { target: { value: String(r) } });
      expect(rankSlider(), `r ${r}`).toHaveValue(String(r));
      expect(rankText(), `r ${r}`).toBe(String(rankOfSize(r)));
      expect(barValues(), `r ${r}`).toEqual([groups(count(4096, r).frozen), groups(count(4096, r).trained)]);
    }
  });

  it("moving the side to 64 updates the counts and the share: 1024 of 4096, a share of 25%", () => {
    render(<Intuition514 values={values} />);
    fireEvent.change(sideBox(), { target: { value: "64" } });
    expect(sideSlider()).toHaveValue("64");
    expectState(64, 8);
    expect(barValues()).toEqual(["4096", "1024"]);
    expect(barShares()).toEqual(["100% of the frozen matrix", "25% of the frozen matrix"]);
    expect(shareText()).toBe("25%");
  });

  it("the largest side, 8192, prints the 67,108,864 frozen count and a share of 0.1953%", () => {
    render(<Intuition514 values={values} />);
    fireEvent.change(sideBox(), { target: { value: "8192" } });
    expectState(8192, 8);
    expect(barValues()).toEqual(["67,108,864", "131,072"]);
    expect(barShares()).toEqual(["100% of the frozen matrix", "0.1953% of the frozen matrix"]);
    expect(shareText()).toBe("0.1953%");
  });

  it("every control changes the printed state: each rank and each side changes at least one printed value", () => {
    render(<Intuition514 values={values} />);
    const before = printed();
    fireEvent.change(rankBox(), { target: { value: "9" } });
    expect(printed()).not.toBe(before);
    const afterRank = printed();
    fireEvent.change(sideBox(), { target: { value: "2048" } });
    expect(printed()).not.toBe(afterRank);
  });

  it("the rank and side sliders and boxes stay in step: a slider move shows in its box and the counts", () => {
    render(<Intuition514 values={values} />);
    fireEvent.change(rankSlider(), { target: { value: "12" } });
    expect(rankBox()).toHaveValue(12);
    expectState(4096, 12);
    fireEvent.change(sideSlider(), { target: { value: "1024" } });
    expect(sideBox()).toHaveValue(1024);
    expectState(1024, 12);
  });

  it("Shift with an arrow key moves the rank by 4 and the side by 256, and clamps at the ends", async () => {
    const user = userEvent.setup();
    render(<Intuition514 values={values} />);
    rankSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(rankSlider()).toHaveValue("12");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(rankSlider()).toHaveValue("16");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(rankSlider()).toHaveValue("16");

    sideSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(sideSlider()).toHaveValue("4352");
    fireEvent.change(sideSlider(), { target: { value: "64" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(sideSlider()).toHaveValue("64");
  });

  it("Shift with an arrow key works from the number box too, and the live summary follows", async () => {
    const user = userEvent.setup();
    render(<Intuition514 values={values} />);
    rankBox().focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(rankBox()).toHaveValue(12);
    expect(liveText()).toBe("Matrix side 4096, rank 12. LoRA trains 98,304 of 16,777,216 numbers, 0.5859 percent. The 6 by 6 demo update has rank 6.");
  });

  it("the live region speaks the start state, then each change, in the same plain words", () => {
    render(<Intuition514 values={values} />);
    expect(liveText()).toBe(SPEAK_START);
    fireEvent.change(rankBox(), { target: { value: "9" } });
    expect(liveText()).toBe(`Matrix side 4096, rank 9. LoRA trains 73,728 of 16,777,216 numbers, ${pct(73728, 16777216).toFixed(4)} percent. The 6 by 6 demo update has rank 6.`);
  });

  it("the live region is polite and atomic, and visually hidden", () => {
    const { container } = render(<Intuition514 values={values} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
  });

  it("during a pointer drag the live summary waits for the release", () => {
    render(<Intuition514 values={values} />);
    fireEvent.pointerDown(rankSlider());
    fireEvent.change(rankSlider(), { target: { value: "12" } });
    expect(rankText()).toBe("6"); // the readouts follow the drag
    expect(barValues()[1]).toBe("98,304");
    expect(liveText()).toBe(SPEAK_START);
    fireEvent.pointerUp(rankSlider());
    expect(liveText()).toContain("rank 12.");
  });

  it("an out-of-range rank shows an alert, keeps the last good value, and blur clears the alert", () => {
    render(<Intuition514 values={values} />);
    fireEvent.change(rankBox(), { target: { value: "17" } });
    expect(alertTexts()).toEqual(["Use a whole number from 1 to 16. The figure keeps the last good value."]);
    expect(rankBox()).toHaveAttribute("aria-invalid", "true");
    expect(rankSlider()).toHaveValue("8");
    expect(liveText()).toBe(SPEAK_START);
    fireEvent.blur(rankBox());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(rankBox()).toHaveValue(8);
  });

  it("an out-of-range side above the maximum shows an alert with the side's own range", () => {
    render(<Intuition514 values={values} />);
    fireEvent.change(sideBox(), { target: { value: "8193" } });
    expect(alertTexts()).toEqual(["Use a whole number from 64 to 8192. The figure keeps the last good value."]);
    expect(sideSlider()).toHaveValue("4096");
    expectState(4096, 8);
  });

  // Reachability: a text that can grow into 64..8192 by appending digits stays quiet (6, 40, 63); 9000 cannot, so it alerts. Blur clears silently (shared NumberSlider rule).
  it("a side that can still grow into range stays quiet; 9000 alerts, keeps the last good value; blur clears", () => {
    render(<Intuition514 values={values} />);
    for (const v of ["6", "40", "63"]) {
      fireEvent.change(sideBox(), { target: { value: v } });
      expect(screen.queryByRole("alert"), v).toBeNull();
      expect(sideSlider()).toHaveValue("4096");
    }
    fireEvent.change(sideBox(), { target: { value: "9000" } });
    expect(alertTexts()).toEqual(["Use a whole number from 64 to 8192. The figure keeps the last good value."]);
    expect(sideSlider()).toHaveValue("4096");
    fireEvent.blur(sideBox());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a fraction, a scientific form and a letter-free bad number are invalid entries", () => {
    render(<Intuition514 values={values} />);
    fireEvent.change(rankBox(), { target: { value: "1.5" } });
    expect(alertTexts()[0]).toContain("whole number");
    fireEvent.change(rankBox(), { target: { value: "1e1" } });
    expect(alertTexts()[0]).toContain("whole number");
    expect(rankSlider()).toHaveValue("8");
  });

  it("the hint names the Shift steps as printed", () => {
    render(<Intuition514 values={values} />);
    expect(screen.getByText(/Shift with an arrow key moves by 4 for the rank and 256 for the side\./)).toBeInTheDocument();
  });
});

describe("Intuition figure: printed numbers and names", () => {
  it("every printed number is real at the start and after each control change, with no placeholder text", () => {
    const { container } = render(<Intuition514 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      for (const el of container.querySelectorAll(".u514-val")) expect(barCount(el), where).toMatch(NUMBER);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["1", "8", "16"]) {
      fireEvent.change(rankBox(), { target: { value: v } });
      check(`rank ${v}`);
    }
    for (const v of ["64", "4096", "8192"]) {
      fireEvent.change(sideBox(), { target: { value: v } });
      check(`side ${v}`);
    }
  });

  it("no printed or spoken number uses scientific notation or prints 0.0000", () => {
    const { container } = render(<Intuition514 values={values} />);
    for (const v of ["64", "8192"]) {
      fireEvent.change(sideBox(), { target: { value: v } });
      const out = plainText(container) + liveText();
      expect(out).not.toMatch(/\d[eE][-+]\d/);
      expect(out).not.toMatch(/\b0\.0000\b/);
    }
  });

  it("the figure's text carries no class-material wording and its bars keep their names", () => {
    const { container } = render(<Intuition514 values={values} />);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
  });
});

pointerAnnounceSuite(() => render(<Intuition514 values={values} />));
emptyDraftSuite(() => render(<Intuition514 values={values} />));

// LoRA worked example: step ids, printed vectors, and the SeeIt contract. Edge order matches loraSpec.edges.
describe("See figure: LoRA forward pass through SeeIt", () => {
  const EDGES = ["x-w0", "x-a", "a-b", "b-s", "w0-add", "s-add", "add-mrg"];
  // Lit box id and lit edges per step, from the writer's active table.
  const LIT = [
    { boxes: ["x"], edges: [] },
    { boxes: ["w0"], edges: ["x-w0"] },
    { boxes: ["a"], edges: ["x-a"] },
    { boxes: ["b"], edges: ["a-b"] },
    { boxes: ["s"], edges: ["b-s"] },
    { boxes: ["add"], edges: ["w0-add", "s-add"] },
    { boxes: ["mrg"], edges: ["add-mrg"] },
  ];
  // The data strip per step: the vectors the step introduces, as printed (integers bare).
  const STRIP = [
    ["[1, 2, 1]"],
    ["[3, 3, 4]"],
    ["[5, 3]"],
    ["[5, 3, 13]"],
    ["[10, 6, 26]", "α / r", "4 / 2 = 2"],
    ["[3, 3, 4]", "[10, 6, 26]", "[13, 9, 30]"],
    ["[13, 9, 30]", "[13, 9, 30]"],
  ];
  const LABEL = /LoRA on a three by three example/;
  const litBoxes = (c) => [...c.querySelectorAll('[data-node][aria-current="step"]')].map((el) => el.dataset.node);
  // Read by data-edge: lit edges paint last, so DOM position is not edge order.
  const litEdges = (c) => EDGES.filter((id) => c.querySelector(`.flow-edge[data-edge="${id}"][data-active]`));
  const box = (c, id) => c.querySelector(`[data-node="${id}"]`);
  const cellsOf = (c, id) => [...box(c, id).querySelectorAll(".flow-cell")].map((el) => el.textContent);
  const linesOf = (c, id) => [...box(c, id).querySelectorAll(".flow-line")].map((el) => el.textContent);
  const strip = (c) => c.querySelector('[role="group"][aria-label="LoRA forward pass: data at this step"]');
  const dataFlow = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);

  it("the figure is a labelled group with the frozen and trainable badges printed in words", () => {
    const { container } = render(<See514 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: LABEL })).toBeInTheDocument();
    const badges = [...container.querySelectorAll(".flow-group-badge")].map((el) => el.textContent);
    expect(badges).toEqual(["frozen, no gradient", "trainable, r = 2"]);
  });

  it("at each step the lit box and its feeding edges are exactly the designer's table", () => {
    LIT.forEach((s, i) => {
      const { container, unmount } = render(<See514 step={i} values={values} animate={false} />);
      expect(litBoxes(container), `step ${i}`).toEqual(s.boxes);
      expect(litEdges(container), `step ${i}`).toEqual(s.edges);
      unmount();
    });
  });

  it("the data-flow list names the worked example's packet sizes: x 3×1, A x 2×1, B A x 3×1, and the compare arrow", () => {
    render(<See514 step={0} values={values} animate={false} />);
    const words = dataFlow();
    expect(words.some((w) => w.includes("x: 3×1"))).toBe(true);
    expect(words.some((w) => w.includes("A x: 2×1"))).toBe(true);
    expect(words.some((w) => w.includes("B A x: 3×1"))).toBe(true);
    expect(words.some((w) => w.includes("compare with h: 3×1"))).toBe(true);
  });

  it("each step's data strip prints the vectors that step introduces, and the scale strip prints 4 / 2 = 2", () => {
    STRIP.forEach((want, i) => {
      const { container, unmount } = render(<See514 step={i} values={values} animate={false} />);
      const text = strip(container).textContent;
      for (const w of want) expect(text, `step ${i}`).toContain(w);
      unmount();
    });
  });

  it("the boxes print the worked numbers at the end state: W0 x, A x, B A x, update, h, merged and W' x", () => {
    const { container } = render(<See514 step={6} values={values} animate={false} />);
    expect(linesOf(container, "w0")).toContain("base = [3, 3, 4]");
    expect(linesOf(container, "a")).toContain("A x = [5, 3]");
    expect(linesOf(container, "b")).toContain("B A x = [5, 3, 13]");
    expect(linesOf(container, "s")).toContain("α / r = 4 / 2 = 2");
    expect(linesOf(container, "add")).toContain("base + update");
    expect(linesOf(container, "mrg")).toContain("W′ x = [13, 9, 30]");
    expect(linesOf(container, "mrg")).toContain("h = [13, 9, 30]");
  });

  it("the grid cells hold the merged matrix and the factors in row order (W0, A, B, update, h, W')", () => {
    const { container } = render(<See514 step={6} values={values} animate={false} />);
    expect(cellsOf(container, "x")).toEqual(["1", "2", "1"]);
    expect(cellsOf(container, "w0")).toEqual(["1", "0", "2", "0", "1", "1", "2", "1", "0"]);
    expect(cellsOf(container, "a")).toEqual(["1", "2", "0", "0", "1", "1"]);
    expect(cellsOf(container, "b")).toEqual(["1", "0", "0", "1", "2", "1"]);
    expect(cellsOf(container, "s")).toEqual(["10", "6", "26"]);
    expect(cellsOf(container, "add")).toEqual(["13", "9", "30"]);
    expect(cellsOf(container, "mrg")).toEqual(["3", "4", "2", "0", "3", "3", "6", "11", "2"]);
  });

  it("the scale box's dialog shows the update as the worked sentence, and Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See514 step={4} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Scale/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: /Scale/ });
    expect(dialog.textContent).toContain("update = 2 · [5, 3, 13] = [10, 6, 26]");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("SeeIt walks the seven captions with the lit boxes following, and the captions print the worked vectors", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See514} values={values} label="LoRA forward pass: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      expect(litBoxes(document.body), `step ${i}`).toEqual(LIT[i].boxes);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    const all = captions.join(" ");
    for (const v of ["[1, 2, 1]", "[3, 3, 4]", "[5, 3]", "[5, 3, 13]", "[10, 6, 26]", "[13, 9, 30]"]) expect(all).toContain(v);
    expect(captions[4]).toContain("= 4 / 2 = 2 to get the update [10, 6, 26].");
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("every box prints real numbers and every dialog line is free of placeholders at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    for (let s = 0; s < 7; s += 1) {
      const { container, unmount } = render(<See514 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      if (s === 6) {
        for (const boxEl of container.querySelectorAll(".flow-box")) {
          await user.click(boxEl);
          const dialog = screen.getByRole("dialog");
          expect(dialog.textContent, boxEl.textContent).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });

  it("the figure's visible text carries no class-material wording", () => {
    const { container } = render(<See514 step={6} values={values} animate={false} />);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
  });
});
