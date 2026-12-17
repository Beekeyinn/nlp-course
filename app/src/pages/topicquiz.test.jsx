import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, topicById } from "../../../js/curriculum.js";
import { progress } from "../../../js/ui/progress.js";
import { registry } from "../subjects/registry.js";
import { checkCompute, checkQuestions, checkValues } from "../test/fixtures/check.js";
import { SubjectRoute } from "./SubjectRoute.jsx";
import { TopicQuiz } from "./TopicQuiz.jsx";

const TOPIC = "u4-2";
const SUBJECTS = topicById[TOPIC].subjectIds; // u4-2-1 .. u4-2-5
const LAST = SUBJECTS.at(-1);
const ANSWER = [2, 0, 2, 2, 1];
const titleOf = (id) => pageById[id].title;

// Loaded content for one subject: the shared five-question fixture.
const entry = (id) => ({ subject: { id, title: titleOf(id), check: checkQuestions }, bound: { values: checkValues, compute: checkCompute } });

// load(id) -> entry, unless overridden (null = not migrated, a function = custom result or throw).
function loaderFor(overrides = {}) {
  return vi.fn(async (id) => {
    if (!(id in overrides)) return entry(id);
    const o = overrides[id];
    return typeof o === "function" ? o(id) : o;
  });
}

const region = (id) => screen.getByRole("region", { name: titleOf(id) });
const group = (id, n) => within(region(id)).getByRole("group", { name: `Question ${n} of 5` });

// Answers the five questions of one subject; pickFor(i) gives the radio index chosen for question i.
async function answerSubject(user, id, pickFor = (i) => ANSWER[i]) {
  const groups = within(region(id)).getAllByRole("group");
  for (const [i, g] of groups.entries()) {
    await user.click(within(g).getAllByRole("radio")[pickFor(i)]);
    await user.click(within(g).getByRole("button", { name: "Check answer" }));
  }
}

// Locks the first `count` questions of one subject, leaving the rest unanswered.
async function lockFirst(user, id, count) {
  const groups = within(region(id)).getAllByRole("group");
  for (const [i, g] of groups.slice(0, count).entries()) {
    await user.click(within(g).getAllByRole("radio")[ANSWER[i]]);
    await user.click(within(g).getByRole("button", { name: "Check answer" }));
  }
}

const stored = (key) => JSON.parse(localStorage.getItem(key) ?? "null");
const flush = () => act(async () => {});

const QUIZ_SOURCE = readFileSync(join(process.cwd(), "app/src/pages/TopicQuiz.jsx"), "utf8");

let errorSpy;
beforeEach(() => {
  localStorage.clear();
  // Pass-through: React warnings stay visible in the run output.
  errorSpy = vi.spyOn(console, "error");
});
afterEach(() => {
  try {
    // Only the boundary group may log, and it clears its own calls before this check.
    expect(errorSpy).not.toHaveBeenCalled();
  } finally {
    errorSpy.mockRestore();
  }
});

describe("TopicQuiz heading order and loading", () => {
  it("shows Loading questions… until every subject resolves, then the content", async () => {
    let open;
    const gate = new Promise((r) => {
      open = r;
    });
    const load = vi.fn(async (id) => {
      await gate;
      return entry(id);
    });
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    expect(screen.getByText("Loading questions…")).toHaveAttribute("role", "status");
    expect(screen.getByRole("heading", { level: 1, name: `${topicById[TOPIC].title} · Check` })).toBeInTheDocument();
    expect(screen.queryByRole("group")).toBeNull();

    await act(async () => open());
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    expect(screen.queryByText("Loading questions…")).toBeNull();
    expect(load).toHaveBeenCalledTimes(SUBJECTS.length);
  });

  it("has exactly one h1, then one h2 per subject in curriculum order, and no other headings", async () => {
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(LAST) });
    const headings = screen.getAllByRole("heading");
    expect(headings.map((h) => h.tagName)).toEqual(["H1", ...SUBJECTS.map(() => "H2")]);
    expect(headings[0]).toHaveTextContent(`${topicById[TOPIC].title} · Check`);
    expect(headings.slice(1).map((h) => h.textContent)).toEqual(SUBJECTS.map(titleOf));
    for (const id of SUBJECTS) expect(group(id, 1)).toBeInTheDocument();
  });
});

describe("TopicQuiz subject headings use the curriculum title (m1)", () => {
  it("shows the curriculum title, not the text title, when the two differ", async () => {
    const load = loaderFor({ "u4-2-1": (id) => ({ ...entry(id), subject: { id, title: "A different text title", check: checkQuestions } }) });
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    await screen.findByRole("region", { name: titleOf(LAST) });
    expect(within(region("u4-2-1")).getByRole("heading", { level: 2, name: titleOf("u4-2-1") })).toBeInTheDocument();
    expect(screen.queryByText("A different text title")).toBeNull();
  });
});

