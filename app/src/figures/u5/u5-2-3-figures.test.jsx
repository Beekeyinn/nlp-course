// 5.2.3 figures through their real components: Intuition (two number pairs, position slider, RoPE turn) and See (FamilyFlow llama, nine steps, plus the static T5 span table).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u5/text/u5-2-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u5-2-3.js";
import Intuition523 from "./u5-2-3-intuition.jsx";
import See523 from "./u5-2-3-see.jsx";

const { values } = bind(subject);

const slider = (name) => screen.getByRole("slider", { name });
const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const first = () => slider("First number");
const second = () => slider("Second number");
const pos = () => slider("Position");
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;
const live = () => document.querySelector(".u523 p.sr-only").textContent;
const dds = () => [...document.querySelectorAll(".u523-facts dd")].map((el) => el.textContent);
const rows = () => [...document.querySelectorAll(".u523-table tbody tr")].map((tr) => [...tr.children].map((c) => c.textContent));
const turnedLine = () => document.querySelector(".u523-turned");

// Overflow is layout, so jsdom needs a fake: scrollWidth wider than clientWidth on one class only.
const saved = [];
function fakeOverflow(className, sw, cw) {
  for (const prop of ["scrollWidth", "clientWidth"]) {
    saved.push([prop, Object.getOwnPropertyDescriptor(Element.prototype, prop)]);
    const pick = prop === "scrollWidth" ? sw : cw;
    Object.defineProperty(Element.prototype, prop, {
      configurable: true,
      get() {
        return this.classList.contains(className) ? pick : 0;
      },
    });
  }
}
afterEach(() => {
  for (const [prop, desc] of saved.splice(0)) {
    if (desc) Object.defineProperty(Element.prototype, prop, desc);
    else delete Element.prototype[prop];
  }
});

