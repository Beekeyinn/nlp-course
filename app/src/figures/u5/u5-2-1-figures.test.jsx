// 5.2.1 figures through their real components: Intuition (head slider, count box, hidden-word radios, full mask grid) and See (FamilyFlow bert inside SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u5/text/u5-2-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u5-2-1.js";
import Intuition521 from "./u5-2-1-intuition.jsx";
import See521 from "./u5-2-1-see.jsx";

const { values } = bind(subject);

// Head counts that split the width 768 evenly, up to 64 (computed here, not copied from the figure).
const CHOICES = Array.from({ length: 64 }, (_, i) => i + 1).filter((h) => 768 % h === 0);
const RULE = `Use a head count that divides 768: ${CHOICES.join(", ")}. The figure keeps the last good value.`;

const slider = () => screen.getByRole("slider", { name: "Attention heads" });
const number = () => screen.getByRole("spinbutton", { name: "Attention heads as a number" });
const radios = () => screen.getAllByRole("radio");
const live = () => document.querySelector(".u521 p.sr-only").textContent;
const facts = () => [...document.querySelectorAll(".u521-facts dd")].map((el) => el.textContent);
const slices = () => document.querySelectorAll(".u521-slice").length;
const reads = () => document.querySelector(".u521-reads").textContent;
const targetRow = () => document.querySelector("tbody tr[data-target]");
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;

