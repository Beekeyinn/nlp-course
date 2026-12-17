// 9.2.1 figures through their real components: Intuition (claim checkboxes, TallyList, two sliders, bars, live line) and See (eight-stage StageFlow, then the panels and SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-2-1.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-2-1.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition921 from "./u9-2-1-intuition.jsx";
import See921 from "./u9-2-1-see.jsx";

const { values } = bind(subject);

const live = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const claimBox = (i) => screen.getByRole("checkbox", { name: `Claim ${i} supported` });
const retrieval = () => screen.getByRole("slider", { name: "Retrieval right" });
const generation = () => screen.getByRole("slider", { name: "Faithful given a good passage" });
const verdicts = () => [...document.querySelectorAll(".tally-word")].map((el) => el.textContent);
const tally = (cls) => document.querySelector(`.tally-${cls}`).textContent;
const line = () => document.querySelector(".u921-line").textContent;
const out = () => document.querySelector(".u921-out").textContent;
const barTexts = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const barMarks = () => [...document.querySelectorAll(".vbars-visual .vbars-chip")].map((el) => el.textContent);

const START_LIVE = ["Retrieval 0.9, generation 0.95, faithful answer 0.855.", "Claims supported: 4 of 5. Faithfulness 0.8, hallucination rate 0.2."];

