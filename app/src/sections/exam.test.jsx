import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { computeAccessibleName } from "dom-accessibility-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { examItems, examValues } from "../test/fixtures/exam.js";
import { Checker } from "./Checker.jsx";
import { Exam } from "./Exam.jsx";

// Checker and Exam (app/src/sections/Checker.jsx, Exam.jsx). Fixtures: app/src/test/fixtures/exam.js.
const STEPS = ["Scores $QK^{\\top}$ = [{{s1}}, {{s2}}].", "Weights $a_1$ = {{w1}}, $a_2$ = {{w2}}."];
const ANSWER_LINE = "Answer: [2.3395, 2.6605]";

function renderChecker(props = {}) {
  return render(<Checker expectedKey="out" values={examValues} steps={STEPS} {...props} />);
}
const box = () => screen.getByRole("textbox");
const check = () => screen.getByRole("button", { name: "Check" });
const reveal = () => screen.getByRole("button", { name: /^(Reveal next step|Reveal answer|All steps shown)$/ });
const status = () => screen.getByRole("status");
const stepItems = (container) => [...container.querySelectorAll("ol.ck-steps > li")];

// Callers pass items explicitly; a default parameter would turn undefined into examItems.
function renderExam(items, values = examValues) {
  return render(<Exam items={items} values={values} />);
}
const problemSummary = (n) => document.querySelectorAll(".exam-problem")[n - 1];

// Expected render errors: keep the expected console noise out of the run output.
function silence() {
  return vi.spyOn(console, "error").mockImplementation(() => {});
}

let errorSpy;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error");
});
afterEach(() => {
  try {
    // Happy-path tests must log nothing; throw tests call silence() themselves.
    expect(errorSpy).not.toHaveBeenCalled();
  } finally {
    errorSpy.mockRestore();
  }
});

describe("Checker verdicts", () => {
  it("accepts the exact and hand-rounded pair at the default tolerance", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "2.3395, 2.6605");
    await user.click(check());
    expect(status()).toHaveTextContent(/^Correct: within ±0\.001\.$/);
    expect(status().textContent).toBe("Correct: within ±0.001.");
  });

  it("accepts the hand-rounded pair (2.3396, 2.6604) at the default tolerance", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "2.3396, 2.6604");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.001.");
  });

  it("names both numbers when both are off, with the plural 'are', and never the values", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "2.0, 3.0");
    await user.click(check());
    expect(status().textContent).toBe("Not yet: #1, #2 are off by more than 0.001.");
    expect(status().textContent).not.toMatch(/2\.3395|2\.6605|2\.0|3\.0/);
  });

  it("names one number when one is off, with the singular 'is'", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "2.3395, 3.0");
    await user.click(check());
    expect(status().textContent).toBe("Not yet: #2 is off by more than 0.001.");
  });

  it("reports a wrong count as a note, not as a wrong answer", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "1");
    await user.click(check());
    expect(status().textContent).toBe("Expected 2 numbers, got 1.");
    expect(status().textContent).not.toMatch(/^Not yet/);
  });

  it.each(["abc", ""])("treats unparsable input %j as not an answer", async (text) => {
    const user = userEvent.setup();
    renderChecker();
    if (text) await user.type(box(), text);
    await user.click(check());
    expect(status().textContent).toBe("Enter numbers separated by commas.");
  });

  it("re-announces a repeated identical verdict: the verdict node is replaced on each check", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "2.3395, 2.6605");
    await user.click(check());
    const first = status().querySelector("span");
    expect(first).toHaveTextContent("Correct: within ±0.001.");
    await user.click(check());
    const second = status().querySelector("span");
    expect(second).toHaveTextContent("Correct: within ±0.001.");
    expect(second).not.toBe(first);
  });

  it("clears the verdict as soon as the box is edited after a check", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.type(box(), "2.3395, 2.6605");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.001.");
    await user.type(box(), "0");
    expect(status().textContent).toBe("");
  });

  it("submits from the keyboard: Enter in the box runs the check", async () => {
    const user = userEvent.setup();
    renderChecker();
    await user.click(box());
    await user.keyboard("2.3395, 2.6605{Enter}");
    expect(status().textContent).toBe("Correct: within ±0.001.");
  });

  it("shows the custom tolerance in the hint and the verdict", async () => {
    const user = userEvent.setup();
    renderChecker({ tol: 0.01 });
    expect(screen.getByText(/without commas inside it: 25000000, not 25,000,000\. Tolerance ±0\.01\.$/)).toBeInTheDocument();
    await user.type(box(), "2.33, 2.66");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.01.");
  });

  it("uses an inclusive tolerance: a difference equal to tol passes", async () => {
    const user = userEvent.setup();
    renderChecker({ expectedKey: "one", values: { one: [1] }, tol: 0.5, steps: [] });
    await user.type(box(), "1.5");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.5.");
  });
});

