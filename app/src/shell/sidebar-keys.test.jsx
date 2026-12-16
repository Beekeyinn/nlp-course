import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pageById, topicById, unitById } from "../../../js/curriculum.js";
import { routes } from "../routes.jsx";

// Hierarchy keyboard model (DESIGN 7.3, R82): one tab stop, roving tabindex, arrows, Home/End, Space/Enter.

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
afterEach(() => {
  reset();
  globalThis.setMedia("(max-width: 48rem)", false);
});

const rx = (t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const navOf = () => screen.getByRole("navigation", { name: "Contents" });
const rows = () => [...navOf().querySelectorAll("[data-nav-key]")];
const stops = () => rows().filter((el) => el.tabIndex === 0);
const unitBtn = (id) => within(navOf()).getByRole("button", { name: rx(unitById[id].title) });
const topicBtn = (id) => within(navOf()).getByRole("button", { name: rx(topicById[id].title) });
const subjectLink = (id) => within(navOf()).getByRole("link", { name: rx(pageById[id].title) });

async function openAt(path = "/u4-2-3") {
  const user = userEvent.setup();
  const router = renderAt(path);
  await screen.findByRole("navigation", { name: "Contents" });
  return { user, router };
}

describe("one tab stop", () => {
  it("exactly one row is tabbable: the current page", async () => {
    await openAt();
    expect(stops()).toEqual([subjectLink("u4-2-3")]);
    expect(rows().length).toBeGreaterThan(5);
    expect(rows().filter((el) => el.tabIndex === -1).length).toBe(rows().length - 1);
  });

  it("falls back to the first row when no current row is visible", async () => {
    await openAt("/");
    expect(stops()).toEqual([rows()[0]]);
    expect(rows()[0]).toBe(unitBtn("u1"));
  });

  it("Tab visits the tree once and then leaves it", async () => {
    const { user } = await openAt();
    // The page loads lazily: wait until its chunk and text are in, or Tab runs out of stops and wraps back into the tree.
    await waitFor(() => expect(document.querySelector("main")?.textContent).not.toMatch(/Loading/));
    const seen = [];
    for (let i = 0; i < 14; i++) {
      await user.tab();
      if (navOf().contains(document.activeElement)) seen.push(document.activeElement);
    }
    expect(seen).toEqual([subjectLink("u4-2-3")]);
  });

  it("the stop follows focus", async () => {
    const { user } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{ArrowUp}");
    expect(stops()).toHaveLength(1);
    expect(stops()[0]).toHaveFocus();
    expect(stops()[0]).not.toBe(subjectLink("u4-2-3"));
  });

  it("the stop moves to the new page after navigation", async () => {
    const { user, router } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{ArrowUp}");
    await act(async () => {
      await router.navigate("/u4-2-3/see");
    });
    // Same page, so the stop stays where focus was.
    expect(stops()[0]).toHaveFocus();
    await act(async () => {
      await router.navigate("/u4-2-4");
    });
    await waitFor(() => expect(stops()).toEqual([subjectLink("u4-2-4")]));
  });
});

describe("arrow keys", () => {
  it("ArrowDown and ArrowUp walk the visible rows without wrapping", async () => {
    const { user } = await openAt();
    const list = rows();
    const i = list.indexOf(subjectLink("u4-2-3"));
    subjectLink("u4-2-3").focus();
    await user.keyboard("{ArrowDown}");
    expect(list[i + 1]).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(list[i - 1]).toHaveFocus();

    list[0].focus();
    await user.keyboard("{ArrowUp}");
    expect(list[0]).toHaveFocus();
    list.at(-1).focus();
    await user.keyboard("{ArrowDown}");
    expect(list.at(-1)).toHaveFocus();
  });

  it("Home and End go to the first and last visible rows", async () => {
    const { user } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{End}");
    expect(rows().at(-1)).toHaveFocus();
    await user.keyboard("{Home}");
    expect(unitBtn("u1")).toHaveFocus();
  });

  it("collapsed rows are skipped", async () => {
    const { user } = await openAt();
    expect(within(navOf()).queryByRole("link", { name: rx(pageById["u1-1-1"].title) })).toBeNull();
    unitBtn("u3").focus();
    await user.keyboard("{ArrowUp}");
    expect(unitBtn("u2")).toHaveFocus(); // u2 is closed: its children are not rows
  });

  it("ArrowRight opens a closed group, then steps into it", async () => {
    const { user } = await openAt();
    const u1 = unitBtn("u1");
    u1.focus();
    expect(u1).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowRight}");
    expect(u1).toHaveAttribute("aria-expanded", "true");
    expect(u1).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(within(navOf()).getAllByRole("link", { name: "Unit overview" })[0]).toHaveFocus();
  });

  it("ArrowRight on a leaf does nothing", async () => {
    const { user } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{ArrowRight}");
    expect(subjectLink("u4-2-3")).toHaveFocus();
  });

  it("ArrowLeft closes an open group, then moves to the parent", async () => {
    const { user } = await openAt();
    const topic = topicBtn("u4-2");
    topic.focus();
    await user.keyboard("{ArrowLeft}");
    expect(topic).toHaveAttribute("aria-expanded", "false");
    expect(topic).toHaveFocus();
    expect(within(navOf()).queryByRole("link", { name: rx(pageById["u4-2-3"].title) })).toBeNull();
    await user.keyboard("{ArrowLeft}");
    expect(unitBtn("u4")).toHaveFocus();
  });

  it("ArrowLeft on a subject moves to its topic", async () => {
    const { user } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{ArrowLeft}");
    expect(topicBtn("u4-2")).toHaveFocus();
    expect(topicBtn("u4-2")).toHaveAttribute("aria-expanded", "true");
  });

  it("ArrowLeft on a unit that is closed does nothing", async () => {
    const { user } = await openAt();
    unitBtn("u1").focus();
    await user.keyboard("{ArrowLeft}");
    expect(unitBtn("u1")).toHaveFocus();
  });

  it("modifier combinations are left to the browser", async () => {
    const { user } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(subjectLink("u4-2-3")).toHaveFocus();
  });
});

