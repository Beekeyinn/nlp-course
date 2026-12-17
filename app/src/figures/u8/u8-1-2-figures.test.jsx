// 8.1.2 figures through real components: Intuition (two sliders, two bar sets, live line) and See (7-stage flow with lists, TokenMatch, bars, StepData; SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-1-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-1-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition812 from "./u8-1-2-intuition.jsx";
import See812 from "./u8-1-2-see.jsx";

const { values } = bind(subject);
const bp = (c, r) => (c >= r ? 1 : Math.exp(1 - r / c));
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const copiesBox = () => screen.getByRole("spinbutton", { name: "Copies as a number" });
const lenBox = () => screen.getByRole("spinbutton", { name: "Candidate length as a number" });
const set = (el, v) => fireEvent.change(el, { target: { value: String(v) } });
const bars = (i) => [...document.querySelectorAll(".vbars")[i].querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent);

describe("Intuition: copies and candidate length", () => {
  it("is a labelled group with two labelled parts, two sliders and no image", () => {
    const { container } = render(<Intuition812 values={values} />);
    expect(screen.getByRole("group", { name: "Clipping and the brevity penalty" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Copies of one word" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Candidate length" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(copiesBox()).toHaveValue(6);
    expect(lenBox()).toHaveValue(4);
  });

  it("starts on six copies and four words: naive 6/6 = 1, clipped 2/6 = 0.3333; P1 1, P2 2/3, BP 0.7788, BLEU-2 0.6359", () => {
    render(<Intuition812 values={values} />);
    expect(bars(0)).toEqual(["6/6 = 1", "2/6 = 0.3333"]);
    expect(bars(1)).toEqual(["4/4 = 1", "2/3 = 0.6667", "0.7788", "0.6359"]);
  });

  it("each slider has its own live line, and each speaks once", () => {
    render(<Intuition812 values={values} />);
    expect(lives()).toEqual(["6 copies of the: naive precision 1, clipped precision 0.3333.", "Candidate length 4: BP 0.7788, BLEU-2 0.6359."]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(2);
  });

  it("the candidate line prints the copies and the reference", () => {
    render(<Intuition812 values={values} />);
    expect(screen.getByText("the the the the the the", { selector: "code" })).toBeInTheDocument();
    expect(screen.getByText("the cat is on the mat", { selector: "code" })).toBeInTheDocument();
  });

  it("two copies are not clipped (2/2 = 1); one copy reads 1 copy, 1 word", () => {
    render(<Intuition812 values={values} />);
    set(copiesBox(), 2);
    expect(bars(0)).toEqual(["2/2 = 1", "2/2 = 1"]);
    set(copiesBox(), 1);
    expect(bars(0)).toEqual(["1/1 = 1", "1/1 = 1"]);
    expect(lives()[0]).toContain("1 copy of the");
    expect(document.querySelector(".u812-line").textContent).toContain("(1 word)");
  });

  it("eight copies clip to 2/8 = 0.25 while naive stays 1", () => {
    render(<Intuition812 values={values} />);
    set(copiesBox(), 8);
    expect(bars(0)).toEqual(["8/8 = 1", "2/8 = 0.25"]);
  });

  it("three words give BP 0.5134 and BLEU-2 0.363; the other slider is untouched", () => {
    render(<Intuition812 values={values} />);
    set(lenBox(), 3);
    expect(bars(1)).toEqual(["3/3 = 1", "1/2 = 0.5", "0.5134", "0.363"]);
    expect(bars(0)).toEqual(["6/6 = 1", "2/6 = 0.3333"]);
    expect(lives()[1]).toContain("Candidate length 3: BP 0.5134, BLEU-2 0.363.");
    expect(lives()[0]).toBe("6 copies of the: naive precision 1, clipped precision 0.3333.");
  });

  it("one word has no word pairs: P2 prints 0 with its reason, BP exp(1 - 5) and BLEU-2 0", () => {
    const { container } = render(<Intuition812 values={values} />);
    set(lenBox(), 1);
    expect(bars(1)[1]).toBe("0 (no word pairs)");
    expect(bars(1)[3]).toBe("0");
    expect(bars(1)[2]).toBe(String(+bp(1, 5).toFixed(4)));
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
  });

  it("each slider runs to its own end: copies to 8 and length to the worked candidate's four words", () => {
    render(<Intuition812 values={values} />);
    const [copies, length] = screen.getAllByRole("slider");
    expect([copies.max, length.max]).toEqual(["8", "4"]);
    set(lenBox(), 2);
    set(lenBox(), 4);
    expect(bars(1)[0]).toBe("4/4 = 1");
  });

  it("a value outside a slider's range is refused with an alert and the readout stays", () => {
    render(<Intuition812 values={values} />);
    set(lenBox(), 9);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(bars(1)[0]).toBe("4/4 = 1");
  });

  it("Shift with an arrow moves a slider by 2", async () => {
    const user = userEvent.setup();
    render(<Intuition812 values={values} />);
    screen.getAllByRole("slider")[0].focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(bars(0)[0]).toBe("8/8 = 1");
  });

  it("every printed value is real at every copies and length setting; control and group names are plain", () => {
    const { container } = render(<Intuition812 values={values} />);
    for (let k = 1; k <= 8; k += 1) {
      set(copiesBox(), k);
      set(lenBox(), Math.min(k, 4));
      expect(numberProblems(container), `k=${k}`).toEqual([]);
      expect(plainText(container)).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l).not.toMatch(BLANK_TEXT);
      expect(badNames(container)).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

// One live region per slider, so the suite reads and watches them all.
pointerAnnounceSuite(() => render(<Intuition812 values={values} />), { every: true });
emptyDraftSuite(() => render(<Intuition812 values={values} />));

describe("See figure: seven stages", () => {
  const STAGES = ["Tokenise", "N-grams", "Clip", "Precision", "Geometric mean", "Brevity penalty", "BLEU-2"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const panelOn = () => [...document.querySelectorAll(".u812-panel")].findIndex((p) => p.hasAttribute("data-on"));
  const panel = () => document.querySelectorAll(".u812-panel")[panelOn()];

  it("draws the seven stages in order under the flow's accessible name", () => {
    render(<See812 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "BLEU-2 of the worked pair, seven stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See812 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See812 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(document.querySelectorAll(".flow-edge[data-active]").length, `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("one panel is on per step and the others are aria-hidden; all seven share one grid cell", () => {
    const { rerender } = render(<See812 step={0} values={values} animate={false} />);
    const cells = [...document.querySelectorAll(".u812-panel")];
    expect(cells).toHaveLength(7);
    expect(new Set(cells.map((c) => c.parentElement)).size).toBe(1);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See812 step={step} values={values} animate={false} />);
      expect(panelOn()).toBe(step);
      expect([...document.querySelectorAll(".u812-panel")].filter((p) => p.getAttribute("aria-hidden") === null)).toHaveLength(1);
    }
  });

  it("step 0 lists the words with c 4 and r 5; step 1 lists 4 unigrams and 3 bigrams", () => {
    const { rerender } = render(<See812 step={0} values={values} animate={false} />);
    const items = () => [...panel().querySelectorAll(".u812-item")].map((li) => li.textContent);
    expect(items()).toEqual(["Candidate (|cand| = 4)I love beautiful Nepal", "Reference (r = 5)I really love beautiful Nepal"]);
    rerender(<See812 step={1} values={values} animate={false} />);
    expect(items()).toEqual(["Unigrams (4)I, love, beautiful, Nepal", "Bigrams (3)I love, love beautiful, beautiful Nepal"]);
  });

  it("the clip step shows two overlaps with their match counts and no ratio; the precision step adds 4/4 = 1 and 2/3 = 0.6667", () => {
    const { rerender } = render(<See812 step={2} values={values} animate={false} />);
    expect(panel().querySelectorAll(".tmatch").length).toBeGreaterThan(0);
    expect(panel().textContent).not.toContain("= 0.6667");
    rerender(<See812 step={3} values={values} animate={false} />);
    expect(panel().textContent).toContain("4/4 = 1");
    expect(panel().textContent).toContain("2/3 = 0.6667");
  });

  it("the mean step shows P1, P2 and their geometric mean below the plain mean", () => {
    render(<See812 step={4} values={values} animate={false} />);
    expect([...panel().querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent)).toEqual(["1", "0.6667", "0.8165"]);
  });

  it("the brevity step prints c, r and BP; the last step prints BP, the mean and BLEU-2", () => {
    const { rerender } = render(<See812 step={5} values={values} animate={false} />);
    expect(panel().textContent).toContain("0.7788");
    expect(panel().textContent).toContain("4");
    expect(panel().textContent).toContain("5");
    rerender(<See812 step={6} values={values} animate={false} />);
    expect(panel().textContent).toContain("0.8165");
    expect(panel().textContent).toContain("0.6359");
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See812 step={0} values={values} animate={false} />);
    const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
    expect(subs()[0]).toBe("|cand| 4, r 5");
    expect(subs()[3]).toBe("divide");
    rerender(<See812 step={3} values={values} animate={false} />);
    expect(subs()[3]).toBe("1, 0.6667");
    rerender(<See812 step={6} values={values} animate={false} />);
    expect(subs()[6]).toBe("0.6359");
  });

  it("a box with values opens its dialog: Brevity penalty shows c, r and the exponent", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See812 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Brevity penalty\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Brevity penalty" });
    expect(dialog.textContent).toContain("|cand| = 4, r = 5");
    expect(dialog.textContent).toContain("BP = e^(1 - 5/4) = 0.7788");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("SeeIt walks seven captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See812} values={values} label="BLEU-2: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Lower-case and cut both sentences into words: |cand| = 4 and r = 5.");
    expect(captions[6]).toBe("Multiply the two parts: BLEU-2 = 0.7788 × 0.8165 = 0.6359.");
  });

  it("Play is idle on load: step 1 of 7, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See812} values={values} label="BLEU-2: idle on load" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("a step past the end is held at the last panel and a negative step at the first", () => {
    const { rerender } = render(<See812 step={40} values={values} animate={false} />);
    expect(panelOn()).toBe(6);
    rerender(<See812 step={-1} values={values} animate={false} />);
    expect(panelOn()).toBe(0);
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See812 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See812 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const a = render(<Intuition812 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(a.container)).not.toMatch(re);
    a.unmount();
    const b = render(<See812 step={6} values={values} animate={false} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(b.container)).not.toMatch(re);
  });
});
