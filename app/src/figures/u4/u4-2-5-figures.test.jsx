// 4.2.5 figures through their real components: Intuition (token and axis radios, attention map, live line) and See (five-stage Flow plus the row strip).
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { heat, heatStyle, MAX_MIX } from "../heat.js";
import { subject } from "../../../../js/units/u4/text/u4-2-5.js";
import { bind } from "../../subjects/u4-2-5.js";
import Intuition425 from "./u4-2-5-intuition.jsx";
import See425 from "./u4-2-5-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);

const live = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const tokenGroup = () => screen.getByRole("group", { name: "Token to read" });
const axisGroup = () => screen.getByRole("group", { name: "Read along" });
const radio = (group, name) => within(group).getByRole("radio", { name });
const marks = () => [...document.querySelectorAll(".u425-mark")].map((m) => m.textContent);
const bodyRows = () =>
  [...document.querySelectorAll(".u425-map tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => td.childNodes[0].textContent));

// Force the overflow branch: useOverflow reads scrollWidth > clientWidth, which jsdom reports as 0.
function withOverflow(fn) {
  const sw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
  const cw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => 900 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 300 });
  try {
    fn();
  } finally {
    if (sw) Object.defineProperty(HTMLElement.prototype, "scrollWidth", sw);
    else delete HTMLElement.prototype.scrollWidth;
    if (cw) Object.defineProperty(HTMLElement.prototype, "clientWidth", cw);
    else delete HTMLElement.prototype.clientWidth;
  }
}

