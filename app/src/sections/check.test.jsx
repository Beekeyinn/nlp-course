import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { computeAccessibleName } from "dom-accessibility-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkCompute, checkQuestions, checkValues } from "../test/fixtures/check.js";
import { SectionBoundary } from "../subject/SectionBoundary.jsx";
import { Check } from "./Check.jsx";

// Right options per question, 0-based: Q1 C, Q2 A, Q3 (compute) C, Q4 C, Q5 B.
const ANSWER = [2, 0, 2, 2, 1];
// Plain-text fragment of each Q1 why (KaTeX adds MathML text to textContent, so whole-string equality is not usable).
const WHY_FRAGMENT = ["Projection makes Q, K and V", "Softmax runs after", "keeps the dot products", "The weighted sum comes last"];
const HINT_TEXT = "Question 1: choose an option first.";

function renderCheck(props = {}) {
  const onComplete = vi.fn();
  const onReset = vi.fn();
  const utils = render(
    <Check
      questions={checkQuestions}
      values={checkValues}
      compute={checkCompute}
      onComplete={onComplete}
      onReset={onReset}
      {...props}
    />,
  );
  return { ...utils, onComplete, onReset };
}

// Fieldsets are the question groups, found by their legend.
const group = (n) => screen.getByRole("group", { name: `Question ${n} of 5` });
const radios = (n) => within(group(n)).getAllByRole("radio");
const checkButton = (n) => within(group(n)).queryByRole("button", { name: "Check answer" });
// The verdict paragraph: "Correct. ..." or "Not correct. ..." followed by "Your answer: option X."
const verdict = (n) => within(group(n)).queryByText(/^(Correct|Not correct)\. Your answer: option [A-D]\./);
const verdictEl = (n) => group(n).querySelector(".check-verdict");
// The polite announcer comes before the summary status in the DOM.
const announcer = () => screen.getAllByRole("status")[0];
const pick = async (user, n, j) => user.click(radios(n)[j]);
const activate = async (user, n) => user.click(checkButton(n));

// CSS source checks: read the files as text, comments removed, rules split by selector list.
// Paths from the repo root (yarn runs vitest there); import.meta.url is not a file URL under jsdom.
const CHECK_CSS = readFileSync(join(process.cwd(), "app/src/sections/check.css"), "utf8");
const SUBJECT_CSS = readFileSync(join(process.cwd(), "app/src/subject/subject.css"), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
// Declaration bodies of every rule whose selector list names exactly `sel`.
function bodiesFor(css, sel) {
  const out = [];
  for (const m of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(",").map((s) => s.trim()).includes(sel)) out.push(m[2]);
  }
  return out;
}

// Lets a pending MutationObserver delivery and React effects settle.
const flush = () => act(async () => {});

let errorSpy;
beforeEach(() => {
  // Pass-through: React warnings stay visible in the run output.
  errorSpy = vi.spyOn(console, "error");
});
afterEach(() => {
  try {
    // Happy-path tests must log nothing. Boundary tests clear their own calls below.
    expect(errorSpy).not.toHaveBeenCalled();
  } finally {
    errorSpy.mockRestore();
  }
});

