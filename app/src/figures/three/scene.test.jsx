import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Scene from "./Scene.jsx";

// Same canvas mock as rotate3d.test.jsx: the scene canvas is a probe here, never a real WebGL context.
const scene = vi.hoisted(() => ({ calls: [], fail: false }));
vi.mock("./SceneCanvas.jsx", async () => {
  const { createElement } = await import("react");
  return {
    default: function SceneCanvasMock(props) {
      scene.calls.push(props);
      if (scene.fail) throw new Error("Scene: context create failed");
      return createElement("span", { "data-testid": "scene-canvas" });
    },
  };
});

if (typeof window.PointerEvent === "undefined") {
  class PointerEventStub extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.isPrimary = init.isPrimary ?? true;
    }
  }
  window.PointerEvent = PointerEventStub;
  globalThis.PointerEvent = PointerEventStub;
}

const FORCED = "(forced-colors: active)";
const make = (over = {}) => ({
  scene: { extent: 1, vectors: [], points: [] },
  colours: {},
  view: { yaw: 30, pitch: 20 },
  onView: vi.fn(),
  fallback: <p>Flat values</p>,
  onFail: vi.fn(),
  ...over,
});
const view = () => document.querySelector(".gfx-view");

beforeEach(() => {
  scene.calls.length = 0;
  scene.fail = false;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => null });
});
afterEach(() => {
  act(() => setMedia(FORCED, false));
  vi.restoreAllMocks();
});

describe("webglOk: WebGL2 only, probed once", () => {
  it("is true when WebGL2 is there", async () => {
    vi.resetModules(); // the probe is cached per module
    const { webglOk } = await import("./Scene.jsx");
    expect(webglOk()).toBe(true);
  });

  it("is false when WebGL2 is missing, even with WebGL1 (three needs 2: there is no WebGL1 path)", async () => {
    vi.resetModules();
    const { webglOk } = await import("./Scene.jsx");
    HTMLCanvasElement.prototype.getContext.mockImplementation((type) => (type === "webgl2" ? null : {}));
    expect(webglOk()).toBe(false);
    const asked = HTMLCanvasElement.prototype.getContext.mock.calls.map(([type]) => type);
    expect(asked).toContain("webgl2");
    expect(asked).not.toContain("webgl");
  });

  it("probes once and releases its probe context", async () => {
    vi.resetModules();
    const { webglOk } = await import("./Scene.jsx");
    const loseContext = vi.fn();
    HTMLCanvasElement.prototype.getContext.mockReturnValue({ getExtension: () => ({ loseContext }) });
    expect(webglOk()).toBe(true);
    expect(webglOk()).toBe(true);
    expect(HTMLCanvasElement.prototype.getContext.mock.calls.filter(([type]) => type === "webgl2")).toHaveLength(1);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it("without WebGL2 it shows the fallback from the start, mounts nothing, and reports nothing (the caller owns the first probe)", async () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    vi.resetModules();
    const { default: Fresh } = await import("./Scene.jsx");
    const p = make();
    render(<Fresh {...p} />);
    expect(screen.getByText("Flat values")).toBeInTheDocument();
    expect(scene.calls).toHaveLength(0);
    expect(p.onFail).not.toHaveBeenCalled();
  });
});

describe("Scene: forced colours show the fallback, live", () => {
  it("with forced colours on it shows the fallback, never mounts the canvas, and reports nothing", () => {
    act(() => setMedia(FORCED, true));
    const p = make();
    render(<Scene {...p} />);
    expect(screen.getByText("Flat values")).toBeInTheDocument();
    expect(scene.calls).toHaveLength(0);
    expect(p.onFail).not.toHaveBeenCalled();
  });

  it("turned on and off live, it swaps the canvas and the fallback both ways", async () => {
    render(<Scene {...make()} />);
    await waitFor(() => expect(scene.calls.length).toBeGreaterThan(0));
    act(() => setMedia(FORCED, true));
    expect(screen.getByText("Flat values")).toBeInTheDocument();
    expect(view()).toBeNull();
    const seen = scene.calls.length;
    act(() => setMedia(FORCED, false));
    await waitFor(() => expect(scene.calls.length).toBeGreaterThan(seen));
    expect(view()).not.toBeNull();
  });
});

describe("Scene: a later failure swaps once and reports why", () => {
  it("a lost context swaps to the fallback and reports lost, once", async () => {
    const p = make();
    render(<Scene {...p} />);
    await waitFor(() => expect(scene.calls.length).toBeGreaterThan(0));
    act(() => scene.calls.at(-1).onLost());
    expect(screen.getByText("Flat values")).toBeInTheDocument();
    expect(p.onFail).toHaveBeenCalledTimes(1);
    expect(p.onFail).toHaveBeenCalledWith("lost");
  });

  it("a render error in the canvas reports unsupported", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    scene.fail = true;
    const p = make();
    render(<Scene {...p} />);
    expect(await screen.findByText("Flat values")).toBeInTheDocument();
    expect(p.onFail).toHaveBeenCalledWith("unsupported");
  });

  it("reports to the latest onFail after a re-render, and the canvas callback does not change", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Scene {...make({ onFail: first })} />);
    await waitFor(() => expect(scene.calls.length).toBeGreaterThan(0));
    const lost = scene.calls.at(-1).onLost;
    rerender(<Scene {...make({ onFail: second })} />);
    expect(scene.calls.at(-1).onLost).toBe(lost);
    act(() => lost());
    expect(second).toHaveBeenCalledWith("lost");
    expect(first).not.toHaveBeenCalled();
  });
});

