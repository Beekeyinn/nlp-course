// 6.2.3 figures through their real components: Intuition (K and total radios, coverage meters, ranked chunk list, live region) and See (RankList stepped by show columns and totals, through SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { numberProblems, badNames, BLANK_TEXT, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u6-2-3.js";
import { subject } from "../../../../js/units/u6/text/u6-2-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition623 from "./u6-2-3-intuition.jsx";
import See623 from "./u6-2-3-see.jsx";

const { values } = bind(subject);

// Closed forms written here: recall and precision at K on the worked list, relevant at ranks 1 and 3 of 5.
const REL = [1, 0, 1, 0, 0];
const TOTAL = 2;
const EXISTS_MORE = 4;
const foundAt = (K) => REL.slice(0, K).reduce((a, b) => a + b, 0);

const meter = (label) => [...document.querySelectorAll(".u623-meter")].find((m) => m.querySelector(".u623-mlabel").textContent === label);
const meterText = (label) => meter(label).querySelector(".u623-val").textContent;
const chunks = () => [...document.querySelectorAll(".u623-chunk")];
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
// K radios and total radios share labels 2 and 4, so each query stays inside its own fieldset.
const kRadio = (K) => within(screen.getByRole("group", { name: "K, the top chunks counted" })).getByRole("radio", { name: String(K) });
const totalRadio = (n) => within(screen.getByRole("group", { name: "Relevant chunks that exist" })).getByRole("radio", { name: String(n) });