describe("Intuition figure: token and axis radios", () => {
  it("the token radios are one group in token order, starting on it; the axis radios start on the row", () => {
    render(<Intuition425 values={values} />);
    const names = within(tokenGroup()).getAllByRole("radio").map((r) => r.closest("label").textContent);
    expect(names).toEqual(["dog", "barked", "it"]);
    expect(radio(tokenGroup(), "it")).toBeChecked();
    expect(radio(axisGroup(), "The row: where it looks")).toBeChecked();
    expect(radio(axisGroup(), "The column: who looks at it")).not.toBeChecked();
  });

  it("the map is a captioned table with token headers, a Sum column and a Sum footer", () => {
    render(<Intuition425 values={values} />);
    const t = screen.getByRole("table", { name: /^Attention map: each row/ });
    expect(t.querySelector("caption").textContent).toBe("Attention map: each row is one asking token, each column one answering token");
    expect(within(t).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Token", "dog", "barked", "it", "Sum"]);
    // Header text without the "reading" mark, which sits inside the it header while the row is read.
    expect(within(t).getAllByRole("rowheader").map((h) => h.childNodes[0].textContent)).toEqual(["dog", "barked", "it", "Sum"]);
  });

  it("every weight prints to 4 dp, each row sums to 1.0000, and the footer gives the column sums", () => {
    render(<Intuition425 values={values} />);
    expect(bodyRows()).toEqual([
      ["0.4555", "0.2246", "0.3199", "1.0000"],
      ["0.2246", "0.4555", "0.3199", "1.0000"],
      ["0.5760", "0.1400", "0.2840", "1.0000"],
    ]);
    const foot = [...document.querySelectorAll(".u425-map tfoot td")].map((td) => td.textContent);
    expect(foot).toEqual(["1.2561", "0.8202", "0.9237", ""]);
  });

  it("the starting line is row it: marks reading on the row and most on dog, and the live line says so", () => {
    render(<Intuition425 values={values} />);
    expect(marks()).toEqual(["reading", "most"]);
    const most = [...document.querySelectorAll(".u425-mark")].find((m) => m.textContent === "most");
    expect(most.closest("td").childNodes[0].textContent).toBe("0.5760");
    expect(live()).toBe(
      "Row of it, how it splits its attention: dog 0.5760, barked 0.1400, it 0.2840. Largest: dog. Total 1.0000, it adds up to 1, like every row.",
    );
    expect(screen.getByText("Total 1.0000: the bar reaches the mark at 1.")).toBeInTheDocument();
  });

  it("the total bar is decorative (aria-hidden) and the weights speak through the live line only", () => {
    render(<Intuition425 values={values} />);
    expect(document.querySelector(".u425-svg").getAttribute("aria-hidden")).toBe("true");
    expect(document.querySelector('[aria-live="polite"]').className).toContain("sr-only");
  });

  it("the arrow keys move between token radios and update the map, the marks and the live line", async () => {
    const user = userEvent.setup();
    render(<Intuition425 values={values} />);
    radio(tokenGroup(), "it").focus();
    await user.keyboard("{ArrowLeft}");
    expect(radio(tokenGroup(), "barked")).toBeChecked();
    expect(live().startsWith("Row of barked, how it splits its attention: dog 0.2246, barked 0.4555, it 0.3199.")).toBe(true);
    expect(marks()).toEqual(["reading", "most"]);
  });

  it("switching to the column of it shows its column total is not 1, and the spoken line says so", async () => {
    const user = userEvent.setup();
    render(<Intuition425 values={values} />);
    await user.click(radio(axisGroup(), "The column: who looks at it"));
    expect(live()).toBe(
      "Column of it, the attention it receives: from dog 0.3199, from barked 0.3199, from it 0.2840. Largest: dog and barked (tied). Total 0.9237, not 1: only rows are normalised.",
    );
    expect(screen.getByText("Total 0.9237: the bar stops short of the mark at 1.")).toBeInTheDocument();
  });

  it("the column of dog: total 1.2561 with the note, the mark moves to the header and to the it row, the bar passes the mark", async () => {
    const user = userEvent.setup();
    render(<Intuition425 values={values} />);
    await user.click(radio(axisGroup(), "The column: who looks at it"));
    await user.click(radio(tokenGroup(), "dog"));
    expect(live()).toBe(
      "Column of dog, the attention it receives: from dog 0.4555, from barked 0.2246, from it 0.5760. Largest: it. Total 1.2561, not 1: only rows are normalised.",
    );
    expect(screen.getByText("Total 1.2561: the bar passes the mark at 1.")).toBeInTheDocument();
    expect(marks()).toEqual(["reading", "most"]);
    const header = screen.getAllByRole("columnheader").find((h) => h.textContent.startsWith("dog"));
    expect(header.querySelector(".u425-mark").textContent).toBe("reading");
    const most = [...document.querySelectorAll(".u425-mark")].find((m) => m.textContent === "most");
    expect(most.closest("td").childNodes[0].textContent).toBe("0.5760");
    expect(most.closest("tr").querySelector("th").textContent).toBe("it");
  });

  it("the map scroller is a named focusable group only while the map overflows", () => {
    const { unmount } = render(<Intuition425 values={values} />);
    expect(screen.queryByRole("group", { name: "Attention map (scrolls sideways)" })).toBeNull();
    unmount();
    withOverflow(() => {
      render(<Intuition425 values={values} />);
      const g = screen.getByRole("group", { name: "Attention map (scrolls sideways)" });
      expect(g).toHaveAttribute("tabindex", "0");
      expect(g.querySelector("table")).not.toBeNull();
    });
  });
});

const renderSee = (step) => render(<See425 step={step} values={values} animate={false} />);
const boxes = () => [...document.querySelectorAll(".flow-box")];
const labels = () => boxes().map((b) => b.querySelector(".flow-label").textContent);
const subs = () => boxes().map((b) => b.querySelector(".flow-sub")?.textContent ?? "");
const current = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.querySelector(".flow-label").textContent);
// Edge i feeds box i + 1. Read by data-edge: lit edges paint last, so DOM position is not edge order.
const EDGE_IDS = ["e0", "e1", "e2", "e3"];
const edgesOn = () => [...document.querySelectorAll(".flow-edge[data-active]")].map((l) => EDGE_IDS.indexOf(l.dataset.edge));
const packetsOn = () => [...document.querySelectorAll(".flow-packet")].map((p, i) => (p.hasAttribute("data-active") ? i : -1)).filter((i) => i >= 0);
const strip = () => document.querySelector(".u425-strip table");
const stripHeaders = () => within(strip()).getAllByRole("columnheader").map((h) => h.textContent);
const stripRow = () => {
  const tr = strip().querySelector("tbody tr");
  return {
    name: tr.querySelector("th").textContent,
    cells: [...tr.querySelectorAll("td")].map((td) => td.childNodes[0].textContent),
    heat: [...tr.querySelectorAll("td")].map((td) => td.style.getPropertyValue("--heat")),
    marks: [...tr.querySelectorAll(".u425-mark")].map((m) => m.textContent),
  };
};