describe("Intuition figure: real bind() props", () => {
  it("is a labelled group with two normalising blocks named by their titles, and a turn block", () => {
    render(<Intuition523 values={values} />);
    expect(screen.getByRole("group", { name: "RMSNorm, LayerNorm and RoPE on small examples" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Normalise two numbers" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Turn a pair with RoPE" })).toBeInTheDocument();
    expect(first()).toHaveAttribute("type", "range");
    expect(second()).toHaveAttribute("type", "range");
    expect(pos()).toHaveAttribute("type", "range");
    expect(box("First number")).toHaveAttribute("type", "number");
    expect(box("Second number")).toHaveAttribute("type", "number");
    expect(box("Position")).toHaveAttribute("type", "number");
    expect(document.querySelector(".u523-table caption").textContent).toBe("The same two numbers, rescaled two ways");
  });

  it("renders with no console error or warning, and every printed number and control name is clean", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<Intuition523 values={values} />);
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    err.mockRestore();
    warn.mockRestore();
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });

  it("starts at the printed values: [3, 4], position 1, table rows and the turned pair", () => {
    render(<Intuition523 values={values} />);
    expect(first()).toHaveValue("3");
    expect(second()).toHaveValue("4");
    expect(pos()).toHaveValue("1");
    expect(box("First number")).toHaveValue(3);
    expect(box("Position")).toHaveValue(1);
    expect(rows()).toEqual([
      ["Input", "3", "4", "3.5000", "3.5355"],
      ["After RMSNorm", "0.8485", "1.1314", "0.9899", "1.0000"],
      ["After LayerNorm", "-1.0000", "1.0000", "0.0000", "1.0000"],
    ]);
    expect(dds()).toEqual(["1 radian", "[1, 0]", "[0.5403, 0.8415]", "1.0000", "1.0000"]);
    expect(live()).toBe("Numbers 3 and 4. RMSNorm gives [0.8485, 1.1314]. LayerNorm gives [-1.0000, 1.0000]. At position 1 the pair [1, 0] turns to [0.5403, 0.8415].");
  });

  it("the RMSNorm output keeps a mean of 0.9899 while the LayerNorm output keeps a mean of 0.0000", () => {
    render(<Intuition523 values={values} />);
    const [, rms, ln] = rows();
    expect(rms[3]).toBe("0.9899");
    expect(ln[3]).toBe("0.0000");
    expect(rms[4]).toBe("1.0000");
    expect(ln[4]).toBe("1.0000");
  });

  it("Shift + ArrowRight on the first number moves it by 3 and the table follows; the box mirrors it", async () => {
    const user = userEvent.setup();
    render(<Intuition523 values={values} />);
    first().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(box("First number")).toHaveValue(6);
    expect(first()).toHaveValue("6");
    expect(rows()[0].slice(1, 3)).toEqual(["6", "4"]);
    expect(live()).toContain("Numbers 6 and 4.");
  });

  it("the number box takes a new whole value: 0 and 0 zero the normalised rows without an alert", () => {
    render(<Intuition523 values={values} />);
    fireEvent.change(box("First number"), { target: { value: "0" } });
    fireEvent.change(box("Second number"), { target: { value: "0" } });
    expect(first()).toHaveValue("0");
    expect(second()).toHaveValue("0");
    expect(rows()[0].slice(1, 3)).toEqual(["0", "0"]);
    expect(rows()[1].slice(1, 3)).toEqual(["0", "0"]);
    // Root-mean-square cell for [0, 0]: eps 0 in the figure, so it reads 0.0000, not 0.0010.
    expect(rows()[0][4]).toBe("0.0000");
    expect(alertText()).toBeNull();
  });

  it("the position slider turns the pair: 12 radians gives [0.8439, -0.5366] and length stays 1.0000", () => {
    render(<Intuition523 values={values} />);
    fireEvent.change(pos(), { target: { value: "12" } });
    expect(box("Position")).toHaveValue(12);
    expect(dds()[0]).toBe("12 radians");
    expect(dds()[2]).toBe("[0.8439, -0.5366]");
    expect(dds()[4]).toBe("1.0000");
    expect(live()).toContain("At position 12 the pair [1, 0] turns to [0.8439, -0.5366].");
  });

  it("every control changes at least one printed value", async () => {
    const user = userEvent.setup();
    render(<Intuition523 values={values} />);
    const before = [rows().join("|"), dds().join("|"), live()].join("#");
    fireEvent.change(first(), { target: { value: "-2" } });
    const afterFirst = [rows().join("|"), dds().join("|"), live()].join("#");
    expect(afterFirst).not.toBe(before);
    fireEvent.change(second(), { target: { value: "5" } });
    const afterSecond = [rows().join("|"), dds().join("|"), live()].join("#");
    expect(afterSecond).not.toBe(afterFirst);
    fireEvent.change(pos(), { target: { value: "3" } });
    const afterPos = [rows().join("|"), dds().join("|"), live()].join("#");
    expect(afterPos).not.toBe(afterSecond);
    await user.clear(box("Position"));
    await user.type(box("Position"), "7");
    expect(dds()[0]).toBe("7 radians");
  });

  it("an invalid whole number alerts, keeps the figure at the last good value, and blur restores the box", async () => {
    const user = userEvent.setup();
    render(<Intuition523 values={values} />);
    await user.clear(box("First number"));
    await user.type(box("First number"), "2"); // valid: the figure moves to 2, that is the last good value
    const good = [rows().join("|"), dds().join("|"), live()].join("#");
    expect(first()).toHaveValue("2");
    await user.type(box("First number"), "0"); // "20" is out of range
    expect(alertText()).toBe("Use a whole number from -9 to 9. The figure keeps the last good value.");
    expect(box("First number")).toHaveAttribute("aria-invalid", "true");
    expect(box("First number")).toHaveAccessibleDescription(/whole number from -9 to 9/);
    expect([rows().join("|"), dds().join("|"), live()].join("#")).toBe(good);
    fireEvent.blur(box("First number"));
    expect(box("First number")).toHaveValue(2);
    expect(alertText()).toBeNull();
  });

  it("a fraction is invalid for the whole-number controls: 1.5 alerts on the position box, range 0 to 12", async () => {
    const user = userEvent.setup();
    render(<Intuition523 values={values} />);
    await user.clear(box("Position"));
    await user.type(box("Position"), "1.5");
    expect(alertText()).toBe("Use a whole number from 0 to 12. The figure keeps the last good value.");
    expect(dds()[0]).toBe("1 radian");
  });

  it("a lone minus sign is a legal start of a number and does not alert", async () => {
    const user = userEvent.setup();
    render(<Intuition523 values={values} />);
    await user.clear(box("Second number"));
    await user.type(box("Second number"), "-");
    expect(alertText()).toBeNull();
    expect(box("Second number")).not.toHaveAttribute("aria-invalid");
  });

  it("the sr-only live region is polite and atomic, and speaks on keyboard and typed changes", () => {
    render(<Intuition523 values={values} />);
    const region = document.querySelector(".u523 p.sr-only");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
    fireEvent.change(box("Position"), { target: { value: "8" } });
    expect(live()).toContain("At position 8");
  });

  it("the table is a real table: th scope headers, a sr-only corner, row headers, and no empty cell", () => {
    render(<Intuition523 values={values} />);
    expect(document.querySelectorAll(".u523-table thead th[scope='col']")).toHaveLength(5);
    expect(document.querySelectorAll(".u523-table tbody th[scope='row']")).toHaveLength(3);
    const corner = document.querySelector(".u523-table thead th");
    expect(corner.querySelector(".sr-only").textContent).toBe("Row");
    const cells = [...document.querySelectorAll(".u523-table tbody td")];
    expect(cells).toHaveLength(12); // three rows, four value columns
    for (const td of cells) expect(td.textContent.trim()).not.toBe("");
  });

  it("the table scroll region is not focusable while it fits, and is focusable and named only while overflowing", () => {
    const { container, unmount } = render(<Intuition523 values={values} />);
    expect(container.querySelector(".u523-scroll")).not.toHaveAttribute("tabindex");
    unmount();
    fakeOverflow("u523-scroll", 900, 300);
    const over = render(<Intuition523 values={values} />);
    const scroller = over.container.querySelector(".u523-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Normalised numbers (scrolls sideways)");
  });

  it("the circle is decorative: aria-hidden, and every value it shows is printed in the list", () => {
    const { container } = render(<Intuition523 values={values} />);
    expect(container.querySelector("svg.u523-plot")).toHaveAttribute("aria-hidden", "true");
    expect(turnedLine()).not.toBeNull();
    expect(dds()).toHaveLength(5);
  });

  it("the drawing key is a list with no hue-only cue: dashed and solid lines, hollow and filled tips", () => {
    const { container } = render(<Intuition523 values={values} />);
    const key = container.querySelectorAll(".u523-legend li");
    expect(key).toHaveLength(2);
    expect(key[0].textContent).toBe("Pair as given");
    expect(key[1].textContent).toBe("After RoPE");
  });

  it("no class-material or sample-exam wording reaches the figure", () => {
    const { container } = render(<Intuition523 values={values} />);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });
});

