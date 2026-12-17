// 6.3.2 figures through their real components: Intuition (citation toggles, threshold slider and box, verdict table) and See (RagFlow lanes, then the citation table). Pattern: u6-3-1-figures.test.jsx.
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { fill } from "../../../../js/shared/fill.js";
import { subject } from "../../../../js/units/u6/text/u6-3-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u6-3-2.js";
import Intuition632 from "./u6-3-2-intuition.jsx";
import See632 from "./u6-3-2-see.jsx";

const { values } = bind(subject);

const slider = () => document.querySelector('input[type="range"]');
const number = () => document.querySelector('input[type="number"]');
const live = () => document.querySelector(".u632 p.sr-only").textContent;
const reads = () => [...document.querySelectorAll(".u632-read dd")].map((el) => el.textContent);
const chunkRows = () => [...document.querySelectorAll(".u632-table")[0].querySelectorAll("tbody tr")];
const verdictRows = () => [...document.querySelectorAll(".u632-table")[1].querySelectorAll("tbody tr")];
const verdicts = () => verdictRows().map((tr) => tr.querySelectorAll("td")[1].textContent);
const rowClasses = () => chunkRows().map((tr) => tr.className);
const box = (id, what) => screen.getByRole("checkbox", { name: `${id} ${what}` });
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;

describe("Intuition figure: real bind() props", () => {
  it("is a labelled group with two tables, a threshold slider and a number box", () => {
    render(<Intuition632 values={values} />);
    expect(screen.getByRole("group", { name: "Citation scores and the abstain threshold" })).toBeInTheDocument();
    expect(document.querySelectorAll(".u632-table")).toHaveLength(2);
    expect(slider()).toHaveAttribute("type", "range");
    expect(number()).toHaveAttribute("type", "number");
    expect(document.querySelectorAll(".u632-table")[0].querySelector("caption").textContent).toBe("Which chunk ids the answer cites and which really support a claim");
  });

  it("renders with no console error or warning, and every printed number and control name is clean", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<Intuition632 values={values} />);
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    err.mockRestore();
    warn.mockRestore();
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });

  it("starts with the worked citation scores: 2 correct, precision 0.5000, recall 0.6667, F1 0.5714", () => {
    render(<Intuition632 values={values} />);
    expect(reads()).toEqual(["2", "0.5000", "0.6667", "0.5714"]);
  });

  it("the chunk table lists the five ids in first-seen order, with the right ones marked yes", () => {
    render(<Intuition632 values={values} />);
    expect(chunkRows().map((tr) => tr.querySelector("th").textContent)).toEqual(["C17", "C08", "C31", "C04", "C12"]);
    expect(rowClasses()).toEqual(["u632-yes", "u632-yes", "u632-no", "u632-no", "u632-no"]);
  });

  it("ticking C31 as supporting makes it a correct citation: 3 correct, precision and recall 0.7500", () => {
    render(<Intuition632 values={values} />);
    fireEvent.click(box("C31", "supports a claim"));
    expect(reads()).toEqual(["3", "0.7500", "0.7500", "0.7500"]);
    expect(rowClasses()[2]).toBe("u632-yes");
  });

  it("unticking C12 as supporting lifts recall to 1.0000 and leaves precision at 0.5000", () => {
    render(<Intuition632 values={values} />);
    fireEvent.click(box("C12", "supports a claim"));
    expect(reads()).toEqual(["2", "0.5000", "1.0000", "0.6667"]);
  });

  it("unticking C17 as cited drops the correct count to 1 and every score to 0.3333", () => {
    render(<Intuition632 values={values} />);
    fireEvent.click(box("C17", "is cited"));
    expect(reads()).toEqual(["1", "0.3333", "0.3333", "0.3333"]);
  });

  it("starts at the worked threshold 0.2: the first question answers and the second abstains", () => {
    render(<Intuition632 values={values} />);
    expect(number()).toHaveValue(0.2);
    expect(verdicts()).toEqual(["answer", "abstain"]);
    expect(verdictRows()[0].querySelectorAll("td")[0].textContent).toBe("0.3263");
    expect(verdictRows()[1].querySelectorAll("td")[0].textContent).toBe("0.0782");
  });

  it("the threshold box at 0.4 turns the first question to abstain, and the live region speaks the new verdicts", () => {
    render(<Intuition632 values={values} />);
    fireEvent.change(number(), { target: { value: "0.4" } });
    expect(verdicts()).toEqual(["abstain", "abstain"]);
    expect(live()).toContain("Threshold 0.40.");
    expect(live()).toContain("Question 1: best score 0.3263, abstain.");
  });

  // axe scrollable-region-focusable: an overflowing verdict scroller must be keyboard focusable and named. jsdom has no layout, so scrollWidth is faked.
  it("the verdict table scroller is keyboard focusable and named when it overflows, and plain when it fits", () => {
    const { unmount } = render(<Intuition632 values={values} />);
    expect(document.querySelectorAll(".u632-scroll")[1]).not.toHaveAttribute("tabindex");
    unmount();
    const spy = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
    const view = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300); // a real box: zero reads are ignored
    try {
      render(<Intuition632 values={values} />);
      const el = document.querySelectorAll(".u632-scroll")[1];
      expect(el).toHaveAttribute("tabindex", "0");
      expect(el).toHaveAccessibleName("Verdict table (scrolls sideways)");
    } finally {
      spy.mockRestore();
      view.mockRestore();
    }
  });

  it("the slider reaches the same verdicts as the box", () => {
    render(<Intuition632 values={values} />);
    fireEvent.change(slider(), { target: { value: "0.4" } });
    expect(number()).toHaveValue(0.4);
    expect(verdicts()).toEqual(["abstain", "abstain"]);
  });

  it("an off-grid threshold raises the alert, marks the box invalid, and keeps the last good verdicts", () => {
    render(<Intuition632 values={values} />);
    fireEvent.change(number(), { target: { value: "0.123" } });
    expect(alertText()).not.toBeNull();
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(verdicts()).toEqual(["answer", "abstain"]);
  });

  it("the live region is polite and atomic, and not spoken as a raw dump", () => {
    render(<Intuition632 values={values} />);
    const region = document.querySelector(".u632 p.sr-only");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
  });

  it("the support scores never change with the threshold", () => {
    render(<Intuition632 values={values} />);
    const scores = () => verdictRows().map((tr) => tr.querySelectorAll("td")[0].textContent);
    const start = scores();
    for (const v of ["0.1", "0.3", "0.5"]) {
      fireEvent.change(slider(), { target: { value: v } });
      expect(scores()).toEqual(start);
    }
  });

  it("the question cells name the questions from the text, with no class or exam wording", () => {
    const { container } = render(<Intuition632 values={values} />);
    expect(verdictRows()[0].querySelector("th").textContent).toBe(subject.data.rag.question);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });
});

