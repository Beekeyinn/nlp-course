// 7.1.2 figures, real components: Intuition (span picker, guess toggles), See (eight-stage Flow in SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u7/text/u7-1-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-1-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition712 from "./u7-1-2-intuition.jsx";
import See712 from "./u7-1-2-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const radio = (group, i) => within(screen.getByRole("group", { name: group })).getAllByRole("radio")[i];
const spanGroup = "Pick the start and the end of an answer span";
const guessGroup = "Build a predicted answer and mark it against the gold answer";
const counts = () => Object.fromEntries([...document.querySelectorAll(".u712-data-step[data-on] .tmatch-counts > div, .u712 .tmatch-counts > div")].map((d) => [d.querySelector("dt").textContent, d.querySelector("dd").textContent]));

describe("Intuition: span picker", () => {
  it("starts on the best span 8849 metres and prints its sum 5.3 and the best flag", () => {
    render(<Intuition712 values={values} />);
    expect(document.querySelector(".u712-line").textContent).toContain("8849 metres");
    expect(document.querySelector(".u712-line").textContent).toContain("= 5.3");
    expect(document.querySelector(".u712-out").textContent).toBe("This is the best legal span.");
    expect(lives()[0]).toBe("Span 8849 metres: start 3.1 plus end 2.2 is 5.3. This is the best legal span.");
  });

  it("a start after the end prints not allowed and no sum", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    await user.click(radio(spanGroup, 5)); // start: high, 0
    expect(document.querySelector('.u712-out[data-state="no"]').textContent).toBe("Not allowed: the start high comes after the end metres.");
    expect(document.querySelector(".vbars")).toBeNull();
    expect(lives()[0]).toBe("Not allowed: the start high is after the end metres.");
  });

  it("a legal non-best span prints its sum and the best sum", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    const ends = within(screen.getByRole("group", { name: spanGroup })).getAllByRole("radio").slice(6);
    await user.click(ends[3]); // end: 8849
    expect(document.querySelector(".u712-line").textContent).toContain("= 3.6");
    expect(document.querySelector(".u712-out").textContent).toBe("The best legal sum is 5.3, for 8849 metres.");
  });

  it("the bar is drawn to the share of the best sum", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    expect(document.querySelector(".vbars-fill").style.transform).toBe("scaleX(1)");
    const ends = within(screen.getByRole("group", { name: spanGroup })).getAllByRole("radio").slice(6);
    await user.click(ends[3]);
    expect(Number(/scaleX\(([\d.]+)\)/.exec(document.querySelector(".vbars-fill").style.transform)[1])).toBeCloseTo(3.6 / 5.3, 4);
  });
});

describe("Intuition: guess toggles", () => {
  const box = (name) => screen.getByRole("checkbox", { name });

  it("starts on Everest: 1 shared word, precision 1, recall 0.5, F1 0.6667, exact match 0", () => {
    render(<Intuition712 values={values} />);
    expect(box("Everest")).toBeChecked();
    expect(counts()).toMatchObject({ "Shared words": "1", Precision: "1", Recall: "0.5000", F1: "0.6667", "Exact match": "0" });
    expect(screen.getAllByText("match", { exact: false }).length).toBeGreaterThan(0);
  });

  it("adding Mount gives the gold phrase: F1 1 and exact match 1", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    await user.click(box("Mount"));
    expect(counts()).toMatchObject({ "Shared words": "2", F1: "1", "Exact match": "1" });
    expect(lives()[1]).toContain("Prediction Mount Everest");
  });

  it("adding highest gives F1 0.8 but exact match 0; clearing every word prints an empty prediction and zeros", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    await user.click(box("Mount"));
    await user.click(box("highest"));
    expect(counts()).toMatchObject({ F1: "0.8000", "Exact match": "0" });
    await user.click(box("highest"));
    await user.click(box("Mount"));
    await user.click(box("Everest"));
    expect(counts()).toMatchObject({ "Shared words": "0", Precision: "0 (no words)", F1: "0", "Exact match": "0" });
    expect(screen.getByText("no tokens")).toBeInTheDocument();
  });
});