// Restores a prototype property after a test that fakes overflow.
const saved = [];
function fakeOverflow(sw, cw) {
  for (const prop of ["scrollWidth", "clientWidth"]) {
    saved.push([prop, Object.getOwnPropertyDescriptor(Element.prototype, prop)]);
    const pick = prop === "scrollWidth" ? sw : cw;
    Object.defineProperty(Element.prototype, prop, {
      configurable: true,
      get() {
        return this.classList.contains("mgrid-scroll") ? pick : 0;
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
  it("is a labelled group with a head slider, a count box, a hidden-word fieldset and a full mask grid", () => {
    render(<Intuition521 values={values} />);
    expect(screen.getByRole("group", { name: "Attention heads and the hidden word" })).toBeInTheDocument();
    expect(slider()).toHaveAttribute("type", "range");
    expect(number()).toHaveAttribute("type", "number");
    expect(screen.getByRole("group", { name: "Hidden word" })).toBeInTheDocument();
    expect(radios()).toHaveLength(6);
    expect(document.querySelector("table.mgrid caption").textContent).toBe("Full grid: each token reads every token");
  });

  it("renders with no console error or warning, and every printed number and control name is clean", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<Intuition521 values={values} />);
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    err.mockRestore();
    warn.mockRestore();
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });

  it("starts at the printed values: 12 heads of 64, 2,359,296 learned numbers, 432 score numbers, hidden word 6 of 6", () => {
    render(<Intuition521 values={values} />);
    expect(slider()).toHaveValue(String(CHOICES.indexOf(12)));
    expect(slider()).toHaveAttribute("aria-valuetext", "12 heads, each 64 numbers wide");
    expect(number()).toHaveValue(12);
    expect(facts()).toEqual(["768", "64", "2,359,296", "432"]);
    expect(slices()).toBe(12);
    expect(radios()[5]).toBeChecked();
    expect(reads()).toBe("[MASK] at position 6 reads 6 of 6 tokens: 5 on its left, itself and 0 on its right.");
    expect(targetRow().textContent).toContain("hidden");
    expect(live()).toBe(
      "12 heads, each 64 numbers wide. Learned attention numbers 2,359,296. Score numbers 432. Hidden word is position 6 of 6: it reads 6 of 6 tokens, 5 on its left and 0 on its right.",
    );
  });

  it("the slider walks the divisor list: first step 1 head of 768, last step 64 heads of 12 with 2304 score numbers", () => {
    render(<Intuition521 values={values} />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(number()).toHaveValue(1);
    expect(facts()).toEqual(["768", "768", "2,359,296", "36"]);
    expect(slices()).toBe(1);
    expect(live()).toContain("1 head, 768 numbers wide");
    fireEvent.change(slider(), { target: { value: String(CHOICES.length - 1) } });
    expect(number()).toHaveValue(64);
    expect(facts()).toEqual(["768", "12", "2,359,296", "2304"]);
    expect(slices()).toBe(64);
    expect(slider()).toHaveAttribute("aria-valuetext", "64 heads, each 12 numbers wide");
  });

  it("the learned-number count never changes with the head count", () => {
    render(<Intuition521 values={values} />);
    for (const i of [0, 3, 7, 11]) {
      fireEvent.change(slider(), { target: { value: String(i) } });
      expect(facts()[2]).toBe("2,359,296");
    }
  });

  it("the count box takes listed counts: 24 moves the figure to 24 heads of 32", () => {
    render(<Intuition521 values={values} />);
    fireEvent.change(number(), { target: { value: "24" } });
    expect(slider()).toHaveValue(String(CHOICES.indexOf(24)));
    expect(facts()[1]).toBe("32");
    expect(slices()).toBe(24);
    expect(alertText()).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
  });

  it.each(["5", "7", "13", "0", "65", "100", "1.5", "-4"])("an unlisted count %s raises the alert with the list, keeps the last good value", (typed) => {
    render(<Intuition521 values={values} />);
    fireEvent.change(number(), { target: { value: typed } });
    expect(alertText()).toBe(RULE);
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/divides 768/);
    expect(slider()).toHaveValue(String(CHOICES.indexOf(12)));
    expect(facts()).toEqual(["768", "64", "2,359,296", "432"]);
    expect(live()).toContain("12 heads, each 64 numbers wide");
    fireEvent.change(number(), { target: { value: "16" } });
    expect(alertText()).toBeNull();
    expect(facts()[1]).toBe("48");
  });

  it("an emptied count box shows no alert and keeps the figure", () => {
    render(<Intuition521 values={values} />);
    fireEvent.change(number(), { target: { value: "" } });
    expect(alertText()).toBeNull();
    expect(facts()[1]).toBe("64");
  });

  it("box Up and Down step the listed counts and clamp at 1 and 64", async () => {
    const user = userEvent.setup();
    render(<Intuition521 values={values} />);
    number().focus();
    await user.keyboard("{ArrowUp}");
    expect(number()).toHaveValue(16);
    await user.keyboard("{ArrowDown}");
    expect(number()).toHaveValue(12);
    await user.keyboard("{ArrowDown}");
    expect(number()).toHaveValue(8);
    fireEvent.change(number(), { target: { value: "64" } });
    await user.keyboard("{ArrowUp}");
    expect(number()).toHaveValue(64);
    fireEvent.change(number(), { target: { value: "1" } });
    await user.keyboard("{ArrowDown}");
    expect(number()).toHaveValue(1);
    expect(alertText()).toBeNull();
  });

  it("the hidden-word radio moves the framed row, rewrites the reads sentence and speaks at once", async () => {
    const user = userEvent.setup();
    render(<Intuition521 values={values} />);
    await user.click(radios()[0]);
    expect(radios()[0]).toBeChecked();
    expect(document.querySelector("tbody tr").getAttribute("data-target")).toBe("");
    expect(document.querySelector("tbody tr[data-target]").querySelector("th").textContent).toContain("[MASK]");
    expect(reads()).toBe("[MASK] at position 1 reads 6 of 6 tokens: 0 on its left, itself and 5 on its right.");
    expect(live()).toContain("Hidden word is position 1 of 6: it reads 6 of 6 tokens, 0 on its left and 5 on its right.");
  });

  it("every control changes at least one printed value", async () => {
    const user = userEvent.setup();
    render(<Intuition521 values={values} />);
    const before = [facts().join("|"), reads(), live()].join("#");
    fireEvent.change(slider(), { target: { value: "2" } });
    const afterSlider = [facts().join("|"), reads(), live()].join("#");
    expect(afterSlider).not.toBe(before);
    fireEvent.change(number(), { target: { value: "3" } });
    expect(facts()[1]).toBe("256");
    await user.click(radios()[2]);
    expect(reads()).toContain("[MASK] at position 3 reads 6 of 6 tokens: 2 on its left");
  });

  it("the sr-only live region is polite and atomic, and speaks on keyboard and typed changes", () => {
    render(<Intuition521 values={values} />);
    const region = document.querySelector(".u521 p.sr-only");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
    fireEvent.change(number(), { target: { value: "8" } });
    expect(live()).toContain("8 heads, each 96 numbers wide");
  });

  it("the mask grid is a real table: th scope headers, a sr-only corner, and no empty cell", () => {
    render(<Intuition521 values={values} />);
    expect(document.querySelectorAll("table.mgrid th[scope='col']")).toHaveLength(7);
    expect(document.querySelectorAll("table.mgrid tbody th[scope='row']")).toHaveLength(6);
    const corner = document.querySelector("table.mgrid thead th");
    expect(corner.querySelector(".mgrid-corner").getAttribute("aria-hidden")).toBe("true");
    expect(corner.querySelector(".sr-only").textContent).toBe("Reading token (rows) and token read (columns)");
    const cells = [...document.querySelectorAll("table.mgrid td")];
    expect(cells).toHaveLength(36);
    for (const td of cells) expect(td.textContent).toBe("reads");
  });

  it("the grid scroll region is not focusable while it fits, and is focusable and named only while overflowing", () => {
    const { container, unmount } = render(<Intuition521 values={values} />);
    expect(container.querySelector(".mgrid-scroll")).not.toHaveAttribute("tabindex");
    unmount();
    fakeOverflow(900, 300);
    const over = render(<Intuition521 values={values} />);
    const scroller = over.container.querySelector(".mgrid-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Full grid: each token reads every token (scrolls sideways)");
    expect(over.container.querySelector(".mgrid-cue").textContent).toBe("The table scrolls sideways.");
  });

  it("the bar is decorative and every bar value is printed beside it", () => {
    const { container } = render(<Intuition521 values={values} />);
    expect(container.querySelector("svg.u521-bar")).toHaveAttribute("aria-hidden", "true");
    expect(facts()).toHaveLength(4);
  });

  it("the words the figure prints for each count are plain, with no TeX or MathML names", () => {
    const { container } = render(<Intuition521 values={values} />);
    expect(container.querySelector(".u521-facts").textContent).toContain("Head width");
    expect(container.querySelector(".u521-facts").textContent).toContain("Learned numbers in the attention block");
    expect(container.querySelector(".u521-facts").textContent).toContain("Score numbers for 6 tokens");
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });
});

pointerAnnounceSuite(() => render(<Intuition521 values={values} />));
emptyDraftSuite(() => render(<Intuition521 values={values} />));

describe("Intuition figure: one-head wording", () => {
  it("live region and slider text read '1 head' (singular) for one head, via headsPhrase", () => {
    render(<Intuition521 values={values} />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(live()).toContain("1 head, 768 numbers wide");
    expect(slider()).toHaveAttribute("aria-valuetext", "1 head, 768 numbers wide");
  });
});

// Toy stages for the See figure: FamilyFlow bert on the worked sentence, six steps.
const IDS = ["tokens", "pos", "attn", "row", "logits", "soft"];
const LIT = [0, 1, 1, 1, 1, 1];
const CAPTIONS = [
  "Each of the 6 tokens becomes a row of 4 numbers, and the last token is swapped for the [MASK] row.",
  "Add the position row to each token row; the shape stays 6 by 4.",
  "Every token reads every token, giving a 6 by 6 grid of weights; the [MASK] row weights are [0.1629, 0.1308, 0.1571, 0.1464, 0.1153, 0.2875].",
  "Take the [MASK] row of the attention output: h = [0.3902, 0.4240, 0.4358, 1.2022].",
  "Dot h with each of the 7 word vectors; the largest score is mat at 2.2716.",
  "Softmax turns the scores into probabilities; in this toy the highest is mat at 0.3597.",
];
const boxes = () => [...document.querySelectorAll(".flow-box")];
const currentIds = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
const stepData = () => document.querySelector(".stepdata");
const see = (step, extra = {}) => <See521 step={step} values={values} animate={false} {...extra} />;

describe("See figure: FamilyFlow bert on the worked sentence", () => {
  it("draws six boxes in the designer's order, named for the sentence", () => {
    render(see(0));
    expect(screen.getByRole("group", { name: "BERT toy forward pass: the cat sat on the [MASK]" })).toBeInTheDocument();
    expect(boxes().map((b) => b.dataset.node)).toEqual(IDS);
    expect(boxes().map((b) => b.querySelector(".flow-label").textContent)).toEqual(["Tokens", "Add position", "Self-attention", "Read the [MASK] row", "Dot with word vectors", "Most likely word"]);
  });

  it.each(IDS.map((id, s) => [s, id]))("step %i lights the %s box alone, with its arrows lit", (s, id) => {
    const { unmount } = render(see(s));
    expect(currentIds()).toEqual([id]);
    expect(document.querySelectorAll(".flow-edge[data-active]")).toHaveLength(LIT[s]);
    unmount();
  });

  it("the data strip prints this step's values: the token row, then the highest word and its probability at the end", () => {
    const { unmount } = render(see(0));
    expect(stepData().textContent).toContain("the cat sat on the [MASK]");
    unmount();
    render(see(5));
    expect(stepData().textContent).toContain("mat");
    expect(stepData().textContent).toContain("mat 0.3597");
  });

  it("animate false shows the end state: no moving dot, earlier boxes done, the last box active", () => {
    const { container } = render(see(5));
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    expect(boxes().slice(0, 5).every((b) => b.dataset.state === "done")).toBe(true);
    expect(boxes()[5].dataset.state).toBe("active");
  });

  it("SeeIt walks the six captions with the bound numbers, and the lit box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See521} values={values} label="BERT toy forward pass, step by step" />);
    const next = within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" });
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(currentIds()).toEqual([IDS[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(next);
    }
    expect(captions).toEqual(CAPTIONS);
  });

  it("reduced motion: Play is off with its note, and the figure stays at the end state with no moving dot", () => {
    const before = window.matchMedia;
    window.matchMedia = vi.fn((q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    try {
      render(<SeeIt steps={subject.seeIt.steps} Figure={See521} values={values} label="BERT toy forward pass, step by step" />);
      const play = screen.getByRole("button", { name: "Play steps" });
      expect(play).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText("Play is off while reduced motion is on. Use Back and Next.")).toBeInTheDocument();
      expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    } finally {
      window.matchMedia = before;
    }
  });

  it("opening the self-attention box shows its dialog; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(see(2));
    const box = document.querySelector('.flow-box[data-node="attn"]');
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Self-attention" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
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
    const { container } = render(see(3));
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });
});
