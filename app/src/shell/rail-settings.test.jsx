// Rail Settings footer: hover timing, focus, pin, Escape, outside press, Tab-away, ARIA, toggles, OS lock.
// Expected values come from js/curriculum.js and js/importance.js, never typed.
// Hover delays run on fake timers with dispatched pointer events: user-event waits on setTimeout, which hangs under vitest fake timers.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subjectsOf, topicById } from "../../../js/curriculum.js";
import { isImportantTopic } from "../../../js/importance.js";
import { routes } from "../routes.jsx";
import { HOVER_CLOSE_MS, HOVER_OPEN_MS, RailSettings } from "./RailSettings.jsx";
import { ImportantIcon, MotionIcon, ThemeIcon } from "./SettingsIcons.jsx";

const NARROW = "(max-width: 48rem)";
const OS_QUERY = "(prefers-reduced-motion: reduce)";
const SUBJECT = subjectsOf("u4")[0].id;
const IMPORTANT_COUNT = Object.keys(topicById).filter(isImportantTopic).length;
const IMPORTANT_ON_TEXT = `Contents and unit pages now show important topics only (${IMPORTANT_COUNT} topics)`;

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
  globalThis.setMedia(OS_QUERY, false);
});
afterEach(() => {
  vi.useRealTimers();
  reset();
  globalThis.setMedia(NARROW, false);
  globalThis.setMedia(OS_QUERY, false);
});

// Render the rail on the subject page (real timers: the page loads lazily).
async function setup() {
  localStorage.setItem("nlp.rail", "rail");
  renderAt(`/${SUBJECT}`);
  await screen.findByRole("main");
  await screen.findByRole("navigation", { name: "Units" });
  return userEvent.setup();
}

const railWrap = () => document.querySelector(".rail-wrap");
const settingsBtn = () => within(railWrap()).getByRole("button", { name: "Settings" });
const card = () => railWrap().querySelector(".rail-card");
const cardGroup = () => within(railWrap()).queryByRole("group", { name: "Settings" });
const tool = (name) => within(card()).getByRole("button", { name });
const liveText = () => document.querySelector('[role="status"][aria-live="polite"]').textContent;
const railNav = () => screen.getByRole("navigation", { name: /^Units(, important only)?$/ });
// Pin by click without a pointer hover: focus, then click. No hover timer runs.
const pinByClick = () => {
  act(() => settingsBtn().focus());
  fireEvent.click(settingsBtn());
};
const openByClick = (user) => user.click(settingsBtn());
// Outside press: pointerdown on the page, focus leaves the button (Safari skips the focus step; pointerdown still closes).
const pressOutside = () => {
  fireEvent.pointerDown(document.body);
  act(() => settingsBtn().blur());
};

// Pointer events as React sees them. relatedTarget null = pointer came from or went to outside the window.
// jsdom has no PointerEvent: pointerType is attached by hand.
function pointer(el, type, { pointerType = "mouse", related = null } = {}) {
  const ev = new MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget: related });
  Object.defineProperty(ev, "pointerType", { value: pointerType });
  act(() => {
    el.dispatchEvent(ev);
  });
}
const hoverIn = (el, opts) => pointer(el, "pointerover", opts);
const hoverOut = (el, opts) => pointer(el, "pointerout", opts);
// Pointer moves from one element to another: out of the first, into the second.
function move(from, to) {
  pointer(from, "pointerout", { related: to });
  pointer(to, "pointerover", { related: from });
}
const tick = (ms) => act(() => vi.advanceTimersByTime(ms));

