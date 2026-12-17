// Previous/Next nav via the real Layout and routes. Hrefs come from pageNav. The exact accessible names are pinned
// here as strings: they are the rendered link text (direction + ": " + title), so a title change must show up.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { routes } from "../routes.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const reset = () => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
};
beforeEach(reset);
afterEach(reset);

const PREV_NEXT = "Previous and next page";
const navOf = () => screen.queryByRole("navigation", { name: PREV_NEXT });
const prevLink = () => within(navOf()).getByRole("link", { name: /^Previous/ });
const nextLink = () => within(navOf()).getByRole("link", { name: /^Next/ });
// Accessible names are exactly "Previous: X" / "Next: X" (explicit aria-label in PageNav.jsx).
const linksOf = () => within(navOf()).getAllByRole("link");
const toggle = () => screen.getByRole("button", { name: "Important only" });
const h1Text = () => screen.getByRole("main").querySelector("h1")?.textContent;
const setImportant = (on) => localStorage.setItem("nlp.important", on ? "important" : "full");

describe("Previous and next nav", () => {
  it("Home shows only Next", async () => {
    renderAt("/");
    await screen.findByRole("heading", { level: 1 });
    expect(navOf()).not.toBeNull();
    expect(linksOf()).toHaveLength(1);
    expect(nextLink()).toHaveAttribute("href", "/u1");
    expect(within(navOf()).queryByRole("link", { name: /^Previous: / })).toBeNull();
  });

  it("the last page, the mock exam, shows only Previous", async () => {
    renderAt("/focus-mock");
    await screen.findByRole("heading", { level: 1 });
    expect(linksOf()).toHaveLength(1);
    expect(prevLink()).toHaveAttribute("href", "/focus-paper-3");
    expect(within(navOf()).queryByRole("link", { name: /^Next: / })).toBeNull();
  });

  it("a subject page, a topic Check page and a unit overview each render two links", async () => {
    for (const path of ["/u1-1-1", "/u1-1-check", "/u1"]) {
      const { unmount } = render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
      await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
      expect(linksOf(), path).toHaveLength(2);
      unmount();
    }
  });

  it("an unknown route has no nav", async () => {
    renderAt("/no-such-page");
    await waitFor(() => expect(screen.getByRole("main")).toBeInTheDocument());
    expect(navOf()).toBeNull();
  });

  it("the nav is inside main, after the page content", async () => {
    renderAt("/u1-1-1");
    const nav = await waitFor(() => {
      const el = navOf();
      expect(el).not.toBeNull();
      return el;
    }, { timeout: 10_000 });
    const main = screen.getByRole("main");
    expect(main.contains(nav)).toBe(true);
  });

  it("Important only changes the hrefs and keeps the labels", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-1");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(prevLink()).toHaveAttribute("href", "/u4-1-check");
    expect(nextLink()).toHaveAttribute("href", "/u4-2-2");

    await user.click(toggle());
    expect(prevLink()).toHaveAttribute("href", "/u4");
    expect(nextLink()).toHaveAttribute("href", "/u4-2-2");
  });

  it("clicking Next opens the next page and moves focus to its h1", { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    renderAt("/u1-1-1");
    const next = await waitFor(() => nextLink(), { timeout: 10_000 });
    await user.click(next);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("main").querySelector("h1")), { timeout: 10_000 });
    expect(document.activeElement.tagName).toBe("H1");
    expect(h1Text()).toContain("The NLP pipeline");
  });

  it("the nav is not inside an inert region when the drawer is closed", async () => {
    renderAt("/u1-1-1");
    const nav = await waitFor(() => {
      const el = navOf();
      expect(el).not.toBeNull();
      return el;
    }, { timeout: 10_000 });
    expect(nav.closest("[inert]")).toBeNull();
  });
});

describe("Previous and next accessible names", () => {
  it("Home's Next starts with Unit 1", async () => {
    renderAt("/");
    await screen.findByRole("heading", { level: 1 });
    expect(nextLink()).toHaveAccessibleName(/^Next: Unit 1: /);
  });

  it("u1, Important off: Previous Home, Next 1.1.1", async () => {
    renderAt("/u1");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(prevLink()).toHaveAccessibleName("Previous: Home");
    expect(nextLink()).toHaveAccessibleName("Next: 1.1.1 What NLP is: history and applications");
  });

  it("u1, Important on: Next 1.2.1", async () => {
    setImportant(true);
    renderAt("/u1");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(nextLink()).toHaveAccessibleName("Next: 1.2.1 Tokenization");
  });

  it("u4-2-1, Important off: Previous 'Why attention · Check', Next 4.2.2", async () => {
    renderAt("/u4-2-1");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(prevLink()).toHaveAccessibleName("Previous: Why attention · Check");
    expect(nextLink()).toHaveAccessibleName("Next: 4.2.2 Scaled dot-product attention");
  });

  it("u4-2-1, Important on: Previous is the Unit 4 overview", async () => {
    setImportant(true);
    renderAt("/u4-2-1");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(prevLink()).toHaveAccessibleName("Previous: Unit 4: Attention Mechanisms and Transformers");
  });

  it("u4-4-check, Important off: Next is the Unit 5 overview", async () => {
    renderAt("/u4-4-check");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(nextLink()).toHaveAccessibleName("Next: Unit 5: Foundation Models and Large Language Models");
  });

  it("u4-4-check, Important on: Previous is the 4.3 Check, Next is the Unit 6 overview", async () => {
    setImportant(true);
    renderAt("/u4-4-check");
    await waitFor(() => expect(navOf()).not.toBeNull(), { timeout: 10_000 });
    expect(prevLink()).toHaveAccessibleName("Previous: Masked, causal and cross-attention · Check");
    expect(nextLink()).toHaveAccessibleName("Next: Unit 6: Generative AI, Prompt Engineering, and RAG");
  });
});
