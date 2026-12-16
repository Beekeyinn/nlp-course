// 1.2.1 figures through their real components: Intuition (typed sentence, five levels, live summary) and See (step chips through SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-2-1.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u1/text/u1-2-1.js";
import Intuition121 from "./u1-2-1-intuition.jsx";
import See121 from "./u1-2-1-see.jsx";

const { values } = bind(subject);
const input = () => screen.getByRole("textbox", { name: "Sentence" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
// Row name -> its printed count line and chip texts.
const row = (name) => {
  const head = screen.getByText(name, { selector: "p.u121-name" });
  const li = head.closest("li");
  return {
    count: head.querySelector(".u121-count").textContent,
    chips: [...li.querySelectorAll("li.u121-chip")].map((c) => c.textContent),
    chipEls: [...li.querySelectorAll("li.u121-chip")],
    none: li.querySelector(".u121-none")?.textContent ?? null,
  };
};

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  vi.useRealTimers();
});

describe("Intuition figure: typed sentence at five levels", () => {
  it("renders the example with no console errors or warnings", () => {
    render(<Intuition121 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(input()).toHaveValue("I love NLP.");
  });

  it("the five rows print the example counts: 9 characters, 7 pieces, 4 tokens, 3 tokens, 1 sentence", () => {
    render(<Intuition121 values={values} />);
    expect(row("Character").count).toBe("9 characters");
    expect(row("Subword").count).toBe("7 pieces");
    expect(row("Word, split by rules").count).toBe("4 tokens");
    expect(row("Word, split at spaces").count).toBe("3 tokens");
    expect(row("Sentence").count).toBe("1 sentence");
  });

  it("rule row chips: I, love, NLP and the dot; the dot is a punctuation chip with a dashed outline and spoken label", () => {
    render(<Intuition121 values={values} />);
    const r = row("Word, split by rules");
    expect(r.chips).toEqual(["I", "love", "NLP", "punctuation ."]);
    const dot = r.chipEls[3];
    expect(dot).toHaveAttribute("data-punct", "true");
    expect(dot.querySelector(".sr-only").textContent).toBe("punctuation ");
    expect(r.chipEls[0]).not.toHaveAttribute("data-punct");
  });

  it("subword end markers print as an underscore with a hidden 'word end', not as a visible word", () => {
    render(<Intuition121 values={values} />);
    const chips = row("Subword").chipEls;
    const ends = chips.filter((c) => c.querySelector('[aria-hidden="true"]'));
    expect(ends.length).toBeGreaterThan(0);
    for (const c of ends) {
      expect(c.querySelector('[aria-hidden="true"]').textContent).toBe("_");
      expect(c.querySelector(".sr-only").textContent).toBe(" word end");
    }
  });

  it("typing a new sentence updates every row count at once", async () => {
    const user = userEvent.setup();
    render(<Intuition121 values={values} />);
    await user.clear(input());
    await user.type(input(), "Hi.");
    expect(row("Character").count).toBe("3 characters");
    expect(row("Word, split by rules").count).toBe("2 tokens");
    expect(row("Word, split by rules").chips).toEqual(["Hi", "punctuation ."]);
    expect(row("Word, split at spaces").count).toBe("1 token");
    expect(row("Sentence").count).toBe("1 sentence");
  });

  it("an emptied box shows the empty message on each row and the empty live summary", async () => {
    const user = userEvent.setup();
    render(<Intuition121 values={values} />);
    await user.clear(input());
    for (const name of ["Character", "Subword", "Word, split by rules", "Word, split at spaces", "Sentence"]) {
      expect(row(name).none).toBe("Type a sentence to see its tokens.");
    }
    fireEvent.blur(input());
    expect(liveText()).toBe("The sentence is empty, so every level has no tokens.");
  });

  it("the box stops at 60 characters", () => {
    render(<Intuition121 values={values} />);
    expect(input()).toHaveAttribute("maxLength", "60");
    fireEvent.change(input(), { target: { value: "x".repeat(60) } });
    expect(input()).toHaveValue("x".repeat(60));
  });

  it("Reset to the example restores the example sentence after an edit", async () => {
    const user = userEvent.setup();
    render(<Intuition121 values={values} />);
    await user.clear(input());
    await user.type(input(), "No.");
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(input()).toHaveValue("I love NLP.");
    expect(row("Word, split at spaces").count).toBe("3 tokens");
  });

  it("the live summary keeps the old counts while typing and speaks the new counts after the shared 650 ms pause", () => {
    vi.useFakeTimers();
    render(<Intuition121 values={values} />);
    const before = liveText();
    expect(before).toBe("Counts: 9 characters, 7 pieces, 4 tokens, 3 tokens, 1 sentence.");
    fireEvent.change(input(), { target: { value: "Hi." } });
    expect(liveText()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(649);
    });
    expect(liveText()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(liveText()).toBe("Counts: 3 characters, 5 pieces, 2 tokens, 1 token, 1 sentence.");
  });

  it("a keystroke restarts the shared wait, and unmount drops a pending summary", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Intuition121 values={values} />);
    const before = liveText();
    fireEvent.change(input(), { target: { value: "H" } });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.change(input(), { target: { value: "Hi." } });
    act(() => {
      vi.advanceTimersByTime(649);
    });
    expect(liveText()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(liveText()).toBe("Counts: 3 characters, 5 pieces, 2 tokens, 1 token, 1 sentence.");
    fireEvent.change(input(), { target: { value: "Hi" } });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("blur speaks the live summary at once, without waiting for the pause", () => {
    render(<Intuition121 values={values} />);
    fireEvent.change(input(), { target: { value: "Hi." } });
    fireEvent.blur(input());
    expect(liveText()).toBe("Counts: 3 characters, 5 pieces, 2 tokens, 1 token, 1 sentence.");
  });

  it("Enter speaks the live summary at once, without waiting for the pause", () => {
    vi.useFakeTimers();
    render(<Intuition121 values={values} />);
    const before = liveText();
    fireEvent.change(input(), { target: { value: "Hi." } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(liveText()).toBe("Counts: 3 characters, 5 pieces, 2 tokens, 1 token, 1 sentence.");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("Reset to the example speaks the example counts at once, without waiting for the pause", () => {
    vi.useFakeTimers();
    render(<Intuition121 values={values} />);
    fireEvent.change(input(), { target: { value: "Hi." } });
    act(() => {
      vi.advanceTimersByTime(650);
    });
    expect(liveText()).toBe("Counts: 3 characters, 5 pieces, 2 tokens, 1 token, 1 sentence.");
    fireEvent.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(liveText()).toBe("Counts: 9 characters, 7 pieces, 4 tokens, 3 tokens, 1 sentence.");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("the input is tied to its hint through aria-describedby and the hint names the 60-character limit", () => {
    render(<Intuition121 values={values} />);
    const hintId = input().getAttribute("aria-describedby");
    expect(document.getElementById(hintId).textContent).toContain("Type up to 60 characters.");
  });
});

describe("See figure: step chips and repeat marks", () => {
  const seeAt = (step, animate = true) => render(<See121 step={step} values={values} animate={animate} />);

  it("step 0 shows only the 8 token chips with the count in the title", () => {
    const { container } = seeAt(0);
    expect(screen.getByText("Tokens, n = 8")).toBeInTheDocument();
    expect(screen.queryByText(/^Types \(/)).toBeNull();
    expect(container.querySelectorAll(".u121s-chip")).toHaveLength(8);
    expect(container.querySelectorAll(".u121s-tag")).toHaveLength(0);
  });

  it("from step 1 the second and third 'the' carry the word repeat; the first is not marked", () => {
    const { container } = seeAt(1);
    const chips = [...container.querySelectorAll(".u121s-row")[0].querySelectorAll(".u121s-chip")];
    const marked = chips.map((c) => c.hasAttribute("data-repeat"));
    expect(marked).toEqual([false, false, false, true, false, false, true, false]);
    expect(chips[3].textContent).toBe("the repeat");
    expect(chips[6].textContent).toBe("the repeat");
    expect(chips[0].textContent).toBe("the");
    expect(screen.getByText("Types (6)")).toBeInTheDocument();
  });

  it("step 1 types list has six distinct words in order of first appearance", () => {
    const { container } = seeAt(1);
    const typeRow = [...container.querySelectorAll(".u121s-row")][1];
    expect([...typeRow.querySelectorAll(".u121s-chip")].map((c) => c.textContent)).toEqual(["the", "dog", "saw", "cat", "and", "bird"]);
  });

  it("step 2 shows 7 numbered bigram chips; step 3 shows 6 numbered trigram chips", () => {
    const b = seeAt(2);
    expect(screen.getByText("Bigrams, n − 1 (7)")).toBeInTheDocument();
    expect(b.container.querySelectorAll(".u121s-row")[1].querySelectorAll(".u121s-chip")).toHaveLength(7);
    expect(b.container.querySelectorAll(".u121s-ord")[0].textContent).toBe("1");
    b.unmount();
    const t = seeAt(3);
    expect(screen.getByText("Trigrams, n − 2 (6)")).toBeInTheDocument();
    expect(t.container.querySelectorAll(".u121s-row")[1].querySelectorAll(".u121s-chip")).toHaveLength(6);
  });

  it("step 4 prints the fraction 6 / 8 = 0.7500 and a bar at 75 per cent of the track", () => {
    const { container } = seeAt(4);
    expect(screen.getByText("6 / 8 = 0.7500")).toBeInTheDocument();
    const fill = container.querySelector(".u121s-fill");
    expect(fill).toHaveAttribute("width", String(values.count.ttr * 100));
    expect(fill.getAttribute("width")).toBe("75");
  });

  it("animate false shows the end state at once: no animate marker on rows or the bar", () => {
    const { container } = seeAt(4, false);
    expect(container.querySelector(".u121s-fill")).not.toHaveAttribute("data-animate");
    expect(container.querySelectorAll("[data-animate]")).toHaveLength(0);
    expect(screen.getByText("6 / 8 = 0.7500")).toBeInTheDocument();
  });

  it("animate true marks the bar and the rows so the CSS can grow them", () => {
    const { container } = seeAt(4, true);
    expect(container.querySelector(".u121s-fill")).toHaveAttribute("data-animate", "true");
    expect(container.querySelectorAll("[data-animate]").length).toBeGreaterThan(0);
  });

  it("through SeeIt: Next walks the five captions and the figure matches each step; Back returns", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See121} values={values} label="Counting tokens" />);
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    expect(screen.getByText("Tokens, n = 8")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
    expect(screen.getByText("Types (6)")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Counting tokens, types, bigrams, trigrams and the ratio" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Bigrams, n − 1 (7)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
    expect(screen.getByText("6 / 8 = 0.7500")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 4 of 5")).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
  });

  it("the See figure draws six boxes in a named flow and the chip rows stay as the data strip, with no console errors", () => {
    const { container } = seeAt(4);
    expect(screen.getByRole("group", { name: "Counting: text, tokens, types, bigrams, trigrams, type-token ratio" })).toBeInTheDocument();
    expect([...container.querySelectorAll(".flow-label")].map((el) => el.textContent)).toEqual(["Text", "Tokens", "Types", "Bigrams", "Trigrams", "Type-token ratio"]);
    expect(container.querySelectorAll(".u121s-row").length).toBeGreaterThan(0);
    expect(errors).not.toHaveBeenCalled();
  });
});

describe("See figure: stage boxes", () => {
  const seeAt = (step, animate = false) => render(<See121 step={step} values={values} animate={animate} />);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const box = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label);
  const lines = (label) => [...box(label).querySelectorAll(".flow-line")].map((el) => el.textContent);
  const sub = (label) => box(label).querySelector(".flow-sub").textContent;
  const LIT = [["Tokens"], ["Types"], ["Bigrams"], ["Trigrams"], ["Type-token ratio"]];

  it("the lit box follows the step: tokens, types, bigrams, trigrams, ratio", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = seeAt(s);
      expect(current(), `step ${s}`).toEqual(LIT[s]);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live count", () => {
    const { rerender } = seeAt(0);
    expect(sub("Types")).toBe("one copy of each");
    expect(sub("Tokens")).toBe("8 tokens");
    rerender(<See121 step={2} values={values} animate={false} />);
    expect(sub("Types")).toBe("6 types");
    expect(sub("Bigrams")).toBe("7 bigrams");
    expect(sub("Trigrams")).toBe("window of three");
    rerender(<See121 step={4} values={values} animate={false} />);
    expect(sub("Trigrams")).toBe("6 trigrams");
    expect(sub("Type-token ratio")).toBe("0.7500");
  });

  it("the boxes print the arithmetic of their step with real numbers", () => {
    seeAt(4);
    expect(lines("Tokens")).toEqual(["n = 8", "the appears 3 times"]);
    expect(lines("Types")).toEqual(["the counts once", "8 tokens in, 6 out"]);
    expect(lines("Bigrams")).toEqual(["8 − 1 = 7"]);
    expect(lines("Trigrams")).toEqual(["8 − 2 = 6"]);
    expect(lines("Type-token ratio")).toEqual(["6 types over 8 tokens"]);
  });

  it("the arrows carry the token count; two skip edges exist (tokens to trigrams, tokens to the ratio) and are named", () => {
    seeAt(4);
    expect([...document.querySelectorAll(".flow-packet")].map((el) => el.textContent)).toEqual(["one sentence", "8 tokens", "8 tokens", "8 tokens", "6 types", "8 tokens"]);
    expect(document.querySelectorAll('.flow-edge[data-route="skip"]')).toHaveLength(2);
    const items = within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toContain("Tokens skips to Trigrams: 8 tokens");
    expect(items).toContain("Tokens skips to Type-token ratio: 8 tokens");
    expect(items).toContain("Types to Type-token ratio: 6 types");
  });

  it("the last step lights the ratio box and both arrows into it", () => {
    seeAt(4);
    expect(document.querySelectorAll(".flow-edge[data-active]")).toHaveLength(2);
  });

  it("changing the bound counts changes the boxes", () => {
    const changed = { ...values, count: { ...values.count, tokens: 11, types: 9, bigrams: 10, trigrams: 9 } };
    render(<See121 step={4} values={changed} animate={false} />);
    expect(lines("Bigrams")).toEqual(["11 − 1 = 10"]);
    expect(lines("Type-token ratio")).toEqual(["9 types over 11 tokens"]);
  });

  it("a forward step draws the moving dot; animate=false does not", () => {
    const { rerender } = seeAt(0, true);
    rerender(<See121 step={1} values={values} animate />);
    expect(document.querySelector(".flow-dot").className).toBe("flow-dot flow-dot-move");
    rerender(<See121 step={2} values={values} animate={false} />);
    expect(document.querySelector(".flow-dot").className).toBe("flow-dot");
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: every row count is 'n unit' with a whole n, for the example, other sentences, an empty box and after Reset to the example", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition121 values={values} />);
    const check = (label) => {
      expect(numberProblems(container), label).toEqual([]);
      const counts = [...container.querySelectorAll(".u121-count")].map((c) => c.textContent.trim());
      expect(counts, label).toHaveLength(5);
      for (const c of counts) expect(c, label).toMatch(/^\d+ [a-z]+$/);
      expect(badNames(container), label).toEqual([]);
    };
    check("example");
    await user.clear(input());
    await user.type(input(), "Dr. Ram is here. He left!");
    check("two sentences");
    await user.clear(input());
    check("empty");
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    check("example again");
  });

  it("See: row titles carry real counts, the ratio line is a real fraction, and the bar width is finite, at every step", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See121 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      for (const t of container.querySelectorAll(".u121s-name")) {
        if (t.textContent !== "Types over tokens") expect(t.textContent, `step ${s}`).toMatch(/\d+/);
      }
      const frac = container.querySelector(".u121s-frac");
      if (s === 4) {
        expect(frac.textContent).toMatch(/^\d+ \/ \d+ = 0\.\d{4}$/);
        expect(Number.isFinite(Number(container.querySelector(".u121s-fill").getAttribute("width")))).toBe(true);
      } else {
        expect(frac).toBeNull();
      }
      unmount();
    }
  });
});
