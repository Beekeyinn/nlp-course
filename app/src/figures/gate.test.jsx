import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRef } from "react";
import { enter, installIO, leave, watching } from "../test/intersection.js";
import { useNear } from "./canvas/useNear.js";
import Konva2D from "./canvas/Konva2D.jsx";
import Rotate3D from "./three/Rotate3D.jsx";

// Gate (useNear): chunks record import in their factory; webglOk is a spy. Chunks load once per file: pending tests stay first.
const loaded = vi.hoisted(() => ({ konva: 0, scene: 0, konvaCalls: [], sceneCalls: [] }));
vi.mock("./canvas/KonvaStage.jsx", async () => {
  loaded.konva += 1;
  const { createElement } = await import("react");
  return {
    default: function KonvaStageMock(props) {
      loaded.konvaCalls.push(props);
      return createElement("span", { "data-testid": "konva-stage" });
    },
  };
});
vi.mock("./three/SceneCanvas.jsx", async () => {
  loaded.scene += 1;
  const { createElement } = await import("react");
  return {
    default: function SceneCanvasMock(props) {
      loaded.sceneCalls.push(props);
      return createElement("span", { "data-testid": "scene-canvas" });
    },
  };
});
// The probe is the exported webglOk: wrapped, not replaced, so the real probe still runs when the gate opens.
vi.mock("./three/Scene.jsx", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, webglOk: vi.fn(actual.webglOk) };
});
const { webglOk } = await import("./three/Scene.jsx");

const sheet = document.createElement("style");
const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
beforeEach(() => {
  loaded.konvaCalls.length = 0;
  loaded.sceneCalls.length = 0;
  webglOk.mockClear();
  // jsdom has no WebGL2 class; a browser that has it reads "pending" only from the observer (noGl checks the class while far).
  globalThis.WebGL2RenderingContext ??= class WebGL2RenderingContext {};
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => null });
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => 320 });
  sheet.textContent = ":root { --c-w: #b88cff; --c-q: #5fb0ff; --ink: #111; --ink-muted: #555; --font-mono: monospace; --font-sans: sans-serif; }";
  document.head.append(sheet);
});
afterEach(() => {
  Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
  sheet.remove();
  delete navigator.connection;
  delete globalThis.WebGL2RenderingContext;
  installIO({ open: true });
  vi.restoreAllMocks();
});

const root = () => document.querySelector("figure.gfx, .gfx");
const pendingBox = () => document.querySelector(".gfx-pending");

const TABLE = (
  <table>
    <caption>Loss by step</caption>
    <tbody>
      <tr>
        <th scope="row">Step 1</th>
        <td>9</td>
      </tr>
    </tbody>
  </table>
);

const konvaBase = {
  label: "Loss during gradient descent",
  caption: "Each point is one update.",
  describe: "Step 1: weight 0, loss 9.",
  viewBox: [320, 180],
  shapes: [{ type: "circle", x: 30, y: 60, r: 4, colour: "--c-w", fill: true }],
  legend: [{ id: "loss", label: "Loss", value: "9", swatch: "--ink", shape: "dot" }],
  fallback: TABLE,
  steps: 4,
  step: 0,
  onStep: () => {},
};

const rotateBase = {
  label: "Three vectors in space",
  caption: "Drag to turn the space, or use the arrow keys.",
  describe: "The cosine of q and d1 is 0.9.",
  axes: { x: "x", y: "y", z: "z" },
  vectors: [{ id: "q", label: "q", to: [0.9, 0.4, 0.2], colour: "--c-q" }],
  points: [],
  fallback: TABLE,
};

