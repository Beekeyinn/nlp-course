// 8.1.3 figures through real components: Intuition (word checkboxes, swap, TokenMatch with the LCS, ROUGE and BLEU bars) and See (LCS Matrix over ten steps; SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-1-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-1-3.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition813 from "./u8-1-3-intuition.jsx";
import See813 from "./u8-1-3-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const word = (i, w) => screen.getByRole("checkbox", { name: `Word ${i}: ${w}` });
const swap = () => screen.getByRole("checkbox", { name: "Swap cat and mat" });
const bars = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent);
// TokenMatch draws the first row on top: the reference, then the candidate beneath
const tokens = (role) => [...document.querySelector(`.tmatch-row[data-row="${role === "reference" ? "top" : "bottom"}"]`).querySelectorAll(".tmatch-text")].map((e) => e.textContent);

// The Intuition has checkboxes only (no sliders or number boxes), so pointerAnnounceSuite and emptyDraftSuite do not apply.
describe("Intuition: build a candidate", () => {
  it("is a labelled group with a fieldset of six word checkboxes and one swap checkbox, and no image", () => {
    const { container } = render(<Intuition813 values={values} />);
    expect(screen.getByRole("group", { name: "Build a candidate from the reference words and score it" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Candidate words to keep" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(7);
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getByText(/^Illustrative candidate\./)).toBeInTheDocument();
  });

  it("starts with sat off: five words kept, the others checked, swap unchecked", () => {
    render(<Intuition813 values={values} />);
    expect(word(3, "sat")).not.toBeChecked();
    for (const [i, w] of [[1, "the"], [2, "cat"], [4, "on"], [5, "the"], [6, "mat"]]) expect(word(i, w)).toBeChecked();
    expect(swap()).not.toBeChecked();
  });

  it("starts on the short candidate: recall 0.8333, precision 1, F1 0.9091, BLEU-2 0.709", () => {
    render(<Intuition813 values={values} />);
    expect(bars()).toEqual(["0.8333", "0.6", "0.8333", "1", "0.9091", "0.709"]);
    expect(tokens("candidate")).toEqual(["the", "cat", "on", "the", "mat"]);
    expect(tokens("reference")).toEqual(["the", "cat", "sat", "on", "the", "mat"]);
  });

  it("the live line speaks the candidate and all six scores once", () => {
    render(<Intuition813 values={values} />);
    expect(lives()).toEqual(["Candidate: the cat on the mat. ROUGE-1 recall 0.8333, ROUGE-2 recall 0.6, ROUGE-L recall 0.8333, precision 1, F1 0.9091. BLEU-2 0.709."]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("switching sat on gives the reference itself: every ROUGE bar and BLEU-2 read 1", async () => {
    const user = userEvent.setup();
    render(<Intuition813 values={values} />);
    await user.click(word(3, "sat"));
    expect(bars()).toEqual(["1", "1", "1", "1", "1", "1"]);
  });

  it("swapping cat and mat with sat on: ROUGE-1 recall stays 1, ROUGE-2 falls to 0.8, ROUGE-L to 0.6667", async () => {
    const user = userEvent.setup();
    render(<Intuition813 values={values} />);
    await user.click(word(3, "sat"));
    await user.click(swap());
    expect(swap()).toBeChecked();
    expect(bars().slice(0, 5)).toEqual(["1", "0.8", "0.6667", "0.6667", "0.6667"]);
    expect(tokens("candidate")).toEqual(["the", "mat", "sat", "on", "the", "cat"]);
  });

  it("the swap with sat still off reads the same BLEU-2 as without it (0.709), while the LCS falls to three words", async () => {
    const user = userEvent.setup();
    render(<Intuition813 values={values} />);
    await user.click(swap());
    expect(bars()[5]).toBe("0.709");
    expect(bars()[2]).toBe("0.5");
    expect(tokens("candidate")).toEqual(["the", "mat", "on", "the", "cat"]);
  });

  it("the swap relabels the word checkboxes in the swapped order", async () => {
    const user = userEvent.setup();
    render(<Intuition813 values={values} />);
    await user.click(swap());
    expect(word(2, "mat")).toBeInTheDocument();
    expect(word(6, "cat")).toBeInTheDocument();
  });

  it("a word keeps its on or off state when the swap moves it: cat off, then swap, leaves cat off and mat on", async () => {
    const user = userEvent.setup();
    render(<Intuition813 values={values} />);
    await user.click(word(2, "cat"));
    expect(tokens("candidate")).toEqual(["the", "on", "the", "mat"]);
    await user.click(swap());
    expect(word(2, "mat")).toBeChecked();
    expect(word(6, "cat")).not.toBeChecked();
    expect(tokens("candidate")).toEqual(["the", "mat", "on", "the"]);
    await user.click(swap());
    expect(word(2, "cat")).not.toBeChecked();
    expect(word(6, "mat")).toBeChecked();
  });

  it("the LCS words are linked and counted in the TokenMatch", () => {
    render(<Intuition813 values={values} />);
    expect(document.querySelectorAll('.tmatch-tok[data-state="match"]').length).toBe(10);
    expect(screen.getAllByText(/LCS words/).length).toBeGreaterThan(0);
  });

  it("an empty candidate does not crash: every bar is 0 and the live line says so", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition813 values={values} />);
    for (const [i, w] of [[1, "the"], [2, "cat"], [4, "on"], [5, "the"], [6, "mat"]]) await user.click(word(i, w));
    expect(bars()).toEqual(["0", "0", "0", "0", "0", "0"]);
    expect(lives()[0]).toBe("The candidate is empty: every score is 0.");
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
  });

  it("a keyboard Space press toggles a word", async () => {
    const user = userEvent.setup();
    render(<Intuition813 values={values} />);
    word(1, "the").focus();
    await user.keyboard(" ");
    expect(word(1, "the")).not.toBeChecked();
  });

  it("prints only real numbers in every state, with plain control and group names", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition813 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    await user.click(swap());
    check("swapped");
    await user.click(word(3, "sat"));
    check("sat on");
    for (const [i, w] of [[1, "the"], [2, "mat"], [4, "on"], [5, "the"], [6, "cat"], [3, "sat"]]) await user.click(word(i, w));
    check("empty");
  });
});

describe("See figure: the LCS table over ten steps", () => {
  const cells = () => [...document.querySelectorAll(".u813s-cell")];
  const text = (el) => el.firstChild.textContent;
  const grid = () => {
    const out = [];
    for (let i = 0; i < 7; i += 1) out.push(cells().slice(i * 6, i * 6 + 6).map(text));
    return out;
  };
  const on = () => [...document.querySelectorAll(".u813s-stat[data-on]")].map((s) => s.querySelector("dt").textContent);

  it("draws a 7 by 6 table with the reference down the side and the candidate across, under a caption", () => {
    render(<See813 step={0} values={values} />);
    expect(screen.getByRole("table", { name: /LCS table: reference words down the side/ })).toBeInTheDocument();
    expect(cells()).toHaveLength(42);
    expect([...document.querySelectorAll("thead th")].map((th) => th.textContent.replace(/\s+/g, " ").trim()).slice(1)).toEqual(["start", "the", "cat", "on", "the", "mat"]);
  });

  it("step 0 shows only the start row and column of zeros; unfilled cells are empty to a screen reader", () => {
    render(<See813 step={0} values={values} />);
    const g = grid();
    expect(g[0]).toEqual(["0", "0", "0", "0", "0", "0"]);
    for (let i = 1; i < 7; i += 1) expect(g[i][0]).toBe("0");
    expect(g[3].slice(1).every((x) => x.trim() === "")).toBe(true);
    expect(document.querySelectorAll(".u813s-cell .sr-only").length).toBe(30);
    expect(document.body.textContent).toContain("empty");
  });

  it("step k fills reference row k, and the new cell is the last of that row", () => {
    const { rerender } = render(<See813 step={0} values={values} />);
    for (let k = 1; k <= 6; k += 1) {
      rerender(<See813 step={k} values={values} />);
      expect(grid()[k], `row ${k}`).toEqual(values.lcs.table[k].map(String));
      const fresh = document.querySelectorAll(".u813s-cell[data-new]");
      expect(fresh).toHaveLength(1);
      expect(fresh[0]).toBe(cells()[k * 6 + 5]);
      expect(fresh[0].textContent).toContain("cell filled in this step");
      if (k < 6) expect(grid()[k + 1].slice(1).every((x) => x.trim() === "")).toBe(true);
    }
  });

  it("the traceback step marks the five path cells and says so in words; none before", () => {
    const { rerender } = render(<See813 step={6} values={values} />);
    expect(document.querySelectorAll(".u813s-cell[data-path]")).toHaveLength(0);
    rerender(<See813 step={7} values={values} />);
    const path = document.querySelectorAll(".u813s-cell[data-path]");
    expect(path.length).toBe(values.lcs.path.length);
    for (const p of path) expect(p.textContent).toContain("on the traceback path");
  });

  it("the values strip lays out all five items every step and exposes them as steps are reached", () => {
    const { rerender } = render(<See813 step={0} values={values} />);
    expect(document.querySelectorAll(".u813s-stat")).toHaveLength(5);
    expect(on()).toEqual([]);
    rerender(<See813 step={7} values={values} />);
    expect(on()).toEqual(["LCS length"]);
    rerender(<See813 step={8} values={values} />);
    expect(on()).toEqual(["LCS length", "ROUGE-L recall", "ROUGE-L precision", "ROUGE-L F1"]);
    rerender(<See813 step={9} values={values} />);
    expect(on()).toEqual(["LCS length", "ROUGE-L recall", "ROUGE-L precision", "ROUGE-L F1", "BLEU-2"]);
    const dd = [...document.querySelectorAll(".u813s-stat dd")].map((e) => e.textContent);
    expect(dd).toEqual(["5", "0.8333", "1", "0.9091", "0.7090"]);
  });

  it("an unreached stat is hidden from assistive tech", () => {
    render(<See813 step={3} values={values} />);
    for (const s of document.querySelectorAll(".u813s-stat")) expect(s.getAttribute("aria-hidden")).toBe("true");
  });

  it("the table always has the same cells, so its height never depends on the step", () => {
    const { rerender } = render(<See813 step={0} values={values} />);
    const before = cells().length;
    for (let k = 1; k < 10; k += 1) {
      rerender(<See813 step={k} values={values} />);
      expect(cells()).toHaveLength(before);
    }
  });

  it("a step past the end is held at the last and a negative step at the first", () => {
    const { rerender } = render(<See813 step={99} values={values} />);
    expect(on()).toHaveLength(5);
    rerender(<See813 step={-4} values={values} />);
    expect(on()).toHaveLength(0);
    expect(document.querySelectorAll(".u813s-cell[data-new]")).toHaveLength(0);
  });

  it("a legend line says what the box and the underline mean, so state is not carried by shading alone", () => {
    render(<See813 step={5} values={values} />);
    expect(screen.getByText(/Boxed number: the cell this step fills or reads\. Underlined, grey cells: the traceback path\./)).toBeInTheDocument();
  });

  it("SeeIt walks ten captions, each filled, from the setup to the BLEU contrast", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See813} values={values} label="ROUGE-L: step by step" />);
    const captions = [];
    for (let i = 0; i < 10; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 10`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 9) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toContain("6 rows and 5 columns");
    expect(captions[1]).toBe("Row 1, the: matches candidate word 1 and word 4, and the row ends at 1.");
    expect(captions[7]).toBe("Trace back from the last cell: the common words the cat on the mat give an LCS of 5.");
    expect(captions[9]).toContain("BLEU-2 on the same pair is 0.7090");
  });

  it("Back from the last step returns through the same captions", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See813} values={values} label="ROUGE-L: back and forth" />);
    const fig = within(screen.getByRole("figure", { name: /back and forth/ }));
    for (let i = 0; i < 9; i += 1) await user.click(fig.getByRole("button", { name: "Next" }));
    for (let i = 0; i < 9; i += 1) await user.click(fig.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 1 of 10")).toBeInTheDocument();
    expect(document.querySelectorAll(".u813s-stat[data-on]")).toHaveLength(0);
  });

  it("Play is idle on load: step 1 of 10, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See813} values={values} label="ROUGE-L: idle on load" />);
    expect(screen.getByText("Step 1 of 10")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, and no group name speaks maths", () => {
    const { container, rerender } = render(<See813 step={0} values={values} />);
    for (let step = 0; step < 10; step += 1) {
      rerender(<See813 step={step} values={values} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const a = render(<Intuition813 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(a.container)).not.toMatch(re);
    a.unmount();
    const b = render(<See813 step={9} values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(b.container)).not.toMatch(re);
  });
});
