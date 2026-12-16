// 4.4.2 figures through their real components: Intuition (family and query radios, Matrix table, live line) and See (five-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fill } from "../../../../js/shared/fill.js";
import { subject } from "../../../../js/units/u4/text/u4-4-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { SLIDE_REF, EXAM_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u4-4-2.js";
import { BLANK_TEXT, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition442 from "./u4-4-2-intuition.jsx";
import See442 from "./u4-4-2-see.jsx";

const { values } = bind(subject);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
// The pair table is the first Matrix; the comparison panel under it has its own tables and is tested apart.
const mainTable = (c) => c.querySelector(".matrix-scroll");
const cells = (c) => [...mainTable(c).querySelectorAll("td")];
const seesCount = (c) => cells(c).filter((td) => td.textContent.includes("sees")).length;
const tableGroup = (c) => c.querySelector(".matrix-scroll");

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: family and query radios, live line", () => {
  it("renders with no console errors", () => {
    render(<Intuition442 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("the families are a fieldset of three native radios, Decoder-only checked first", () => {
    render(<Intuition442 values={values} />);
    const group = screen.getByRole("group", { name: "Model family" });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.closest("label").textContent)).toEqual(["Encoder-only", "Decoder-only", "Encoder-decoder"]);
    expect(screen.getByRole("radio", { name: "Decoder-only" })).toBeChecked();
  });

  it("the query tokens are a fieldset of four native radios, t3 checked first (floor of n over 2)", () => {
    render(<Intuition442 values={values} />);
    const group = screen.getByRole("group", { name: "Query token" });
    expect(within(group).getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "t3" })).toBeChecked();
  });

  it("initial live line: decoder-only, t3 reads 3 of 4 tokens, 10 of 16 pairs visible, 6 blocked", () => {
    render(<Intuition442 values={values} />);
    expect(liveText()).toBe("Decoder-only: t3 reads 3 of 4 tokens (t1, t2 and t3). Visible pairs in one layer: 10 of 16; 6 blocked.");
  });

  it("encoder-only: every token reads all four, 16 of 16 pairs", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    await user.click(screen.getByRole("radio", { name: "Encoder-only" }));
    expect(liveText()).toBe("Encoder-only: t3 reads 4 of 4 tokens (t1, t2, t3 and t4). Visible pairs in one layer: 16 of 16.");
    expect(seesCount(container)).toBe(16);
  });

  it("decoder-only table has 10 sees and 6 blocked cells; the live count matches the table", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    await user.click(screen.getByRole("radio", { name: "Decoder-only" }));
    expect(seesCount(container)).toBe(values.causalPairs);
    expect(cells(container).filter((td) => td.textContent.includes("blocked")).length).toBe(values.blockedPairs);
  });

  it("encoder-decoder: decoder rows read 4 target and 4 source columns; the live line gives 16 + 10 + 16 = 42", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    await user.click(screen.getByRole("radio", { name: "Encoder-decoder" }));
    expect(liveText()).toBe(
      "Encoder-decoder: t3 reads 7 of 8 tokens (t1, t2, t3, s1, s2, s3 and s4). Visible pairs in one layer of each: encoder 16 + decoder 10 + cross 16 = 42.",
    );
    expect(mainTable(container).querySelectorAll("thead th[scope='col']")).toHaveLength(9); // corner plus 8 columns
    expect(mainTable(container).querySelectorAll("tbody tr")).toHaveLength(4);
  });

  it("choosing a query token re-marks the table and rewrites the live line", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    await user.click(screen.getByRole("radio", { name: "t1" }));
    expect(liveText()).toBe("Decoder-only: t1 reads 1 of 4 tokens (t1). Visible pairs in one layer: 10 of 16; 6 blocked.");
    expect(seesCount(container)).toBe(10);
    const marked = container.querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].textContent).toContain("Marked");
    expect(mainTable(container).querySelector("tbody tr").querySelector("td[data-highlight]")).toBe(marked[0]);
  });

  it("every printed number is a real number string: no dash, NaN, undefined or empty value, at the start and after each control", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    const check = () => {
      expect(liveText()).not.toMatch(/NaN|undefined|—|(^|\s)-(\s|$)/);
      for (const m of liveText().matchAll(/\d+/g)) expect(Number.isFinite(Number(m[0]))).toBe(true);
      expect(container.textContent).not.toMatch(/NaN|undefined|\bundefined\b/);
    };
    check();
    for (const name of ["Encoder-only", "Encoder-decoder", "Decoder-only"]) {
      await user.click(screen.getByRole("radio", { name }));
      check();
    }
    await user.click(screen.getByRole("radio", { name: "t4" }));
    check();
  });

  it("arrow keys move the native family radio group, and the live line follows", async () => {
    const user = userEvent.setup();
    render(<Intuition442 values={values} />);
    await user.click(screen.getByRole("radio", { name: "Decoder-only" }));
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Encoder-decoder" })).toBeChecked();
    expect(liveText()).toContain("Encoder-decoder:");
  });

  it("the Matrix is a real table: sr-only corner in a column header, row headers, no empty cell", () => {
    const { container } = render(<Intuition442 values={values} />);
    const table = screen.getByRole("table", { name: /Decoder-only: row token reads column token/ });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(5);
    expect(within(table).getAllByRole("rowheader")).toHaveLength(4);
    expect(container.querySelector("thead th .sr-only").textContent).toBe("Row");
    for (const td of cells(container)) expect(td.textContent.trim()).not.toBe("");
  });

  it("exactly one cell is marked, with the word Marked (not colour alone)", () => {
    const { container } = render(<Intuition442 values={values} />);
    expect(container.querySelectorAll("td[data-highlight]")).toHaveLength(1);
    expect(container.querySelector(".matrix-mark").textContent).toBe("Marked");
  });

  it("the table scroller is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition442 values={values} />);
    expect(tableGroup(container)).not.toHaveAttribute("tabindex");
    expect(tableGroup(container)).not.toHaveAttribute("role");
    expect(tableGroup(container)).not.toHaveAttribute("aria-label");
  });

  it("the encoder-decoder table is focusable and named only while it overflows", async () => {
    const user = userEvent.setup();
    const sizes = { scrollWidth: 600, clientWidth: 300 };
    const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
    const savedC = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
    try {
      const { container } = render(<Intuition442 values={values} />);
      await user.click(screen.getByRole("radio", { name: "Encoder-decoder" }));
      expect(tableGroup(container)).toHaveAttribute("tabindex", "0");
      expect(tableGroup(container)).toHaveAttribute("role", "group");
      expect(tableGroup(container)).toHaveAttribute("aria-label", expect.stringMatching(/\(scrolls sideways\)$/));
    } finally {
      if (saved) Object.defineProperty(HTMLElement.prototype, "scrollWidth", saved);
      else delete HTMLElement.prototype.scrollWidth;
      if (savedC) Object.defineProperty(HTMLElement.prototype, "clientWidth", savedC);
      else delete HTMLElement.prototype.clientWidth;
    }
  });

  it("no slide, lecture or sample-exam wording in the visible figure text", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    for (const name of ["Encoder-only", "Decoder-only", "Encoder-decoder"]) {
      await user.click(screen.getByRole("radio", { name }));
      const text = container.textContent;
      expect(text).not.toMatch(SLIDE_REF);
      expect(text).not.toMatch(EXAM_REF);
    }
  });
});

