// 5.1.1 figures through their real components: Intuition (layers and width sliders, stacked bar, parts table) and See (nine-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u5-1-1.js";
import { subject } from "../../../../js/units/u5/text/u5-1-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition511 from "./u5-1-1-intuition.jsx";
import See511 from "./u5-1-1-see.jsx";

const { values } = bind(subject);
const thousands = (n) => n.toLocaleString("en-US");

// Closed forms (not js/core): encoder with d and feed-forward 4d, vocabulary 30522, as the Intuition figure counts it.
const VOCAB = 30522;
const parts = (layers, d) => {
  const attn = layers * 4 * d * d;
  const ff = layers * 2 * d * (4 * d);
  const emb = VOCAB * d;
  return { attn, ff, emb, total: attn + ff + emb };
};
const share = (x, t) => ((100 * x) / t).toFixed(2);
const rowsFor = (layers, d) => {
  const p = parts(layers, d);
  return [
    ["Attention", thousands(p.attn), `${share(p.attn, p.total)}%`],
    ["Feed-forward", thousands(p.ff), `${share(p.ff, p.total)}%`],
    ["Embedding table", thousands(p.emb), `${share(p.emb, p.total)}%`],
  ];
};
const TOTAL_ROW = (layers, d) => ["Total", thousands(parts(layers, d).total), "100.00%"];