describe("Scene: drag uses the primary pointer only", () => {
  it("a primary drag turns the view by half a degree a pixel, rounded", () => {
    const p = make();
    render(<Scene {...p} />);
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(view(), { clientX: 10, clientY: 4, pointerId: 1 });
    expect(p.onView).toHaveBeenLastCalledWith({ yaw: 35, pitch: 22 });
    fireEvent.pointerUp(view(), { clientX: 10, clientY: 4, pointerId: 1 });
  });

  it("a non-primary pointer, down or moving, never turns the view", () => {
    const p = make();
    render(<Scene {...p} />);
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 2, isPrimary: false });
    fireEvent.pointerMove(view(), { clientX: 20, clientY: 0, pointerId: 2, isPrimary: false });
    expect(p.onView).not.toHaveBeenCalled();
  });

  it("a second finger during a drag does not take it over; the first finger still steers", () => {
    const p = make();
    render(<Scene {...p} />);
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 2, isPrimary: false });
    fireEvent.pointerMove(view(), { clientX: 40, clientY: 0, pointerId: 2, isPrimary: false });
    expect(p.onView).not.toHaveBeenCalled();
    fireEvent.pointerMove(view(), { clientX: 10, clientY: 0, pointerId: 1 });
    expect(p.onView).toHaveBeenLastCalledWith({ yaw: 35, pitch: 20 });
    fireEvent.pointerUp(view(), { clientX: 10, clientY: 0, pointerId: 1 });
  });

  it("the drag ends at pointer up: later moves of that pointer do nothing", () => {
    const p = make();
    render(<Scene {...p} />);
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerUp(view(), { clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(view(), { clientX: 40, clientY: 0, pointerId: 1 });
    expect(p.onView).not.toHaveBeenCalled();
  });
});

// jsdom has no layout: scrollWidth and clientWidth are stubbed so the plain twin reads as overflowing (sideways scroll).
const stubOverflow = () => {
  const cw = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
  const sw = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => 300 });
  Object.defineProperty(Element.prototype, "scrollWidth", { configurable: true, get: () => 520 });
  return () => {
    Object.defineProperty(Element.prototype, "clientWidth", cw);
    Object.defineProperty(Element.prototype, "scrollWidth", sw);
  };
};

describe("Scene: a drag ends when the canvas goes (plain swap, lost pointer capture)", () => {
  it("a drag in progress when forced colours turn on is over: moves after the canvas returns do not turn the view", async () => {
    const p = make();
    const { rerender } = render(<Scene {...p} />);
    await waitFor(() => expect(scene.calls.length).toBeGreaterThan(0));
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    act(() => setMedia(FORCED, true));
    expect(view()).toBeNull();
    act(() => setMedia(FORCED, false));
    rerender(<Scene {...p} />);
    expect(view()).not.toBeNull();
    fireEvent.pointerMove(view(), { clientX: 30, clientY: 0, pointerId: 1 });
    expect(p.onView).not.toHaveBeenCalled();
  });

  it("losing pointer capture ends the drag: later moves of that pointer do nothing", () => {
    const p = make();
    render(<Scene {...p} />);
    fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.lostPointerCapture(view(), { clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(view(), { clientX: 30, clientY: 0, pointerId: 1 });
    expect(p.onView).not.toHaveBeenCalled();
  });

  it("a pointer that cannot be captured (already gone) still starts the drag", () => {
    const p = make();
    render(<Scene {...p} />);
    view().setPointerCapture = () => {
      throw new DOMException("no such pointer", "NotFoundError");
    };
    expect(() => fireEvent.pointerDown(view(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 })).not.toThrow();
    fireEvent.pointerMove(view(), { clientX: 10, clientY: 0, pointerId: 1 });
    expect(p.onView).toHaveBeenLastCalledWith({ yaw: 35, pitch: 20 });
    fireEvent.pointerUp(view(), { clientX: 10, clientY: 0, pointerId: 1 });
  });
});

describe("Scene: the plain twin is named for its figure", () => {
  it("when the plain twin scrolls sideways its group carries the figure's label and is a focus stop", () => {
    const restore = stubOverflow();
    try {
      act(() => setMedia(FORCED, true));
      render(<Scene {...make()} label="Three vectors in space" />);
      const region = screen.getByRole("group", { name: "Three vectors in space, plain version (scrolls sideways)" });
      expect(region).toHaveAttribute("tabindex", "0");
    } finally {
      restore();
    }
  });
});
