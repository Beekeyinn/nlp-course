// 2.3.2 figures through their real components: Intuition (DF slider, number box, bars, squares, live summary) and See (two-lane Flow + Matrix in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-3-2.js";
import { subject } from "../../../../js/units/u2/text/u2-3-2.js";
import Intuition232 from "./u2-3-2-intuition.jsx";
import See232 from "./u2-3-2-see.jsx";
import { fill } from "../../../../js/shared/fill.js";
import { refHits } from "../../../../tests/lib/patterns.js";
import { BLANK_TEXT, PLAIN_NAME, notReal, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const N = 10; // Intuition slider collection size (SLIDER_N)
const slider = () => screen.getByRole("slider", { name: /Documents that contain the word/ });
const number = () => screen.getByRole("spinbutton", { name: "Document frequency as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const printed = (c) => [...c.querySelectorAll(".u232-val")].map((el) => el.textContent);
const sumLine = (c) => c.querySelector(".u232-sum").textContent;
const squares = (c) => [...c.querySelectorAll(".u232-docs rect")].map((r) => r.getAttribute("class"));

let errors = [];
let spy;
beforeEach(() => {
  errors = [];
  spy = vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => spy.mockRestore());

describe("Intuition figure: DF slider, number box, printed bars and squares", () => {
  it("renders with no console errors; the slider is 1..10 and starts at DF 1; the number box mirrors it", () => {
    const { container } = render(<Intuition232 values={values} />);
    expect(errors).toEqual([]);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "1");
    expect(slider()).toHaveAttribute("max", String(N));
    expect(slider()).toHaveValue("1");
    expect(number()).toHaveValue(1);
    expect(container.querySelector(".u232-line").textContent).toContain("It is in 1 of 10 documents.");
  });

  it("prints TF, IDF and TF-IDF beside their bars; TF is 0.2000 and the product line matches", () => {
    const { container } = render(<Intuition232 values={values} />);
    const [tf, idf, w] = printed(container);
    expect(tf).toBe("0.2000");
    // IDF here is log10(10 / 1) = 1 (the slider collection is 10 documents, not the 3-document worked example).
    expect(idf).toBe("1.0000");
    expect(w).toBe("0.2000");
    expect(sumLine(container)).toBe("TF-IDF = 0.2000 × 1.0000 = 0.2000");
  });

  it("the bars and the printed values are a real list with an accessible name", () => {
    const { container } = render(<Intuition232 values={values} />);
    const list = screen.getByRole("list", { name: "TF, IDF and their product" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(container.querySelectorAll(".u232-svg")).toHaveLength(3);
    container.querySelectorAll(".u232-svg").forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });

  it("the squares are hidden from AT; filled squares equal DF, and their count is N", () => {
    const { container } = render(<Intuition232 values={values} />);
    expect(container.querySelector(".u232-docs")).toHaveAttribute("aria-hidden", "true");
    const cls = squares(container);
    expect(cls).toHaveLength(N);
    expect(cls.filter((c) => c === "u232-in")).toHaveLength(1);
  });

  it("Shift with an arrow moves DF by 5 and clamps at 1 and 10", async () => {
    const user = userEvent.setup();
    render(<Intuition232 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("6");
    expect(number()).toHaveValue(6);
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue(String(N));
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
  });

  it("typing a DF in the number box moves the slider and changes IDF and TF-IDF; DF 4 gives IDF 0.3979", () => {
    const { container } = render(<Intuition232 values={values} />);
    fireEvent.change(number(), { target: { value: "4" } });
    expect(slider()).toHaveValue("4");
    expect(printed(container)[1]).toBe("0.3979"); // log10(10 / 4)
    expect(printed(container)[2]).toBe("0.0796"); // 0.2 x 0.3979
    expect(container.querySelectorAll(".u232-in")).toHaveLength(4);
  });

  it("every control changes a printed output: moving the slider to 10 flattens the score to 0", () => {
    const { container } = render(<Intuition232 values={values} />);
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(printed(container)).toEqual(["0.2000", "0.0000", "0.0000"]);
    expect(container.querySelector(".u232-flat").textContent).toContain("IDF and TF-IDF are 0");
    expect(sumLine(container)).toBe("TF-IDF = 0.2000 × 0.0000 = 0.0000");
  });

  it("an out-of-range entry shows an alert, keeps the last good value, and blur clears the alert", () => {
    const { container } = render(<Intuition232 values={values} />);
    fireEvent.change(number(), { target: { value: "11" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 10. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 1 to 10/);
    expect(slider()).toHaveValue("1");
    expect(printed(container)[1]).toBe("1.0000");
    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(1);
  });

  it("a fraction is an invalid entry; an emptied number box is mid-edit and raises no alert", async () => {
    const user = userEvent.setup();
    render(<Intuition232 values={values} />);
    fireEvent.change(number(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 10");
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("1");
  });

  it("the polite live summary speaks DF, TF, IDF and TF-IDF, and updates on keyboard input", async () => {
    const user = userEvent.setup();
    render(<Intuition232 values={values} />);
    expect(liveText()).toBe("In 1 of 10 documents. TF 0.2000, IDF 1.0000, TF-IDF 0.2000.");
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toBe("In 6 of 10 documents. TF 0.2000, IDF 0.2218, TF-IDF 0.0444.");
  });

  it("the live summary says the score is 0 when the word is in every document", () => {
    render(<Intuition232 values={values} />);
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(liveText()).toContain("The word is in every document, so the score is 0.");
  });

  it("during a pointer drag the live summary waits for release; releasing the pointer speaks the new value", () => {
    render(<Intuition232 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "7" } });
    expect(number()).toHaveValue(7);
    expect(liveText()).toContain("In 1 of 10 documents.");
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("In 7 of 10 documents.");
  });
});

describe("Intuition figure: one N on the page, plain names, cross-control drag, printed numbers", () => {
  it("the Intuition text and the figure agree: both use N = 10 and print the same IDF and TF-IDF at the start", () => {
    const { container } = render(<Intuition232 values={values} />);
    const text = fill(subject.intuition.text, values);
    const [tf, idf, w] = printed(container);
    expect(text).toContain(`its TF is ${tf}.`);
    expect(text).toContain(`its IDF is ${idf} and its TF-IDF is ${w}.`);
    expect(text).toContain(`In a collection of ${N} documents where only ${number().value} contains it`);
    expect(container.querySelector(".u232-line").textContent).toContain(`of ${N} documents`);
    expect(text).not.toMatch(/three/i);
  });

  it("the range has a plain accessible name: no raw TeX and no spoken maths from the label", () => {
    render(<Intuition232 values={values} />);
    expect(slider()).toHaveAccessibleName("Documents that contain the word");
    expect(slider()).toHaveAccessibleName(PLAIN_NAME);
    expect(number()).toHaveAccessibleName(PLAIN_NAME);
    expect(slider()).toHaveAttribute("aria-label", "Documents that contain the word");
  });

  it("keyboard focus on the number box, then a mouse drag of the slider: silent until pointerup", () => {
    render(<Intuition232 values={values} />);
    number().focus();
    fireEvent.pointerDown(slider());
    fireEvent.blur(number()); // focus moves to the slider on mousedown
    slider().focus();
    const before = liveText();
    fireEvent.change(slider(), { target: { value: "5" } });
    fireEvent.change(slider(), { target: { value: "8" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("In 8 of 10 documents.");
  });

  it("pointer cancel also ends a drag and speaks", () => {
    render(<Intuition232 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "6" } });
    expect(liveText()).toContain("In 1 of 10 documents.");
    fireEvent(window, new Event("pointercancel"));
    expect(liveText()).toContain("In 6 of 10 documents.");
  });

  it("every printed number is a real number string at the start and after each control", () => {
    const { container } = render(<Intuition232 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u232-val"), when).toEqual([]);
      expect(sumLine(container), when).toMatch(/^TF-IDF = \d\.\d{4} × \d\.\d{4} = \d\.\d{4}$/);
      expect(container.querySelector(".u232-line").textContent, when).toMatch(/^The word occurs 1 time in a 5-word document, so its TF is \d\.\d{4}\. It is in \d+ of 10 documents\.$/);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const v of ["2", "5", "9", "10", "1"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["3", "10", "1"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
  });

  it("no printed text carries slide, lecture or class-material wording", () => {
    const { container } = render(<Intuition232 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });
});

describe("See figure: two-lane Flow and the matrix below it", () => {
  const STAGES = ["Documents", "Count matrix", "TF", "DF", "IDF", "TF × IDF"];
  const PACKETS = ["word lists: 3", "counts: 3 × 6", "counts: 3 × 6", "DF: 1 × 6", "TF: 3 × 6", "IDF: 1 × 6"];
  // Box and arrows lit at each step (step 0 lights only the first box, no arrow).
  // Edge indices in EDGES order (e0 = 0 ... e5 = 5): the arrow into the current box lights.
  // Edge indices into EDGE_IDS (the figure's edge order; PACKETS follows the same order).
  const EDGE_IDS = ["e0", "e1", "e2", "e3", "e4", "e5"];
  const LIT_EDGES = [[], [0], [1], [2], [3], [4, 5]];
  const CAPTIONS = [
    "Documents",
    "Counts of each word in each document",
    "TF: each count over its document length",
    "Counts, then DF: the documents that contain each word",
    "DF, then IDF: log10 of N over DF",
    "TF-IDF: each TF times the IDF of its word",
  ];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const caption = () => document.querySelector(".u232-table caption")?.textContent;

  it("renders with no console errors; six boxes in order; two lanes (TF row above the DF/IDF row)", () => {
    render(<See232 step={0} values={values} animate={false} />);
    expect(errors).toEqual([]);
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const pos = nodes.map((n) => ({
      x: Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]),
      y: Number(/,\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]),
    }));
    expect(pos.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    // DF and IDF (indices 3, 4) sit one lane below the TF lane (index 2).
    expect(pos[3].y).toBeGreaterThan(pos[2].y);
    expect(pos[4].y).toBeGreaterThan(pos[2].y);
    expect(pos[5].y).toBe(pos[2].y);
  });

  it("draws the six packet labels in order with live sizes, one per arrow", () => {
    render(<See232 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(6);
  });

  it("at each step the current box is aria-current and exactly the arrows into it light", () => {
    for (let s = 0; s < STAGES.length; s += 1) {
      const { unmount } = render(<See232 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = [...document.querySelectorAll(".flow-edge[data-active]")].map((el) => EDGE_IDS.indexOf(el.dataset.edge));
      expect(lit, `step ${s} arrows`).toEqual(LIT_EDGES[s]);
      const litPackets = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(litPackets, `step ${s} packets`).toEqual(LIT_EDGES[s].map((i) => PACKETS[i]));
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    const { unmount } = render(<See232 step={0} values={values} animate={false} />);
    const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
    expect(subs()[0]).toBe("3 documents");
    expect(subs()[2]).toBe("count / length");
    unmount();
    render(<See232 step={2} values={values} animate={false} />);
    expect([...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent)[2]).toBe("NLP: 0.3333");
  });

  it("each step shows the matching caption-table with a real table, a named caption and a sr-only corner", () => {
    for (let s = 0; s < STAGES.length; s += 1) {
      const { unmount, container } = render(<See232 step={s} values={values} animate={false} />);
      expect(caption(), `step ${s}`).toBe(CAPTIONS[s]);
      const table = container.querySelector("table.matrix");
      expect(table.querySelector("thead th").textContent).toBe("Row");
      expect(table.querySelectorAll("th[scope='col']").length).toBeGreaterThan(0);
      expect(table.querySelectorAll("td:empty")).toHaveLength(0);
      unmount();
    }
  });

  it("the TF-IDF table prints every cell, shades by the sqrt heat scale, and carries the key line", () => {
    const { container } = render(<See232 step={5} values={values} animate={false} />);
    const heat = [...container.querySelectorAll(".u232-heat")];
    expect(heat).toHaveLength(values.N * values.V);
    expect(heat.map((h) => h.textContent)).toContain("0.1590");
    expect(heat.map((h) => h.textContent)).toContain("0");
    expect(container.querySelector(".u232-note").textContent).toContain("Every cell prints its value.");
    heat.forEach((h) => expect(h.style.getPropertyValue("--heat")).toMatch(/%$/));
  });

  it("the highlighted NLP cell in Doc 1 is marked in the word as well as the border", () => {
    const { container } = render(<See232 step={5} values={values} animate={false} />);
    const marked = container.querySelectorAll("table.matrix td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].textContent).toContain("Marked");
    expect(marked[0].textContent).toContain("0.1590");
  });

  it("SeeIt walks six captions filled with the numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See232} values={values} label="TF-IDF: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[2]).toContain("0.3333");
    expect(captions[4]).toContain("0.4771");
    expect(captions[5]).toContain("0.1590");
    expect(errors).toEqual([]);
  });

  it("animate=false shows the end state: last step lights both arrows and the product box", () => {
    const { container } = render(<See232 step={5} values={values} animate={false} />);
    expect(container.querySelectorAll(".flow-edge[data-active]")).toHaveLength(2);
    expect(current()).toEqual(["TF × IDF"]);
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 6; step += 1) {
      const { container, unmount } = render(<See232 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition232 values={values} />));
emptyDraftSuite(() => render(<Intuition232 values={values} />));
