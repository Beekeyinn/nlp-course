// 7.1.3 figures through their real components: Intuition (candidate-word checkboxes, TokenMatch overlaps, BP and BLEU-2) and See (StageFlow with Matrix and StepData, then SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u7/text/u7-1-3.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-1-3.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition713 from "./u7-1-3-intuition.jsx";
import See713 from "./u7-1-3-see.jsx";

const { values } = bind(subject);
const BP_SHORT = Math.exp(1 - 5 / 3); // "I love Nepal" against the five-word reference
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const out = () => document.querySelector(".u713-out").textContent;
const line = () => document.querySelector(".u713-line").textContent;
const word = (name) => screen.getByRole("checkbox", { name });

describe("Intuition: candidate-word checkboxes", () => {
  it("is a labelled group with one checkbox per candidate word, all on at the start", () => {
    render(<Intuition713 values={values} />);
    expect(screen.getByRole("group", { name: "Keep or drop candidate words and score the translation" })).toBeInTheDocument();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes.map((b) => b.closest("label").textContent)).toEqual(["I", "love", "Nepal", "a", "lot"]);
    for (const b of boxes) expect(b).toBeChecked();
  });

  it("starts on the worked pair: 5 of 5 words, P1 3/5 = 0.6, P2 2/4 = 0.5, BP 1, BLEU-2 0.5477", () => {
    render(<Intuition713 values={values} />);
    expect(out()).toBe("BLEU-2 = 0.5477");
    expect(line()).toContain("Candidate length 5, reference length 5, brevity penalty 1.");
    expect(screen.getAllByText("3/5 = 0.6").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2/4 = 0.5").length).toBeGreaterThan(0);
    expect(lives()[0]).toBe("Candidate has 5 of 5 words. P1 3/5 = 0.6. P2 2/4 = 0.5. Brevity penalty 1. BLEU-2 0.5477.");
  });

  it("dropping a and lot leaves I love Nepal: 3 of 5 words, the brevity penalty alone scores it", async () => {
    const user = userEvent.setup();
    render(<Intuition713 values={values} />);
    await user.click(word("a"));
    await user.click(word("lot"));
    expect(word("a")).not.toBeChecked();
    expect(out()).toBe(`BLEU-2 = ${BP_SHORT.toFixed(4)}`);
    expect(out()).toBe("BLEU-2 = 0.5134");
    expect(line()).toContain("Candidate length 3, reference length 5, brevity penalty 0.5134.");
    expect(lives()[0]).toBe("Candidate has 3 of 5 words. P1 3/3 = 1. P2 2/2 = 1. Brevity penalty 0.5134. BLEU-2 0.5134.");
  });

  it("clearing every word does not crash: zero length, zero score, and the live region says so", async () => {
    const user = userEvent.setup();
    render(<Intuition713 values={values} />);
    for (const name of ["I", "love", "Nepal", "a", "lot"]) await user.click(word(name));
    expect(out()).toBe("BLEU-2 = 0");
    expect(line()).toContain("Candidate length 0");
    expect(lives()[0]).toContain("Candidate has 0 of 5 words.");
  });

  it("the word-pair row shows the clipped pairs as matches, and the counts are printed", () => {
    render(<Intuition713 values={values} />);
    expect(screen.getAllByText(/Clipped matches/).length).toBeGreaterThan(0);
    expect(document.querySelectorAll(".tmatch").length).toBe(2);
  });

  it("the figure prints only real numbers and every control name is plain", () => {
    const { container } = render(<Intuition713 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(badNames(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    for (const g of screen.queryAllByRole("group")) expect(g).toHaveAccessibleName(PLAIN_NAME);
  });
});

describe("See figure: encoder, decoder loop, clipped matches, BLEU-2", () => {
  it("draws the StageFlow under its accessible name, with four stages and the decoder loop", () => {
    const { container } = render(<See713 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Machine translation: encoder, decoder loop with cross-attention, then BLEU-2" })).toBeInTheDocument();
    expect(container.querySelectorAll(".flow-box")).toHaveLength(4);
  });

  it("the decoder steps write each target word with its illustrative weights, one row per word so far", () => {
    const { rerender } = render(<See713 step={1} values={values} animate={false} />);
    expect(document.body.textContent).toContain("writes J'aime");
    expect(document.body.textContent).toContain("[0.4621, 0.4621, 0.0379, 0.0379]");
    rerender(<See713 step={3} values={values} animate={false} />);
    expect(document.body.textContent).toContain("writes automatique");
    const shown = () => document.querySelectorAll(".u713s-panel[data-on] .u713s-stack > :not(.u713s-sizer) tbody tr");
    expect(shown()).toHaveLength(3);
    expect(document.querySelector(".u713s-panel[data-on] table")?.textContent).toContain("0.8463");
    rerender(<See713 step={1} values={values} animate={false} />);
    expect(shown()).toHaveLength(1);
  });

  it("the data strip keeps one height: all four panels stay mounted, one on, and a hidden copy sizes the weight rows", () => {
    const { rerender } = render(<See713 step={0} values={values} animate={false} />);
    for (let step = 0; step < 6; step += 1) {
      rerender(<See713 step={step} values={values} animate={false} />);
      expect(document.querySelectorAll(".u713s-panel"), `step ${step}`).toHaveLength(4);
      expect(document.querySelectorAll(".u713s-panel[data-on]"), `step ${step}`).toHaveLength(1);
      expect(document.querySelectorAll('.u713s-panel:not([data-on])[aria-hidden="true"]'), `step ${step}`).toHaveLength(3);
    }
    expect(document.querySelectorAll('.u713s-sizer[aria-hidden="true"] tbody tr')).toHaveLength(3);
  });

  it("each step marks its own box current and lights one arrow; the loop edge is named and lit on the decoder repeats", () => {
    const BOX = ["Encoder", "Decoder", "Decoder", "Decoder", "Clip matches", "BLEU-2"];
    const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
    const { rerender } = render(<See713 step={0} values={values} animate={false} />);
    expect(document.body.textContent).toContain("from Decoder back to Decoder: 0 words so far");
    for (let step = 0; step < BOX.length; step += 1) {
      rerender(<See713 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([BOX[step]]);
      expect(document.querySelectorAll(".flow-edge[data-active]").length, `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
    rerender(<See713 step={2} values={values} animate={false} />);
    expect(document.body.textContent).toContain("from Decoder back to Decoder: 1 word so far");
    rerender(<See713 step={3} values={values} animate={false} />);
    expect(document.body.textContent).toContain("from Decoder back to Decoder: 2 words so far");
  });

  it("the decoder box keeps one height for every word, so the layout and the controls below never move", () => {
    const heights = [];
    const { rerender } = render(<See713 step={0} values={values} animate={false} />);
    for (let step = 0; step < 6; step += 1) {
      rerender(<See713 step={step} values={values} animate={false} />);
      const box = [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label")?.textContent === "Decoder");
      heights.push(box.closest(".react-flow__node")?.style.height || box.style.height);
    }
    expect(heights[0]).toMatch(/px$/);
    expect(new Set(heights).size).toBe(1);
  });

  it("the arrow into the scoring boxes names a separate English pair, not the French output", () => {
    render(<See713 step={4} values={values} animate={false} />);
    expect(document.body.textContent).toContain("Decoder to Clip matches: a separate English pair");
  });

  it("the clip step prints the matches as fractions with their decimals", () => {
    render(<See713 step={4} values={values} animate={false} />);
    expect(document.body.textContent).toContain("3/5 = 0.6");
    expect(document.body.textContent).toContain("2/4 = 0.5");
  });

  it("the BLEU step prints the brevity penalty, the geometric mean and BLEU-2", () => {
    render(<See713 step={5} values={values} animate={false} />);
    const body = document.body.textContent;
    expect(body).toContain("BP 1");
    expect(body).toContain("BLEU-2 0.5477");
    // The geometric-mean line sits in the box dialog, closed on load; StepData shows the inputs and outputs.
    expect(body).toContain("P1 = 0.6000");
    expect(body).toContain("P2 = 0.5000");
    expect(body).toContain("BP = 1");
  });

  it("the See-it walks six captions with the live values on each step, and Play is idle on load", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See713} values={values} label="Machine translation: step by step" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(20);
    }
    expect(captions[0]).toContain("I love machine learning");
    expect(captions[1]).toContain("J'aime");
    expect(captions[4]).toContain("3 of 5 words and 2 of 4 word pairs");
    expect(captions[5]).toContain("BLEU-2 = 0.5477");
  });

  it("every See-it step prints only real numbers and every control name is plain", () => {
    for (let s = 0; s < subject.seeIt.steps.length; s += 1) {
      const { container, unmount } = render(<See713 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(badNames(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
  });
});
