// Important-only via real Layout: toggle, storage, live region, sidebar, unit overview.
// Counts from js/importance.js + js/curriculum.js. Never typed.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, subjectsOf, topicById, unitById, units } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { routes } from "../routes.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

// Layout's count: topics with an important subject.
const IMPORTANT_TOPIC_COUNT = Object.keys(topicById).filter(isImportantTopic).length;
const ON_TEXT = `Contents and unit pages now show important topics only (${IMPORTANT_TOPIC_COUNT} topics)`;
const ALL_TEXT = "Contents and unit pages now show all topics";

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

const toggle = () => screen.getByRole("button", { name: "Important only" });
const navOf = () => screen.getByRole("navigation", { name: "Contents" });
const asideOf = () => navOf().closest("aside");
// Sidebar rows carry data-nav-key: "g:<unit|topic>" for groups, "l:<id>" for links.
const row = (key) => navOf().querySelector(`[data-nav-key="${key}"]`);
const rowKeys = () => [...navOf().querySelectorAll("[data-nav-key]")].map((el) => el.dataset.navKey);
const liveText = () => screen.getAllByRole("status").find((el) => !el.closest("main")).textContent;
const mainOf = () => within(screen.getByRole("main"));

describe("Important only toggle", () => {
  it("keeps one name, flips aria-pressed and the visible on/off text", async () => {
    const user = userEvent.setup();
    renderAt("/");
    const btn = await screen.findByRole("button", { name: "Important only" });
    expect(btn).toHaveTextContent(/^Important only: off$/);
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).not.toHaveAttribute("aria-label");

    await user.click(btn);
    expect(screen.getByRole("button", { name: "Important only" })).toBe(btn);
    expect(btn).toHaveTextContent(/^Important only: on$/);
    expect(btn).toHaveAttribute("aria-pressed", "true");

    await user.click(btn);
    expect(screen.getByRole("button", { name: "Important only" })).toBe(btn);
    expect(btn).toHaveTextContent(/^Important only: off$/);
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("persists the choice under nlp.important", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(await screen.findByRole("button", { name: "Important only" }));
    expect(localStorage.getItem("nlp.important")).toBe("important");
    await user.click(toggle());
    expect(localStorage.getItem("nlp.important")).toBe("full");
  });

  it("reads a stored important choice on mount", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/");
    const btn = await screen.findByRole("button", { name: "Important only" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveTextContent(/^Important only: on$/);
  });

  it("falls back to full when the stored value is not a known mode", async () => {
    localStorage.setItem("nlp.important", "bogus");
    renderAt("/");
    const btn = await screen.findByRole("button", { name: "Important only" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).toHaveTextContent(/^Important only: off$/);
    expect(row("g:u5")).not.toBeNull(); // full tree: unit with no important topics is still listed
  });

  it("the live region announces each state change", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(await screen.findByRole("button", { name: "Important only" }));
    await waitFor(() => expect(liveText()).toBe(ON_TEXT));
    await user.click(toggle());
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT));
  });

  it("clears the status, then sets it 60 ms later, and a rapid repeat lands once", async () => {
    renderAt("/");
    const btn = await screen.findByRole("button", { name: "Important only" });
    vi.useFakeTimers();
    try {
      fireEvent.click(btn); // on
      expect(liveText()).toBe("");
      act(() => vi.advanceTimersByTime(59));
      expect(liveText()).toBe("");
      act(() => vi.advanceTimersByTime(1));
      expect(liveText()).toBe(ON_TEXT);

      // Settled, then repeat: clear, then announce.
      fireEvent.click(toggle()); // off
      act(() => vi.advanceTimersByTime(60));
      expect(liveText()).toBe(ALL_TEXT);
      fireEvent.click(toggle()); // on
      expect(liveText()).toBe("");
      act(() => vi.advanceTimersByTime(60));
      expect(liveText()).toBe(ON_TEXT);

      // Two changes in one window: last text only.
      fireEvent.click(toggle()); // off
      fireEvent.click(toggle()); // on
      act(() => vi.advanceTimersByTime(60));
      expect(liveText()).toBe(ON_TEXT);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("sidebar in important mode", () => {
  it("lists only important topics and subjects, and drops units with none", async () => {
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    await user.click(toggle());

    for (const u of units) {
      const expected = u.topicIds.some(isImportantTopic) || u.id === "u1";
      expect(row(`g:${u.id}`) !== null).toBe(expected);
    }
    for (const tid of unitById.u1.topicIds) {
      expect(row(`g:${tid}`) !== null).toBe(isImportantTopic(tid) || tid === "u1-2");
    }
    // u1-2 open (current page): subjects follow subject rule.
    for (const s of subjectsOf("u1").filter((x) => x.topicId === "u1-2")) {
      expect(row(`l:${s.id}`) !== null).toBe(isImportantSubject(s.id) || s.id === "u1-2-1");
    }
    expect(row(`l:${topicById["u1-2"].checkId}`)).not.toBeNull();
    expect(row("l:focus")).not.toBeNull(); // Exam focus link never filtered
  });

  it("keeps the current page's unit, topic and subject even when not important", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u1-1-1");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(isImportantTopic("u1-1")).toBe(false);
    expect(isImportantSubject("u1-1-1")).toBe(false);

    expect(row("g:u1")).not.toBeNull();
    expect(row("g:u1-1")).not.toBeNull();
    const current = row("l:u1-1-1");
    expect(current).toHaveAttribute("aria-current", "page");
    for (const s of subjectsOf("u1").filter((x) => x.topicId === "u1-1" && x.id !== "u1-1-1")) {
      expect(row(`l:${s.id}`)).toBeNull();
    }
  });

  it("keeps a unit with no important topics when it holds the current page", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u5-1-1");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(units.filter((u) => !u.topicIds.some(isImportantTopic)).map((u) => u.id)).toContain("u5");
    expect(row("g:u5")).not.toBeNull();
    expect(row("g:u5-1")).not.toBeNull();
    expect(row("g:u5-2")).toBeNull();
    expect(row("g:u5-3")).toBeNull();
    expect(row("l:u5-1-1")).toHaveAttribute("aria-current", "page");
    expect(row("g:u7")).toBeNull(); // no important topic, not current: dropped
  });

  it("arrow keys, Home and End follow the filtered rows", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.important", "important");
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(isImportantSubject("u1-2-2")).toBe(false);
    expect(rowKeys()).not.toContain("l:u1-2-2");

    row("l:u1-2-1").focus();
    await user.keyboard("{ArrowDown}");
    expect(row("l:u1-2-3")).toHaveFocus(); // u1-2-2 is hidden, so the next row is 1.2.3
    await user.keyboard("{ArrowUp}");
    expect(row("l:u1-2-1")).toHaveFocus();

    await user.keyboard("{Home}");
    expect(row("g:u1")).toHaveFocus();
    await user.keyboard("{End}");
    expect(row("l:focus")).toHaveFocus();
  });

  it("turning the mode off brings back the hidden rows", async () => {
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(row("l:u1-2-2")).not.toBeNull();
    await user.click(toggle());
    expect(row("l:u1-2-2")).toBeNull();
    await user.click(toggle());
    expect(row("l:u1-2-2")).not.toBeNull();
    expect(row("g:u7")).not.toBeNull();
  });

  it("shows the mode line only while on, and never a Turn off button", async () => {
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    const aside = asideOf();
    expect(within(aside).queryByText("Showing important topics only.")).toBeNull();
    expect(within(aside).queryByRole("button", { name: /^Turn off/ })).toBeNull();

    await user.click(toggle());
    expect(within(aside).getByText("Showing important topics only.")).toBeInTheDocument();
    expect(within(aside).queryByRole("button", { name: /^Turn off/ })).toBeNull();

    await user.click(toggle());
    expect(within(aside).queryByText("Showing important topics only.")).toBeNull();
    expect(within(aside).queryByRole("button", { name: /^Turn off/ })).toBeNull();
  });

  it("the switch keeps focus after toggling, in both directions, and announces each change", async () => {
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    const btn = toggle();

    await user.click(btn);
    expect(toggle()).toBe(btn);
    expect(btn).toHaveFocus();
    expect(localStorage.getItem("nlp.important")).toBe("important");
    expect(row("l:u1-2-2")).toBeNull();
    await waitFor(() => expect(liveText()).toBe(ON_TEXT));

    await user.click(btn);
    expect(toggle()).toBe(btn);
    expect(btn).toHaveFocus();
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(row("l:u1-2-2")).not.toBeNull();
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT));
  });

  it("the switch is in the sidebar, not the top bar", async () => {
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    const bar = document.querySelector("header.topbar");
    expect(within(bar).queryByRole("button", { name: "Important only" })).toBeNull();
    expect(asideOf().contains(toggle())).toBe(true);
  });

  it("the switch is present with the mode off", async () => {
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(toggle()).toHaveTextContent(/^Important only: off$/);
    expect(asideOf().contains(toggle())).toBe(true);
  });

  it("in the drawer the switch sits inside the focus trap: Tab and Shift+Tab loop through it", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await user.click(await screen.findByRole("button", { name: "Contents" }));
    const dialog = screen.getByRole("dialog", { name: "Contents" });
    const close = within(dialog).getByRole("button", { name: "Close contents" });
    expect(close).toHaveFocus();
    expect(dialog.contains(toggle())).toBe(true);

    // DOM order is Close, tree (one stop), switch: the switch is last, so Tab from Close goes to the tree.
    await user.tab();
    expect(document.activeElement).toHaveAttribute("data-nav-key");
    await user.tab();
    expect(toggle()).toHaveFocus();
    await user.tab(); // last stop wraps to Close
    expect(close).toHaveFocus();

    await user.keyboard("{Shift>}{Tab}{/Shift}"); // first stop wraps back to the last: the switch
    expect(toggle()).toHaveFocus();
    await user.keyboard("{Shift>}{Tab}{/Shift}"); // back to the tree's stop
    expect(document.activeElement).toHaveAttribute("data-nav-key");
  });

  it("in the drawer, Enter on the switch toggles the mode and focus stays on it", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await user.click(await screen.findByRole("button", { name: "Contents" }));
    await user.tab(); // tree stop
    await user.tab(); // switch
    expect(toggle()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    expect(toggle()).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Contents" }).contains(toggle())).toBe(true);
  });

  it("toggling re-runs the scroll-to-current effect without error", async () => {
    const user = userEvent.setup();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      renderAt("/u1-2-1");
      await screen.findByRole("navigation", { name: "Contents" });
      await user.click(toggle());
      await user.click(toggle());
      expect(row("l:u1-2-1")).toHaveAttribute("aria-current", "page");
      expect(errors).not.toHaveBeenCalled();
    } finally {
      errors.mockRestore();
    }
  });
});

