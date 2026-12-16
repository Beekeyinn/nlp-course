// Routing of the Exam focus ids: every focus id loads its own page (never the "not moved" page), other ids are untouched.
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { pageById, pages, unitById } from "../../../../js/curriculum.js";
import { paperById } from "../../../../js/focus/index.js";
import { RAW_TEX, refHits } from "../../../../tests/lib/patterns.js";
import { routes } from "../../routes.jsx";

async function openAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  await waitFor(() => expect(screen.queryByText("Loading…")).toBeNull());
  return { router, ...view };
}
const main = () => within(screen.getByRole("main"));

beforeEach(() => localStorage.clear());

describe("focus routes", () => {
  it("#/focus loads the overview", async () => {
    await openAt("/focus");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(pageById.focus.title);
    expect(main().getByRole("heading", { level: 2, name: "Sample papers" })).toBeInTheDocument();
    expect(screen.queryByText(/has not been moved/)).toBeNull();
  });

  it("#/focus-paper-1 loads the first paper", async () => {
    await openAt("/focus-paper-1");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(paperById["fp-1"].title);
    expect(main().getByRole("button", { name: "Start the paper" })).toBeInTheDocument();
  });

  it("every focus id in the curriculum loads one h1 and never the not-moved page", async () => {
    const ids = [...unitById.focus.topicIds, ...pages.filter((p) => p.unitId === "focus").map((p) => p.id)];
    for (const id of new Set(ids)) {
      const { unmount } = await openAt(`/${id}`);
      expect(screen.getAllByRole("heading", { level: 1 }), id).toHaveLength(1);
      expect(screen.queryByText(/has not been moved/), id).toBeNull();
      expect(screen.queryByText(/Page not found|not found/i), id).toBeNull();
      unmount();
    }
  }, 60_000);

  it("an unknown focus-looking id is not found", async () => {
    await openAt("/focus-nothing-here");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/not found/i);
  });

  it("moving between papers starts the next one fresh (the page is keyed by id)", async () => {
    const user = userEvent.setup();
    const { router } = await openAt("/focus-paper-1");
    await user.click(main().getByRole("button", { name: "Start the paper" }));
    expect(main().getByRole("heading", { level: 2, name: "Paper in progress" })).toBeInTheDocument();
    await act(async () => {
      await router.navigate("/focus-paper-2");
    });
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(paperById["fp-2"].title));
    expect(main().getByRole("button", { name: "Start the paper" })).toBeInTheDocument();
  });

  it("the sidebar has an Exam focus link to the overview", async () => {
    await openAt("/u4");
    await waitFor(() => expect(screen.queryByText("Loading…")).toBeNull());
    const link = screen.getAllByRole("link", { name: "Exam focus" })[0];
    expect(link).toHaveAttribute("href", "/focus");
  });

  it("every paper, reviewed with every answer open, names no slide, class file or sample exam", async () => {
    for (let i = 1; i <= 3; i++) {
      const paper = paperById[`fp-${i}`];
      localStorage.setItem(`nlp.focus.paper.fp-${i}`, JSON.stringify({ v: 1, phase: "review", elapsedMs: 1000, timeUp: false, answers: {}, skipped: { [paper.questions[5]]: true }, marks: {} }));
      const { unmount } = await openAt(`/focus-paper-${i}`);
      expect(await screen.findByRole("heading", { level: 2, name: "Review and mark yourself" })).toBeInTheDocument();
      document.querySelectorAll("main details").forEach((d) => (d.open = true));
      const text = screen.getByRole("main").textContent;
      expect(refHits(text), `paper ${i}`).toEqual([]);
      expect(text).not.toMatch(/Source:|js\/core|\[object Object\]|NaN/);
      expect(document.querySelectorAll("main .math-error")).toHaveLength(0);
      expect(RAW_TEX.test(text), `paper ${i} raw TeX`).toBe(false);
      expect(main().getAllByText("You skipped this question. The model answer is shown for practice and is not marked.")).toHaveLength(1);
      unmount();
    }
  }, 60_000);
});
