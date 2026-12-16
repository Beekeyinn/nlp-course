// 2.3.3 figures through their real components: Intuition (six count boxes, live summary, arrows, readout) and See (six-stage Flow over a TF-IDF Matrix in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u2-3-3.js";
import { subject } from "../../../../js/units/u2/text/u2-3-3.js";
import Intuition233 from "./u2-3-3-intuition.jsx";
import See233 from "./u2-3-3-see.jsx";
import { BLANK_TEXT, REAL_NUMBER } from "../../test/figure-numbers.js";
import { refHits } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const user = userEvent.setup();

const docGroup = (c, doc) => within(c).getByRole("group", { name: `Document ${doc} word counts` });
const countBox = (c, doc, word) => within(docGroup(c, doc)).getByRole("spinbutton", { name: word });
const liveText = (c) => c.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readout = (c) =>
  Object.fromEntries([...c.querySelectorAll("dl.u233-read > div")].map((d) => [d.querySelector("dt").textContent, d.querySelector("dd").textContent]));
const arrowsSvg = (c) => c.querySelector("svg.u233-plot");
const alertOf = (c) => c.querySelector('[role="alert"]');

let errors;
let warns;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
  warns = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  setMedia("(prefers-reduced-motion: reduce)", false);
  document.documentElement.removeAttribute("data-motion");
  vi.restoreAllMocks();
});

