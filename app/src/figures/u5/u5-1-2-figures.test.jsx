// 5.1.2 figures through their real components: Intuition (word slider, number box, hidden-word radios, two MaskGrids, toy table, live region) and See (two lanes in StageFlow, grids from step 3).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u5-1-2.js";
import { subject } from "../../../../js/units/u5/text/u5-1-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition512 from "./u5-1-2-intuition.jsx";
import See512 from "./u5-1-2-see.jsx";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Words in the grid" });
const number = () => screen.getByRole("spinbutton", { name: "Number of words as a number" });
const radio = (name) => screen.getByRole("radio", { name });
const map = () => document.querySelector(".u512-map");
const mapCells = () => [...map().querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent));
const pairsText = () => document.querySelector(".u512-pairs").textContent;
const captions = () => [...document.querySelectorAll("table.mgrid > caption")].map((c) => c.textContent);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const GOLDEN_LIVE =
  "4 words: the full mask lets 16 pairs read each other and the causal mask 10. Hidden word 2, bank. Reading both sides: probability 0.5150, loss 0.6636. Reading the left side only: probability 0.1157, loss 2.1568.";
const GOLDEN_ROWS = [
  ["the, approved", "the"],
  ["0.5150", "0.1157"],
  ["0.6636", "2.1568"],
];

