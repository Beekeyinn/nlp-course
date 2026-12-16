// 6.1.3 figures through their real components: Intuition (vote token bars, two sliders with number boxes, majority table, live region) and See (StageFlow of one chain then the vote, StepData per step).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u6-1-3.js";
import { subject } from "../../../../js/units/u6/text/u6-1-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { fmt } from "../../../../js/ui/format.js";
import Intuition613 from "./u6-1-3-intuition.jsx";
import See613 from "./u6-1-3-see.jsx";

const { values } = bind(subject);

// Closed form, written out here: chance that a strict majority of n chains is right.
const choose = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return r;
};
const majority = (p, n) => {
  let sum = 0;
  for (let k = Math.floor(n / 2) + 1; k <= n; k += 1) sum += choose(n, k) * p ** k * (1 - p) ** (n - k);
  return sum;
};

const slider = (name) => screen.getByRole("slider", { name });
const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const pSlider = () => slider("Chance one chain is right");
const nSlider = () => slider("Number of chains");
const pBox = () => box("Chance one chain is right");
const nBox = () => box("Number of chains");
const result = () => document.querySelector(".u613-result").textContent;
const tableRows = () => [...document.querySelectorAll(".u613-table tbody tr")].map((tr) => [tr.querySelector("th").textContent, tr.querySelector("td").textContent]);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const alerts = () => screen.queryAllByRole("alert").map((el) => el.textContent);

const START_LIVE = "Chance one chain is right 0.6. 5 chains. The majority is right with chance 0.6826.";