describe("See figure: the five-stage Flow", () => {
  it("the Flow is a named group with the five boxes in order: Score, Scale, Normalise, Colour, Read", () => {
    renderSee(0);
    expect(screen.getByRole("group", { name: "Building one row of the attention map, five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(["Score", "Scale", "Normalise", "Colour", "Read"]);
  });

  it("each box with maths is a button that opens a dialog", () => {
    renderSee(0);
    expect(boxes().every((b) => b.tagName === "BUTTON" && b.getAttribute("aria-haspopup") === "dialog")).toBe(true);
  });

  it("the packets read scores, scaled, weights and map, and the sr-only list says which box feeds which", () => {
    renderSee(0);
    expect([...document.querySelectorAll(".flow-packet")].map((p) => p.textContent)).toEqual([
      "scores: 1 × n",
      "scaled: 1 × n",
      "weights: 1 × n",
      "map: n × n",
    ]);
    const list = [...document.querySelectorAll('ul[aria-label="Data flow"] li')].map((li) => li.textContent);
    expect(list).toEqual([
      "Score to Scale: scores: 1 × n",
      "Scale to Normalise: scaled: 1 × n",
      "Normalise to Colour: weights: 1 × n",
      "Colour to Read: map: n × n",
    ]);
  });

  // Per step: the one box with aria-current, the arrow and packet that light (edge i is the arrow into box i+1),
  // and each box's sub text (its operation until its own step, its live result from its step on).
  const STEPS = [
    { step: 0, current: ["Score"], edges: [], subs: ["[2, 0, 1]", "÷ √dₖ", "row softmax", "pale 0, deep 1", "rows, columns"] },
    { step: 1, current: ["Scale"], edges: [0], subs: ["[2, 0, 1]", "÷ 1.4142", "row softmax", "pale 0, deep 1", "rows, columns"] },
    { step: 2, current: ["Normalise"], edges: [1], subs: ["[2, 0, 1]", "÷ 1.4142", "dog 0.5760", "pale 0, deep 1", "rows, columns"] },
    { step: 3, current: ["Colour"], edges: [2], subs: ["[2, 0, 1]", "÷ 1.4142", "dog 0.5760", "deepest: dog", "rows, columns"] },
    { step: 4, current: ["Read"], edges: [3], subs: ["[2, 0, 1]", "÷ 1.4142", "dog 0.5760", "deepest: dog", "row sum 1.0000"] },
  ];
  for (const s of STEPS) {
    it(`step ${s.step}: aria-current, lit arrows and packets, and box sub text`, () => {
      const { unmount } = renderSee(s.step);
      expect(current()).toEqual(s.current);
      expect(edgesOn()).toEqual(s.edges);
      expect(packetsOn()).toEqual(s.edges);
      expect(subs()).toEqual(s.subs);
      unmount();
    });
  }

  it("moving from step 1 to step 2 moves the mark and the lit arrow on", () => {
    const { rerender } = renderSee(1);
    rerender(<See425 step={2} values={values} animate={false} />);
    expect(current()).toEqual(["Normalise"]);
    expect(edgesOn()).toEqual([1]);
    expect(subs()[2]).toBe("dog 0.5760");
  });

  it("the row strip shows the row being built: Scores, then Scaled, then Weights", () => {
    const { unmount } = renderSee(0);
    expect(strip().querySelector("caption").textContent).toBe("Row of it");
    expect(stripHeaders()).toEqual(["Token", "dog", "barked", "it"]);
    expect(stripRow()).toEqual({ name: "Scores", cells: ["2", "0", "1"], heat: ["", "", ""], marks: [] });
    unmount();
    const scaled = renderSee(1);
    expect(stripRow()).toEqual({ name: "Scaled", cells: ["1.4142", "0", "0.7071"], heat: ["", "", ""], marks: [] });
    scaled.unmount();
    const weights = renderSee(2);
    expect(stripRow()).toEqual({ name: "Weights", cells: ["0.5760", "0.1400", "0.2840"], heat: ["", "", ""], marks: [] });
    weights.unmount();
  });

  it("the strip cells are coloured only at steps 3 and 4, and the deepest mark sits on dog at step 3 only", () => {
    const { unmount } = renderSee(2);
    expect(stripRow().heat).toEqual(["", "", ""]);
    unmount();
    const colour = renderSee(3);
    const row3 = stripRow();
    expect(row3.cells).toEqual(["0.5760", "0.1400", "0.2840"]);
    expect(row3.marks).toEqual(["deepest"]);
    // Shared sqrt scale: percent = 50 * sqrt(weight), recomputed here independently of the helper.
    const pct = row3.heat.map((h) => Number.parseFloat(h));
    values.row3Weights.forEach((w, j) => expect(pct[j]).toBeCloseTo(50 * Math.sqrt(w), 6));
    expect(strip().querySelector(".u425-mark").closest("td").childNodes[0].textContent).toBe("0.5760");
    colour.unmount();
  });

  it("the Sum header and the 1.0000 Sum cell appear only at step 4, and the deepest mark is gone", () => {
    const { rerender } = renderSee(3);
    expect(stripHeaders()).toEqual(["Token", "dog", "barked", "it"]);
    rerender(<See425 step={4} values={values} animate={false} />);
    expect(stripHeaders()).toEqual(["Token", "dog", "barked", "it", "Sum"]);
    const row = stripRow();
    expect(row.name).toBe("Weights");
    expect(row.marks).toEqual([]);
    expect(strip().querySelector("td.u425-sum").textContent).toBe("1.0000");
  });

  it("the Read box dialog shows the row sums and the column sums", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderSee(4);
    await user.click(screen.getByRole("button", { name: /^Read/ }));
    const dialog = screen.getByRole("dialog", { name: "Read" });
    expect(dialog.textContent).toContain("Row sums: 1.0000, 1.0000, 1.0000.");
    expect(dialog.textContent).toContain("Column sums: 1.2561, 0.8202, 0.9237.");
  });

  it("the Normalise dialog gives the three weights and their total", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderSee(2);
    await user.click(screen.getByRole("button", { name: /^Normalise/ }));
    const dialog = screen.getByRole("dialog", { name: "Normalise" });
    expect(dialog.textContent).toContain("0.5760");
    expect(dialog.textContent).toContain("0.1400");
    expect(dialog.textContent).toContain("0.2840");
    expect(dialog.textContent).toContain("The weights add up to 1.0000.");
  });

  it("the Score dialog shows each dot product with its key token", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderSee(0);
    await user.click(screen.getByRole("button", { name: /^Score/ }));
    const dialog = screen.getByRole("dialog", { name: "Score" });
    expect(dialog.textContent).toContain("= 2 (dog)");
    expect(dialog.textContent).toContain("= 0 (barked)");
    expect(dialog.textContent).toContain("= 1 (it)");
  });

  it("Escape closes the dialog and returns focus to the box that opened it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderSee(0);
    const score = screen.getByRole("button", { name: /^Score/ });
    await user.click(score);
    expect(document.querySelector("dialog").hasAttribute("open")).toBe(true);
    await user.keyboard("{Escape}");
    expect(document.querySelector("dialog").hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(score);
  });

  it("the Close button also returns focus to the box that opened it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderSee(2);
    const normalise = screen.getByRole("button", { name: /^Normalise/ });
    await user.click(normalise);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(document.querySelector("dialog").hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(normalise);
  });
});

