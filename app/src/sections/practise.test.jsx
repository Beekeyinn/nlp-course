import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { examValues, practiseTrainer } from "../test/fixtures/exam.js";
import { Practise } from "./Practise.jsx";

// Practise (app/src/sections/Practise.jsx). Fake timers throughout; fixture in app/src/test/fixtures/exam.js.
const ANSWER_SNIPPET = "Attention gives each token a weighted blend";
const HOLD = "The model answer is hidden while the timer runs. Write your answer first. Pause or reset the timer to compare.";
const TIME_UP = "Time is up: 18 minutes used. Stop writing and check your marks.";
const FULL = 18 * 60 * 1000;

function renderPractise(trainer = practiseTrainer, values = examValues) {
  return render(<Practise trainer={trainer} values={values} />);
}
const clock = () => screen.getByRole("timer");
const startBtn = () => screen.getByRole("button", { name: /^(Start timer|Pause timer|Resume timer)$/ });
const resetBtn = () => screen.getByRole("button", { name: "Reset" });
const sayStatus = (container) => container.querySelector("p[role='status']");
const alertEl = (container) => container.querySelector("p[role='alert']");
const modelAnswer = (container) => container.querySelector("details.pr-view");
const schemeDetails = (container) => [...container.querySelectorAll("details.pr-view")].find((d) => d.textContent.includes("Marks split"));
// Real time spent on a press is zero under fake timers; advance by exact ms inside act.
const advance = (ms) => act(async () => {
  vi.advanceTimersByTime(ms);
});

// Only the clock and the interval are faked: user-event waits on real setTimeout, and a faked one never resolves.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Practise empty and malformed", () => {
  it("renders the empty state for an absent trainer", () => {
    render(<Practise />);
    expect(screen.getByText("This subject has no practice question yet.")).toBeInTheDocument();
  });

  it.each([
    ["parts not a list", { ...practiseTrainer, parts: {} }, "Practise: trainer parts must be a non-empty list"],
    ["empty parts", { ...practiseTrainer, parts: [] }, "Practise: trainer parts must be a non-empty list"],
    [
      "a part without an earn",
      { ...practiseTrainer, parts: [{ name: "x", marks: 1, answer: "y" }] },
      "Practise: part 1 needs name, answer and earn text",
    ],
    [
      "a part without numeric marks",
      { ...practiseTrainer, parts: [{ name: "x", marks: "1", answer: "y", earn: "z" }] },
      "Practise: part 1 needs numeric marks",
    ],
    [
      "a formula with no inWords line",
      { ...practiseTrainer, parts: [{ ...practiseTrainer.parts[1], inWords: undefined }] },
      "Practise: part 1 has a formula but no inWords line",
    ],
    [
      "a formula with a blank inWords line",
      { ...practiseTrainer, parts: [{ ...practiseTrainer.parts[1], inWords: "   " }] },
      "Practise: part 1 has a formula but no inWords line",
    ],
    ["mistakes not a list", { ...practiseTrainer, mistakes: "nope" }, "Practise: mistakes must be a list of strings"],
    ["minutes of zero", { ...practiseTrainer, minutes: 0 }, "Practise: minutes must be a number above 0"],
  ])("throws a clear error for %s", (_, trainer, message) => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderPractise(trainer)).toThrow(message);
    spy.mockRestore();
  });

  it("throws at render for a missing placeholder in the question", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderPractise({ ...practiseTrainer, question: "Use {{nope}}." })).toThrow("missing value for {{nope}}");
    spy.mockRestore();
  });
});

