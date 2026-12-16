// 1.1.1 figures through their real components: Intuition (ambiguity radios, live reading) and See it (era stack inside SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subject } from "../../../../js/units/u1/text/u1-1-1.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-1-1.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import Intuition111 from "./u1-1-1-intuition.jsx";
import See111 from "./u1-1-1-see.jsx";

const { values } = bind(subject);
const radio = (name) => screen.getByRole("radio", { name });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readings = (c) => [...c.querySelectorAll(".u111-reading p")].map((p) => p.textContent);
const stringText = (c) => c.querySelector(".u111-text").textContent;
const eraGroups = (c) => [...c.querySelectorAll(".u111-era")];
const eraNames = (c) => eraGroups(c).map((g) => g.querySelector(".u111-era-name").textContent);
const eventRows = (c, era) => within(c.querySelector(`[aria-label="Landmarks of era ${era}"]`)).getAllByRole("listitem");

// Captions from subject.seeIt, plus the steps as SubjectView passes them.
const seeSteps = subject.seeIt.steps;

describe("console", () => {
  it("both figures render with real bind() values and no console errors or warnings", async () => {
    const spies = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
    const user = userEvent.setup();
    const { unmount } = render(<Intuition111 values={values} />);
    await user.click(radio("Pragmatic"));
    unmount();
    render(<SeeIt steps={seeSteps} Figure={See111} values={values} />);
    await user.click(screen.getByRole("button", { name: "Next" }));
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe("Intuition figure: ambiguity radios and the live reading", () => {
  it("renders with four native radios in a Level of ambiguity fieldset; Lexical is first and checked", () => {
    const { container } = render(<Intuition111 values={values} />);
    const group = screen.getByRole("group", { name: "Level of ambiguity" });
    expect(within(group).getAllByRole("radio").map((r) => r.labels[0].textContent)).toEqual(["Lexical", "Syntactic", "Semantic", "Pragmatic"]);
    expect(radio("Lexical")).toBeChecked();
    expect(stringText(container)).toBe("bank");
    expect(readings(container)).toEqual(["edge of a river", "a lender"]);
    expect(container.querySelector(".u111-reading:nth-child(2)")).toBeTruthy();
  });

  it("the reading list is named for the chosen level and both readings are tagged in words, not colour", () => {
    const { container } = render(<Intuition111 values={values} />);
    expect(screen.getByRole("list", { name: "Two readings of the lexical example" })).toBeInTheDocument();
    expect([...container.querySelectorAll(".u111-reading .u111-tag")].map((t) => t.textContent)).toEqual(["Reading 1", "Reading 2"]);
  });

  it("each of the four levels changes the printed string and both readings", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition111 values={values} />);
    const seen = [stringText(container) + readings(container).join("|")];
    for (const name of ["Syntactic", "Semantic", "Pragmatic"]) {
      await user.click(radio(name));
      expect(radio(name)).toBeChecked();
      seen.push(stringText(container) + readings(container).join("|"));
    }
    expect(new Set(seen).size).toBe(4);
    await user.click(radio("Syntactic"));
    expect(stringText(container)).toBe("I saw the man with the telescope");
    expect(readings(container)).toEqual(["I used the telescope", "the man has the telescope"]);
  });

  it("the live region speaks the level, the string and both readings after a pointer choice", async () => {
    const user = userEvent.setup();
    render(<Intuition111 values={values} />);
    await user.click(radio("Semantic"));
    expect(liveText()).toBe(
      'Semantic ambiguity. The string "Every student read a book" has two readings. Reading 1: one book shared by all. Reading 2: one book each.',
    );
  });

  it("keyboard: ArrowDown on a focused radio moves the choice and updates the live region", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition111 values={values} />);
    radio("Lexical").focus();
    await user.keyboard("{ArrowDown}");
    expect(radio("Syntactic")).toBeChecked();
    expect(stringText(container)).toBe("I saw the man with the telescope");
    expect(liveText()).toContain("Syntactic ambiguity.");
    await user.keyboard("{ArrowUp}");
    expect(radio("Lexical")).toBeChecked();
    expect(liveText()).toContain("Lexical ambiguity.");
  });

  it("the live region is a polite, atomic region that is not visible text", () => {
    const { container } = render(<Intuition111 values={values} />);
    const region = container.querySelector('[aria-live="polite"]');
    expect(region).toHaveAttribute("aria-atomic", "true");
    expect(region).toHaveClass("sr-only");
  });

  it("the Intuition figure has no numeric input, so no invalid-entry alert and no draft state to test", () => {
    render(<Intuition111 values={values} />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

describe("See it: one timeline per era inside SeeIt", () => {
  const seeIt = (step) => render(<See111 step={step} values={values} />);

  it("step 0 shows only era 1, with its three landmarks, and marks it as the new step", () => {
    const { container } = seeIt(0);
    expect(container.querySelector(".u111-count").textContent).toBe("Eras shown: 1 of 4");
    expect(eraNames(container)).toEqual(["Era 1Hand-written rulesNew in this step"]);
    expect(eventRows(container, 1)).toHaveLength(3);
    expect(container.querySelectorAll(".u111-era")).toHaveLength(1);
    expect(eraGroups(container)[0]).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("New in this step")).toBeInTheDocument();
  });

  it("each later step adds one era: counts 3, 6, 10 and 13 landmarks, with aria-current on the newest era only", () => {
    const expectCounts = [
      [1, 3],
      [2, 6],
      [3, 10],
      [4, 13],
    ];
    for (const [step, total] of expectCounts) {
      const { container, unmount } = seeIt(step - 1);
      expect(container.querySelector(".u111-count").textContent).toBe(`Eras shown: ${step} of 4`);
      const events = container.querySelectorAll("[aria-label^='Landmarks of era'] > li");
      expect(events).toHaveLength(total);
      const current = eraGroups(container).filter((g) => g.getAttribute("aria-current") === "step");
      expect(current).toHaveLength(1);
      expect(current[0]).toBe(eraGroups(container)[step - 1]);
      expect(screen.getAllByText("New in this step")).toHaveLength(1);
      unmount();
    }
  });

  it("era 3 lists the four neural landmarks in date order", () => {
    const { container } = seeIt(2);
    const names = eventRows(container, 3).map((li) => li.querySelector(".tl-label").textContent);
    expect(names).toEqual(["Word2Vec", "Sequence-to-sequence models", "Attention added to translation", "Transformer"]);
  });

  it("plain four-digit years are <time> with datetime; decades and ranges print as text", () => {
    const { container } = seeIt(3);
    const time = container.querySelector('time[datetime="1950"]');
    expect(time).toHaveTextContent("1950");
    expect(container.querySelector('[aria-label="Landmarks of era 2"] .tl-year').tagName).toBe("SPAN");
    expect(container.querySelector('[aria-label="Landmarks of era 2"] .tl-year').textContent).toBe("1980s");
    expect(container.querySelector('[aria-label="Landmarks of era 3"] .tl-year:not(time)').textContent).toBe("2014-2015");
  });

  it("the stack has no tables and no empty cells, and no timeline is a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = seeIt(3);
    expect(container.querySelector("table, td")).toBeNull();
    for (const s of container.querySelectorAll(".timeline-scroll")) expect(s).not.toHaveAttribute("tabindex");
  });

  it("the animate prop is ignored: the end state is identical with animate on or off", () => {
    // useId differs per mount, so ids are masked before comparing the markup.
    const mask = (h) => h.replace(/_[a-z0-9_]+-/g, "ID-");
    const on = mask(render(<See111 step={3} values={values} animate={true} />).container.innerHTML);
    const off = mask(render(<See111 step={3} values={values} animate={false} />).container.innerHTML);
    expect(off).toBe(on);
  });
});

describe("See it: SeeIt contract with the figure, step by step", () => {
  const mount = () => render(<SeeIt steps={seeSteps} Figure={See111} values={values} label="How the eras stack" />);
  const next = () => screen.getByRole("button", { name: "Next" });
  const back = () => screen.getByRole("button", { name: "Back" });
  const count = () => screen.getByText(/^Step \d+ of 4$/).textContent;
  const caption = () => document.querySelector(".seeit-caption").textContent;

  it("starts at step 1 with the Back button aria-disabled and the first caption filled", () => {
    mount();
    expect(count()).toBe("Step 1 of 4");
    expect(back()).toHaveAttribute("aria-disabled", "true");
    expect(next()).not.toHaveAttribute("aria-disabled");
    expect(caption()).toBe("Era 1 (Hand-written rules) puts 3 landmarks on the line, from 1950 to 1966.");
  });

  it("Next steps through all four stages; the figure and caption change at each, and Next is aria-disabled at the end", async () => {
    const user = userEvent.setup();
    const { container } = mount();
    const shown = [];
    for (let k = 0; k < 4; k++) {
      shown.push(`${eraGroups(container).length}:${caption()}`);
      if (k < 3) await user.click(next());
    }
    expect(count()).toBe("Step 4 of 4");
    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(new Set(shown).size).toBe(4);
    expect(eraGroups(container)).toHaveLength(4);
    expect(caption()).toBe("Era 4 (Foundation models) adds 3, and all 13 landmarks now span 72 years.");
  });

  it("Back returns one step and the figure shrinks back to the earlier eras", async () => {
    const user = userEvent.setup();
    const { container } = mount();
    await user.click(next());
    await user.click(next());
    expect(eraGroups(container)).toHaveLength(3);
    await user.click(back());
    expect(count()).toBe("Step 2 of 4");
    expect(eraGroups(container)).toHaveLength(2);
    expect(screen.getByText("Eras shown: 2 of 4")).toBeInTheDocument();
  });

  it("ArrowRight and ArrowLeft on the figure step through the stages", () => {
    const { container } = mount();
    const fig = container.querySelector("figure.seeit");
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(count()).toBe("Step 2 of 4");
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(count()).toBe("Step 4 of 4");
    fireEvent.keyDown(fig, { key: "ArrowLeft" });
    expect(count()).toBe("Step 3 of 4");
  });

  it("the caption is a polite live region, and the progress dots are hidden from AT", () => {
    const { container } = mount();
    expect(container.querySelector(".seeit-caption")).toHaveAttribute("aria-live", "polite");
    expect(container.querySelector(".seeit-progress")).toHaveAttribute("aria-hidden", "true");
  });

  it("the stage shows the era words in text, so the figure has no colour-only meaning", async () => {
    const user = userEvent.setup();
    const { container } = mount();
    await user.click(next());
    expect(eraNames(container).join(" | ")).toContain("Statistics");
    expect(screen.getByText("New in this step")).toBeInTheDocument();
  });
});

describe("reduced motion", () => {
  let original;
  beforeEach(() => {
    original = window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = original;
  });

  it("with prefers-reduced-motion set, the stepper still shows every era at each step, with no auto-advance", async () => {
    window.matchMedia = vi.fn().mockImplementation((q) => ({
      matches: q.includes("prefers-reduced-motion"),
      media: q,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      onchange: null,
      dispatchEvent: () => false,
    }));
    const { container } = render(<SeeIt steps={seeSteps} Figure={See111} values={values} />);
    expect(eraGroups(container)).toHaveLength(1);
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: no NaN, undefined or empty slot at any level, and no control name speaks MathML", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition111 values={values} />);
    for (const l of values.amb) {
      await user.click(radio(l.level));
      expect(numberProblems(container), l.level).toEqual([]);
      expect(badNames(container)).toEqual([]);
    }
  });

  it("See: every year is a printed year and nothing is NaN or empty, at every step", () => {
    values.eras.forEach((_, step) => {
      const { container, unmount } = render(<See111 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      const years = [...container.querySelectorAll(".tl-year")].map((y) => y.textContent.trim());
      expect(years.length).toBeGreaterThan(0);
      for (const y of years) expect(y, `step ${step}`).toMatch(/^\d{3,4}s?([-–]\d{2,4}s?)?$/);
      unmount();
    });
  });
});