// Row strip overflow: a controllable scrollWidth/clientWidth so useOverflow measures a real change.
// setup.js's ResizeObserver stub exposes trigger(); firing it re-runs the measure as a browser would on resize.
const overflow = { on: false };
const STRIP_NAME = "Row of it (scrolls sideways)";
const stripWrap = () => document.querySelector(".u425-strip");
const fireResize = () => act(() => { for (const ro of ResizeObserver.instances) ro.trigger(); });
describe("See figure: row strip overflow region", () => {
  let saved;
  beforeEach(() => {
    saved = {
      sw: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      cw: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
    };
    overflow.on = false;
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => (overflow.on ? 900 : 100) });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 300 });
  });
  afterEach(() => {
    if (saved.sw) Object.defineProperty(HTMLElement.prototype, "scrollWidth", saved.sw);
    else delete HTMLElement.prototype.scrollWidth;
    if (saved.cw) Object.defineProperty(HTMLElement.prototype, "clientWidth", saved.cw);
    else delete HTMLElement.prototype.clientWidth;
  });

  it("without overflow the strip wrapper has no tabindex, role or name", () => {
    renderSee(4);
    expect(stripWrap()).not.toHaveAttribute("tabindex");
    expect(stripWrap()).not.toHaveAttribute("role");
    expect(stripWrap()).not.toHaveAttribute("aria-label");
    expect(screen.queryByRole("group", { name: STRIP_NAME })).toBeNull();
  });

  it("while it overflows the wrapper is a focusable named group, and the caption still reads Row of it", () => {
    overflow.on = true;
    renderSee(4);
    const g = screen.getByRole("group", { name: STRIP_NAME });
    expect(g).toBe(stripWrap());
    expect(g).toHaveAttribute("tabindex", "0");
    expect(g.querySelector("table caption").textContent).toBe("Row of it");
  });

  it("losing the overflow removes the focusable, named-group attributes again", () => {
    overflow.on = true;
    renderSee(4);
    expect(stripWrap()).toHaveAttribute("tabindex", "0");
    overflow.on = false;
    fireResize();
    expect(stripWrap()).not.toHaveAttribute("tabindex");
    expect(stripWrap()).not.toHaveAttribute("role");
    expect(stripWrap()).not.toHaveAttribute("aria-label");
  });

  it("re-measures when the step changes: overflow appears at a later step, not before", () => {
    const { rerender } = renderSee(0);
    expect(stripWrap()).not.toHaveAttribute("tabindex");
    overflow.on = true;
    rerender(<See425 step={1} values={values} animate={false} />);
    expect(stripWrap()).toHaveAttribute("tabindex", "0");
    expect(stripWrap()).toHaveAttribute("aria-label", STRIP_NAME);
    overflow.on = false;
    rerender(<See425 step={2} values={values} animate={false} />);
    expect(stripWrap()).not.toHaveAttribute("tabindex");
  });
});

