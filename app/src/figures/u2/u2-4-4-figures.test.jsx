// 2.4.4 figures through their real components: Intuition (window and weight radios, 6x6 matrix, live readout) and See (five-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-4-4.js";
import { subject } from "../../../../js/units/u2/text/u2-4-4.js";
import { readFileSync } from "node:fs";
import { PLAIN_NAME } from "../../test/figure-numbers.js";
import Intuition244 from "./u2-4-4-intuition.jsx";
import See244 from "./u2-4-4-see.jsx";

const { values } = bind(subject);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readout = (c) => c.querySelector(".u244-readout").textContent;
const winRadio = (n) => screen.getByRole("radio", { name: String(n) });
const weightRadio = (label) => screen.getByRole("radio", { name: label });
// Body rows of the matrix as printed: [word, ...cells].
const matrixRows = (c) =>
  within(c.querySelector("table.u244-map"))
    .getAllByRole("row")
    .slice(1)
    .map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));
const itRowCells = (c) => matrixRows(c).find((r) => r[0].startsWith("it"));
const DECAY = "1/d: nearer pairs count more";
const PLAIN = "1: every pair counts the same";

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: window and weight radios, matrix and live readout", () => {
  it("renders with the real bind() output and no console errors", () => {
    render(<Intuition244 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Co-occurrence matrix reader" })).toBeInTheDocument();
  });

  it("window radios are 1 to 4 (the longest sentence has 5 words) and start at the bound window 4; weight starts at 1/d", () => {
    render(<Intuition244 values={values} />);
    const win = screen.getByRole("group", { name: "Window size" });
    expect(within(win).getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(["1", "2", "3", "4"]);
    expect(winRadio(4)).toBeChecked();
    expect(winRadio(1)).not.toBeChecked();
    expect(weightRadio(DECAY)).toBeChecked();
    expect(weightRadio(PLAIN)).not.toBeChecked();
  });

  it("initial readout and the it row at window 4 with 1/d: is 2, a 1.5, nice 0.8333, evening 0.5833, good 0", () => {
    const { container } = render(<Intuition244 values={values} />);
    expect(readout(container).replace(/\s+/g, " ")).toBe("Row of it: is 2.0000, a 1.5000, nice 0.8333, evening 0.5833, good 0.0000.");
    expect(itRowCells(container).slice(1)).toEqual(["0.0000", "2.0000", "1.5000", "0.8333", "0.5833", "0.0000"]);
  });

  it("the matrix is 6 by 6, symmetric, with the same numbers in both directions", () => {
    const { container } = render(<Intuition244 values={values} />);
    const rows = matrixRows(container);
    expect(rows).toHaveLength(6);
    rows.forEach((r) => expect(r).toHaveLength(7));
    const words = rows.map((r) => r[0].replace("reading", ""));
    expect(words).toEqual(["it", "is", "a", "nice", "evening", "good"]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) expect(rows[i][j + 1]).toBe(rows[j][i + 1]);
  });

  it("every cell prints a number and no data cell is empty", () => {
    const { container } = render(<Intuition244 values={values} />);
    for (const td of container.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("window 1 and window 2 change the printed row (keyboard arrows also move the radio choice)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition244 values={values} />);
    await user.click(winRadio(1));
    expect(readout(container).replace(/\s+/g, " ")).toBe("Row of it: is 2.0000, a 1.0000, nice 0.0000, evening 0.0000, good 0.0000.");
    await user.click(winRadio(2));
    expect(readout(container).replace(/\s+/g, " ")).toBe("Row of it: is 2.0000, a 1.5000, nice 0.5000, evening 0.0000, good 0.0000.");
    expect(itRowCells(container).slice(1)).toEqual(["0.0000", "2.0000", "1.5000", "0.5000", "0.0000", "0.0000"]);

    winRadio(2).focus();
    await user.keyboard("{ArrowRight}");
    expect(winRadio(3)).toBeChecked();
    expect(readout(container).replace(/\s+/g, " ")).toBe("Row of it: is 2.0000, a 1.5000, nice 0.8333, evening 0.3333, good 0.0000.");
    await user.keyboard("{ArrowLeft}");
    expect(winRadio(2)).toBeChecked();
  });

  it("switching the weight to plain count changes the printed row at window 4: a 2, nice 2, evening 2", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition244 values={values} />);
    await user.click(weightRadio(PLAIN));
    expect(readout(container).replace(/\s+/g, " ")).toBe("Row of it: is 2, a 2, nice 2, evening 2, good 0.");
    expect(itRowCells(container).slice(1)).toEqual(["0", "2", "2", "2", "2", "0"]);
  });

  it("the live region is polite and atomic, and it updates on each choice with the spoken row", async () => {
    const user = userEvent.setup();
    render(<Intuition244 values={values} />);
    const live = document.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live).toHaveClass("sr-only");
    expect(liveText()).toBe("Window 4, weight 1 over the distance. Row of it: is 2.0000, a 1.5000, nice 0.8333, evening 0.5833, good 0.0000.");
    await user.click(winRadio(2));
    expect(liveText()).toBe("Window 2, weight 1 over the distance. Row of it: is 2.0000, a 1.5000, nice 0.5000, evening 0.0000, good 0.0000.");
    await user.click(weightRadio(PLAIN));
    expect(liveText()).toBe("Window 2, every pair counts 1. Row of it: is 2, a 2, nice 1, evening 0, good 0.");
  });

  it("the it row is outlined by data-on and carries the text mark reading; colour is not the only cue", () => {
    const { container } = render(<Intuition244 values={values} />);
    const rowHead = within(container.querySelector("table.u244-map")).getByRole("rowheader", { name: /^it/ });
    expect(rowHead).toHaveAttribute("data-on");
    expect(within(rowHead).getByText("reading")).toBeInTheDocument();
    const cells = container.querySelectorAll("tbody tr")[0].querySelectorAll("td");
    cells.forEach((td) => expect(td).toHaveAttribute("data-on"));
    expect(container.querySelectorAll("tbody [data-on]").length).toBe(7);
  });

  it("the table has a caption, column headers with scope col, row headers with scope row, and a sr-only corner Word", () => {
    const { container } = render(<Intuition244 values={values} />);
    const table = container.querySelector("table.u244-map");
    expect(within(table).getByText(/Co-occurrence counts: each cell adds up/)).toBeInTheDocument();
    const colHeads = within(table).getAllByRole("columnheader");
    expect(colHeads).toHaveLength(7);
    colHeads.forEach((th) => expect(th).toHaveAttribute("scope", "col"));
    expect(colHeads[0]).toHaveTextContent("Word");
    expect(colHeads[0].querySelector(".sr-only")).not.toBeNull();
    const rowHeads = within(table).getAllByRole("rowheader");
    expect(rowHeads).toHaveLength(6);
    rowHeads.forEach((th) => expect(th).toHaveAttribute("scope", "row"));
  });

  it("the scroller is not a tab stop while the matrix fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition244 values={values} />);
    const scroller = container.querySelector(".u244-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the key shows the scale endpoints in words and the top count is 2", () => {
    const { container } = render(<Intuition244 values={values} />);
    expect(container.querySelector(".u244-key").textContent).toContain("Pale = 0");
    expect(container.querySelector(".u244-key").textContent).toContain("deep = 2");
  });

  it("heat cells: a count of 2 (the top) is mixed to 50 percent, a zero to 0 percent", () => {
    const { container } = render(<Intuition244 values={values} />);
    const itRow = container.querySelectorAll("tbody tr")[0].querySelectorAll("td");
    expect(itRow[1].getAttribute("style")).toContain("--heat: 50%");
    expect(itRow[0].getAttribute("style")).toContain("--heat: 0%");
  });

  it("the Intuition figure has no text input, so there is no invalid-entry path to test", () => {
    const { container } = render(<Intuition244 values={values} />);
    expect(container.querySelector("input:not([type=radio])")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("Intuition figure: every printed number is real and printed one way", () => {
  it("1/d mode prints every cell, the key and the readout at 4 dp; plain mode prints whole numbers; never a mix", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition244 values={values} />);
    for (const [weight, shape] of [[DECAY, /^\d+\.\d{4}$/], [PLAIN, /^\d+$/]]) {
      await user.click(weightRadio(weight));
      for (const n of [1, 2, 3, 4]) {
        await user.click(winRadio(n));
        const where = `${weight} window ${n}`;
        const cells = [...container.querySelectorAll("td.u244-cell")].map((td) => td.textContent);
        expect(cells, where).toHaveLength(36);
        for (const t of cells) expect(t, where).toMatch(shape);
        const key = [...container.querySelectorAll(".u244-end")].map((el) => el.textContent.replace(/^(Pale|deep) = /, ""));
        for (const t of key) expect(t, where).toMatch(shape);
        for (const t of readout(container).replace(/\.$/, "").split(/[:,]\s*/).slice(1)) expect(t.split(" ")[1], where).toMatch(shape);
        expect(container.textContent, where).not.toMatch(/NaN|undefined|null|Infinity|\{\{/);
        expect(liveText(), where).not.toMatch(/NaN|undefined|null|Infinity/);
      }
    }
  });

  it("each end of the colour key is one unbroken label (no wrap inside 'Pale = 0')", () => {
    const { container } = render(<Intuition244 values={values} />);
    const ends = [...container.querySelectorAll(".u244-key .u244-end")];
    expect(ends.map((el) => el.textContent)).toEqual(["Pale = 0.0000", "deep = 2.0000"]);
    const css = readFileSync("app/src/figures/u2/u2-4-4-intuition.css", "utf8");
    expect(/\.u244-end \{[^}]*white-space: nowrap/.test(css)).toBe(true);
    expect(/\.u244-key \{[^}]*flex-wrap: wrap/.test(css)).toBe(true);
  });

  it("the radios have plain accessible names", () => {
    render(<Intuition244 values={values} />);
    for (const el of screen.getAllByRole("radio")) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });
});

describe("See figure: eight-stage Flow in SeeIt", () => {
  const LABEL = "Sinusoidal positional encoding: step by step";
  const captionText = (c) => c.querySelector(".seeit-caption").textContent;
  const currentBox = (c) => [...c.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((n) => n.textContent);
  const subs = (c) => [...c.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent ?? "");
  const BOXES = ["Split", "Distance", "Weight 1/d", "Add up", "Weigh", "Target", "Predict", "Weighted error"];
  const OPS = ["sentences to words", "d between the pair", "1 over d", "sum of the shares", "f(X)", "log of the count", "dot + two biases", "f · (pred − ln X)²"];
  const OUTS = ["3 sentences", "d = 4, none, 3", "0.2500, 0.0000, 0.3333", "X = 0.5833", "f = 0.0211", "ln X = -0.5390", "pred = -0.0800", "loss 0.0044"];
  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);

  it("renders with no console errors and the Flow label names the eight stages", () => {
    const { container } = render(<See244 step={0} values={values} animate={false} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "One co-occurrence cell and its objective term, eight stages" })).toBeInTheDocument();
    expect(container.querySelectorAll(".flow-box")).toHaveLength(8);
    expect([...container.querySelectorAll(".flow-label")].map((n) => n.textContent)).toEqual(BOXES);
  });

  it("the objective lane is drawn: f(X), ln X and the prediction sit in one column and all three feed the weighted error", () => {
    render(<See244 step={7} values={values} animate={false} />);
    const x = (id) => Number(/translate\(\s*(-?[\d.]+)px/.exec(node(id).closest(".react-flow__node").style.transform)?.[1]);
    expect(new Set([x("scale"), x("target"), x("predict")]).size).toBe(1);
    expect(x("loss")).toBeGreaterThan(x("scale"));
    expect(x("add")).toBeLessThan(x("scale"));
    const list = screen.getByRole("list", { name: /data flow|flow/i });
    const items = [...list.querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toContain("Weigh to Weighted error: f = 0.0211");
    expect(items).toContain("Target to Weighted error: ln X = -0.5390");
    expect(items).toContain("Predict to Weighted error: pred = -0.0800");
    expect(items).toContain("Add up to Target: count X");
  });

  it("step 0: only Split is current; boxes show their operation (not yet a result) and the table has three columns", () => {
    const { container } = render(<See244 step={0} values={values} animate={false} />);
    expect(currentBox(container)).toEqual(["Split"]);
    expect(subs(container)).toEqual(["3 sentences", ...OPS.slice(1)]);
    const heads = within(container.querySelector("table.u244-map")).getAllByRole("columnheader").map((th) => th.textContent);
    expect(heads).toEqual(["Sentence", "Place of it", "Place of evening"]);
  });

  it("step through every step with Next: the current box, the caption and the printed results follow", async () => {
    const user = userEvent.setup();
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See244} values={values} label={LABEL} />);
    const expectCaption = [
      "Split the 3 sentences into words and look for the pair evening and it, using a window of 4.",
      "Measure how far apart the pair sits in each sentence: 4, none, 3.",
      "Turn each distance into 1/d: the shares are 0.2500, 0.0000, 0.3333.",
      "Add the shares: X for evening and it is 0.5833.",
      "Scale the count by f: 0.5833 gives the weight 0.0211.",
      "Take the log of the count: ln 0.5833 = -0.5390. This is the number the vectors should reach.",
      "Predict it from the vectors: the dot product 0.0200 plus the two biases gives -0.0800.",
      "Compare: the error is 0.4590, its square 0.2107, and times f it becomes the pair's loss 0.0044.",
    ];
    expect(container.querySelector(".seeit-count").textContent).toBe("Step 1 of 8");
    expect(captionText(container)).toBe(expectCaption[0]);
    for (let i = 1; i < 8; i++) {
      await user.click(screen.getByRole("button", { name: "Next" }));
      expect(container.querySelector(".seeit-count").textContent).toBe(`Step ${i + 1} of 8`);
      expect(captionText(container)).toBe(expectCaption[i]);
      expect(currentBox(container)).toEqual([BOXES[i]]);
    }
  });

  it("the end state (step 7, animate off) shows every box result and the Total X and f(X) rows", () => {
    const { container } = render(<See244 step={7} values={values} animate={false} />);
    expect(subs(container)).toEqual(OUTS);
    const foot = container.querySelector("table.u244-map tfoot");
    expect(foot.textContent).toContain("Total X");
    expect(foot.textContent).toContain("0.5833");
    expect(foot.textContent).toContain("Weight f(X)");
    expect(foot.textContent).toContain("0.0211");
  });

  it("a box shows its operation until its step, then its live result, at every step", () => {
    for (let s = 0; s < 8; s += 1) {
      const { container, unmount } = render(<See244 step={s} values={values} animate={false} />);
      expect(subs(container), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("the objective boxes hold the vectors, the log, the weight and the loss chain, and are empty before their step", () => {
    const early = render(<See244 step={4} values={values} animate={false} />);
    for (const id of ["target", "predict", "loss"]) expect(node(id).querySelector(".flow-grid, .flow-line"), id).toBeNull();
    early.unmount();
    render(<See244 step={7} values={values} animate={false} />);
    expect([...node("scale").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["(0.5833 / 100) ^ 0.75"]);
    expect([...node("target").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["ln(0.5833)"]);
    expect(cells("predict")).toEqual(["word", "dim 1", "dim 2", "bias", "evening", "0.4000", "-0.2000", "0.1000", "it", "0.3000", "0.5000", "-0.2000"]);
    expect([...node("predict").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["dot = 0.0200"]);
    expect(cells("loss")).toEqual(["prediction", "-0.0800", "target ln X", "-0.5390", "error", "0.4590", "squared", "0.2107", "weight f", "0.0211", "pair loss", "0.0044"]);
  });

  it("the objective numbers come from the core: pred and loss match the formulas, and the loss equals gloveTerm", () => {
    const g = values.glove;
    expect(g.pred).toBeCloseTo(g.wi[0] * g.wj[0] + g.wi[1] * g.wj[1] + g.bi + g.bj, 12);
    expect(g.logX).toBeCloseTo(Math.log(values.xCell), 12);
    expect(g.err).toBeCloseTo(g.pred - g.logX, 12);
    expect(g.term).toBeCloseTo(values.fCell * g.err ** 2, 12);
    expect(g.f).toBe(values.fCell);
  });

  it("every printed number in the eight boxes is real at every step", () => {
    for (let s = 0; s < 8; s += 1) {
      const { container, unmount } = render(<See244 step={s} values={values} animate={false} />);
      expect(container.textContent, `step ${s}`).not.toMatch(/NaN|undefined|Infinity|\{\{|\[object/);
      for (const t of [...container.querySelectorAll(".flow-cell")].map((c) => c.textContent)) {
        if (/^[-\d.]+$/.test(t)) expect(Number.isFinite(Number(t)), t).toBe(true);
      }
      unmount();
    }
  });

  it("a different window changes X, so the weight, the target and the loss shown in the boxes change", () => {
    const moved = bind({ ...subject, data: { ...subject.data, window: 2 } }).values;
    expect(moved.xCell).not.toBe(values.xCell);
    render(<See244 step={7} values={moved} animate={false} />);
    expect(cells("loss")).not.toEqual(["prediction", "-0.0800", "target ln X", "-0.5390", "error", "0.4590", "squared", "0.2107", "weight f", "0.0211", "pair loss", "0.0044"]);
    expect(node("scale").textContent).toContain(String(moved.f.xCell));
  });

  it("the sentence table grows a column per step and prints the real places, distances and shares", () => {
    const { container, rerender } = render(<See244 step={1} values={values} animate={false} />);
    const rowsAt = (c) => within(c.querySelector("table.u244-map")).getAllByRole("row").slice(1).map((r) => [...r.querySelectorAll("th,td")].map((x) => x.textContent));
    expect(rowsAt(container)).toEqual([
      ["it is a nice evening", "1", "5", "4"],
      ["good evening", "none", "2", "none"],
      ["is it a nice evening", "2", "5", "3"],
    ]);
    rerender(<See244 step={2} values={values} animate={false} />);
    expect(rowsAt(container)[0]).toEqual(["it is a nice evening", "1", "5", "4", "0.2500"]);
    expect(rowsAt(container)[1]).toEqual(["good evening", "none", "2", "none", "0.0000"]);
    expect(rowsAt(container)[2]).toEqual(["is it a nice evening", "2", "5", "3", "0.3333"]);
  });

  it("the active id per step: the box and the arrow into it light (aria-current on the box only)", () => {
    const { container, rerender } = render(<See244 step={2} values={values} animate={false} />);
    expect(currentBox(container)).toEqual(["Weight 1/d"]);
    rerender(<See244 step={3} values={values} animate={false} />);
    expect(currentBox(container)).toEqual(["Add up"]);
  });

  it("the table caption names the pair, and the step-0 table has no total row", () => {
    const { container } = render(<See244 step={0} values={values} animate={false} />);
    expect(container.querySelector("table.u244-map caption").textContent).toBe("Pair evening and it, sentence by sentence");
    expect(container.querySelector("table.u244-map tfoot")).toBeNull();
  });

  it("the See table is not a tab stop while it fits", () => {
    const { container } = render(<See244 step={4} values={values} animate={false} />);
    expect(container.querySelector(".u244-strip")).not.toHaveAttribute("tabindex");
  });

  // jsdom loads no figures.css, so xyflow's inline pointer-events:none on the node wrapper reaches user-event's
  // check; the real browser pass covers a true mouse click. Here: fireEvent.click, and Enter on the focused box.
  it("Flow box dialog: a click opens the box maths, Close and Escape dismiss it, focus returns to the box", async () => {
    const user = userEvent.setup();
    render(<See244 step={1} values={values} animate={false} />);
    const distance = screen.getByRole("button", { name: /Distance/ });
    fireEvent.click(distance);
    const dialog = screen.getByRole("dialog", { name: "Distance" });
    expect(dialog).toHaveTextContent("Sentence 1: it is word 1, evening is word 5, so d = 4.");
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "Distance" })).toBeNull();
    expect(distance).toHaveFocus();
    distance.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Distance" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Distance" })).toBeNull();
    expect(distance).toHaveFocus();
  });

  it("SeeIt keyboard: ArrowRight steps forward, Back is aria-disabled on step 1, and the caption is live", async () => {
    const user = userEvent.setup();
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See244} values={values} label={LABEL} />);
    expect(screen.getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    expect(container.querySelector(".seeit-caption")).toHaveAttribute("aria-live", "polite");
    fireEvent.keyDown(container.querySelector("figure.seeit"), { key: "ArrowRight" });
    expect(container.querySelector(".seeit-count").textContent).toBe("Step 2 of 8");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(container.querySelector(".seeit-count").textContent).toBe("Step 1 of 8");
  });

  it("reduced motion: with the preference set the figure still shows its end state with animate off", () => {
    setMedia("(prefers-reduced-motion)", true);
    try {
      const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See244} values={values} label={LABEL} />);
      expect(container.querySelector(".seeit-count").textContent).toBe("Step 1 of 8");
    } finally {
      setMedia("(prefers-reduced-motion)", false);
    }
  });
});