describe("Check structure", () => {
  it("renders five fieldsets in order, each with a legend and four radio options, and no heading of its own", () => {
    const { container } = renderCheck();
    const groups = screen.getAllByRole("group");
    expect(groups.map((g) => g.querySelector("legend").textContent)).toEqual([
      "Question 1 of 5",
      "Question 2 of 5",
      "Question 3 of 5",
      "Question 4 of 5",
      "Question 5 of 5",
    ]);
    for (const g of groups) expect(within(g).getAllByRole("radio")).toHaveLength(4);
    expect(container.querySelector("h1, h2, h3")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("gives every question a Check answer button that is aria-disabled and not disabled", () => {
    renderCheck();
    for (let n = 1; n <= 5; n += 1) {
      const btn = checkButton(n);
      expect(btn).toHaveAttribute("aria-disabled", "true");
      expect(btn).not.toHaveAttribute("disabled");
    }
    expect(screen.getAllByRole("button", { name: "Check answer" })).toHaveLength(5);
  });

  it("labels the options A to D in each group", () => {
    renderCheck();
    for (let n = 1; n <= 5; n += 1) {
      const letters = within(group(n))
        .getAllByRole("radio")
        .map((r) => r.closest("label").querySelector(".check-letter").textContent);
      expect(letters).toEqual(["A", "B", "C", "D"]);
    }
  });

  it("each option's accessible name breaks after the letter: \"A. text\", not \"Atext\"", () => {
    renderCheck();
    const names = radios(1).map((r) => computeAccessibleName(r));
    ["A", "B", "C", "D"].forEach((L, j) => expect(names[j].startsWith(`${L}. `)).toBe(true));
    for (const r of radios(3)) expect(computeAccessibleName(r)).toMatch(/^[A-D]\. \S/);
    for (const r of radios(1)) expect(computeAccessibleName(r)).not.toMatch(/^[A-D] \./);
  });

  it("the hidden letter node is one text node (\"D.\"): two nodes make Chrome read \"D .\"", () => {
    renderCheck();
    radios(1).forEach((r, j) => {
      const brk = r.closest(".check-opt").querySelector(":scope > [hidden]");
      expect(brk.childNodes).toHaveLength(1);
      expect(brk.firstChild.nodeType).toBe(Node.TEXT_NODE);
      expect(brk.firstChild.nodeValue).toBe(`${"ABCD"[j]}.`);
    });
  });

  it("the spoken break adds no visible text: it sits outside the label and is hidden", () => {
    renderCheck();
    const opt = radios(1)[0].closest(".check-opt");
    const label = opt.querySelector("label");
    expect(label.textContent).toMatch(/^A\S/);
    expect(label.querySelector("[hidden]")).toBeNull();
    const brk = opt.querySelector(":scope > [hidden]");
    expect(brk).not.toBeNull();
    expect(brk.textContent).toBe("A.");
  });

  it("fills placeholders in the question, options and why text, with no leftover braces or undefined or NaN", () => {
    const { container } = renderCheck();
    expect(group(1).textContent).toContain("key size is 2?");
    expect(group(4).textContent).toContain("one per dimension.");
    expect(group(4).textContent).toMatch(/With .* = 2, one query/);
    expect(group(4).textContent).toContain("2 scores, one per dimension.");
    expect(container.textContent).not.toMatch(/\{\{|undefined|NaN/);
  });

  it("marks only the compute question with the Compute it tag and shows its inputs in a strip", () => {
    const { container } = renderCheck();
    const tags = container.querySelectorAll(".check-tag");
    expect(tags).toHaveLength(1);
    expect(tags[0].textContent).toBe("Compute it");
    expect(group(3)).toContainElement(tags[0]);

    const strip = group(3).querySelector(".check-input");
    expect(strip).not.toBeNull();
    expect([...strip.querySelectorAll("span")].map((s) => s.textContent)).toEqual(["s1 = 2", "s2 = 1", "dk = 2"]);
    expect(group(3).textContent).toMatch(/The scores are 2 and 1 with .* = 2\. What is the weight of token 1/);
  });

  it("shows the compute options from compute.options at four decimals, not the question's own strings", () => {
    renderCheck({
      questions: checkQuestions.map((q, i) => (i === 2 ? { ...q, options: ["9", "8", "7", "6"] } : q)),
    });
    expect(radios(3).map((r) => r.closest("label").textContent.replace(/^[A-D]/, ""))).toEqual([
      "0.7311",
      "0.6225",
      "0.6698",
      "0.5000",
    ]);
  });

  it("renders the empty state for absent or empty questions without crashing", () => {
    const { unmount } = render(<Check values={checkValues} />);
    expect(screen.getByText("This subject has no Check questions yet.")).toBeInTheDocument();
    unmount();
    render(<Check questions={[]} values={checkValues} />);
    expect(screen.getByText("This subject has no Check questions yet.")).toBeInTheDocument();
    expect(screen.queryByRole("group")).toBeNull();
  });
});

describe("compute display", () => {
  // Compute question Q3 with a custom compute block; the other four questions are unchanged.
  const withCompute = (compute) => renderCheck({ compute });
  const optionTexts = (n) => radios(n).map((r) => r.closest("label").textContent.replace(/^[A-D]/, ""));
  const stripTexts = () => [...group(3).querySelector(".check-input").querySelectorAll("span")].map((s) => s.textContent);

  it("renders a tiny-negative option as 0.0000 and a negative zero as 0, never -0.0000, and keeps -0.5000", () => {
    const { container } = withCompute({ input: { s1: 2, s2: 1, dk: 2 }, options: [-0.00001, -0.5, -0, 2] });
    expect(optionTexts(3)).toEqual(["0.0000", "-0.5000", "0", "2"]);
    expect(container.textContent).not.toContain("-0.0000");
  });

  it("shows a compute input of -0 as 0 in the strip", () => {
    withCompute({ input: { s1: -0, s2: 1, dk: 2 }, options: [0.1, 0.2, 0.3, 0.4] });
    expect(stripTexts()).toEqual(["s1 = 0", "s2 = 1", "dk = 2"]);
  });

  it("formats each option on its own: whole numbers plain, others at four decimals (R69)", () => {
    withCompute({ input: { s1: 2, s2: 1, dk: 2 }, options: [2, -1.5, 0.5, -2] });
    expect(optionTexts(3)).toEqual(["2", "-1.5000", "0.5000", "-2"]);
  });

  it("prints whole numbers plain when all four compute options are whole numbers (51, not 51.0000)", () => {
    withCompute({ input: { s1: 2, s2: 1, dk: 2 }, options: [47, 51, 52, -0] });
    expect(optionTexts(3)).toEqual(["47", "51", "52", "0"]);
  });

  it("a mixed set prints 4, 64 beside 0.0156 and 4.6667, never 4.0000 or 64.0000", () => {
    const { container } = withCompute({ input: { s1: 2, s2: 1, dk: 2 }, options: [0.015625, 4, 4.6667, 64] });
    expect(optionTexts(3)).toEqual(["0.0156", "4", "4.6667", "64"]);
    expect(container.textContent).not.toMatch(/4\.0000|64\.0000/);
  });

  it("a whole number that float noise leaves off by 1e-12 prints at four decimals, not as an integer", () => {
    withCompute({ input: { s1: 2, s2: 1, dk: 2 }, options: [7.999999999999998, 1, 2, 3] });
    expect(optionTexts(3)).toEqual(["8.0000", "1", "2", "3"]);
  });

  it("shows input values of every kind through show(): numbers, zero, negatives, strings, lists and nested lists", () => {
    withCompute({
      input: { s1: 2, s2: 1, dk: 2, v: [1, 2], w: [[1, 2], [3, 4]], z: 0, n: -1.5, t: "text" },
      options: [0.1, 0.2, 0.3, 0.4],
    });
    expect(stripTexts()).toEqual([
      "s1 = 2",
      "s2 = 1",
      "dk = 2",
      "v = [1, 2]",
      "w = [[1, 2], [3, 4]]",
      "z = 0",
      "n = -1.5",
      "t = text",
    ]);
  });
});

describe("compute strip labels and brackets", () => {
  // The question text reads input.s1, s2 and dk, so every case keeps them and the extras follow.
  const BASE = { s1: 2, s2: 1, dk: 2 };
  const withCompute = (extra, labels) =>
    renderCheck({ compute: { input: { ...BASE, ...extra }, ...(labels ? { labels } : {}), options: [0.1, 0.2, 0.3, 0.4] } });
  const stripTexts = () => [...group(3).querySelector(".check-input").querySelectorAll("span")].map((s) => s.textContent);
  const extras = () => stripTexts().slice(3);

  it("brackets a flat list and a nested list, in the order given", () => {
    withCompute({ p: [2, 0], k: [[1, 0], [0, 1]], e: [] });
    expect(extras()).toEqual(["p = [2, 0]", "k = [[1, 0], [0, 1]]", "e = []"]);
  });

  it("prints Label = value for keys with an authored label", () => {
    withCompute({ whh: 0.5, wxh: 2 }, { whh: "recurrent weight", wxh: "input weight" });
    expect(extras()).toEqual(["recurrent weight = 0.5", "input weight = 2"]);
  });

  it("falls back to a humanized key for keys without a label, keeping trailing digits", () => {
    withCompute({ blockedKey: 3, nSrc: 3, hPrev: 0.4, top2: 1, docsWithTerm: 2, q_len: 5 }, { dk: "key size" });
    expect(stripTexts()).toEqual([
      "s1 = 2",
      "s2 = 1",
      "key size = 2",
      "blocked key = 3",
      "n src = 3",
      "h prev = 0.4",
      "top2 = 1",
      "docs with term = 2",
      "q len = 5",
    ]);
  });

  it("mixes labelled and unlabelled keys in input order and never shows a raw camelCase key", () => {
    const { container } = withCompute({ scores: [8, 2, 6], blockedKey: 3 }, { scores: "attention scores" });
    expect(extras()).toEqual(["attention scores = [8, 2, 6]", "blocked key = 3"]);
    expect(container.textContent).not.toContain("blockedKey");
  });

  it.each([
    ["labels is not an object", "scores", "compute.labels must be an object"],
    ["labels is an array", ["x"], "compute.labels must be an object"],
    ["a label key not in input", { nope: "x" }, 'compute.labels key "nope" is not in compute.input'],
    ["an empty label", { s1: "  " }, 'compute.labels "s1" must be a non-empty string'],
    ["a non-string label", { s1: 3 }, 'compute.labels "s1" must be a non-empty string'],
    ["a label with TeX", { s1: "score $s_1$" }, 'compute.labels "s1" must be plain words, no maths or TeX'],
  ])("throws a clear error when %s", (_, labels, message) => {
    errorSpy.mockImplementation(() => {});
    render(
      <SectionBoundary id="t">
        <Check questions={checkQuestions} values={checkValues} compute={{ ...checkCompute, labels }} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    errorSpy.mockClear();
  });
});

describe("malformed content reaches the section boundary", () => {
  // The boundary logs each caught error through console.error by design: silence only this group.
  beforeEach(() => {
    errorSpy.mockImplementation(() => {});
  });
  afterEach(() => {
    errorSpy.mockClear();
  });

  const broken = (edit) => checkQuestions.map((q, i) => (i === 0 ? { ...q, ...edit } : q));
  const cases = [
    ["three options", { options: ["a", "b", "c"] }, "Check question 1 needs exactly 4 options"],
    ["three why entries", { why: ["a", "b", "c"] }, "Check question 1 needs exactly 4 why entries"],
    ["answer out of range", { answer: 4 }, "Check question 1 answer must be 0, 1, 2 or 3"],
    ["placeholder with no value", { q: "Size {{missing}} here" }, "missing value for {{missing}}"],
  ];

  it.each(cases)("throws a clear error for %s", (_, edit, message) => {
    render(
      <SectionBoundary id="t">
        <Check questions={broken(edit)} values={checkValues} compute={checkCompute} />
      </SectionBoundary>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    expect(alert).toHaveTextContent(message);
  });

  it("throws when a placeholder value is not finite", () => {
    render(
      <SectionBoundary id="t">
        <Check questions={checkQuestions} values={{ ...checkValues, d: Number.NaN }} compute={checkCompute} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("missing value for {{d}}");
  });

  it("throws when a compute input value is not a finite number, text or list", () => {
    render(
      <SectionBoundary id="t">
        <Check questions={checkQuestions} values={checkValues} compute={{ ...checkCompute, input: { s1: 2, s2: 1, dk: 2, bad: Number.NaN } }} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent('Check compute input "bad" is not a finite number, text or list');
  });

  it("throws when the compute question has no compute data", () => {
    render(
      <SectionBoundary id="t">
        <Check questions={checkQuestions} values={checkValues} compute={null} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("is the compute question but the subject gave no compute data");
  });

  it("throws when compute.options is not four numbers or holds a non-finite value", () => {
    const { unmount } = render(
      <SectionBoundary id="t">
        <Check questions={checkQuestions} values={checkValues} compute={{ ...checkCompute, options: [1, 2, 3] }} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("compute data needs an input object and 4 options");
    unmount();
    render(
      <SectionBoundary id="t">
        <Check questions={checkQuestions} values={checkValues} compute={{ ...checkCompute, options: [1, 2, 3, Number.NaN] }} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("compute option is not a finite number");
  });
});

describe("selecting only selects", () => {
  it("a radio click selects without locking: no disabled group, no verdict, no why, empty announcer", async () => {
    const user = userEvent.setup();
    const { onComplete } = renderCheck();
    await pick(user, 1, 1);
    expect(radios(1)[1]).toBeChecked();
    expect(group(1)).not.toBeDisabled();
    expect(verdict(1)).toBeNull();
    expect(within(group(1)).queryByText("Correct")).toBeNull();
    expect(within(group(1)).queryByText("Not correct")).toBeNull();
    expect(announcer()).toHaveTextContent(/^$/);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("the selection can be changed until Check answer is pressed", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 2, 0);
    await pick(user, 2, 3);
    expect(radios(2)[3]).toBeChecked();
    expect(radios(2)[0]).not.toBeChecked();
    expect(group(2)).not.toBeDisabled();
  });

  it("activates with the final selection after a change", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 0);
    await pick(user, 1, 2);
    await activate(user, 1);
    expect(verdictEl(1).textContent).toBe("Correct. Your answer: option C.");
  });

  it("drops aria-disabled from Check answer once an option is selected, and pressing it then locks", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 1);
    expect(checkButton(1)).not.toHaveAttribute("aria-disabled");
    await activate(user, 1);
    expect(group(1)).toBeDisabled();
  });

  it("Check answer locks the question: fieldset disabled, chosen radio kept checked, group's button gone", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 1);
    await activate(user, 1);
    expect(group(1)).toBeDisabled();
    expect(radios(1)[1]).toBeChecked();
    radios(1).forEach((r) => expect(r).toBeDisabled());
    expect(checkButton(1)).toBeNull();
  });

  it("moves focus to the verdict on lock so focus is not lost when the fieldset disables", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 1);
    await activate(user, 1);
    const v = verdict(1);
    expect(v).toHaveAttribute("tabindex", "-1");
    expect(v).toHaveFocus();
  });

  it("after locking, each option shows its own why, with a tick and Correct on the right one and a cross and Not correct on a wrong pick", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 1);
    await activate(user, 1);
    const opts = [...group(1).querySelectorAll(".check-opt")];
    expect(opts).toHaveLength(4);
    opts.forEach((opt, j) => {
      expect(opt.querySelector(".check-why-text")).not.toBeNull();
      expect(opt.querySelector(".check-why-text").textContent).toContain(WHY_FRAGMENT[j]);
    });
    // Right option: tick glyph and word.
    expect(opts[2].dataset.mark).toBe("ok");
    expect(opts[2].querySelector(".check-glyph").textContent).toBe("✓");
    expect(opts[2].querySelector(".check-word").textContent).toBe("Correct");
    // Wrong pick: cross glyph and word.
    expect(opts[1].dataset.mark).toBe("bad");
    expect(opts[1].querySelector(".check-glyph").textContent).toBe("✗");
    expect(opts[1].querySelector(".check-word").textContent).toBe("Not correct");
    // Others: explanation only.
    for (const j of [0, 3]) {
      expect(opts[j].hasAttribute("data-mark")).toBe(false);
      expect(opts[j].querySelector(".check-mark")).toBeNull();
    }
  });

  it("links each radio to its own why text once locked (aria-describedby)", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 0);
    await activate(user, 1);
    radios(1).forEach((r, j) => {
      const why = document.getElementById(r.getAttribute("aria-describedby"));
      expect(why).toHaveTextContent(WHY_FRAGMENT[j]);
    });
  });

  it("announces a right answer and a wrong answer, naming the right letter for a wrong one", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 2);
    await activate(user, 1);
    expect(announcer().textContent).toBe("Question 1: correct.");

    await pick(user, 2, 2);
    await activate(user, 2);
    expect(announcer().textContent).toBe("Question 2: not correct. The correct answer is option A.");
  });

  it("a locked question ignores further clicks on its radios", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 1);
    await activate(user, 1);
    await user.click(radios(1)[2]);
    expect(radios(1)[1]).toBeChecked();
    expect(radios(1)[2]).not.toBeChecked();
    expect(announcer()).toHaveTextContent(/^Question 1: not correct\./);
  });

  it("with nothing selected, Check answer does nothing but show the hint, keeps focus on the button and does not lock", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.click(checkButton(1));
    const btn = checkButton(1);
    expect(group(1)).not.toBeDisabled();
    expect(verdict(1)).toBeNull();
    expect(btn).toHaveFocus();
    const hint = screen.getByText("Choose an option first.");
    expect(btn).toHaveAttribute("aria-describedby", hint.id);
    expect(announcer()).toHaveTextContent("Question 1: choose an option first.");
  });

  it("the hint clears when an option is selected and when the question locks", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.click(checkButton(1));
    expect(screen.getByText("Choose an option first.")).toBeInTheDocument();
    await pick(user, 1, 0);
    expect(screen.queryByText("Choose an option first.")).toBeNull();
    await activate(user, 1);
    expect(screen.queryByText("Choose an option first.")).toBeNull();
  });
});