const src = (rel) => readFileSync(join(process.cwd(), rel), "utf8");
const intuitionCells = () => [...document.querySelectorAll(".u425-map tbody td.u425-cell")];
const headRow = (sel) => document.querySelector(`${sel} .u425-map thead tr`);

describe("R50 heat scale: shared sqrt scale, clamp and style", () => {
  it("the printed values match the sqrt scale to one decimal (0.14, 0.2246, 0.284, 0.576)", () => {
    expect(heat(0.14)).toBeCloseTo(18.7, 1);
    expect(heat(0.2246)).toBeCloseTo(23.7, 1);
    expect(heat(0.284)).toBeCloseTo(26.6, 1);
    expect(heat(0.576)).toBeCloseTo(37.9, 1);
  });

  it("endpoints: 0 maps to 0, 1 maps to the 50% cap, and out-of-range weights clamp", () => {
    expect(heat(0)).toBe(0);
    expect(heat(1)).toBe(50);
    expect(heat(1.5)).toBe(50);
    expect(heat(-0.2)).toBe(0);
  });

  it("the scale is square-root, not linear: 0.14 gets well above its linear share of 7 percent", () => {
    expect(heat(0.14)).toBeGreaterThan(7 * 2);
    for (const w of [0.14, 0.2246, 0.284, 0.576]) expect(heat(w)).toBeCloseTo(50 * Math.sqrt(w), 9);
  });

  it("heatStyle returns the --heat custom property as a percent string of heat(w)", () => {
    for (const w of [0, 0.14, 0.576, 1]) expect(heatStyle(w)["--heat"]).toBe(`${heat(w)}%`);
  });

  it("the cap never exceeds 50, the measured 4.5:1 contrast limit", () => {
    expect(MAX_MIX).toBeLessThanOrEqual(50);
    expect(heat(1)).toBeLessThanOrEqual(50);
  });

  it("every heat figure imports the shared helper and defines no heat scale of its own", () => {
    const files = ["2-5", "3-1", "3-2", "3-3"].flatMap((id) => [`app/src/figures/u4/u4-${id}-intuition.jsx`, `app/src/figures/u4/u4-${id}-see.jsx`]);
    for (const rel of files) {
      const body = src(rel);
      expect(body, rel).toMatch(/import \{[^}]*heatStyle[^}]*\} from "\.\.\/heat\.js"/);
      expect(body, rel).not.toMatch(/const heat\s*=/);
      expect(body, rel).not.toMatch(/range\(\[0, ?(50|MAX_MIX)\]\)/);
      expect(body, rel).not.toMatch(/scalePow/);
    }
    // Intuition keeps a linear scale only for the total bar, never for heat.
    expect(src("app/src/figures/u4/u4-2-5-intuition.jsx")).toMatch(/scaleLinear\(\)\.domain\(\[0, top\]\)/);
  });

  it("every Intuition cell carries the --heat that heatStyle gives its weight", () => {
    render(<Intuition425 values={values} />);
    const W = values.mapWeights;
    const cells = intuitionCells();
    expect(cells).toHaveLength(9);
    cells.forEach((td, k) => {
      const i = Math.floor(k / 3);
      const j = k % 3;
      expect(td.style.getPropertyValue("--heat"), `cell ${i},${j}`).toBe(heatStyle(W[i][j])["--heat"]);
    });
  });

  it("the See strip has no --heat before step 3 and the heatStyle value from step 3 on", () => {
    for (const step of [0, 1, 2]) {
      const { unmount } = renderSee(step);
      expect(stripRow().heat, `step ${step}`).toEqual(["", "", ""]);
      unmount();
    }
    for (const step of [3, 4]) {
      const { unmount } = renderSee(step);
      [...strip().querySelectorAll("tbody td.u425-cell")].forEach((td, j) =>
        expect(td.style.getPropertyValue("--heat"), `step ${step} col ${j}`).toBe(heatStyle(values.row3Weights[j])["--heat"]),
      );
      unmount();
    }
  });
});

