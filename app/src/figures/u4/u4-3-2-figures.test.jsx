// 4.3.2 figures through their real components: Intuition (token radios, causal-mask radios, weight table, live summary) and See (five-stage Flow in SeeIt, strip table).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-3-2.js";
import { subject } from "../../../../js/units/u4/text/u4-3-2.js";
import { refHits } from "../../../../tests/lib/patterns.js";
import Intuition432 from "./u4-3-2-intuition.jsx";
import See432 from "./u4-3-2-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const radio = (name) => screen.getByRole("radio", { name });
// Own text of a cell: its text nodes only, so the "reading", "blocked" and "changed" tags are left out.
const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
// Body rows of the weight table: [row header, cell, cell, ...] as printed (own text).
const bodyRows = (c) => [...c.querySelectorAll("table.u432-map tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map(own));
const cellsOf = (c) => [...c.querySelectorAll("table.u432-map td")];
// Visible text of a node: KaTeX's hidden MathML (annotation holds the TeX source) is left out.
const visible = (el) => {
  const c = el.cloneNode(true);
  c.querySelectorAll(".katex-mathml").forEach((n) => n.remove());
  return c.textContent;
};
// Every printed number-ish string in a figure: cells, tags, captions and visible paragraphs.
const printed = (c) => [...c.querySelectorAll("td, th, p, span, figcaption, caption")].map((el) => own(el)).filter(Boolean);
const NUM = /^(-?\d+\.\d{4}|-?\d+|−∞)$/;
const OPS = ["Q · Kᵀ", "÷ √dₖ, then mask", "row softmax", "A · V", "edit last token"];
const OUTS = [
  "last row [1, 1, 2]",
  "÷ 1.4142, 3 blocked",
  "first row [1, 0, 0]",
  "last row [1.2552, 1.5035]",
  "only row 3 changes",
];
const STAGES = ["Score", "Scale and mask", "Softmax", "Blend", "Edit the future"];
const PACKETS = ["scores: n × n", "masked: n × n", "weights: n × n", "Z: n × dᵥ"];

// Overflow is measured from the DOM: jsdom has no layout, so tests set the sizes the hook reads.
let sizes;
let saved;
const restore = (key, desc) => {
  if (desc) Object.defineProperty(HTMLElement.prototype, key, desc);
  else delete HTMLElement.prototype[key];
};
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
  restore("scrollWidth", saved.scrollWidth);
  restore("clientWidth", saved.clientWidth);
});
const overflowing = () => {
  sizes.scrollWidth = 600;
  sizes.clientWidth = 300;
};