describe("Practise writing area and timer idle", () => {
  it("has a labelled textarea with 8 rows and its hint", () => {
    renderPractise();
    const ta = screen.getByLabelText("Your answer");
    expect(ta.tagName).toBe("TEXTAREA");
    expect(ta).toHaveAttribute("rows", "8");
    expect(ta.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.getElementById(ta.getAttribute("aria-describedby"))).toHaveTextContent("It is not saved.");
  });

  it("shows the question with a 10 marks pill and the suggested minutes", () => {
    const { container } = renderPractise();
    expect(container.querySelector(".pr-q").textContent).toContain("Explain why transformers use scaled dot-product attention.");
    expect(container.querySelector(".pr-q").textContent).toContain("= 2.");
    expect(screen.getByText("10 marks")).toBeInTheDocument();
    expect(screen.getByText("18 minutes suggested")).toBeInTheDocument();
  });

  it("starts with a 18:00 clock, a Start timer button and an empty status and no alert element", () => {
    const { container } = renderPractise();
    const out = clock();
    expect(out.tagName).toBe("OUTPUT");
    expect(out).toHaveAttribute("aria-live", "off");
    expect(out).toHaveAttribute("aria-label", "Time remaining");
    expect(out).toHaveTextContent(/^18:00$/);
    expect(startBtn()).toHaveTextContent(/^Start timer$/);
    expect(sayStatus(container).textContent).toBe("");
    expect(alertEl(container)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the model answer closed, with one h4 per part and no open attribute", () => {
    const { container } = renderPractise();
    const ans = modelAnswer(container);
    expect(ans).not.toHaveAttribute("open");
    expect(within(ans).getByText("Model answer")).toBeInTheDocument();
    const h4s = [...container.querySelectorAll("details.pr-view h4")].map((h) => h.textContent);
    expect(h4s).toHaveLength(4);
    expect(h4s[0]).toBe("Definition 2 marks");
    expect(h4s[1]).toBe("Formula 2 marks");
    expect(h4s[3]).toBe("Worked numeric 3 marks");
    expect(ans.textContent).toContain(ANSWER_SNIPPET);
  });

  it("renders maths in a part name as KaTeX, in the model answer h4 and the scheme row, with no literal dollar sign", () => {
    const { container } = renderPractise();
    const h4 = container.querySelectorAll("details.pr-view h4")[2];
    expect(h4.querySelector(".katex")).not.toBeNull();
    expect(h4.textContent).not.toContain("$");
    expect(h4.textContent).toMatch(/^Why /);
    expect(h4.textContent).toMatch(/3 marks$/);
    const table = schemeDetails(container).querySelector("table");
    const rowHead = table.querySelectorAll("tbody th")[2];
    expect(rowHead.querySelector(".katex")).not.toBeNull();
    expect(rowHead.textContent).not.toContain("$");
    expect(document.getElementById(table.getAttribute("aria-labelledby")).textContent).toBe("Marking scheme");
  });

  it("gives the part with tex a Formula with an In words line; the others have no formula", () => {
    const { container } = renderPractise();
    const formulas = container.querySelectorAll(".pr-part .formula-block");
    expect(formulas).toHaveLength(1);
    expect(formulas[0].closest(".pr-part").querySelector("h4").textContent).toContain("Formula");
    expect(formulas[0].querySelector("[role='math']")).not.toBeNull();
    expect(formulas[0].textContent).toContain("In words:");
    expect(formulas[0].textContent).toContain("score, scale by");
  });
});

describe("Practise timer", () => {
  it("counts down from 18:00 in 250 ms steps with ceil seconds", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPractise();
    await user.click(startBtn());
    await advance(1000);
    expect(clock()).toHaveTextContent("17:59");
    await advance(250);
    expect(clock()).toHaveTextContent("17:59");
    await advance(750);
    expect(clock()).toHaveTextContent("17:58");
  });

  it("re-renders only when the shown second changes: no render for ticks inside the same second", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onRender = vi.fn();
    render(
      <Profiler id="practise" onRender={onRender}>
        <Practise trainer={practiseTrainer} values={examValues} />
      </Profiler>,
    );
    await user.click(startBtn());
    onRender.mockClear();
    await advance(250); // first tick: React runs the updater once, DOM unchanged
    const afterFirst = onRender.mock.calls.length;
    await advance(500); // ticks at 500 and 750 ms: same second, no new render
    expect(onRender.mock.calls.length).toBe(afterFirst);
    expect(clock()).toHaveTextContent(/^18:00$/);
    await advance(250); // tick at 1000 ms: 17:59
    expect(onRender.mock.calls.length).toBeGreaterThan(afterFirst);
    expect(clock()).toHaveTextContent(/^17:59$/);
  });

  it("hides the model answer while running, with the status and the hold note, and no answer text in the DOM", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    await user.click(startBtn());
    expect(startBtn()).toHaveTextContent(/^Pause timer$/);
    expect(sayStatus(container).textContent).toBe("Timer running. Model answer hidden.");
    expect(container.textContent).toContain(HOLD);
    expect(container.querySelectorAll("details.pr-view").length).toBe(1); // marking scheme only
    expect(container.textContent).not.toContain(ANSWER_SNIPPET);
    expect(container.querySelectorAll("h4")).toHaveLength(0);
    // The status line says "Model answer hidden."; the disclosure heading must be gone.
    expect([...container.querySelectorAll("h3")].map((h) => h.textContent)).not.toContain("Model answer");
  });

  it("pauses: shows the model answer closed, the status, and freezes the clock", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    await user.click(startBtn());
    await advance(3000);
    await user.click(startBtn());
    expect(startBtn()).toHaveTextContent(/^Resume timer$/);
    expect(sayStatus(container).textContent).toBe("Timer paused. Model answer shown.");
    expect(container.textContent).not.toContain(HOLD);
    const ans = modelAnswer(container);
    expect(ans).not.toHaveAttribute("open");
    expect(ans.textContent).toContain(ANSWER_SNIPPET);
    const frozen = clock().textContent;
    await advance(5000);
    expect(clock().textContent).toBe(frozen);
  });

  it("resumes from the paused time", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPractise();
    await user.click(startBtn());
    await advance(3000);
    await user.click(startBtn());
    const before = clock().textContent;
    await user.click(startBtn());
    expect(startBtn()).toHaveTextContent(/^Pause timer$/);
    await advance(1000);
    expect(clock().textContent).not.toBe(before);
    // 3 s ran before the pause (17:57), then 1 s after the resume: 1076 s left.
    expect(clock().textContent).toBe("17:56");
  });

  it("Reset from running returns to 18:00 with Start, empty status and alert, and the model answer back", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    await user.click(startBtn());
    await advance(2000);
    await user.click(resetBtn());
    expect(clock()).toHaveTextContent("18:00");
    expect(startBtn()).toHaveTextContent(/^Start timer$/);
    expect(sayStatus(container).textContent).toBe("");
    expect(alertEl(container)).toBeNull();
    expect(modelAnswer(container)).not.toHaveAttribute("open");
    expect(container.textContent).not.toContain(HOLD);
  });

  it("Reset from paused returns to 18:00", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPractise();
    await user.click(startBtn());
    await advance(4000);
    await user.click(startBtn());
    await user.click(resetBtn());
    expect(clock()).toHaveTextContent("18:00");
    expect(startBtn()).toHaveTextContent(/^Start timer$/);
  });

  it("time-up at 18 minutes: 00:00, the alert, Start timer, and the model answer available again", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    await user.click(startBtn());
    await advance(FULL);
    expect(clock()).toHaveTextContent("00:00");
    expect(alertEl(container).textContent).toBe(TIME_UP);
    expect(alertEl(container)).toHaveAttribute("role", "alert");
    expect(startBtn()).toHaveTextContent(/^Start timer$/);
    expect(container.textContent).not.toContain(HOLD);
    expect(modelAnswer(container).textContent).toContain(ANSWER_SNIPPET);
    expect(modelAnswer(container)).not.toHaveAttribute("open");
  });

  it("stops the interval at time-up: the timer count returns to the idle baseline", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPractise();
    const idle = vi.getTimerCount();
    await user.click(startBtn());
    expect(vi.getTimerCount()).toBeGreaterThan(idle);
    await advance(FULL);
    expect(vi.getTimerCount()).toBe(idle);
    await advance(10000);
    expect(vi.getTimerCount()).toBe(idle);
    expect(clock()).toHaveTextContent("00:00");
  });

  it("no empty role=alert exists at any phase: only the time-up message mounts one", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    const empties = () => [...container.querySelectorAll('[role="alert"]')].filter((a) => !a.textContent.trim());
    expect(empties()).toHaveLength(0);
    await user.click(startBtn());
    expect(empties()).toHaveLength(0);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
    await advance(FULL);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(1);
    expect(empties()).toHaveLength(0);
    await user.click(startBtn());
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
  });

  it("Start after time-up restarts at 18:00 and clears the alert", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    await user.click(startBtn());
    await advance(FULL);
    await user.click(startBtn());
    expect(clock()).toHaveTextContent("18:00");
    expect(alertEl(container)).toBeNull();
    expect(startBtn()).toHaveTextContent(/^Pause timer$/);
  });

  it("clears its interval on unmount while running", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = renderPractise();
    const idle = vi.getTimerCount();
    await user.click(startBtn());
    expect(vi.getTimerCount()).toBeGreaterThan(idle);
    const errors = vi.spyOn(console, "error");
    unmount();
    expect(vi.getTimerCount()).toBe(idle);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe("Practise compare views", () => {
  it("shows a marking scheme closed with a split total, a labelled table, and tfoot total", () => {
    const { container } = renderPractise();
    const scheme = schemeDetails(container);
    expect(scheme).not.toHaveAttribute("open");
    expect(scheme.textContent).toContain("Marks split: 2 / 2 / 3 / 3 = 10");
    const table = scheme.querySelector("table");
    expect(table).toHaveAttribute("aria-labelledby");
    const heading = document.getElementById(table.getAttribute("aria-labelledby"));
    expect(heading.tagName).toBe("H3");
    expect(heading.textContent).toBe("Marking scheme");
    const headers = [...table.querySelectorAll("thead th")];
    expect(headers.map((h) => h.textContent)).toEqual(["Part", "Marks", "Earned by"]);
    expect(headers.every((h) => h.getAttribute("scope") === "col")).toBe(true);
    const rowHeads = [...table.querySelectorAll("tbody th")];
    expect(rowHeads).toHaveLength(4);
    expect(rowHeads[0].textContent).toBe("Definition");
    expect(rowHeads[1].textContent).toBe("Formula");
    expect(rowHeads[2].querySelector(".katex")).not.toBeNull();
    expect(rowHeads[3].textContent).toBe("Worked numeric");
    expect(rowHeads.every((h) => h.getAttribute("scope") === "row")).toBe(true);
    expect(table.querySelector("tbody tr").textContent).toContain("1 mark for the weighted blend.");
    const foot = table.querySelector("tfoot");
    expect(foot.querySelector("th").textContent).toBe("Total");
    expect(foot.querySelector("td").textContent).toBe("10");
  });

  it("keeps the marking scheme visible while the timer runs", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPractise();
    await user.click(startBtn());
    expect(schemeDetails(container)).not.toBeNull();
    expect(container.querySelector("table")).not.toBeNull();
  });

  it("lists the common mistakes, one item each", () => {
    const { container } = renderPractise();
    const section = container.querySelector(".pr-mistakes");
    expect(section.querySelector("h3").textContent).toBe("Common mistakes");
    expect(section.querySelectorAll("li")).toHaveLength(3);
    expect(section.textContent).toContain("Dividing by");
  });

  it("omits the common mistakes block when there are none or the list is missing", () => {
    const { container, unmount } = renderPractise({ ...practiseTrainer, mistakes: [] });
    expect(container.querySelector(".pr-mistakes")).toBeNull();
    unmount();
    const { container: c2 } = renderPractise({ ...practiseTrainer, mistakes: undefined });
    expect(c2.querySelector(".pr-mistakes")).toBeNull();
  });

  it("renders the marks pill on each model-answer part", () => {
    const { container } = renderPractise();
    const pills = [...container.querySelectorAll(".pr-part .marks-pill")].map((p) => p.textContent);
    expect(pills).toEqual(["2 marks", "2 marks", "3 marks", "3 marks"]);
  });
});