describe("R50 ties: every tied maximum is marked and named", () => {
  it("column of it (0.3199, 0.3199, 0.2840): most on exactly dog and barked, live line says tied", async () => {
    const user = userEvent.setup();
    render(<Intuition425 values={values} />);
    await user.click(radio(axisGroup(), "The column: who looks at it"));
    expect(live()).toContain("Largest: dog and barked (tied).");
    expect(marks()).toEqual(["reading", "most", "most"]);
    const mostRows = [...document.querySelectorAll(".u425-mark")]
      .filter((m) => m.textContent === "most")
      .map((m) => m.closest("tr").querySelector("th").textContent);
    expect(mostRows).toEqual(["dog", "barked"]);
  });

  it("row of it (0.5760, 0.1400, 0.2840): a single winner, named without (tied), one most on dog", () => {
    render(<Intuition425 values={values} />);
    expect(live()).toContain("Largest: dog. Total");
    expect(live()).not.toContain("(tied)");
    const most = [...document.querySelectorAll(".u425-mark")].filter((m) => m.textContent === "most");
    expect(most).toHaveLength(1);
    expect(most[0].closest("td").childNodes[0].textContent).toBe("0.5760");
  });
});

describe("R50 corner cells: a token-named header, no thead td", () => {
  it("the Intuition map's first header cell is a column header with sr-only Token, and no thead td", () => {
    render(<Intuition425 values={values} />);
    const first = headRow(".u425").querySelector("th");
    expect(first.getAttribute("scope")).toBe("col");
    expect(first.querySelector(".sr-only").textContent).toBe("Token");
    expect(document.querySelectorAll(".u425-map thead td")).toHaveLength(0);
  });

  it("the See strip's first header cell is a column header with sr-only Token, and no thead td", () => {
    renderSee(0);
    const first = headRow(".u425-strip").querySelector("th");
    expect(first.getAttribute("scope")).toBe("col");
    expect(first.querySelector(".sr-only").textContent).toBe("Token");
    expect(document.querySelectorAll(".u425-strip thead td")).toHaveLength(0);
  });
});

// Text of a cell without its mark tags ("reading", "most", "blocked", "Marked"); a real number, or an empty corner.
const cellText = (td) =>
  [...td.childNodes]
    .filter((n) => !(n.nodeType === 1 && (/-mark$|^sr-only$/.test(n.className) || n.classList.contains("sr-only"))))
    .map((n) => n.textContent)
    .join("")
    .replace(/^Marked /, "")
    .trim();
const CELL = /^(−∞|-?\d+(\.\d+)?|\[-?\d+(\.\d+)?(, -?\d+(\.\d+)?)*\])?$/; // number, a blocked key's minus infinity, a row printed as a list, or an empty corner

describe("printed numbers and names", () => {
  it("Intuition: every printed number is real at the start and after each control change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition425 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, { skip: "tfoot td:empty" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(live(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), where).toMatch(CELL);
    };
    check("start");
    for (const token of within(screen.getByRole("group", { name: "Token to read" })).getAllByRole("radio")) {
      await user.click(token);
      for (const axis of within(screen.getByRole("group", { name: "Read along" })).getAllByRole("radio")) {
        await user.click(axis);
        check(`${token.closest("label").textContent}, ${axis.closest("label").textContent}`);
      }
    }
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See425 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), `step ${s}`).toMatch(CELL);
      if (s === last) {
        for (const box of container.querySelectorAll(".flow-box")) {
          await user.click(box);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog), `dialog ${box.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${box.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });
});