describe("Intuition figure: count boxes and live summary", () => {
  it("renders with the real bind() output and logs no console errors or warnings", () => {
    const { container } = render(<Intuition233 values={values} />);
    expect(screen.getByRole("group", { name: "Two documents as vectors" })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
    expect(warns).not.toHaveBeenCalled();
    expect(container.textContent).not.toMatch(/NaN|undefined/);
  });

  it("starts at the worked counts (A 1,1,0 and B 1,0,1) and prints dot 1, lengths 1.4142, angle 60.00 degrees, cosine 0.5000", () => {
    const { container } = render(<Intuition233 values={values} />);
    expect(countBox(container, "A", "cat")).toHaveValue(1);
    expect(countBox(container, "A", "dog")).toHaveValue(1);
    expect(countBox(container, "A", "bird")).toHaveValue(0);
    expect(countBox(container, "B", "cat")).toHaveValue(1);
    expect(countBox(container, "B", "dog")).toHaveValue(0);
    expect(countBox(container, "B", "bird")).toHaveValue(1);
    expect(readout(container)).toEqual({
      "Dot product": "1",
      "Length of A": "1.4142",
      "Length of B": "1.4142",
      Angle: "60.00 degrees",
      Cosine: "0.5000",
    });
    expect(liveText(container)).toBe(
      "Document A [1, 1, 0], document B [1, 0, 1]. Dot product 1. Lengths 1.4142 and 1.4142. Angle 60.00 degrees. Cosine 0.5000.",
    );
  });

  it("each count box has a real name (the word), is a spinbutton with min 0, max 9, step 1, and the six boxes come in tab order", async () => {
    const { container } = render(<Intuition233 values={values} />);
    for (const doc of ["A", "B"]) {
      for (const word of ["cat", "dog", "bird"]) {
        const box = countBox(container, doc, word);
        expect(box).toHaveAttribute("type", "number");
        expect(box).toHaveAttribute("min", "0");
        expect(box).toHaveAttribute("max", "9");
        expect(box).toHaveAttribute("step", "1");
      }
    }
    const boxes = [...container.querySelectorAll("input.u233-num")];
    expect(boxes).toHaveLength(6);
    boxes[0].focus();
    expect(document.activeElement).toBe(boxes[0]);
    for (const b of boxes.slice(1)) {
      await user.tab();
      expect(document.activeElement).toBe(b);
    }
  });

  it("every count box changes at least one printed value when it is edited", async () => {
    for (const doc of ["A", "B"]) {
      for (const word of ["cat", "dog", "bird"]) {
        const { container, unmount } = render(<Intuition233 values={values} />);
        const box = countBox(container, doc, word);
        const before = liveText(container);
        const next = box.value === "0" ? "3" : "0";
        await user.clear(box);
        await user.type(box, next);
        expect(liveText(container), `${doc} ${word}`).not.toBe(before);
        unmount();
      }
    }
  });

  it("typing a valid count updates the vector, the arrow readout and the live text on each keystroke", async () => {
    const { container } = render(<Intuition233 values={values} />);
    const box = countBox(container, "A", "bird");
    await user.clear(box);
    await user.type(box, "2");
    expect(liveText(container)).toContain("Document A [1, 1, 2]");
    expect(readout(container)["Length of A"]).toBe("2.4495");
    expect(liveText(container)).toMatch(/^Document A \[1, 1, 2\]/);
  });

  it("an invalid entry (10, 1.5, -1) shows role=alert, marks the box aria-invalid and keeps the last good count", async () => {
    const { container } = render(<Intuition233 values={values} />);
    const box = countBox(container, "A", "cat");
    for (const bad of ["10", "1.5", "-1"]) {
      await user.clear(box);
      await user.type(box, bad);
      const alert = alertOf(container);
      expect(alert, bad).not.toBeNull();
      expect(alert.textContent).toBe("Use a whole number from 0 to 9. The figure keeps the last good count.");
      expect(box, bad).toHaveAttribute("aria-invalid", "true");
      expect(box, bad).toHaveAttribute("aria-describedby", alert.id);
      expect(liveText(container), bad).toContain("Document A [1, 1, 0]");
    }
  });

  it("an empty draft is mid-edit, not an error: no alert and the last good count stays in the summary", async () => {
    const { container } = render(<Intuition233 values={values} />);
    const box = countBox(container, "B", "dog");
    await user.clear(box);
    expect(alertOf(container)).toBeNull();
    expect(box).not.toHaveAttribute("aria-invalid");
    expect(liveText(container)).toContain("document B [1, 0, 1]");
  });

  it("blur restores the mirrored count and removes the alert", async () => {
    const { container } = render(<Intuition233 values={values} />);
    const box = countBox(container, "A", "dog");
    await user.clear(box);
    await user.type(box, "12");
    expect(alertOf(container)).not.toBeNull();
    fireEvent.blur(box);
    expect(box).toHaveValue(1);
    expect(alertOf(container)).toBeNull();
    expect(box).not.toHaveAttribute("aria-invalid");
  });

  it("a zero vector (document A all 0) has no arrow: cosine and angle read undefined, the note appears, and nothing prints NaN", async () => {
    const { container } = render(<Intuition233 values={values} />);
    for (const word of ["cat", "dog", "bird"]) {
      const box = countBox(container, "A", word);
      await user.clear(box);
      await user.type(box, "0");
    }
    expect(readout(container).Angle).toBe("undefined");
    expect(readout(container).Cosine).toBe("undefined");
    expect(readout(container)["Length of A"]).toBe("0.0000");
    expect(container.querySelector(".u233-note")).not.toBeNull();
    expect(container.querySelector(".u233-fill")).toBeNull();
    expect(container.querySelector(".u233-line-a")).toBeNull();
    expect(container.querySelector(".u233-line-b")).not.toBeNull();
    expect(arrowsSvg(container).getAttribute("aria-label")).toMatch(/at least one document has all counts 0/);
    expect(container.textContent).not.toMatch(/NaN/);
    expect(liveText(container)).toBe("Document A [0, 0, 0], document B [1, 0, 1]. Cosine undefined, because a vector of zeros has no length to divide by.");
  });

  it("identical vectors (A set to B) give angle 0.00 degrees and cosine 1.0000, with no angle arc and no NaN", async () => {
    const { container } = render(<Intuition233 values={values} />);
    await user.clear(countBox(container, "A", "dog"));
    await user.type(countBox(container, "A", "dog"), "0");
    await user.clear(countBox(container, "A", "bird"));
    await user.type(countBox(container, "A", "bird"), "1");
    expect(readout(container).Angle).toBe("0.00 degrees");
    expect(readout(container).Cosine).toBe("1.0000");
    expect(container.querySelector(".u233-arc")).toBeNull();
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("orthogonal vectors (A cat only, B dog only) give cosine 0.0000 and angle 90.00 degrees, with both arrows drawn", async () => {
    const { container } = render(<Intuition233 values={values} />);
    await user.clear(countBox(container, "A", "dog"));
    await user.type(countBox(container, "A", "dog"), "0");
    await user.clear(countBox(container, "B", "cat"));
    await user.type(countBox(container, "B", "cat"), "0");
    await user.clear(countBox(container, "B", "bird"));
    await user.type(countBox(container, "B", "bird"), "0");
    await user.clear(countBox(container, "B", "dog"));
    await user.type(countBox(container, "B", "dog"), "1");
    expect(readout(container)["Dot product"]).toBe("0");
    expect(readout(container).Cosine).toBe("0.0000");
    expect(readout(container).Angle).toBe("90.00 degrees");
    expect(container.querySelector(".u233-line-a")).not.toBeNull();
    expect(container.querySelector(".u233-line-b")).not.toBeNull();
  });

  it("the arrows are told apart by more than hue: A is a solid line with a round tip, B a dashed line with a square tip, both lettered", () => {
    const { container } = render(<Intuition233 values={values} />);
    const svg = arrowsSvg(container);
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Arrows for documents A and B, 60.00 degrees apart");
    expect(container.querySelector("line.u233-line-a")).not.toBeNull();
    expect(container.querySelector("circle.u233-tip-a")).not.toBeNull();
    expect(container.querySelector("line.u233-line-b")).not.toBeNull();
    expect(container.querySelector("rect.u233-tip-b")).not.toBeNull();
    const tags = [...container.querySelectorAll("text.u233-tag")].map((t) => t.textContent);
    expect(tags).toEqual(["A", "B"]);
  });

  it("the cosine bar is hidden from assistive tech, and the readout is a definition list", () => {
    const { container } = render(<Intuition233 values={values} />);
    expect(container.querySelector("svg.u233-svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("dl.u233-read")).not.toBeNull();
    expect(container.querySelectorAll("dl.u233-read dt")).toHaveLength(5);
  });

  it("the live region is polite and atomic, and the sr-only summary is the only live text", () => {
    const { container } = render(<Intuition233 values={values} />);
    const live = container.querySelectorAll('[aria-live="polite"]');
    expect(live).toHaveLength(1);
    expect(live[0]).toHaveAttribute("aria-atomic", "true");
    expect(live[0]).toHaveClass("sr-only");
  });

  it("the reset button restores the worked counts and clears any draft or alert", async () => {
    const { container } = render(<Intuition233 values={values} />);
    const box = countBox(container, "B", "cat");
    await user.clear(box);
    await user.type(box, "11");
    expect(alertOf(container)).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(countBox(container, "B", "cat")).toHaveValue(1);
    expect(alertOf(container)).toBeNull();
    expect(liveText(container)).toContain("document B [1, 0, 1]");
  });

  it("every printed number is a real number string (or the plain word undefined with its note) at the start and after each box", async () => {
    const { container } = render(<Intuition233 values={values} />);
    const check = (when) => {
      const r = readout(container);
      expect(r["Dot product"], when).toMatch(/^\d+$/);
      expect(r["Length of A"], when).toMatch(/^\d+\.\d{4}$/);
      expect(r["Length of B"], when).toMatch(/^\d+\.\d{4}$/);
      if (r.Cosine === "undefined") {
        expect(r.Angle, when).toBe("undefined");
        expect(container.querySelector(".u233-note"), when).not.toBeNull();
      } else {
        expect(r.Cosine, when).toMatch(/^-?\d+\.\d{4}$/);
        expect(r.Angle, when).toMatch(/^\d+\.\d{2} degrees$/);
      }
      const plain = container.cloneNode(true);
      plain.querySelectorAll('.u233-note, [aria-live], dd').forEach((n) => n.remove()); // "undefined" is the intended copy for a zero vector
      expect(plain.textContent, when).not.toMatch(BLANK_TEXT);
      expect(container.textContent, when).not.toMatch(/NaN|Infinity/);
    };
    check("start");
    const edits = [["A", "cat", "3"], ["B", "dog", "5"], ["A", "bird", "9"], ["A", "cat", "0"], ["A", "dog", "0"], ["A", "bird", "0"], ["A", "cat", "2"], ["B", "cat", "0"], ["B", "bird", "0"], ["B", "dog", "0"]];
    for (const [doc, w, v] of edits) {
      fireEvent.change(countBox(container, doc, w), { target: { value: v } });
      check(`${doc} ${w} = ${v}`);
    }
  });

  it("no printed text carries slide, lecture or class-material wording", () => {
    const { container } = render(<Intuition233 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });

  it("the figure's visible text carries no slide, lecture, class-material or sample-exam wording", () => {
    const { container } = render(<Intuition233 values={values} />);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });
});

describe("See figure: six-stage Flow over the TF-IDF Matrix in SeeIt", () => {
  const steps = subject.seeIt.steps;
  const labelFor = "Ranking documents by cosine: step by step";
  const renderSee = (props = {}) => render(<SeeIt steps={steps} Figure={See233} values={values} label={labelFor} {...props} />);
  const caption = (c) => c.querySelector(".seeit-caption").textContent;
  const matrixOf = (c) => c.querySelector("table.matrix");
  const rowsOf = (c) =>
    within(matrixOf(c))
      .getAllByRole("row")
      .map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));
  const activeBox = (c) => [...c.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((n) => n.textContent);
  const activePackets = (c) => [...c.querySelectorAll(".flow-packet[data-active]")].map((p) => p.textContent);
  const next = () => user.click(screen.getByRole("button", { name: "Next" }));

  it("renders with the real bind() output and logs no console errors or warnings", () => {
    const { container } = renderSee();
    expect(errors).not.toHaveBeenCalled();
    expect(warns).not.toHaveBeenCalled();
    expect(container.textContent).not.toMatch(/NaN|undefined/);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
  });

  it("the six boxes read in order, and the Flow names its six stages", () => {
    const { container } = renderSee();
    const labels = [...container.querySelectorAll(".flow-box .flow-label")].map((n) => n.textContent);
    expect(labels).toEqual(["Vectorise", "Dot product", "Lengths", "Cosine", "Other documents", "Rank"]);
    expect(container.querySelector(".flow")).toHaveAttribute("aria-label", "Ranking documents by cosine, six stages");
  });

  it("step 1 captions the query weights, and the matrix shows the query row with 0.0880 and 0.2386", async () => {
    const { container } = renderSee();
    expect(caption(container)).toBe(
      "Give the query a weight on each word: TF 0.5000 times the IDF gives 0.0880 for AI and 0.2386 for amazing, and 0 for every other word.",
    );
    expect(rowsOf(container)[0]).toEqual(["Vector", "I", "like", "NLP", "AI", "is", "amazing", "Cosine with the query"]);
    expect(rowsOf(container)[1]).toEqual(["Query", "0.0000", "0.0000", "0.0000", "0.0880", "0.0000", "0.2386", "n/a"]);
    // DOM rows: header 0, Query 1, Doc 1 2, Doc 2 3, Doc 3 4. Doc 1 = I, like, NLP only.
    expect(rowsOf(container)[2]).toEqual(["Doc 1", "0.0587", "0.0587", "0.1590", "0.0000", "0.0000", "0.0000", "not yet"]);
  });

  it("each step shows its active box and the packet on the arrow into it: step 1 Vectorise, step 2 Dot product with q·d3 weights, and so on", async () => {
    const { container } = renderSee();
    const expected = [
      ["Vectorise", []],
      ["Dot product", ["q: 6 weights"]],
      ["Lengths", ["q·d₃: 1 value"]],
      ["Cosine", ["2 lengths"]],
      ["Other documents", ["cosine: 1 value"]],
      ["Rank", ["scores: 3 values"]],
    ];
    for (let i = 0; i < expected.length; i += 1) {
      expect(activeBox(container), `step ${i + 1} box`).toEqual([expected[i][0]]);
      expect(activePackets(container), `step ${i + 1} packets`).toEqual(expected[i][1]);
      if (i < expected.length - 1) await next();
    }
  });

  it("the Matrix cosine column fills in step by step: Doc 3 from step 4, the others from step 5, Rank from step 6", async () => {
    const { container } = renderSee();
    expect(rowsOf(container)[4]).toEqual(["Doc 3", "0.0000", "0.0000", "0.0000", "0.0587", "0.1590", "0.1590", "not yet"]);
    for (let i = 0; i < 3; i += 1) await next();
    // DOM rows: header 0, Query 1, Doc 1 2, Doc 2 3, Doc 3 4.
    // Step 4: Doc 3 cosine appears on its marked cell; Doc 1 and Doc 2 are not yet.
    expect(rowsOf(container)[4].at(-1)).toBe("Marked 0.7293");
    expect(rowsOf(container)[2].at(-1)).toBe("not yet");
    expect(rowsOf(container)[3].at(-1)).toBe("not yet");
    expect(caption(container)).toBe("Divide the dot product by both lengths: the cosine with Doc 3 is 0.7293.");
    expect(container.querySelector("td[data-highlight]")).not.toBeNull();
    expect(container.querySelector("td[data-highlight]").textContent).toContain("Marked");
    await next();
    expect(rowsOf(container)[3].at(-1)).toBe("0.1999");
    expect(rowsOf(container)[2].at(-1)).toBe("0.0000");
    expect(container.querySelector("td[data-highlight]")).toBeNull();
    expect(rowsOf(container)[0]).not.toContain("Rank");
    await next();
    expect(rowsOf(container)[0]).toEqual(["Vector", "I", "like", "NLP", "AI", "is", "amazing", "Cosine with the query", "Rank"]);
    expect(rowsOf(container)[1].at(-1)).toBe("n/a");
    expect(rowsOf(container)[2].at(-1)).toBe("3");
    expect(rowsOf(container)[3].at(-1)).toBe("2");
    expect(rowsOf(container)[4].at(-1)).toBe("1");
    expect(rowsOf(container)[2].at(-2)).toBe("0.0000");
    expect(rowsOf(container)[4].at(-2)).toBe("0.7293");
  });

  it("step 3 says the two lengths come from weights rounded to 4 decimals, so 0.2324 is not read as the exact length", async () => {
    const { container } = renderSee();
    for (let i = 0; i < 2; i += 1) await next();
    expect(caption(container)).toBe("Take the length of the query, 0.2543, and of Doc 3, 0.2324 (from weights rounded to 4 decimals).");
  });

  it("every Matrix number is a real number string, or one of the plain words (not yet, n/a), at every step", async () => {
    const { container } = renderSee();
    for (let step = 0; step < 6; step += 1) {
      const cells = [...matrixOf(container).querySelectorAll("tbody td")].map((td) => td.textContent.replace(/^Marked /, ""));
      expect(cells.length, `step ${step}`).toBeGreaterThan(0);
      for (const t of cells) expect(REAL_NUMBER.test(t) || t === "not yet" || t === "n/a", `step ${step}: ${t}`).toBe(true);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      if (step < 5) await next();
    }
  });

  it("Back and Next step through all six captions; the ends are aria-disabled, not disabled", async () => {
    const { container } = renderSee();
    const back = screen.getByRole("button", { name: "Back" });
    expect(back).toHaveAttribute("aria-disabled", "true");
    expect(back).not.toBeDisabled();
    for (let i = 1; i < 6; i += 1) await next();
    expect(screen.getByText("Step 6 of 6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    expect(caption(container)).toBe("Sort from the highest cosine to the lowest: Doc 3, Doc 2, Doc 1.");
  });

  it("the arrow keys on the figure step forward and back", async () => {
    const { container } = renderSee();
    const fig = container.querySelector("figure.seeit");
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(screen.getByText("Step 2 of 6")).toBeInTheDocument();
    fireEvent.keyDown(fig, { key: "ArrowLeft" });
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
  });

  it("animate=false shows the end state directly: Rank column, Rank box active, last packet active", () => {
    const { container } = render(<See233 step={5} values={values} animate={false} />);
    expect(rowsOf(container)[0]).toContain("Rank");
    expect(activeBox(container)).toEqual(["Rank"]);
    expect(activePackets(container)).toEqual(["scores: 3 values"]);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("reduced motion: after a forward step the dot is drawn but does not move (no flow-dot-move class)", async () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = renderSee();
    await next();
    expect(container.querySelectorAll(".flow-dot").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("without reduced motion a forward step moves the dot (flow-dot-move present)", async () => {
    const { container } = renderSee();
    await next();
    expect(container.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
  });

  it("the Matrix is a real table: a caption, a col th for each column, a row th for each row, and no empty cell", async () => {
    const { container } = renderSee();
    for (let i = 0; i < 5; i += 1) await next();
    const t = matrixOf(container);
    expect(t.querySelector("caption").textContent).toBe("TF-IDF weights of the query and the three documents");
    t.querySelectorAll("thead th").forEach((h) => expect(h).toHaveAttribute("scope", "col"));
    t.querySelectorAll("tbody th").forEach((h) => expect(h).toHaveAttribute("scope", "row"));
    expect(t.querySelector("thead th .sr-only").textContent).toBe("Vector");
    t.querySelectorAll("td").forEach((td) => expect(td.textContent.trim()).not.toBe(""));
  });

  it("the Matrix scroller is not focusable or named while it fits (jsdom measures no overflow)", () => {
    const { container } = renderSee();
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
  });

  it("the marked cell is named by its word and border, never by colour alone", async () => {
    const { container } = renderSee();
    for (let i = 0; i < 3; i += 1) await next();
    const mark = container.querySelector("td[data-highlight] .matrix-mark");
    expect(mark).not.toBeNull();
    expect(mark.textContent).toBe("Marked");
  });

  it("the See figure's visible text carries no slide, lecture, class-material or sample-exam wording", async () => {
    const { container } = renderSee();
    for (let i = 0; i < 5; i += 1) await next();
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });

  it("the Flow boxes open their maths panel from a click (MathPanel dialog with the box title) and close on Escape", async () => {
    const { container } = renderSee();
    const box = container.querySelector('.flow-box[aria-haspopup="dialog"]');
    expect(box.tagName).toBe("BUTTON");
    // jsdom does not load figures.css (the box's pointer-events:auto), so user-event refuses the xyflow wrapper's none.
    // fireEvent still exercises onOpen; the browser pass does the real mouse click.
    fireEvent.click(box);
    const dialog = document.querySelector("dialog.mathpanel");
    expect(dialog).toHaveAttribute("open");
    expect(within(dialog).getByText("Vectorise the query")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(document.querySelector("dialog.mathpanel")).not.toHaveAttribute("open");
  });
});

emptyDraftSuite(() => render(<Intuition233 values={values} />));