describe("verdict, tags and announcements", () => {
  it("a right pick reads exactly 'Correct. Your answer: option C.' and takes focus", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 2);
    await activate(user, 1);
    expect(verdictEl(1)).toHaveFocus();
    expect(verdictEl(1).textContent).toBe("Correct. Your answer: option C.");
  });

  it("a wrong pick reads exactly 'Not correct. Your answer: option B. Correct answer: option C.'", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 1);
    await activate(user, 1);
    expect(verdictEl(1)).toHaveFocus();
    expect(verdictEl(1).textContent).toBe("Not correct. Your answer: option B. Correct answer: option C.");
  });

  it("a wrong pick on Question 2 names the picked letter C and the correct letter A", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 2, 2);
    await activate(user, 2);
    expect(verdictEl(2).textContent).toBe("Not correct. Your answer: option C. Correct answer: option A.");
  });

  it("a right pick puts one 'Your answer' tag inside the picked option, marked ok", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 2);
    await activate(user, 1);
    const tags = group(1).querySelectorAll(".check-picked");
    expect(tags).toHaveLength(1);
    expect(tags[0].textContent).toBe("Your answer");
    expect(tags[0].closest(".check-opt").dataset.mark).toBe("ok");
    expect(within(group(1)).getAllByText("Your answer", { exact: true })).toHaveLength(1);
  });

  it("a wrong pick puts the tag on the picked option (bad) and none on the correct option (ok)", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 2, 2);
    await activate(user, 2);
    const opts = [...group(2).querySelectorAll(".check-opt")];
    expect(opts[0].dataset.mark).toBe("ok");
    expect(opts[0].querySelector(".check-picked")).toBeNull();
    expect(opts[2].dataset.mark).toBe("bad");
    expect(opts[2].querySelector(".check-picked").textContent).toBe("Your answer");
    expect(within(group(2)).getAllByText("Your answer", { exact: true })).toHaveLength(1);
  });

  it("shows the Your answer tag only on locked questions", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 3, 0);
    expect(group(3).querySelectorAll(".check-picked")).toHaveLength(0);
    await pick(user, 1, 2);
    await activate(user, 1);
    expect(screen.getAllByText("Your answer", { exact: true })).toHaveLength(1);
    expect(within(group(3)).queryByText("Your answer", { exact: true })).toBeNull();
  });

  it("the sr-only status keeps the right-answer and wrong-answer wording exactly", async () => {
    const user = userEvent.setup();
    renderCheck();
    await pick(user, 1, 2);
    await activate(user, 1);
    expect(announcer().textContent).toBe("Question 1: correct.");
    await pick(user, 2, 0);
    await activate(user, 2);
    expect(announcer().textContent).toBe("Question 2: correct.");
    await pick(user, 3, 1);
    await activate(user, 3);
    expect(announcer().textContent).toBe("Question 3: not correct. The correct answer is option C.");
  });
});

