// Per-add-on boundary: a failed add-on (3D or Konva chunk, weight bars) shows its own message; the 2D plot, network, strip keep working.
// Mocks are file-wide; each describe names the add-on it breaks.
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bind as bindU251 } from "../subjects/u2-5-1.js";
import { subject as subjectU251 } from "../../../js/units/u2/text/u2-5-1.js";
import { bind as bindU425 } from "../subjects/u4-2-5.js";
import { subject as subjectU425 } from "../../../js/units/u4/text/u4-2-5.js";
import { subject as subjectU312 } from "../../../js/units/u3/text/u3-1-2.js";
import { bind as bindU312 } from "../subjects/u3-1-2.js";
import Intuition251 from "./u2/u2-5-1-intuition.jsx";
import See312 from "./u3/u3-1-2-see.jsx";
import See425 from "./u4/u4-2-5-see.jsx";

// A chunk that fails to load. vitest wraps a factory that throws, so the chunk's module renders a load-failure error instead:
// SwapBoundary rethrows it to the figure's boundary the same way (the message matches the load-failure pattern, so Reload shows).
vi.mock("./three/SceneCanvas.jsx", () => ({
  default: function SceneCanvasFailed() {
    throw new TypeError("Failed to fetch dynamically imported module: SceneCanvas.jsx");
  },
}));
vi.mock("./canvas/KonvaStage.jsx", () => ({
  default: function KonvaStageFailed() {
    throw new TypeError("Failed to fetch dynamically imported module: KonvaStage.jsx");
  },
}));
// The weight bars throw while drawing (a data or render error, not a load failure).
vi.mock("./u4/u4-2-5-bars.jsx", () => ({
  default: function BrokenBars() {
    throw new Error("weight bars could not draw");
  },
}));

const BOUNDARY = "The figure could not be drawn.";

// jsdom has no canvas: the WebGL and 2D probes see a context, so the chunks are asked for (and fail) rather than skipped.
// The token sheet the figures read (a missing token is a data error, which would hide the load failure under test).
const sheet = document.createElement("style");
// The Konva stage draws only once a width is measured (jsdom has none), so the width is stubbed.
const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
beforeEach(() => {
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => 320 });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => null });
  sheet.textContent = ":root { --accent: #3b7bd9; --ink: #1a1a1a; --ink-muted: #555555; --font-sans: sans-serif; --font-mono: monospace; --c-w: #b88cff; --c-q: #5fb0ff; }";
  document.head.append(sheet);
});
afterEach(() => {
  sheet.remove();
  Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
});
afterEach(() => vi.restoreAllMocks());

describe("3D add-on: its chunk fails, the 2D plot still works", () => {
  const { values } = bindU251(subjectU251);

  it("the boundary message shows in the 3D slot, and the angle controls and the readings still work", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<Intuition251 values={values} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(BOUNDARY);
    expect(alert).toHaveTextContent("The text above still explains this step.");
    expect(alert.closest(".u251")).toBeNull();
    expect(screen.getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Cat, dog and car in 3-number space, 3D view" })).toBeNull();
    expect(screen.getByRole("slider", { name: "Angle between A and B" })).toBeInTheDocument();
    expect(container.querySelector(".u251-table")).not.toBeNull();
    expect(within(container.querySelector(".u251-table")).getByRole("row", { name: /Cosine/ })).toBeInTheDocument();
  });
});

describe("loss plot add-on: its Konva chunk fails, the network still draws", () => {
  const { values } = bindU312(subjectU312);

  it("the network's six neurons are there and the boundary message sits where the plot would be", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<See312 step={9} values={values} animate={false} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(BOUNDARY);
    expect(container.querySelectorAll(".flow-box")).toHaveLength(6);
    expect(screen.getByRole("button", { name: /Output/ })).toBeInTheDocument();
  });
});

describe("weight bars add-on: it throws, the flow and the strip still draw", () => {
  const { values } = bindU425(subjectU425);

  it("the flow and the row strip are there, and the boundary message sits by the bars", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<See425 step={2} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Building one row of the attention map, five stages" })).toBeInTheDocument();
    expect(container.querySelector(".u425-map")).not.toBeNull();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(BOUNDARY);
    expect(alert).toHaveTextContent("The text above still explains this step.");
  });
});
