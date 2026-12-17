import { Component } from "react";
import { act, render, screen } from "@testing-library/react";
import Konva from "konva/lib/Core.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import KonvaStage from "./KonvaStage.jsx";
import { dataError } from "./tokens.js";

// The real konva is not loaded: core and the four shapes are stubbed, and the stage counts its mounts.
// shapeError: when set, the stubbed Circle throws it while drawing (a runtime failure inside the Konva root).
const konva = vi.hoisted(() => ({ mounts: 0, shapeError: null }));
vi.mock("konva/lib/Core.js", () => ({ default: { pixelRatio: 1 } }));
vi.mock("konva/lib/shapes/Circle.js", () => ({}));
vi.mock("konva/lib/shapes/Line.js", () => ({}));
vi.mock("konva/lib/shapes/Rect.js", () => ({}));
vi.mock("konva/lib/shapes/Text.js", () => ({}));
vi.mock("react-konva/lib/ReactKonvaCore", async () => {
  const { createElement, useLayoutEffect, useRef } = await import("react");
  const { createRoot } = await import("react-dom/client");
  // Like real react-konva, the Stage's children render in their own React root, not the DOM tree: a throw inside
  // them reaches no DOM boundary above the Stage. Only Guard (inside that root) can hand it up.
  const Stage = ({ children }) => {
    const k = useRef(null);
    if (!k.current) k.current = { host: document.createElement("div"), root: null };
    useLayoutEffect(() => {
      k.current.root = createRoot(k.current.host);
      konva.mounts += 1;
      return () => {
        k.current.root.unmount();
        k.current.root = null;
      };
    }, []);
    useLayoutEffect(() => {
      k.current.root?.render(children);
    });
    return null;
  };
  const Layer = ({ children }) => createElement("div", null, children);
  const Circle = () => {
    if (konva.shapeError) throw konva.shapeError;
    return null;
  };
  const nothing = () => null;
  return { Stage, Layer, Line: nothing, Circle, Rect: nothing, Text: nothing };
});

const props = {
  shapes: [{ type: "circle", x: 1, y: 1, r: 2, colour: "--c-w", fill: true }],
  colours: { "--c-w": "#b88cff" },
  width: 320,
  viewW: 320,
  viewH: 180,
};

let dpr;
beforeEach(() => {
  konva.mounts = 0;
  konva.shapeError = null;
  Konva.pixelRatio = 1;
  dpr = window.devicePixelRatio;
  window.devicePixelRatio = 1;
});
afterEach(() => {
  window.devicePixelRatio = dpr;
  vi.restoreAllMocks();
});

// Test-only error boundary: records what reached the parent, so the test asserts the error itself.
class Catch extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) {
    return { err };
  }
  render() {
    return this.state.err ? <p>caught: {this.state.err.message}</p> : this.props.children;
  }
}

describe("KonvaStage: device pixel ratio (the mock stage's mount count and the global Konva.pixelRatio, not real konva)", () => {
  it("a change of ratio sets Konva.pixelRatio and remounts the mock stage, so the layers are made again", () => {
    render(<KonvaStage {...props} />);
    expect(Konva.pixelRatio).toBe(1);
    const before = konva.mounts;
    window.devicePixelRatio = 2;
    act(() => setMedia("(resolution: 1dppx)", true));
    expect(Konva.pixelRatio).toBe(2);
    expect(konva.mounts).toBe(before + 1);
  });

  it("the resolution query is re-armed at the new ratio, so a second change is seen too", () => {
    render(<KonvaStage {...props} />);
    window.devicePixelRatio = 2;
    act(() => setMedia("(resolution: 1dppx)", true));
    window.devicePixelRatio = 1.5;
    act(() => setMedia("(resolution: 2dppx)", true));
    expect(Konva.pixelRatio).toBe(1.5);
  });

  it("a re-render at the same ratio does not remount the stage", () => {
    const { rerender } = render(<KonvaStage {...props} />);
    const before = konva.mounts;
    rerender(<KonvaStage {...props} width={300} />);
    expect(konva.mounts).toBe(before);
  });
});

// Guard: a throw inside the Konva root is handed to the DOM-root parent, which rethrows it (no silent blank canvas).
describe("KonvaStage: a runtime throw inside the Konva root reaches the parent", () => {
  it("a generic draw error reaches the parent unchanged (Konva2D then swaps to its plain twin)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    konva.shapeError = new Error("no 2D context");
    render(
      <Catch>
        <KonvaStage {...props} />
      </Catch>,
    );
    expect(screen.getByText("caught: no 2D context")).toBeInTheDocument();
  });

  it("a data error reaches FigureBoundary, which shows the figure's own error", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    konva.shapeError = dataError("Konva2D: shape 0 is bad");
    render(
      <FigureBoundary label="Loss">
        <KonvaStage {...props} />
      </FigureBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
  });
});
