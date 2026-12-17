// Slim unit rail: shown only on a wide screen with nlp.rail="rail". Links, aria-current, Important only, Expand, tab order.
// Expected values come from js/curriculum.js and js/importance.js, never typed.
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, subjectsOf, topicById, units } from "../../../js/curriculum.js";
import { isImportantTopic } from "../../../js/importance.js";
import { routes } from "../routes.jsx";
import { UnitRail } from "./UnitRail.jsx";

const NARROW = "(max-width: 48rem)";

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
beforeEach(() => {
  reset();
  globalThis.setMedia(NARROW, false);
});
afterEach(() => {
  reset();
  globalThis.setMedia(NARROW, false);
});

// Name is "Units", or "Units, important only" when that mode is on.
const rail = () => screen.getByRole("navigation", { name: /^Units(, important only)?$/ });
const railLinks = () => within(rail()).getAllByRole("link");
const railLink = (u) => screen.getByRole("link", { name: `Unit ${u.no}, ${u.title}` });
const contentsButton = () => screen.getByRole("button", { name: "Contents" });
const expandButton = () => screen.getByRole("button", { name: "Expand contents" });
const unitOf = (id) => pageById[id]?.unitId ?? topicById[id]?.unitId ?? id;
// Unit ids the rail should show: all units, or with Important only the units holding an important topic plus the current unit.
const expectedRailIds = (id, important) => {
  const cur = unitOf(id);
  return units.filter((u) => !important || u.id === cur || u.topicIds.some(isImportantTopic)).map((u) => u.id);
};
const railIds = () => railLinks().map((a) => units.find((u) => a.getAttribute("aria-label").startsWith(`Unit ${u.no},`)).id);
const settingsButton = () => document.querySelector(".rail-wrap .rail-settings-btn");
const showAllButton = () => within(rail()).queryByRole("button", { name: "Show all units, turn off Important only" });
// Layout's polite status region (the one outside main).
const statusText = () => screen.getAllByRole("status").find((el) => !el.closest("main")).textContent;

const SUBJECT_U4 = subjectsOf("u4")[0].id;
const SUBJECT_U5 = subjectsOf("u5")[0].id;

