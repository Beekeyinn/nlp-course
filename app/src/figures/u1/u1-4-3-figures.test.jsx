// 1.4.3 figures through their real components: Intuition (text box, sample picker, four rule rows, live line) and See (Matrix stepped by SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-4-3.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u1/text/u1-4-3.js";
import Intuition143 from "./u1-4-3-intuition.jsx";
import See143 from "./u1-4-3-see.jsx";

const { values } = bind();
const textBox = () => screen.getByRole("textbox", { name: "Sentence to test" });
const picker = () => screen.getByRole("combobox", { name: "Or pick a sample" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const rules = () => [...document.querySelectorAll(".u143-rule")];
const flags = () => rules().map((li) => li.querySelector(".u143-flag").textContent);
const details = () => rules().map((li) => li.querySelector(".u143-detail").textContent);
const goldLine = () => document.querySelector(".u143-gold")?.textContent ?? null;

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  vi.useRealTimers();
});

describe("Intuition figure: text box, sample picker and four rules", () => {
  it("renders with the real bind() values and no console errors", () => {
    render(<Intuition143 values={values} />);
    expect(screen.getByRole("group", { name: "Hand-written rules on a sentence" })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
  });

  it("starts on the negated sentence: rules one and four fire, two and three are silent", () => {
    render(<Intuition143 values={values} />);
    expect(textBox()).toHaveValue("The movie is not good");
    expect(flags()).toEqual(["Fires", "Silent", "Silent", "Fires"]);
    expect(details()[0]).toBe("Calls plural: is");
    expect(details()[3]).toBe("Says: positive");
    expect(goldLine()).toBe("In the test stream this sentence is labelled negative. The sentiment rule says positive, so it is wrong.");
  });

  it("the rule list is an ordered list named for its order", () => {
    render(<Intuition143 values={values} />);
    const list = screen.getByRole("list", { name: "Rules, applied in order" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  });

  it("the text box is capped at 80 characters and has a hint via aria-describedby", () => {
    render(<Intuition143 values={values} />);
    expect(textBox()).toHaveAttribute("maxLength", "80");
    const hint = document.getElementById(textBox().getAttribute("aria-describedby"));
    expect(hint).toHaveTextContent("Up to 80 characters. The rules run as you type.");
  });

  it("typing changes the printed rules: a greeting fires rule two and clears the sentiment call", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    await user.clear(textBox());
    await user.type(textBox(), "Hello there");
    expect(flags()).toEqual(["Silent", "Fires", "Silent", "Silent"]);
    expect(details()[1]).toBe("Found: Hello");
    expect(goldLine()).toBeNull();
    const hints = [...document.querySelectorAll(".u143-hint")].map((h) => h.textContent);
    expect(hints).toContain("A text of your own has no stored correct label, so judge the sentiment answer yourself.");
  });

  it("a date fires rule three and prints the matched date", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    await user.clear(textBox());
    await user.type(textBox(), "Exam on 2026-11-21 at 17:30");
    expect(flags()[2]).toBe("Fires");
    expect(details()[2]).toBe("Found: 2026-11-21");
  });

  it("picking a stored sentence sets the text box and shows its correct label and verdict", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    await user.selectOptions(picker(), "Terrible acting");
    expect(textBox()).toHaveValue("Terrible acting");
    expect(flags()).toEqual(["Silent", "Silent", "Silent", "Silent"]);
    expect(goldLine()).toBe("In the test stream this sentence is labelled negative. The sentiment rule says silent, so it is right.");
  });

  it("the picker's first option is your own text and it shows no stored label", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    expect(screen.getByRole("option", { name: "Your own text" })).toBeInTheDocument();
    await user.selectOptions(picker(), "Your own text");
    expect(textBox()).toHaveValue("The movie is not good");
  });

  it("a stored sentence matches case-insensitively (by design); any other wording gets no stored label", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    await user.clear(textBox());
    await user.type(textBox(), "the MOVIE is good");
    expect(goldLine()).toBe("In the test stream this sentence is labelled positive. The sentiment rule says positive, so it is right.");
    await user.clear(textBox());
    await user.type(textBox(), "the movie is good!");
    expect(goldLine()).toBeNull();
  });

  it("an empty text box shows the empty hint, all rules silent, and no alert", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    await user.clear(textBox());
    await user.keyboard("{Enter}");
    expect(flags()).toEqual(["Silent", "Silent", "Silent", "Silent"]);
    expect(document.querySelector(".u143-hint")).toHaveTextContent("Type a sentence to run the rules on it.");
    expect(liveText()).toBe("No text. All rules are silent.");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(goldLine()).toBeNull();
  });

  it("there is no invalid state: no alert and no aria-invalid in any reachable text", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    for (const t of ["!!!", "12345", "The movie is good"]) {
      await user.clear(textBox());
      await user.type(textBox(), t);
      expect(screen.queryByRole("alert")).toBeNull();
      expect(textBox()).not.toHaveAttribute("aria-invalid");
    }
  });

  it("the polite live line names each rule as fires or silent and updates as the user types", async () => {
    const user = userEvent.setup();
    render(<Intuition143 values={values} />);
    expect(liveText()).toBe("Rule 1 fires. Rule 2 is silent. Rule 3 is silent. Rule 4 fires. In the test stream this sentence is labelled negative. The sentiment rule says positive, so it is wrong.");
    await user.clear(textBox());
    await user.type(textBox(), "Hi");
    await user.keyboard("{Enter}");
    // Trailing space from the joiner when there is no stored label: harmless to speech, tests trim it.
    expect(liveText().trim()).toBe("Rule 1 is silent. Rule 2 fires. Rule 3 is silent. Rule 4 is silent.");
  });

  it("the live region is visually hidden and atomic", () => {
    render(<Intuition143 values={values} />);
    const live = document.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live).toHaveClass("sr-only");
  });

  it("each rule row marks Fires or Silent as a word, not colour alone (data-fires plus the flag text)", () => {
    render(<Intuition143 values={values} />);
    expect(rules().map((r) => r.getAttribute("data-fires"))).toEqual(["true", "false", "false", "true"]);
    expect(flags()).toEqual(["Fires", "Silent", "Silent", "Fires"]);
  });

  it("the brittleness example: the plural rule fires on the word is in the negated sentence", () => {
    render(<Intuition143 values={values} />);
    expect(rules()[0]).toHaveTextContent("Calls plural: is");
    // The intuition copy names the negated sentence as a placeholder; fill resolves it to the same text the box starts on.
    expect(subject.intuition.text).toContain("{{s.negated}}");
    expect(values.s.negated).toBe("The movie is not good");
  });
});