// Intuition helpers.
const layersSlider = () => screen.getByRole("slider", { name: "Layers" });
const widthSlider = () => screen.getByRole("slider", { name: "Model width" });
const layersBox = () => screen.getByRole("spinbutton", { name: "Layers as a number" });
const widthBox = () => screen.getByRole("spinbutton", { name: "Model width as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const tableRows = () => [...document.querySelectorAll(".u511-table tbody tr")].map((tr) => [...tr.children].map((c) => c.textContent));
const totalRow = () => [...document.querySelector(".u511-table tfoot tr").children].map((c) => c.textContent);
const GOLDEN_LIVE =
  "12 layers of width 768. Attention 28,311,552, 26.12 percent. Feed-forward 56,623,104, 52.25 percent. Embedding table 23,440,896, 21.63 percent. Total 108,375,552.";

// See helpers.
const SEE_LABEL = "Pretraining, then fine-tuning, as nine stages";
const LABELS = [
  "Pretraining: text",
  "Pretraining: tokenise",
  "Pretraining: one step",
  "Pretraining: checkpoint",
  "Fine-tuning: load",
  "Fine-tuning: tokenise",
  "Fine-tuning: add head",
  "Fine-tuning: train",
  "Fine-tuning: evaluate, save",
];
// Boxes lit per step (the writer's ACTIVE ids, box part only). Each step lights one box and its arrow.
const LIT = ["corpus", "tok", "pre", "ckpt", "load", "ftok", "head", "train", "eval"];
const litBoxes = () => [...document.querySelectorAll('.flow-box[aria-current="step"]')].map((b) => b.getAttribute("data-node"));
const boxOf = (label) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === label);
const subOf = (label) => boxOf(label).querySelector(".flow-sub")?.textContent ?? "";
const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
const words = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
const stepData = () => [...document.querySelectorAll(".stepdata dl")].map((dl) => dl.textContent);

// Expected edge words, from the bound values (the packets carry the sizes).
const EXPECTED_WORDS = [
  `Pretraining: text to Pretraining: tokenise: text: 1×${values.nTok}`,
  `Pretraining: tokenise to Pretraining: one step: ids: 1×${values.nTok}`,
  "from Pretraining: one step back to Pretraining: one step: next batch",
  "Pretraining: one step to Pretraining: checkpoint: weights θ0",
  `Pretraining: checkpoint to Fine-tuning: load: θ0: ${values.c.total}`,
  "Fine-tuning: load to Fine-tuning: tokenise: weights θ0",
  `Fine-tuning: tokenise to Fine-tuning: add head: ids: 1×${values.fineN}`,
  `Fine-tuning: add head to Fine-tuning: train: head: ${values.dModel}×${values.classes}`,
  "Fine-tuning: train to Fine-tuning: evaluate, save: weights θ1",
  "Pretraining, once: Pretraining: text, Pretraining: tokenise, Pretraining: one step, Pretraining: checkpoint",
  "Fine-tuning, per task: Fine-tuning: load, Fine-tuning: tokenise, Fine-tuning: add head, Fine-tuning: train, Fine-tuning: evaluate, save",
];

const seeAt = (step, animate = false) => render(<See511 step={step} values={values} animate={animate} />);

afterEach(() => {
  setMedia("(prefers-reduced-motion: reduce)", false);
  vi.restoreAllMocks();
});

describe("Intuition figure: layers and width sliders", () => {
  it("is a labelled group with two range sliders and two number boxes, not an image", () => {
    const { container } = render(<Intuition511 values={values} />);
    expect(screen.getByRole("group", { name: "Model size by layers and width" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(layersSlider()).toHaveAttribute("type", "range");
    expect(widthSlider()).toHaveAttribute("step", "64");
    expect(layersSlider()).toHaveAttribute("min", "1");
    expect(layersSlider()).toHaveAttribute("max", "48");
    expect(widthSlider()).toHaveAttribute("min", "64");
    expect(widthSlider()).toHaveAttribute("max", "2048");
    expect(layersBox()).toHaveValue(12);
    expect(widthBox()).toHaveValue(768);
  });

  it("starts at BERT-base: the table prints the attention, feed-forward and embedding numbers and shares, then the total", () => {
    render(<Intuition511 values={values} />);
    expect(tableRows()).toEqual(rowsFor(12, 768));
    expect(totalRow()).toEqual(TOTAL_ROW(12, 768));
    expect(tableRows()[0]).toEqual(["Attention", "28,311,552", "26.12%"]);
    expect(tableRows()[1]).toEqual(["Feed-forward", "56,623,104", "52.25%"]);
    expect(tableRows()[2]).toEqual(["Embedding table", "23,440,896", "21.63%"]);
  });

  it("the live summary starts with the golden numbers", () => {
    render(<Intuition511 values={values} />);
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("moving the layers slider to 24 updates the number box, every printed number and the summary", () => {
    render(<Intuition511 values={values} />);
    fireEvent.change(layersSlider(), { target: { value: "24" } });
    expect(layersBox()).toHaveValue(24);
    expect(tableRows()).toEqual(rowsFor(24, 768));
    expect(totalRow()).toEqual(TOTAL_ROW(24, 768));
    expect(liveText()).toContain("24 layers of width 768.");
    expect(liveText()).toContain(`Total ${thousands(parts(24, 768).total)}.`);
  });

  it("moving the width slider to 1024 changes the feed-forward width too (4 times the width)", () => {
    render(<Intuition511 values={values} />);
    fireEvent.change(widthSlider(), { target: { value: "1024" } });
    expect(widthBox()).toHaveValue(1024);
    expect(tableRows()).toEqual(rowsFor(12, 1024));
    expect(tableRows()[1][1]).toBe(thousands(12 * 2 * 1024 * 4096));
  });

  it("every control changes at least one printed value: layers, width", () => {
    render(<Intuition511 values={values} />);
    const before = document.querySelector(".u511").textContent;
    fireEvent.change(layersSlider(), { target: { value: "6" } });
    const afterLayers = document.querySelector(".u511").textContent;
    expect(afterLayers).not.toBe(before);
    fireEvent.change(widthSlider(), { target: { value: "512" } });
    expect(document.querySelector(".u511").textContent).not.toBe(afterLayers);
  });

  it("typing a valid layer count in the number box moves the slider and the table", () => {
    render(<Intuition511 values={values} />);
    fireEvent.change(layersBox(), { target: { value: "30" } });
    expect(layersSlider()).toHaveValue("30");
    expect(tableRows()).toEqual(rowsFor(30, 768));
  });

  it("Shift with an arrow moves layers by 6 and clamps at 1 and 48", async () => {
    const user = userEvent.setup();
    render(<Intuition511 values={values} />);
    layersSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(layersSlider()).toHaveValue("18");
    expect(tableRows()).toEqual(rowsFor(18, 768));
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(layersSlider()).toHaveValue("12");
    fireEvent.change(layersSlider(), { target: { value: "46" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(layersSlider()).toHaveValue("48");
    fireEvent.change(layersSlider(), { target: { value: "3" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(layersSlider()).toHaveValue("1");
  });

  it("Shift with an arrow moves width by 256 and snaps to a multiple of 64", async () => {
    const user = userEvent.setup();
    render(<Intuition511 values={values} />);
    widthSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(widthSlider()).toHaveValue("1024");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(widthSlider()).toHaveValue("768");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(widthSlider()).toHaveValue("512");
  });

  it("Shift with an arrow works from the layers number box too", async () => {
    const user = userEvent.setup();
    render(<Intuition511 values={values} />);
    layersBox().focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(layersBox()).toHaveValue(18);
    expect(tableRows()[0][1]).toBe(thousands(18 * 4 * 768 * 768));
  });

  it("a layer count out of range shows an alert, keeps the last good value and the summary; blur clears the alert", () => {
    render(<Intuition511 values={values} />);
    fireEvent.change(layersBox(), { target: { value: "60" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 48. The figure keeps the last good value.");
    expect(layersBox()).toHaveAttribute("aria-invalid", "true");
    expect(layersSlider()).toHaveValue("12");
    expect(tableRows()).toEqual(rowsFor(12, 768));
    expect(liveText()).toBe(GOLDEN_LIVE);
    fireEvent.blur(layersBox());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(layersBox()).toHaveValue(12);
  });

  it("a width that is not a multiple of 64 shows the step rule as its alert", () => {
    render(<Intuition511 values={values} />);
    fireEvent.change(widthBox(), { target: { value: "100" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 64 to 2048 in steps of 64. The figure keeps the last good value.");
    expect(widthBox()).toHaveAttribute("aria-invalid", "true");
    expect(widthSlider()).toHaveValue("768");
  });

  it("a fraction in the layers box is an invalid entry", () => {
    render(<Intuition511 values={values} />);
    fireEvent.change(layersBox(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("whole number");
    expect(layersSlider()).toHaveValue("12");
  });

  it("the table is a real table with a caption, named column and row headers and no empty cell", () => {
    render(<Intuition511 values={values} />);
    const table = document.querySelector(".u511-table");
    expect(table.tagName).toBe("TABLE");
    expect(table.querySelector("caption").textContent).toBe("Numbers in each part, and each part's share of the total (shares rounded to two decimals)");
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads.map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    expect(heads.map((th) => th.textContent)).toEqual(["Part", "Numbers", "Share"]);
    const rowHeads = [...table.querySelectorAll('tbody th[scope="row"], tfoot th[scope="row"]')].map((th) => th.textContent.trim());
    expect(rowHeads).toEqual(["Attention", "Feed-forward", "Embedding table", "Total"]);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the table scroll region is not focusable while nothing overflows (jsdom has no layout)", () => {
    render(<Intuition511 values={values} />);
    const scroller = document.querySelector(".u511-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
  });

  it("the stacked bar is hidden from assistive tech, and each segment's width is its share of the total", () => {
    render(<Intuition511 values={values} />);
    const bar = document.querySelector(".u511-bar");
    expect(bar).toHaveAttribute("aria-hidden", "true");
    const p = parts(12, 768);
    const width = (cls) => parseFloat(document.querySelector(`.u511-bar .${cls}`).style.width);
    expect(width("u511-seg-attn")).toBeCloseTo((100 * p.attn) / p.total, 6);
    expect(width("u511-seg-ff")).toBeCloseTo((100 * p.ff) / p.total, 6);
    expect(width("u511-seg-emb")).toBeCloseTo((100 * p.emb) / p.total, 6);
  });

  it("every bar value is also printed as text in the table, so the bar carries no number alone", () => {
    render(<Intuition511 values={values} />);
    const printed = tableRows().map((r) => r[2]);
    expect(printed).toEqual(["26.12%", "52.25%", "21.63%"]);
  });

  it("the sr-only live region is polite and atomic, and the hint names the Shift step", () => {
    render(<Intuition511 values={values} />);
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
    expect(document.querySelector(".u511-hint").textContent).toBe(
      "Drag a slider or type a number. Shift with an arrow key moves by 6 layers or 256 of width.",
    );
  });

  it("the figure prints no NaN, undefined or placeholder, and its control names speak plain words", () => {
    const { container } = render(<Intuition511 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(badNames(container)).toEqual([]);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });

  it("renders with no console errors or warnings, then through a change", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Intuition511 values={values} />);
    fireEvent.change(layersSlider(), { target: { value: "30" } });
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("Intuition figure: emptied number box and live region", () => {
  emptyDraftSuite(() => render(<Intuition511 values={values} />));
  pointerAnnounceSuite(() => render(<Intuition511 values={values} />));
});

describe("See figure: nine stages, lit boxes and captions", () => {
  it("renders with no console errors at steps 0, 4 and 8, and prints no placeholder", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const step of [0, 4, 8]) {
      const { unmount, container } = seeAt(step);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      unmount();
    }
    expect(err).not.toHaveBeenCalled();
  });

  it("draws the nine stage boxes in order, inside the labelled group", () => {
    seeAt(0);
    expect(screen.getByRole("group", { name: SEE_LABEL })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("lights exactly the step's box, and one box at a time, through all nine steps", () => {
    for (let s = 0; s < 9; s += 1) {
      const { unmount } = seeAt(s);
      expect(litBoxes(), `step ${s}`).toEqual([LIT[s]]);
      unmount();
    }
  });

  it("the sr-only data flow list names the nine arrows and the two frames, with the bound sizes in the packets", () => {
    seeAt(0);
    expect(words()).toEqual(EXPECTED_WORDS);
  });

  it("before its step a box shows its operation; from its step on it shows the result", () => {
    const { rerender } = seeAt(0);
    expect(subOf("Pretraining: text")).toBe(`${values.nTok} tokens`);
    expect(subOf("Pretraining: tokenise")).toBe("text to ids");
    rerender(<See511 step={1} values={values} animate={false} />);
    expect(subOf("Pretraining: tokenise")).toBe(`ids: 1×${values.nTok}`);
    rerender(<See511 step={2} values={values} animate={false} />);
    expect(subOf("Pretraining: one step")).toBe(`loss ${values.f.lossHidden}`);
    rerender(<See511 step={3} values={values} animate={false} />);
    expect(subOf("Pretraining: checkpoint")).toBe("θ0 saved");
    rerender(<See511 step={4} values={values} animate={false} />);
    expect(subOf("Fine-tuning: load")).toBe("start at θ0");
    rerender(<See511 step={7} values={values} animate={false} />);
    expect(subOf("Fine-tuning: train")).toBe(`θ moved by ${values.s.wChange}`);
    rerender(<See511 step={8} values={values} animate={false} />);
    expect(subOf("Fine-tuning: evaluate, save")).toBe("saved");
  });

  it("the In and Out strip prints the bound strings for the step (toy ids, loss, checkpoint, head)", () => {
    // stepData() is [In, Out]: the first dl holds the inputs, the second the outputs.
    const { rerender } = seeAt(2);
    expect(stepData()[0]).toContain(`Ids = ${values.s.maskedIds}`);
    expect(stepData()[1]).toContain(`p(${values.s.hidden}) = ${values.f.pHidden}`);
    expect(stepData()[1]).toContain(`Loss = ${values.f.lossHidden}`);
    rerender(<See511 step={3} values={values} animate={false} />);
    expect(stepData()[0]).toContain("Weights θ0 = after the loop");
    expect(stepData()[1]).toContain(`Checkpoint θ0 = ${values.c.total} numbers`);
    expect(stepData()[1]).toContain("Size = by the count, not from the toy");
    rerender(<See511 step={6} values={values} animate={false} />);
    expect(stepData()[1]).toContain(`New head numbers = ${values.headN}`);
    rerender(<See511 step={8} values={values} animate={false} />);
    expect(stepData()[0]).toContain(`Backbone numbers = ${values.c.total}`);
  });

  it("the See figure has no scroll region while nothing overflows (jsdom has no layout)", () => {
    seeAt(0);
    expect(screen.queryByRole("group", { name: "Diagram (scrolls sideways)" })).toBeNull();
    expect(document.querySelector(".flow-cue")).toBeNull();
  });

  it("opening the 'one step' box shows its maths with the live probability; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    seeAt(2);
    const b = screen.getByRole("button", { name: /Pretraining: one step/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Pretraining: one step" });
    expect(dialog.textContent).toContain(`Probability of ${values.s.hidden}: ${values.f.pHidden}`);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("with animate=false no packet moves at any step (the end state is drawn)", () => {
    for (let s = 0; s < 9; s += 1) {
      const { unmount, container } = seeAt(s, false);
      expect(container.querySelectorAll(".flow-dot-move"), `step ${s}`).toHaveLength(0);
      unmount();
    }
  });

  it("the OS reduced-motion setting reaches the figure through SeeIt (animate=false after Next)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See511} values={values} label={SEE_LABEL} />);
    const next = within(screen.getByRole("figure", { name: /as nine stages/ })).getByRole("button", { name: "Next" });
    for (let i = 0; i < 3; i += 1) await user.click(next);
    expect(screen.getByText("Step 4 of 9")).toBeInTheDocument();
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the See figure text carries no class-material or sample-exam wording", () => {
    const { container } = seeAt(0);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });
});

describe("SeeIt walk through every caption (nine steps)", () => {
  it("steps through all nine captions, each filled with the bound values, and the boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See511} values={values} label={SEE_LABEL} />);
    const captions = [];
    for (let i = 0; i < 9; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 9`)).toBeInTheDocument();
      expect(litBoxes(), `step ${i}`).toEqual([LIT[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 8) await user.click(within(screen.getByRole("figure", { name: /as nine stages/ })).getByRole("button", { name: "Next" }));
    }
    expect(captions).toHaveLength(9);
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN|null|Infinity/);
    expect(captions[0]).toContain(`${values.nTok} tokens`);
    expect(captions[1]).toContain(`1 2 3 4 1 mask 6`);
    expect(captions[2]).toContain(`probability ${values.f.pHidden}, a loss of ${values.f.lossHidden}`);
    expect(captions[3]).toContain(`the checkpoint stores the weights; for BERT-base the main matrices hold ${values.c.total} numbers by the count, not from the toy.`);
    expect(captions[4]).toContain("so every loaded weight starts at its pretrained value.");
    for (const c of captions) expect(c).not.toMatch(/stores every weight|\d[eE][-+]\d/);
    expect(captions[5]).toContain("ids 1 2 28 1 13 6");
    expect(captions[6]).toContain(`${values.headN} new numbers`);
    expect(captions[7]).toContain(`from ${values.s.w} to ${values.s.wNew}`);
    expect(captions[7]).toContain(`change of ${values.s.wChange}`);
    expect(captions[8]).toContain(`${values.headN} head numbers beside the ${values.c.total} backbone numbers`);
  });

  it("the arrow keys move the SeeIt steps when focus is on the figure's Next button", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See511} values={values} label={SEE_LABEL} />);
    const next = within(screen.getByRole("figure", { name: /as nine stages/ })).getByRole("button", { name: "Next" });
    next.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 2 of 9")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 1 of 9")).toBeInTheDocument();
  });
});

// D1 and D3 fixes seen through the See figure: plain decimal rate, reworded checkpoint line, no e-notation anywhere.
describe("See figure: D1 and D3 fixes in the dialogs and on the page", () => {
  it("the checkpoint dialog states the weights and the main-matrix count (D3 fix, no 'stores every weight')", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    seeAt(3);
    await user.click(screen.getByRole("button", { name: /Pretraining: checkpoint/ }));
    const dialog = screen.getByRole("dialog", { name: "Pretraining: checkpoint" });
    expect(dialog.textContent).toContain(
      `The checkpoint stores the weights; for BERT-base the main matrices hold ${values.c.total} numbers by the count.`,
    );
    expect(dialog.textContent).toContain("The toy bigram does not produce this size; it comes from the counting formula.");
    expect(dialog.textContent).not.toContain("stores every weight");
    await user.keyboard("{Escape}");
  });

  it("the train dialog prints the plain rate 0.00002 in its update line (D1 fix)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    seeAt(7);
    await user.click(screen.getByRole("button", { name: /Fine-tuning: train/ }));
    const dialog = screen.getByRole("dialog", { name: "Fine-tuning: train" });
    expect(dialog.textContent).toContain(`${values.s.w} − ${values.s.lr} × ${values.s.grad} = ${values.s.wNew}`);
    expect(dialog.textContent).toContain("0.00002");
    expect(dialog.textContent).not.toMatch(/\d[eE][-+]\d/);
    await user.keyboard("{Escape}");
  });

  it("no step of the See figure prints e-notation (D1 fix across the figure)", () => {
    for (let s = 0; s < 9; s += 1) {
      const { unmount, container } = seeAt(s);
      expect(container.textContent, `step ${s}`).not.toMatch(/\d[eE][-+]\d/);
      unmount();
    }
  });
});