describe("See figure: three stacks with their mask grids", () => {
  const LABELS = [
    "Tokens",
    "Encoder-only layers (BERT)",
    "Token vectors",
    "Tokens",
    "Decoder-only layers (GPT)",
    "Next-word scores",
    "Source tokens",
    "Encoder layers (T5)",
    "Encoder output",
    "Target tokens",
    "Masked self-attention",
    "Cross-attention",
    "Next-word scores",
    "One layer of each",
  ];
  // Lit boxes at each step: the stack that step is about.
  const LIT = [
    ["Tokens", "Encoder-only layers (BERT)", "Token vectors"],
    ["Tokens", "Decoder-only layers (GPT)", "Next-word scores"],
    ["Decoder-only layers (GPT)"],
    ["Source tokens", "Encoder layers (T5)", "Encoder output", "Target tokens", "Masked self-attention", "Cross-attention", "Next-word scores"],
    ["Encoder-only layers (BERT)", "Decoder-only layers (GPT)", "Cross-attention", "One layer of each"],
  ];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const cellsOf = (name) => [...box(name).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
  const edgeWords = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const xy = (name, nth = 0) => {
    const n = [...document.querySelectorAll(".react-flow__node")].filter((el) => el.querySelector(".flow-label")?.textContent === name)[nth];
    const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform);
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  // Reference grids, plain loops: 1 where a token may read the other, 0 where it is blocked.
  const full = (n, m = n) => Array.from({ length: n }, () => Array.from({ length: m }, () => "1"));
  const causal = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j <= i ? "1" : "0")));

  it("is a group named for the three stacks, with fourteen boxes", () => {
    render(<See442 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Three model families as stacks, with their attention grids" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("each stack is drawn upward: input box at the bottom, layer box above it, output box on top", () => {
    render(<See442 step={0} values={values} animate={false} />);
    const bert = [xy("Tokens"), xy("Encoder-only layers (BERT)"), xy("Token vectors")];
    expect(bert[0].y).toBeGreaterThan(bert[1].y);
    expect(bert[1].y).toBeGreaterThan(bert[2].y);
    expect(bert[0].x).toBe(bert[1].x);
    expect(xy("Target tokens").y).toBeGreaterThan(xy("Masked self-attention").y);
    expect(xy("Masked self-attention").y).toBeGreaterThan(xy("Cross-attention").y);
    expect(xy("Cross-attention").y).toBeGreaterThan(xy("Next-word scores", 1).y);
  });

  it("each stack has a repeat badge, and the encoder output feeds the cross-attention layer", () => {
    render(<See442 step={0} values={values} animate={false} />);
    expect([...document.querySelectorAll(".flow-group-badge")].map((b) => b.textContent)).toEqual(["× N layers", "× N layers", "× N layers", "× N layers"]);
    const words = edgeWords();
    expect(words).toContain("Encoder output to Cross-attention: K, V: 4×4");
    expect(words).toContain("Tokens to Encoder-only layers (BERT): 4 rows");
    expect(words).toContain("× N layers: Masked self-attention, Cross-attention");
  });

  it("the grids are the real masks: full 4 by 4, causal triangle, source grid, target triangle, cross 4 by 4", () => {
    render(<See442 step={4} values={values} animate={false} />);
    expect(cellsOf("Encoder-only layers (BERT)")).toEqual(full(4).flat());
    expect(cellsOf("Decoder-only layers (GPT)")).toEqual(causal(4).flat());
    expect(cellsOf("Encoder layers (T5)")).toEqual(full(4).flat());
    expect(cellsOf("Masked self-attention")).toEqual(causal(4).flat());
    expect(cellsOf("Cross-attention")).toEqual(full(4, 4).flat());
    expect(cellsOf("Decoder-only layers (GPT)").filter((c) => c === "1")).toHaveLength(10);
  });

  it("at each step the lit boxes are the stack the step is about", () => {
    LIT.forEach((names, s) => {
      const { unmount } = render(<See442 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...names].sort());
      unmount();
    });
  });

  it("a layer box shows its operation until its step, then its visible-pair count; blocked appears at step 2", () => {
    const { unmount } = render(<See442 step={0} values={values} animate={false} />);
    expect(subOf("Encoder-only layers (BERT)")).toBe("16 pairs");
    expect(subOf("Decoder-only layers (GPT)")).toBe("on and below the diagonal");
    expect(subOf("Cross-attention")).toBe("target × source");
    expect(subOf("One layer of each")).toBe("add the three");
    unmount();
    const b = render(<See442 step={2} values={values} animate={false} />);
    expect(subOf("Decoder-only layers (GPT)")).toBe("10 visible, 6 hidden");
    b.unmount();
    render(<See442 step={4} values={values} animate={false} />);
    expect(subOf("Cross-attention")).toBe("16 pairs");
    expect(subOf("Masked self-attention")).toBe("10 pairs");
    expect(subOf("Encoder layers (T5)")).toBe("16 pairs");
    expect(subOf("One layer of each")).toBe("16 + 10 + 16 = 42 pairs");
  });

  it("mutating the bound lengths changes the grids and the counts", () => {
    const edited = structuredClone(subject);
    edited.data.examples.pairs = { n: 4, nSrc: 2, nTgt: 3 };
    const v = bind(edited).values;
    render(<See442 step={4} values={v} animate={false} />);
    expect(cellsOf("Encoder layers (T5)")).toEqual(full(2).flat());
    expect(cellsOf("Masked self-attention")).toEqual(causal(3).flat());
    expect(cellsOf("Cross-attention")).toEqual(full(3, 2).flat());
    expect(subOf("One layer of each")).toBe("4 + 6 + 6 = 16 pairs");
  });

  it("every grid cell is a real 0 or 1 and no value is undefined or NaN at each step", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See442 step={s} values={values} animate={false} />);
      for (const c of container.querySelectorAll(".flow-cell")) expect(c.textContent).toMatch(/^[01]$/);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
  });

  it("the Decoder-only dialog lists the visible cells per row, the triangle count 10 and the blocked count", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See442 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Decoder-only layers/ }));
    const dialog = screen.getByRole("dialog", { name: "Decoder-only layers" });
    expect(dialog.textContent).toContain("Visible per row: 1, 2, 3, 4");
    expect(dialog.textContent).toContain("= 10");
    expect(dialog.textContent).toContain("16 − 10 = 6");
  });

  it("the Cross-attention dialog gives the grid as target by source: 4·4 = 16", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See442 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Cross-attention/ }));
    expect(screen.getByRole("dialog", { name: "Cross-attention" }).textContent).toContain("= 4·4 = 16");
  });

  it("opening a box shows a dialog; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See442 step={2} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Decoder-only layers/ });
    await user.click(b);
    expect(screen.getByRole("dialog", { name: "Decoder-only layers" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("SeeIt walks the five captions, filled with numbers, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See442} values={values} label="Counting attention pairs: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current().sort()).toEqual([...LIT[i]].sort());
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    subject.seeIt.steps.forEach((s, i) => expect(captions[i]).toBe(fill(s.caption, values)));
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("In an encoder-only stack every token may read every token, so the full grid on 4 tokens has 4·4 = 16 visible pairs.");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See442} values={values} label="Counting attention pairs: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Decoder-only layers (GPT)"]);
    await user.keyboard("{ArrowLeft}");
    expect(current().sort()).toEqual([...LIT[1]].sort());
  });
});

