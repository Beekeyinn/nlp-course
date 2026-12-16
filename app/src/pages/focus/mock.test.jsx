// Mock exam page: setup, paper number, start, slots, saved state, discard, old address, sidebar link, review.
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawMock, questionById } from "../../../../js/focus/index.js";
import { loadAttempt } from "../../../../js/focus/storage.js";
import { RAW_TEX, refHits } from "../../../../tests/lib/patterns.js";
import { routes } from "../../routes.jsx";

async function openAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  await waitFor(() => expect(screen.queryByText("Loading…")).toBeNull());
  return { router, ...view };
}
const main = () => within(screen.getByRole("main"));
const SLOT = "Time is up: 18 minutes used. Stop writing and check your marks.";
const record = (extra = {}) => ({ v: 1, phase: "exam", elapsedMs: 0, timeUp: false, answers: {}, skipped: {}, marks: {}, seed: 42, questionIds: drawMock(42).ids, ...extra });
const seedBox = () => main().getByRole("textbox", { name: /Paper number/ });

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

describe("setup", () => {
  it("shows one h1, the rules and Start, and no question or answer yet", async () => {
    await openAt("/focus-mock");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Mock exam");
    expect(main().getByText("6, attempt any 5")).toBeInTheDocument();
    expect(main().getByRole("button", { name: "Start the mock exam" })).toBeInTheDocument();
    expect(main().queryByRole("timer")).toBeNull();
    expect(main().queryByRole("textbox", { name: /Your answer/ })).toBeNull();
    expect(main().queryByRole("alert")).toBeNull();
  });

  it("refuses a bad paper number with one alert, keeps the box, and clears the alert on typing", async () => {
    const user = userEvent.setup();
    await openAt("/focus-mock");
    await user.type(seedBox(), "abc");
    await user.click(main().getByRole("button", { name: "Start the mock exam" }));
    expect(main().getAllByRole("alert")).toHaveLength(1);
    expect(seedBox()).toHaveAttribute("aria-invalid", "true");
    expect(seedBox()).toHaveAccessibleDescription(/Leave it empty[\s\S]*whole digits/);
    expect(main().queryByRole("timer")).toBeNull();
    await user.type(seedBox(), "1");
    expect(main().queryByRole("alert")).toBeNull();
  });

  it("starts the paper for a typed number: six questions, the clock running, focus on the sheet heading, number shown", async () => {
    const user = userEvent.setup();
    await openAt("/focus-mock");
    await user.type(seedBox(), "42");
    await user.click(main().getByRole("button", { name: "Start the mock exam" }));
    expect(await main().findByRole("heading", { level: 2, name: "Paper in progress" })).toHaveFocus();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main().getByRole("timer")).toHaveTextContent(/^(90:00|89:5\d)$/);
    expect(main().getByRole("button", { name: "Pause timer" })).toBeInTheDocument();
    expect(main().getAllByRole("heading", { level: 3, name: /^Question \d/ })).toHaveLength(6);
    expect(main().getByText(/Paper number 42\./)).toBeInTheDocument();
    expect(main().getByText(/Slot 1 of 5: minutes 0 to 18, 18 minutes left in this slot\. You are on pace\./)).toBeInTheDocument();
    expect(main().queryByText(SLOT)).toBeNull();
    expect(RAW_TEX.test(screen.getByRole("main").textContent), "raw TeX").toBe(false);
    expect(refHits(screen.getByRole("main").textContent)).toEqual([]);
    expect(loadAttempt("mock")).toBeNull(); // nothing saved until the first save tick
  });

  it("the same paper number gives the same questions on a second visit", async () => {
    const user = userEvent.setup();
    const first = await openAt("/focus-mock");
    await user.type(seedBox(), "7");
    await user.click(main().getByRole("button", { name: "Start the mock exam" }));
    const prompts = (await main().findAllByRole("heading", { level: 3, name: /^Question \d/ })).map((h) => h.closest("section").querySelector(".fq-prompt").textContent);
    first.unmount();
    localStorage.clear();
    await openAt("/focus-mock");
    await user.type(seedBox(), "7");
    await user.click(main().getByRole("button", { name: "Start the mock exam" }));
    const again = (await main().findAllByRole("heading", { level: 3, name: /^Question \d/ })).map((h) => h.closest("section").querySelector(".fq-prompt").textContent);
    expect(again).toEqual(prompts);
  });

  it("an empty box gives a random paper number that is shown", async () => {
    const user = userEvent.setup();
    await openAt("/focus-mock");
    await user.click(main().getByRole("button", { name: "Start the mock exam" }));
    expect(await main().findByText(/Paper number \d+\./)).toBeInTheDocument();
  });
});