describe("See figure: Matrix stepped by SeeIt", () => {
  const scrolled = (step) => render(<See143 step={step} values={values} animate={false} />);
  const cells = () => [...document.querySelectorAll("table.matrix tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((c) => c.textContent));
  const marked = () => [...document.querySelectorAll('td[data-highlight="true"]')];

  it("step 0: a real table with the rule caption, row headers, sr-only corner, and all rows pending", () => {
    const { container } = scrolled(0);
    expect(screen.getByRole("table", { name: "Rule: if the text contains good, label it positive" })).toBeInTheDocument();
    const headers = [...container.querySelectorAll("thead th")];
    expect(headers[0].querySelector(".sr-only")).toHaveTextContent("Sentence");
    expect(headers.slice(1).map((h) => h.textContent)).toEqual(["Rule says", "Correct label", "Result"]);
    expect(container.querySelectorAll("tbody th[scope='row']")).toHaveLength(5);
    expect(container.querySelectorAll("th[scope='col']")).toHaveLength(4);
    expect(cells()[0]).toEqual(["The movie is good", "not checked yet", "not checked yet", "not checked yet"]);
  });

  it("four stage boxes sit over the table: rule, check, tally, precision/recall, lit per step", () => {
    const boxes = () => [...document.querySelectorAll(".flow-box .flow-label")].map((e) => e.textContent);
    const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((e) => e.textContent);
    const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((e) => e.textContent);
    const { unmount } = scrolled(0);
    expect(boxes()).toEqual(["Rule", "Check each sentence", "Tally", "Precision, recall"]);
    expect(current()).toEqual(["Rule"]);
    unmount();
    const b = scrolled(3);
    expect(current()).toEqual(["Check each sentence"]);
    expect(subs()[1]).toBe("3 of 5 checked");
    b.unmount();
    scrolled(6);
    expect(current()).toEqual(["Tally", "Precision, recall"]);
    expect(subs()[1]).toBe("5 of 5 checked");
    expect(subs()[3]).toBe(`P ${values.f.precision}, R ${values.f.recall}`);
  });

  it("step 0 has no marked cell and reads Checked 0 of 5, wrong so far 0", () => {
    const { container } = scrolled(0);
    expect(marked()).toHaveLength(0);
    expect(container).toHaveTextContent("Checked 0 of 5. Wrong so far: 0.");
    expect(screen.queryByRole("table", { name: "Score of the rule on these sentences" })).toBeNull();
  });

  it("no empty td in any state", () => {
    for (const step of [0, 1, 3, 5, 6]) {
      const { container, unmount } = scrolled(step);
      for (const td of container.querySelectorAll("td")) expect(td.textContent.trim(), `step ${step}`).not.toBe("");
      unmount();
    }
  });

  it("steps 1 to 5 mark the Result cell of sentence step-1 with the word Marked and the verdict word", () => {
    const expectedVerdict = ["right", "right", "wrong", "wrong", "right"];
    for (let k = 1; k <= 5; k++) {
      const { container, unmount } = scrolled(k);
      const m = marked();
      expect(m, `step ${k}`).toHaveLength(1);
      expect(m[0].querySelector(".matrix-mark")).toHaveTextContent("Marked");
      const row = m[0].closest("tr");
      expect(row.querySelector("th").textContent).toBe(values.s.sentences[k - 1]);
      expect(m[0].textContent).toContain(expectedVerdict[k - 1]);
      expect(container).toHaveTextContent(`Checked ${k} of 5. Wrong so far: ${values.running[k]}.`);
      unmount();
    }
  });

  it("the wrong-so-far count rises at sentences three and four: 0, 0, 1, 2", () => {
    expect(values.running.slice(0, 6)).toEqual([0, 0, 0, 1, 2, 2]);
    const { container, unmount } = scrolled(3);
    expect(container).toHaveTextContent("Checked 3 of 5. Wrong so far: 1.");
    unmount();
  });

  it("rows not yet reached keep the pending words; checked rows show the verdicts", () => {
    scrolled(2);
    const rows = cells();
    expect(rows[0]).toEqual(["The movie is good", "positive", "positive", "right"]);
    expect(rows[2]).toEqual(["The movie is not good", "not checked yet", "not checked yet", "not checked yet"]);
  });

  it("step 6 (the score): the table is replaced by the score Matrix and no cell is marked", () => {
    const { container } = scrolled(6);
    const score = screen.getByRole("table", { name: "Score of the rule on these sentences" });
    expect(score).toBeInTheDocument();
    expect(marked()).toHaveLength(0);
    const rows = [...score.querySelectorAll("tbody tr")].map((tr) => [tr.querySelector("th").textContent, tr.querySelector("td").textContent]);
    expect(rows).toEqual([
      ["Right positive calls", "2"],
      ["Wrong positive calls", "2"],
      ["Missed positives", "0"],
      ["Precision", "0.5000"],
      ["Recall", "1.0000"],
      ["Coverage", "0.8000"],
    ]);
    expect(container).toHaveTextContent("Checked 5 of 5. Wrong so far: 2.");
  });

  it("the score matrix corner is a screen-reader word and no score cell is blank", () => {
    scrolled(6);
    const score = screen.getByRole("table", { name: "Score of the rule on these sentences" });
    expect(score.querySelector("thead th .sr-only")).toHaveTextContent("Measure");
    for (const td of score.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("animate=false and animate=true show the same end state", () => {
    const a = render(<See143 step={6} values={values} animate={false} />);
    const textA = a.container.textContent;
    a.unmount();
    const b = render(<See143 step={6} values={values} animate={true} />);
    expect(b.container.textContent).toBe(textA);
  });

  it("the See figure carries no motion: no CSS transition or animation in its own markup", () => {
    const { container } = scrolled(3);
    expect(container.innerHTML).not.toMatch(/transition|animation/);
  });

  it("with the real SeeIt stepper: Back is aria-disabled at the start, Next walks all seven steps", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See143} values={values} label="1.4.3 step by step" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    const next = screen.getByRole("button", { name: "Next" });
    const captions = [];
    captions.push(document.querySelector(".seeit-caption").textContent);
    for (let k = 2; k <= 7; k++) {
      await user.click(next);
      expect(screen.getByText(`Step ${k} of 7`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
    }
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(captions[0]).toBe("The rule is: if the text contains good, label it positive. It will be checked on 5 test sentences against their correct labels.");
    expect(captions[1]).toBe('"The movie is good": the rule says positive, the correct label is positive, so the rule is right. Wrong so far: 0.');
    expect(captions[3]).toBe('"The movie is not good": the rule says positive, the correct label is negative, so the rule is wrong. Wrong so far: 1.');
    expect(captions[6]).toBe("Score the rule: 2 right positive calls, 2 wrong, 0 missed. Precision is 0.5000, recall 1.0000, coverage 0.8000.");
    expect(document.querySelector(".seeit-caption").getAttribute("aria-live")).toBe("polite");
  });

  it("with SeeIt, the Back button steps the figure back and the matrix marks the earlier row", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See143} values={values} label="1.4.3 step by step" />);
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 2 of 7")).toBeInTheDocument();
    expect(document.querySelector('td[data-highlight="true"]').closest("tr").querySelector("th").textContent).toBe("The movie is good");
  });

  it("arrow keys step the figure while focus is on the figure container", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See143} values={values} label="1.4.3 step by step" />);
    const fig = screen.getByRole("figure", { name: "1.4.3 step by step" });
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(screen.getByText("Step 2 of 7")).toBeInTheDocument();
    fireEvent.keyDown(fig, { key: "ArrowLeft" });
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
  });

  it("the matrix is not a focus stop while it fits (jsdom measures no overflow)", () => {
    const { container } = scrolled(2);
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: rule numbers and the stored-label line are real for every sample, every stream sentence and an empty box", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition143 values={values} />);
    const check = (label) => {
      expect(numberProblems(container), label).toEqual([]);
      expect([...container.querySelectorAll(".u143-no")].map((n) => n.textContent), label).toEqual(["Rule 1", "Rule 2", "Rule 3", "Rule 4"]);
      expect(badNames(container), label).toEqual([]);
    };
    check("start");
    for (let i = 0; i < values.s.presets.length; i += 1) {
      await user.selectOptions(picker(), String(i));
      check(`preset ${i}`);
    }
    for (const sentence of values.s.sentences) {
      await user.clear(textBox());
      await user.type(textBox(), sentence);
      check(sentence);
      expect(goldLine(), sentence).toMatch(/labelled \w+\. The sentiment rule says \w+, so it is \w+/);
    }
    await user.clear(textBox());
    check("empty");
  });

  it("See: the wrong-so-far counter is a real number at every step and the score table holds real numbers", () => {
    const n = values.s.sentences.length;
    for (let s = 0; s <= n + 1; s += 1) {
      const { container, unmount } = render(<See143 step={s} values={values} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(container.querySelector("p").textContent, `step ${s}`).toMatch(new RegExp(`^Checked ${Math.min(s, n)} of ${n}\\. Wrong so far: \\d+\\.$`));
      if (s > n) {
        const score = container.querySelectorAll("table")[1];
        const cells = [...score.querySelectorAll("tbody td")].map((td) => td.textContent);
        expect(cells).toHaveLength(6);
        for (const c of cells) expect(c).toMatch(/^(Marked )?\d+(\.\d+)?$/);
      }
      unmount();
    }
  });
});

