import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, subjectsOf, topicById, unitById } from "../../../js/curriculum.js";
import { unitMaps } from "../pages/unitMaps.js";
import { registry } from "../subjects/registry.js";
import { routes } from "../routes.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function resetClientState() {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
}

beforeEach(resetClientState);
afterEach(resetClientState);

describe("theme", () => {
  it("defaults to dark", async () => {
    renderAt("/");
    await screen.findByRole("main");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("toggles light and back to dark, persisting the choice", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(await screen.findByRole("button", { name: /switch to light theme/i }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("nlp.theme")).toBe("light");

    await user.click(screen.getByRole("button", { name: /switch to dark theme/i }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("nlp.theme")).toBe("dark");
  });

  it("reads a stored light theme on mount", async () => {
    localStorage.setItem("nlp.theme", "light");
    renderAt("/");
    await screen.findByRole("main");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("falls back to dark when the stored value is not allowed", async () => {
    localStorage.setItem("nlp.theme", "purple");
    renderAt("/");
    await screen.findByRole("main");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("skip link", () => {
  it("focuses main without changing the page", async () => {
    const user = userEvent.setup();
    const router = renderAt("/");
    const skip = await screen.findByRole("link", { name: "Skip to main content" });
    await user.click(skip);
    expect(screen.getByRole("main")).toBe(document.activeElement);
    expect(router.state.location.pathname).toBe("/");
    expect(within(screen.getByRole("main")).getByRole("heading", { level: 1, name: "AIAC 536 NLP Study" })).toBeInTheDocument();
  });
});

describe("sidebar", () => {
  it("opens the groups containing the current subject and marks it aria-current", async () => {
    renderAt("/u4-2-3");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const link = within(nav).getByRole("link", { name: /Multi-head attention/ });
    expect(link).toHaveAttribute("href", "/u4-2-3");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: new RegExp(unitById.u4.title) })).toHaveAttribute("aria-expanded", "true");
  });

  it("toggles a unit group with click and with Enter", async () => {
    const user = userEvent.setup();
    renderAt("/");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const unit = unitById.u1;
    const group = within(nav).getByRole("button", { name: new RegExp(unit.title) });
    const topic = topicById[unit.topicIds[0]];

    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(within(nav).queryByRole("button", { name: new RegExp(topic.title) })).toBeNull();

    await user.click(group);
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(within(nav).getByRole("link", { name: "Unit overview" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: new RegExp(topic.title) })).toBeInTheDocument();

    group.focus();
    await user.keyboard("{Enter}");
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(within(nav).queryByRole("button", { name: new RegExp(topic.title) })).toBeNull();

    await user.keyboard("{Enter}");
    expect(group).toHaveAttribute("aria-expanded", "true");
  });
});

describe("routes", () => {
  // All units are migrated and mapped now: drop u9-1-1 from the registry and u9 from unitMaps so the fallbacks run.
  // Restored after each test (same pattern as unitoverview.test.jsx for u8).
  const savedEntry = registry["u9-1-1"];
  const savedMap = unitMaps.u9;
  beforeEach(() => {
    delete registry["u9-1-1"];
    delete unitMaps.u9;
  });
  afterEach(() => {
    registry["u9-1-1"] = savedEntry;
    unitMaps.u9 = savedMap;
  });

  it("shows the not-found page for a subject the registry does not hold", async () => {
    renderAt("/u9-1-1");
    const main = within(await screen.findByRole("main"));
    // The subject entry is lazy: wait for the heading only the loaded fallback has.
    expect(await main.findByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(main.getByRole("link", { name: "Go to the overview" })).toHaveAttribute("href", "/");
    expect(main.queryByRole("link", { name: /current site/i })).toBeNull();
  });

  // Stub = unit page with no concept map (UnitOverview fallback); u9 has none here.
  it("renders the unit stub with its topics and subjects as links", async () => {
    renderAt("/u9");
    const main = within(await screen.findByRole("main"));
    // u9 has no concept map, so the stub lists topics and subjects as links. The unit page loads lazily: the fallback h1 has the same text, so wait for a link that only the loaded stub has.
    await main.findByRole("link", { name: topicById["u9-1"].title });
    expect(main.getByRole("heading", { level: 1, name: `Unit 9: ${unitById.u9.title}` })).toBeInTheDocument();
    for (const tid of unitById.u9.topicIds) {
      expect(main.getByRole("link", { name: topicById[tid].title })).toHaveAttribute("href", `/${tid}`);
    }
    const first = subjectsOf("u9")[0];
    expect(main.getByRole("link", { name: first.title })).toHaveAttribute("href", `/${first.id}`);
  });

  it("renders the not-found page with a link home for an unknown id", async () => {
    renderAt("/zz-nonexistent");
    const main = within(await screen.findByRole("main"));
    expect(main.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(main.getByRole("link", { name: "Go to the overview" })).toHaveAttribute("href", "/");
  });

  it("redirects a legacy section (dataflow) to its new section (see)", async () => {
    const router = renderAt("/u4-2-3/dataflow");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-3/see"));
  });

  it("redirects a legacy section (trainer) to practise", async () => {
    const router = renderAt("/u4-2-3/trainer");
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-3/practise"));
  });

  it("leaves an unknown section in place and renders the not-found page (no crash)", async () => {
    const router = renderAt("/u9-1-1/bogus");
    const main = within(await screen.findByRole("main"));
    expect(router.state.location.pathname).toBe("/u9-1-1/bogus");
    expect(await main.findByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });
});

// Elements the drawer's Tab handler can land on (aside itself is tabIndex -1, so excluded).
// The tree is one roving tab stop (R82), so rows with tabindex="-1" are not Tab stops: this replaces the old
// one-stop-per-link pin on purpose.
const FOCUSABLE = 'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';
const focusablesIn = (el) => [...el.querySelectorAll(FOCUSABLE)];

// Records defaultPrevented for each Tab keydown. Added after the drawer's document listener (added on open),
// so it reads the final value. If the app's Tab branch is gone, user-event moves focus natively and this reads false.
function tabProbe() {
  const seen = [];
  const probe = (e) => {
    if (e.key === "Tab") seen.push(e.defaultPrevented);
  };
  document.addEventListener("keydown", probe);
  return { seen, stop: () => document.removeEventListener("keydown", probe) };
}

async function openDrawer(user) {
  const trigger = await screen.findByRole("button", { name: "Contents" });
  await user.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Contents" });
  return { trigger, dialog };
}

const dialogQuery = () => screen.queryByRole("dialog", { name: "Contents" });

describe("narrow screens (drawer)", () => {
  const realMatchMedia = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = (query) => ({
      matches: query === "(max-width: 48rem)",
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    });
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
    vi.restoreAllMocks();
  });

  it("opens as a modal dialog with focus inside, and Escape closes it returning focus to Contents", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { trigger, dialog } = await openDrawer(user);
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(document.querySelector(".scrim")).not.toBeNull();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard("{Escape}");
    expect(dialogQuery()).toBeNull();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("makes skip link, header, main and footer inert while open, and clears it on close", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { trigger } = await openDrawer(user);
    const chrome = [".skip-link", ".topbar", "main", ".site-footer"].map((sel) => document.querySelector(sel));
    for (const el of chrome) expect(el).toHaveAttribute("inert");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
    for (const el of chrome) expect(el).not.toHaveAttribute("inert");
  });

  it("locks body scroll while open and restores it on close", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    await openDrawer(user);
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("");
  });

  it("Tab on the last focusable wraps to the first, inside the dialog", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { dialog } = await openDrawer(user);
    const items = focusablesIn(dialog);
    // DOM order: Close button, the tree's single roving stop (R82), then the Settings switch (last in the drawer).
    expect(items.length).toBe(3);
    expect(items[0]).toHaveTextContent("Close contents");
    expect(items[1]).toHaveAttribute("data-nav-key");
    expect(items[2]).toHaveAccessibleName("Important only");

    items.at(-1).focus();
    const probe = tabProbe();
    try {
      await user.tab();
      expect(probe.seen).toEqual([true]);
    } finally {
      probe.stop();
    }
    expect(items[0]).toHaveFocus();
  });

  it("Shift+Tab on the first focusable wraps to the last, inside the dialog", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { dialog } = await openDrawer(user);
    const items = focusablesIn(dialog);

    items[0].focus();
    const probe = tabProbe();
    try {
      await user.keyboard("{Shift>}{Tab}{/Shift}");
      expect(probe.seen).toEqual([true]);
    } finally {
      probe.stop();
    }
    expect(items.at(-1)).toHaveFocus();
  });

  it("with focus on body, Tab goes to the first control and Shift+Tab to the last", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { dialog } = await openDrawer(user);
    const items = focusablesIn(dialog);

    act(() => document.activeElement?.blur());
    expect(document.activeElement).toBe(document.body);
    await user.tab();
    expect(items[0]).toHaveFocus();

    act(() => document.activeElement?.blur());
    expect(document.activeElement).toBe(document.body);
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(items.at(-1)).toHaveFocus();
  });

  it("a click on blank aside padding keeps focus inside the dialog; Escape then returns focus to Contents", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { trigger, dialog } = await openDrawer(user);

    await user.click(dialog);
    expect(document.activeElement).not.toBe(document.body);
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard("{Escape}");
    expect(dialogQuery()).toBeNull();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("a click on the scrim closes the drawer and returns focus to Contents", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { trigger } = await openDrawer(user);

    await user.click(document.querySelector(".scrim"));
    expect(dialogQuery()).toBeNull();
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(document.body.style.overflow).toBe("");
  });

  it("drops its Escape and Tab handling once closed", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const { trigger } = await openDrawer(user);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());

    const probe = tabProbe();
    try {
      await user.keyboard("{Escape}");
      await user.tab();
    } finally {
      probe.stop();
    }
    expect(probe.seen).toEqual([false]);
    expect(dialogQuery()).toBeNull();
  });

  it("removes its document keydown listener and restores body scroll on unmount while open", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(routes, { initialEntries: ["/u4-2-3"] });
    const { unmount } = render(<RouterProvider router={router} />);
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");

    await openDrawer(user);
    expect(document.body.style.overflow).toBe("hidden");
    const keydownHandlers = addSpy.mock.calls.filter(([type]) => type === "keydown").map(([, fn]) => fn);
    expect(keydownHandlers.length).toBeGreaterThan(0);

    unmount();
    for (const fn of keydownHandlers) expect(removeSpy).toHaveBeenCalledWith("keydown", fn);
    expect(document.body.style.overflow).toBe("");
  });

  // Link nav: drawer closes with the route change, so main is not inert when h1 takes focus.
  // jsdom ignores inert: no bug repro here; the Chromium check proves it.
  const rx = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  async function navigateFromDrawer(user, startPath, expandTitles, linkName) {
    const router = renderAt(startPath);
    await openDrawer(user);
    const nav = within(dialogQuery());
    for (const title of expandTitles) await user.click(nav.getByRole("button", { name: rx(title) }));
    await user.click(nav.getByRole("link", { name: rx(linkName) }));
    return router;
  }

  // Layout's announcer sits outside <main>; Check and TopicQuiz add status regions inside it.
  const layoutStatus = () => screen.getAllByRole("status").find((el) => !el.closest("main"));

  async function expectPageFocused(expectedHeading) {
    let h1;
    // A lazy page shows a fallback h1 with the same text first: wait for the real page, then check focus on it.
    await waitFor(() => expect(within(screen.getByRole("main")).queryByText("Loading…")).toBeNull());
    await waitFor(() => {
      h1 = within(screen.getByRole("main")).getByRole("heading", { level: 1 });
      expect(document.activeElement).toBe(h1);
    });
    expect(h1.textContent).toBe(expectedHeading);
    expect(document.title.startsWith(expectedHeading)).toBe(true);
    expect(layoutStatus().textContent).toBe(expectedHeading);
    expect(dialogQuery()).toBeNull();
    for (const sel of [".skip-link", ".topbar", "main", ".site-footer"]) {
      expect(document.querySelector(sel)).not.toHaveAttribute("inert");
    }
    expect(document.body.style.overflow).toBe("");
  }

  it("Unit overview link closes the drawer and moves focus to the page h1", async () => {
    const user = userEvent.setup();
    const router = await navigateFromDrawer(user, "/", [unitById.u4.title], "Unit overview");
    expect(router.state.location.pathname).toBe("/u4");
    await expectPageFocused(`Unit 4: ${unitById.u4.title}`);
  });

  it("the page h1 takes focus with preventScroll, so a section jump is not undone", async () => {
    const user = userEvent.setup();
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    try {
      await navigateFromDrawer(user, "/", [unitById.u4.title], "Unit overview");
      await expectPageFocused(`Unit 4: ${unitById.u4.title}`);
      const h1 = screen.getByRole("main").querySelector("h1");
      const onH1 = focusSpy.mock.calls.filter((_, i) => focusSpy.mock.contexts[i] === h1);
      expect(onH1.length).toBeGreaterThan(0);
      for (const args of onH1) expect(args[0]).toEqual({ preventScroll: true });
    } finally {
      focusSpy.mockRestore();
    }
  });

  it("subject link closes the drawer and moves focus to the page h1", async () => {
    const user = userEvent.setup();
    const router = await navigateFromDrawer(user, "/", [unitById.u4.title, topicById["u4-2"].title], pageById["u4-2-3"].title);
    expect(router.state.location.pathname).toBe("/u4-2-3");
    await expectPageFocused(pageById["u4-2-3"].title);
  });

  it("Check this topic link closes the drawer and moves focus to the page h1", async () => {
    const user = userEvent.setup();
    const checkId = topicById["u4-2"].checkId;
    const router = await navigateFromDrawer(user, "/", [unitById.u4.title, topicById["u4-2"].title], "Check this topic");
    expect(router.state.location.pathname).toBe(`/${checkId}`);
    // The check page is TopicQuiz: its h1 is "<topic title> · Check".
    await expectPageFocused(`${topicById["u4-2"].title} · Check`);
  });

  it("initial load at narrow width does not move focus to the page h1", async () => {
    renderAt("/u4-2-3");
    await screen.findByRole("heading", { level: 1, name: pageById["u4-2-3"].title });
    expect(document.activeElement).toBe(document.body);
  });

  it("a same-page section change (/u4-2-3 to /u4-2-3/see) does not move focus", async () => {
    const router = renderAt("/u4-2-3");
    const trigger = await screen.findByRole("button", { name: "Contents" });
    act(() => trigger.focus());
    await act(async () => {
      await router.navigate("/u4-2-3/see");
    });
    await waitFor(() => expect(router.state.location.pathname).toBe("/u4-2-3/see"));
    expect(document.activeElement).toBe(trigger);
  });
});

