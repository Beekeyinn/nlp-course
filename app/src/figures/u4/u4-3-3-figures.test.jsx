// 4.3.3 figures through their real components: Intuition (decoder-word radios, weight table, live summary) and See (five-stage Flow plus the row strip in SeeIt).
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-3-3.js";
import { subject } from "../../../../js/units/u4/text/u4-3-3.js";
import Intuition433 from "./u4-3-3-intuition.jsx";
import See433 from "./u4-3-3-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const STRIP_PATH = /Cross-attention for one decoder word/;
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const radio = (name) => screen.getByRole("radio", { name });
const table = (c) => c.querySelector("table.u433-map");
const bodyCells = (c) => [...table(c).querySelectorAll("tbody td")].map((td) => td.childNodes[0].textContent);
const marks = (c) => [...c.querySelectorAll(".u433-mark")].map((m) => m.textContent);
const readingRows = (c) =>
  [...table(c).querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.childNodes[0].textContent));
// Every number a figure prints must be a real 4-dp string, never a dash, NaN or undefined.
const REAL = /^-?\d+\.\d{4}$/;
const BAD = /NaN|undefined|—|(^|\s)-(\s|$)/;

describe("Intuition figure: decoder-word radios and weight table", () => {
  it("the group is labelled Cross-attention reader and the decoder radios are chat and dort, chat checked first", () => {
    render(<Intuition433 values={values} />);
    expect(screen.getByRole("group", { name: "Cross-attention reader" })).toBeInTheDocument();
    const set = screen.getByRole("group", { name: "Decoder word to read" });
    expect(within(set).getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(["chat", "dort"]);
    expect(radio("chat")).toBeChecked();
    expect(radio("dort")).not.toBeChecked();
  });

  it("the table is a real table with a caption, a corner header with sr-only text, and th scope on headers", () => {
    const { container } = render(<Intuition433 values={values} />);
    expect(table(container)).toBeTruthy();
    expect(table(container).querySelector("caption").textContent).toBe(
      "Cross-attention weights: each row is one decoder word, each column one source word",
    );
    const corner = table(container).querySelector("thead tr > th");
    expect(corner.querySelector(".sr-only").textContent).toBe("Decoder word");
    const heads = [...table(container).querySelectorAll("thead th")].map((th) => th.getAttribute("scope"));
    expect(heads).toEqual(["col", "col", "col", "col", "col"]);
    expect([...table(container).querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["Decoder word", "The", "cat", "sleeps", "Sum"]);
    expect([...table(container).querySelectorAll("tbody th")].every((th) => th.getAttribute("scope") === "row")).toBe(true);
  });

  it("no empty td: every body and foot cell prints a number", () => {
    const { container } = render(<Intuition433 values={values} />);
    const cells = [...table(container).querySelectorAll("td")];
    expect(cells).toHaveLength(2 * 4 + 4); // two body rows of four cells, then the Sum row of four
    for (const td of cells) expect(td.textContent.trim()).not.toBe("");
  });

  it("initial printed values: chat's row, the Sum column, the Sum row and the total are real 4-dp numbers", () => {
    const { container } = render(<Intuition433 values={values} />);
    expect(readingRows(container)).toEqual([
      ["chat", "0.0501", "0.8482", "0.1017", "1.0000"],
      ["dort", "0.5760", "0.1400", "0.2840", "1.0000"],
    ]);
    const foot = [...table(container).querySelectorAll("tfoot td")].map((td) => td.textContent);
    expect(foot).toEqual(["0.6261", "0.9882", "0.3857", "2.0000"]);
  });

  it("the chosen row (chat) is marked: 'reading' on its header and 'most' on cat, the largest cell", () => {
    const { container } = render(<Intuition433 values={values} />);
    expect(marks(container)).toEqual(["reading", "most"]);
    const most = [...container.querySelectorAll(".u433-mark")].find((m) => m.textContent === "most");
    expect(most.closest("td").textContent).toBe("0.8482most");
  });

  it("choosing dort moves the outline, the reading mark and the most mark to The (0.5760)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition433 values={values} />);
    await user.click(radio("dort"));
    expect(radio("dort")).toBeChecked();
    expect(marks(container)).toEqual(["reading", "most"]);
    const most = [...container.querySelectorAll(".u433-mark")].find((m) => m.textContent === "most");
    expect(most.closest("td").textContent).toBe("0.5760most");
    expect(container.querySelector('th[data-on]').textContent).toBe("dortreading");
  });

  it("every printed number is a real 4-dp string at the start and after each decoder choice", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition433 values={values} />);
    const check = (state) => {
      for (const s of bodyCells(container)) expect(s, state).toMatch(REAL);
      const txt = container.textContent;
      expect(txt, state).not.toMatch(BAD);
      expect(container.querySelector(".u433-total-text").textContent, state).not.toMatch(BAD);
    };
    check("chat");
    await user.click(radio("dort"));
    check("dort");
  });

  it("the arrow keys move between the two radios and change the chosen row", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition433 values={values} />);
    radio("chat").focus();
    await user.keyboard("{ArrowDown}");
    expect(radio("dort")).toHaveFocus();
    expect(radio("dort")).toBeChecked();
    expect(readingRows(container)[1][0]).toBe("dort");
    await user.keyboard("{ArrowUp}");
    expect(radio("chat")).toBeChecked();
  });

  it("the live summary is polite and atomic, starts with the chat row, and updates on keyboard and mouse", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition433 values={values} />);
    const region = container.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(region).toBeTruthy();
    expect(liveText()).toBe(
      "Row of chat, how it reads the source: The 0.0501, cat 0.8482, sleeps 0.1017. Largest: cat. Total 1.0000. Context [1.6964, 0.2535].",
    );
    radio("chat").focus();
    await user.keyboard("{ArrowDown}");
    expect(liveText()).toBe(
      "Row of dort, how it reads the source: The 0.5760, cat 0.1400, sleeps 0.2840. Largest: The. Total 1.0000. Context [0.2801, 1.1440].",
    );
    await user.click(radio("chat"));
    expect(liveText()).toContain("Row of chat");
  });

  it("the row split and the context line print the same numbers as the table", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition433 values={values} />);
    const lines = () => [...container.querySelectorAll(".u433-total-text")].map((p) => p.textContent);
    expect(lines()).toEqual([
      "chat splits its reading: The 0.0501, cat 0.8482, sleeps 0.1017.",
      "Context of chat = weights × values = [1.6964, 0.2535]",
    ]);
    await user.click(radio("dort"));
    expect(lines()[1]).toBe("Context of dort = weights × values = [0.2801, 1.1440]");
  });

  it("the split bar is hidden from AT and its segments follow the row split", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition433 values={values} />);
    const svg = container.querySelector("svg.u433-svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    const widths = () => [...svg.querySelectorAll("rect.u433-seg")].map((r) => Number(r.getAttribute("width")));
    const w0 = widths();
    expect(w0.map((w) => w.toFixed(4))).toEqual(["5.0133", "84.8192", "10.1675"]);
    await user.click(radio("dort"));
    expect(widths().map((w) => w.toFixed(4))).toEqual(["57.5975", "14.0029", "28.3995"]);
  });

  it("no numeric input, so no invalid-entry alert appears", () => {
    render(<Intuition433 values={values} />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it("the table is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition433 values={values} />);
    const scroller = container.querySelector(".u433-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the table text never says slide, lecture or class material", () => {
    const { container } = render(<Intuition433 values={values} />);
    expect(container.textContent).not.toMatch(/slides?|lecture|class material/i);
  });
});

// Overflow forcing for the scroller: jsdom reports scrollWidth and clientWidth as 0.
describe("Intuition figure: scroller only while it overflows", () => {
  let sizes;
  let saved;
  beforeEach(() => {
    sizes = { scrollWidth: 0, clientWidth: 0 };
    saved = {
      scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
    };
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
  });
  afterEach(() => {
    for (const [key, desc] of Object.entries(saved)) {
      if (desc) Object.defineProperty(HTMLElement.prototype, key, desc);
      else delete HTMLElement.prototype[key];
    }
  });

  it("when the table overflows it is a named, focusable group", () => {
    sizes = { scrollWidth: 600, clientWidth: 300 };
    const { container } = render(<Intuition433 values={values} />);
    const scroller = container.querySelector(".u433-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Cross-attention weights (scrolls sideways)");
    scroller.focus();
    expect(document.activeElement).toBe(scroller);
  });

  it("a resize observer callback re-measures without a change of decoder word", () => {
    sizes = { scrollWidth: 600, clientWidth: 300 };
    const { container } = render(<Intuition433 values={values} />);
    const scroller = container.querySelector(".u433-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    sizes = { scrollWidth: 300, clientWidth: 300 };
    act(() => {
      for (const ro of globalThis.ResizeObserver.instances) ro.trigger();
    });
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });
});

// See figure: the five-stage Flow and the row strip under it.
describe("See figure: wiring and the five stages, with the row strip", () => {
  const ORDER = ["Encoder states", "Decoder state", "Keys K", "Query Q", "Values V", "Score", "Scale", "Softmax", "Blend", "Next word"];
  // Lit boxes per step: step 0 is the wiring.
  const LIT = [
    ["Encoder states", "Decoder state", "Keys K", "Query Q", "Values V"],
    ["Score"],
    ["Scale"],
    ["Softmax"],
    ["Blend"],
    ["Next word"],
  ];
  const FLOW = "Cross-attention: encoder states give K and V, the decoder state gives Q";

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
  const cellsOf = (name) => [...box(name).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const strip = (c) => c.querySelector("table.u433-map");
  const words = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const xy = (name) => {
    const n = [...document.querySelectorAll(".react-flow__node")].find((el) => el.querySelector(".flow-label")?.textContent === name);
    const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform);
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  // Reference, plain loops: scores of the chat query against each key, then the printed form.
  const toy = subject.data.examples.chat;
  const show = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(4));

  it("is a group named for the wiring, with ten boxes", () => {
    render(<See433 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW })).toBeInTheDocument();
    expect(labels()).toEqual(ORDER);
  });

  it("the wiring is drawn: encoder states feed K and V, the decoder state feeds Q, K and Q feed Score", () => {
    render(<See433 step={0} values={values} animate={false} />);
    const w = words();
    expect(w).toContain("Encoder states to Keys K: keys: 3 × 2");
    expect(w).toContain("Encoder states to Values V: values: 3 × 2");
    expect(w).toContain("Decoder state to Query Q: query: 1 × 2");
    expect(w).toContain("Keys K to Score: K: 3 × 2");
    expect(w).toContain("Query Q to Score: q: 1 × 2");
    expect(w).toContain("Values V skips to Blend: V: 3 × 2");
    expect(xy("Encoder states").x).toBeLessThan(xy("Keys K").x);
    expect(xy("Decoder state").x).toBeLessThan(xy("Query Q").x);
    expect(xy("Keys K").y).toBeLessThan(xy("Query Q").y);
    expect(xy("Query Q").y).toBeLessThan(xy("Values V").y);
    expect(xy("Query Q").x).toBeLessThan(xy("Score").x);
    expect(xy("Score").x).toBeLessThan(xy("Scale").x);
    expect(xy("Blend").x).toBeLessThan(xy("Next word").x);
  });

  it("V reaches Blend by a skip edge that passes under Score, Scale and Softmax", () => {
    const { container } = render(<See433 step={0} values={values} animate={false} />);
    expect(container.querySelectorAll('path.flow-edge[data-route="skip"]')).toHaveLength(1);
  });

  it("at each step the lit boxes are the ones that work now; the wiring step lights five boxes and three arrows", () => {
    LIT.forEach((names, s) => {
      const { unmount } = render(<See433 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...names].sort());
      expect(litEdges(), `step ${s}`).toBe([3, 2, 1, 1, 2, 1][s]);
      unmount();
    });
  });

  it("the live numbers fill the boxes: K and V from the data, Q of chat, then each stage's row", () => {
    render(<See433 step={5} values={values} animate={false} />);
    expect(cellsOf("Encoder states")).toEqual(toy.source);
    expect(cellsOf("Keys K")).toEqual(toy.K.flat().map(show));
    expect(cellsOf("Values V")).toEqual(toy.V.flat().map(show));
    expect(cellsOf("Query Q")).toEqual(toy.Q.map(show));
    expect(cellsOf("Score")).toEqual(["0", "4", "1"]);
    expect(cellsOf("Scale")).toEqual(["0.0000", "2.8284", "0.7071"]);
    expect(cellsOf("Softmax")).toEqual(["0.0501", "0.8482", "0.1017"]);
    expect(cellsOf("Blend")).toEqual(["1.6964", "0.2535"]);
    expect(cellsOf("Next word")).toEqual(["0.5760", "0.1400", "0.2840"]);
  });

  it("a box shows its operation until its step, then its live result", () => {
    const { unmount } = render(<See433 step={0} values={values} animate={false} />);
    expect(subOf("Score")).toBe("q · kⱼ");
    expect(subOf("Scale")).toBe("÷ √dₖ");
    expect(subOf("Softmax")).toBe("row softmax");
    expect(subOf("Keys K")).toBe("3 × 2");
    expect(subOf("Decoder state")).toBe("word: chat");
    expect(box("Score").querySelector(".flow-cell")).toBeNull();
    unmount();
    render(<See433 step={2} values={values} animate={false} />);
    expect(subOf("Score")).toBe("3 scores");
    expect(subOf("Scale")).toBe("÷ 1.4142");
    expect(subOf("Softmax")).toBe("row softmax");
  });

  it("the Softmax box names the top source word and marks its weight; the Next word box names dort's top word, The", () => {
    render(<See433 step={5} values={values} animate={false} />);
    expect(subOf("Softmax")).toBe("cat 0.8482");
    expect([...box("Softmax").querySelectorAll(".flow-cell")].findIndex((c) => c.hasAttribute("data-hi"))).toBe(1);
    expect(subOf("Next word")).toBe("dort reads The");
    expect([...box("Next word").querySelectorAll(".flow-cell")].findIndex((c) => c.hasAttribute("data-hi"))).toBe(0);
  });

  it("mutating the bound keys changes the scores and the weights the boxes show", () => {
    const edited = structuredClone(subject);
    edited.data.examples.chat.K = [[2, 0], [0, 1], [0.5, 0.5]];
    const v = bind(edited).values;
    render(<See433 step={5} values={v} animate={false} />);
    expect(cellsOf("Keys K")).toEqual(["2", "0", "0", "1", "0.5000", "0.5000"]);
    expect(cellsOf("Score")).toEqual(["4", "0", "1"]);
    expect(cellsOf("Softmax")).not.toEqual(["0.0501", "0.8482", "0.1017"]);
    expect(subOf("Softmax").startsWith("The ")).toBe(true);
  });

  it("no arrow dot at step 0 beyond the wiring: three dots there, one at step 1", () => {
    const { rerender } = render(<See433 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(3);
    rerender(<See433 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(2);
  });

  it("opening the Score box shows its dot products with the live numbers; Escape returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See433 step={1} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Score/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Score" });
    expect(dialog.textContent).toContain("= 0");
    expect(dialog.textContent).toContain("= 4");
    expect(dialog.textContent).toContain("= 1");
    expect(dialog.textContent).toContain("(cat)");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the Keys K and Values V dialogs list one row per source word", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See433 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Keys K/ }));
    expect(screen.getByRole("dialog", { name: "Keys K" }).textContent).toContain("[[0, 1], [2, 0], [0.5, 0.5]]");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Values V/ }));
    expect(screen.getByRole("dialog", { name: "Values V" }).textContent).toContain("[[0, 1], [2, 0], [0, 2]]");
  });

  it("the Blend dialog shows the context and the largest share, in words and maths", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See433 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Blend/ }));
    const dialog = screen.getByRole("dialog", { name: "Blend" });
    expect(dialog.textContent).toContain("1.6964, 0.2535");
    expect(dialog.textContent).toContain("Largest share: cat");
    expect(dialog.textContent).toContain("0.8482");
    expect(dialog.textContent).not.toMatch(/NaN|undefined|\{\{/);
  });

  it("the Softmax dialog says the weights add up to 1.0000", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See433 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Softmax/ }));
    const dialog = screen.getByRole("dialog", { name: "Softmax" });
    expect(dialog.textContent).toContain("0.0501, 0.8482, 0.1017");
    expect(dialog.textContent).toContain("The weights add up to 1.0000.");
  });

  describe("row strip under the Flow, one row per step", () => {
    it("the strip's rows per step match the report: scores, scaled, weights with Sum and 'most', context, both rows", () => {
      const cases = [
        {
          step: 0,
          caption: "Key and value of each source word",
          heads: ["The", "cat", "sleeps"],
          rows: [
            ["Key", "[0, 1]", "[2, 0]", "[0.5000, 0.5000]"],
            ["Value", "[0, 1]", "[2, 0]", "[0, 2]"],
          ],
          sum: false,
        },
        { step: 1, caption: "Row of chat", heads: ["The", "cat", "sleeps"], rows: [["Scores", "0", "4", "1"]], sum: false },
        { step: 2, caption: "Row of chat", heads: ["The", "cat", "sleeps"], rows: [["Scaled", "0", "2.8284", "0.7071"]], sum: false },
        { step: 3, caption: "Row of chat", heads: ["The", "cat", "sleeps"], rows: [["Weights", "0.0501", "0.8482", "0.1017", "1.0000"]], sum: true },
        { step: 4, caption: "Context of chat", heads: ["Entry 1", "Entry 2"], rows: [["Context", "1.6964", "0.2535"]], sum: false },
        {
          step: 5,
          caption: "Both rows of the weight table",
          heads: ["The", "cat", "sleeps"],
          rows: [
            ["chat", "0.0501", "0.8482", "0.1017", "1.0000"],
            ["dort", "0.5760", "0.1400", "0.2840", "1.0000"],
          ],
          sum: true,
        },
      ];
      for (const c of cases) {
        const { container, unmount } = render(<See433 step={c.step} values={values} animate={false} />);
        expect(container.querySelector("table caption")?.textContent ?? "", `step ${c.step}`).toBe(c.caption);
        expect([...container.querySelectorAll("table thead th")].map((th) => th.textContent), `step ${c.step} heads`).toEqual(
          ["Row", ...c.heads, ...(c.sum ? ["Sum"] : [])],
        );
        const rows = [...container.querySelectorAll("table tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((x) => x.childNodes[0].textContent));
        expect(rows, `step ${c.step} rows`).toEqual(c.rows);
        unmount();
      }
    });

    it("step 3 marks the largest weight, cat, with 'most'; the other steps carry no 'most'", () => {
      const { container, unmount } = render(<See433 step={3} values={values} animate={false} />);
      expect(marks(container)).toEqual(["most"]);
      expect(strip(container).querySelectorAll("td")[1].textContent).toBe("0.8482most");
      unmount();
      const { container: c4 } = render(<See433 step={5} values={values} animate={false} />);
      expect(marks(c4)).toEqual([]);
    });

    it("the corner header is sr-only 'Row' and the strip is not a tab stop while it fits", () => {
      const { container } = render(<See433 step={3} values={values} animate={false} />);
      expect(strip(container).querySelector("thead th .sr-only").textContent).toBe("Row");
      const scroller = container.querySelector(".u433-strip");
      expect(scroller).not.toHaveAttribute("tabindex");
      expect(scroller).not.toHaveAttribute("role");
    });

    it("every printed strip number is a real number string at every step", () => {
      for (let s = 0; s < 6; s += 1) {
        const { container, unmount } = render(<See433 step={s} values={values} animate={false} />);
        const cells = [...container.querySelectorAll("table tbody td")].map((td) => td.childNodes[0].textContent);
        for (const c of cells) expect(c, `step ${s}`).toMatch(s === 0 ? /^\[-?\d+(\.\d{4})?, -?\d+(\.\d{4})?\]$/ : /^-?\d+(\.\d{4})?$/);
        unmount();
      }
    });
  });

  it("the See step captions fill with the real numbers, and the Back button is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See433} values={values} label="Cross-attention: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current().sort()).toEqual([...LIT[i]].sort());
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toContain("The, cat and sleeps");
    expect(captions[1]).toContain("chat");
    expect(captions[1]).toContain("the scores are 0, 4 and 1.");
    expect(captions[2]).toContain("0.0000, 2.8284 and 0.7071.");
    expect(captions[3]).toContain("0.0501, 0.8482 and 0.1017");
    expect(captions[3]).toContain("add up to 1.0000; cat takes the most.");
    expect(captions[4]).toContain("[1.6964, 0.2535]");
    expect(captions[5]).toContain("0.5760, 0.1400 and 0.2840");
  });

  it("SeeIt: Back and the arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See433} values={values} label="Cross-attention: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Scale"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Score"]);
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
    const { container } = render(<Intuition433 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, {}), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
      // The comparison panel (u433c) holds words, not numbers; it has its own test file.
      for (const td of container.querySelectorAll("td")) if (!td.closest(".u433c")) expect(cellText(td), where).toMatch(CELL);
    };
    check("start");
    for (const word of screen.getAllByRole("radio")) {
      await user.click(word);
      check(word.closest("label").textContent);
    }
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See433 step={s} values={values} animate={false} />);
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
