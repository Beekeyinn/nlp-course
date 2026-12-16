import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pageById, topicById, unitById } from "../../../js/curriculum.js";
import { progress, SUBJECT_IDS } from "../state/progress.js";
import { routes } from "../routes.jsx";

// Studied marks (R81): the foot checkbox, the sidebar mark and count, carry-over, other tabs.

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}
const reset = () => {
  localStorage.clear();
  progress.reload(); // the store caches storage: re-read the empty one
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
};
beforeEach(reset);
afterEach(reset);

const rx = (t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const box = () => screen.findByRole("checkbox", { name: "Mark this subject as studied" });
const navOf = () => screen.getByRole("navigation", { name: "Contents" });
const link = (id) => within(navOf()).getByRole("link", { name: rx(pageById[id].title) });
const count = () => document.querySelector(".nav-progress").textContent;
const stored = () => JSON.parse(localStorage.getItem("nlp.progress") ?? "{}");

describe("checkbox at the foot of a subject page", () => {
  it("is a labelled native checkbox, the last thing on the page, unchecked at first", async () => {
    renderAt("/u4-2-3");
    const cb = await box();
    expect(cb.tagName).toBe("INPUT");
    expect(cb).toHaveAttribute("type", "checkbox");
    expect(cb).not.toBeChecked();
    const page = document.querySelector(".subject-page");
    expect(page.lastElementChild.contains(cb)).toBe(true);
    // Nothing is announced on load.
    expect(document.querySelector(".studied-note").textContent).toBe("");
  });

  it("marks and unmarks with visible, announced feedback, and persists in the old site's shape", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const cb = await box();
    const note = document.querySelector(".studied-note");
    expect(note).toHaveAttribute("aria-live", "polite");

    await user.click(cb);
    expect(cb).toBeChecked();
    expect(note).toHaveTextContent("Marked as studied");
    expect(stored()).toEqual({ "u4-2-3": true });
    expect(localStorage.getItem("nlp.progress.v")).toBe("2");

    await user.click(cb);
    expect(cb).not.toBeChecked();
    expect(note).toHaveTextContent("Unmarked");
    expect(stored()).toEqual({});
  });

  it("works from the keyboard with Space", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const cb = await box();
    cb.focus();
    await user.keyboard(" ");
    expect(cb).toBeChecked();
  });

  it("starts checked when the old site had marked the subject", async () => {
    localStorage.setItem("nlp.progress", JSON.stringify({ "u4-2-3": true }));
    localStorage.setItem("nlp.progress.v", "2");
    progress.reload();
    renderAt("/u4-2-3");
    expect(await box()).toBeChecked();
    expect(document.querySelector(".studied-note").textContent).toBe("");
  });

  it("only the student's click marks it: opening the page does not (topic quizzes are pinned in topicquiz.test.jsx)", async () => {
    renderAt("/u4-2-3");
    await box();
    expect(stored()).toEqual({});
    expect(progress.isDone("u4-2-3")).toBe(false);
  });

  it("records the subject as the last one opened", async () => {
    renderAt("/u4-2-3");
    await box();
    expect(localStorage.getItem("nlp.last")).toBe("u4-2-3");
    expect(progress.getLast()).toBe("u4-2-3");
  });
});