// Table CSS: source checks on exam.css (comments stripped). The table sits in the Marking scheme disclosure.
// Path from the repo root (yarn test runs there); vitest's import.meta.url is not a file URL here.
const CSS = readFileSync(resolve("app/src/sections/exam.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const RULES = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
const ruleFor = (selector) => RULES.find((r) => r.selector === selector);

describe("Practise table CSS", () => {
  it("keeps the generic th and td rule on break-word, never anywhere", () => {
    const rule = ruleFor(".pr-table th, .pr-table td");
    expect(rule).toBeDefined();
    expect(rule.body).toMatch(/overflow-wrap:\s*break-word/);
    expect(rule.body).not.toMatch(/overflow-wrap:\s*anywhere/);
  });

  it("allows overflow-wrap: anywhere only on the third (Earned by) column", () => {
    const anywhere = RULES.filter((r) => r.selector.includes(".pr-table") && /overflow-wrap:\s*anywhere/.test(r.body)).map(
      (r) => r.selector,
    );
    expect(anywhere).toEqual([".pr-table td:nth-child(3)"]);
  });

  it("keeps the Marks column (second) on one line", () => {
    const rule = ruleFor(".pr-table :is(th, td):nth-child(2)");
    expect(rule).toBeDefined();
    expect(rule.body).toMatch(/white-space:\s*nowrap/);
  });
});
