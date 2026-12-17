// Sidebar icon: open/closed glyph, decorative svg, button names unchanged.
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { routes } from "../routes.jsx";
import { SidebarIcon } from "./SidebarIcon.jsx";

const NARROW = "(max-width: 48rem)";
const renderAt = (path) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
const reset = () => {
  cleanup();
  localStorage.clear();
  globalThis.setMedia(NARROW, false);
};
beforeEach(reset);
afterEach(reset);

const iconOf = (button) => button.querySelector("svg");
const OPEN_CHEVRON = "m16 15-3-3 3-3"; // hide: points left
const CLOSED_CHEVRON = "m14 9 3 3-3 3"; // show: points right
const DIVIDER = "M9 3v18";

describe("SidebarIcon geometry", () => {
  it("is a 1.5rem decorative svg drawn in currentColor", () => {
    const { container } = render(<SidebarIcon open />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "1.5rem");
    expect(svg).toHaveAttribute("height", "1.5rem");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
  });

  it("draws the frame rect and the divider, the same in both states", () => {
    for (const open of [true, false]) {
      const { container, unmount } = render(<SidebarIcon open={open} />);
      const rect = container.querySelector("rect");
      expect(rect).toHaveAttribute("x", "3");
      expect(rect).toHaveAttribute("y", "3");
      expect(rect).toHaveAttribute("width", "18");
      expect(rect).toHaveAttribute("height", "18");
      expect(rect).toHaveAttribute("rx", "2");
      const divider = [...container.querySelectorAll("path")].find((p) => p.getAttribute("d") === DIVIDER);
      expect(divider, `divider present when open=${open}`).toBeDefined();
      unmount();
    }
  });
});

describe("SidebarIcon chevron per state", () => {
  it("open draws the left chevron and no right chevron", () => {
    const { container } = render(<SidebarIcon open />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("data-state", "open");
    const ds = [...svg.querySelectorAll("path")].map((p) => p.getAttribute("d"));
    expect(ds).toHaveLength(2);
    expect(ds).toContain(OPEN_CHEVRON);
    expect(ds).not.toContain(CLOSED_CHEVRON);
  });

  it("closed draws the right chevron and no left chevron", () => {
    const { container } = render(<SidebarIcon open={false} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("data-state", "closed");
    const ds = [...svg.querySelectorAll("path")].map((p) => p.getAttribute("d"));
    expect(ds).toHaveLength(2);
    expect(ds).toContain(CLOSED_CHEVRON);
    expect(ds).not.toContain(OPEN_CHEVRON);
  });

  it("swapping open and closed in place changes the chevron path", () => {
    const { container, rerender } = render(<SidebarIcon open />);
    rerender(<SidebarIcon open={false} />);
    const ds = [...container.querySelectorAll("path")].map((p) => p.getAttribute("d"));
    expect(ds).toContain(CLOSED_CHEVRON);
    expect(ds).not.toContain(OPEN_CHEVRON);
  });
});

describe("Contents and Expand buttons carry the icon", () => {
  it("Contents: name stays, no text, title matches, icon follows aria-expanded", async () => {
    const user = userEvent.setup();
    globalThis.setMedia(NARROW, true);
    renderAt("/u4-2-3");
    const btn = await screen.findByRole("button", { name: "Contents" });
    expect(btn.textContent).toBe("");
    expect(btn).toHaveAttribute("title", "Contents");
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(iconOf(btn)).toHaveAttribute("aria-hidden", "true");
    expect(iconOf(btn)).toHaveAttribute("data-state", "closed");
    await user.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(iconOf(btn)).toHaveAttribute("data-state", "open");
  });

  it("Contents on a wide screen: open sidebar shows the open glyph, rail shows closed", async () => {
    const user = userEvent.setup();
    renderAt("/u4-2-3");
    const btn = await screen.findByRole("button", { name: "Contents" });
    expect(iconOf(btn)).toHaveAttribute("data-state", "open");
    await user.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(iconOf(btn)).toHaveAttribute("data-state", "closed");
  });

  it("Expand contents: name stays, no text, closed glyph, decorative svg", async () => {
    localStorage.setItem("nlp.rail", "rail");
    renderAt("/u4-2-3");
    const btn = await screen.findByRole("button", { name: "Expand contents" });
    expect(btn.textContent).toBe("");
    expect(btn).toHaveAttribute("title", "Expand contents");
    expect(iconOf(btn)).toHaveAttribute("aria-hidden", "true");
    expect(iconOf(btn)).toHaveAttribute("data-state", "closed");
    expect(iconOf(btn).querySelector("path[d='" + CLOSED_CHEVRON + "']")).not.toBeNull();
  });
});
