import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../figures/FigureBoundary.jsx";
import { SectionBoundary } from "../subject/SectionBoundary.jsx";
import { isLoadFailure } from "./loadFailure.js";

const reloadPage = vi.hoisted(() => vi.fn());
vi.mock("./loadFailure.js", async (orig) => ({ ...(await orig()), reloadPage }));

const thrower = (message, name = "Error") => () => {
  throw Object.assign(new Error(message), { name });
};

let errorSpy;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  reloadPage.mockClear();
});
afterEach(() => errorSpy.mockRestore());

describe("isLoadFailure", () => {
  it.each([
    "Failed to fetch dynamically imported module: https://x/assets/a.js",
    "error loading dynamically imported module",
    "Importing a module script failed.",
    "Loading chunk 12 failed.",
  ])("recognises %s", (m) => expect(isLoadFailure(new Error(m))).toBe(true));

  it("recognises a ChunkLoadError by name", () => {
    expect(isLoadFailure(Object.assign(new Error("x"), { name: "ChunkLoadError" }))).toBe(true);
  });

  it.each([new Error("fill: missing value s.k"), undefined, null, "text"])("ignores %s", (e) => expect(isLoadFailure(e)).toBe(false));
});

describe("FigureBoundary on a load failure (m9)", () => {
  it("offers Reload the page instead of a Try again that cannot recover a rejected React.lazy", async () => {
    const user = userEvent.setup();
    const Bad = thrower("Failed to fetch dynamically imported module: fig.js");
    render(
      <FigureBoundary>
        <Bad />
      </FigureBoundary>,
    );
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Reload the page" }));
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("keeps Try again for any other error", () => {
    const Bad = thrower("fill: missing value");
    render(
      <FigureBoundary>
        <Bad />
      </FigureBoundary>,
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reload the page" })).toBeNull();
  });
});

describe("SectionBoundary on a load failure (m9)", () => {
  it("offers Reload the page for a load failure only", async () => {
    const user = userEvent.setup();
    const Bad = thrower("Importing a module script failed.");
    const { unmount } = render(
      <SectionBoundary id="x">
        <Bad />
      </SectionBoundary>,
    );
    await user.click(screen.getByRole("button", { name: "Reload the page" }));
    expect(reloadPage).toHaveBeenCalledTimes(1);
    unmount();

    const Other = thrower("fill: missing value");
    render(
      <SectionBoundary id="y">
        <Other />
      </SectionBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    expect(screen.queryByRole("button", { name: "Reload the page" })).toBeNull();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