describe("hover intent (fake timers)", () => {
  beforeEach(async () => {
    await setup();
    vi.useFakeTimers();
  });

  it("opens 120ms after the pointer rests on the button, not before", () => {
    hoverIn(settingsBtn());
    tick(HOVER_OPEN_MS - 1);
    expect(card()).toBeNull();
    tick(1);
    expect(card()).not.toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes 250ms after the pointer leaves, not before", () => {
    hoverIn(settingsBtn());
    tick(HOVER_OPEN_MS);
    hoverOut(settingsBtn());
    tick(HOVER_CLOSE_MS - 1);
    expect(card()).not.toBeNull();
    tick(1);
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });

  it("moving from the button onto the card keeps it open however long the pointer stays", () => {
    hoverIn(settingsBtn());
    tick(HOVER_OPEN_MS);
    move(settingsBtn(), tool("Reduce motion"));
    tick(1000);
    expect(card()).not.toBeNull();
    hoverOut(tool("Reduce motion"));
    tick(HOVER_CLOSE_MS);
    expect(card()).toBeNull();
  });

  it("a quick pass over the button does not open it", () => {
    hoverIn(settingsBtn());
    tick(HOVER_OPEN_MS - 50);
    hoverOut(settingsBtn());
    tick(HOVER_CLOSE_MS * 2);
    expect(card()).toBeNull();
  });

  it("a touch pointer does not open the card on hover", () => {
    hoverIn(settingsBtn(), { pointerType: "touch" });
    tick(1000);
    expect(card()).toBeNull();
  });

  it("a pen pointer hovers like a mouse", () => {
    hoverIn(settingsBtn(), { pointerType: "pen" });
    tick(HOVER_OPEN_MS);
    expect(card()).not.toBeNull();
  });

  it("Escape with a hover-only open (focus on the page) closes it and stays shut until the pointer returns", () => {
    hoverIn(settingsBtn());
    tick(HOVER_OPEN_MS);
    expect(card()).not.toBeNull();
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(card()).toBeNull();
    expect(document.activeElement).not.toBe(settingsBtn()); // focus was not inside: nothing moves
    tick(5000);
    expect(card()).toBeNull();
    hoverOut(settingsBtn());
    tick(HOVER_CLOSE_MS);
    hoverIn(settingsBtn());
    tick(HOVER_OPEN_MS);
    expect(card()).not.toBeNull();
  });

  it("pinned card stays open after the pointer leaves when focus is outside (the pin alone holds it)", () => {
    pinByClick();
    act(() => settingsBtn().blur()); // focus outside the card: only `sticky` can keep it open
    expect(document.activeElement).not.toBe(settingsBtn());
    hoverOut(settingsBtn());
    tick(HOVER_CLOSE_MS * 4);
    expect(card()).not.toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "true");
  });

  it("unmount with a hover-open timer pending: no throw and no update afterwards", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    hoverIn(settingsBtn()); // open timer pending
    tick(HOVER_OPEN_MS - 1);
    cleanup(); // unmount before it fires
    expect(() => tick(HOVER_OPEN_MS * 2)).not.toThrow();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("touch: hover is ignored, a tap opens, a second tap closes, with no timer flicker", () => {
    const btn = settingsBtn();
    pointer(btn, "pointerover", { pointerType: "touch" });
    tick(HOVER_OPEN_MS * 2);
    expect(card()).toBeNull(); // touch never opens on hover
    fireEvent.click(btn); // the tap arrives as click
    expect(card()).not.toBeNull();
    pointer(btn, "pointerout", { pointerType: "touch" }); // finger lifts: no close timer
    tick(HOVER_CLOSE_MS * 4);
    expect(card()).not.toBeNull();
    fireEvent.click(btn); // second tap closes
    expect(card()).toBeNull();
    tick(HOVER_CLOSE_MS * 4);
    expect(card()).toBeNull();
    expect(btn).toHaveAttribute("aria-expanded", "false");
  });
});