describe("Intuition: claims and stages", () => {
  it("is a labelled group, not an image, with five checkboxes, two sliders and two number boxes", () => {
    const { container } = render(<Intuition921 values={values} />);
    expect(screen.getByRole("group", { name: "Judge the claims of an answer, then multiply two pipeline stages" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("checkbox")).toHaveLength(5);
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(2);
  });

  it("starts on the worked example: claims 1 to 4 ticked, 4 of 5, faithfulness 0.8, rate 0.2", () => {
    render(<Intuition921 values={values} />);
    for (const i of [1, 2, 3, 4]) expect(claimBox(i)).toBeChecked();
    expect(claimBox(5)).not.toBeChecked();
    expect(verdicts()).toEqual(["Supported", "Supported", "Supported", "Supported", "Not supported"]);
    expect(tally("hit")).toBe("4");
    expect(tally("total")).toBe("5");
    expect(tally("ratio")).toBe("0.8");
    expect(line()).toBe("Hallucination rate: 0.2");
  });

  it("each checkbox is described by the claim it judges", () => {
    render(<Intuition921 values={values} />);
    values.claims.forEach((text, i) => expect(claimBox(i + 1)).toHaveAccessibleDescription(text));
  });

  it("the verdict word and border style agree: four solid items, one dashed", () => {
    render(<Intuition921 values={values} />);
    const styles = [...document.querySelectorAll(".tally-item")].map((el) => el.getAttribute("data-style"));
    expect(styles).toEqual(["solid", "solid", "solid", "solid", "dashed"]);
  });

  it("ticking claim 5 gives 5 of 5, faithfulness 1 and rate 0; unticking claim 1 and 2 gives 2 of 5", async () => {
    const user = userEvent.setup();
    render(<Intuition921 values={values} />);
    await user.click(claimBox(5));
    expect(tally("hit")).toBe("5");
    expect(tally("ratio")).toBe("1");
    expect(line()).toBe("Hallucination rate: 0");
    await user.click(claimBox(1));
    await user.click(claimBox(2));
    expect(tally("hit")).toBe("3");
    expect(tally("ratio")).toBe("0.6");
    expect(line()).toBe("Hallucination rate: 0.4");
    await user.click(claimBox(3));
    expect(tally("ratio")).toBe("0.4");
    expect(live()[1]).toContain("Claims supported: 2 of 5. Faithfulness 0.4, hallucination rate 0.6.");
  });

  it("with every claim unticked the faithfulness is 0 and the rate is 1", async () => {
    const user = userEvent.setup();
    render(<Intuition921 values={values} />);
    for (const i of [1, 2, 3, 4]) await user.click(claimBox(i));
    expect(tally("hit")).toBe("0");
    expect(tally("ratio")).toBe("0");
    expect(line()).toBe("Hallucination rate: 1");
  });

  it("the sliders start at 0.9 and 0.95, steps of 0.05 from 0.5 to 1", () => {
    render(<Intuition921 values={values} />);
    expect(retrieval()).toHaveValue("0.9");
    expect(generation()).toHaveValue("0.95");
    expect(retrieval()).toHaveAttribute("min", "0.5");
    expect(retrieval()).toHaveAttribute("max", "1");
    expect(retrieval()).toHaveAttribute("step", "0.05");
  });

  it("three bars start at 0.9, 0.95 and 0.855, the weaker stage marked by the word 'weaker'", () => {
    render(<Intuition921 values={values} />);
    expect(barTexts()).toEqual(["0.9", "0.95", "0.855"]);
    expect(barMarks()).toEqual(["weaker"]);
    expect(out()).toBe("Retrieval is the weaker stage. The faithful answer is lower than either.");
  });

  it("moving retrieval to 0.5 moves the product to 0.475 and keeps retrieval weaker", () => {
    render(<Intuition921 values={values} />);
    fireEvent.change(retrieval(), { target: { value: "0.5" } });
    expect(barTexts()).toEqual(["0.5", "0.95", "0.475"]);
    expect(live()[0]).toContain("Retrieval 0.5, generation 0.95, faithful answer 0.475.");
  });

  it("moving generation below retrieval flips the weaker mark to generation", () => {
    render(<Intuition921 values={values} />);
    fireEvent.change(generation(), { target: { value: "0.6" } });
    expect(barTexts()).toEqual(["0.9", "0.6", "0.54"]);
    expect(out()).toMatch(/^Generation is the weaker stage\./);
    expect(document.querySelector(".vbars-visual .vbars-row[data-mark] .vbars-label").textContent).toContain("Faithful given a good passage");
  });

  it("equal stages say so and mark neither", () => {
    render(<Intuition921 values={values} />);
    fireEvent.change(generation(), { target: { value: "0.9" } });
    expect(barTexts()).toEqual(["0.9", "0.9", "0.81"]);
    expect(barMarks()).toEqual([]);
    expect(out()).toMatch(/^The two stages are equally reliable\./);
  });

  it("a perfect second stage makes the product equal the weaker stage, not lower", () => {
    render(<Intuition921 values={values} />);
    fireEvent.change(generation(), { target: { value: "1" } });
    expect(barTexts()).toEqual(["0.9", "1", "0.9"]);
    expect(out()).toMatch(/equals the weaker stage\.$/);
  });

  it("typing 0.75 in the retrieval box moves the product; a value off the 0.05 steps is refused", async () => {
    const user = userEvent.setup();
    render(<Intuition921 values={values} />);
    const box = screen.getByRole("spinbutton", { name: "Retrieval right as a number" });
    await user.clear(box);
    await user.type(box, "0.75");
    expect(retrieval()).toHaveValue("0.75");
    expect(barTexts()[2]).toBe("0.7125");
    await user.clear(box);
    await user.type(box, "0.73");
    expect(screen.getAllByRole("alert").some((a) => a.textContent.trim() !== "")).toBe(true);
    expect(retrieval()).toHaveValue("0.7"); // the last valid prefix, "0.7", stays
  });

  it("two live regions speak the start state once each: the three stage numbers, then the claims", () => {
    render(<Intuition921 values={values} />);
    expect(live()).toEqual(START_LIVE);
  });

  it("every control changes a printed value", async () => {
    const user = userEvent.setup();
    render(<Intuition921 values={values} />);
    const before = document.body.textContent;
    await user.click(claimBox(5));
    const afterClaim = document.body.textContent;
    expect(afterClaim).not.toBe(before);
    fireEvent.change(retrieval(), { target: { value: "0.7" } });
    const afterRetrieval = document.body.textContent;
    expect(afterRetrieval).not.toBe(afterClaim);
    fireEvent.change(generation(), { target: { value: "0.7" } });
    expect(document.body.textContent).not.toBe(afterRetrieval);
  });

  it("prints the illustrative mark", () => {
    render(<Intuition921 values={values} />);
    expect(screen.getByText("The claims and the stage reliabilities are illustrative.")).toBeInTheDocument();
  });
});

pointerAnnounceSuite(() => render(<Intuition921 values={values} />));
emptyDraftSuite(() => render(<Intuition921 values={values} />));

describe("See figure: eight stages, one current box, the step's values in a dialog", () => {
  const LABELS = ["Question", "Retrieve", "Augment", "Generate", "Claims", "Check", "Score", "Pipeline"];
  const FLOW_NAME = "One generated answer checked claim by claim, eight stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const shown = () => [...document.querySelectorAll(".u921-panel")].filter((p) => p.getAttribute("aria-hidden") !== "true");

  it("draws eight stages in order under the flow's accessible name", () => {
    render(<See921 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("at each step the matching box is current", () => {
    const { rerender } = render(<See921 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See921 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See921 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("find a passage");
    rerender(<See921 step={7} values={values} animate={false} />);
    expect(subs()).toEqual(["about the Lakeside Library", "3 sentences", "38 words", "27 words", "5 claims", "4 of 5 supported", "0.8, rate 0.2", "0.855"]);
  });

  it("each box's dialog shows its own values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See921 step={7} values={values} animate={false} />);
    const want = {
      Question: ["Question: Tell me about the Lakeside Library."],
      Retrieve: ["1: The Lakeside Library opened in 1958.", "3: It is open every day."],
      Augment: ["Words in the prompt: 38"],
      Generate: ["Words in the answer: 27"],
      Claims: ["Claim 1: The library opened in 1958.", "Claim 5: A famous poet gave the opening speech."],
      Check: ["Claim 1: supported", "Claim 5: not supported"],
      Score: ["4 / 5 = 0.8", "1 - 0.8 = 0.2"],
      Pipeline: ["0.9 × 0.95 = 0.855", "Illustrative stage reliabilities."],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: (n) => n.startsWith(`${name} `) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("one panel is exposed at every step and all five stay in the DOM, so the height never changes", () => {
    const { rerender } = render(<See921 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See921 step={step} values={values} animate={false} />);
      expect(document.querySelectorAll(".u921-panel"), `step ${step}`).toHaveLength(5);
      expect(shown(), `step ${step}`).toHaveLength(1);
    }
  });

  it("the text rows appear step by step: question, then passage, prompt and answer", () => {
    const { rerender } = render(<See921 step={0} values={values} animate={false} />);
    const rows = () => [...document.querySelectorAll(".u9r-row")].filter((r) => r.getAttribute("aria-hidden") !== "true").map((r) => r.querySelector(".u9r-id").textContent);
    expect(rows()).toEqual(["Question"]);
    rerender(<See921 step={1} values={values} animate={false} />);
    expect(rows()).toEqual(["Question", "Passage"]);
    rerender(<See921 step={3} values={values} animate={false} />);
    expect(rows()).toEqual(["Question", "Passage", "Prompt", "Answer"]);
  });

  it("the check panel marks claim 5 as extrinsic, in words; the score panel adds faithfulness and the rate", () => {
    const { rerender } = render(<See921 step={5} values={values} animate={false} />);
    const panel = () => shown()[0];
    const words = [...panel().querySelectorAll(".tally-word")].map((el) => el.textContent);
    expect(words).toEqual(["Supported", "Supported", "Supported", "Supported", "Not supported"]);
    expect(panel().textContent).toContain("The passage does not mention it.");
    rerender(<See921 step={6} values={values} animate={false} />);
    expect(panel().querySelector(".tally-ratio").textContent).toBe("0.8");
    expect(panel().querySelector(".u921-line").textContent).toBe("Hallucination rate: 0.2");
  });

  it("the pipeline panel prints 0.9, 0.95 and 0.855 with the weaker stage marked", () => {
    render(<See921 step={7} values={values} animate={false} />);
    const panel = shown()[0];
    expect([...panel.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent)).toEqual(["0.9", "0.95", "0.855"]);
    expect([...panel.querySelectorAll(".vbars-chip")].map((el) => el.textContent)).toEqual(["weaker"]);
  });

  it("SeeIt walks eight captions filled with numbers, and the step counter follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See921} values={values} label="Hallucination: step by step" />);
    const captions = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(20);
    }
    expect(captions[0]).toBe("Ask the question about the Lakeside Library: the worked example starts here.");
    expect(captions[2]).toBe("Add the passage to the prompt, which now has 38 words.");
    expect(captions[5]).toBe("Check each claim against the passage: 4 of 5 are supported.");
    expect(captions[6]).toBe("Faithfulness is 4 / 5 = 0.8, so the hallucination rate is 0.2.");
    expect(captions[7]).toBe("Zoom out to the whole pipeline: 0.9 × 0.95 = 0.855, lower than either stage.");
  });

  it("Play is idle on load: Play is offered and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See921} values={values} label="Hallucination: idle on load" />);
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, with plain control names", () => {
    const { container, rerender } = render(<See921 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See921 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("prints the illustrative mark", () => {
    render(<See921 step={0} values={values} animate={false} />);
    expect(screen.getByText("The question, passage and claims are an illustrative example.")).toBeInTheDocument();
  });
});

describe("Figure text: no leaked placeholders, source words or exam words", () => {
  it("the Intuition and See figures print none", () => {
    const intuition = render(<Intuition921 values={values} />);
    expect(numberProblems(intuition.container)).toEqual([]);
    for (const text of [plainText(intuition.container)]) {
      expect(text).not.toMatch(SLIDE_REF);
      expect(text).not.toMatch(EXAM_REF);
      expect(text).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    }
    intuition.unmount();
    const see = render(<See921 step={7} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