describe("Intuition figure: token radios and causal-mask radios", () => {
  it("renders with the real bind() values and no console errors", () => {
    const errors = [];
    const spy = (...a) => errors.push(a.join(" "));
    const { error, warn } = console;
    console.error = spy;
    console.warn = spy;
    try {
      render(<Intuition432 values={values} />);
    } finally {
      console.error = error;
      console.warn = warn;
    }
    expect(errors).toEqual([]);
  });

  it("is a labelled group with two fieldsets: Token to read (I, like, NLP) and Causal mask (On, Off)", () => {
    render(<Intuition432 values={values} />);
    expect(screen.getByRole("group", { name: "Causal mask reader" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Token to read" }).querySelectorAll('input[type="radio"]')).toHaveLength(3);
    expect(screen.getByRole("group", { name: "Causal mask" }).querySelectorAll('input[type="radio"]')).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "I" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "like" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "NLP" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "On: no peeking ahead" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Off: sees the future" })).not.toBeChecked();
  });

  it("starts on the token like with the mask on: the printed rows are the causal weights, real numbers only", () => {
    const { container } = render(<Intuition432 values={values} />);
    expect(bodyRows(container)).toEqual([
      ["I", "1.0000", "0.0000", "0.0000", "1.0000"],
      ["like", "0.3302", "0.6698", "0.0000", "1.0000"],
      ["NLP", "0.2483", "0.2483", "0.5035", "1.0000"],
    ]);
    const blocked = cellsOf(container).filter((td) => td.hasAttribute("data-blocked"));
    expect(blocked.map(own)).toEqual(["0.0000", "0.0000", "0.0000"]);
    expect(container.querySelectorAll(".u432-mark")).toHaveLength(4); // reading tag + three blocked tags
  });

  it("the mask off shows the unmasked weights, with weight on later tokens and no blocked tags", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition432 values={values} />);
    await user.click(radio("Off: sees the future"));
    expect(bodyRows(container)[1]).toEqual(["like", "0.1978", "0.4011", "0.4011", "1.0000"]);
    expect(cellsOf(container).some((td) => td.hasAttribute("data-blocked"))).toBe(false);
    expect(container.querySelectorAll(".u432-mark")).toHaveLength(1);
  });

  it("picking I shows its row (the first token sees only itself), and picking NLP shows its three weights", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition432 values={values} />);
    await user.click(radio("I"));
    expect(bodyRows(container)[0]).toEqual(["I", "1.0000", "0.0000", "0.0000", "1.0000"]);
    await user.click(radio("NLP"));
    expect(bodyRows(container)[2]).toEqual(["NLP", "0.2483", "0.2483", "0.5035", "1.0000"]);
    expect(container.querySelector("th[data-on]")).toHaveTextContent("NLP");
  });

  it("every control changes at least one printed value: the token radio changes the reading line and split text, the mask radio changes the table", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition432 values={values} />);
    const readLine = () => container.querySelector(".u432-context").textContent;
    const splitText = () => container.querySelector(".u432-split-text").textContent;
    const start = { rows: JSON.stringify(bodyRows(container)), read: readLine(), split: splitText() };
    await user.click(radio("NLP"));
    // The table is the full matrix: a token pick only moves the reading tag and the summary lines.
    expect(JSON.stringify(bodyRows(container))).toBe(start.rows);
    expect(readLine()).not.toBe(start.read);
    expect(readLine()).toBe("NLP reads: I, like and NLP. Hidden: nothing.");
    expect(splitText()).toBe("Itself and earlier tokens (solid): 1.0000. Later tokens (dashed): 0.0000.");
    await user.click(radio("Off: sees the future"));
    expect(JSON.stringify(bodyRows(container))).not.toBe(start.rows);
    // NLP is the last token, so it reads every token with or without the mask: the bar does not move.
    expect(splitText()).toBe("Itself and earlier tokens (solid): 1.0000. Later tokens (dashed): 0.0000.");
  });

  it("the arrow keys move between token radios and the selected reading follows the keyboard", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition432 values={values} />);
    radio("like").focus();
    await user.keyboard("{ArrowRight}");
    expect(radio("NLP")).toBeChecked();
    expect(bodyRows(container)[2][0]).toBe("NLP");
    expect(liveText()).toContain("Row of NLP, mask on.");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(radio("I")).toBeChecked();
    expect(liveText()).toContain("Row of I, mask on.");
  });

  it("the table is real: a caption, a Token corner in sr-only text, th scope=col and th scope=row, no empty cell", () => {
    const { container } = render(<Intuition432 values={values} />);
    const table = container.querySelector("table.u432-map");
    expect(table.querySelector("caption")).toHaveTextContent("Attention weights: each row is one token asking, each column one key");
    const corner = table.querySelector("thead th");
    expect(corner.querySelector(".sr-only")).toHaveTextContent("Token");
    expect(corner.textContent.trim()).toBe("Token");
    expect([...table.querySelectorAll("thead th")].every((th) => th.getAttribute("scope") === "col")).toBe(true);
    expect([...table.querySelectorAll("tbody th")].every((th) => th.getAttribute("scope") === "row")).toBe(true);
    expect(cellsOf(container).every((td) => td.textContent.trim() !== "")).toBe(true);
  });

  it("every printed cell and summary number is a real number string at the start and after every control change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition432 values={values} />);
    const check = (label) => {
      for (const td of cellsOf(container)) {
        expect(own(td), `${label} cell`).toMatch(NUM);
      }
      expect(container.querySelector(".u432-sum") ? [...container.querySelectorAll(".u432-sum")].map(own) : []).toEqual(
        expect.arrayContaining([expect.stringMatching(NUM)]),
      );
      for (const s of printed(container)) expect(s, label).not.toMatch(/NaN|undefined|null|—|^-$/);
      expect(container.querySelector(".u432-split-text").textContent).toMatch(/\d\.\d{4}/);
    };
    check("start");
    await user.click(radio("I"));
    check("token I");
    await user.click(radio("NLP"));
    check("token NLP");
    await user.click(radio("Off: sees the future"));
    check("mask off");
    await user.click(radio("like"));
    check("mask off, like");
  });

  it("the sum column and the share bar print the real shares: mask on, like has all its weight on itself and earlier tokens", () => {
    const { container } = render(<Intuition432 values={values} />);
    expect(container.querySelector(".u432-split-text")).toHaveTextContent("Itself and earlier tokens (solid): 1.0000. Later tokens (dashed): 0.0000.");
    const rects = [...container.querySelectorAll("svg.u432-svg rect")];
    expect(Number(rects[0].getAttribute("width"))).toBeCloseTo(100, 9);
    expect(Number(rects[1].getAttribute("width"))).toBeCloseTo(0, 9);
  });

  it("with the mask off the bar splits as the unmasked row: row I earns 0.5989 of its weight on later tokens", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition432 values={values} />);
    await user.click(radio("Off: sees the future"));
    await user.click(radio("I"));
    expect(container.querySelector(".u432-split-text")).toHaveTextContent("Itself and earlier tokens (solid): 0.4011. Later tokens (dashed): 0.5989.");
  });

  it("the live region is polite and atomic, and speaks the weights on every radio change", async () => {
    const user = userEvent.setup();
    render(<Intuition432 values={values} />);
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
    expect(liveText()).toBe(
      "Row of like, mask on. Reads I and like; hidden: NLP. Weights: I 0.3302, like 0.6698, NLP 0.0000. Share on itself and earlier tokens 1.0000, on later tokens 0.0000.",
    );
    await user.click(radio("Off: sees the future"));
    expect(liveText()).toContain("Row of like, mask off. Reads I, like and NLP; hidden: nothing.");
    expect(liveText()).toContain("Share on itself and earlier tokens 0.5989, on later tokens 0.4011.");
  });

  it("the figure has no alert, no slider and no number box: invalid entry and empty draft cannot happen, so no alert is shown", async () => {
    const user = userEvent.setup();
    render(<Intuition432 values={values} />);
    await user.click(radio("NLP"));
    await user.click(radio("Off: sees the future"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it("the Intuition text has no slide, lecture or class-material wording (visible and aria strings)", () => {
    const { container } = render(<Intuition432 values={values} />);
    const visible = container.textContent;
    const labels = [...container.querySelectorAll("[aria-label]")].map((el) => el.getAttribute("aria-label")).join(" ");
    expect(refHits(visible + " " + labels)).toEqual([]);
  });

  it("the scroll region is a plain div with no tab stop, role or name while the table fits", () => {
    const { container } = render(<Intuition432 values={values} />);
    const scroller = container.querySelector(".u432-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("when the table overflows it is a named, focusable group", () => {
    overflowing();
    const { container } = render(<Intuition432 values={values} />);
    const scroller = container.querySelector(".u432-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Attention weights (scrolls sideways)");
    scroller.focus();
    expect(document.activeElement).toBe(scroller);
  });

  it("the split bar is hidden from AT and has no pointer drag: the figure uses radios only", () => {
    const { container } = render(<Intuition432 values={values} />);
    expect(container.querySelector("svg.u432-svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('input[type="range"]')).toBeNull();
  });
});

describe("See figure: five-stage Flow and the strip table", () => {
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const labels = () => [...document.querySelectorAll(".flow-box .flow-label")].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const strip = (c) => c.querySelector(".u432-strip");

  it("is a group named for the five stages, with the boxes left to right in order", () => {
    render(<See432 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Causal attention in five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
  });

  it("draws the four packet labels in order, each on its arrow", () => {
    render(<See432 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("at each step the current box is aria-current and only the arrow into it lights, with its packet", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See432 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(s === 0 ? [] : [PACKETS[s - 1]]);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See432 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("animate=false shows the end state: step 4 with every box at its result", () => {
    render(<See432 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(OUTS);
    expect(current()).toEqual(["Edit the future"]);
  });

  it("the Score dialog shows every row of QKᵀ in full", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See432 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Score/ }));
    const dialog = screen.getByRole("dialog", { name: "Score" });
    expect(dialog.textContent).toContain("I: [1, 0, 1]");
    expect(dialog.textContent).toContain("like: [0, 1, 1]");
    expect(dialog.textContent).toContain("NLP: [1, 1, 2]");
  });

  it("the Scale and mask dialog shows 6 of 9 visible pairs and 3 blocked, and the scaled row of like", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See432 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Scale and mask/ }));
    const dialog = screen.getByRole("dialog", { name: "Scale and mask" });
    expect(dialog.textContent).toContain("Visible pairs: 6 of 9. Blocked pairs: 3.");
    expect(visible(dialog)).toContain("like: [0.0000, 0.7071, −∞]");
    expect(visible(dialog)).toContain("I: [0.7071, −∞, −∞]");
    expect(visible(dialog)).toContain("= 1.4142");
  });

  it("the Edit the future dialog shows the edited token and both rows of the mask and no-mask comparison", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See432 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Edit the future/ }));
    const dialog = screen.getByRole("dialog", { name: "Edit the future" });
    expect(dialog.textContent).toContain("Edited token NLP: query and key [3, 0], value [5, 5].");
    expect(dialog.textContent).toContain("With the mask, row 1 stays [1.0000, 0.0000] and row 2 stays [0.3302, 1.3395].");
    expect(dialog.textContent).toContain("With the mask, row 3 becomes [4.9350, 4.9242].");
    expect(dialog.textContent).toContain("Without the mask, row 1 becomes [3.8468, 3.8443].");
  });

  it("Escape closes a Flow dialog and returns focus to its box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See432 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Softmax/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Softmax" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the strip at step 0 is the score grid as whole integers (show(): no decimals for integers)", () => {
    const { container } = render(<See432 step={0} values={values} animate={false} />);
    expect(strip(container).querySelector("caption")).toHaveTextContent("Scores: query row against key column");
    expect(bodyRows(strip(container))).toEqual([
      ["I", "1", "0", "1"],
      ["like", "0", "1", "1"],
      ["NLP", "1", "1", "2"],
    ]);
  });

  it("the strip at step 1 shows the scaled scores with minus infinity after the diagonal, and marks those cells blocked", () => {
    const { container } = render(<See432 step={1} values={values} animate={false} />);
    expect(strip(container).querySelector("caption")).toHaveTextContent("Scaled scores, blocked keys at minus infinity");
    expect(bodyRows(strip(container))).toEqual([
      ["I", "0.7071", "−∞", "−∞"],
      ["like", "0.0000", "0.7071", "−∞"],
      ["NLP", "0.7071", "0.7071", "1.4142"],
    ]);
    const blocked = [...strip(container).querySelectorAll("td[data-blocked]")].map(own);
    expect(blocked).toEqual(["−∞", "−∞", "−∞"]);
  });

  it("the strip at step 2 shows the weights with a Sum column, and every row adds up to 1.0000", () => {
    const { container } = render(<See432 step={2} values={values} animate={false} />);
    expect(strip(container).querySelector("caption")).toHaveTextContent("Attention weights: each row adds up to 1");
    expect(strip(container).querySelector("thead th:last-child")).toHaveTextContent("Sum");
    expect(bodyRows(strip(container))).toEqual([
      ["I", "1.0000", "0.0000", "0.0000", "1.0000"],
      ["like", "0.3302", "0.6698", "0.0000", "1.0000"],
      ["NLP", "0.2483", "0.2483", "0.5035", "1.0000"],
    ]);
  });

  it("the strip at step 3 shows the output rows with two value columns, real numbers only", () => {
    const { container } = render(<See432 step={3} values={values} animate={false} />);
    expect(strip(container).querySelector("caption")).toHaveTextContent("Output Z: row i blends values 1 to i");
    expect(bodyRows(strip(container))).toEqual([
      ["I", "1.0000", "0.0000"],
      ["like", "0.3302", "1.3395"],
      ["NLP", "1.2552", "1.5035"],
    ]);
  });

  it("the strip at step 4 compares before and after, with and without the mask, and tags only the cells that changed", () => {
    const { container } = render(<See432 step={4} values={values} animate={false} />);
    expect(strip(container).querySelector("caption")).toHaveTextContent("Output rows before and after editing the last token");
    const heads = [...strip(container).querySelectorAll("thead th")].map((th) => th.textContent);
    expect(heads).toEqual(["Token", "Mask, before", "Mask, after", "No mask, before", "No mask, after"]);
    const changed = [...strip(container).querySelectorAll(".u432-mark")].map(own);
    expect(changed).toEqual(["changed", "changed", "changed", "changed"]);
    expect(bodyRows(strip(container))[2]).toEqual(["NLP", "[1.2552, 1.5035]", "[4.9350, 4.9242]", "[1.2552, 1.5035]", "[4.9350, 4.9242]"]);
  });

  it("the strip is a plain div with no tab stop while it fits, and a named focusable group only while it overflows", () => {
    const { container, unmount } = render(<See432 step={2} values={values} animate={false} />);
    expect(strip(container)).not.toHaveAttribute("tabindex");
    unmount();
    overflowing();
    const second = render(<See432 step={2} values={values} animate={false} />);
    expect(strip(second.container)).toHaveAttribute("tabindex", "0");
    expect(strip(second.container)).toHaveAttribute("role", "group");
    expect(strip(second.container)).toHaveAttribute("aria-label", "Attention weights: each row adds up to 1 (scrolls sideways)");
  });

  it("every printed number in the strip and in the boxes is a real number string or −∞ at every step", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See432 step={s} values={values} animate={false} />);
      for (const td of container.querySelectorAll("td")) {
        const text = own(td) || td.textContent;
        expect(text, `step ${s}`).toMatch(/^(−∞|-?\d+(\.\d+)?)$|^\[.*\]$/);
      }
      for (const sub of subs()) expect(sub, `step ${s} box`).not.toMatch(/NaN|undefined|\{\{|null|^-$|—/);
      unmount();
    }
  });

  it("the See figure text has no slide, lecture or class-material wording (visible and aria strings)", () => {
    const { container } = render(<See432 step={4} values={values} animate={false} />);
    const labelsText = [...container.querySelectorAll("[aria-label]")].map((el) => el.getAttribute("aria-label")).join(" ");
    expect(refHits(container.textContent + " " + labelsText)).toEqual([]);
  });
});

