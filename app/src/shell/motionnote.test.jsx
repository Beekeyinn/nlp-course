import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { routes } from "../routes.jsx";

// Reduced-motion note beside the switch, and the switch reading the OS setting (R84).
const NOTE = "Reduced: every figure shows each step at once. Use Back and Next to move through it.";
const OS = "(prefers-reduced-motion: reduce)";

function renderHome() {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/"] })} />);
  return screen.findByRole("button", { name: "Reduce motion" });
}
const reset = () => {
  localStorage.clear();
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.theme;
  globalThis.setMedia(OS, false);
};
beforeEach(reset);
afterEach(reset);

describe("the note", () => {
  it("is absent while motion is full, and the switch has no description", async () => {
    const btn = await renderHome();
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(btn).not.toHaveAttribute("aria-describedby");
  });

  it("appears with the exact text when the switch is turned on, and is its description", async () => {
    const user = userEvent.setup();
    const btn = await renderHome();
    await user.click(btn);
    const note = screen.getByText(NOTE);
    expect(note.textContent).toBe(NOTE);
    expect(note.closest("header")).not.toBeNull();
    expect(btn).toHaveAttribute("aria-describedby", note.id);
    expect(btn).toHaveAccessibleDescription(NOTE);
    expect(note).not.toHaveAttribute("role", "tooltip"); // visible text, not a tooltip
    expect(note).toBeVisible();

    await user.click(btn);
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(btn).not.toHaveAttribute("aria-describedby");
  });

  it("shows on load when the stored choice is reduced", async () => {
    localStorage.setItem("nlp.motion", "reduced");
    const btn = await renderHome();
    expect(screen.getByText(NOTE)).toBeInTheDocument();
    expect(btn).toHaveAccessibleDescription(NOTE);
  });
});

describe("the operating system setting", () => {
  it("is shown by the switch when the student has not chosen: on, pressed, with the note", async () => {
    globalThis.setMedia(OS, true);
    const btn = await renderHome();
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveTextContent(/^Reduce motion: on$/);
    expect(btn).toHaveAccessibleName("Reduce motion");
    expect(screen.getByText(NOTE)).toBeInTheDocument();
    expect(localStorage.getItem("nlp.motion")).toBeNull(); // reading the OS stores nothing
  });

  it("is locked on: aria-disabled, still focusable, says why, and a click changes nothing", async () => {
    globalThis.setMedia(OS, true);
    const user = userEvent.setup();
    const btn = await renderHome();
    expect(btn).toHaveAttribute("aria-disabled", "true");
    expect(btn).not.toBeDisabled();
    expect(btn).toHaveAccessibleDescription(`${NOTE} Your device asks for reduced motion, so this stays on.`);
    await user.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("nlp.motion")).toBeNull();
    expect(screen.getByText("Your device asks for reduced motion, so it stays on", { selector: "[role=status]" })).toBeInTheDocument();
    btn.focus();
    expect(btn).toHaveFocus();
  });

  it("follows the OS live, both ways", async () => {
    const btn = await renderHome();
    expect(btn).toHaveAttribute("aria-pressed", "false");
    act(() => globalThis.setMedia(OS, true));
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(NOTE)).toBeInTheDocument();
    act(() => globalThis.setMedia(OS, false));
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it("the site switch stays on after the OS turns reduction off", async () => {
    localStorage.setItem("nlp.motion", "reduced");
    globalThis.setMedia(OS, true);
    const btn = await renderHome();
    act(() => globalThis.setMedia(OS, false));
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).not.toHaveAttribute("aria-disabled");
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });
});
