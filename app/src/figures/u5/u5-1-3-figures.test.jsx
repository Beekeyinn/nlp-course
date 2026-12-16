// 5.1.3 figures through their real components: Intuition (route radios, classes slider, bars, readout, live region) and See (nine-step Flow with the decision walk). Props are bind() output, as SubjectView and SeeIt pass them.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { BLANK_TEXT, NUMBER, PLAIN_NAME, numberProblems } from "../../test/figure-numbers.js";
import { bind } from "../../subjects/u5-1-3.js";
import { subject } from "../../../../js/units/u5/text/u5-1-3.js";
import { fill } from "../../../../js/shared/fill.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import Intuition513 from "./u5-1-3-intuition.jsx";
import See513 from "./u5-1-3-see.jsx";

const { values } = bind(subject);
const LABEL = "Three transfer routes on one checkpoint, then a decision walk";

const radio = (name) => screen.getByRole("radio", { name });
const slider = () => screen.getByRole("slider", { name: "Classes in the new task" });
const number = () => screen.getByRole("spinbutton", { name: "Number of classes as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readout = (c) => Object.fromEntries([...c.querySelectorAll(".u513-read .u513-row")].map((r) => [r.querySelector("dt").textContent, r.querySelector("dd").textContent]));
// Count is the text before the share span; share is the span (its sr-only tail included).
const barCount = (el) => el.firstChild.textContent;
const barVals = (c) => [...c.querySelectorAll(".u513-bar .u513-val")].map(barCount);
const barShares = (c) => [...c.querySelectorAll(".u513-bar .u513-share")].map((n) => n.textContent);
const barWidths = (c) => [...c.querySelectorAll(".u513-fill")].map((r) => Number(r.getAttribute("width")));
const printed = (c) => `${JSON.stringify(readout(c))} ${barVals(c).join(" ")} ${barShares(c).join(" ")}`;

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: controls and printed outputs", () => {
  it("renders with the bound values and no console errors", () => {
    render(<Intuition513 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("starts on feature extraction at 3 classes: 2307 trained, 0.0021 percent, 108,375,552 counted but not trained, head 2307", () => {
    const { container } = render(<Intuition513 values={values} />);
    expect(radio("Feature extraction")).toBeChecked();
    expect(slider()).toHaveValue("3");
    expect(number()).toHaveValue(3);
    expect(readout(container)).toEqual({
      "Parameters trained": "2307",
      "Share of the checkpoint": "0.0021%",
      "Counted parameters, present but not trained": "108,375,552",
      "New head for 3 classes": "2307",
    });
    expect(container.querySelector(".u513-note")).toBeNull();
  });

  it("bars: one per route, each printing its count and its share; widths on one log scale from 1 to 1e9", () => {
    const { container } = render(<Intuition513 values={values} />);
    expect(barVals(container)).toEqual(["2307", "294,912", "108,375,552"]);
    expect(barShares(container)).toEqual(["0.0021% of the checkpoint", "0.2721% of the checkpoint", "100% of the checkpoint"]);
    const expectW = (n) => (100 * Math.log10(n)) / 9;
    const [w0, w1, w2] = barWidths(container);
    expect(w0).toBeCloseTo(expectW(2307), 6);
    expect(w1).toBeCloseTo(expectW(294912), 6);
    expect(w2).toBeCloseTo(expectW(108375552), 6);
    expect(w0 < w1 && w1 < w2).toBe(true);
    expect(screen.getByRole("list", { name: "Parameters trained, one bar per route" })).toBeInTheDocument();
  });

  it("the scale note says the bars are not in proportion and names the share under each count", () => {
    const { container } = render(<Intuition513 values={values} />);
    expect(container.querySelector(".u513-scale").textContent).toBe(
      "Bar lengths are on one log scale, not in proportion. The percentage under each count is its share of the checkpoint.",
    );
  });

  it("the selected route is marked by outline, bold name and a sr-only cue, not by colour alone", () => {
    const { container } = render(<Intuition513 values={values} />);
    const selected = container.querySelectorAll(".u513-bar[data-selected]");
    expect(selected).toHaveLength(1);
    expect(selected[0].querySelector(".u513-key").textContent).toBe("Feature extraction (selected route)");
  });

  it("choosing LoRA adapters: 294,912 trained, 0.2721%, counted but not trained 108,375,552, and the note says the head is left out", () => {
    const { container } = render(<Intuition513 values={values} />);
    fireEvent.click(radio("LoRA adapters"));
    expect(readout(container)).toEqual({
      "Parameters trained": "294,912",
      "Share of the checkpoint": "0.2721%",
      "Counted parameters, present but not trained": "108,375,552",
      "New head for 3 classes": "2307",
    });
    expect(container.querySelector(".u513-note").textContent).toBe("This route's count leaves out the new head, which a real run trains as well.");
    expect(container.querySelector(".u513-bar[data-selected] .u513-key").textContent).toContain("LoRA adapters (selected route)");
  });

  it("choosing full fine-tuning: all 108,375,552 trained, 100%, counted but not trained 0", () => {
    const { container } = render(<Intuition513 values={values} />);
    fireEvent.click(radio("Full fine-tuning"));
    expect(readout(container)).toMatchObject({
      "Parameters trained": "108,375,552",
      "Share of the checkpoint": "100%",
      "Counted parameters, present but not trained": "0",
    });
    expect(container.querySelector(".u513-note")).not.toBeNull();
  });

  it("typing 5 classes moves the slider and the new head to 3845 (768 x 5 + 5)", () => {
    const { container } = render(<Intuition513 values={values} />);
    fireEvent.change(number(), { target: { value: "5" } });
    expect(slider()).toHaveValue("5");
    expect(readout(container)).toMatchObject({ "New head for 5 classes": "3845", "Parameters trained": "3845", "Share of the checkpoint": "0.0035%" });
  });

  it("the slider moves the head count too", () => {
    const { container } = render(<Intuition513 values={values} />);
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(number()).toHaveValue(10);
    expect(readout(container)["New head for 10 classes"]).toBe("7690");
  });

  it("every control changes at least one printed value", () => {
    const { container } = render(<Intuition513 values={values} />);
    let before = printed(container);
    fireEvent.click(radio("LoRA adapters"));
    expect(printed(container)).not.toBe(before);
    before = printed(container);
    fireEvent.change(number(), { target: { value: "7" } });
    expect(printed(container)).not.toBe(before);
    before = printed(container);
    fireEvent.change(slider(), { target: { value: "4" } });
    expect(printed(container)).not.toBe(before);
  });

  it("Shift plus arrow moves by 4 and clamps at 20 and 2; plain arrows are left to the browser", () => {
    render(<Intuition513 values={values} />);
    fireEvent.keyDown(slider(), { key: "ArrowRight", shiftKey: true });
    expect(number()).toHaveValue(7);
    for (let i = 0; i < 5; i++) fireEvent.keyDown(slider(), { key: "ArrowRight", shiftKey: true });
    expect(number()).toHaveValue(20);
    for (let i = 0; i < 6; i++) fireEvent.keyDown(slider(), { key: "ArrowLeft", shiftKey: true });
    expect(number()).toHaveValue(2);
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(number()).toHaveValue(2);
  });

  it("the hint names the Shift step of 4 and the slider and box bounds are 2 to 20", () => {
    const { container } = render(<Intuition513 values={values} />);
    expect(container.querySelector(".u513-hint").textContent).toContain("moves by 4");
    expect(slider()).toHaveAttribute("min", "2");
    expect(slider()).toHaveAttribute("max", "20");
    expect(number()).toHaveAttribute("min", "2");
    expect(number()).toHaveAttribute("max", "20");
  });

  it("invalid entry: role=alert with aria-invalid and the last good value kept; a whole-number rule rejects 2.5", () => {
    render(<Intuition513 values={values} />);
    fireEvent.change(number(), { target: { value: "25" } });
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 2 to 20. The figure keeps the last good value.");
    expect(slider()).toHaveValue("3");
    fireEvent.change(number(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(number(), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition513 values={values} />);
    for (const el of [slider(), number(), radio("Feature extraction"), radio("LoRA adapters"), radio("Full fine-tuning")]) {
      expect(el).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("bar graphics are aria-hidden SVG; the readout dd values and each bar count are real numbers", () => {
    const { container } = render(<Intuition513 values={values} />);
    container.querySelectorAll(".u513-svg").forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
    expect(numberProblems(container, { numeric: ".u513-read dd" })).toEqual([]);
    for (const el of container.querySelectorAll(".u513-bar .u513-val")) expect(barCount(el)).toMatch(NUMBER);
  });

  it("live region speaks the route, classes, count, share and counted-but-untrained line on typing", () => {
    render(<Intuition513 values={values} />);
    fireEvent.change(number(), { target: { value: "5" } });
    expect(liveText()).toBe(
      "Feature extraction, 5 classes. Trains 3845 of the 108,375,552 counted parameters, 0.0035 percent. Counted parameters present but not trained: 108,375,552. The new head for 5 classes holds 3845.",
    );
  });

  it("live region on a LoRA route says the head is left out of the count", () => {
    render(<Intuition513 values={values} />);
    fireEvent.click(radio("LoRA adapters"));
    expect(liveText()).toBe(
      "LoRA adapters, 3 classes. Trains 294,912 of the 108,375,552 counted parameters, 0.2721 percent. Counted parameters present but not trained: 108,375,552. The new head for 3 classes holds 2307, which this count leaves out.",
    );
  });
});

emptyDraftSuite(() => render(<Intuition513 values={values} />));
pointerAnnounceSuite(() => render(<Intuition513 values={values} />));

describe("See figure: nine steps, the decision walk and the printed numbers", () => {
  const steps = subject.seeIt.steps;
  const render9 = (step, v = values, animate = false) => render(<See513 step={step} values={v} animate={animate} />);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((n) => n.textContent);
  const labels = () => [...document.querySelectorAll(".flow-box .flow-label")].map((n) => n.textContent);
  const stripItems = () => [...screen.getByRole("group", { name: /data at this step/ }).querySelectorAll("dd")].map((d) => d.textContent);
  const edgeList = () => [...document.querySelectorAll('ul[aria-label="Data flow"] li')].map((li) => li.textContent);
  const box = (c, id) => c.querySelector(`.flow-box[data-node="${id}"]`);
  const cellsOf = (c, id) => [...box(c, id).querySelectorAll(".flow-cell")].map((el) => el.textContent);
  const subOf = (c, id) => box(c, id).querySelector(".flow-sub").textContent;
  const dialogFor = async (btn) => {
    fireEvent.click(btn);
    return screen.findByRole("dialog");
  };

  const BOX_LABELS = ["BERT-base checkpoint", "Feature extraction", "LoRA adapters", "Full fine-tuning", "Share trained", "Scenario", "Question 1", "Question 2", "Route picked"];
  // Boxes marked aria-current at each step (node ids named by their label), and how many arrows light.
  const ACTIVE = [["BERT-base checkpoint"], ["Feature extraction"], ["LoRA adapters"], ["Full fine-tuning"], ["Share trained"], ["Scenario"], ["Question 1"], ["Question 2"], ["Route picked"]];
  const LIT_EDGES = [0, 1, 1, 1, 3, 1, 1, 1, 1];

  // Data strip per step, as the In and Out dd items read.
  const STRIP = [
    ["Layers = 12", "Width = 768", "Parameters counted = 108,375,552", "Published, about = 110 million"],
    ["Checkpoint, frozen = 108,375,552", "Width = 768", "Classes = 3", "Head: width × classes + classes = 768 × 3 + 3 = 2307"],
    ["Checkpoint, frozen = 108,375,552", "Rank = 8", "Matrices per layer = 2", "Layers = 12", "Adapter parameters, one matrix = 12,288", "Adapter parameters trained = 294,912"],
    ["Checkpoint = 108,375,552", "Frozen = 0", "Trained = 108,375,552"],
    [
      "Feature extraction trained = 2307",
      "LoRA trained = 294,912",
      "Full fine-tuning trained = 108,375,552",
      "Feature extraction share = 0.0021 percent",
      "LoRA share = 0.2721 percent",
      "Full fine-tuning share = 100 percent",
    ],
    ["Resources = limited", "Memory = tight", "Task variants = many"],
    ["Resources = limited", "Question 1 = no"],
    ["Memory = tight", "Task variants = many", "Question 2 = yes"],
    ["Question 1 = no", "Question 2 = yes", "Route picked = LoRA", "Parameters trained = 294,912", "Share of the checkpoint = 0.2721 percent"],
  ];

  // Literal captions, one per step, as the reader sees them (not filled from the text module).
  const CAPTIONS = [
    "The BERT-base checkpoint has 108,375,552 counted parameters in 12 layers of width 768, and all three routes start from it.",
    "Feature extraction trains only a new head of 2307, which is 768 × 3 weights plus 3 biases, while the 108,375,552 counted parameters of the model are present but frozen.",
    "LoRA trains 294,912: rank 8 adapters on the query and value matrices of each of 12 layers, while the 108,375,552 counted parameters of the model are present but frozen.",
    "Full fine-tuning freezes nothing, so every weight is trained, including the 108,375,552 counted parameters.",
    "Dividing each trained count by the 108,375,552 counted parameters gives 0.0021 percent, 0.2721 percent and 100 percent.",
    "The scenario has resources limited, memory tight and task variants many.",
    "Question 1 asks whether the most adaptation is wanted and affordable, and the answer is no.",
    "Question 2 asks whether memory is tight or task variants are many, and the answer is yes.",
    "The walk ends at LoRA, which trains 294,912 parameters, 0.2721 percent of the 108,375,552 counted.",
  ];

  // Packet on each of the ten arrows, in edge order (the first ten Data flow items).
  const PACKETS = [
    "108,375,552 frozen",
    "108,375,552 frozen",
    "all weights to train",
    "trained: 2307",
    "trained: 294,912",
    "trained: 108,375,552",
    "routes and counts",
    "scenario",
    "answer: no",
    "answer: yes",
  ];

  // Other scenarios through the same walk: the picked route and its strip changes with the answers.
  const withScenario = (scenario) => bind({ ...subject, data: { ...subject.data, examples: { ...subject.data.examples, scenario } } }).values;

  it("renders each of the nine steps with no console errors and no blank, NaN or undefined text", () => {
    for (let step = 0; step < 9; step++) {
      const { unmount, container } = render9(step);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
    expect(errors).not.toHaveBeenCalled();
  });

  it("nine boxes in walk order, in a group named for the figure", () => {
    render9(0);
    expect(screen.getByRole("group", { name: LABEL })).toBeInTheDocument();
    expect(labels()).toEqual(BOX_LABELS);
  });

  it("the active box at each step is marked aria-current, one per step", () => {
    for (let step = 0; step < 9; step++) {
      const { unmount } = render9(step);
      expect(current(), `step ${step}`).toEqual(ACTIVE[step]);
      unmount();
    }
  });

  it("the arrows that carry data light with their step", () => {
    for (let step = 0; step < 9; step++) {
      const { unmount, container } = render9(step);
      expect(container.querySelectorAll(".flow-edge[data-active]"), `step ${step}`).toHaveLength(LIT_EDGES[step]);
      unmount();
    }
  });

  it("the routes group frames the three lanes once, with its badge naming the group", () => {
    const { container } = render9(3);
    expect(container.querySelectorAll(".flow-group")).toHaveLength(1);
    expect(container.querySelector(".flow-group-badge").textContent).toBe("three routes, one checkpoint");
  });

  it("the feature-extraction box shows the frozen and trained grid, and the checkpoint box shows its counted label", () => {
    const { container } = render9(1);
    expect(subOf(container, "ckpt")).toBe("108,375,552 counted");
    expect(subOf(container, "fe")).toBe("trains 2307");
    expect(cellsOf(container, "fe")).toEqual(["frozen", "108,375,552", "trained", "2307"]);
  });

  it("the LoRA box shows its frozen and trained grid, with the adapter count", () => {
    const { container } = render9(2);
    expect(subOf(container, "lora")).toBe("trains 294,912");
    expect(cellsOf(container, "lora")).toEqual(["frozen", "108,375,552", "trained", "294,912"]);
  });

  it("the full fine-tuning box shows zero frozen and every weight trained", () => {
    const { container } = render9(3);
    expect(subOf(container, "full")).toBe("trains all weights");
    expect(cellsOf(container, "full")).toEqual(["frozen", "0", "trained", "108,375,552"]);
  });

  it("the share box lists the head, LoRA and all-weights shares, each with a percent sign", () => {
    const { container } = render9(4);
    expect(subOf(container, "cmp")).toBe("three shares");
    expect(cellsOf(container, "cmp")).toEqual(["head only", "0.0021%", "LoRA", "0.2721%", "all weights", "100%"]);
  });

  it("the data-flow list names all ten arrow packets in edge order, and the group members", () => {
    render9(8);
    const edges = edgeList().slice(0, 10);
    expect(edges.map((t) => t.slice(t.indexOf(": ") + 2))).toEqual(PACKETS);
    expect(edgeList()).toContain("three routes, one checkpoint: Feature extraction, LoRA adapters, Full fine-tuning");
  });

  it("the data strip prints the step's counts and answers, in order, at every step", () => {
    for (let step = 0; step < 9; step++) {
      const { unmount } = render9(step);
      expect(stripItems(), `step ${step}`).toEqual(STRIP[step]);
      unmount();
    }
  });

  it("the decision walk with a full-fine-tuning scenario picks full and prints 100 percent", () => {
    const v = withScenario({ resources: "plenty", memory: "tight", tasks: "many" });
    const { unmount } = render9(8, v);
    expect(stripItems()).toEqual(["Question 1 = yes", "Question 2 = yes", "Route picked = full fine-tuning", "Parameters trained = 108,375,552", "Share of the checkpoint = 100 percent"]);
    unmount();
  });

  it("the decision walk with neither question yes picks feature extraction and prints the head count", () => {
    const v = withScenario({ resources: "limited", memory: "ample", tasks: "one" });
    const { unmount } = render9(8, v);
    expect(stripItems()).toEqual(["Question 1 = no", "Question 2 = no", "Route picked = feature extraction", "Parameters trained = 2307", "Share of the checkpoint = 0.0021 percent"]);
    unmount();
  });

  it("the sr-only data-flow list names the counts the arrows carry and the group members", () => {
    render9(8);
    expect(edgeList().some((t) => t.includes("trained: 294,912"))).toBe(true);
    expect(edgeList().some((t) => t.includes("answer: no"))).toBe(true);
    expect(edgeList()).toContain("three routes, one checkpoint: Feature extraction, LoRA adapters, Full fine-tuning");
  });

  it("the See figure's route totals match the Intuition readout for LoRA (294,912)", () => {
    const strip = render9(8).container;
    expect(strip.querySelector(".stepdata").textContent).toContain("Parameters trained = 294,912");
    const intuition = render(<Intuition513 values={values} />);
    fireEvent.click(radio("LoRA adapters"));
    expect(readout(intuition.container)["Parameters trained"]).toBe("294,912");
  });

  it("the Flow has no tab stop while nothing overflows", () => {
    const { container } = render9(4);
    expect(container.querySelector(".flow-scroll")).not.toHaveAttribute("tabindex");
  });

  it("each of the nine boxes opens its maths; the checkpoint shows counted and published on separate lines", async () => {
    const { container } = render9(0);
    const buttons = [...container.querySelectorAll("button.flow-box")];
    expect(buttons).toHaveLength(9);
    const dialog = await dialogFor(buttons[0]);
    expect(dialog.textContent).toContain("Counted: 108,375,552 parameters in 12 layers of width 768.");
    expect(dialog.textContent).toContain("Published: about 110 million.");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await act(async () => {});
    for (const btn of buttons.slice(1)) {
      const d = await dialogFor(btn);
      expect(d.textContent).not.toMatch(BLANK_TEXT);
      expect(d.textContent.trim().length).toBeGreaterThan(0);
      fireEvent.keyDown(d, { key: "Escape" });
      await act(async () => {});
    }
  });

  it("the feature-extraction dialog prints the head arithmetic and the counted-but-frozen line; the question-1 dialog prints the scenario answer", async () => {
    const { container } = render9(1);
    const fe = await dialogFor(container.querySelectorAll("button.flow-box")[1]);
    expect(fe.textContent).toContain("Head: 768 × 3 weights plus 3 biases = 2307 parameters.");
    expect(fe.textContent).toContain("The 108,375,552 counted checkpoint parameters are present but not trained.");
    fireEvent.keyDown(fe, { key: "Escape" });
    await act(async () => {});
    const q1 = await dialogFor(container.querySelectorAll("button.flow-box")[6]);
    expect(q1.textContent).toContain("Scenario resources: limited.");
    expect(q1.textContent).toContain("Answer: no.");
  });

  it("Flow dialogs return focus to the box that opened them", async () => {
    const { container } = render9(0);
    const btn = container.querySelector("button.flow-box");
    const dialog = await dialogFor(btn);
    fireEvent.keyDown(dialog, { key: "Escape" });
    await act(async () => {});
    expect(btn).toHaveFocus();
  });

  it("animate off shows the end state with no moving dot; animate on moves the dot on a forward step", () => {
    const off = render9(8, values, false);
    expect(off.container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    off.unmount();
    const on = render9(7, values, true);
    on.rerender(<See513 step={8} values={values} animate />);
    expect(on.container.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
  });

  it("the figure states no rule: no forbidden slide or exam wording reaches the DOM", () => {
    const { container } = render9(8);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });

  it("SeeIt walks the nine captions against literal text; each Step i of 9 shows the figure's box and the caption", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See513} values={values} label="Transfer routes: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    for (let i = 0; i < 9; i++) {
      expect(screen.getByText(`Step ${i + 1} of 9`)).toBeInTheDocument();
      expect(current()).toEqual(ACTIVE[i]);
      expect(document.querySelector(".seeit-caption").textContent).toBe(CAPTIONS[i]);
      if (i < 8) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
  });
});