describe("keyboard focus and pin", () => {
  async function focusSettingsByTab(user) {
    act(() => screen.getByRole("button", { name: "Contents" }).focus());
    for (let i = 0; i < 40 && document.activeElement !== settingsBtn(); i++) await user.tab();
    expect(document.activeElement).toBe(settingsBtn());
  }

  it("focus alone does not open the card; Tab onto Settings leaves it shut", async () => {
    const user = await setup();
    await focusSettingsByTab(user);
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });

  it("Tab moves into the card (after Enter on Settings) and it stays open; Tab out of the card closes it", async () => {
    const user = await setup();
    await focusSettingsByTab(user);
    await user.keyboard("{Enter}"); // Enter opens and pins; Tab alone never reaches the card
    expect(card()).not.toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(tool("Reduce motion"));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(tool("Important only"));
    expect(card()).not.toBeNull();
    await user.tab();
    expect(document.activeElement.closest(".rail-wrap")).toBeNull();
    expect(card()).toBeNull();
  });

  it("Enter on the focused button opens and pins the card; a second Enter closes it", async () => {
    const user = await setup();
    await focusSettingsByTab(user);
    expect(card()).toBeNull();
    await user.keyboard("{Enter}");
    expect(card()).not.toBeNull();
    await user.keyboard("{Enter}"); // pinned -> shut
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });

  it("first click pins the card open, a second click closes it", async () => {
    const user = await setup();
    await openByClick(user);
    expect(card()).not.toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "true");
    await user.click(settingsBtn());
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });

  it("an outside press closes a pinned card at once", async () => {
    await setup();
    pinByClick();
    expect(card()).not.toBeNull();
    pressOutside();
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });

  it("Tab past the last tool of a pinned card closes it", async () => {
    await setup();
    pinByClick();
    act(() => tool("Reduce motion").focus());
    act(() => tool("Switch to light theme").focus());
    act(() => tool("Important only").focus());
    expect(card()).not.toBeNull();
    act(() => document.getElementById("main").focus()); // out of the region, as Tab would move it
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Escape (focus inside)", () => {
  it("from a card button closes the card and returns focus to Settings", async () => {
    const user = await setup();
    pinByClick();
    await user.tab(); // into the card: Reduce motion
    expect(document.activeElement).toBe(tool("Reduce motion"));
    await user.keyboard("{Escape}");
    expect(card()).toBeNull();
    expect(document.activeElement).toBe(settingsBtn());
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });

  it("with focus still on Settings it stays shut", async () => {
    const user = await setup();
    pinByClick();
    await user.keyboard("{Escape}");
    expect(card()).toBeNull();
    await user.keyboard("{Shift}");
    expect(card()).toBeNull();
  });

  it("stays shut when focus leaves and comes back: a fresh focus entry does not reopen it", async () => {
    const user = await setup();
    pinByClick();
    await user.keyboard("{Escape}");
    await user.tab(); // leaves the region: Settings is the last focusable in the rail
    expect(card()).toBeNull();
    await user.tab({ shift: true }); // back onto Settings: focus alone does not open
    expect(document.activeElement).toBe(settingsBtn());
    expect(card()).toBeNull();
    await user.keyboard("{Enter}"); // only Enter (or a click or hover) reopens it
    expect(card()).not.toBeNull();
  });
});

describe("ARIA wiring", () => {
  it("closed: aria-expanded false, no aria-controls, no group in the DOM", async () => {
    await setup();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
    expect(settingsBtn()).not.toHaveAttribute("aria-controls");
    expect(cardGroup()).toBeNull();
  });

  it("open: aria-expanded true, aria-controls names the group, group is named Settings", async () => {
    const user = await setup();
    await openByClick(user);
    const group = cardGroup();
    expect(group).toBeInTheDocument();
    expect(group).toHaveAttribute("role", "group");
    expect(group).toHaveAccessibleName("Settings");
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "true");
    expect(settingsBtn()).toHaveAttribute("aria-controls", group.id);
    expect(document.getElementById(settingsBtn().getAttribute("aria-controls"))).toBe(group);
  });

  it("the Settings button is named Settings with a matching title", async () => {
    await setup();
    expect(settingsBtn()).toHaveAttribute("title", "Settings");
    expect(settingsBtn()).toHaveAccessibleName("Settings");
  });

  it("Settings is the last focusable element in the rail", async () => {
    await setup();
    const focusables = [...railWrap().querySelectorAll("button, a[href]")];
    expect(focusables.at(-1)).toBe(settingsBtn());
  });
});

