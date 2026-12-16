// 1.3.2 figures through their real components: Intuition (T slider, number box, log chart, table) and See (trellis table and picture in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u1/text/u1-3-2.js";
import { bind } from "../../subjects/u1-3-2.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import Intuition132 from "./u1-3-2-intuition.jsx";
import See132 from "./u1-3-2-see.jsx";

const { values } = bind();
const REDUCED = "(prefers-reduced-motion: reduce)";
const slider = () => screen.getByRole("slider", { name: /Sentence length/ });
const number = () => screen.getByRole("spinbutton", { name: "Sentence length as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readout = (c) => c.querySelector(".u132-readout").textContent;
const picks = (c) => [...c.querySelectorAll("text.u132-pick")].map((t) => t.textContent);
const tableRows = (c) =>
  [...c.querySelectorAll(".u132-table tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent.replace("chosen", "").trim()));

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  setMedia(REDUCED, false);
});

describe("Intuition figure: T slider, number box and chart", () => {
  it("renders with no console errors and starts at T = 3 with the same counts as the text", () => {
    const { container } = render(<Intuition132 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(slider()).toHaveValue("3");
    expect(slider()).toHaveAttribute("min", "1");
    expect(slider()).toHaveAttribute("max", "10");
    expect(number()).toHaveValue(3);
    expect(readout(container)).toBe(
      "Sentence length T = 3, 3 tags. Brute force: 27 chains. Viterbi: 27 steps. Both counts are the same at this length.",
    );
    expect(picks(container)).toEqual(["27 chains", "27 steps"]);
  });

  it("the chart is a labelled image, and its numbers are also in the readout", () => {
    const { container } = render(<Intuition132 values={values} />);
    const svg = container.querySelector("svg.u132-chart");
    expect(svg).toHaveAttribute("role", "img");
    expect(svg.getAttribute("aria-label")).toContain("Log-scale chart");
    expect(svg.getAttribute("aria-label")).toContain("1 to 10");
  });

  it("moving the slider changes the readout and the picked labels: T = 5 gives 243 chains and 45 steps", () => {
    const { container } = render(<Intuition132 values={values} />);
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(number()).toHaveValue(5);
    expect(readout(container)).toBe(
      "Sentence length T = 5, 3 tags. Brute force: 243 chains. Viterbi: 45 steps. The chain count is 5.4 times the Viterbi step count.",
    );
    expect(picks(container)).toEqual(["243 chains", "45 steps"]);
  });

  it("typing T = 10 shows 59,049 chains against 90 steps and the chain count at the largest length", () => {
    const { container } = render(<Intuition132 values={values} />);
    fireEvent.change(number(), { target: { value: "10" } });
    expect(slider()).toHaveValue("10");
    expect(picks(container)).toEqual(["59,049 chains", "90 steps"]);
    expect(readout(container)).toContain("Brute force: 59,049 chains. Viterbi: 90 steps.");
  });

  it("the table lists every length and marks the chosen one with a text word, not colour alone", () => {
    const { container } = render(<Intuition132 values={values} />);
    const rows = tableRows(container);
    expect(rows).toHaveLength(10);
    expect(rows[0]).toEqual(["1", "3", "9"]);
    expect(rows[2]).toEqual(["3", "27", "27"]);
    expect(rows[9]).toEqual(["10", "59,049", "90"]);
    const chosen = container.querySelector(".u132-table tr[data-on]");
    expect(chosen.textContent).toContain("chosen");
    expect(container.querySelectorAll(".u132-table tr[data-on]")).toHaveLength(1);
  });

  it("the table is a real table: column headers have scope, the caption names the tag count, and no cell is empty", () => {
    const { container } = render(<Intuition132 values={values} />);
    const table = container.querySelector("table.u132-table");
    expect(table.querySelector("caption").textContent).toBe("Chains and steps for 3 tags");
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads.map((h) => h.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    expect([...table.querySelectorAll("tbody th")].every((h) => h.getAttribute("scope") === "row")).toBe(true);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the chart is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition132 values={values} />);
    const scroller = container.querySelector(".u132-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
  });

  it("Shift with an arrow key moves T by 3 and clamps to 1 and 10 on the slider and the number box", async () => {
    const user = userEvent.setup();
    render(<Intuition132 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("6");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
    fireEvent.change(slider(), { target: { value: "9" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("10");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("10");

    number().focus();
    fireEvent.change(number(), { target: { value: "2" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(number()).toHaveValue(5);
    expect(slider()).toHaveValue("5");
  });

  it("an out-of-range entry shows an alert, sets aria-invalid, and keeps the last good value", () => {
    const { container } = render(<Intuition132 values={values} />);
    fireEvent.change(number(), { target: { value: "11" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 10. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 1 to 10/);
    expect(slider()).toHaveValue("3");
    expect(readout(container)).toContain("Sentence length T = 3");
  });

  it("zero and a fraction are invalid entries too", () => {
    render(<Intuition132 values={values} />);
    fireEvent.change(number(), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 10");
    fireEvent.change(number(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 10");
    expect(slider()).toHaveValue("3");
  });

  it("an emptied number box is mid-edit, not an error: no alert, and blur restores the box", () => {
    render(<Intuition132 values={values} />);
    fireEvent.change(number(), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    fireEvent.blur(number());
    expect(number()).toHaveValue(3);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("the live region speaks on keyboard input and on typing", async () => {
    const user = userEvent.setup();
    render(<Intuition132 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toBe(
      "Sentence length T = 6, 3 tags. Brute force: 729 chains. Viterbi: 54 steps. The chain count is 13.5 times the Viterbi step count.",
    );
    fireEvent.change(number(), { target: { value: "7" } });
    expect(liveText()).toContain("Sentence length T = 7, 3 tags. Brute force: 2,187 chains. Viterbi: 63 steps.");
  });

  it("during a pointer drag the live region waits for release, and the chart still follows the drag", () => {
    const { container } = render(<Intuition132 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "8" } });
    expect(number()).toHaveValue(8);
    expect(picks(container)).toEqual(["6,561 chains", "72 steps"]);
    expect(liveText()).toContain("Sentence length T = 3,");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Sentence length T = 8, 3 tags.");
  });

  it("a blur alone does not end a drag; the window losing focus does", () => {
    render(<Intuition132 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "4" } });
    fireEvent.blur(slider());
    expect(liveText()).toContain("Sentence length T = 3,");
    fireEvent.blur(window);
    expect(liveText()).toContain("Sentence length T = 4, 3 tags.");
  });

  it("the chosen guide and the bigger marker are drawn with data-on, and the markers differ by shape", () => {
    const { container } = render(<Intuition132 values={values} />);
    const chart = container.querySelector("svg.u132-chart");
    expect(chart.querySelectorAll("circle.u132-dot-paths")).toHaveLength(10);
    expect(chart.querySelectorAll("rect.u132-dot-steps")).toHaveLength(10);
    expect(chart.querySelectorAll("path.u132-line-paths")).toHaveLength(1);
    expect(chart.querySelectorAll("path.u132-line-steps")).toHaveLength(1);
    expect(chart.querySelectorAll("[data-on]")).toHaveLength(2);
    expect(chart.querySelector("circle.u132-dot-paths[data-on]")).not.toBeNull();
    expect(chart.querySelector("rect.u132-dot-steps[data-on]")).not.toBeNull();
  });

  it("the legend words name each line by its style, not only by colour", () => {
    const { container } = render(<Intuition132 values={values} />);
    const legend = container.querySelector(".u132-legend").textContent;
    expect(legend).toContain("dashed, round markers");
    expect(legend).toContain("solid, square markers");
  });
});

describe("See figure: trellis table and picture", () => {
  // Filled columns per step: 0, 1, 2, 3, 3, 3 (the table shows one column per word that has been filled).
  const FILLED = [0, 1, 2, 3, 3, 3];
  const numCells = (c) => c.querySelectorAll(".u132s-table .u132s-num").length;
  const notFilled = (c) => [...c.querySelectorAll(".u132s-table td")].filter((td) => td.querySelector(".sr-only")?.textContent === "not filled yet").length;
  const marks = (c, word) => [...c.querySelectorAll(".u132s-table .u132-mark")].map((m) => m.textContent).filter((t) => (word ? t === word : true));
  const pathCells = (c) => c.querySelectorAll('.u132s-table td[data-state="path"]').length;
  const bestCells = (c) => c.querySelectorAll('.u132s-table td[data-state="best"]').length;

  it("at each step the table fills the same number of columns and says not filled yet for the rest", () => {
    for (let s = 0; s < 6; s += 1) {
      const { container, unmount } = render(<See132 step={s} values={values} animate={false} />);
      expect(numCells(container), `step ${s} filled`).toBe(FILLED[s] * 3);
      expect(notFilled(container), `step ${s} empty`).toBe((3 - FILLED[s]) * 3);
      unmount();
    }
  });

  it("the newest column carries now and aria-current at steps 1 to 3, and no marker after that", () => {
    for (const s of [1, 2, 3]) {
      const { container, unmount } = render(<See132 step={s} values={values} animate={false} />);
      const current = container.querySelector('.u132s-table thead th[aria-current="step"]');
      expect(current.textContent).toBe(`${values.s.words[s - 1]}now`);
      unmount();
    }
    const { container } = render(<See132 step={4} values={values} animate={false} />);
    expect(container.querySelector('[aria-current="step"]')).toBeNull();
    expect(marks(container, "now")).toHaveLength(0);
  });

  it("step 1 prints the first column: PRP 0.6000 from start, the other two no path", () => {
    const { container } = render(<See132 step={0} values={values} animate={false} />);
    expect(container.querySelector(".u132s-table tbody").textContent).not.toMatch(/0\.6000/);
    const { container: c1 } = render(<See132 step={1} values={values} animate={false} />);
    const firstRow = c1.querySelectorAll(".u132s-table tbody tr");
    const cellOf = (row, col) => firstRow[row].querySelectorAll("td")[col];
    expect(cellOf(0, 0).querySelector(".u132s-num").textContent).toBe("0.6000");
    expect(cellOf(0, 0).querySelector(".u132s-from").textContent).toBe("start");
    expect(cellOf(1, 0).querySelector(".u132s-from").textContent).toBe("no path");
    expect(cellOf(2, 0).querySelector(".u132s-from").textContent).toBe("no path");
  });

  it("step 2 shows both VB and NN from PRP, with their scores 0.1680 and 0.0300", () => {
    const { container } = render(<See132 step={2} values={values} animate={false} />);
    const rows = [...container.querySelectorAll(".u132s-table tbody tr")];
    const cell = (r, c) => rows[r].querySelectorAll("td")[c];
    expect(cell(1, 1).querySelector(".u132s-num").textContent).toBe("0.1680");
    expect(cell(1, 1).querySelector(".u132s-from").textContent).toBe("from PRP");
    expect(cell(2, 1).querySelector(".u132s-num").textContent).toBe("0.0300");
    expect(cell(2, 1).querySelector(".u132s-from").textContent).toBe("from PRP");
  });

  it("step 3 shows VB 0.0294 and NN 0.0252, both from VB", () => {
    const { container } = render(<See132 step={3} values={values} animate={false} />);
    const rows = [...container.querySelectorAll(".u132s-table tbody tr")];
    const cell = (r, c) => rows[r].querySelectorAll("td")[c];
    expect(cell(1, 2).querySelector(".u132s-num").textContent).toBe("0.0294");
    expect(cell(1, 2).querySelector(".u132s-from").textContent).toBe("from VB");
    expect(cell(2, 2).querySelector(".u132s-num").textContent).toBe("0.0252");
    expect(cell(2, 2).querySelector(".u132s-from").textContent).toBe("from VB");
  });

  it("step 4 marks the best last cell with the word best and the note gives the score", () => {
    const { container } = render(<See132 step={4} values={values} animate={false} />);
    expect(bestCells(container)).toBe(1);
    expect(marks(container, "best")).toHaveLength(1);
    expect(pathCells(container)).toBe(0);
    expect(container.querySelector(".u132s-note").textContent).toBe("Best last tag: VB, score 0.0294.");
  });

  it("step 5 adds on path to the two earlier cells, keeps best on the last, and names the chain", () => {
    const { container } = render(<See132 step={5} values={values} animate={false} />);
    expect(marks(container, "on path")).toHaveLength(2);
    expect(marks(container, "best")).toHaveLength(1);
    expect(pathCells(container)).toBe(2);
    expect(bestCells(container)).toBe(1);
    expect(container.querySelector(".u132s-note").textContent).toBe("Best last tag: VB, score 0.0294. Chain: PRP VB VB.");
  });

  it("the picture is hidden from AT and the table carries every value", () => {
    const { container } = render(<See132 step={5} values={values} animate={false} />);
    const svg = container.querySelector("svg.u132s-picture");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.querySelectorAll("text.u132s-word")).toHaveLength(3);
    expect(svg.querySelectorAll("text.u132s-tag").length).toBe(3);
  });

  it("the picture has tag shapes that differ by form: circle, square, diamond", () => {
    const { container } = render(<See132 step={5} values={values} animate={false} />);
    const shapes = [...container.querySelectorAll("svg.u132s-picture .u132s-node.is-live")].map((n) => n.tagName);
    expect(shapes.slice(0, 3)).toEqual(["circle", "rect", "polygon"]);
    const icons = [...container.querySelectorAll(".u132s-icon")].map((i) => i.getAttribute("aria-hidden"));
    expect(icons).toEqual(["true", "true", "true"]);
  });

  it("the table has the right structure: corner sr-only Tag, column headers, row headers, and no empty td", () => {
    const { container } = render(<See132 step={5} values={values} animate={false} />);
    const table = container.querySelector("table.u132s-table");
    expect(table.querySelector("thead th span.sr-only").textContent).toBe("Tag");
    expect([...table.querySelectorAll("thead th")].slice(1).map((h) => h.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    expect([...table.querySelectorAll("tbody th")].map((h) => h.getAttribute("scope"))).toEqual(["row", "row", "row"]);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the table and picture are not tab stops while they fit", () => {
    const { container } = render(<See132 step={5} values={values} animate={false} />);
    for (const el of container.querySelectorAll(".u132-scroll")) {
      expect(el).not.toHaveAttribute("tabindex");
      expect(el).not.toHaveAttribute("role");
    }
  });

  it("animate=false shows the end state with no motion attribute; a forward step with animate sets motion", () => {
    const { container, rerender } = render(<See132 step={4} values={values} animate={false} />);
    expect(container.querySelector(".u132s").hasAttribute("data-animate")).toBe(false);
    rerender(<See132 step={5} values={values} animate={false} />);
    expect(container.querySelector(".u132s").hasAttribute("data-animate")).toBe(false);
    const { container: c2, rerender: r2 } = render(<See132 step={0} values={values} animate />);
    r2(<See132 step={1} values={values} animate />);
    expect(c2.querySelector(".u132s").hasAttribute("data-animate")).toBe(true);
  });

  it("the table's cell states are named in words: no path, start, from X, best, on path, not filled yet", () => {
    const { container } = render(<See132 step={5} values={values} animate={false} />);
    const text = container.querySelector(".u132s-table").textContent;
    for (const word of ["start", "no path", "from PRP", "from VB", "best", "on path"]) expect(text).toContain(word);
    expect(container.querySelector(".u132s-table").textContent).not.toContain("not filled yet");
  });
});

describe("SeeIt around the trellis: steps, captions and reduced motion", () => {
  const label = "Viterbi trellis: step by step";
  const figure = () => screen.getByRole("figure", { name: label });

  it("walks the six captions with numbers filled in, and Back is disabled on the first step", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See132} values={values} label={label} />);
    expect(errors).not.toHaveBeenCalled();
    expect(within(figure()).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    expect(figure().querySelector(".seeit-caption").textContent).toBe(
      "The trellis has a column for each of the 3 words and a row for each of the 3 tags: 9 cells, none filled yet.",
    );
    const next = () => within(figure()).getByRole("button", { name: "Next" });
    await user.click(next());
    expect(figure().querySelector(".seeit-caption").textContent).toBe("First word: start times emission gives 0.6000 for PRP and zero for the other tags.");
    await user.click(next());
    expect(figure().querySelector(".seeit-caption").textContent).toContain("gets 0.1680");
    expect(figure().querySelector(".seeit-caption").textContent).toContain("both from PRP");
    await user.click(next());
    expect(figure().querySelector(".seeit-caption").textContent).toContain("both from VB");
    await user.click(next());
    expect(figure().querySelector(".seeit-caption").textContent).toBe(
      "The largest score in the last column is 0.0294, in VB: the best chain ends there.",
    );
    await user.click(next());
    expect(figure().querySelector(".seeit-caption").textContent).toBe(
      "Follow the back-pointers from VB to VB to PRP: the tags are PRP VB VB.",
    );
    expect(within(figure()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    expect(figure().querySelector(".seeit-count").textContent).toBe("Step 6 of 6");
  });

  it("Back and the arrow keys step the figure back and forth", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See132} values={values} label={label} />);
    // The figure is not focusable; the arrow shortcut works from the controls inside it.
    within(figure()).getByRole("button", { name: "Next" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(figure().querySelector(".seeit-count").textContent).toBe("Step 3 of 6");
    await user.click(within(figure()).getByRole("button", { name: "Back" }));
    expect(figure().querySelector(".seeit-count").textContent).toBe("Step 2 of 6");
  });

  it("with reduced motion on, a forward step renders without the fade attribute", async () => {
    setMedia(REDUCED, true);
    const user = userEvent.setup();
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See132} values={values} label={label} />);
    await user.click(within(figure()).getByRole("button", { name: "Next" }));
    expect(container.querySelector(".u132s").hasAttribute("data-animate")).toBe(false);
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: at every length the readout, both chart labels, every table cell and the ticks are real numbers", () => {
    const { container } = render(<Intuition132 values={values} />);
    const max = Number(slider().getAttribute("max"));
    for (let t = 1; t <= max; t += 1) {
      fireEvent.change(slider(), { target: { value: String(t) } });
      expect(numberProblems(container, { numeric: ".u132-table td" }), `T = ${t}`).toEqual([]);
      expect(readout(container), `T = ${t}`).toMatch(new RegExp(`^Sentence length T = ${t}, 3 tags\\. Brute force: [\\d,]+ chains\\. Viterbi: [\\d,]+ steps\\.`));
      const labels = picks(container);
      expect(labels, `T = ${t}`).toHaveLength(2);
      expect(labels.some((l) => /^[\d,]+ chains$/.test(l)), `T = ${t}`).toBe(true);
      expect(labels.some((l) => /^[\d,]+ steps$/.test(l)), `T = ${t}`).toBe(true);
      for (const tick of container.querySelectorAll("text.u132-tick")) expect(tick.textContent.trim(), `T = ${t}`).toMatch(/^[\d.,]+[kKMBT]?$|^\d+(e\d+)?$/i);
      expect(badNames(container), `T = ${t}`).toEqual([]);
    }
  });

  it("Intuition: the slider's accessible name is plain text, not MathML", () => {
    render(<Intuition132 values={values} />);
    expect(slider()).toHaveAttribute("aria-label", "Sentence length T");
    expect(screen.getByRole("slider", { name: "Sentence length T" })).toBe(slider());
  });

  it("See: every filled cell and every node value prints four decimals, an unfilled cell prints the dash with its spoken cue, at every step", () => {
    for (let s = 0; s < 6; s += 1) {
      const { container, unmount } = render(<See132 step={s} values={values} animate={false} />);
      expect(numberProblems(container, { numeric: ".u132s-num" }), `step ${s}`).toEqual([]);
      for (const n of container.querySelectorAll(".u132s-num, text.u132s-val")) expect(n.textContent.trim(), `step ${s}`).toMatch(/^\d\.\d{4}$/);
      const filled = Math.min(s, values.T);
      expect(container.querySelectorAll(".u132s-num"), `step ${s}`).toHaveLength(filled * values.nTags);
      expect(container.querySelectorAll("text.u132s-val"), `step ${s}`).toHaveLength(filled * values.nTags);
      for (const td of container.querySelectorAll("tbody td")) {
        if (!td.querySelector(".u132s-num")) expect(td.textContent, `step ${s}`).toBe("—not filled yet");
      }
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition132 values={values} />));
emptyDraftSuite(() => render(<Intuition132 values={values} />));
