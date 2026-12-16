import { lazy } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../routes.jsx";

const reloadPage = vi.hoisted(() => vi.fn());
vi.mock("../shell/loadFailure.js", async (orig) => ({ ...(await orig()), reloadPage }));

// The real Layout and the real pathless errorElement route, with the page routes swapped for ones that fail.
function renderFailing(element, path = "/boom") {
  const [root] = routes;
  const guard = root.children[0];
  const router = createMemoryRouter([{ ...root, children: [{ ...guard, children: [{ path: "boom", element }] }] }], { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const Boom = () => {
  throw new Error("page exploded");
};
const BadChunk = lazy(() => Promise.reject(new Error("Failed to fetch dynamically imported module: unit-overview.js")));

let errorSpy;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {}); // React and the router log a caught render error
  reloadPage.mockClear();
});
afterEach(() => errorSpy.mockRestore());

describe("route errorElement (I1)", () => {
  it("the real routes put an errorElement on a pathless child of the Layout route", () => {
    const [root] = routes;
    expect(root.children).toHaveLength(1);
    expect(root.children[0].path).toBeUndefined();
    expect(root.children[0].errorElement).toBeTruthy();
  });

  it("a throwing page shows the friendly message inside the Layout, not the router's default error page", async () => {
    renderFailing(<Boom />);
    const main = within(await screen.findByRole("main"));
    expect(main.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    expect(main.getByRole("alert")).toHaveTextContent("This page could not be shown.");
    expect(main.getByRole("alert")).toHaveTextContent("page exploded");
    expect(screen.queryByText(/Unexpected Application Error/)).toBeNull();
    expect(screen.queryByText(/Hey developer/)).toBeNull();
    // Layout stays: skip link, top bar controls and the sidebar toggle are still there.
    expect(screen.getByRole("link", { name: "Skip to main content" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Contents" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "AIAC 536 NLP Study" })).toBeInTheDocument();
  });

  it("Reload calls the page reload and the link goes to the overview", async () => {
    const user = userEvent.setup();
    renderFailing(<Boom />);
    const main = within(await screen.findByRole("main"));
    expect(main.getByRole("link", { name: "Go to the overview" })).toHaveAttribute("href", "/");
    await user.click(main.getByRole("button", { name: "Reload" }));
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("a rejected lazy chunk (offline, stale deploy) lands on the same page", async () => {
    renderFailing(<BadChunk />);
    const main = within(await screen.findByRole("main"));
    expect(await main.findByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    expect(main.getByRole("alert")).toHaveTextContent("Failed to fetch dynamically imported module");
  });

  it("the link home leaves the error page", async () => {
    const user = userEvent.setup();
    const router = renderFailing(<Boom />);
    await user.click(within(await screen.findByRole("main")).getByRole("link", { name: "Go to the overview" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(screen.queryByRole("heading", { level: 1, name: "Something went wrong" })).toBeNull();
  });
});

describe("Home page title (m3)", () => {
  it("is the site name once, not doubled", async () => {
    const router = createMemoryRouter(routes, { initialEntries: ["/"] });
    render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { level: 1, name: "AIAC 536 NLP Study" });
    await waitFor(() => expect(document.title).toBe("AIAC 536 NLP Study"));
  });
});