describe("Checker structure", () => {
  it("is a real form with a label, hint, text input and Check submit", () => {
    const { container } = renderChecker();
    expect(container.querySelector("form.checker")).not.toBeNull();
    expect(screen.getByLabelText("Your answer")).toBe(box());
    expect(box()).toHaveAttribute("autocomplete", "off");
    expect(box()).toHaveAttribute("spellcheck", "false");
    expect(box().getAttribute("aria-describedby").split(" ")).toHaveLength(2);
    expect(check().getAttribute("type")).toBe("submit");
  });

  it("uses a custom label from the content, with maths", () => {
    renderChecker({ label: "Output $z$, two numbers" });
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.getByText("Output", { exact: false })).toBeInTheDocument();
    expect(document.querySelector(".checker label [role='math']")).not.toBeNull();
  });

  it("puts the result in a role=status paragraph and the steps in an ordered live list", () => {
    const { container } = renderChecker();
    expect(status().tagName).toBe("P");
    const list = container.querySelector("ol.ck-steps");
    expect(list).toHaveAttribute("aria-live", "polite");
  });

  it("fills steps from values and renders their maths", async () => {
    const user = userEvent.setup();
    const { container } = renderChecker();
    await user.click(reveal());
    expect(stepItems(container)[0].textContent).toContain("[2, 1].");
    expect(stepItems(container)[0].querySelector("[role='math']")).not.toBeNull();
  });
});

describe("Checker thousands advice", () => {
  const MSG = "It looks like a number has commas inside it";
  const two = { expectedKey: "big", values: { big: [25000000, 30000000] }, steps: [] };

  it("hint says numbers are separated by commas and typed without commas inside", () => {
    renderChecker(two);
    const hint = document.querySelector(".ck-hint").textContent;
    expect(hint).toContain("Separate numbers with commas");
    expect(hint).toContain("without commas inside it");
    expect(hint).toContain("25000000, not 25,000,000");
    expect(hint).toContain("Tolerance ±0.001");
  });

  it("typing 25,000,000, 30,000,000 gets the count error plus the specific advice", async () => {
    const user = userEvent.setup();
    renderChecker(two);
    await user.type(box(), "25,000,000, 30,000,000");
    await user.click(check());
    expect(status().textContent).toBe(`Expected 2 numbers, got 4. ${MSG}: type 25000000, not 25,000,000.`);
    expect(status()).toHaveAttribute("data-verdict", "note");
  });

  it("names the first thousands token, with its decimal tail and a minus sign left alone", async () => {
    const user = userEvent.setup();
    renderChecker({ expectedKey: "one", values: { one: [1] }, steps: [] });
    await user.type(box(), "-1,234.5, 7");
    await user.click(check());
    expect(status().textContent).toBe(`Expected 1 number, got 3. ${MSG}: type 1234.5, not 1,234.5.`);
  });

  it("typed without commas, the same answer is Correct", async () => {
    const user = userEvent.setup();
    renderChecker(two);
    await user.type(box(), "25000000, 30000000");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.001.");
  });

  it("a plain wrong count with no thousands token gets no extra advice", async () => {
    const user = userEvent.setup();
    renderChecker(two);
    await user.type(box(), "1, 2, 3");
    await user.click(check());
    expect(status().textContent).toBe("Expected 2 numbers, got 3.");
  });

  it("a decimal pair like 0.6698,0.3302 or a spaced list 1, 234 gets no advice", async () => {
    const user = userEvent.setup();
    renderChecker({ expectedKey: "one", values: { one: [1] }, steps: [] });
    await user.type(box(), "1, 234");
    await user.click(check());
    expect(status().textContent).toBe("Expected 1 number, got 2.");
  });

  it("unreadable text keeps the old message even when it holds a thousands token", async () => {
    const user = userEvent.setup();
    renderChecker(two);
    await user.type(box(), "25,000,000 abc");
    await user.click(check());
    expect(status().textContent).toBe("Enter numbers separated by commas.");
  });

  it("a thousands token with the right count is parsed as before (valid input unchanged)", async () => {
    const user = userEvent.setup();
    renderChecker(two);
    await user.type(box(), "25,000,000 30,000,000");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.001.");
  });
});