describe("printed numbers and names", () => {
  const NUMBER_RUNS = /\d+(?:\.\d+)?/g;

  it("Intuition: every count in the live line is a real whole number at the start and for every family and query", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition442 values={values} />);
    const check = (where) => {
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      const counts = liveText().match(NUMBER_RUNS);
      expect(counts.length, where).toBeGreaterThanOrEqual(4);
      for (const c of counts) expect(c, where).toMatch(/^\d+$/);
      // Each cell prints a word, never a stray number or blank.
      for (const td of cells(container)) expect(td.textContent.trim(), where).toMatch(/^(Marked )?(sees|blocked)$/);
    };
    check("start");
    for (const family of ["Encoder-only", "Decoder-only", "Encoder-decoder"]) {
      await user.click(screen.getByRole("radio", { name: family }));
      check(family);
      for (const radio of within(screen.getByRole("group", { name: "Query token" })).getAllByRole("radio")) {
        await user.click(radio);
        check(`${family} ${radio.closest("label").textContent}`);
      }
    }
  });

  it("See: every box line, packet label and dialog line is free of blank values at each of the five steps", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See442 step={s} values={values} animate={false} />);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      await user.click(screen.getAllByRole("button")[s]);
      const dialog = screen.getByRole("dialog");
      expect(plainText(dialog), `dialog ${s}`).not.toMatch(BLANK_TEXT);
      expect(dialog.textContent, `dialog ${s}`).toMatch(/\d/);
      await user.keyboard("{Escape}");
      unmount();
    }
  });

  it("every radio has a plain name: no spoken maths and no raw TeX", () => {
    render(<Intuition442 values={values} />);
    for (const r of screen.getAllByRole("radio")) expect(r).toHaveAccessibleName(PLAIN_NAME);
  });

  it("the figures have no slider or number box, so no pointer-drag live-region case exists", () => {
    render(<Intuition442 values={values} />);
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });
});