describe("hint re-announce", () => {
  it("re-announces the hint on a repeat press: the status is emptied, then set again", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.click(checkButton(1));
    await flush();
    const status = announcer();
    expect(status.textContent).toBe(HINT_TEXT);

    const seen = [];
    const observer = new MutationObserver((records) => seen.push(...records));
    observer.observe(status, { childList: true, characterData: true, subtree: true });
    await user.click(checkButton(1));
    await flush();
    const records = [...seen, ...observer.takeRecords()];
    observer.disconnect();

    // Each mutation as the status text it left behind: a childList record with no added nodes is the emptied state.
    const states = records.map((r) => (r.type === "characterData" ? r.target.data : [...r.addedNodes].map((n) => n.textContent).join("")));
    const emptied = states.indexOf("");
    expect(emptied).toBeGreaterThanOrEqual(0);
    const reset = states.indexOf(HINT_TEXT, emptied + 1);
    expect(reset).toBeGreaterThan(emptied);
    expect(status.textContent).toBe(HINT_TEXT);
  });

  it("selecting an option removes the hint paragraph but does not clear the status", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.click(checkButton(1));
    expect(group(1).querySelector(".check-hint")).not.toBeNull();
    await pick(user, 1, 0);
    expect(group(1).querySelector(".check-hint")).toBeNull();
    expect(announcer().textContent).toBe(HINT_TEXT);
  });
});