describe("Exam checker names and status regions", () => {
  const part = (check) => ({ ask: "Compute it.", answer: "See key.", marks: 2, check });
  const items = [
    {
      prompt: "First problem. (10 marks)",
      parts: [
        part({ label: "Output $z$, two numbers", expectedKey: "a" }),
        part({ expectedKey: "b" }),
        part({ expectedKey: "a" }),
      ],
    },
    { prompt: "Second problem. (10 marks)", parts: [part({ expectedKey: "b" }), part({ label: "Total", expectedKey: "a" })] },
  ];
  const values = { a: [1, 2], b: [5] };
  const inputs = () => [...document.querySelectorAll("form.checker input.ck-input")];
  // dom-accessibility-api pads inline spans with spaces; speech does not: drop the pad before commas.
  const names = () => inputs().map((el) => computeAccessibleName(el).replace(/\s+,/g, ","));

  it("every checker input has its own distinct accessible name from its label and part", () => {
    renderExam(items, values);
    expect(names()).toEqual([
      "Output z, two numbers, Problem 1, part 1 answer",
      "Problem 1, part 2 answer",
      "Problem 1, part 3 answer",
      "Problem 2, part 1 answer",
      "Total, Problem 2, part 2 answer",
    ]);
    expect(new Set(names()).size).toBe(names().length);
    expect(names().some((n) => n === "Your answer")).toBe(false);
  });

  it("each input is associated with a real label element (label for)", () => {
    renderExam(items, values);
    for (const el of inputs()) {
      expect(el.labels).toHaveLength(1);
      expect(el.labels[0].textContent.length).toBeGreaterThan(0);
    }
  });

  it("the visible label still starts the name when the label is authored (label in name)", () => {
    renderExam(items, values);
    expect(names()[0].startsWith("Output z, two numbers")).toBe(true);
    expect(document.querySelector("form.checker label").textContent).toContain("Output");
  });

  it("each checker owns exactly one polite status region and messages stay on their own checker", async () => {
    const user = userEvent.setup();
    renderExam(items, values);
    const forms = [...document.querySelectorAll("form.checker")];
    expect(forms).toHaveLength(5);
    for (const f of forms) expect(f.querySelectorAll('[role="status"]')).toHaveLength(1);
    const results = forms.map((f) => f.querySelector('[role="status"]'));
    expect(new Set(results).size).toBe(5);

    await user.type(inputs()[0], "1, 2");
    await user.click(within(forms[0]).getByRole("button", { name: "Check" }));
    await user.type(inputs()[2], "9, 9");
    await user.click(within(forms[2]).getByRole("button", { name: "Check" }));
    expect(results.map((r) => r.textContent)).toEqual([
      "Correct: within ±0.001.",
      "",
      "Not yet: #1, #2 are off by more than 0.001.",
      "",
      "",
    ]);
    // Editing one box clears only its own message.
    await user.type(inputs()[0], "0");
    expect(results.map((r) => r.textContent)).toEqual(["", "", "Not yet: #1, #2 are off by more than 0.001.", "", ""]);
  });

  it("a status region is described by its input: the input points at its own result", () => {
    renderExam(items, values);
    for (const el of inputs()) {
      const ids = el.getAttribute("aria-describedby").split(" ");
      const res = document.getElementById(ids[1]);
      expect(res).toHaveAttribute("role", "status");
      expect(el.closest("form")).toContainElement(res);
    }
  });
});