describe("TopicQuiz partial subjects and bad content", () => {
  it("a subject with no migrated content shows its note under its heading and is left out of the total", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor({ "u4-2-3": null, "u4-2-4": { subject: { id: "u4-2-4", title: titleOf("u4-2-4"), check: [] }, bound: null } })} />);
    await screen.findByRole("region", { name: titleOf("u4-2-5") });
    expect(within(region("u4-2-3")).getByText("Questions for this subject are not on the new site yet.")).toBeInTheDocument();
    expect(within(region("u4-2-4")).getByText("This subject has no Check questions yet.")).toBeInTheDocument();

    for (const id of ["u4-2-1", "u4-2-2", "u4-2-5"]) await answerSubject(user, id);
    // 3 subjects x 5 questions = 15; u4-2-3 (null) and u4-2-4 (empty) are not counted.
    expect(await screen.findByText("15 of 15 correct")).toBeInTheDocument();
    expect(stored("nlp.checks")[TOPIC]).toEqual({ right: 15, total: 15 });
  });

  describe("boundary logs by design", () => {
    beforeEach(() => {
      errorSpy.mockImplementation(() => {});
    });
    afterEach(() => {
      errorSpy.mockClear();
    });

    it("a subject whose content throws shows an alert under its own heading while the others still work", async () => {
      const user = userEvent.setup();
      const broken = {
        subject: {
          id: "u4-2-2",
          title: titleOf("u4-2-2"),
          check: checkQuestions.map((q, i) => (i === 0 ? { ...q, options: ["a", "b", "c"] } : q)),
        },
        bound: { values: checkValues, compute: checkCompute },
      };
      render(<TopicQuiz topicId={TOPIC} load={loaderFor({ "u4-2-2": broken })} />);
      const bad = await screen.findByRole("region", { name: titleOf("u4-2-2") });
      expect(within(bad).getByRole("alert")).toHaveTextContent("Check question 1 needs exactly 4 options");
      expect(within(bad).queryByRole("group")).toBeNull();
      expect(group("u4-2-1", 1)).toBeInTheDocument();

      for (const id of SUBJECTS.filter((s) => s !== "u4-2-2")) await answerSubject(user, id);
      // The broken subject can never be answered, so the topic result never appears (review concern C).
      expect(screen.queryByText(/^\d+ of \d+ correct$/, { selector: ".quiz-score" })).toBeNull();
      expect(stored("nlp.checks")?.[TOPIC]).toBeUndefined();
    });
  });
});

