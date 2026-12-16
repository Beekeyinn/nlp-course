import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import App from "./App.jsx";

describe("App", () => {
  it("renders the shell landmark", async () => {
    render(<App />);
    expect(await screen.findByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Skip to main content" })).toBeInTheDocument();
  });

  it("cleans up between tests (exactly one main)", async () => {
    render(<App />);
    expect(await screen.findAllByRole("main")).toHaveLength(1);
  });

  it("skip link focuses main without changing the hash", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("link", { name: "Skip to main content" }));
    expect(screen.getByRole("main")).toBe(document.activeElement);
    expect(window.location.hash).not.toBe("#main");
  });
});
