import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SceneCanvas from "./SceneCanvas.jsx";

// layoutLabels is not exported, so it is tested through what SceneCanvas draws: each sprite's position and its anchor
// (the centre attribute = where the point sits inside the label box, 0..1). Fiber is mocked: a plain host, one fake GL.
const store = vi.hoisted(() => ({ size: { width: 400, height: 300 }, canvas: null }));
vi.mock("@react-three/fiber", async () => {
  const { createElement } = await import("react");
  const gl = { domElement: { addEventListener() {}, removeEventListener() {} } };
  return {
    Canvas: (props) => {
      store.canvas = props; // what SceneCanvas asked the renderer for
      return createElement("div", { "data-canvas": "" }, props.children);
    },
    useThree: (sel) => sel({ size: store.size, viewport: { dpr: 1 }, gl, camera: {}, invalidate() {} }),
  };
});

// Label width: 7 CSS px per character (measureText mock). "q" box = 13 x 26 CSS px (6 px padding each side, 14px glyph at 1.4 line).
const W1 = 13;
const H1 = 26;
const COLOURS = { "--ink-muted": "#555555", "--font-sans": "sans-serif", "--c-q": "#5fb0ff", "--c-k": "#ffb27a", "--c-v": "#7ad39a" };
const VIEW = { yaw: 0, pitch: 0 };

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    font: "",
    textAlign: "",
    textBaseline: "",
    fillStyle: "",
    measureText: (t) => ({ width: 7 * String(t).length }),
    fillText() {},
  });
  vi.spyOn(console, "error").mockImplementation(() => {}); // react warns about the unknown host tags (group, sprite, mesh)
});
afterEach(() => vi.restoreAllMocks());

const draw = (scene, view = VIEW) => {
  const r = render(<SceneCanvas scene={scene} colours={COLOURS} view={view} camera="persp" onLost={() => {}} />);
  const sprites = [...r.container.querySelectorAll("sprite")].map((el) => ({
    position: el.getAttribute("position").split(",").map(Number),
    anchor: el.getAttribute("center").split(",").map(Number),
  }));
  return { sprites, unmount: r.unmount };
};

const axes = { x: "x", y: "y", z: "z" };

describe("SceneCanvas labels: a label never sits on its own point", () => {
  it("axis and vector labels leave their point outside the box (anchor outside 0..1 on x or y)", () => {
    const { sprites } = draw({
      extent: 1,
      axes,
      vectors: [
        { to: [0.9, 0.4, 0.2], colour: "--c-q", label: "q" },
        { to: [0.7, 0.6, 0.1], colour: "--c-k", label: "d1" },
      ],
      points: [],
    });
    expect(sprites).toHaveLength(5);
    for (const { anchor: [x, y] } of sprites) {
      expect(x < 0 || x > 1 || y < 0 || y > 1).toBe(true);
    }
  });

  // KNOWN PRODUCT BUG (SceneCanvas.jsx layoutLabels, the overlap push): with this scene the push moves label "p" across its own
  // point, so the box covers the point (anchor 0.086, 0.055). it.fails keeps the suite green and flips to a failure once fixed:
  // then drop the .fails.
  it("KNOWN BUG: a point label pushed apart by a neighbour still leaves its own point outside its box", () => {
    const { sprites } = draw({
      extent: 1,
      axes,
      vectors: [
        { to: [0.9, 0.4, 0.2], colour: "--c-q", label: "q" },
        { to: [0.7, 0.6, 0.1], colour: "--c-k", label: "d1" },
      ],
      points: [{ at: [0.5, 0.5, 0.5], colour: "--c-v", label: "p" }],
    });
    expect(sprites).toHaveLength(6);
    const [x, y] = sprites[5].anchor;
    expect(x < 0 || x > 1 || y < 0 || y > 1).toBe(true);
  });

  it("the box sits on the far side of its point, along the point's projected direction from the centre", () => {
    const { sprites } = draw({ extent: 1, axes: null, vectors: [], points: [{ at: [0.5, 0.5, 0.5], colour: "--c-v", label: "p" }] });
    expect(sprites).toHaveLength(1);
    // Projected point (no rotation, persp): x * k, y * k with k = f / (dist - z). f = h / (2 tan 20 deg), dist = 1.9 / tan 20 deg.
    const tan20 = Math.tan((20 * Math.PI) / 180);
    const f = 300 / (2 * tan20);
    const dist = 1.9 / tan20;
    const k = f / (dist - 0.5);
    const [sx, sy] = [0.5 * k, 0.5 * k];
    const len = Math.hypot(sx, sy);
    const [ux, uy] = [sx / len, sy / len];
    const [ax, ay] = sprites[0].anchor;
    // Anchor = 0.5 + (point - centre) / size, so the box centre sits at (0.5 - anchor) * size from the point.
    const cx = (0.5 - ax) * W1;
    const cy = (0.5 - ay) * H1;
    expect(cx * ux + cy * uy).toBeGreaterThan(0);
  });
});

describe("SceneCanvas labels: overlapping boxes are pushed apart", () => {
  it("two labels on the same point end up with boxes that do not overlap", () => {
    const { sprites } = draw({
      extent: 1,
      axes: null,
      vectors: [],
      points: [
        { at: [0.5, 0.5, 0], colour: "--c-v", label: "r" },
        { at: [0.5, 0.5, 0], colour: "--c-v", label: "s" },
      ],
    });
    const [a, b] = sprites.map((s) => s.anchor);
    expect(a).not.toEqual(b);
    // Box centres relative to the shared point, in CSS px (both labels are W1 x H1).
    const dx = (a[0] - b[0]) * W1;
    const dy = (a[1] - b[1]) * H1;
    expect(Math.abs(dx) >= W1 - 1e-6 || Math.abs(dy) >= H1 - 1e-6).toBe(true);
  });

  it("the same scene lays out the same way every time (deterministic)", () => {
    const scene = {
      extent: 1,
      axes,
      vectors: [{ to: [0.9, 0.4, 0.2], colour: "--c-q", label: "q" }],
      points: [
        { at: [0.5, 0.5, 0], colour: "--c-v", label: "r" },
        { at: [0.5, 0.5, 0], colour: "--c-v", label: "s" },
      ],
    };
    const first = draw(scene);
    first.unmount();
    const second = draw(scene);
    expect(second.sprites).toEqual(first.sprites);
    second.unmount();
  });
});

describe("SceneCanvas: labels follow the view", () => {
  it("turning the view moves the label anchors", () => {
    const scene = { extent: 1, axes: null, vectors: [], points: [{ at: [0.5, 0.5, 0.5], colour: "--c-v", label: "p" }] };
    const first = draw(scene, VIEW);
    first.unmount();
    const turned = draw(scene, { yaw: 60, pitch: 0 });
    expect(turned.sprites[0].anchor).not.toEqual(first.sprites[0].anchor);
    turned.unmount();
  });
});

describe("SceneCanvas: renderer settings (demand frames, low-power GL)", () => {
  it("asks for demand frames only (no idle loop) and a low-power context, at 1 to 2 device pixels", () => {
    const { unmount } = render(<SceneCanvas scene={{ extent: 1, vectors: [], points: [] }} colours={COLOURS} view={VIEW} camera="persp" onLost={() => {}} />);
    expect(store.canvas.frameloop).toBe("demand");
    expect(store.canvas.gl).toEqual({ powerPreference: "low-power" });
    expect(store.canvas.dpr).toEqual([1, 2]);
    expect(store.canvas.flat).toBe(true);
    unmount();
  });
});