describe("TopicQuiz result and storage", () => {
  it("Check result is written only after every counted question is locked (select alone is not enough)", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });

    // Select every answer without pressing Check answer.
    for (const id of SUBJECTS) {
      const groups = within(region(id)).getAllByRole("group");
      for (const [i, g] of groups.entries()) await user.click(within(g).getAllByRole("radio")[ANSWER[i]]);
    }
    expect(stored("nlp.checks")).toBeNull();
    expect(screen.queryByText(/^\d+ of 25 correct$/)).toBeNull();

    for (const id of SUBJECTS) {
      for (const g of within(region(id)).getAllByRole("group")) await user.click(within(g).getByRole("button", { name: "Check answer" }));
    }
    expect(await screen.findByText("25 of 25 correct")).toBeInTheDocument();
  });

  it("the Topic result label and status exist only once every counted question is locked", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    for (const id of SUBJECTS.slice(0, -1)) await answerSubject(user, id);
    await lockFirst(user, LAST, 4);
    expect(screen.queryByText("Topic result")).toBeNull();
    expect(screen.queryByRole("status", { name: "Topic result" })).toBeNull();

    // The fifth lock completes the topic.
    await user.click(within(group(LAST, 5)).getAllByRole("radio")[ANSWER[4]]);
    await user.click(within(group(LAST, 5)).getByRole("button", { name: "Check answer" }));
    const result = await screen.findByRole("status", { name: "Topic result" });
    expect(result.textContent).toBe("25 of 25 correct");
    expect(screen.getByText("Topic result")).toBeInTheDocument();
  });

  it("a subject's own 'n of 5 correct' status has no accessible name", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    await answerSubject(user, SUBJECTS[0]);
    const own = within(region(SUBJECTS[0])).getByText("5 of 5 correct");
    expect(own).toHaveAttribute("role", "status");
    expect(own).not.toHaveAttribute("aria-label");
    expect(own).not.toHaveAttribute("aria-labelledby");
    expect(screen.queryByText("Topic result")).toBeNull();
  });

  it("writes the old storage shape nlp.checks[topicId] = { right, total } and marks no subject studied", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    // Four right per subject: question 1 is wrong everywhere.
    for (const id of SUBJECTS) await answerSubject(user, id, (i) => (i === 0 ? (ANSWER[0] + 1) % 4 : ANSWER[i]));

    expect(await screen.findByText("20 of 25 correct")).toBeInTheDocument();
    expect(stored("nlp.checks")[TOPIC]).toEqual({ right: 20, total: 25 });
    expect(progress.getCheck(TOPIC)).toEqual({ right: 20, total: 25 });
    for (const id of SUBJECTS) expect(progress.isDone(id)).toBe(false);
    expect(stored("nlp.progress") ?? {}).toEqual({});
  });

  it("Start again on one subject removes the topic result from the page", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    for (const id of SUBJECTS) await answerSubject(user, id);
    expect(await screen.findByText("25 of 25 correct")).toBeInTheDocument();

    await user.click(within(region(SUBJECTS[0])).getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(screen.queryByText("25 of 25 correct")).toBeNull());
    expect(screen.queryByRole("status", { name: "Topic result" })).toBeNull();
    expect(screen.queryByText("Topic result")).toBeNull();
    expect(group(SUBJECTS[0], 1)).toHaveFocus();
  });

  it("completing again after Start again rewrites nlp.checks with the new count", async () => {
    const user = userEvent.setup();
    render(<TopicQuiz topicId={TOPIC} load={loaderFor()} />);
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    for (const id of SUBJECTS) await answerSubject(user, id);
    await screen.findByText("25 of 25 correct");
    expect(stored("nlp.checks")[TOPIC]).toEqual({ right: 25, total: 25 });

    // Restart the first subject and answer it all wrong: 20 right of 25 overall.
    await user.click(within(region(SUBJECTS[0])).getByRole("button", { name: "Start again" }));
    await answerSubject(user, SUBJECTS[0], (i) => (ANSWER[i] + 1) % 4);
    expect(await screen.findByText("20 of 25 correct")).toBeInTheDocument();
    expect(stored("nlp.checks")[TOPIC]).toEqual({ right: 20, total: 25 });
    expect(progress.getCheck(TOPIC)).toEqual({ right: 20, total: 25 });
  });
});

describe("TopicQuiz loading errors", () => {
  it("shows an alert with Try again, and Try again reloads the content", async () => {
    const user = userEvent.setup();
    const load = vi.fn().mockRejectedValueOnce(new Error("chunk failed")).mockImplementation(async (id) => entry(id));
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Questions could not be loaded.");
    expect(alert).toHaveTextContent("chunk failed");

    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(group(SUBJECTS[0], 1)).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(SUBJECTS.length * 2);
  });

  it("keeps focus on the page heading during Try again and after the reload, never on Try again or the body", async () => {
    const user = userEvent.setup();
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    const load = vi.fn().mockRejectedValueOnce(new Error("chunk failed")).mockImplementation(async (id) => {
      await gate;
      return entry(id);
    });
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    await user.click(within(await screen.findByRole("alert")).getByRole("button", { name: "Try again" }));

    // Mid-reload: the Try again button has unmounted, the heading holds focus.
    expect(screen.getByText("Loading questions…")).toBeInTheDocument();
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(document.activeElement).toBe(h1);
    expect(document.activeElement).not.toBe(document.body);

    await act(async () => release());
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });
    expect(document.activeElement).toBe(h1);
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["an empty string", ""],
  ])("a load that rejects with %s still shows the message and a Try again button", async (_, reason) => {
    const load = vi.fn().mockRejectedValue(reason);
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Questions could not be loaded.");
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("shows a plain string rejection as its own text", async () => {
    const load = vi.fn().mockRejectedValue("boom");
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Questions could not be loaded.");
    expect(within(alert).getByText("boom")).toBeInTheDocument();
  });

  it("a slow load left over from a failed attempt changes nothing when it resolves after Try again", async () => {
    const user = userEvent.setup();
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    let calls = 0;
    const load = vi.fn((id) => {
      calls += 1;
      if (calls === 1) return Promise.reject(new Error("chunk failed"));
      if (calls <= SUBJECTS.length) return gate.then(() => entry(id));
      return Promise.resolve(entry(id));
    });
    render(<TopicQuiz topicId={TOPIC} load={load} />);
    await user.click(within(await screen.findByRole("alert")).getByRole("button", { name: "Try again" }));
    await screen.findByRole("region", { name: titleOf(SUBJECTS[0]) });

    const before = document.body.innerHTML;
    await act(async () => release());
    await flush();
    expect(document.body.innerHTML).toBe(before);
    expect(load).toHaveBeenCalledTimes(SUBJECTS.length * 2);
  });

  it("a load still pending when the page unmounts resolves quietly", async () => {
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    const load = vi.fn(async (id) => {
      await gate;
      return entry(id);
    });
    const { unmount } = render(<TopicQuiz topicId={TOPIC} load={load} />);
    unmount();
    await act(async () => release());
    await flush();
    expect(load).toHaveBeenCalledTimes(SUBJECTS.length);
    expect(document.body.textContent).toBe("");
  });
});

