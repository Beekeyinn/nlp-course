// R89: a subject page and a topic Check page load as lazy chunks. The fallback h1 shows the page's own title; if it held focus when the chunk arrives, the real h1 takes focus.
import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { pageById, topicById } from "../../../js/curriculum.js";

const gates = vi.hoisted(() => {
  const make = () => {
    const g = {};
    g.open = new Promise((resolve) => (g.release = resolve));
    return g;
  };
  return { subject: make(), quiz: make() };
});

// Each lazy chunk waits for its gate, so the Suspense fallback stays on screen until the test lets go.
vi.mock("./SubjectEntry.jsx", async () => {
  await gates.subject.open;
  return await vi.importActual("./SubjectEntry.jsx");
});
vi.mock("./TopicQuiz.jsx", async () => {
  await gates.quiz.open;
  return await vi.importActual("./TopicQuiz.jsx");
});
vi.mock("../subjects/registry.js", () => ({
  registry: {
    "u1-1-1": {
      load: async () => ({
        subject: { id: "u1-1-1", title: "T", theory: [{ label: "L", points: ["P."] }] },
        bind: () => ({ values: {}, compute: null }),
      }),
      figures: {},
    },
  },
}));

const { SubjectRoute } = await import("./SubjectRoute.jsx");

const open = (path) => {
  const router = createMemoryRouter([{ path: "/:pageId/:section?", element: <SubjectRoute /> }], { initialEntries: [path] });
  render(<RouterProvider router={router} />);
};

describe("lazy page fallbacks", () => {
  it("subject: the fallback shows the title and a status; focus on its h1 moves to the page h1", async () => {
    open("/u1-1-1");
    const title = pageById["u1-1-1"].title;
    const fallbackH1 = await screen.findByRole("heading", { level: 1, name: title });
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    fallbackH1.focus();
    expect(document.activeElement).toBe(fallbackH1);
    gates.subject.release();
    await screen.findByText("P.");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: title })));
    expect(document.activeElement).not.toBe(fallbackH1);
  });

  it("topic Check page: the fallback shows the heading and a status; focus on its h1 moves to the page h1", async () => {
    const topic = topicById["u4-2"];
    open(`/${topic.checkId}`);
    const name = `${topic.title} · Check`;
    const fallbackH1 = await screen.findByRole("heading", { level: 1, name });
    expect(screen.getByRole("status")).toHaveTextContent("Loading questions…");
    fallbackH1.focus();
    gates.quiz.release();
    await screen.findByRole("region", { name: pageById["u4-2-1"].title });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name })));
    expect(document.activeElement).not.toBe(fallbackH1);
  });
});