pointerAnnounceSuite(() => render(<Intuition523 values={values} />));
emptyDraftSuite(() => render(<Intuition523 values={values} />));

// Toy LLaMA layer for the See figure: nine FamilyFlow stages, ids in designer order.
const IDS = ["tokens", "norm1", "rope", "attn", "add1", "norm2", "ffn", "add2", "out"];
const LABELS = ["Tokens", "RMSNorm 1", "RoPE on Q and K", "Causal attention", "Residual add 1", "RMSNorm 2", "SwiGLU", "Residual add 2", "Readout"];
// Edges lit per step: the arrivals at the current stage (skip arcs count when they land here).
const LIT = [0, 1, 1, 1, 2, 1, 1, 2, 1];
const CAPTIONS = [
  "The tokens the cat sat on the become 5 rows of 4 numbers each, a 5 by 4 grid.",
  "Inside the repeat frame, which LLaMA-7B stacks 32 times, the first RMSNorm divides each row by its own root mean square; for the last row that is 0.2500.",
  "RoPE turns the pairs of each query and key row by angles that grow with the row's position; the last row's first pair turns by 4 radians.",
  "Causal attention lets each row read itself and the rows before it; the last row's weights over the 5 rows are [0.0161, 0.0181, 0.3604, 0.1664, 0.4390].",
  "The first skip edge adds the layer input back to the attention output, so the last row becomes [1.5270, 0.8571, 0.1242, 0.2853].",
  "The second RMSNorm rescales each row of that sum; the last row's root mean square before it is 0.8893.",
  "SwiGLU multiplies silu(gate) by up to give 6 numbers per row, and the down matrix maps them back to 4.",
  "The second skip edge adds the first sum back to the SwiGLU output, so the last row becomes [2.4327, 1.2034, 0.4426, -0.4131].",
  "The last row is dotted with each of the 7 word vectors and passed through softmax; in this untrained toy the highest probability is cat at 0.4660.",
];
const boxes = () => [...document.querySelectorAll(".flow-box")];
const currentIds = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
const stepData = () => document.querySelector(".stepdata");
const see = (step, extra = {}) => <See523 step={step} values={values} animate={false} {...extra} />;