describe("summary and Start again", () => {
  it("shows the summary and Start again only after all five are locked, and reports onComplete once with the right count", async () => {
    const user = userEvent.setup();
    const { onComplete } = renderCheck();
    // Picks: Q1 right, Q2 wrong, Q3 right, Q4 wrong, Q5 right.
    const picks = [2, 1, 2, 0, 1];
    for (let n = 1; n <= 4; n += 1) {
      await pick(user, n, picks[n - 1]);
      await activate(user, n);
    }
    expect(screen.queryByText(/of 5 correct/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Start again" })).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();

    await pick(user, 5, picks[4]);
    await activate(user, 5);
    const score = screen.getByText("3 of 5 correct");
    expect(score).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Start again" })).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(3, 5);
  });

  it("Start again clears every selection and lock, restores five Check answer buttons, focuses Question 1 and reports onReset once", async () => {
    const user = userEvent.setup();
    const { onReset } = renderCheck();
    for (let n = 1; n <= 5; n += 1) {
      await pick(user, n, ANSWER[n - 1]);
      await activate(user, n);
    }
    await user.click(screen.getByRole("button", { name: "Start again" }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/of 5 correct/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Start again" })).toBeNull();
    for (let n = 1; n <= 5; n += 1) {
      expect(group(n)).not.toBeDisabled();
      expect(radios(n).some((r) => r.checked)).toBe(false);
      expect(checkButton(n)).toHaveAttribute("aria-disabled", "true");
    }
    expect(group(1)).toHaveFocus();
  });

  it("after Start again the questions can be answered again and the summary counts only the new round", async () => {
    const user = userEvent.setup();
    renderCheck();
    for (let n = 1; n <= 5; n += 1) {
      await pick(user, n, ANSWER[n - 1]);
      await activate(user, n);
    }
    await user.click(screen.getByRole("button", { name: "Start again" }));
    for (let n = 1; n <= 5; n += 1) {
      await pick(user, n, (ANSWER[n - 1] + 1) % 4);
      await activate(user, n);
    }
    expect(screen.getByText("0 of 5 correct")).toBeInTheDocument();
  });

  it("selecting all five but locking four shows no summary; locking the fifth gives the exact count once", async () => {
    const user = userEvent.setup();
    const { onComplete } = renderCheck();
    for (let n = 1; n <= 5; n += 1) await pick(user, n, ANSWER[n - 1]);
    for (let n = 1; n <= 4; n += 1) await activate(user, n);
    expect(screen.queryByText(/of 5 correct/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Start again" })).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();
    await activate(user, 5);
    expect(screen.getByText("5 of 5 correct").textContent).toBe("5 of 5 correct");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(5, 5);
  });

  it("a change in the number of questions clears selections, locks, hint and status, and the summary uses the new length", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const { rerender } = render(
      <Check questions={checkQuestions} values={checkValues} compute={checkCompute} onComplete={onComplete} />,
    );
    await pick(user, 1, 1);
    await activate(user, 1);
    await pick(user, 2, 0);
    await user.click(checkButton(3));
    expect(announcer().textContent).not.toBe("");

    // Groups are found by position: the legend text changes with the new total.
    const nth = (n) => screen.getAllByRole("group")[n - 1];
    const pickAt = async (n, j) => user.click(within(nth(n)).getAllByRole("radio")[j]);
    const activateAt = async (n) => user.click(within(nth(n)).getByRole("button", { name: "Check answer" }));

    rerender(<Check questions={checkQuestions.slice(0, 4)} values={checkValues} compute={checkCompute} onComplete={onComplete} />);
    expect(screen.getAllByRole("group")).toHaveLength(4);
    expect(screen.getByRole("group", { name: "Question 1 of 4" })).toBeInTheDocument();
    expect(screen.queryByText("Choose an option first.")).toBeNull();
    expect(screen.queryByText(/^(Correct|Not correct)\. Your answer/)).toBeNull();
    expect(announcer().textContent).toBe("");
    for (let n = 1; n <= 4; n += 1) {
      expect(within(nth(n)).getAllByRole("radio").some((r) => r.checked)).toBe(false);
      expect(nth(n)).not.toBeDisabled();
    }

    for (let n = 1; n <= 4; n += 1) {
      await pickAt(n, ANSWER[n - 1]);
      await activateAt(n);
    }
    expect(screen.getByText("4 of 4 correct")).toBeInTheDocument();
    expect(onComplete).toHaveBeenLastCalledWith(4, 4);

    rerender(
      <Check questions={[...checkQuestions, checkQuestions[0]]} values={checkValues} compute={checkCompute} onComplete={onComplete} />,
    );
    expect(screen.getAllByRole("group")).toHaveLength(6);
    expect(screen.queryByText(/of \d correct/)).toBeNull();
    for (let n = 1; n <= 6; n += 1) {
      await pickAt(n, ANSWER[(n - 1) % 5]);
      await activateAt(n);
    }
    expect(screen.getByText("6 of 6 correct")).toBeInTheDocument();
    expect(onComplete).toHaveBeenLastCalledWith(6, 6);
  });
});

describe("keyboard", () => {
  it("Tab enters the group on its first radio without selecting anything", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.tab();
    expect(radios(1)[0]).toHaveFocus();
    expect(radios(1)[0]).not.toBeChecked();
    expect(group(1)).not.toBeDisabled();
  });

  it("ArrowDown and ArrowUp select without locking", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(radios(1)[1]).toHaveFocus();
    expect(radios(1)[1]).toBeChecked();
    await user.keyboard("{ArrowDown}");
    expect(radios(1)[2]).toBeChecked();
    await user.keyboard("{ArrowUp}");
    expect(radios(1)[1]).toBeChecked();
    expect(group(1)).not.toBeDisabled();
    expect(verdict(1)).toBeNull();
  });

  it("Space selects the focused radio without locking", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(radios(1)[3]).toHaveFocus();
    await user.keyboard(" ");
    expect(radios(1)[3]).toBeChecked();
    expect(group(1)).not.toBeDisabled();
  });

  it("Tab from the selected radio reaches Check answer, Enter locks, and focus lands on the verdict", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.tab();
    expect(checkButton(1)).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(group(1)).toBeDisabled();
    expect(verdictEl(1)).toHaveFocus();
  });

  it("Space on a focused Check answer also locks", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.tab();
    await user.keyboard(" ");
    expect(group(1)).toBeDisabled();
    expect(verdictEl(1)).toHaveFocus();
  });

  it("Enter on Check answer before any selection does not lock", async () => {
    const user = userEvent.setup();
    renderCheck();
    checkButton(1).focus();
    await user.keyboard("{Enter}");
    expect(group(1)).not.toBeDisabled();
    expect(screen.getByText("Choose an option first.")).toBeInTheDocument();
  });

  it("the group is one tab stop: Shift+Tab from the button returns to the checked radio, not the first", async () => {
    const user = userEvent.setup();
    renderCheck();
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.tab();
    expect(checkButton(1)).toHaveFocus();
    await user.tab({ shift: true });
    expect(radios(1)[2]).toHaveFocus();
  });
});