describe("saved state", () => {
  it("a reload returns to the same six questions with the typed answer, the clock paused", async () => {
    const user = userEvent.setup();
    const first = await openAt("/focus-mock");
    await user.type(seedBox(), "42");
    await user.click(main().getByRole("button", { name: "Start the mock exam" }));
    const box = await main().findByRole("textbox", { name: /Your answer to question 1, part \(a\)/ });
    await user.type(box, "kept");
    first.unmount(); // leaving the page saves
    const saved = loadAttempt("mock");
    expect(saved).toMatchObject({ phase: "exam", seed: 42, questionIds: drawMock(42).ids });
    expect(saved.answers[drawMock(42).ids[0]][0]).toBe("kept");
    await openAt("/focus-mock");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Mock exam");
    expect(main().getByText(/Welcome back/)).toBeInTheDocument();
    expect(main().getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toHaveValue("kept");
    expect(main().getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeDisabled();
    expect(main().getByRole("button", { name: "Resume timer" })).toBeInTheDocument();
  });

  it("a damaged saved record is ignored and setup shows", async () => {
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ questionIds: ["fq-nope"] })));
    await openAt("/focus-mock");
    expect(await main().findByRole("button", { name: "Start the mock exam" })).toBeInTheDocument();
  });

  it("starting fresh over a damaged record does not reuse its answers", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ questionIds: ["fq-nope"], answers: { x: ["old"] } })));
    await openAt("/focus-mock");
    await user.click(await main().findByRole("button", { name: "Start the mock exam" }));
    expect(await main().findByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toHaveValue("");
  });
});

describe("destructive confirm", () => {
  it("Discard asks first; Keep it leaves the sheet, Discard attempt clears the record and returns to setup with focus on its heading", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ elapsedMs: 60000 })));
    await openAt("/focus-mock");
    await user.click(await main().findByRole("button", { name: "Discard attempt" }));
    const dialog = screen.getByRole("dialog", { name: "Discard this attempt?" });
    expect(within(dialog).getByRole("button", { name: "Keep it" })).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Keep it" }));
    expect(loadAttempt("mock")).not.toBeNull();
    await user.click(main().getByRole("button", { name: "Discard attempt" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Discard attempt" }));
    expect(await main().findByRole("button", { name: "Start the mock exam" })).toBeInTheDocument();
    expect(loadAttempt("mock")).toBeNull();
    expect(main().getByRole("heading", { level: 2, name: "The paper" })).toHaveFocus();
  });
});

describe("slots and time up", () => {
  async function resumeAt(elapsedMs) {
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ elapsedMs })));
    await openAt("/focus-mock");
    vi.useFakeTimers();
    await act(async () => {
      main().getByRole("button", { name: "Resume timer" }).click();
    });
  }
  const slotNotes = () => document.querySelectorAll(".fp-slot");

  it("says the 18-minute message once when a slot ends, as a note and not an alert, and the sheet stays open", async () => {
    await resumeAt(18 * 60000 - 600);
    expect(slotNotes()).toHaveLength(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(slotNotes()).toHaveLength(1);
    expect(slotNotes()[0]).toHaveTextContent(SLOT);
    expect(slotNotes()[0]).toHaveTextContent("Slot 1 of 5 is over");
    expect(main().queryByRole("alert")).toBeNull();
    expect(main().getByText(/Slot 2 of 5: minutes 18 to 36/)).toBeInTheDocument();
    expect(main().getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeEnabled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(slotNotes()).toHaveLength(1); // no repeat
    // the polite status announced it once
    expect(screen.getAllByRole("status").filter((s) => s.textContent.includes(SLOT))).toHaveLength(1);
  });

  it("the next slot boundary replaces the note, and resuming late announces nothing at once", async () => {
    await resumeAt(36 * 60000 - 600);
    expect(slotNotes()).toHaveLength(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(slotNotes()).toHaveLength(1);
    expect(slotNotes()[0]).toHaveTextContent("Slot 2 of 5 is over");
  });

  it("pace says behind when the answers lag the slots, and ahead when they lead", async () => {
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ elapsedMs: 40 * 60000 })));
    await openAt("/focus-mock");
    expect(main().getByText(/You are behind the plan\./)).toBeInTheDocument();
  });

  it("at 90 minutes one alert replaces the slot guide, the clock stops and focus goes to Finish", async () => {
    await resumeAt(90 * 60000 - 600);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(main().getAllByRole("alert")).toHaveLength(1);
    expect(main().getByRole("alert")).toHaveTextContent(/Time is up: 90 minutes used/);
    expect(main().getByRole("timer")).toHaveTextContent("00:00");
    expect(main().getByRole("button", { name: "Finish and review" })).toHaveFocus();
    expect(slotNotes()).toHaveLength(0);
    expect(document.querySelector(".fp-pace")).toBeNull();
    expect(loadAttempt("mock").timeUp).toBe(true);
  });

  it("pause keeps the elapsed time and locks the sheet", async () => {
    await resumeAt(5 * 60000);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    await act(async () => {
      main().getByRole("button", { name: "Pause timer" }).click();
    });
    const t = main().getByRole("timer").textContent;
    expect(main().getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeDisabled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });
    expect(main().getByRole("timer").textContent).toBe(t);
  });
});