describe("Intuition figure: vote and majority chance", () => {
  it("the figure is a labelled group, not an image", () => {
    const { container } = render(<Intuition613 values={values} />);
    expect(screen.getByRole("group", { name: "Votes and the chance the majority is right" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it("the vote on the five chains: token bars print each answer with its share and mark the winner as chosen", () => {
    render(<Intuition613 values={values} />);
    const bars = document.querySelector("table.tbars");
    expect(bars.querySelector("caption").textContent).toBe("Share of the 5 chains behind each answer");
    const rows = [...bars.querySelectorAll("tbody tr")].map((tr) => tr.textContent);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain("114");
    expect(rows[0]).toContain("chosen");
    expect(rows[1]).toContain("126");
    expect(rows[2]).toContain("112");
  });

  it("the sliders start on the worked example: chance 0.6 for one chain and 5 chains", () => {
    render(<Intuition613 values={values} />);
    expect(pSlider()).toHaveValue("0.6");
    expect(nSlider()).toHaveValue("5");
    expect(pBox()).toHaveValue(0.6);
    expect(nBox()).toHaveValue(5);
  });

  it("the result line prints the majority chance 0.6826 for five chains against 0.6 for one chain alone", () => {
    render(<Intuition613 values={values} />);
    expect(result()).toBe(`Chance the majority is right: ${fmt(majority(0.6, 5))} with 5 chains, against 0.6 for one chain alone.`);
    expect(result()).toContain("0.6826");
  });

  it("the majority table lists one, three, five, seven and nine chains, each with its closed-form chance, and marks the selected count", () => {
    render(<Intuition613 values={values} />);
    const rows = tableRows();
    expect(rows.map(([c]) => c.replace(/ \(selected\)$/, ""))).toEqual(["1", "3", "5", "7", "9"]);
    expect(rows.map(([, v]) => v)).toEqual([1, 3, 5, 7, 9].map((c) => fmt(majority(0.6, c))));
    expect(rows.map(([, v]) => v)).toEqual(["0.6000", "0.6480", "0.6826", "0.7102", "0.7334"]);
    expect(rows[2][0]).toBe("5 (selected)");
    expect(document.querySelector("tr[data-on]").textContent).toContain("5 (selected)");
  });

  it("the live region speaks the start state once, with the rounded chance", () => {
    render(<Intuition613 values={values} />);
    expect(liveText()).toBe(START_LIVE);
  });

  it("moving the chance slider to 0.8 updates the result, the table caption, the table and the live text", () => {
    render(<Intuition613 values={values} />);
    fireEvent.change(pSlider(), { target: { value: "0.8" } });
    expect(result()).toContain(fmt(majority(0.8, 5)));
    expect(result()).toContain("0.9421");
    expect(document.querySelector(".u613-table caption").textContent).toBe("Chance the majority is right, at 0.8 per chain");
    expect(tableRows()[0][1]).toBe(fmt(0.8));
    expect(liveText()).toBe("Chance one chain is right 0.8. 5 chains. The majority is right with chance 0.9421.");
  });

  it("typing 7 into the chains number box updates the chance to the seven-chain value", async () => {
    const user = userEvent.setup();
    render(<Intuition613 values={values} />);
    await user.clear(nBox());
    await user.type(nBox(), "7");
    expect(nSlider()).toHaveValue("7");
    expect(result()).toContain(`${fmt(majority(0.6, 7))} with 7 chains`);
    expect(document.querySelector("tr[data-on]").textContent).toContain("7 (selected)");
  });

  it("typing an even count (4) alerts that only an odd whole number works, and keeps the last good values", async () => {
    const user = userEvent.setup();
    render(<Intuition613 values={values} />);
    const before = result();
    await user.clear(nBox());
    await user.type(nBox(), "4");
    expect(nBox()).toHaveAttribute("aria-invalid", "true");
    expect(alerts().join(" ")).toMatch(/an odd whole number from 1 to 9/);
    expect(result()).toBe(before);
  });

  it("a count outside 1 to 9 alerts too; the slider keeps the last good value, here 1 typed before the 11", async () => {
    const user = userEvent.setup();
    render(<Intuition613 values={values} />);
    await user.clear(nBox());
    await user.type(nBox(), "1");
    expect(nSlider()).toHaveValue("1");
    await user.type(nBox(), "1");
    expect(alerts().join(" ")).toMatch(/odd whole number/);
    expect(nSlider()).toHaveValue("1");
  });

  it("the table row for the selected count follows the count slider, and the printed chance tracks it", () => {
    render(<Intuition613 values={values} />);
    fireEvent.change(nSlider(), { target: { value: "9" } });
    expect(document.querySelector("tr[data-on]").textContent).toContain("9 (selected)");
    expect(result()).toContain(fmt(majority(0.6, 9)));
    expect(liveText()).toBe("Chance one chain is right 0.6. 9 chains. The majority is right with chance 0.7334.");
  });

  it("the hint carries the two conditions for a vote to help: one chain right more often than not, and independent chains", () => {
    render(<Intuition613 values={values} />);
    expect(document.querySelector(".u613-hint").textContent).toMatch(/more often than not/);
    expect(document.querySelector(".u613-hint").textContent).toMatch(/independently|err independently/);
  });

  it("the figure keeps a single live region for the whole figure", () => {
    render(<Intuition613 values={values} />);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });
});

pointerAnnounceSuite(() => render(<Intuition613 values={values} />));
emptyDraftSuite(() => render(<Intuition613 values={values} />));

describe("See figure: one chain, then the vote", () => {
  const LABELS = ["Question", "Step 1: total", "Step 2: subtract", "Final answer", "Sample 5 chains", "Count votes", "Majority answer"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const dataOn = () => [...document.querySelectorAll(".u613-data-step[data-on]")];
  const FLOW = () => screen.getByRole("group", { name: "One reasoning chain, then a vote over several chains" });

  it("draws seven stages in order under the flow's accessible name", () => {
    render(<See613 step={0} values={values} animate={false} />);
    expect(FLOW()).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(document.querySelectorAll(".flow-box")).toHaveLength(7);
  });

  it("marks the current box with aria-current=step and lights the arrows into it, step by step", () => {
    // Active edges per step: the chain's arrows; step 4 also lights the repeat loop back to the question.
    const expected = [
      { box: "Question", edges: 0 },
      { box: "Step 1: total", edges: 1 },
      { box: "Step 2: subtract", edges: 1 },
      { box: "Final answer", edges: 1 },
      { box: "Sample 5 chains", edges: 2 },
      { box: "Count votes", edges: 1 },
      { box: "Majority answer", edges: 1 },
    ];
    const { rerender } = render(<See613 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See613 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([expected[step].box]);
      expect(activeEdges(), `step ${step} edges`).toBe(expected[step].edges);
    }
  });

  it("the card with the step's data is the only one shown: it names the values carried at each step", () => {
    const { rerender } = render(<See613 step={0} values={values} animate={false} />);
    const want = [
      "Batches = 7",
      "Total = 126",
      "Usable = 114",
      "Final answer = 114 samples",
      "Answers = 114, 114, 126, 114, 112",
      "Tally = 114 × 3, 126 × 1, 112 × 1",
      "Majority answer = 114",
    ];
    for (let step = 0; step < 7; step += 1) {
      rerender(<See613 step={step} values={values} animate={false} />);
      const on = dataOn();
      expect(on, `step ${step}`).toHaveLength(1);
      expect(on[0].textContent, `step ${step}`).toContain(want[step]);
    }
    rerender(<See613 step={6} values={values} animate={false} />);
    expect(dataOn()[0].textContent).toContain("Chance the majority is right = 0.6826");
  });

  it("each box's dialog shows its own maths with the bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See613 step={6} values={values} animate={false} />);
    const want = {
      "Step 1: total": ["7 × 18 = 126", "Carried to step 2: 126."],
      "Step 2: subtract": ["126 − 12 = 114"],
      "Final answer": ["Final answer: 114 samples."],
      "Sample 5 chains": ["The same question gives 5 chains that end with 114, 114, 126, 114, 112."],
      "Count votes": ["Tally: 114 × 3, 126 × 1, 112 × 1."],
      "Majority answer": ["114 has 3 of 5 votes: share 0.6.", "At chance 0.6 per chain, the majority is right with chance 0.6826."],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("SeeIt walks seven captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See613} values={values} label="One reasoning chain: step by step" />);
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
    expect(captions[0]).toContain("7 batches of 18 samples, and 12 fail quality control.");
    expect(captions[2]).toContain("126 − 12 = 114");
    expect(captions[4]).toContain("114, 114, 126, 114, 112");
    expect(captions[6]).toContain("114 wins with 3 of 5 votes;");
    expect(captions[6]).toContain("0.6826");
  });

  it("animate=false shows the end state: the last box is current and the last arrow lit", () => {
    render(<See613 step={6} values={values} animate={false} />);
    expect(current()).toEqual(["Majority answer"]);
    expect(activeEdges()).toBe(1);
    expect(dataOn()[0].textContent).toContain("Majority answer");
  });

  it("numberProblems is clean at every step, and no control or group name speaks maths", () => {
    const { container, rerender } = render(<See613 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See613 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${step}`).not.toMatch(SLIDE_REF);
      expect(plainText(container), `step ${step}`).not.toMatch(EXAM_REF);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});

describe("Figure text: no leaked placeholders, slide words or TeX", () => {
  it("the Intuition and See figures print no slide, exam or placeholder text", () => {
    const { container } = render(<Intuition613 values={values} />);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    expect(plainText(container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