describe("Intuition figure: K and the relevant-chunk total", () => {
  it("the figure is a labelled group, not an image", () => {
    const { container } = render(<Intuition623 values={values} />);
    expect(screen.getByRole("group", { name: "Recall and precision at K" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it("the K radios run from 1 to 5 and start on the worked K = 5; the total radios offer 2 and 4", () => {
    render(<Intuition623 values={values} />);
    for (const K of [1, 2, 3, 4, 5]) expect(kRadio(K), `K ${K}`).toBeInTheDocument();
    expect(kRadio(5)).toBeChecked();
    expect(totalRadio(2)).toBeChecked();
    expect(totalRadio(4)).not.toBeChecked();
  });

  it("the start state prints recall 1 (2 of 2), precision 0.4000 (2 of 5) and hit rate 1", () => {
    render(<Intuition623 values={values} />);
    expect(meterText("Recall")).toBe("1 (2 of 2)");
    expect(meterText("Precision")).toBe("0.4000 (2 of 5)");
    expect(meterText("Hit rate")).toBe("1");
  });

  it("the live region speaks the start state once, with the same values", () => {
    render(<Intuition623 values={values} />);
    expect(liveText()).toBe("Top 5: 2 relevant, 2 exist. Recall 1, precision 0.4000, hit rate 1.");
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("choosing K = 3 moves precision to 0.6667 (2 of 3) and keeps recall at 1; the live text follows", async () => {
    const user = userEvent.setup();
    render(<Intuition623 values={values} />);
    await user.click(kRadio(3));
    expect(kRadio(3)).toBeChecked();
    expect(meterText("Recall")).toBe(`1 (${foundAt(3)} of ${TOTAL})`);
    expect(meterText("Precision")).toBe("0.6667 (2 of 3)");
    expect(liveText()).toBe("Top 3: 2 relevant, 2 exist. Recall 1, precision 0.6667, hit rate 1.");
  });

  it("choosing K = 1 drops recall to 0.5000 (1 of 2) and precision to 1; only the first chunk is marked in K", async () => {
    const user = userEvent.setup();
    render(<Intuition623 values={values} />);
    await user.click(kRadio(1));
    expect(meterText("Recall")).toBe("0.5000 (1 of 2)");
    expect(meterText("Precision")).toBe("1 (1 of 1)");
    const inK = chunks().map((li) => li.hasAttribute("data-in"));
    expect(inK).toEqual([true, false, false, false, false]);
    expect(chunks()[1].textContent).toContain("beyond K");
  });

  it("the chunk list marks relevant chunks with data-rel: chunks 3 and 8, at list positions 1 and 3", () => {
    render(<Intuition623 values={values} />);
    expect(chunks().map((li) => li.hasAttribute("data-rel"))).toEqual([true, false, true, false, false]);
    expect(chunks()[0].textContent).toContain("Chunk 3");
    expect(chunks()[2].textContent).toContain("Chunk 8");
    expect(chunks()[2].textContent).toContain("relevant");
  });

  it("choosing 4 relevant chunks that exist gives coverage recall 0.5000 (2 of 4) at K = 5 and leaves hit rate 1", async () => {
    const user = userEvent.setup();
    render(<Intuition623 values={values} />);
    await user.click(totalRadio(4));
    expect(totalRadio(4)).toBeChecked();
    expect(meterText("Recall")).toBe(`0.5000 (${foundAt(5)} of ${EXISTS_MORE})`);
    expect(meterText("Hit rate")).toBe("1");
    expect(liveText()).toContain("Recall 0.5000");
  });

  it("the hint carries the rule that recall divides by what exists and precision by K", () => {
    const { container } = render(<Intuition623 values={values} />);
    expect(container.querySelector(".u623-hint").textContent).toMatch(/Recall divides by what exists, precision by K/);
  });

  it("every printed value is a number or a labelled share: numberProblems is clean at every K", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition623 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    for (const K of [1, 2, 3, 4, 5]) {
      await user.click(kRadio(K));
      expect(numberProblems(container), `K ${K}`).toEqual([]);
      expect(plainText(container), `K ${K}`).not.toMatch(BLANK_TEXT);
    }
  });

  it("no control or group name speaks maths, and the figure prints no slide, exam or placeholder text", () => {
    const { container } = render(<Intuition623 values={values} />);
    expect(badNames(container)).toEqual([]);
    for (const g of screen.queryAllByRole("group")) expect(g).toHaveAccessibleName(PLAIN_NAME);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    expect(plainText(container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});

describe("See figure: graded ranking, stage by stage", () => {
  const columnHeads = () => [...document.querySelectorAll(".rlist thead th")].map((th) => th.textContent);
  const caption = () => document.querySelector(".rlist caption").textContent;
  const totals = () => [...document.querySelectorAll(".u623-total")].map((p) => p.textContent);
  const cells = (cls) => [...document.querySelectorAll(`.rlist td.${cls}`)].map((td) => td.textContent);
  const ids = () => cells("rlist-id");

  it("step 0 shows gain only, with the ranked results caption and no totals", () => {
    render(<See623 step={0} values={values} />);
    expect(caption()).toBe("Ranked results with grades");
    expect(columnHeads()).toEqual(["Rank", "Result", "Score", "Relevance", "Position", "Gain"]);
    expect(cells("rlist-gain")).toEqual(["7", "0", "3", "1"]);
    expect(totals()).toEqual([]);
  });

  it("step 1 adds the discount column and step 2 adds the term column; the discounts are 1, 1.5850, 2 and 2.3219", () => {
    const { rerender } = render(<See623 step={1} values={values} />);
    expect(columnHeads()).toContain("Discount");
    expect(columnHeads()).not.toContain("Term");
    expect(cells("rlist-discount")).toEqual(["1", "1.5850", "2", "2.3219"]);
    rerender(<See623 step={2} values={values} />);
    expect(columnHeads()).toContain("Term");
    expect(cells("rlist-term")).toEqual(["7", "0", "1.5000", "0.4307"]);
  });

  it("step 3 prints DCG@4 = 8.9307 under the table", () => {
    render(<See623 step={3} values={values} />);
    expect(totals()).toEqual(["DCG@4 = 8.9307"]);
  });

  it("step 4 switches to the same chunks sorted best grade first, with all three columns", () => {
    render(<See623 step={4} values={values} />);
    expect(caption()).toBe("Same chunks, best grade first");
    expect(ids()).toEqual(["Chunk A", "Chunk C", "Chunk D", "Chunk B"]);
    expect(cells("rlist-term")).toEqual(["7", "1.8928", "0.5000", "0"]);
    expect(totals()).toEqual([]);
  });

  it("step 5 prints IDCG@4 = 9.3928", () => {
    render(<See623 step={5} values={values} />);
    expect(totals()).toEqual(["IDCG@4 = 9.3928"]);
  });

  it("step 6 prints nDCG@4 = 8.9307 / 9.3928 = 0.9508 and keeps the ideal rows", () => {
    render(<See623 step={6} values={values} />);
    expect(totals()).toEqual(["IDCG@4 = 9.3928", "nDCG@4 = 8.9307 / 9.3928 = 0.9508"]);
    expect(caption()).toBe("Same chunks, best grade first");
  });

  it("the step is clamped: below 0 shows step 0 and above 6 shows step 6", () => {
    const { container, rerender } = render(<See623 step={-3} values={values} />);
    const zero = container.innerHTML;
    rerender(<See623 step={0} values={values} />);
    expect(zero).toBe(container.innerHTML);
    rerender(<See623 step={60} values={values} />);
    const last = container.innerHTML;
    rerender(<See623 step={6} values={values} />);
    expect(last).toBe(container.innerHTML);
  });

  it("numberProblems is clean at every step, and the printed cells are plain numbers", () => {
    const { container, rerender } = render(<See623 step={0} values={values} />);
    for (let step = 0; step <= 6; step += 1) {
      rerender(<See623 step={step} values={values} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
    }
  });

  it("no group name speaks maths and the figure prints no slide, exam or placeholder text", () => {
    const { container } = render(<See623 step={6} values={values} />);
    expect(badNames(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    expect(plainText(container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});

describe("SeeIt around the See figure: seven captions, all filled", () => {
  it("walks seven captions, each filled with numbers, and the figure follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See623} values={values} label="Graded ranking: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(20);
    }
    expect(captions[0]).toContain("7, 0, 3, 1");
    expect(captions[3]).toContain("DCG@4 = 8.9307");
    expect(captions[5]).toContain("9.3928");
    expect(captions[6]).toContain("0.9508");
  });
});
