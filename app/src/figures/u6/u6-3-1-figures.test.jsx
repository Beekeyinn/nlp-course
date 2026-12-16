// 6.3.1 figures through their real components: Intuition (threshold slider, number box, sentence table) and See (RagFlow, closed book against RAG, inside SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { fill } from "../../../../js/shared/fill.js";
import { subject } from "../../../../js/units/u6/text/u6-3-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u6-3-1.js";
import Intuition631 from "./u6-3-1-intuition.jsx";
import See631 from "./u6-3-1-see.jsx";

const { values } = bind(subject);

const slider = () => screen.getByRole("slider", { name: "Threshold" });
const number = () => screen.getByRole("spinbutton", { name: "Threshold as a number" });
const live = () => document.querySelector(".u631 p.sr-only").textContent;
const reads = () => [...document.querySelectorAll(".u631-read dd")].map((el) => el.textContent);
const rows = () => [...document.querySelectorAll(".u631-table tbody tr")];
const verdicts = () => rows().map((tr) => tr.querySelectorAll("td")[1].textContent);
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;
const RULE = "Use a number from 0 to 1 in steps of 0.05. The figure keeps the last good value.";

describe("Intuition figure: real bind() props", () => {
  it("is a labelled group with a threshold slider, a number box and a sentence table with a caption", () => {
    render(<Intuition631 values={values} />);
    expect(screen.getByRole("group", { name: "Threshold against sentence support" })).toBeInTheDocument();
    expect(slider()).toHaveAttribute("type", "range");
    expect(number()).toHaveAttribute("type", "number");
    expect(document.querySelector(".u631-table caption").textContent).toBe("Each answer sentence, its support score, and whether it reaches the threshold");
  });

  it("renders with no console error or warning, and every printed number and control name is clean", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<Intuition631 values={values} />);
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    err.mockRestore();
    warn.mockRestore();
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });

  it("starts at the worked threshold 0.6: 2 of 3 supported, rate 0.6667, sentence 3 not supported", () => {
    render(<Intuition631 values={values} />);
    expect(number()).toHaveValue(0.6);
    expect(reads()).toEqual(["2 of 3", "0.6667"]);
    expect(rows()).toHaveLength(3);
    expect(verdicts()).toEqual(["supported", "supported", "not supported"]);
    expect(rows()[2].className).toBe("u631-no");
    expect(rows()[0].querySelectorAll("td")[0].textContent).toBe("1.0000");
  });

  it("the slider moves the verdicts: 0.75 keeps sentence 2 (equal counts as supported), 0.8 keeps only sentence 1", () => {
    render(<Intuition631 values={values} />);
    fireEvent.change(slider(), { target: { value: "0.75" } });
    expect(reads()).toEqual(["2 of 3", "0.6667"]);
    expect(verdicts()).toEqual(["supported", "supported", "not supported"]);
    fireEvent.change(slider(), { target: { value: "0.8" } });
    expect(number()).toHaveValue(0.8);
    expect(reads()).toEqual(["1 of 3", "0.3333"]);
    expect(verdicts()).toEqual(["supported", "not supported", "not supported"]);
    expect(rows()[1].className).toBe("u631-no");
  });

  it("the threshold box takes a listed value: 0.8 moves the figure to 1 of 3 and clears the alert", () => {
    render(<Intuition631 values={values} />);
    fireEvent.change(number(), { target: { value: "0.8" } });
    expect(reads()).toEqual(["1 of 3", "0.3333"]);
    expect(alertText()).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
  });

  it.each(["0.82", "1.5", "-0.1", "0.123"])("an unlisted threshold %s raises the alert with the rule and keeps the last good value", (typed) => {
    render(<Intuition631 values={values} />);
    fireEvent.change(number(), { target: { value: typed } });
    expect(alertText()).toBe(RULE);
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(reads()).toEqual(["2 of 3", "0.6667"]);
  });

  it("the live region is polite and atomic, and speaks the count when the threshold is typed", () => {
    render(<Intuition631 values={values} />);
    const region = document.querySelector(".u631 p.sr-only");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
    fireEvent.change(number(), { target: { value: "0.8" } });
    expect(live()).toContain("Threshold 0.80. 1 of 3 sentences supported, rate 0.3333.");
    expect(live()).toContain("Sentence 2: support 0.7500, not supported.");
  });

  it("every control changes at least one printed value", () => {
    render(<Intuition631 values={values} />);
    const before = [reads().join("|"), verdicts().join("|")].join("#");
    fireEvent.change(slider(), { target: { value: "0.9" } });
    const after = [reads().join("|"), verdicts().join("|")].join("#");
    expect(after).not.toBe(before);
    expect(reads()).toEqual(["1 of 3", "0.3333"]);
  });

  it("the support scores never change with the threshold", () => {
    render(<Intuition631 values={values} />);
    const scores = () => rows().map((tr) => tr.querySelectorAll("td")[0].textContent);
    const start = scores();
    for (const v of ["0.2", "0.5", "0.9"]) {
      fireEvent.change(slider(), { target: { value: v } });
      expect(scores()).toEqual(start);
    }
  });

  it("the sentence cells name the sentence from the text, with no class or exam wording", () => {
    const { container } = render(<Intuition631 values={values} />);
    expect(container.querySelector(".u631-table tbody th").textContent).toMatch(/^S1: /);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
  });
});

pointerAnnounceSuite(() => render(<Intuition631 values={values} />));
emptyDraftSuite(() => render(<Intuition631 values={values} />));

// The See figure: RagFlow with the closed-book and RAG lanes, eight steps (matches seeIt.steps).
const STEPS = subject.seeIt.steps.length;
const boxes = () => [...document.querySelectorAll(".flow-box")];
const currentIds = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
const see = (step, extra = {}) => <See631 step={step} values={values} animate={false} {...extra} />;

describe("See figure: closed book against RAG on one question", () => {
  it("draws the two lanes as one pipeline with a named group", () => {
    render(see(0));
    expect(screen.getByRole("group", { name: "Closed book against RAG on one question" })).toBeInTheDocument();
    expect(boxes().length).toBeGreaterThan(STEPS - 2);
  });

  it("each step lights exactly one box", () => {
    for (let s = 0; s < STEPS; s += 1) {
      const { unmount } = render(see(s));
      expect(currentIds(), `step ${s}`).toHaveLength(1);
      unmount();
    }
  });

  it("animate false shows the end state: no moving dot and the last box active", () => {
    const { container } = render(see(STEPS - 1));
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    expect(boxes().at(-1).dataset.state).toBe("active");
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
    render(<SeeIt steps={subject.seeIt.steps} Figure={See631} values={values} label="Closed book against RAG, step by step" />);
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
      render(<SeeIt steps={subject.seeIt.steps} Figure={See631} values={values} label="Closed book against RAG, step by step" />);
      const play = screen.getByRole("button", { name: "Play steps" });
      expect(play).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText("Play is off while reduced motion is on. Use Back and Next.")).toBeInTheDocument();
      expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    } finally {
      window.matchMedia = before;
    }
  });
});

// Mutations the figure tests kill (described, not executed):

// F1: the table verdict uses > not >= -> the "0.75 keeps sentence 2" test fails.

// F2: the rate divides by the sentence count plus one -> the "2 of 3, 0.6667" reads test fails.

// F3: the slider snap rounds to tenths -> the "0.75 keeps sentence 2" test fails.

// F4: the box keeps an invalid value -> the "unlisted threshold" alert and keep-value test fails.

// F5: the live region speaks on every drag frame -> the pointer suite speaks-once test fails.