describe("Intuition figure: shared 650 ms pause for the live summary", () => {
  it("keeps the old summary while typing, speaks the new one after 650 ms, and a keystroke restarts the wait", () => {
    vi.useFakeTimers();
    render(<Intuition143 values={values} />);
    const before = liveText();
    fireEvent.change(textBox(), { target: { value: "H" } });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.change(textBox(), { target: { value: "Hi" } });
    act(() => {
      vi.advanceTimersByTime(649);
    });
    expect(liveText()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(liveText()).toContain('Rule 1 is silent. Rule 2 fires. Rule 3 is silent. Rule 4 is silent.');
  });

  it("Enter and blur speak at once, and unmount drops a pending summary", () => {
    vi.useFakeTimers();
    const first = render(<Intuition143 values={values} />);
    const before = liveText();
    fireEvent.change(textBox(), { target: { value: "Hi" } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(textBox(), { key: "Enter" });
    expect(liveText()).toContain('Rule 1 is silent. Rule 2 fires. Rule 3 is silent. Rule 4 is silent.');
    expect(vi.getTimerCount()).toBe(0);
    first.unmount();
    const second = render(<Intuition143 values={values} />);
    fireEvent.change(textBox(), { target: { value: "H" } });
    fireEvent.blur(textBox());
    expect(liveText()).not.toBe(before);
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.change(textBox(), { target: { value: "Hi" } });
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