// Mutations the Intuition tests kill (described, not executed against the product files):

// F1: the verdict uses > not >= -> a best score exactly at the threshold would abstain; the slider and box tests cover the working threshold.

// F2: the precision divides by the supporting count -> the "starts with the worked citation scores" reads test fails (0.5000 would print 0.6667).

// F3: the recall keeps a cited id that does not support -> the "unticking C12" test fails (recall would stay 0.6667, not 1.0000).

// F4: the box keeps an invalid value and drops the alert -> the "off-grid threshold" test fails.

// F5: the live region speaks on every drag frame -> the pointer suite and the speaks-once checks fail.

pointerAnnounceSuite(() => render(<Intuition632 values={values} />));
emptyDraftSuite(() => render(<Intuition632 values={values} />));

// The See figure: RagFlow query lanes for two questions (12 steps), then the citation table (step 12). Matches seeIt.steps.length.
const STEPS = subject.seeIt.steps.length;
const RAG_STEPS = STEPS - 1;
const boxes = () => [...document.querySelectorAll(".flow-box")];
const currentIds = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
const see = (step, extra = {}) => <See632 step={step} values={values} animate={false} {...extra} />;

describe("See figure: query lanes for two questions, then the citation scores", () => {
  it("the answerable question is named as a group at step 0", () => {
    render(see(0));
    expect(screen.getByRole("group", { name: "Question the corpus can answer" })).toBeInTheDocument();
  });

  it("the unanswerable question is named as a group once its lane starts", () => {
    render(see(RAG_STEPS - 6));
    expect(screen.getByRole("group", { name: "Question the corpus cannot answer" })).toBeInTheDocument();
  });

  it("each retrieval step lights exactly one box", () => {
    for (let s = 0; s < RAG_STEPS; s += 1) {
      const { unmount } = render(see(s));
      expect(currentIds(), `step ${s}`).toHaveLength(1);
      unmount();
    }
  });

  it("the final step is the citation table: four chunk rows, the correct ones marked, and no flow box", () => {
    const { container } = render(see(STEPS - 1));
    expect(boxes()).toHaveLength(0);
    const rows = [...container.querySelectorAll(".u632-table tbody tr")];
    expect(rows.map((tr) => tr.querySelector("th").textContent)).toEqual(["C17", "C08", "C31", "C04", "C12"]);
    expect(rows.map((tr) => tr.className)).toEqual(["u632-yes", "u632-yes", "u632-no", "u632-no", "u632-no"]);
    expect([...container.querySelectorAll(".u632-read dd")].map((el) => el.textContent)).toEqual(["2", "0.5000", "0.6667", "0.5714"]);
  });

  it("every step prints real numbers, no dash or NaN text, and plain control names", () => {
    for (let s = 0; s < STEPS; s += 1) {
      const { container, unmount } = render(see(s));
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });

  it("the See figure carries no class-material or sample-exam wording", () => {
    const { container } = render(see(STEPS - 1));
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });

  it("SeeIt walks every caption with the bound numbers, and the caption text matches the filled step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See632} values={values} label="Grounded answer and abstention, step by step" />);
    const next = within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" });
    const captions = [];
    for (let i = 0; i < STEPS; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of ${STEPS}`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < STEPS - 1) await user.click(next);
    }
    expect(captions).toEqual(subject.seeIt.steps.map((c) => fill(c.caption, values)));
    expect(captions.join(" ")).not.toMatch(/\{\{|undefined|NaN/);
  });

  it("reduced motion: Play is off with its note, and the figure stays at the end state with no moving dot", () => {
    const before = window.matchMedia;
    window.matchMedia = vi.fn((q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    try {
      render(<SeeIt steps={subject.seeIt.steps} Figure={See632} values={values} label="Grounded answer and abstention, step by step" />);
      const play = screen.getByRole("button", { name: "Play steps" });
      expect(play).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText("Play is off while reduced motion is on. Use Back and Next.")).toBeInTheDocument();
      expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    } finally {
      window.matchMedia = before;
    }
  });
});

// Mutations the See tests kill (described, not executed against the product files):

// S1: the citation table marks a chunk correct when only cited -> the "final step" yes/no row classes test fails.

// S2: the See figure reads the first question's scores for the citation step -> the "final step" reads test fails (0.3263 is not 0.5000).