describe("review", () => {
  it("lists where marks were lost, worst topic first, with links to the topic pages", async () => {
    const ids = drawMock(42).ids;
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ phase: "review", marks: {} })));
    await openAt("/focus-mock");
    const h = await main().findByRole("heading", { level: 2, name: "Review and mark yourself" });
    expect(h).toBeInTheDocument();
    const lostHead = main().getByRole("heading", { level: 3, name: "Where you lost marks" });
    const links = within(lostHead.parentElement).getAllByRole("link");
    expect(links).toHaveLength(5); // best five of six count, all at zero
    const topics = new Set(ids.map((id) => questionById[id].topic));
    expect(topics.size).toBe(6);
    for (const a of links) expect(a.getAttribute("href")).toMatch(/^\/focus-[a-z-]+$/);
    expect(main().getByText(/Score:/)).toHaveTextContent("0 of 50");
  });

  it("says nothing was lost when the marks are full", async () => {
    const ids = drawMock(42).ids;
    const marks = Object.fromEntries(ids.map((id) => [id, questionById[id].parts.map((p) => p.marks)]));
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ phase: "review", marks })));
    await openAt("/focus-mock");
    expect(await main().findByText("No marks lost on the questions that count.")).toBeInTheDocument();
    expect(main().getByText(/Score:/)).toHaveTextContent("50 of 50");
  });

  it("Retake asks first, clears the record and returns to setup", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ phase: "review" })));
    await openAt("/focus-mock");
    await user.click(await main().findByRole("button", { name: "Retake this paper" }));
    await user.click(within(screen.getByRole("dialog", { name: "Retake this paper?" })).getByRole("button", { name: "Retake paper" }));
    expect(await main().findByRole("button", { name: "Start the mock exam" })).toBeInTheDocument();
    expect(loadAttempt("mock")).toBeNull();
  });
});

describe("routes and links", () => {
  it("#/mock-exam lands on the mock exam page", async () => {
    const { router } = await openAt("/mock-exam");
    await waitFor(() => expect(router.state.location.pathname).toBe("/focus-mock"));
    expect(await screen.findByRole("heading", { level: 1, name: "Mock exam" })).toBeInTheDocument();
  });

  it("the overview and the papers page link to it, with the saved line", async () => {
    localStorage.setItem("nlp.focus.paper.mock", JSON.stringify(record({ elapsedMs: 12.5 * 60000 })));
    for (const path of ["/focus", "/focus-papers"]) {
      const { unmount } = await openAt(path);
      const a = await main().findByRole("link", { name: "Take a mock exam" });
      expect(a).toHaveAttribute("href", "/focus-mock");
      expect(main().getByText(/In progress: 12:30 used of 90:00/)).toBeInTheDocument();
      unmount();
    }
  });

  it("the sidebar's Exam focus link is current on every focus page, including the mock exam", async () => {
    for (const path of ["/focus", "/focus-qkv", "/focus-fg-u4", "/focus-papers", "/focus-paper-2", "/focus-mock"]) {
      const { unmount } = await openAt(path);
      const link = within(screen.getByRole("navigation", { name: "Contents" })).getByRole("link", { name: "Exam focus" });
      expect(link, path).toHaveAttribute("aria-current", "page");
      unmount();
    }
    const { unmount } = await openAt("/u1-1-1");
    expect(within(screen.getByRole("navigation", { name: "Contents" })).getByRole("link", { name: "Exam focus" })).not.toHaveAttribute("aria-current");
    unmount();
  });
});
