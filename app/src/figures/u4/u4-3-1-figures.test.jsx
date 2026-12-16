// 4.3.1 figures through their real components: Intuition (query and mask radios, mask and weight tables, live summary) and See (five-stage Flow in SeeIt with the row strip).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-3-1.js";
import { subject } from "../../../../js/units/u4/text/u4-3-1.js";
import { RAW_TEX, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { PLAIN_NAME, REAL_NUMBER } from "../../test/figure-numbers.js";
import Intuition431 from "./u4-3-1-intuition.jsx";
import See431 from "./u4-3-1-see.jsx";

const { values } = bind(subject);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const queryRadio = (i) => screen.getByRole("radio", { name: `Query ${i}` });
const maskRadio = (name) => screen.getByRole("radio", { name });
const MASK_PAD = "Padding mask: key 3 is padding";
const MASK_NONE = "No mask";
const MASK_CAUSAL = "Causal mask: no later keys";
const MASK_BOTH = "Padding and causal together";
// Printed text of a cell without its "reading" and "pad" marks (they are visual tags, not cell values).
const printed = (cell) => [...cell.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains("u431-mark"))).map((n) => n.textContent).join("");
// Body rows of the detail table (second table): [step name, cell values as printed].
const detailRows = (c) =>
  within(c.querySelectorAll("table")[1])
    .getAllByRole("row")
    .slice(1)
    .map((tr) => [...tr.querySelectorAll("th,td")].map(printed));