describe("See figure", () => {
  const STAGES = ["Read", "Start scores", "End scores", "Legal pairs", "Best span", "Normalise", "Overlap", "Score"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);

  it("draws the eight stages with a name on the flow", () => {
    render(<See712 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Question answering: scoring a span/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See712 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("score each token");
    rerender(<See712 step={4} values={values} animate={false} />);
    expect(subs()[1]).toBe("best 8849, 3.1");
    expect(subs()[2]).toBe("best metres, 2.2");
    expect(subs()[3]).toBe("21 of 36");
    expect(subs()[4]).toBe("8849 metres, 5.3");
    rerender(<See712 step={7} values={values} animate={false} />);
    expect(subs()[6]).toBe("1 shared");
    expect(subs()[7]).toBe("F1 0.6667, EM 0");
  });

  it("the token overlap appears from step 6 and the ratios only at step 7", () => {
    const { rerender } = render(<See712 step={5} values={values} animate={false} />);
    expect(document.querySelector(".u712-data-step[data-on] .tmatch")).toBeNull();
    rerender(<See712 step={6} values={values} animate={false} />);
    expect(counts()["Shared words"]).toBe("1");
    expect(counts().F1).toBeUndefined();
    rerender(<See712 step={7} values={values} animate={false} />);
    expect(counts().F1).toBe("0.6667");
    expect(counts()["Exact match"]).toBe("0");
  });

  it("the overlap sits inside the one-cell sizer, so the panel height does not change with the step", () => {
    const { container } = render(<See712 step={2} values={values} animate={false} />);
    const sizer = container.querySelector(".u712-data");
    expect(sizer.querySelector(".tmatch")).not.toBeNull();
    expect(container.querySelectorAll(".u712-see > .tmatch")).toHaveLength(0);
    expect(sizer.querySelectorAll(".u712-data-step")).toHaveLength(8);
  });

  it("two lane badges name the span and the separate guess", () => {
    render(<See712 step={0} values={values} animate={false} />);
    expect(screen.getByText("Choosing a span")).toBeInTheDocument();
    expect(screen.getByText("A separate guess")).toBeInTheDocument();
  });

  it("SeeIt walks the eight captions with the current box following", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See712} values={values} label="Question answering: step by step" />);
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      expect(document.querySelector(".seeit-caption").textContent).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      if (i < 7) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
  });
});

describe("printed numbers and names", () => {
  it("Intuition prints real numbers and plain names at the start and after each control", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition712 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const r of screen.getAllByRole("radio")) {
      await user.click(r);
      check(r.closest("label").textContent);
    }
    for (const c of screen.getAllByRole("checkbox")) {
      await user.click(c);
      check(c.closest("label").textContent);
    }
  });

  it("See prints real values at every step", () => {
    for (let s = 0; s < 8; s += 1) {
      const { container, unmount } = render(<See712 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });
});

// 7.1.2 has radio groups and checkboxes, no sliders or number boxes, so pointerAnnounceSuite and emptyDraftSuite do not apply.
describe("every control changes a printed value", () => {
  it("each span radio not already chosen moves the printed span line or its output", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    const snapshot = () => document.querySelector(".u712-line").textContent + "|" + document.querySelector(".u712-out").textContent;
    for (const r of screen.getAllByRole("radio")) {
      if (r.checked) continue;
      const before = snapshot();
      await user.click(r);
      expect(snapshot(), r.closest("label").textContent).not.toBe(before);
    }
  });

  it("each guess checkbox toggles a printed count", async () => {
    const user = userEvent.setup();
    render(<Intuition712 values={values} />);
    for (const c of screen.getAllByRole("checkbox")) {
      const before = JSON.stringify(counts());
      await user.click(c);
      expect(JSON.stringify(counts()), c.closest("label").textContent).not.toBe(before);
    }
  });
});

describe("See figure: every step and the idle Play", () => {
  const BOXES = ["Read", "Start scores", "End scores", "Legal pairs", "Best span", "Normalise", "Overlap", "Score"];
  // Arrows lit per step: the edges that reach the box just reached (Normalise lights none).
  const ARROWS = [0, 1, 1, 1, 1, 0, 1, 1];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("each of the eight steps marks its own box current and lights its arrows", () => {
    const { rerender } = render(<See712 step={0} values={values} animate={false} />);
    for (let step = 0; step < BOXES.length; step += 1) {
      rerender(<See712 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([BOXES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(ARROWS[step]);
    }
  });

  it("animate=false shows the end state at the last step: Score current, F1 and EM printed", () => {
    render(<See712 step={7} values={values} animate={false} />);
    expect(current()).toEqual(["Score"]);
    expect(document.querySelectorAll(".flow-box")[7].querySelector(".flow-sub").textContent).toBe("F1 0.6667, EM 0");
  });

  it("Play is idle on load: the step is 1 of 8, Play is offered, Pause is not", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See712} values={values} label="Question answering: idle on load" />);
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const intuition = render(<Intuition712 values={values} />);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(BLANK_TEXT);
    intuition.unmount();
    const see = render(<See712 step={7} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(BLANK_TEXT);
  });

  it("the Intuition figure has one span group of 12 radios (6 starts, 6 ends) and 4 guess checkboxes", () => {
    render(<Intuition712 values={values} />);
    expect(within(screen.getByRole("group", { name: spanGroup })).getAllByRole("radio")).toHaveLength(12);
    expect(screen.getAllByRole("checkbox")).toHaveLength(4);
  });
});