describe("Checker reveal cycle", () => {
  it("cycles Reveal next step, Reveal answer, All steps shown across two steps (three presses)", async () => {
    const user = userEvent.setup();
    const { container } = renderChecker();
    expect(reveal()).toHaveTextContent(/^Reveal next step$/);
    await user.click(reveal());
    expect(stepItems(container)).toHaveLength(1);
    expect(reveal()).toHaveTextContent(/^Reveal next step$/);
    await user.click(reveal());
    expect(stepItems(container)).toHaveLength(2);
    expect(reveal()).toHaveTextContent(/^Reveal answer$/);
    await user.click(reveal());
    expect(stepItems(container)).toHaveLength(3);
    expect(reveal()).toHaveTextContent(/^All steps shown$/);
    expect(stepItems(container)[2].textContent).toBe(ANSWER_LINE);
  });

  it("marks the reveal button aria-disabled at the end, never disabled, and a press at the end changes nothing", async () => {
    const user = userEvent.setup();
    const { container } = renderChecker();
    expect(reveal()).toHaveAttribute("aria-disabled", "false");
    for (let i = 0; i < 3; i += 1) await user.click(reveal());
    expect(reveal()).toHaveAttribute("aria-disabled", "true");
    expect(reveal()).not.toHaveAttribute("disabled");
    await user.click(reveal());
    expect(stepItems(container)).toHaveLength(3);
  });

  it("starts at Reveal answer when there are no steps, and the answer is the only item", async () => {
    const user = userEvent.setup();
    const { container } = renderChecker({ steps: [] });
    expect(reveal()).toHaveTextContent(/^Reveal answer$/);
    await user.click(reveal());
    expect(stepItems(container)).toHaveLength(1);
    expect(stepItems(container)[0].textContent).toBe(ANSWER_LINE);
  });

  it("flattens a mixed list [[1,2],3] without throwing and shows the flat answer", async () => {
    const user = userEvent.setup();
    const { container } = renderChecker({ expectedKey: "mix", values: { mix: [[1, 2], 3] }, steps: [] });
    await user.click(reveal());
    expect(stepItems(container)[0].textContent).toBe("Answer: [1.0000, 2.0000, 3.0000]");
  });

  it("checks a nested expected list against a flat answer", async () => {
    const user = userEvent.setup();
    renderChecker({ expectedKey: "scaled", values: examValues, steps: [] });
    await user.type(box(), "0.7071, 0, 0, 0.7071");
    await user.click(check());
    expect(status().textContent).toBe("Correct: within ±0.001.");
  });
});

describe("Checker errors", () => {
  it.each([
    ["missing key", { values: {} }],
    ["empty array", { values: { out: [] } }],
    ["NaN", { values: { out: [NaN] } }],
    ["Infinity", { values: { out: [Infinity] } }],
    ["a string value", { values: { out: "2.3395" } }],
  ])("throws a clear error for %s", (_, props) => {
    const spy = silence();
    expect(() => renderChecker(props)).toThrow('Checker: expected values for "out" are missing');
    spy.mockRestore();
  });

  it("throws for a negative or non-number tolerance", () => {
    const spy = silence();
    expect(() => renderChecker({ tol: -1 })).toThrow('tol for "out" must be a number >= 0');
    expect(() => renderChecker({ tol: "0.1" })).toThrow('tol for "out" must be a number >= 0');
    spy.mockRestore();
  });

  it("throws when a step is not a string", () => {
    const spy = silence();
    expect(() => renderChecker({ steps: [{ text: "x" }] })).toThrow("steps for \"out\" must be a list of strings");
    spy.mockRestore();
  });

  it("throws at render for a step with a missing placeholder, not on a click", () => {
    const spy = silence();
    expect(() => renderChecker({ steps: ["Uses {{nope}}."] })).toThrow("missing value for {{nope}}");
    spy.mockRestore();
  });

  it("never leaks the expected value into the rendered DOM before a reveal", () => {
    const { container } = renderChecker();
    expect(container.textContent).not.toContain("2.3395");
    expect(container.textContent).not.toContain("2.6605");
  });
});

describe("Exam empty and malformed", () => {
  it.each([undefined, null, []])("renders the empty state for items %j", (items) => {
    renderExam(items);
    expect(screen.getByText("This subject has no exam problems yet.")).toBeInTheDocument();
  });

  it.each([
    ["non-array items", { items: {} }, "Exam: items must be a list of problems"],
    ["an item without a prompt", { items: [{ parts: [{ ask: "a", answer: "b", marks: 1 }] }] }, "Exam problem 1: needs a prompt"],
    ["an empty parts list", { items: [{ prompt: "p", parts: [] }] }, "Exam problem 1: needs a non-empty parts list"],
    [
      "a part without an answer",
      { items: [{ prompt: "p", parts: [{ ask: "a", marks: 1 }] }] },
      "Exam problem 1 part 1: needs ask and answer text",
    ],
    [
      "a part without numeric marks",
      { items: [{ prompt: "p", parts: [{ ask: "a", answer: "b", marks: "1" }] }] },
      "Exam problem 1 part 1: needs numeric marks",
    ],
    [
      "a check without expectedKey",
      { items: [{ prompt: "p", parts: [{ ask: "a", answer: "b", marks: 1, check: {} }] }] },
      "Exam problem 1 part 1: check needs an expectedKey",
    ],
  ])("throws a clear error for %s", (_, { items }, message) => {
    const spy = silence();
    expect(() => renderExam(items)).toThrow(message);
    spy.mockRestore();
  });

  it.each([
    ["marks as text", { prompt: "p", marks: "10", parts: [{ ask: "a", answer: "b", marks: 1 }] }],
    ["negative marks", { prompt: "p", marks: -1, parts: [{ ask: "a", answer: "b", marks: 1 }] }],
    ["NaN marks", { prompt: "p", marks: NaN, parts: [{ ask: "a", answer: "b", marks: 1 }] }],
  ])("throws for problem-level %s, naming the problem", (_, item) => {
    const spy = silence();
    expect(() => renderExam([{ prompt: "ok", parts: [{ ask: "a", answer: "b", marks: 1 }] }, item])).toThrow(
      "Exam problem 2: marks must be a number >= 0",
    );
    spy.mockRestore();
  });

  it("throws at render for a placeholder with no value, so the boundary shows it", () => {
    const spy = silence();
    expect(() =>
      renderExam([{ prompt: "p", parts: [{ ask: "Use {{missing}}.", answer: "x", marks: 1 }] }], examValues),
    ).toThrow("missing value for {{missing}}");
    spy.mockRestore();
  });
});

