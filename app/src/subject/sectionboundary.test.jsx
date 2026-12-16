import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SectionBoundary } from "./SectionBoundary.jsx";

afterEach(() => vi.restoreAllMocks());

function Flaky({ state }) {
  if (state.broken) throw new Error("flaky");
  return <p>section body</p>;
}

describe("SectionBoundary Try again (R85)", () => {
  it("shows the DESIGN text and a Try again button", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <SectionBoundary id="x">
        <Flaky state={{ broken: true }} />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("recovers and moves focus to the section heading", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    const state = { broken: true };
    render(
      <section>
        <h2 id="x-h" tabIndex={-1}>
          Heading
        </h2>
        <SectionBoundary id="x">
          <Flaky state={state} />
        </SectionBoundary>
      </section>,
    );
    state.broken = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("section body")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("heading", { name: "Heading" })).toHaveFocus();
  });

  it("a second failure keeps the same error, the button and its focus, and says so", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    render(
      <SectionBoundary id="x">
        <Flaky state={{ broken: true }} />
      </SectionBoundary>,
    );
    const btn = screen.getByRole("button", { name: "Try again" });
    await user.click(btn);
    expect(screen.getByRole("alert")).toHaveTextContent("flaky");
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Tried again. The section still could not be drawn.");
  });

  it("a load failure offers Reload only (a rejected lazy chunk stays rejected)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Bad = () => {
      throw new Error("Failed to fetch dynamically imported module");
    };
    render(
      <SectionBoundary id="x">
        <Bad />
      </SectionBoundary>,
    );
    expect(screen.getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});
