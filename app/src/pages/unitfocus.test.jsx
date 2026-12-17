// Focus when a unit page arrives. The Loading h1 hands focus to the unit's h1 only if it held focus when it unmounted (unitFocus.js carry).
// Each test resets the module graph and holds the lazy UnitOverview import behind a gate, so the Loading state is on screen
// long enough to act in (without the gate the chunk can resolve inside the same act and the cold path never runs).
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pageById, unitById } from "../../../js/curriculum.js";

const U4_TITLE = `Unit 4: ${unitById.u4.title}`;
const STUB_TITLE = `Unit 8: ${unitById.u8.title}`; // shown as the stub once freshApp({ stub: true }) drops its map
const SUBJECT_H1 = pageById["u4-2-3"].title;

// Fresh app modules from one graph. release() lets the held UnitOverview chunk resolve.
// stub: true drops unit 8's concept map from this graph, so /u8 renders the map-less stub (every real unit has a map now).
async function freshApp({ stub = false } = {}) {
  vi.resetModules();
  let release = () => {};
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  vi.doMock("./UnitOverview.jsx", async () => {
    await gate;
    return vi.importActual("./UnitOverview.jsx");
  });
  const { routes } = await import("../routes.jsx");
  if (stub) delete (await import("./unitMaps.js")).unitMaps.u8;
  const { carry } = await import("./unitFocus.js");
  return { routes, carry, release };
}

afterEach(() => {
  vi.doUnmock("./UnitOverview.jsx");
});

function mount(routes, path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const mainH1 = () => within(screen.getByRole("main")).getByRole("heading", { level: 1 });
const loadingStatus = () => within(screen.getByRole("main")).queryByRole("status");

describe("direct first load (nothing focused)", () => {
  it("#/u4 ends with focus on body, not on the unit h1", async () => {
    const { routes, carry, release } = await freshApp();
    mount(routes, "/u4");
    expect(loadingStatus()).toHaveTextContent("Loading…");
    expect(document.activeElement).toBe(document.body);
    release();
    expect(await screen.findByRole("heading", { level: 2, name: "Concept map" })).toBeInTheDocument();
    expect(mainH1()).toHaveTextContent(U4_TITLE);
    expect(document.activeElement).toBe(document.body);
    expect(carry.v).toBe(false);
  });

  it("#/u8 (stub) ends with focus on body too", async () => {
    const { routes, carry, release } = await freshApp({ stub: true });
    mount(routes, "/u8");
    expect(loadingStatus()).not.toBeNull();
    release();
    await waitFor(() => expect(loadingStatus()).toBeNull());
    expect(mainH1()).toHaveTextContent(STUB_TITLE);
    expect(document.activeElement).toBe(document.body);
    expect(carry.v).toBe(false);
  });
});

describe("cold navigation", () => {
  it("by link click (Contents, then Unit overview) ends with the final unit h1 focused", async () => {
    const user = userEvent.setup();
    const { routes, carry, release } = await freshApp();
    mount(routes, "/u4-2-3");
    await screen.findByRole("heading", { level: 1, name: SUBJECT_H1 });

    await user.click(screen.getByRole("button", { name: "Contents" }));
    await user.click(screen.getByRole("link", { name: "Unit overview" }));
    // Loading h1 holds focus while the chunk is held.
    expect(loadingStatus()).not.toBeNull();
    expect(mainH1()).toHaveTextContent(U4_TITLE);
    await waitFor(() => expect(document.activeElement).toBe(mainH1()));

    release();
    expect(await screen.findByRole("heading", { level: 2, name: "Concept map" })).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).toBe(mainH1()));
    expect(mainH1()).toHaveTextContent(U4_TITLE);
    expect(carry.v).toBe(false);
  });

  it("to /u8 (stub) ends with the stub h1 focused", async () => {
    const { routes, carry, release } = await freshApp({ stub: true });
    const router = mount(routes, "/u4-2-3");
    await screen.findByRole("heading", { level: 1, name: SUBJECT_H1 });

    await act(async () => {
      await router.navigate("/u8");
    });
    expect(loadingStatus()).not.toBeNull();
    release();
    await waitFor(() => expect(loadingStatus()).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(mainH1()));
    expect(mainH1()).toHaveTextContent(STUB_TITLE);
    expect(carry.v).toBe(false);
  });
});

describe("focus elsewhere is never stolen", () => {
  it("focus moved to Contents while the unit chunk loads stays there when the page arrives", async () => {
    const { routes, carry, release } = await freshApp();
    const router = mount(routes, "/u4-2-3");
    await screen.findByRole("heading", { level: 1, name: SUBJECT_H1 });

    await act(async () => {
      await router.navigate("/u4");
    });
    expect(loadingStatus()).not.toBeNull();
    const contents = screen.getByRole("button", { name: "Contents" });
    act(() => contents.focus());

    release();
    expect(await screen.findByRole("heading", { level: 2, name: "Concept map" })).toBeInTheDocument();
    expect(document.activeElement).toBe(contents);
    expect(carry.v).toBe(false);
  });
});