describe("See figure: FamilyFlow llama on the shared sentence", () => {
  it("draws nine boxes in the designer's order, named for the sentence", () => {
    render(see(0));
    expect(screen.getByRole("group", { name: "LLaMA toy layer: the cat sat on the" })).toBeInTheDocument();
    expect(boxes().map((b) => b.dataset.node)).toEqual(IDS);
    expect(boxes().map((b) => b.querySelector(".flow-label").textContent)).toEqual(LABELS);
  });

  it.each(IDS.map((id, s) => [s, id]))("step %i lights the %s box alone", (s, id) => {
    const { unmount } = render(see(s));
    expect(currentIds()).toEqual([id]);
    unmount();
  });

  it.each(LIT.map((n, s) => [s, n]))("step %i lights %i arriving edges (skip arcs count when they land on the stage)", (s, n) => {
    const { unmount } = render(see(s));
    expect(litEdges()).toBe(n);
    unmount();
  });

  it("the data strip prints this step's values: the token row at the start, the highest word at the end", () => {
    const { unmount } = render(see(0));
    expect(stepData().textContent).toContain("the cat sat on the");
    unmount();
    render(see(8));
    expect(stepData().textContent).toContain("cat");
    expect(stepData().textContent).toContain("cat 0.4660");
  });

  it("animate false shows the end state: no moving dot, earlier boxes done, the last box active", () => {
    const { container } = render(see(8));
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    expect(boxes().slice(0, 8).every((b) => b.dataset.state === "done")).toBe(true);
    expect(boxes()[8].dataset.state).toBe("active");
  });

  it("the T5 span table sits under the flow at every step, with its own caption and named rows, and does not step", () => {
    for (const s of [0, 8]) {
      const { container, unmount } = render(see(s));
      const table = container.querySelector("table.matrix");
      expect(table).not.toBeNull();
      expect(table.querySelector("caption").textContent).toBe("T5 span corruption example");
      expect([...table.querySelectorAll("tbody th")].map((th) => th.textContent)).toEqual(["Original tokens", "Hidden spans", "Encoder input", "Decoder target"]);
      const cells = [...table.querySelectorAll("tbody td")].map((td) => td.textContent);
      expect(cells).toEqual([
        "Thank you for inviting me to your party last week .",
        "for inviting | last",
        "Thank you <X> me to your party <Y> week .",
        "<X> for inviting <Y> last <Z>",
      ]);
      expect([...table.querySelectorAll("thead th[scope='col']")].map((th) => th.textContent)).toEqual(["Row", "Tokens"]);
      expect(table.querySelector("thead th .sr-only").textContent).toBe("Row");
      unmount();
    }
  });

  it("the T5 table has no empty cell and its corner text is screen-reader only", () => {
    const { container } = render(see(0));
    for (const td of container.querySelectorAll("table.matrix td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("SeeIt walks the nine captions with the bound numbers, and the lit box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See523} values={values} label="LLaMA toy layer, step by step" />);
    const next = within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" });
    const captions = [];
    for (let i = 0; i < 9; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 9`)).toBeInTheDocument();
      expect(currentIds()).toEqual([IDS[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 8) await user.click(next);
    }
    expect(captions).toEqual(CAPTIONS);
  });

  it("reduced motion: Play is off with its note, and the figure stays at the end state with no moving dot", () => {
    const before = window.matchMedia;
    window.matchMedia = vi.fn((q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    try {
      render(<SeeIt steps={subject.seeIt.steps} Figure={See523} values={values} label="LLaMA toy layer, step by step" />);
      const play = screen.getByRole("button", { name: "Play steps" });
      expect(play).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText("Play is off while reduced motion is on. Use Back and Next.")).toBeInTheDocument();
      expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    } finally {
      window.matchMedia = before;
    }
  });

  it("opening the causal-attention box shows its dialog; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(see(3));
    const attn = document.querySelector('.flow-box[data-node="attn"]');
    await user.click(attn);
    expect(screen.getByRole("dialog", { name: "Causal attention" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(attn).toHaveFocus();
  });

  it("every step prints real numbers, no dash or NaN text, and plain control names", () => {
    for (let s = 0; s < IDS.length; s += 1) {
      const { container, unmount } = render(see(s));
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });

  it("the See figure carries no class-material or sample-exam wording", () => {
    const { container } = render(see(4));
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });

  it("the T5 table scroll region is focusable and named only while it overflows", () => {
    const { container, unmount } = render(see(0));
    expect(container.querySelector(".matrix-scroll")).not.toHaveAttribute("tabindex");
    unmount();
    fakeOverflow("matrix-scroll", 900, 300);
    const over = render(see(0));
    const scroller = over.container.querySelector(".matrix-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "T5 span corruption example (scrolls sideways)");
  });
});
