import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FigureBoundary } from "./FigureBoundary.jsx";

afterEach(() => vi.restoreAllMocks());

describe("FigureBoundary retry (R85)", () => {
  it("a failed retry keeps focus on Try again and says so", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    const Bad = () => {
      throw new Error("still bad");
    };
    render(
      <FigureBoundary label="x">
        <Bad />
      </FigureBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Tried again. The figure still could not be drawn.");
  });
});