describe("TopicQuiz empty and unknown topics", () => {
  it("shows a note under every heading when no subject has migrated content, and no result", async () => {
    render(<TopicQuiz topicId={TOPIC} load={loaderFor(Object.fromEntries(SUBJECTS.map((id) => [id, null])))} />);
    const notes = await screen.findAllByText("Questions for this subject are not on the new site yet.");
    expect(notes).toHaveLength(SUBJECTS.length);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByText(/correct$/)).toBeNull();
  });

  it("an unknown topic shows the plain Check heading and an alert, and loads nothing", () => {
    const load = loaderFor();
    render(<TopicQuiz topicId="zz-nope" load={load} />);
    expect(screen.getByRole("heading", { level: 1, name: "Check" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("This quiz does not exist.");
    expect(load).not.toHaveBeenCalled();
  });
});

describe("TopicQuiz source", () => {
  it("contains no eslint-disable comment", () => {
    expect(QUIZ_SOURCE).not.toContain("eslint-disable");
  });
});

describe("SubjectRoute check branch", () => {
  function renderRoute(path) {
    const router = createMemoryRouter([{ path: "/:pageId/:section?", element: <SubjectRoute /> }], { initialEntries: [path] });
    render(<RouterProvider router={router} />);
    return router;
  }

  it("renders the topic quiz at /<unit>-<topic>-check: every subject of u4-2 is migrated, so it has real questions and no 'not on the new site' note", async () => {
    renderRoute(`/${topicById[TOPIC].checkId}`);
    expect(await screen.findByRole("heading", { level: 1, name: `${topicById[TOPIC].title} · Check` })).toBeInTheDocument();
    for (const id of SUBJECTS) expect(await screen.findByRole("region", { name: titleOf(id) })).toBeInTheDocument();
    expect(screen.queryAllByText("Questions for this subject are not on the new site yet.")).toHaveLength(0);
    const pilot = await screen.findByRole("region", { name: titleOf("u4-2-2") });
    expect(within(pilot).getAllByRole("group")).toHaveLength(5);
    for (let n = 1; n <= 5; n += 1) expect(within(pilot).getByRole("group", { name: `Question ${n} of 5` })).toBeInTheDocument();
  });

  it("a topic whose subjects have no registry entry gives each one the 'not on the new site yet' note", async () => {
    // Every real subject is migrated now, so drop the u4-2 entries for this test and put them back after.
    const saved = Object.fromEntries(SUBJECTS.map((id) => [id, registry[id]]));
    for (const id of SUBJECTS) delete registry[id];
    try {
      renderRoute(`/${topicById[TOPIC].checkId}`);
      expect(await screen.findByRole("heading", { level: 1, name: `${topicById[TOPIC].title} · Check` })).toBeInTheDocument();
      const notes = await screen.findAllByText("Questions for this subject are not on the new site yet.");
      expect(notes).toHaveLength(SUBJECTS.length);
      for (const id of SUBJECTS) {
        const r = await screen.findByRole("region", { name: titleOf(id) });
        expect(within(r).queryByRole("group")).toBeNull();
      }
    } finally {
      Object.assign(registry, saved);
    }
  });

  it("the real u4-2-2 questions score through the default loader (5 of 5 when all are answered right)", async () => {
    const user = userEvent.setup();
    renderRoute(`/${topicById[TOPIC].checkId}`);
    const pilot = await screen.findByRole("region", { name: titleOf("u4-2-2") });
    // Right answers of the real questions: 0-based 2, 1, 3, 0, 2 (the compute question is index 4).
    const right = [2, 1, 3, 0, 2];
    for (const [i, g] of within(pilot).getAllByRole("group").entries()) {
      await user.click(within(g).getAllByRole("radio")[right[i]]);
      await user.click(within(g).getByRole("button", { name: "Check answer" }));
    }
    expect(await within(pilot).findByText("5 of 5 correct")).toBeInTheDocument();
  });

  it("keeps the plain title for a focus topic, which has no check page", async () => {
    const focusId = Object.values(topicById).find((t) => !t.checkId).id;
    renderRoute(`/${focusId}`);
    const expected = (pageById[focusId] ?? topicById[focusId]).title;
    expect(await screen.findByRole("heading", { level: 1, name: expected })).toBeInTheDocument();
    expect(screen.queryByText("Loading questions…")).toBeNull();
  });
});