// Pending: the observer reports "far" on observe, so the gate stays shut.
describe("pending: the figure waits until it is near", () => {
  beforeEach(() => {
    installIO({ open: false });
  });

  it("Rotate3D shows only the plain table in .gfx-pending: no stage, controls, hint, note or view line", () => {
    render(<Rotate3D {...rotateBase} />);
    expect(pendingBox()).toContainElement(screen.getByRole("table"));
    expect(root().querySelector(".gfx-stage")).not.toHaveAttribute("tabindex");
    expect(screen.queryByRole("group", { name: "Three vectors in space, 3D view" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Change the view" })).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector(".gfx-hint")).toBeNull();
    expect(document.querySelector(".gfx-note")).toBeNull();
    expect(document.querySelector(".gfx-state")).toBeNull();
    // Describe and legend are text, so they stay (the figure still says what it shows).
    expect(screen.getByText("The cosine of q and d1 is 0.9.")).toBeInTheDocument();
  });

  it("Rotate3D never imports the scene chunk and never probes WebGL while pending", async () => {
    render(<Rotate3D {...rotateBase} />);
    await act(async () => {});
    expect(loaded.scene).toBe(0);
    expect(loaded.sceneCalls).toHaveLength(0);
    expect(webglOk).not.toHaveBeenCalled();
    expect(HTMLCanvasElement.prototype.getContext).not.toHaveBeenCalledWith("webgl2");
  });

  it("Konva2D shows the plain table in the box and never imports the stage chunk", async () => {
    render(<Konva2D {...konvaBase} />);
    await act(async () => {});
    expect(root().querySelector(".gfx-box")).toContainElement(screen.getByRole("table"));
    expect(screen.queryByRole("group", { name: "Loss during gradient descent, plot" })).toBeNull();
    expect(document.querySelector(".gfx-loading")).toBeNull();
    expect(document.querySelector('[data-testid="konva-stage"]')).toBeNull();
    expect(loaded.konva).toBe(0);
    expect(loaded.konvaCalls).toHaveLength(0);
  });

  it("the observer watches the figure root while the gate is shut", () => {
    render(<Rotate3D {...rotateBase} />);
    expect(watching(root())).toBe(1);
  });
});

describe("the gate opens on intersect or focus", () => {
  it("entering the margin opens it: the scene loads, the probe runs, the controls appear", async () => {
    installIO({ open: false });
    render(<Rotate3D {...rotateBase} />);
    expect(loaded.sceneCalls).toHaveLength(0);
    act(() => enter(root()));
    await waitFor(() => expect(loaded.sceneCalls.length).toBeGreaterThan(0));
    expect(webglOk).toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Change the view" })).toBeInTheDocument();
    expect(document.querySelector(".gfx-hint")).not.toBeNull();
  });

  it("the gate is one-shot: once open it stops watching, and leaving the margin does not close it", async () => {
    installIO({ open: false });
    render(<Rotate3D {...rotateBase} />);
    act(() => enter(root()));
    await waitFor(() => expect(loaded.sceneCalls.length).toBeGreaterThan(0));
    expect(watching(root())).toBe(0);
    act(() => leave(root()));
    expect(screen.getByRole("group", { name: "Three vectors in space, 3D view" })).toBeInTheDocument();
  });

  it("focus inside the figure opens it at once, without waiting for the observer", async () => {
    installIO({ open: false });
    render(<Rotate3D {...rotateBase} />);
    fireEvent.focusIn(screen.getByRole("table"));
    await waitFor(() => expect(screen.getByRole("group", { name: "Change the view" })).toBeInTheDocument());
  });

  it("Konva2D: entering the margin loads the stage, and the box keeps its height", async () => {
    installIO({ open: false });
    const { container } = render(<Konva2D {...konvaBase} />);
    const boxBefore = container.querySelector(".gfx-box").getBoundingClientRect().height;
    act(() => enter(root()));
    await waitFor(() => expect(loaded.konvaCalls.length).toBeGreaterThan(0));
    expect(screen.getByRole("group", { name: "Loss during gradient descent, plot" })).toBeInTheDocument();
    expect(container.querySelector(".gfx-box").getBoundingClientRect().height).toBe(boxBefore);
  });
});

describe("the gate never opens for saveData, and opens at once with no IntersectionObserver", () => {
  it("saveData on: the table stays, even when entering the margin or taking focus", async () => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    installIO({ open: true });
    render(<Rotate3D {...rotateBase} />);
    act(() => enter(root()));
    fireEvent.focusIn(screen.getByRole("table"));
    await act(async () => {});
    expect(pendingBox()).toContainElement(screen.getByRole("table"));
    expect(loaded.sceneCalls).toHaveLength(0);
    expect(webglOk).not.toHaveBeenCalled();
    expect(watching(root())).toBe(0);
  });

  it("saveData on: Konva2D keeps the table and never loads the stage", async () => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    installIO({ open: true });
    render(<Konva2D {...konvaBase} />);
    act(() => enter(root()));
    await act(async () => {});
    expect(root().querySelector(".gfx-box")).toContainElement(screen.getByRole("table"));
    expect(loaded.konvaCalls).toHaveLength(0);
  });

  it("no IntersectionObserver: the gate is open from the first render, no pending state", async () => {
    delete globalThis.IntersectionObserver;
    render(<Rotate3D {...rotateBase} />);
    expect(document.querySelector(".gfx-pending")).toBeNull();
    await waitFor(() => expect(loaded.sceneCalls.length).toBeGreaterThan(0));
    expect(screen.getByRole("group", { name: "Change the view" })).toBeInTheDocument();
  });

  it("no IntersectionObserver: Konva2D loads its stage at once", async () => {
    delete globalThis.IntersectionObserver;
    render(<Konva2D {...konvaBase} />);
    await waitFor(() => expect(loaded.konvaCalls.length).toBeGreaterThan(0));
  });
});

// The hook on its own: the gate states above go through two figures, this pins the rules in one place.
describe("useNear", () => {
  function Probe({ id }) {
    const ref = useRef(null);
    const near = useNear(ref);
    return (
      <div ref={ref} data-testid={id} data-near={String(near)}>
        <button type="button">inside</button>
      </div>
    );
  }

  it("starts shut when the observer reports far, and opens on the first intersect", () => {
    installIO({ open: false });
    render(<Probe id="p1" />);
    const el = screen.getByTestId("p1");
    expect(el).toHaveAttribute("data-near", "false");
    act(() => enter(el));
    expect(el).toHaveAttribute("data-near", "true");
    expect(watching(el)).toBe(0);
  });

  it("a focus inside is enough, and it is taken as the open", () => {
    installIO({ open: false });
    render(<Probe id="p2" />);
    const el = screen.getByTestId("p2");
    fireEvent.focusIn(screen.getByRole("button", { name: "inside" }));
    expect(el).toHaveAttribute("data-near", "true");
  });
});