const maskRows = (c) =>
  within(c.querySelectorAll("table")[0])
    .getAllByRole("row")
    .slice(1)
    .map((tr) => [...tr.querySelectorAll("th,td")].map(printed));

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: query and mask radios", () => {
  it("renders with no console errors and is a group named Mask explorer", () => {
    render(<Intuition431 values={values} />);
    expect(screen.getByRole("group", { name: "Mask explorer" })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
  });

  it("query token is a fieldset of three native radios, Query 1 checked first; mask has four radios, padding checked first", () => {
    render(<Intuition431 values={values} />);
    const q = screen.getByRole("group", { name: "Query token" });
    expect(within(q).getAllByRole("radio")).toHaveLength(3);
    expect(queryRadio(1)).toBeChecked();
    expect(queryRadio(2)).not.toBeChecked();
    const m = screen.getByRole("group", { name: "Mask" });
    expect(within(m).getAllByRole("radio")).toHaveLength(4);
    expect(maskRadio(MASK_PAD)).toBeChecked();
  });

  it("the default state is the worked example: query 1 with the padding mask", () => {
    const { container } = render(<Intuition431 values={values} />);
    expect(liveText()).toBe("Query 1, padding mask. Open keys: 1 and 2. Blocked keys: 3, weight 0. Weights: key 1 0.6698, key 2 0.3302, key 3 0. They add up to 1.0000.");
    expect(detailRows(container)).toEqual([
      ["Raw score", "2", "1", "0"],
      ["Scaled score", "1.4142", "0.7071", "0"],
      ["Mask", "0", "0", "−∞ (blocked)"],
      ["Scaled + mask", "1.4142", "0.7071", "−∞ (blocked)"],
      ["Weight with no mask", "0.5760", "0.2840", "0.1400"],
      ["Weight with this mask", "0.6698", "0.3302", "0 (blocked)"],
    ]);
  });

  it("blocked cells print their value on a chip with an sr-only (blocked): meaning is not carried by hatching alone", () => {
    const { container } = render(<Intuition431 values={values} />);
    const blocked = container.querySelectorAll("td.u431-block .u431-chip");
    expect(blocked.length).toBeGreaterThan(0);
    for (const chip of blocked) expect(chip.textContent).toMatch(/^(−∞|0)$/);
    // The weight-and-steps table names each blocked cell for AT; the mask grid prints its chip only. Plus two sr-only corners.
    const named = container.querySelectorAll("table")[1].querySelectorAll("td.u431-block .sr-only");
    expect(named).toHaveLength(3);
    expect(container.querySelectorAll(".sr-only")).toHaveLength(named.length + 2);
  });

  it("choosing a query moves the reading row and the live line; the mask table marks the reading row", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition431 values={values} />);
    await user.click(queryRadio(2));
    expect(liveText()).toBe("Query 2, padding mask. Open keys: 1 and 2. Blocked keys: 3, weight 0. Weights: key 1 0.3302, key 2 0.6698, key 3 0. They add up to 1.0000.");
    expect(detailRows(container)[0]).toEqual(["Raw score", "1", "2", "0"]);
    expect(container.querySelector("th[data-on]")).toHaveTextContent("Query 2");
  });

  it("choosing each mask changes the printed weights: none, padding, causal and both", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition431 values={values} />);
    await user.click(maskRadio(MASK_NONE));
    expect(liveText()).toBe("Query 1, no mask. Open keys: 1, 2 and 3. No key is blocked. Weights: key 1 0.5760, key 2 0.2840, key 3 0.1400. They add up to 1.0000.");
    expect(detailRows(container)[5]).toEqual(["Weight with this mask", "0.5760", "0.2840", "0.1400"]);
    await user.click(maskRadio(MASK_CAUSAL));
    expect(liveText()).toBe("Query 1, causal mask. Open keys: 1. Blocked keys: 2 and 3, weight 0. Weights: key 1 1, key 2 0, key 3 0. They add up to 1.0000.");
    await user.click(maskRadio(MASK_BOTH));
    expect(liveText()).toBe("Query 1, padding and causal masks. Open keys: 1. Blocked keys: 2 and 3, weight 0. Weights: key 1 1, key 2 0, key 3 0. They add up to 1.0000.");
  });

  it("query 3 separates the masks: causal alone keeps key 3 open, padding and causal together block it", async () => {
    const user = userEvent.setup();
    render(<Intuition431 values={values} />);
    await user.click(queryRadio(3));
    await user.click(maskRadio(MASK_CAUSAL));
    expect(liveText()).toBe("Query 3, causal mask. Open keys: 1, 2 and 3. No key is blocked. Weights: key 1 0.0879, key 2 0.1784, key 3 0.7337. They add up to 1.0000.");
    await user.click(maskRadio(MASK_BOTH));
    expect(liveText()).toBe("Query 3, padding and causal masks. Open keys: 1 and 2. Blocked keys: 3, weight 0. Weights: key 1 0.3302, key 2 0.6698, key 3 0. They add up to 1.0000.");
  });

  it("a scroll region that overflows becomes a named, focusable group; the mask table is named on overflow too", () => {
    const sizes = { scrollWidth: 600, clientWidth: 300 };
    const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
    const savedC = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
    try {
      const { container } = render(<Intuition431 values={values} />);
      const scroller = container.querySelector(".u431-scroll");
      expect(scroller).toHaveAttribute("tabindex", "0");
      expect(scroller).toHaveAttribute("role", "group");
      expect(scroller).toHaveAttribute("aria-label", "Mask and weights (scrolls sideways)");
      scroller.focus();
      expect(document.activeElement).toBe(scroller);
    } finally {
      if (saved) Object.defineProperty(HTMLElement.prototype, "scrollWidth", saved);
      else delete HTMLElement.prototype.scrollWidth;
      if (savedC) Object.defineProperty(HTMLElement.prototype, "clientWidth", savedC);
      else delete HTMLElement.prototype.clientWidth;
    }
  });

  it("the mask grid is 3 by 3 with the causal triangle and the padding column; pad column is key 3", () => {
    const { container } = render(<Intuition431 values={values} />);
    expect(maskRows(container)).toEqual([
      ["Query 1", "0", "0", "−∞"],
      ["Query 2", "0", "0", "−∞"],
      ["Query 3", "0", "0", "−∞"],
    ]);
    expect(container.querySelector("th.u431-mark, .u431-mark")).toHaveTextContent("pad");
  });

  it("the mask grid shows the causal pattern when the causal mask is chosen", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition431 values={values} />);
    await user.click(maskRadio(MASK_CAUSAL));
    expect(maskRows(container)).toEqual([
      ["Query 1", "0", "−∞", "−∞"],
      ["Query 2", "0", "0", "−∞"],
      ["Query 3", "0", "0", "0"],
    ]);
  });

  it("every table cell has text: no empty td; the mask table has a real header row and a sr-only corner", () => {
    const { container } = render(<Intuition431 values={values} />);
    const cells = [...container.querySelectorAll("td")];
    expect(cells.length).toBeGreaterThan(20);
    for (const td of cells) expect(td.textContent.trim(), td.outerHTML).not.toBe("");
    const tables = container.querySelectorAll("table");
    expect(tables).toHaveLength(5); // the mask table and the query table, then the three mask-sum grids
    expect(tables[0].querySelector("caption")).toHaveTextContent("Mask: which keys each query may use");
    expect(tables[1].querySelector("caption")).toHaveTextContent("Query 1 against each key");
    for (const t of [...tables].slice(0, 2)) {
      const corner = t.querySelector("thead th[scope='col']");
      expect(corner).toHaveTextContent(/^(Query|Step)$/);
      expect(corner.querySelector(".sr-only")).not.toBeNull();
      for (const th of t.querySelectorAll("tbody th")) expect(th).toHaveAttribute("scope", "row");
    }
  });

  it("the table scroller is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition431 values={values} />);
    const scroller = container.querySelector(".u431-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the figure has no range or number control, so the pointer-drag live-region bug cannot arise here", () => {
    render(<Intuition431 values={values} />);
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("the live summary is polite and atomic and updates on keyboard change of the query", async () => {
    const user = userEvent.setup();
    render(<Intuition431 values={values} />);
    expect(document.querySelector('[aria-live="polite"]')).toHaveAttribute("aria-atomic", "true");
    queryRadio(1).focus();
    await user.keyboard("{ArrowRight}");
    expect(queryRadio(2)).toBeChecked();
    expect(liveText()).toContain("Query 2, padding mask.");
    await user.keyboard("{ArrowRight}");
    expect(liveText()).toContain("Query 3, padding mask.");
  });

  it("the blocked-key sentence and the weight sum never show a raw -Infinity", () => {
    const { container } = render(<Intuition431 values={values} />);
    expect(container.textContent).not.toMatch(/Infinity|NaN|undefined|—/);
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Score", "Scale", "Add mask", "Softmax", "Compare"];
  const PACKETS = ["scores: 1 × n", "scaled: 1 × n", "scaled + M: 1 × n", "weights: 1 × n"];
  // Packet lit at each step (step 0 lights none).
  const ACTIVE_PACKET = [null, "scores: 1 × n", "scaled: 1 × n", "scaled + M: 1 × n", "weights: 1 × n"];
  const OPS = ["q · kⱼ", "÷ √dₖ", "+ M", "row softmax", "with and without"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the five stages, with the boxes left to right in order and no console errors", () => {
    render(<See431 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Masked attention for one query, five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
    expect(errors).not.toHaveBeenCalled();
  });

  it("draws the four packet labels in order, each on its arrow", () => {
    render(<See431 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See431 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    const OUT = ["S = [2, 1, 0]", "÷ 1.4142", "M = [0, 0, −∞]", "[0.6698, 0.3302, 0]", "key 3: 0.1400 → 0"];
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See431 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OUT.map((o, i) => (s >= i ? o : OPS[i])));
      unmount();
    }
  });

  it("the Softmax box carries the printed weights including the exact zero", () => {
    render(<See431 step={3} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-box")[3].querySelector(".flow-sub").textContent).toBe("[0.6698, 0.3302, 0]");
  });

  it("opening the Add mask box shows the mask row and the scaled plus mask row, with the TeX rendered", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See431 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Add mask/ }));
    const dialog = screen.getByRole("dialog", { name: "Add mask" });
    expect(dialog.textContent).toContain("0, 0,");
    expect(dialog.textContent).toContain("1.4142, 0.7071,");
    expect(dialog.querySelectorAll(".katex").length).toBeGreaterThan(0);
    expect(dialog.textContent).not.toMatch(/\{\{|undefined|NaN/);
  });

  it("the Compare dialog shows the unmasked and the masked weights in order", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See431 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Compare/ }));
    const dialog = screen.getByRole("dialog", { name: "Compare" });
    expect(dialog.textContent).toContain("No mask: [0.5760, 0.2840, 0.1400]");
    expect(dialog.textContent).toContain("With the mask: [0.6698, 0.3302, 0]");
    expect(dialog.textContent).toContain("Key 3 would take 0.1400 of the attention.");
  });

  it("Escape closes the dialog and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See431 step={3} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Softmax/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Softmax" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("SeeIt walks the five captions with no leftover braces, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See431} values={values} label="Masked attention: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toBe("Dot one query with each of 3 keys to get the raw scores [2, 1, 0].");
    expect(captions[1]).toContain("1.4142");
    expect(captions[1]).toContain("0.7071");
    expect(captions[2]).toContain("key 3");
    expect(captions[3]).toContain("0.6698");
    expect(captions[3]).toContain("0.3302");
    expect(captions[4]).toContain("0.1400");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See431} values={values} label="Masked attention: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Add mask"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Scale"]);
  });

  it("the strip shows the row being built: one row at steps 0 to 3, the two rows at the compare step", () => {
    const strip = (s) => {
      const { container, unmount } = render(<See431 step={s} values={values} animate={false} />);
      const rows = [...container.querySelectorAll(".u431-strip tbody tr")].map((tr) => tr.querySelector("th").textContent);
      unmount();
      return rows;
    };
    expect(strip(0)).toEqual(["Raw scores"]);
    expect(strip(1)).toEqual(["Scaled scores"]);
    expect(strip(2)).toEqual(["Scaled + mask"]);
    expect(strip(3)).toEqual(["Weights"]);
    expect(strip(4)).toEqual(["No mask", "With mask"]);
  });

  it("the strip caption names the row and the blocked cells print their value and (blocked)", () => {
    const { container } = render(<See431 step={3} values={values} animate={false} />);
    expect(container.querySelector(".u431-strip caption")).toHaveTextContent("One query against 3 keys");
    const blocked = container.querySelectorAll(".u431-strip td.u431-block");
    expect(blocked).toHaveLength(1);
    expect(blocked[0].textContent).toBe("0 (blocked)");
    expect(container.querySelector(".u431-strip thead .sr-only")).toHaveTextContent("Row");
  });

  it("the strip scroller is a tab stop only while it overflows, and is then named", () => {
    const sizes = { scrollWidth: 0, clientWidth: 0 };
    const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
    const savedC = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
    try {
      sizes.scrollWidth = 300;
      sizes.clientWidth = 300;
      const fit = render(<See431 step={0} values={values} animate={false} />);
      expect(fit.container.querySelector(".u431-strip")).not.toHaveAttribute("tabindex");
      fit.unmount();
      sizes.scrollWidth = 600;
      sizes.clientWidth = 300;
      const { container } = render(<See431 step={0} values={values} animate={false} />);
      const scroller = container.querySelector(".u431-strip");
      expect(scroller).toHaveAttribute("tabindex", "0");
      expect(scroller).toHaveAttribute("role", "group");
      expect(scroller).toHaveAttribute("aria-label", "One query against the keys (scrolls sideways)");
    } finally {
      if (saved) Object.defineProperty(HTMLElement.prototype, "scrollWidth", saved);
      else delete HTMLElement.prototype.scrollWidth;
      if (savedC) Object.defineProperty(HTMLElement.prototype, "clientWidth", savedC);
      else delete HTMLElement.prototype.clientWidth;
    }
  });

  it("the Flow text and the captions are free of slide, lecture, class-material and raw TeX wording", () => {
    const { container } = render(<See431 step={4} values={values} animate={false} />);
    const visible = container.textContent;
    expect(SLIDE_REF.test(visible)).toBe(false);
    expect(visible).not.toMatch(/\{\{|\}\}/);
    expect(RAW_TEX.test(visible)).toBe(false);
  });
});