describe("activation", () => {
  it("Enter and Space toggle a group", async () => {
    const { user } = await openAt();
    const u1 = unitBtn("u1");
    u1.focus();
    await user.keyboard("{Enter}");
    expect(u1).toHaveAttribute("aria-expanded", "true");
    await user.keyboard(" ");
    expect(u1).toHaveAttribute("aria-expanded", "false");
  });

  it("Enter and Space follow a link", async () => {
    const { user, router } = await openAt();
    subjectLink("u4-2-3").focus();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe("/u4-2-4");
    const link = subjectLink("u4-2-3");
    link.focus();
    await user.keyboard(" ");
    expect(router.state.location.pathname).toBe("/u4-2-3");
  });

  it("names are unchanged", async () => {
    await openAt();
    expect(subjectLink("u4-2-3")).toHaveAccessibleName(/^4\.2\.3 Multi-head attention\s*, Important$/); // same name as before the keys
    expect(within(navOf()).getByRole("link", { name: "Check this topic" })).toBeInTheDocument();
  });
});

describe("in the drawer", () => {
  it("Tab reaches the switch, then the tree once, arrows work inside, Escape returns to Contents", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const trigger = await screen.findByRole("button", { name: "Contents" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Contents" });
    expect(within(dialog).getByRole("button", { name: "Close contents" })).toHaveFocus();

    await user.tab(); // Important only switch sits between Close and the tree
    expect(within(dialog).getByRole("button", { name: "Important only" })).toHaveFocus();

    await user.tab();
    expect(subjectLink("u4-2-3")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(topicBtn("u4-2")).toHaveFocus();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.tab(); // only three stops: Close, switch, tree; the next Tab wraps to Close
    expect(within(dialog).getByRole("button", { name: "Close contents" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("choosing a page with Enter closes the drawer and lands on its heading", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    const user = userEvent.setup();
    const router = renderAt("/u4-2-3");
    await user.click(await screen.findByRole("button", { name: "Contents" }));
    await user.tab(); // Important only switch
    await user.tab(); // tree stop
    await user.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-4"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(within(screen.getByRole("main")).getByRole("heading", { level: 1 })).toHaveFocus());
  });
});