describe("unit overview in important mode", () => {
  it("lists only the important topics and subjects of unit 4, with a count line", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u4");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });

    const topicIds = unitById.u4.topicIds;
    const kept = topicIds.filter(isImportantTopic);
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.length).toBeLessThan(topicIds.length);
    const subjectsAll = subjectsOf("u4");
    const subjectsKept = subjectsAll.filter((s) => isImportantSubject(s.id)).length;
    expect(main.getByText(`Showing ${kept.length} of ${topicIds.length} topics and ${subjectsKept} of ${subjectsAll.length} subjects (important only).`)).toBeInTheDocument();

    const h3 = main.getAllByRole("heading", { level: 3 });
    expect(h3).toHaveLength(kept.length);
    kept.forEach((tid, i) => expect(h3[i]).toHaveTextContent(`${topicById[tid].no} ${topicById[tid].title}`));

    const subjects = subjectsOf("u4");
    const keptSubjects = subjects.filter((s) => isImportantSubject(s.id));
    expect(screen.getByRole("main").querySelectorAll(".unit-subjects > li")).toHaveLength(keptSubjects.length);
    for (const s of subjects) {
      const link = main.queryByRole("link", { name: pageById[s.id].title });
      if (isImportantSubject(s.id)) expect(link).toHaveAttribute("href", `/${s.id}`);
      else expect(link).toBeNull();
    }
  });

  it("the count line and topic list return to the full view when the mode is off", async () => {
    const user = userEvent.setup();
    renderAt("/u4");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });
    await user.click(toggle());
    expect(main.getByText(/subjects \(important only\)\.$/)).toBeInTheDocument();
    await user.click(toggle());
    expect(main.queryByText(/important only\)/)).toBeNull();
    expect(main.getAllByRole("heading", { level: 3 })).toHaveLength(unitById.u4.topicIds.length);
  });

  it("the concept-map note appears only while the mode is on", async () => {
    const user = userEvent.setup();
    renderAt("/u4");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Concept map" });
    const note = /The map shows all subjects, including ones not marked important\./;
    expect(main.queryByText(note)).toBeNull();
    await user.click(toggle());
    expect(main.getByText(note)).toBeInTheDocument();
    await user.click(toggle());
    expect(main.queryByText(note)).toBeNull();
  });

  it("the count line's Show all topics button turns the mode off, lists unit 4 in full and focuses the Topics heading", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.important", "important");
    renderAt("/u4");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });
    const count = main.getByText(/subjects \(important only\)\.$/).closest("p");
    expect(unitById.u4.topicIds.some((t) => !isImportantTopic(t))).toBe(true); // partly filtered

    await user.click(within(count).getByRole("button", { name: "Show all topics and subjects" }));
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT)); // announcement lands before the focus check
    expect(document.getElementById("unit-topics")).toHaveFocus();
    expect(main.queryByText(/important only\)/)).toBeNull();
    expect(main.getAllByRole("heading", { level: 3 })).toHaveLength(unitById.u4.topicIds.length);
  });

  it("a unit with no important topic shows the empty message and a Show all topics button", async () => {
    localStorage.setItem("nlp.important", "important");
    renderAt("/u5");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });
    expect(unitById.u5.topicIds.some(isImportantTopic)).toBe(false);
    expect(main.getByText(/Important only is on, and this unit has no important topics\./)).toBeInTheDocument();
    expect(main.getByRole("button", { name: "Show all topics" })).toBeInTheDocument();
    expect(main.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    expect(main.queryByText(/important only\)/)).toBeNull(); // empty state replaces the count line
  });

  it("Show all topics turns the mode off and moves focus to the Topics heading", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.important", "important");
    renderAt("/u5");
    const main = mainOf();
    await main.findByRole("heading", { level: 2, name: "Topics" });

    await user.click(main.getByRole("button", { name: "Show all topics" }));
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(liveText()).toBe(ALL_TEXT)); // announcement lands before the focus check
    expect(main.getByRole("heading", { level: 2, name: "Topics" })).toHaveFocus();
    expect(main.queryByText(/this unit has no important topics/)).toBeNull();
    expect(main.getAllByRole("heading", { level: 3 })).toHaveLength(unitById.u5.topicIds.length);
  });
});

describe("blocked localStorage", () => {
  it("keeps the mode in memory for this page load", async () => {
    const user = userEvent.setup();
    const blocked = () => {
      throw new DOMException("storage blocked", "SecurityError");
    };
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    try {
      renderAt("/u4");
      const btn = await screen.findByRole("button", { name: "Important only" });
      expect(btn).toHaveAttribute("aria-pressed", "false"); // read threw: fallback full
      expect(getItem).toHaveBeenCalledWith("nlp.important");

      await user.click(btn);
      expect(setItem).toHaveBeenCalledWith("nlp.important", "important");
      expect(btn).toHaveAttribute("aria-pressed", "true");
      expect(btn).toHaveTextContent(/^Important only: on$/);
      expect(mainOf().getByText(/subjects \(important only\)\.$/)).toBeInTheDocument();

      await user.click(toggle());
      expect(btn).toHaveAttribute("aria-pressed", "false");
      expect(mainOf().queryByText(/important only\)/)).toBeNull();
    } finally {
      getItem.mockRestore();
      setItem.mockRestore();
    }
  });
});