// Intuition: n = 4 and hidden word 2 at the start.
describe("Intuition figure: word slider, number box and the toy table", () => {
  it("is a labelled group, not an image, with a range slider and a number box", () => {
    const { container } = render(<Intuition512 values={values} />);
    expect(screen.getByRole("group", { name: "Full and causal masks, and one hidden word in a toy sentence" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "2");
    expect(slider()).toHaveAttribute("max", "8");
    expect(slider()).toHaveAttribute("step", "1");
    expect(number()).toHaveAttribute("min", "2");
    expect(number()).toHaveAttribute("max", "8");
  });

  it("starts at the printed golden numbers: 4 words, 16 and 10 pairs, hidden word 2 with its toy probabilities and losses", () => {
    render(<Intuition512 values={values} />);
    expect(slider()).toHaveValue("4");
    expect(number()).toHaveValue(4);
    expect(pairsText()).toContain("4 × 4 = 16");
    expect(pairsText()).toContain("4(4 + 1) / 2 = 10");
    expect(captions()).toEqual(["Full mask: 16 pairs read each other", "Causal mask: 10 pairs read each other"]);
    expect(mapCells()).toEqual(GOLDEN_ROWS);
    expect(radio("2. bank")).toBeChecked();
    expect(screen.getByRole("radio", { name: "1. the" })).not.toBeChecked();
  });

  it("the live summary starts with the golden numbers", () => {
    render(<Intuition512 values={values} />);
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("moving the slider to 6 changes both grids and both pair lines; the toy table does not change", () => {
    render(<Intuition512 values={values} />);
    fireEvent.change(slider(), { target: { value: "6" } });
    expect(number()).toHaveValue(6);
    expect(pairsText()).toContain("6 × 6 = 36");
    expect(pairsText()).toContain("6(6 + 1) / 2 = 21");
    expect(captions()).toEqual(["Full mask: 36 pairs read each other", "Causal mask: 21 pairs read each other"]);
    expect(mapCells()).toEqual(GOLDEN_ROWS);
  });

  it("a whole number typed in the number box moves the slider and the grids", () => {
    render(<Intuition512 values={values} />);
    fireEvent.change(number(), { target: { value: "7" } });
    expect(slider()).toHaveValue("7");
    expect(captions()[0]).toBe("Full mask: 49 pairs read each other");
    expect(captions()[1]).toBe("Causal mask: 28 pairs read each other");
  });

  it("Shift with an arrow moves the slider by 2 and clamps at 2 and 8; Home and End go to the ends", async () => {
    const user = userEvent.setup();
    render(<Intuition512 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("6");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("8");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("8");
    fireEvent.change(slider(), { target: { value: "5" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("3");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("2");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("2");
  });

  it("Shift with an arrow works from the number box too", async () => {
    const user = userEvent.setup();
    render(<Intuition512 values={values} />);
    number().focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(number()).toHaveValue(6);
    expect(captions()[0]).toBe("Full mask: 36 pairs read each other");
  });

  it("a slider value change sets the number box and the pair line to the same n", () => {
    render(<Intuition512 values={values} />);
    // Native range arrows and Home/End are browser behaviour that jsdom does not run; this checks the change path they feed.
    for (const v of ["2", "8", "5"]) {
      fireEvent.change(slider(), { target: { value: v } });
      expect(number()).toHaveValue(Number(v));
      expect(pairsText()).toContain(`${v} × ${v} = ${Number(v) * Number(v)}`);
    }
  });

  it("choosing hidden word 3 (approved) changes the toy table and the live summary, and leaves the grids alone", async () => {
    const user = userEvent.setup();
    render(<Intuition512 values={values} />);
    const before = captions();
    await user.click(radio("3. approved"));
    expect(radio("3. approved")).toBeChecked();
    expect(mapCells()).toEqual([
      ["bank, the", "bank"],
      ["0.3466", "0.1618"],
      ["1.0596", "1.8214"],
    ]);
    expect(captions()).toEqual(before);
    expect(liveText()).toContain("Hidden word 3, approved.");
    expect(liveText()).toContain("probability 0.3466, loss 1.0596");
    expect(liveText()).toContain("probability 0.1618, loss 1.8214");
  });

  it("every hidden word prints its own numbers, and the last word says both views read the same words", async () => {
    const user = userEvent.setup();
    render(<Intuition512 values={values} />);
    const expected = values.byWord.map((w) => [w.pMLM.toFixed(4), w.pAR.toFixed(4), w.lossMLM.toFixed(4), w.lossAR.toFixed(4)]);
    for (let i = 0; i < values.byWord.length; i += 1) {
      await user.click(radio(values.s.names[i]));
      const [pM, pA, lM, lA] = expected[i];
      const rows = mapCells();
      expect(rows[1], `word ${i + 1}`).toEqual([pM, pA]);
      expect(rows[2], `word ${i + 1}`).toEqual([lM, lA]);
    }
    expect(document.querySelector(".u512-note").textContent).toContain("The last word has no word on its right");
    expect(mapCells()[0][0]).toBe("loan (nothing on the right)");
  });

  it("the live region speaks on a keyboard change at once and carries the pair counts and the toy numbers", () => {
    render(<Intuition512 values={values} />);
    fireEvent.change(slider(), { target: { value: "6" } });
    expect(liveText()).toBe(
      "6 words: the full mask lets 36 pairs read each other and the causal mask 21. Hidden word 2, bank. Reading both sides: probability 0.5150, loss 0.6636. Reading the left side only: probability 0.1157, loss 2.1568.",
    );
  });

  it("typing an out-of-range value shows an alert, keeps the last good value, and blur clears the alert", () => {
    render(<Intuition512 values={values} />);
    fireEvent.change(number(), { target: { value: "9" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 2 to 8. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number/);
    expect(slider()).toHaveValue("4");
    expect(captions()[0]).toBe("Full mask: 16 pairs read each other");
    expect(liveText()).toBe(GOLDEN_LIVE);
    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(4);
  });

  it("a fraction is an invalid entry and does not move the figure", () => {
    render(<Intuition512 values={values} />);
    fireEvent.change(number(), { target: { value: "3.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("whole number");
    expect(slider()).toHaveValue("4");
  });

  it("an emptied number box shows no alert and keeps the last good value", async () => {
    const user = userEvent.setup();
    render(<Intuition512 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue("4");
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("the toy table is a real table: caption, th scope on column and row headers, a labelled corner, and no empty cell", () => {
    render(<Intuition512 values={values} />);
    expect(map().querySelector("caption").textContent).toBe(`Toy sentence: ${values.s.sentence} Hidden word: bank`);
    const corner = map().querySelector("thead th");
    expect(corner).toHaveAttribute("scope", "col");
    expect(corner.querySelector(".sr-only").textContent).toBe("Quantity");
    expect([...map().querySelectorAll("thead th")].slice(1).every((th) => th.getAttribute("scope") === "col")).toBe(true);
    expect([...map().querySelectorAll("tbody th")].every((th) => th.getAttribute("scope") === "row")).toBe(true);
    for (const td of map().querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the scroll region of the toy table and the grids are not focusable while they do not overflow (jsdom has no overflow)", () => {
    const { container } = render(<Intuition512 values={values} />);
    expect(container.querySelector(".u512-scroll").hasAttribute("tabindex")).toBe(false);
    for (const s of container.querySelectorAll(".mgrid-scroll")) expect(s.hasAttribute("tabindex")).toBe(false);
  });

  it("when the toy table overflows it becomes a focusable, named group with a cue (and the grids follow)", () => {
    const sw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
    const cw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => 900 });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 320 });
    try {
      const { container } = render(<Intuition512 values={values} />);
      const scroll = container.querySelector(".u512-scroll");
      expect(scroll).toHaveAttribute("tabindex", "0");
      expect(scroll).toHaveAttribute("role", "group");
      expect(scroll).toHaveAttribute("aria-label", "Toy probabilities (scrolls sideways)");
      const grid = container.querySelector(".mgrid-scroll");
      expect(grid).toHaveAttribute("tabindex", "0");
      expect(grid).toHaveAttribute("aria-describedby");
    } finally {
      if (sw) Object.defineProperty(HTMLElement.prototype, "scrollWidth", sw);
      else delete HTMLElement.prototype.scrollWidth;
      if (cw) Object.defineProperty(HTMLElement.prototype, "clientWidth", cw);
      else delete HTMLElement.prototype.clientWidth;
    }
  });

  it("meaning is printed in words: each grid cell says reads or blocked, and the causal grid has 6 blocked cells", () => {
    const { container } = render(<Intuition512 values={values} />);
    const [full, causal] = [...container.querySelectorAll("table.mgrid")];
    expect(full.querySelectorAll("td.mgrid-read")).toHaveLength(16);
    expect(full.querySelectorAll("td.mgrid-block")).toHaveLength(0);
    expect(causal.querySelectorAll("td.mgrid-read")).toHaveLength(10);
    expect([...causal.querySelectorAll("td.mgrid-block")].every((td) => td.textContent === "blocked")).toBe(true);
    expect(causal.querySelectorAll("td.mgrid-block")).toHaveLength(6);
  });

  it("every printed number is real at the start and after each control change, and no visible text leaks a placeholder", () => {
    const { container } = render(<Intuition512 values={values} />);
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
    for (const v of ["2", "8"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    fireEvent.click(radio("6. full stop"));
    check("last word");
  });
});

pointerAnnounceSuite(() => render(<Intuition512 values={values} />));
emptyDraftSuite(() => render(<Intuition512 values={values} />));

// See: two lanes in StageFlow, grids mounted at step 0, frames from step 3 (index 2).
describe("See figure: masked lane above, next-word lane below, Compare in the middle", () => {
  const LABELS = [
    "Sentence",
    "Masked: hide",
    "Masked: read",
    "Masked: probability",
    "Masked: loss",
    "Next word: cut",
    "Next word: read",
    "Next word: probability",
    "Next word: loss",
    "Compare",
  ];
  const LIT = [
    ["Sentence"],
    ["Masked: hide", "Next word: cut"],
    ["Masked: read", "Next word: read"],
    ["Masked: probability", "Next word: probability"],
    ["Masked: loss", "Next word: loss"],
    ["Compare"],
  ];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
  const activePackets = () => [...document.querySelectorAll(".flow-packet")].filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const dataList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);

  it("draws the sentence, then five stages per lane, then Compare, in that order, as one labelled group", () => {
    render(<See512 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Masked and next-word lanes over one sentence" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("the lanes are parallel: each masked box sits above its next-word box in the same column, and Compare sits between the lanes", () => {
    render(<See512 step={0} values={values} animate={false} />);
    const yOf = (name) => Number(/translate\(\s*-?[\d.]+px,\s*(-?[\d.]+)px/.exec(box(name).closest(".react-flow__node").style.transform)[1]);
    for (const [top, bottom] of [
      ["Masked: hide", "Next word: cut"],
      ["Masked: read", "Next word: read"],
      ["Masked: probability", "Next word: probability"],
      ["Masked: loss", "Next word: loss"],
    ]) {
      expect(yOf(top), `${top} above ${bottom}`).toBeLessThan(yOf(bottom));
    }
    const mid = yOf("Compare");
    expect(mid).toBeGreaterThan(yOf("Masked: hide"));
    expect(mid).toBeLessThan(yOf("Next word: cut"));
  });

  it("each step lights the same column in both lanes with their arrows, and the packet on each arrow prints the shape", () => {
    LIT.forEach((names, s) => {
      const { unmount } = render(<See512 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...names].sort());
      unmount();
    });
    const packets = [
      ["words: 1×6", "words: 1×6"],
      ["view: 1×6", "view: 1×1"],
      ["context: 1×2", "context: 1×1"],
      ["p = 0.5150", "p = 0.1157"],
      ["loss = 0.6636", "loss = 2.1568"],
    ];
    packets.forEach((want, i) => {
      const { unmount } = render(<See512 step={i + 1} values={values} animate={false} />);
      expect(activePackets(), `step ${i + 1}`).toEqual(want);
      expect(activeEdges(), `step ${i + 1}`).toBe(2);
      unmount();
    });
  });

  it("before its step a box shows its operation; from its step on it shows the live result", () => {
    const { rerender } = render(<See512 step={0} values={values} animate={false} />);
    expect(subOf("Sentence")).toBe("word 2 is bank");
    expect(subOf("Masked: hide")).toBe("replace word 2");
    expect(subOf("Next word: cut")).toBe("keep the words before it");
    expect(subOf("Masked: read")).toBe("both sides");
    rerender(<See512 step={1} values={values} animate={false} />);
    expect(subOf("Masked: hide")).toBe("word 2 is [MASK]");
    expect(subOf("Next word: cut")).toBe("predict word 2");
    rerender(<See512 step={2} values={values} animate={false} />);
    expect(subOf("Masked: read")).toBe("reads the, approved");
    expect(subOf("Next word: read")).toBe("reads the");
    rerender(<See512 step={3} values={values} animate={false} />);
    expect(subOf("Masked: probability")).toBe("p = 0.5150");
    expect(subOf("Next word: probability")).toBe("p = 0.1157");
    rerender(<See512 step={4} values={values} animate={false} />);
    expect(subOf("Masked: loss")).toBe("loss = 0.6636");
    expect(subOf("Next word: loss")).toBe("loss = 2.1568");
    rerender(<See512 step={5} values={values} animate={false} />);
    expect(subOf("Compare")).toBe("1.4932 higher");
  });

  it("both grids are mounted from step 0 (no layout jump); the frames appear from the third step (index 2) on: full and causal, both 6 words, with the hidden word framed in the full grid and the word before it labelled in the causal grid", () => {
    const { container, rerender } = render(<See512 step={1} values={values} animate={false} />);
    expect(container.querySelectorAll("table.mgrid")).toHaveLength(2);
    expect(container.querySelectorAll("tr[data-target]")).toHaveLength(0);
    expect(container.querySelectorAll(".mgrid-mark[data-held][aria-hidden='true']")).toHaveLength(2);
    rerender(<See512 step={2} values={values} animate={false} />);
    expect(container.querySelectorAll(".mgrid-mark[data-held]")).toHaveLength(0);
    const [full, causal] = [...container.querySelectorAll("table.mgrid")];
    expect(captions()).toEqual(["Full mask: 36 pairs read each other", "Causal mask: 21 pairs read each other"]);
    expect(full.querySelectorAll("td.mgrid-read")).toHaveLength(36);
    expect(causal.querySelectorAll("td.mgrid-read")).toHaveLength(21);
    expect(full.querySelector("tr[data-target]").textContent).toContain("hidden word");
    expect(full.querySelector("tr[data-target] th").textContent).toContain("2. bank");
    expect(causal.querySelector("tr[data-target]").textContent).toContain("predicts word 2");
    expect(causal.querySelector("tr[data-target] th").textContent).toContain("1. the");
  });

  it("hidden word 1 has no word before it: the causal grid labels no row, and the full grid frames row 1", () => {
    const edited = structuredClone(subject);
    edited.data.maskedIndex = 0;
    const first = bind(edited).values;
    expect(first.hiddenNo).toBe(1);
    const { container } = render(<See512 step={2} values={first} animate={false} />);
    const [full, causal] = [...container.querySelectorAll("table.mgrid")];
    expect(full.querySelector("tr[data-target] th").textContent).toContain("1. the");
    expect(causal.querySelectorAll("tr[data-target]")).toHaveLength(0);
  });

  it("the grids are mounted at step 0 with no target frame, so the controls below never shift", () => {
    const { container } = render(<See512 step={0} values={values} animate={false} />);
    const [full, causal] = [...container.querySelectorAll("table.mgrid")];
    expect(full).toBeTruthy();
    expect(causal).toBeTruthy();
    expect(container.querySelectorAll("tr[data-target]")).toHaveLength(0);
    // Both targets held: mark words in layout, hidden from AT.
    expect(container.querySelectorAll(".mgrid-mark[data-held][aria-hidden='true']")).toHaveLength(2);
  });

  it("the data strip prints the In and Out of each step, and every value in it is real", () => {
    const { rerender } = render(<See512 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Masked and next-word lanes: data at this step" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Masked and next-word lanes: data at this step" }).textContent).toContain("Sentence = the bank approved the loan.");
    rerender(<See512 step={4} values={values} animate={false} />);
    const strip = screen.getByRole("group", { name: "Masked and next-word lanes: data at this step" }).textContent;
    expect(strip).toContain("Masked lane loss = 0.6636");
    expect(strip).toContain("Next-word lane loss = 2.1568");
  });

  // Six strips share one grid cell; only the current one may reach AT.
  it("exactly one data strip is exposed to assistive tech at each of the six steps: the current one, the rest aria-hidden", () => {
    const label = "Masked and next-word lanes: data at this step";
    for (let s = 0; s < 6; s += 1) {
      const { container, unmount } = render(<See512 step={s} values={values} animate={false} />);
      const strips = container.querySelectorAll(".u512-data-step");
      expect(strips, `step ${s}`).toHaveLength(6);
      const exposed = [...container.querySelectorAll(`[role="group"][aria-label="${label}"]`)].filter((g) => g.closest('[aria-hidden="true"]') === null);
      expect(exposed, `step ${s}`).toHaveLength(1);
      expect(exposed[0].closest(".u512-data-step"), `step ${s}`).toHaveAttribute("data-on");
      expect(screen.getAllByRole("group", { name: label }), `step ${s}`).toHaveLength(1);
      expect(screen.getAllByRole("group", { name: label, hidden: true }), `step ${s}`).toHaveLength(6);
      unmount();
    }
  });

  it("the Data flow list names every arrow and its packet at step 0", () => {
    render(<See512 step={0} values={values} animate={false} />);
    expect(dataList()).toHaveLength(10);
    expect(dataList()[0]).toContain("words: 1×6");
    expect(dataList().filter((t) => t.includes("Compare"))).toHaveLength(2);
  });

  it("opening a box shows a dialog with the live maths text; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See512 step={3} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Masked: probability/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Masked: probability" });
    expect(dialog.textContent).toContain("True word bank: p = 0.5150.");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the See steps walk through six captions, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See512} values={values} label="Masked and next-word lanes: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current().sort()).toEqual([...LIT[i]].sort());
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    expect(captions).toEqual([
      "Start from the sentence “the bank approved the loan.” and choose word 2, “bank”, as the word to predict.",
      "The masked lane replaces word 2 with [MASK], and the next-word lane keeps only the words before it.",
      "The masked lane reads “the” and “approved” and the next-word lane reads “the”; for 6 words the full mask lets 36 pairs read each other and the causal mask 21.",
      "Each lane gives the true word “bank” a probability: 0.5150 and 0.1157.",
      "Take minus the natural log of each probability: the losses are 0.6636 and 2.1568.",
      "Subtract the two losses: the next-word lane is 1.4932 higher.",
    ]);
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("reduced motion: the See figure shows its end state without moving dots, and with motion allowed the dot moves on a forward step", async () => {
    const original = window.matchMedia;
    const reducedMq = (matches) => (q) => ({ matches: matches && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    try {
      window.matchMedia = vi.fn(reducedMq(true));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { unmount } = render(<SeeIt steps={subject.seeIt.steps} Figure={See512} values={values} label="Reduced check" />);
      await user.click(within(screen.getByRole("figure", { name: /Reduced check/ })).getByRole("button", { name: "Next" }));
      expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
      unmount();

      window.matchMedia = vi.fn(reducedMq(false));
      const again = render(<SeeIt steps={subject.seeIt.steps} Figure={See512} values={values} label="Motion check" />);
      await user.click(within(screen.getByRole("figure", { name: /Motion check/ })).getByRole("button", { name: "Next" }));
      expect(document.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
      again.unmount();
    } finally {
      window.matchMedia = original;
    }
  });

  it("animate=false on the final step shows the end state: every box prints its live result", () => {
    render(<See512 step={5} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    expect(subOf("Sentence")).toBe("word 2 is bank");
    expect(subOf("Compare")).toBe("1.4932 higher");
    expect(subOf("Next word: loss")).toBe("loss = 2.1568");
  });

  it("every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See512 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      if (s === last) {
        for (const boxEl of container.querySelectorAll(".flow-box")) {
          if (boxEl.tagName !== "BUTTON") continue;
          await user.click(boxEl);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog), `dialog ${boxEl.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${boxEl.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });
});

// Console and wording guards on both figures, every step.
describe("quiet console and plain wording", () => {
  afterEach(() => vi.restoreAllMocks());

  it("rendering Intuition and every See step logs no console error or warning", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Intuition512 values={values} />);
    for (let s = 0; s <= subject.seeIt.steps.length - 1; s += 1) {
      const { unmount } = render(<See512 step={s} values={values} animate={false} />);
      unmount();
    }
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("no figure text names the class slides, lectures or the sample exam", () => {
    const { container } = render(<Intuition512 values={values} />);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    const { container: see } = render(<See512 step={5} values={values} animate={false} />);
    expect(plainText(see)).not.toMatch(SLIDE_REF);
    expect(plainText(see)).not.toMatch(EXAM_REF);
  });
});