describe("Intuition extra panel: the three families side by side", () => {
  const panel = () => screen.getByRole("group", { name: "The three families side by side" });
  const rowsOf = (t) => [...t.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((c) => c.textContent));

  it("is a real table with a caption, three family columns and a screen-reader corner", () => {
    render(<Intuition442 values={values} />);
    const t = within(panel()).getByRole("table", { name: "Encoder-only, decoder-only and encoder-decoder compared" });
    expect(within(t).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Criterion", "Encoder-only", "Decoder-only", "Encoder-decoder"]);
    expect(rowsOf(t).map((r) => r[0])).toEqual(["Models", "Attention", "Pairs for 4 tokens", "Pretraining objective", "Model reads", "Model predicts", "Typical tasks"]);
  });

  it("prints the live pair counts: 16 of 16, 10 of 16, and 42 as 16 + 10 + 16", () => {
    render(<Intuition442 values={values} />);
    const pairs = rowsOf(within(panel()).getByRole("table")).find((r) => r[0] === "Pairs for 4 tokens");
    expect(pairs.slice(1)).toEqual(["16 of 16", "10 of 16", "42 (16 + 10 + 16)"]);
  });

  it("runs each objective on the ten-token sentence: masked words, every next token, corrupted spans", () => {
    render(<Intuition442 values={values} />);
    const rows = rowsOf(within(panel()).getByRole("table"));
    const reads = rows.find((r) => r[0] === "Model reads");
    const predicts = rows.find((r) => r[0] === "Model predicts");
    expect(reads[1]).toBe("Thank you for [MASK] me to your party [MASK] week");
    expect(reads[2]).toBe("Thank you for inviting me to your party last week");
    expect(reads[3]).toBe("Encoder: Thank you <X> me to your party <Y> week");
    expect(predicts.slice(1)).toEqual(["inviting, last (2 of 10 tokens)", "Each next token (9 predictions)", "Decoder: <X> for inviting <Y> last <Z>"]);
  });

  it("every cell has text, nothing is blank, NaN or undefined, and the wording is clean", () => {
    const { container } = render(<Intuition442 values={values} />);
    for (const td of panel().querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
    expect(plainText(panel())).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });

  it("draws nothing when the bound sentences are missing, and the main figure still renders", () => {
    const { f, ...rest } = values;
    render(<Intuition442 values={{ ...rest, f: {} }} />);
    expect(screen.queryByRole("group", { name: "The three families side by side" })).toBeNull();
    expect(screen.getByRole("group", { name: "Who may read whom in each model family" })).toBeInTheDocument();
  });
});