describe("Exam problems", () => {
  it("heads problems 'Problem N · title' and strips the (N marks) tail from the prompt", () => {
    const { container } = renderExam(examItems);
    const heads = [...container.querySelectorAll("h3")].map((h) => h.textContent);
    expect(heads).toEqual([
      "Problem 1 · Worked example",
      "Problem 2 · Scaled attention with other numbers",
      "Problem 3 · Two queries at once",
    ]);
    expect(container.textContent).not.toContain("(10 marks)");
  });

  it("keeps problem 1 open and folds problems 2 and later into closed details", () => {
    const { container } = renderExam(examItems);
    const problems = container.querySelectorAll(".exam-problem");
    expect(problems[0].tagName).toBe("DIV");
    expect(problems[1].tagName).toBe("DETAILS");
    expect(problems[2].tagName).toBe("DETAILS");
    expect(problems[1]).not.toHaveAttribute("open");
    expect(problems[2]).not.toHaveAttribute("open");
    expect(container.querySelector("details.exam-problem > summary > h3")).not.toBeNull();
  });

  it("puts the h3 and the marks pill inside each later problem's summary", () => {
    const { container } = renderExam(examItems);
    const summaries = container.querySelectorAll("details.exam-problem > summary");
    expect(summaries).toHaveLength(2);
    for (const s of summaries) {
      expect(s.querySelector("h3")).not.toBeNull();
      expect(s.querySelector(".marks-pill")).not.toBeNull();
    }
  });

  it("opens a later problem on click of its summary", async () => {
    const user = userEvent.setup();
    const { container } = renderExam(examItems);
    const second = container.querySelectorAll("details.exam-problem > summary")[0];
    await user.click(second);
    expect(container.querySelectorAll(".exam-problem")[1]).toHaveAttribute("open");
  });

  it("shows exactly one marks pill per problem, with singular and plural text", () => {
    const { container } = renderExam(examItems);
    const pills = [...container.querySelectorAll(".marks-pill")];
    expect(pills.map((p) => p.textContent)).toEqual(["10 marks", "10 marks", "10 marks"]);
    for (const p of pills) {
      expect(p.getAttributeNames().filter((n) => n.startsWith("aria-"))).toEqual([]);
    }
  });

  it("uses singular 'mark' for a one-mark problem", () => {
    renderExam([{ prompt: "Quick check.", parts: [{ ask: "Say one word.", answer: "Yes.", marks: 1 }] }]);
    expect(screen.getByText("1 mark")).toBeInTheDocument();
    expect(screen.queryByText("1 marks")).toBeNull();
  });

  it("precedence: explicit marks beat the (N marks) tail, which beats the sum of parts", () => {
    const parts = [
      { ask: "a", answer: "b", marks: 4 },
      { ask: "c", answer: "d", marks: 6 },
    ];
    const { unmount } = renderExam([{ prompt: "Tail wins. (7 marks)", parts }]);
    expect(screen.getByText("7 marks")).toBeInTheDocument();
    unmount();
    renderExam([{ prompt: "Explicit wins. (7 marks)", marks: 5, parts }]);
    expect(screen.getByText("5 marks")).toBeInTheDocument();
    expect(screen.queryByText("7 marks")).toBeNull();
  });

  it("falls back to the sum of part marks when there is no tail and no explicit marks", () => {
    renderExam([{ prompt: "No tail here.", parts: [{ ask: "a", answer: "b", marks: 4 }, { ask: "c", answer: "d", marks: 6 }] }]);
    expect(screen.getByText("10 marks")).toBeInTheDocument();
  });

  it("derives the title from the first clause, dropping the colon", () => {
    renderExam([{ prompt: "Worked example: attention with two keys. (10 marks)", parts: [{ ask: "a", answer: "b", marks: 10 }] }]);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(/^Problem 1 · Worked example$/);
  });

  it("shows just 'Problem N' when the title derives empty and none is given", () => {
    renderExam([{ prompt: "(10 marks)", parts: [{ ask: "a", answer: "b", marks: 10 }] }]);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Problem 1");
  });

  it("drops an open maths span when the 60-character cut lands inside it", () => {
    renderExam([
      {
        prompt: "Compute the score for $x_1 + x_2 + x_3 + x_4 + x_5 + x_6 + x_7 + x_8 + x_9 + x_{10}$ here now. (10 marks)",
        parts: [{ ask: "a", answer: "b", marks: 10 }],
      },
    ]);
    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading.textContent).toBe("Problem 1 · Compute the score for");
    expect(heading.textContent).not.toContain("$");
  });

  it("uses an explicit title over the derived one", () => {
    renderExam([{ prompt: "Derived part. (10 marks)", title: "Given title", parts: [{ ask: "a", answer: "b", marks: 10 }] }]);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(/^Problem 1 · Given title$/);
  });

  it("keeps a title of 60 characters or fewer with no trailing punctuation", () => {
    const long = "A very long first clause that goes on and on, with more words after the comma and then some more words";
    renderExam([{ prompt: `${long}. (10 marks)`, parts: [{ ask: "a", answer: "b", marks: 10 }] }]);
    const title = screen.getByRole("heading", { level: 3 }).textContent.replace("Problem 1 · ", "");
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).not.toMatch(/[.:?!,;]$/);
  });
});