describe("motion switch", () => {
  it("keeps one name, shows the state in its text, toggles aria-pressed, and persists to data-motion", async () => {
    const user = userEvent.setup();
    renderAt("/");
    const btn = await screen.findByRole("button", { name: "Reduce motion" });
    expect(btn).toHaveTextContent(/^Reduce motion: off$/);
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).not.toHaveAttribute("aria-label");
    expect(document.documentElement.dataset.motion).toBeUndefined();

    await user.click(btn);
    const on = screen.getByRole("button", { name: "Reduce motion" });
    expect(on).toBe(btn);
    expect(btn).toHaveTextContent(/^Reduce motion: on$/);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).not.toHaveAttribute("aria-label");
    expect(localStorage.getItem("nlp.motion")).toBe("reduced");
    expect(document.documentElement.dataset.motion).toBe("reduced");
    expect(screen.getByRole("status")).toHaveTextContent("Motion reduced");

    await user.click(btn);
    expect(screen.getByRole("button", { name: "Reduce motion" })).toBe(btn);
    expect(btn).toHaveTextContent(/^Reduce motion: off$/);
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).not.toHaveAttribute("aria-label");
    expect(localStorage.getItem("nlp.motion")).toBe("full");
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });

  it("reads a stored reduced choice on mount", async () => {
    localStorage.setItem("nlp.motion", "reduced");
    renderAt("/");
    const btn = await screen.findByRole("button", { name: "Reduce motion" });
    expect(btn).toHaveTextContent(/^Reduce motion: on$/);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).not.toHaveAttribute("aria-label");
    expect(document.documentElement.dataset.motion).toBe("reduced");
  });
});
