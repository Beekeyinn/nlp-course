// 3.1.1 figures through their real components: Intuition (three class scores, number boxes, softmax table, live summary) and See (five-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u3-1-1.js";
import { subject } from "../../../../js/units/u3/text/u3-1-1.js";
import Intuition311 from "./u3-1-1-intuition.jsx";
import See311 from "./u3-1-1-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const sliderN = (n) => screen.getByRole("slider", { name: `Score for class ${n}` });
const numberN = (n) => screen.getByRole("spinbutton", { name: `Score for class ${n} as a number` });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const cellsOf = (tr) => [...tr.querySelectorAll("th,td")].map((c) => c.textContent);
const bodyRows = (c) => within(c.querySelector(".u311-table tbody")).getAllByRole("row").map(cellsOf);
const footRow = (c) => cellsOf(c.querySelector(".u311-table tfoot tr"));

// Independent reference for the live summary, plain Math.
const say = (z) => {
  const e = z.map((x) => Math.exp(x));
  const t = e.reduce((a, b) => a + b, 0);
  const p = e.map((x) => (x / t).toFixed(4));
  const total = e.map((x) => x / t).reduce((a, b) => a + b, 0).toFixed(4);
  return `Scores ${z.join(", ")}. Softmax shares ${p.join(", ")}. They add up to ${total}.`;
};
const START = say([2, 1, 0]);
const STAGE_ORDER = ["Tokens", "Embedding", "Hidden layers", "Output scores", "Softmax"];