describe("sidebar marks and count", () => {
  it("shows the count of all subjects, starting at zero", async () => {
    renderAt("/u4-2-3");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(SUBJECT_IDS).toHaveLength(94);
    expect(count()).toBe("0 of 94 subjects studied");
    const live = document.querySelector(".nav-progress");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveAttribute("aria-atomic", "true");
  });

  it("a studied subject gets a visible tick and 'studied' in its name, with no extra tab stop", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    expect(link("u4-2-3")).toHaveAccessibleName(/, Important$/);
    await user.click(await box());

    const l = link("u4-2-3");
    expect(l).toHaveAccessibleName(/^4\.2\.3 Multi-head attention\s*, Important\s*, studied$/);
    const tick = l.querySelector(".nav-done");
    expect(tick).toHaveTextContent("✓");
    expect(tick).toHaveAttribute("aria-hidden", "true"); // the word is in the name; the tick is the visible mark
    expect(tick.tabIndex).toBe(-1);
    expect(l.querySelectorAll("a, button, [tabindex='0']")).toHaveLength(0);
    expect(count()).toBe("1 of 94 subjects studied");

    // A subject that is not studied has neither.
    expect(link("u4-2-4").querySelector(".nav-done")).toBeNull();
    expect(link("u4-2-4")).not.toHaveAccessibleName(/studied/);

    await user.click(await box());
    expect(link("u4-2-3").querySelector(".nav-done")).toBeNull();
    expect(count()).toBe("0 of 94 subjects studied");
  });

  it("a subject without the Important tag reads 'title, studied'", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.progress", JSON.stringify({ "u4-2-4": true }));
    localStorage.setItem("nlp.progress.v", "2");
    progress.reload();
    renderAt("/u4-2-3");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(link("u4-2-4")).toHaveAccessibleName(/^4\.2\.4 .+, studied$/);
    expect(count()).toBe("1 of 94 subjects studied");
    await user.click(await box());
    expect(count()).toBe("2 of 94 subjects studied");
  });

  it("counts marks carried over from the old site, including subjects not built here", async () => {
    localStorage.setItem("nlp.progress", JSON.stringify({ "u1-1-1": true, "u9-1-1": true, ghost: true }));
    localStorage.setItem("nlp.progress.v", "2");
    progress.reload();
    renderAt("/");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(count()).toBe("2 of 94 subjects studied");
  });

  it("updates when another tab changes the marks (storage event), sidebar and page checkbox", async () => {
    renderAt("/u4-2-3");
    const cb = await box();
    expect(cb).not.toBeChecked();
    act(() => {
      localStorage.setItem("nlp.progress", JSON.stringify({ "u4-2-3": true, "u4-2-4": true }));
      localStorage.setItem("nlp.progress.v", "2");
      window.dispatchEvent(new StorageEvent("storage", { key: "nlp.progress" }));
    });
    await waitFor(() => expect(count()).toBe("2 of 94 subjects studied"));
    expect(cb).toBeChecked();
    expect(link("u4-2-4")).toHaveAccessibleName(/, studied$/);

    act(() => {
      localStorage.removeItem("nlp.progress");
      window.dispatchEvent(new StorageEvent("storage", { key: "nlp.progress" }));
    });
    await waitFor(() => expect(count()).toBe("0 of 94 subjects studied"));
    expect(cb).not.toBeChecked();
  });

  it("keeps the same marks in the narrow drawer", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    try {
      localStorage.setItem("nlp.progress", JSON.stringify({ "u4-2-4": true }));
      localStorage.setItem("nlp.progress.v", "2");
      progress.reload();
      const user = userEvent.setup();
      renderAt("/u4-2-3");
      await user.click(await screen.findByRole("button", { name: "Contents" }));
      expect(screen.getByRole("dialog", { name: "Contents" })).toContainElement(document.querySelector(".nav-progress"));
      expect(count()).toBe("1 of 94 subjects studied");
      expect(link("u4-2-4")).toHaveAccessibleName(/, studied$/);
    } finally {
      globalThis.setMedia("(max-width: 48rem)", false);
    }
  });
});

describe("old data shapes", () => {
  it("old per-module marks (no version) show nothing and are not erased by reading", async () => {
    localStorage.setItem("nlp.progress", JSON.stringify({ attention: true }));
    progress.reload();
    renderAt("/");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(count()).toBe("0 of 94 subjects studied");
    expect(localStorage.getItem("nlp.progress")).toBe('{"attention":true}');
  });

  it("groups and unit titles keep their names", async () => {
    renderAt("/");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(within(navOf()).getByRole("button", { name: rx(unitById.u4.title) })).toBeInTheDocument();
    expect(topicById["u4-2"]).toBeDefined();
  });
});