describe("when the rail shows", () => {
  it("renders the rail on a wide screen with nlp.rail=rail, Contents collapsed, data-rail set", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(rail()).toBeInTheDocument();
    expect(contentsButton()).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector(".shell")).toHaveAttribute("data-rail");
  });

  it("does not render on a narrow screen, even with nlp.rail=rail (drawer only)", async () => {
    globalThis.setMedia(NARROW, true);
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(screen.queryByRole("navigation", { name: "Units" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Expand contents" })).toBeNull();
    expect(contentsButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("does not render when nlp.rail=open", async () => {
    localStorage.setItem("nlp.rail", "open");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(screen.queryByRole("navigation", { name: "Units" })).toBeNull();
    expect(contentsButton()).toHaveAttribute("aria-expanded", "true");
  });

  it("lists one link per curriculum unit, named Unit N, Title", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(railLinks()).toHaveLength(units.length);
    for (const u of units) {
      expect(railLink(u)).toHaveAttribute("href", `/${u.id}`);
    }
  });

  it("shows visible text that starts with the accessible name's Unit N part", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    for (const a of railLinks()) {
      const head = a.getAttribute("aria-label").split(",")[0]; // "Unit N"
      const visible = a.textContent.replace(/\s+/g, "");
      expect(visible.slice(0, head.replace(/\s+/g, "").length)).toBe(head.replace(/\s+/g, ""));
    }
  });

  it("marks the unit overview route with aria-current=page", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${units[3].id}`);
    await screen.findByRole("main");
    expect(railLink(units[3])).toHaveAttribute("aria-current", "page");
    for (const u of units.filter((x) => x.id !== units[3].id)) {
      expect(railLink(u)).not.toHaveAttribute("aria-current");
    }
  });

  it("marks the unit holding a subject page with aria-current=true, and no other unit", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(railLink(units.find((u) => u.id === "u4"))).toHaveAttribute("aria-current", "true");
    for (const u of units.filter((x) => x.id !== "u4")) {
      expect(railLink(u)).not.toHaveAttribute("aria-current");
    }
  });

  it("marks no unit on an Exam focus page", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt("/focus");
    await screen.findByRole("main");
    expect(rail()).toBeInTheDocument();
    for (const a of railLinks()) {
      expect(a).not.toHaveAttribute("aria-current");
    }
  });
});

describe("Important only", () => {
  it("hides exactly the units the full sidebar hides, but keeps the current unit", async () => {
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    // Unit 5 has no important topic: it is hidden from the rail unless the page is in it.
    const hidden = units.filter((u) => !u.topicIds.some(isImportantTopic)).map((u) => u.id);
    expect(hidden.length).toBeGreaterThan(0);

    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(railIds()).toEqual(expectedRailIds(SUBJECT_U4, true));
    expect(railIds().filter((id) => hidden.includes(id))).toEqual([]); // u4 is current; no other no-important unit listed

    // Compare with the full sidebar's unit rows (same tree, rendered in the DOM even when CSS hides it).
    const treeUnits = within(screen.getByRole("navigation", { name: "Contents" }))
      .getAllByRole("button")
      .map((b) => b.dataset.navKey)
      .filter((k) => /^g:u\d+$/.test(k))
      .map((k) => k.slice(2));
    expect(railIds()).toEqual(treeUnits);
  });

  it("keeps a current unit that has no important topic", async () => {
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    const u5 = units.find((u) => u.id === "u5");
    expect(u5.topicIds.some(isImportantTopic)).toBe(false); // premise: unit 5 has nothing important
    renderAt(`/${SUBJECT_U5}`);
    await screen.findByRole("main");
    expect(railIds()).toEqual(expectedRailIds(SUBJECT_U5, true));
    expect(railLink(u5)).toHaveAttribute("aria-current", "true");
  });

  it("names the rail Units, important only when on", async () => {
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(screen.getByRole("navigation", { name: "Units, important only" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Units" })).toBeNull();
  });

  it("shows a Show all button, named for its action, only when Important only is on", async () => {
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const btn = showAllButton();
    expect(btn).toBeInTheDocument();
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveClass("ctl", "rail-mode");
    expect(btn.querySelector(".imp-dot")).not.toBeNull();
    const text = within(btn).getByText("Show all");
    expect(text.tagName).toBe("SPAN");
    expect(text).toHaveAttribute("aria-hidden", "true");
  });

  it("renders no Show all button when Important only is off", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(rail()).toBeInTheDocument();
    expect(showAllButton()).toBeNull();
    expect(document.querySelector(".rail-mode")).toBeNull();
  });

  it("Show all turns the mode off, announces, focuses Expand contents, stores full, nav name returns to Units", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    await user.click(showAllButton());
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(expandButton()).toBe(document.activeElement);
    expect(showAllButton()).toBeNull();
    expect(screen.getByRole("navigation", { name: "Units" })).toBeInTheDocument();
    await waitFor(() => expect(statusText()).toBe("Contents and unit pages now show all topics"));
  });

  it("Show all activates with Enter: focus lands on Expand contents, mode full", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    showAllButton().focus();
    await user.keyboard("{Enter}");
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(expandButton()).toBe(document.activeElement);
    expect(showAllButton()).toBeNull();
  });

  it("Show all activates with Space: focus lands on Expand contents, mode full", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    showAllButton().focus();
    await user.keyboard(" ");
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(expandButton()).toBe(document.activeElement);
    expect(showAllButton()).toBeNull();
  });
});

describe("current unit scroll", () => {
  // jsdom has no layout: fake the rail box, the sticky Expand button's bottom edge and the current link.
  // The link's top is content space: it moves with the rail's scrollTop, as in a browser.
  let linkTop = 0;
  let railH = 400;
  let expandBottom = 0;
  const RealResizeObserver = globalThis.ResizeObserver;
  const rect = (top, height) => ({ top, bottom: top + height, left: 0, right: 0, width: 0, height, x: 0, y: top, toJSON() {} });

  // Fires once on observe, like a real observer; trigger() replays a size change.
  class FakeResizeObserver {
    static instances = [];
    constructor(callback) {
      this.callback = callback;
      this.observed = [];
      this.disconnected = false;
      FakeResizeObserver.instances.push(this);
    }
    observe(el) {
      this.observed.push(el);
      this.callback([{ target: el }], this);
    }
    unobserve() {}
    disconnect() {
      this.disconnected = true;
    }
    trigger() {
      this.callback([], this);
    }
  }
  const railObservers = () => FakeResizeObserver.instances.filter((o) => o.observed.some((el) => el.classList.contains("unit-rail")));

  beforeEach(() => {
    FakeResizeObserver.instances = [];
    globalThis.ResizeObserver = FakeResizeObserver;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function layout() {
      if (this.classList?.contains("unit-rail")) return rect(0, railH);
      if (this.classList?.contains("rail-expand")) return rect(0, expandBottom);
      const nav = this.closest?.(".unit-rail");
      if (nav && this.hasAttribute("aria-current")) return rect(linkTop - nav.scrollTop, 60);
      return rect(0, 0);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.ResizeObserver = RealResizeObserver;
    railH = 400;
    expandBottom = 0;
    linkTop = 0;
  });

  it("moves the rail's own scrollTop down when the current link sits below its bottom edge", async () => {
    linkTop = 470; // bottom 530, rail bottom 400: scroll by 130
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(document.querySelector(".unit-rail").scrollTop).toBe(130);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("moves scrollTop up when the current link sits above the rail's top edge", async () => {
    linkTop = 10; // inside the box at mount: no move
    localStorage.setItem("nlp.rail", "rail");
    const router = renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const nav = document.querySelector(".unit-rail");
    expect(nav.scrollTop).toBe(0);
    nav.scrollTop = 200;
    linkTop = 160; // content offset 160 at scrollTop 200: new current link starts 40px above the box
    await act(async () => {
      await router.navigate(`/${units[3].id}`);
    });
    expect(nav.scrollTop).toBe(160);
  });

  it("rounds a fractional overshoot up so the link is never left 1px short", async () => {
    linkTop = 470.4; // bottom 530.4 against rail bottom 400: scroll by ceil(130.4) = 131
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(document.querySelector(".unit-rail").scrollTop).toBe(131);
  });

  it("rounds a fractional overshoot up on the top branch (ceil, not round)", async () => {
    linkTop = 10; // inside at mount
    localStorage.setItem("nlp.rail", "rail");
    const router = renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const nav = document.querySelector(".unit-rail");
    nav.scrollTop = 200;
    linkTop = 159.6; // viewport top -40.4 at scrollTop 200: ceil(40.4) = 41, so scrollTop 159 (round would give 160)
    await act(async () => {
      await router.navigate(`/${units[3].id}`);
    });
    expect(nav.scrollTop).toBe(159);
  });

  it("treats the sticky Expand button's bottom edge as the visible top", async () => {
    expandBottom = 40;
    linkTop = 200; // inside the box and below Expand: no move at mount
    localStorage.setItem("nlp.rail", "rail");
    const router = renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const nav = document.querySelector(".unit-rail");
    expect(nav.scrollTop).toBe(0);
    nav.scrollTop = 100;
    linkTop = 130; // viewport top 30, 10px under Expand's bottom edge (40): scroll up by 10
    await act(async () => {
      await router.navigate(`/${units[3].id}`);
    });
    expect(nav.scrollTop).toBe(90);
  });

  it("observes the rail nav with a ResizeObserver and refits when its callback fires", async () => {
    linkTop = 100; // inside a 400px rail
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const nav = document.querySelector(".unit-rail");
    const [ro] = railObservers();
    expect(railObservers()).toHaveLength(1);
    expect(ro.observed).toEqual([nav]);
    expect(nav.scrollTop).toBe(0);
    railH = 120; // link bottom 160 now past rail bottom 120: scroll by 40
    act(() => ro.trigger());
    expect(nav.scrollTop).toBe(40);
  });

  it("disconnects the ResizeObserver on unmount", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const [ro] = railObservers();
    expect(ro.disconnected).toBe(false);
    cleanup();
    expect(ro.disconnected).toBe(true);
  });

  it("runs without error and still fits once when ResizeObserver is undefined", async () => {
    linkTop = 470; // same geometry as the scroll-down test
    // Layout's topbar observer needs ResizeObserver too, so mount the rail alone.
    globalThis.ResizeObserver = undefined;
    const router = createMemoryRouter([{ path: "/:pageId", element: <UnitRail onExpand={() => {}} /> }], { initialEntries: [`/${SUBJECT_U4}`] });
    render(<RouterProvider router={router} />);
    await screen.findByRole("navigation", { name: "Units" });
    expect(document.querySelector(".unit-rail").scrollTop).toBe(130);
  });

  it("refits when Important only changes while mounted (the important dep)", async () => {
    const user = userEvent.setup();
    linkTop = 100; // inside the box with Important only on: no move at mount
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    const nav = document.querySelector(".unit-rail");
    expect(nav.scrollTop).toBe(0);
    linkTop = 470; // the link's box moves down; only a re-run of the effect can refit it
    await user.click(showAllButton());
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(nav.scrollTop).toBe(130);
  });
});

describe("Expand and stored values", () => {
  it("Expand contents reports aria-expanded false while the rail shows", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(expandButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("Expand sets nlp.rail to open, focuses Contents and brings back the full sidebar", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    await user.click(expandButton());
    expect(localStorage.getItem("nlp.rail")).toBe("open");
    expect(contentsButton()).toHaveAttribute("aria-expanded", "true");
    expect(contentsButton()).toBe(document.activeElement);
    expect(screen.queryByRole("navigation", { name: "Units" })).toBeNull();
    expect(screen.getByRole("navigation", { name: "Contents" })).toBeInTheDocument();
  });

  it("choosing a unit navigates to it and the rail stays", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    const router = renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    await user.click(railLink(units[3]));
    expect(router.state.location.pathname).toBe(`/${units[3].id}`);
    expect(rail()).toBeInTheDocument();
    expect(railLink(units[3])).toHaveAttribute("aria-current", "page");
    expect(contentsButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the Contents button name and reports false while the rail shows", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(contentsButton()).toHaveAttribute("aria-expanded", "false");
    expect(contentsButton().textContent).toBe(""); // icon only: the name is the aria-label
  });

  it("reads the old stored value open as the full sidebar", async () => {
    localStorage.setItem("nlp.rail", "open");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(contentsButton()).toHaveAttribute("aria-expanded", "true");
  });

  it("falls back to open when the stored value is bogus", async () => {
    localStorage.setItem("nlp.rail", "sideways");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(screen.queryByRole("navigation", { name: /^Units/ })).toBeNull();
    expect(contentsButton()).toHaveAttribute("aria-expanded", "true");
  });

  it("reveals the rail when the screen widens after it was narrow", async () => {
    localStorage.setItem("nlp.rail", "rail");
    globalThis.setMedia(NARROW, true);
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    expect(screen.queryByRole("navigation", { name: "Units" })).toBeNull();
    act(() => globalThis.setMedia(NARROW, false));
    expect(rail()).toBeInTheDocument();
  });
});

describe("tab order", () => {
  it("goes Expand first, then each unit link in order, then Settings last", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    contentsButton().focus();
    // Header controls come first (site name, toggles); walk to Expand, bounded.
    for (let i = 0; i < 10 && document.activeElement !== expandButton(); i++) await user.tab();
    expect(expandButton()).toBe(document.activeElement);
    for (const a of railLinks()) {
      await user.tab();
      expect(a).toBe(document.activeElement);
    }
    // Settings footer is DOM-last in the rail: Tab reaches it after the final link. Focus does not open its card (Enter does).
    await user.tab();
    expect(settingsButton()).toBe(document.activeElement);
  });

  it("with Important only on, goes Expand, then Show all, then each unit link", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nlp.rail", "rail");
    localStorage.setItem("nlp.important", "important");
    renderAt(`/${SUBJECT_U4}`);
    await screen.findByRole("main");
    contentsButton().focus();
    for (let i = 0; i < 10 && document.activeElement !== expandButton(); i++) await user.tab();
    expect(expandButton()).toBe(document.activeElement);
    await user.tab();
    expect(showAllButton()).toBe(document.activeElement);
    for (const a of railLinks()) {
      await user.tab();
      expect(a).toBe(document.activeElement);
    }
    // Settings footer is DOM-last in the rail: Tab reaches it after the final link. Focus does not open its card (Enter does).
    await user.tab();
    expect(settingsButton()).toBe(document.activeElement);
  });
});