describe("stylesheet guards", () => {
  it("text, verdict and why-text rules set no margin (spacing comes from the group's sibling rule)", () => {
    for (const sel of [".check-text", ".check-verdict", ".check-why-text"]) {
      for (const body of bodiesFor(CHECK_CSS, sel)) expect(body, sel).not.toMatch(/margin/);
    }
    // .check-verdict has its own rule, so the guard is not vacuous.
    expect(bodiesFor(CHECK_CSS, ".check-verdict")).toHaveLength(1);
  });

  it("has no outline: none and no focus-override rule on the question or verdict", () => {
    expect(stripComments(CHECK_CSS)).not.toMatch(/outline\s*:\s*none/);
    expect(stripComments(CHECK_CSS)).not.toMatch(/\.check-q:focus|\.check-verdict:focus/);
  });

  it("the quiz error border uses the ink token, not the bad colour", () => {
    const [body] = bodiesFor(CHECK_CSS, ".quiz-error");
    expect(body).toContain("var(--ink-muted)");
    expect(body).not.toContain("--c-bad");
  });

  it("the subject section error border uses the ink token, not the bad colour", () => {
    const [body] = bodiesFor(SUBJECT_CSS, ".section-error");
    expect(body).toContain("var(--ink-muted)");
    expect(body).not.toContain("--c-bad");
  });

  it("3px appears only on the two data-mark border rules and the commented line that explains it", () => {
    const lines = CHECK_CSS.split("\n").filter((l) => l.includes("3px"));
    expect(lines).toHaveLength(3);
    expect(lines.filter((l) => l.includes("3px: no border-width token exists"))).toHaveLength(1);
    expect(lines.filter((l) => l.includes('.check-opt[data-mark="ok"]'))).toHaveLength(1);
    expect(lines.filter((l) => l.includes('.check-opt[data-mark="bad"]'))).toHaveLength(1);
  });
});