describe("the three icon toggles", () => {
  it("names and states are as specified; aria-label equals title", async () => {
    const user = await setup();
    await openByClick(user);
    const motion = tool("Reduce motion");
    const theme = tool("Switch to light theme");
    const important = tool("Important only");
    for (const b of [motion, theme, important]) expect(b).toHaveAttribute("title", b.getAttribute("aria-label"));
    expect(motion).toHaveAttribute("aria-pressed", "false");
    expect(important).toHaveAttribute("aria-pressed", "false");
    expect(theme).not.toHaveAttribute("aria-pressed");
  });

  it("no aria-disabled when the OS does not lock motion", async () => {
    const user = await setup();
    await openByClick(user);
    expect(tool("Reduce motion")).not.toHaveAttribute("aria-disabled");
  });

  it("no visible text inside the card: textContent is empty", async () => {
    const user = await setup();
    await openByClick(user);
    expect(card().textContent).toBe("");
  });

  it("Reduce motion: pressed on/off, sets then clears the site switch, announces each change", async () => {
    const user = await setup();
    await openByClick(user);
    await user.click(tool("Reduce motion"));
    expect(document.documentElement.dataset.motion).toBe("reduced");
    expect(tool("Reduce motion")).toHaveAttribute("aria-pressed", "true");
    expect(liveText()).toBe("Motion reduced");
    await user.click(tool("Reduce motion"));
    expect(document.documentElement.dataset.motion).toBeUndefined();
    expect(tool("Reduce motion")).toHaveAttribute("aria-pressed", "false");
    expect(liveText()).toBe("Motion on");
  });

  it("theme: name follows the target theme, sets the attribute, announces, no aria-pressed", async () => {
    const user = await setup();
    await openByClick(user);
    await user.click(tool("Switch to light theme"));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(liveText()).toBe("Light theme on");
    expect(tool("Switch to dark theme")).not.toHaveAttribute("aria-pressed");
    await user.click(tool("Switch to dark theme"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(liveText()).toBe("Dark theme on");
  });

  it("Important only: pressed state, stored mode, announces the setter's text, renames the rail", async () => {
    const user = await setup();
    await openByClick(user);
    expect(railNav()).toHaveAccessibleName("Units");
    await user.click(tool("Important only"));
    expect(tool("Important only")).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("nlp.important")).toBe("important");
    await waitFor(() => expect(liveText()).toBe(IMPORTANT_ON_TEXT));
    expect(railNav()).toHaveAccessibleName("Units, important only");
    expect(within(railWrap()).getByRole("button", { name: "Show all units, turn off Important only" })).toBeInTheDocument();
    await user.click(tool("Important only"));
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(tool("Important only")).toHaveAttribute("aria-pressed", "false");
    expect(railNav()).toHaveAccessibleName("Units");
  });

  it("the rail's Show all button and the Important only toggle stay in step", async () => {
    const user = await setup();
    await openByClick(user);
    await user.click(tool("Important only"));
    await user.click(within(railWrap()).getByRole("button", { name: "Show all units, turn off Important only" }));
    expect(localStorage.getItem("nlp.important")).toBe("full");
    expect(card()).toBeNull(); // Show all moves focus to Expand (outside the card): the card closes as focus leaves
    await user.click(settingsBtn());
    expect(tool("Important only")).toHaveAttribute("aria-pressed", "false");
  });
});

describe("OS-locked reduced motion", () => {
  it("aria-disabled, focusable, described by the lock note; a press announces why it stays on", async () => {
    globalThis.setMedia(OS_QUERY, true);
    const user = await setup();
    await openByClick(user);
    const motion = tool("Reduce motion");
    expect(motion).toHaveAttribute("aria-disabled", "true");
    expect(motion).toHaveAttribute("aria-pressed", "true");
    expect(motion).not.toBeDisabled();
    expect(motion).toHaveAccessibleDescription(expect.stringContaining("Your device asks for reduced motion, so this stays on."));
    await user.click(motion);
    expect(liveText()).toBe("Your device asks for reduced motion, so it stays on");
    expect(document.documentElement.dataset.motion).toBeUndefined();
    expect(localStorage.getItem("nlp.motion")).toBeNull();
  });
});

describe("outside press without focus (Safari path)", () => {
  it("a click that does not focus opens the card; a pointerdown on the heading alone closes it", async () => {
    await setup();
    fireEvent.click(settingsBtn()); // Safari: a click on a button does not focus it
    expect(card()).not.toBeNull();
    expect(document.activeElement).not.toBe(settingsBtn());
    const h1 = document.querySelector("main h1");
    expect(h1).not.toBeNull();
    fireEvent.pointerDown(h1); // only the pointerdown listener can close it here: no blur runs
    expect(card()).toBeNull();
    expect(settingsBtn()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("icon glyph states", () => {
  it("MotionIcon: the slash is drawn only when reduced, and the state attribute follows", () => {
    const { container, unmount } = render(<MotionIcon reduced />);
    expect(container.querySelector('[data-icon="motion"]')).toHaveAttribute("data-state", "reduced");
    expect(container.querySelector('path[d="M4 4l16 16"]')).not.toBeNull();
    unmount();
    const full = render(<MotionIcon reduced={false} />);
    expect(full.container.querySelector('[data-icon="motion"]')).toHaveAttribute("data-state", "full");
    expect(full.container.querySelector('path[d="M4 4l16 16"]')).toBeNull();
  });

  it("ThemeIcon: sun (a circle) while dark, moon (the crescent path) while light", () => {
    const dark = render(<ThemeIcon theme="dark" />);
    expect(dark.container.querySelector('[data-icon="theme"]')).toHaveAttribute("data-state", "dark");
    expect(dark.container.querySelector("circle")).not.toBeNull();
    expect(dark.container.querySelector('path[d^="M12 3a6 6"]')).toBeNull();
    dark.unmount();
    const light = render(<ThemeIcon theme="light" />);
    expect(light.container.querySelector('[data-icon="theme"]')).toHaveAttribute("data-state", "light");
    expect(light.container.querySelector("circle")).toBeNull();
    expect(light.container.querySelector('path[d^="M12 3a6 6"]')).not.toBeNull();
  });

  it("ImportantIcon: data-on and data-state toggle with the mode; the inner dot is always drawn", () => {
    const off = render(<ImportantIcon on={false} />);
    const offSvg = off.container.querySelector('[data-icon="important"]');
    expect(offSvg).toHaveAttribute("data-state", "off");
    expect(offSvg).not.toHaveAttribute("data-on");
    expect(offSvg.querySelector(".rail-imp-dot")).not.toBeNull();
    off.unmount();
    const on = render(<ImportantIcon on />);
    const onSvg = on.container.querySelector('[data-icon="important"]');
    expect(onSvg).toHaveAttribute("data-state", "on");
    expect(onSvg).toHaveAttribute("data-on");
    expect(onSvg.querySelector(".rail-imp-dot")).not.toBeNull();
  });
});

describe("reduced motion from the site switch", () => {
  it("Reduce motion is described by the motion note, not the OS lock note, and is not aria-disabled", async () => {
    localStorage.setItem("nlp.motion", "reduced"); // site switch on; OS not asking
    const user = await setup();
    await openByClick(user);
    const motion = tool("Reduce motion");
    expect(motion).toHaveAttribute("aria-pressed", "true");
    expect(motion).toHaveAttribute("aria-describedby", "motion-note");
    expect(motion).not.toHaveAttribute("aria-disabled");
    expect(document.getElementById("motion-note")).not.toBeNull();
    expect(document.getElementById("motion-why")).toBeNull();
  });
});

describe("RailSettings without settings", () => {
  it("renders nothing when the settings prop is missing", () => {
    const { container } = render(<RailSettings settings={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("landmark", () => {
  it("exactly one complementary landmark named Collapsed sidebar when the rail shows, and it is the rail wrapper", async () => {
    await setup();
    const named = screen.getAllByRole("complementary", { name: "Collapsed sidebar" });
    expect(named).toHaveLength(1);
    expect(named[0]).toBe(railWrap());
    expect(railWrap().tagName).toBe("ASIDE");
  });
});