describe("SeeIt: the five captions, Next and Back, filled with numbers", () => {
  it("walks the five captions and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See432} values={values} label="Causal attention: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe(STAGES[i]);
      captions.push(visible(document.querySelector(".seeit-caption")));
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Dot every query with every key: the grid of scores has 3 rows and 3 columns, and its last row is [1, 1, 2].");
    // KaTeX draws the radical as an SVG, so the visible text has no √ character; check the rest exactly.
    expect(captions[1]).toMatch(/^Divide by .*= 1\.4142 and put minus infinity after the diagonal: row like keeps 0\.0000 and 0\.7071 and loses its last key\.$/);
    expect(captions[2]).toBe("Softmax each row: row I becomes [1, 0, 0], row like becomes [0.3302, 0.6698, 0], and every row adds up to 1.0000.");
    expect(captions[3]).toBe("Multiply the weights by V: row like uses only the first two values and gives [0.3302, 1.3395].");
    expect(captions[4]).toBe(
      "Edit NLP and run again: with the mask only row 3 moves, from [1.2552, 1.5035] to [4.9350, 4.9242], but without it row 1 jumps to [3.8468, 3.8443].",
    );
  });

  it("Back is disabled on the first step and the arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See432} values={values} label="Causal attention: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Softmax");
    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Scale and mask");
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
    const { container } = render(<Intuition432 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, {}), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), where).toMatch(CELL);
    };
    check("start");
    for (const token of within(screen.getByRole("group", { name: "Token to read" })).getAllByRole("radio")) {
      await user.click(token);
      for (const mask of within(screen.getByRole("group", { name: "Causal mask" })).getAllByRole("radio")) {
        await user.click(mask);
        check(`${token.closest("label").textContent}, ${mask.closest("label").textContent}`);
      }
    }
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See432 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      // The blocked keys legitimately print the minus-infinity mark.
      expect(plainText(container).replaceAll("−∞", ""), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), `step ${s}`).toMatch(CELL);
      if (s === last) {
        for (const box of container.querySelectorAll(".flow-box")) {
          await user.click(box);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog).replaceAll("−∞", ""), `dialog ${box.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${box.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });
});
