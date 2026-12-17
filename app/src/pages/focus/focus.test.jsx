// Exam focus pages: overview, group, topic and paper behaviour, link targets, saved state, wording.
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, topicById, unitById } from "../../../../js/curriculum.js";
import { computeQuestion, focusTopics, paperById, partSpec, questionById, questionsByTopic } from "../../../../js/focus/index.js";
import { flatNumbers } from "../../../../js/focus/format.js";
import { MOCK_PAGE } from "../../../../js/focus/mockIds.js";
import { loadAttempt } from "../../../../js/focus/storage.js";
import { RAW_TEX, refHits } from "../../../../tests/lib/patterns.js";
import { routes } from "../../routes.jsx";

const NOT_NUMBER = /^(NaN|undefined)$/;

// Renders the route and waits for the lazy focus chunk: the Loading h1 has the page's own title.
async function openAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  await waitFor(() => expect(screen.queryByText("Loading…")).toBeNull());
  return { router, ...view };
}
const main = () => within(screen.getByRole("main"));
const h1 = () => main().getByRole("heading", { level: 1 });

// A link's route id: "/focus-qkv" -> "focus-qkv". Links must point at a curriculum id.
const targetId = (a) => decodeURIComponent(a.getAttribute("href").replace(/^\/#?\/?/, "").split("/")[0]);
const knows = (id) => id === MOCK_PAGE || Boolean(pageById[id] ?? topicById[id] ?? unitById[id]);

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("overview #/focus", () => {
  it("has one h1, the groups, the topics with Important pills, and links that all resolve", async () => {
    await openAt("/focus");
    expect(await screen.findByRole("heading", { level: 1, name: pageById.focus.title })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const m = main();
    expect(m.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toHaveLength(8); // seven groups and Sample papers
    expect(m.getByRole("heading", { level: 2, name: "Sample papers" })).toBeInTheDocument();
    expect(m.getAllByRole("article")).toHaveLength(focusTopics.length);
    // Tokenization is taught by an Important subject: its card carries the pill beside the title, outside the heading.
    const h3 = m.getByRole("heading", { level: 3, name: "Tokenization, stemming and lemmatization" });
    expect(h3.parentElement).toHaveClass("title-row");
    expect(h3.parentElement.querySelector(".important-tag")).not.toBeNull();
    for (const a of m.getAllByRole("link")) expect(knows(targetId(a)), a.getAttribute("href")).toBe(true);
    expect(RAW_TEX.test(m.getByText(/syllabus order/).closest("main").textContent), "raw TeX on the overview").toBe(false);
    expect(m.getAllByText("Important").length).toBeGreaterThan(10);
  });

  it("lists the three papers and the practice links name how many questions each topic has", async () => {
    await openAt("/focus");
    await screen.findByRole("heading", { level: 1 });
    for (const [i, p] of Object.entries(["fp-1", "fp-2", "fp-3"])) {
      expect(main().getByRole("link", { name: paperById[p].title })).toHaveAttribute("href", `/focus-paper-${Number(i) + 1}`);
    }
    const n = questionsByTopic["ft-qkv"].length;
    const practise = main().getAllByRole("link").find((a) => a.getAttribute("href") === "/focus-qkv");
    expect(practise).toHaveAccessibleName(`Practise ${n} sample question${n === 1 ? "" : "s"}`);
  });

  it("ticking a skill saves it, counts it and survives a reload of the page", async () => {
    const user = userEvent.setup();
    const { unmount } = await openAt("/focus");
    await screen.findByRole("heading", { level: 1 });
    const total = focusTopics.reduce((n, t) => n + t.skills.length, 0);
    const box = main().getAllByRole("checkbox")[0];
    await user.click(box); // inside a closed details: still clickable in jsdom
    expect(box).toBeChecked();
    expect(JSON.parse(localStorage.getItem("nlp.focus.skills"))["ft-tokenization"]).toEqual([0]);
    expect(main().getByText(`1 of ${total} skills ready`)).toBeInTheDocument();
    unmount();
    await openAt("/focus");
    await screen.findByRole("heading", { level: 1 });
    expect(main().getAllByRole("checkbox")[0]).toBeChecked();
  });

  it("says so when storage refuses the write", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await openAt("/focus");
    await screen.findByRole("heading", { level: 1 });
    await user.click(main().getAllByRole("checkbox")[0]);
    expect(await main().findByText(/Not saved: this browser blocked storage/)).toBeInTheDocument();
  });
});

describe("group and papers pages", () => {
  it("#/focus-fg-u2 shows that group's topics as h2 cards under a breadcrumb", async () => {
    await openAt("/focus-fg-u2");
    expect(await screen.findByRole("heading", { level: 1, name: topicById["focus-fg-u2"].title })).toBeInTheDocument();
    expect(main().getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(main().getByRole("heading", { level: 2, name: "N-grams and perplexity" })).toBeInTheDocument();
    expect(main().queryByRole("heading", { level: 3 })).toBeNull();
  });

  it("#/focus-papers lists the papers", async () => {
    await openAt("/focus-papers");
    expect(await screen.findByRole("heading", { level: 1, name: "Sample papers" })).toBeInTheDocument();
    // Page nav links to paper 1 too; count the list links only.
    expect(main().getAllByRole("link").filter((a) => /^\/focus-paper-\d$/.test(a.getAttribute("href")) && !a.closest("nav[aria-label=\"Previous and next page\"]"))).toHaveLength(3);
  });

  it("#/focus-start and #/focus show the same page", async () => {
    await openAt("/focus-start");
    expect(await screen.findByRole("heading", { level: 1, name: pageById.focus.title })).toBeInTheDocument();
  });
});

describe("topic page", () => {
  it("shows the questions, keeps every model answer closed until asked, and opens it with a labelled summary", async () => {
    const user = userEvent.setup();
    await openAt("/focus-qkv");
    expect(await screen.findByRole("heading", { level: 1, name: pageById["focus-qkv"].title })).toBeInTheDocument();
    const qs = questionsByTopic["ft-qkv"];
    expect(main().getAllByRole("heading", { level: 2, name: /^Question \d+ of \d+/ })).toHaveLength(qs.length);
    const q = qs[0];
    const summary = main().getAllByText("Show the model answer to part (a)")[0];
    const details = summary.closest("details");
    expect(details.open).toBe(false);
    await user.click(summary);
    expect(details.open).toBe(true);
    expect(details).toHaveTextContent(/Write your own answer first/);
    expect(q.parts[0].modelAnswer.length).toBeGreaterThan(20);
  });

  it("a numeric part uses the shared checker: right numbers pass, a wrong number does not name the value", async () => {
    const user = userEvent.setup();
    await openAt("/focus-qkv");
    await screen.findByRole("heading", { level: 1 });
    const q = questionById["fq-qkv-1"];
    const values = computeQuestion(q);
    const check = partSpec(q, 1).checks[0];
    const nums = flatNumbers(check.expect(values, q.data)).map((n) => n.toFixed(4));
    const field = main().getByRole("textbox", { name: /Question 1, part \(b\) answer/ });
    await user.type(field, nums.map(() => "9").join(", "));
    await user.click(within(field.closest("form")).getByRole("button", { name: "Check" }));
    expect(within(field.closest("form")).getByRole("status")).toHaveTextContent(/Not yet/);
    await user.clear(field);
    await user.type(field, nums.join(", "));
    await user.click(within(field.closest("form")).getByRole("button", { name: "Check" }));
    expect(within(field.closest("form")).getByRole("status")).toHaveTextContent(/Correct/);
  });

  it("a written part keeps a draft in this browser after the typing pause", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await openAt("/focus-tokenization");
    await screen.findByRole("heading", { level: 1 });
    const box = main().getAllByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })[0];
    await user.type(box, "A token is a unit of text");
    act(() => vi.advanceTimersByTime(500));
    expect(Object.values(JSON.parse(localStorage.getItem("nlp.focus.drafts")))[0][0]).toBe("A token is a unit of text");
  });

  it("carries the Important pill for a topic taught by an Important subject", async () => {
    await openAt("/focus-tokenization");
    const title = await screen.findByRole("heading", { level: 1 });
    expect(title.parentElement.querySelector(".important-tag")).not.toBeNull();
  });

  it("every link on every topic page resolves, and no page leaks class-material wording or raw maths", async () => {
    for (const t of focusTopics) {
      const { unmount } = await openAt(`/${pageById[`focus-${t.id.replace(/^ft-/, "")}`].id}`);
      await screen.findByRole("heading", { level: 1, name: pageById[`focus-${t.id.replace(/^ft-/, "")}`].title });
      document.querySelectorAll("main details").forEach((d) => (d.open = true));
      const text = screen.getByRole("main").textContent;
      expect(refHits(text), t.id).toEqual([]);
      expect(text, t.id).not.toMatch(/Source:|js\/core|\[object Object\]/);
      expect(RAW_TEX.test(text), `${t.id} raw TeX in text`).toBe(false);
      for (const el of screen.getByRole("main").querySelectorAll(".fq-live dd")) expect(el.textContent, t.id).not.toMatch(NOT_NUMBER);
      expect(document.querySelectorAll("main .math-error"), `${t.id} invalid maths`).toHaveLength(0);
      for (const a of screen.getByRole("main").querySelectorAll("a[href]")) expect(knows(targetId(a)), `${t.id} ${a.getAttribute("href")}`).toBe(true);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      unmount();
    }
  }, 60_000);
});

describe("paper page", () => {
  const start = async (user, n = 1) => {
    await openAt(`/focus-paper-${n}`);
    await screen.findByRole("heading", { level: 1, name: paperById[`fp-${n}`].title });
    await user.click(main().getByRole("button", { name: "Start the paper" }));
  };

  it("starts ready with the rules and no questions, so no answer can be read before starting", async () => {
    await openAt("/focus-paper-1");
    expect(await screen.findByRole("heading", { level: 1, name: paperById["fp-1"].title })).toBeInTheDocument();
    expect(main().getByRole("button", { name: "Start the paper" })).toBeInTheDocument();
    expect(main().queryByText(/Question 1/)).toBeNull();
    expect(main().queryByText(/Model answer/)).toBeNull();
  });

  it("Start opens the sheet and the clock; answers save; pause locks the sheet; resume unlocks it", async () => {
    const user = userEvent.setup();
    await start(user);
    const m = main();
    expect(m.getByRole("heading", { level: 2, name: "Paper in progress" })).toHaveFocus();
    expect(m.getByRole("timer", { name: "Time remaining" })).toHaveTextContent("90:00");
    const box = m.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ });
    await user.type(box, "My answer");
    expect(box).toHaveValue("My answer");

    await user.click(m.getByRole("button", { name: "Pause timer" }));
    expect(box).toBeDisabled();
    await user.click(m.getByRole("button", { name: "Resume timer" }));
    expect(box).toBeEnabled();
    await new Promise((r) => setTimeout(r, 450)); // past the debounce
    expect(loadAttempt("fp-1").answers[paperById["fp-1"].questions[0]][0]).toBe("My answer");
  });

  it("skipping counts and the rule line says how many marks stay possible", async () => {
    const user = userEvent.setup();
    await start(user);
    const m = main();
    expect(m.getByText(/You are attempting 6 questions/, { selector: ".fp-rule" })).toBeInTheDocument();
    await user.click(m.getByRole("checkbox", { name: /Skip question 6/ }));
    const rule = () => m.getByText(/^(Attempting|You are attempting|You skipped)/, { selector: ".fp-rule" });
    expect(rule()).toHaveTextContent("Attempting exactly 5, as the exam asks.");
    await user.click(m.getByRole("checkbox", { name: /Skip question 5/ }));
    expect(rule()).toHaveTextContent("You skipped 2: at most 40 marks are available.");
  });

  it("Finish asks first; then the model answers open and the marks add up to a score of the best five", async () => {
    const user = userEvent.setup();
    await start(user);
    const m = main();
    await user.click(m.getByRole("button", { name: "Finish and review" }));
    const dlg = screen.getByRole("dialog", { name: "Finish the paper?" });
    expect(within(dlg).getByRole("button", { name: "Keep writing" })).toHaveFocus();
    await user.click(within(dlg).getByRole("button", { name: "Keep writing" }));
    expect(m.getByRole("heading", { level: 2, name: "Paper in progress" })).toBeInTheDocument();

    await user.click(m.getByRole("button", { name: "Finish and review" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Finish and review" }));
    expect(await m.findByRole("heading", { level: 2, name: "Review and mark yourself" })).toHaveFocus();
    expect(m.getAllByText("Model answer").length).toBeGreaterThan(5);
    expect(m.getByText("Score:").closest("p")).toHaveTextContent("0 of 50");

    const first = paperById["fp-1"].questions[0];
    const q = questionById[first];
    const field = m.getByRole("spinbutton", { name: new RegExp(`Marks you earned for question 1, part \\(a\\), out of ${q.parts[0].marks}`) });
    await user.clear(field);
    await user.type(field, String(q.parts[0].marks));
    expect(m.getByText("Score:").closest("p")).toHaveTextContent(`${q.parts[0].marks} of 50`);
    await user.clear(field);
    await user.type(field, "99");
    expect(m.getByRole("alert")).toHaveTextContent(/keeps its last good value/);
    expect(m.getByText("Score:").closest("p")).toHaveTextContent(`${q.parts[0].marks} of 50`);
    await waitFor(() => expect(loadAttempt("fp-1")?.phase).toBe("review"));
  });

  it("Retake asks first, then clears the saved attempt and returns to ready", async () => {
    const user = userEvent.setup();
    await start(user);
    const m = main();
    await user.click(m.getByRole("button", { name: "Finish and review" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Finish and review" }));
    await m.findByRole("heading", { level: 2, name: "Review and mark yourself" });
    await user.click(m.getByRole("button", { name: "Retake this paper" }));
    await user.click(within(screen.getByRole("dialog", { name: "Retake this paper?" })).getByRole("button", { name: "Keep it" }));
    expect(m.getByRole("heading", { level: 2, name: "Review and mark yourself" })).toBeInTheDocument();
    await user.click(m.getByRole("button", { name: "Retake this paper" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Retake paper" }));
    expect(await m.findByRole("button", { name: "Start the paper" })).toBeInTheDocument();
    expect(loadAttempt("fp-1")).toBeNull();
  });

  it("comes back to a saved attempt paused, with the saved text, and the overview shows its status", async () => {
    const user = userEvent.setup();
    const q0 = paperById["fp-2"].questions[0];
    localStorage.setItem(
      "nlp.focus.paper.fp-2",
      JSON.stringify({ v: 1, phase: "exam", elapsedMs: 600000, timeUp: false, answers: { [q0]: ["saved text"] }, skipped: {}, marks: {} }),
    );
    await openAt("/focus-paper-2");
    await screen.findByRole("heading", { level: 1 });
    const m = main();
    expect(m.getByRole("timer")).toHaveTextContent("80:00");
    expect(m.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toHaveValue("saved text");
    expect(m.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeDisabled();
    expect(m.getByText(/Welcome back/)).toBeInTheDocument();
    await user.click(m.getByRole("button", { name: "Resume timer" }));
    expect(m.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeEnabled();
  });

  it("a damaged saved record is ignored and the paper starts ready", async () => {
    localStorage.setItem("nlp.focus.paper.fp-3", "{not json");
    await openAt("/focus-paper-3");
    expect(await screen.findByRole("button", { name: "Start the paper" })).toBeInTheDocument();
  });

  it("time up locks the sheet, raises one alert and moves focus to Finish", async () => {
    localStorage.setItem(
      "nlp.focus.paper.fp-1",
      JSON.stringify({ v: 1, phase: "exam", elapsedMs: 90 * 60000 - 600, timeUp: false, answers: {}, skipped: {}, marks: {} }),
    );
    await openAt("/focus-paper-1");
    const m = main();
    vi.useFakeTimers(); // after the render: the lazy chunk is in, and the run starts on the fake clock
    await act(async () => {
      m.getByRole("button", { name: "Resume timer" }).click();
    });
    expect(m.queryByRole("alert")).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(m.getByRole("alert")).toHaveTextContent(/Time is up: 90 minutes used/);
    expect(m.getByRole("timer")).toHaveTextContent("00:00");
    expect(m.getByRole("button", { name: "Finish and review" })).toHaveFocus();
    expect(m.queryByRole("button", { name: /Pause timer|Resume timer/ })).toBeNull();
    expect(loadAttempt("fp-1").timeUp).toBe(true);
  });
});