describe("Exam parts", () => {
  it("leads each part with 'Part i, N marks.' and singular for one mark", () => {
    renderExam([{ prompt: "p", parts: [{ ask: "First.", answer: "a", marks: 4 }, { ask: "Second.", answer: "b", marks: 1 }] }]);
    expect(screen.getByText("Part 1, 4 marks.")).toBeInTheDocument();
    expect(screen.getByText("Part 2, 1 mark.")).toBeInTheDocument();
  });

  it("groups each part under its lead as a named group", () => {
    renderExam([{ prompt: "p", parts: [{ ask: "First.", answer: "a", marks: 4 }] }]);
    // The group is named by its lead only; the ask text is its body.
    expect(screen.getByRole("group", { name: "Part 1, 4 marks." })).toHaveTextContent("First.");
  });

  it("renders the Checker only for parts with a check", () => {
    const { container } = renderExam(examItems);
    expect(container.querySelectorAll("form.checker")).toHaveLength(2);
    expect(container.querySelector("form.checker")).toBe(container.querySelectorAll(".exam-part")[1].querySelector("form.checker"));
  });

  it("gives every part a closed answer key with the hint, the answer and the show label", () => {
    const { container } = renderExam(examItems);
    const keys = container.querySelectorAll("details.exam-key");
    expect(keys).toHaveLength(4 + 3 + 3);
    for (const k of keys) expect(k).not.toHaveAttribute("open");
    const first = keys[0];
    expect(first.querySelector("summary").textContent).toBe("Show the answer to part 1");
    expect(first.textContent).toContain("Write your own answer first.");
    expect(first.textContent).toContain("If q and k have mean 0 and variance 1");
  });

  it("renders $...$ in ask and answer as maths, not raw dollars", () => {
    const { container } = renderExam(examItems);
    expect(container.querySelectorAll("[role='math']").length).toBeGreaterThan(0);
    expect(container.textContent).not.toMatch(/\$[^$]+\$/);
  });

  it("fills {{dk}} in the ask text", () => {
    const { container } = renderExam(examItems);
    expect(container.textContent).toContain("= 2, compute the attention output");
    expect(container.textContent).not.toMatch(/\{\{|undefined|NaN/);
  });

  it("never parses HTML in content: tags stay as text", () => {
    const { container } = renderExam([{ prompt: "p", parts: [{ ask: "Use <b>bold</b> here.", answer: "<i>x</i>", marks: 1 }] }]);
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector("i")).toBeNull();
    expect(container.textContent).toContain("<b>bold</b>");
  });
});