// Console output is a failure: figures must render clean.
let logged;
beforeEach(() => {
  logged = [];
  vi.spyOn(console, "error").mockImplementation((...a) => logged.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => logged.push(a.join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intuition figure: class scores, number boxes and the softmax table", () => {
  it("renders with no console errors or warnings", () => {
    render(<Intuition311 values={values} />);
    expect(logged).toEqual([]);
  });

  it("is a group named for the shares, with three labelled sliders and three labelled number boxes", () => {
    render(<Intuition311 values={values} />);
    expect(screen.getByRole("group", { name: "Softmax shares from three class scores" })).toBeInTheDocument();
    for (const n of [1, 2, 3]) {
      expect(sliderN(n)).toHaveAttribute("type", "range");
      expect(sliderN(n)).toHaveAttribute("min", "-5");
      expect(sliderN(n)).toHaveAttribute("max", "5");
      expect(sliderN(n)).toHaveAttribute("step", "0.5");
      expect(numberN(n)).toHaveAttribute("min", "-5");
      expect(numberN(n)).toHaveAttribute("max", "5");
    }
  });

  it("starts at the worked scores 2, 1, 0 and prints the exact softmax table", () => {
    const { container } = render(<Intuition311 values={values} />);
    expect(sliderN(1)).toHaveValue("2");
    expect(sliderN(2)).toHaveValue("1");
    expect(sliderN(3)).toHaveValue("0");
    expect(bodyRows(container)).toEqual([
      ["Class 1", "2", "7.3891", "0.6652"],
      ["Class 2", "1", "2.7183", "0.2447"],
      ["Class 3", "0", "1.0000", "0.0900"],
    ]);
    expect(footRow(container)).toEqual(["Total", "11.1073", "1.0000"]);
  });

  it("the live summary starts with the worked shares and their total", () => {
    render(<Intuition311 values={values} />);
    expect(liveText()).toBe(START);
    expect(liveText()).toBe("Scores 2, 1, 0. Softmax shares 0.6652, 0.2447, 0.0900. They add up to 1.0000.");
  });

  it("every control changes at least one printed value: each slider and each number box", () => {
    for (const n of [1, 2, 3]) {
      const { container, unmount } = render(<Intuition311 values={values} />);
      const before = container.querySelector(".u311-table").textContent;
      fireEvent.change(sliderN(n), { target: { value: "3" } });
      expect(container.querySelector(".u311-table").textContent, `slider ${n}`).not.toBe(before);
      unmount();
    }
    for (const n of [1, 2, 3]) {
      const { container, unmount } = render(<Intuition311 values={values} />);
      const before = container.querySelector(".u311-table").textContent;
      fireEvent.change(numberN(n), { target: { value: "-2" } });
      expect(container.querySelector(".u311-table").textContent, `number ${n}`).not.toBe(before);
      unmount();
    }
  });

  it("the number box and slider stay in sync, and the table follows both", () => {
    const { container } = render(<Intuition311 values={values} />);
    fireEvent.change(numberN(2), { target: { value: "3" } });
    expect(sliderN(2)).toHaveValue("3");
    expect(bodyRows(container)[1]).toEqual(["Class 2", "3", "20.0855", expect.any(String)]);
    expect(bodyRows(container)[1][2]).toBe("20.0855");
    fireEvent.change(sliderN(2), { target: { value: "1.5" } });
    expect(numberN(2)).toHaveValue(1.5);
    expect(bodyRows(container)[1][1]).toBe("1.5");
  });

  it("every printed number is a real number string at the start and after changing each control", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition311 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u311-n"), when).toEqual([]);
      expect(container.querySelectorAll(".u311-n"), when).toHaveLength(11); // 3 scores + 3 exps + 3 shares + 2 totals
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const n of [1, 2, 3]) {
      fireEvent.change(numberN(n), { target: { value: String(n - 4) } });
      check(`number ${n}`);
      fireEvent.change(sliderN(n), { target: { value: "2.5" } });
      check(`slider ${n}`);
    }
    await user.click(screen.getByRole("button", { name: "Reset to the worked scores" }));
    check("reset");
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition311 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("a fraction in steps of 0.5 is a valid entry (no alert)", () => {
    render(<Intuition311 values={values} />);
    fireEvent.change(numberN(1), { target: { value: "1.5" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(sliderN(1)).toHaveValue("1.5");
  });

  it("Shift with an arrow key moves a score by 2 and clamps at -5 and 5", async () => {
    const user = userEvent.setup();
    render(<Intuition311 values={values} />);
    sliderN(1).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(sliderN(1)).toHaveValue("4");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(sliderN(1)).toHaveValue("5");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(sliderN(1)).toHaveValue("5");
    for (let i = 0; i < 6; i += 1) await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(sliderN(1)).toHaveValue("-5");
  });

  it("Shift with an arrow key also works on the number box", async () => {
    const user = userEvent.setup();
    render(<Intuition311 values={values} />);
    numberN(3).focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(numberN(3)).toHaveValue(2);
    expect(sliderN(3)).toHaveValue("2");
  });

  it("an out-of-range entry shows a linked alert, sets aria-invalid and keeps the last good score", () => {
    const { container } = render(<Intuition311 values={values} />);
    fireEvent.change(numberN(1), { target: { value: "7" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a number from -5 to 5. The figure keeps the last good value.");
    expect(numberN(1)).toHaveAttribute("aria-invalid", "true");
    expect(numberN(1)).toHaveAccessibleDescription(/Use a number from -5 to 5/);
    expect(sliderN(1)).toHaveValue("2");
    expect(bodyRows(container)[0][1]).toBe("2");
    expect(liveText()).toBe(START);
  });

  it("a score below -5 is also invalid; a valid entry then clears the alert", () => {
    render(<Intuition311 values={values} />);
    fireEvent.change(numberN(2), { target: { value: "-6" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(numberN(2), { target: { value: "-1" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(numberN(2)).not.toHaveAttribute("aria-invalid");
    expect(sliderN(2)).toHaveValue("-1");
  });

  it("an emptied number box is mid-edit, not an error: no alert, last good score kept", async () => {
    const user = userEvent.setup();
    render(<Intuition311 values={values} />);
    await user.clear(numberN(1));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(sliderN(1)).toHaveValue("2");
  });

  it("blur restores the number box to the last good score and clears the alert", () => {
    render(<Intuition311 values={values} />);
    fireEvent.change(numberN(1), { target: { value: "9" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.blur(numberN(1));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(numberN(1)).toHaveValue(2);
  });

  it("the live summary speaks after a keyboard change and after typing", async () => {
    const user = userEvent.setup();
    render(<Intuition311 values={values} />);
    sliderN(1).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toBe(say([4, 1, 0]));
    fireEvent.change(numberN(3), { target: { value: "-1" } });
    expect(liveText()).toBe(say([4, 1, -1]));
  });

  it("during a pointer drag the live summary waits for release, then speaks once", () => {
    render(<Intuition311 values={values} />);
    fireEvent.pointerDown(sliderN(1));
    fireEvent.change(sliderN(1), { target: { value: "3" } });
    expect(numberN(1)).toHaveValue(3);
    expect(liveText()).toBe(START);
    fireEvent.pointerUp(sliderN(1));
    expect(liveText()).toBe(say([3, 1, 0]));
  });

  // Pointer drag started while another score's range has focus: that range's blur must not end this drag.
  it("pointer drag started with another slider focused stays silent until release", () => {
    render(<Intuition311 values={values} />);
    sliderN(2).focus();
    fireEvent.pointerDown(sliderN(1));
    sliderN(1).focus();
    fireEvent.change(sliderN(1), { target: { value: "3" } });
    expect(liveText()).toBe(START);
    fireEvent.pointerUp(sliderN(1));
    expect(liveText()).toBe(say([3, 1, 0]));
  });

  it("a blur alone does not end a drag; the window losing focus does", () => {
    render(<Intuition311 values={values} />);
    fireEvent.pointerDown(sliderN(2));
    fireEvent.change(sliderN(2), { target: { value: "-2" } });
    fireEvent.blur(sliderN(2));
    expect(liveText()).toBe(START);
    fireEvent.blur(window);
    expect(liveText()).toBe(say([2, -2, 0]));
  });

  it("Reset to the worked scores restores 2, 1, 0 in the table, the boxes and the live summary", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition311 values={values} />);
    fireEvent.change(sliderN(1), { target: { value: "4" } });
    fireEvent.change(numberN(3), { target: { value: "-2" } });
    await user.click(screen.getByRole("button", { name: "Reset to the worked scores" }));
    expect(sliderN(1)).toHaveValue("2");
    expect(numberN(3)).toHaveValue(0);
    expect(bodyRows(container)[2][1]).toBe("0");
    expect(liveText()).toBe(START);
  });

  it("the table is a real table: sr-only caption, column and row headers, every cell has text", () => {
    const { container } = render(<Intuition311 values={values} />);
    const table = container.querySelector("table.u311-table");
    expect(table.querySelector("caption")).toHaveClass("sr-only");
    expect(table.querySelector("caption").textContent).toBe("Exponential and softmax share for each class");
    const colHeads = [...table.querySelectorAll("thead th")];
    expect(colHeads).toHaveLength(4);
    expect(colHeads.every((th) => th.getAttribute("scope") === "col")).toBe(true);
    const rowHeads = [...table.querySelectorAll("tbody th")];
    expect(rowHeads.map((th) => th.getAttribute("scope"))).toEqual(["row", "row", "row"]);
    expect(rowHeads.map((th) => th.textContent)).toEqual(["Class 1", "Class 2", "Class 3"]);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
    expect(table.querySelector("tfoot th")).toHaveAttribute("colspan", "2");
  });

  it("the bars are decorative (aria-hidden) and every share is printed as a number", () => {
    const { container } = render(<Intuition311 values={values} />);
    for (const svg of container.querySelectorAll(".u311-svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".u311-fill")).toHaveLength(3);
    const printed = [...container.querySelectorAll("tbody .u311-share .u311-n")].map((n) => n.textContent);
    expect(printed).toEqual(["0.6652", "0.2447", "0.0900"]);
  });

  it("no overflow region and no tab stop beyond the controls (the table is unscrolled)", () => {
    const { container } = render(<Intuition311 values={values} />);
    const extra = [...container.querySelectorAll("[tabindex]")].filter((el) => !el.matches("input,button"));
    expect(extra).toEqual([]);
    expect(container.querySelector(".u311-table").closest("[role='region']")).toBeNull();
  });

  it("the hint names the Shift step; the reset button is a native button", () => {
    const { container } = render(<Intuition311 values={values} />);
    expect(container.querySelector(".u311-hint").textContent).toBe("Drag a slider or type a score. Shift with an arrow key moves by 2.");
    expect(screen.getByRole("button", { name: "Reset to the worked scores" }).tagName).toBe("BUTTON");
  });

  it("without values the figure starts from the worked scores", () => {
    render(<Intuition311 />);
    expect(sliderN(1)).toHaveValue("2");
    expect(sliderN(3)).toHaveValue("0");
  });
});

describe("Intuition figure: bag-of-words table for two sentences with the same words", () => {
  const table = (c) => c.querySelector("table.matrix");
  const rowsOf = (c) => [...table(c).querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((x) => x.textContent));

  it("a named group with one real table: caption, corner, three column headers, four rows", () => {
    const { container } = render(<Intuition311 values={values} />);
    expect(screen.getByRole("group", { name: "Bag of words for two sentences" })).toBeInTheDocument();
    expect(table(container).querySelector("caption").textContent).toBe("Bag-of-words counts for “dog bites man” and “man bites dog”");
    expect([...table(container).querySelectorAll("thead th[scope=col]")].map((x) => x.textContent)).toEqual(["Measure", "“dog bites man”", "“man bites dog”", "Compare"]);
    expect(table(container).querySelectorAll("tbody th[scope=row]")).toHaveLength(4);
  });

  it("every count is 1 and reads 'same', while the position of dog is 1 against 3 and reads 'different'", () => {
    const { container } = render(<Intuition311 values={values} />);
    const rows = rowsOf(container);
    expect(rows.slice(0, 3)).toEqual([
      ["Count of “dog”", "1", "1", "same"],
      ["Count of “bites”", "1", "1", "same"],
      ["Count of “man”", "1", "1", "same"],
    ]);
    expect(rows[3][0]).toBe("Position of “dog”");
    expect(rows[3].slice(1, 3)).toEqual(["1", "3"]);
    expect(rows[3][3]).toContain("different");
  });

  it("the marked cell carries the word 'Marked', not colour alone, and sits on the position row", () => {
    const { container } = render(<Intuition311 values={values} />);
    const marked = table(container).querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].textContent).toBe("Marked different");
    expect(marked[0].closest("tr").querySelector("th").textContent).toBe("Position of “dog”");
  });

  it("the table is independent of the score sliders and shows no placeholder, NaN or undefined", () => {
    const { container } = render(<Intuition311 values={values} />);
    const before = table(container).textContent;
    fireEvent.change(screen.getByRole("slider", { name: /Score for class 1/ }), { target: { value: "4" } });
    expect(table(container).textContent).toBe(before);
    expect(table(container).textContent).not.toMatch(/\{\{|NaN|undefined/);
  });

  it("a figure without the bag values omits the table", () => {
    const { container } = render(<Intuition311 values={{ ...values, bag: undefined }} />);
    expect(container.querySelector("table.matrix")).toBeNull();
  });
});

describe("See figure: five-stage Flow with the numbers inside the boxes", () => {
  const STAGES = ["Tokens", "Embedding", "Hidden layers", "Output scores", "Softmax"];
  const IDS = ["tokens", "embed", "hidden", "scores", "softmax"];
  const PACKETS = ["2 ids", "2 × [100]", "hidden vector", "scores [3]"];
  // Packet lit at each step (step 0 lights none).
  const ACTIVE_PACKET = [null, "2 ids", "2 × [100]", "hidden vector", "scores [3]"];
  const OPS = ["split the text", "pick one row each", "read the vectors", "one per class", "scores to shares"];
  const OUTS = ["2 ids of 10,000", "2 rows of 100", "hidden vector", "[2, 1, 0]", "[0.6652, 0.2447, 0.0900]"];

  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const lines = (id) => [...node(id).querySelectorAll(".flow-line")].map((l) => l.textContent);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("renders with no console errors or warnings", () => {
    render(<See311 step={0} values={values} animate={false} />);
    expect(logged).toEqual([]);
  });

  it("is a group named for the five stages, boxes left to right in order", () => {
    render(<See311 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /five stages/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
  });

  it("every printed value is a real number at each step: no blank, NaN or undefined", () => {
    for (let step = 0; step < 5; step++) {
      const { unmount, container } = render(<See311 step={step} values={values} animate={false} />);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      for (const c of container.querySelectorAll(".flow-cell")) expect(c.textContent.trim(), `step ${step}`).not.toBe("");
      unmount();
    }
    const { container } = render(<See311 step={4} values={values} animate={false} />);
    const all = [...container.querySelectorAll(".flow-sub")].map((n) => n.textContent.trim());
    expect(all).toHaveLength(5);
    for (const t of all) expect(t).not.toBe("");
  });

  it("draws the four packet labels in order, each on its arrow, with the live shape labels", () => {
    render(<See311 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("at each step the current box is aria-current and only the packet into it lights", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See311 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets()
        .filter((el) => el.hasAttribute("data-active"))
        .map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See311 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("no numbers are drawn in a box before its step", () => {
    render(<See311 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-grid")).toHaveLength(0);
    expect(lines("tokens")).toEqual(["the → 3", "cat → 1291"]);
  });

  it("step 1: the Embedding box holds the two picked rows, first 4 of 100 numbers, then an ellipsis", () => {
    render(<See311 step={1} values={values} animate={false} />);
    expect(cells("embed")).toEqual(["the", "0.2", "-0.5", "0.8", "0.1", "…", "cat", "0.6", "0.1", "-0.3", "0.4", "…"]);
    expect(node("embed").textContent).toContain("Embedding rows, first 4 of 100 numbers, 2 by 6");
  });

  it("step 2: the Hidden box holds the hidden vector, tanh of the two rows added", () => {
    render(<See311 step={2} values={values} animate={false} />);
    expect(cells("hidden")).toEqual(["0.6640", "-0.3799", "0.4621", "0.4621", "…"]);
    expect(node("hidden").textContent).toContain("Hidden vector, first 4 numbers, 1 by 5");
  });

  it("steps 3 and 4: the score grid and the share grid", () => {
    render(<See311 step={4} values={values} animate={false} />);
    expect(cells("scores")).toEqual(["2", "1", "0"]);
    expect(cells("softmax")).toEqual(["0.6652", "0.2447", "0.0900"]);
  });

  it("the end state (step 4, animate off) shows every result and lights the softmax arrow", () => {
    render(<See311 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(OUTS);
    expect(litEdges()).toBe(1);
    expect(packets().find((el) => el.hasAttribute("data-active")).textContent).toBe("scores [3]");
    expect(IDS.map((id) => node(id).dataset.state)).toEqual(["done", "done", "done", "done", "active"]);
  });

  it("changing the scores changes both grids; changing the vocabulary changes the ids line", () => {
    const moved = bind({ ...subject, data: { ...subject.data, softmax: { logits: [0, 0, 0] } } }).values;
    render(<See311 step={4} values={moved} animate={false} />);
    expect(cells("scores")).toEqual(["0", "0", "0"]);
    expect(cells("softmax")).toEqual(["0.3333", "0.3333", "0.3333"]);
    expect(subs()[1]).toBe("2 rows of 100");
    const big = bind({ ...subject, data: { ...subject.data, vocab: { size: 20000, dim: 50 } } }).values;
    render(<See311 step={1} values={big} animate={false} />);
    expect(screen.getAllByText("2 ids of 20,000").length).toBeGreaterThan(0);
    expect(document.body.textContent).toContain("first 4 of 50 numbers");
  });

  it("the Embedding dialog gives the 10,000 versus 100 comparison and the table shape", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See311 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Embedding/ }));
    const dialog = screen.getByRole("dialog", { name: "Embedding" });
    expect(dialog.textContent).toContain("The table E has 10,000 rows and 100 columns.");
    expect(dialog.textContent).toContain("A one-hot vector holds 10,000 numbers, the embedding row 100: 100 times shorter.");
    expect([...dialog.querySelectorAll('[role="math"]')].length).toBeGreaterThan(0);
  });

  it("the Tokens dialog names the text, the vocabulary size and the number of ids", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See311 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Tokens/ }));
    const dialog = screen.getByRole("dialog", { name: "Tokens" });
    expect(dialog.textContent).toContain("The text the cat is split into tokens.");
    expect(dialog.textContent).toContain("A vocabulary of 10,000 words gives 10,000 possible token ids.");
  });

  it("the Softmax dialog shows e to each score, their sum and the shares, each as printed", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See311 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Softmax/ }));
    const dialog = screen.getByRole("dialog", { name: "Softmax" });
    expect(dialog.textContent).toContain("sum = 11.1073");
    expect(dialog.textContent).toContain("0.6652");
    expect(dialog.textContent).toContain("0.2447");
    expect(dialog.textContent).toContain("0.0900");
    expect(dialog.textContent).toContain("The shares add up to 1.0000.");
  });

  it("Escape closes a dialog and returns focus to its box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See311 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Hidden layers/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Hidden layers" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });
});

describe("SeeIt: five captions filled with the bound numbers", () => {
  it("walks the five captions in order and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See311} values={values} label="Deep learning for NLP: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe(STAGE_ORDER[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(captions).toEqual([
      "The text the cat is split into tokens, and a vocabulary of 10,000 words gives every token one of 10,000 ids: 3 and 1291.",
      "Each token id picks one row of the embedding table: a one-hot vector would hold 10,000 numbers, the embedding row only 100. The first 4 numbers of the two rows are drawn.",
      "The hidden layers read the 100-number vectors and hand one hidden vector to the output layer: it starts [0.6640, -0.3799, 0.4621, 0.4621].",
      "The output layer gives one raw score per class: 2, 1 and 0.",
      "Softmax turns the scores into the shares 0.6652, 0.2447 and 0.0900, which add up to 1.",
    ]);
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("Back is disabled on the first step; the arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See311} values={values} label="Deep learning for NLP: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Hidden layers");
    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Embedding");
  });
});

pointerAnnounceSuite(() => render(<Intuition311 values={values} />));
emptyDraftSuite(() => render(<Intuition311 values={values} />));