describe("printed numbers and names", () => {
  // A table cell is a real number or the minus-infinity mark of a blocked pair; never "-", "NaN", "undefined" or empty.
  const badCells = (root) =>
    [...root.querySelectorAll("td")].map((td) => printed(td).replace(/ \(blocked\)$/, "").trim()).filter((t) => t !== "−∞" && !REAL_NUMBER.test(t));
  const NOT_A_VALUE = /NaN|undefined|null|Infinity|\{\{|\}\}/;

  it("Intuition: every cell and the live line print real values at the start and for every query and mask", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition431 values={values} />);
    expect(badCells(container)).toEqual([]);
    for (const q of [1, 2, 3]) {
      await user.click(queryRadio(q));
      for (const mask of [MASK_NONE, MASK_PAD, MASK_CAUSAL, MASK_BOTH]) {
        await user.click(maskRadio(mask));
        expect(badCells(container), `query ${q}, ${mask}`).toEqual([]);
        expect(liveText(), `query ${q}, ${mask}`).not.toMatch(NOT_A_VALUE);
        // Every weight in the live line is a real 4-dp number or the exact 0 / 1.
        const weights = /Weights: (.*)\. They add up to (\S+)\./.exec(liveText());
        expect(weights, `query ${q}, ${mask}`).not.toBeNull();
        for (const part of weights[1].split(", ")) expect(part.replace(/^key \d /, ""), `query ${q}, ${mask}`).toMatch(REAL_NUMBER);
        expect(weights[2]).toMatch(REAL_NUMBER);
      }
    }
  });

  it("See: every strip cell and every box line print real values at each of the five steps", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See431 step={s} values={values} animate={false} />);
      expect(badCells(container), `step ${s}`).toEqual([]);
      expect(container.textContent, `step ${s}`).not.toMatch(NOT_A_VALUE);
      unmount();
    }
  });

  it("the radios have plain names: no spoken maths and no raw TeX", () => {
    render(<Intuition431 values={values} />);
    for (const r of screen.getAllByRole("radio")) expect(r).toHaveAccessibleName(PLAIN_NAME);
  });
});
