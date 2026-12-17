import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FigureBoundary } from "../FigureBoundary.jsx";
import Rotate3D from "./Rotate3D.jsx";

// three and @react-three/fiber are only imported by SceneCanvas.jsx: mocked, so jsdom never loads WebGL code.
// The mock records each render's props and can be told to fail (a render error) or to report a lost context.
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

// jsdom has no PointerEvent, so fireEvent.pointer* would drop clientX/clientY. A MouseEvent carries them.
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
const LOST = "The 3D view stopped working. A flat picture of the same values is shown.";

const sheet = document.createElement("style");
beforeAll(() => {
  sheet.textContent = ":root { --c-q: #5fb0ff; --c-k: #ffb27a; --c-v: #7ad39a; --ink-muted: #555555; --font-sans: sans-serif; }";
  document.head.append(sheet);
});
afterAll(() => sheet.remove());

const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
beforeEach(() => {
  scene.calls.length = 0;
  scene.fail = false;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => null });
});
afterEach(() => {
  Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
  setMedia("(prefers-reduced-motion: reduce)", false);
  act(() => setMedia(FORCED, false));
  vi.restoreAllMocks();
});

const FLAT = (
  <table>
    <caption>Cosine of q with each vector</caption>
    <tbody>
      <tr><th scope="row">q and d1</th><td>0.9</td></tr>
    </tbody>
  </table>
);

const base = {
  label: "Three vectors in space",
  caption: "Drag to turn the space, or use the arrow keys.",
  describe: "The cosine of q and d1 is 0.9.",
  axes: { x: "x", y: "y", z: "z" },
  vectors: [
    { id: "q", label: "q", to: [0.9, 0.4, 0.2], colour: "--c-q" },
    { id: "d1", label: "d1", to: [0.7, 0.6, 0.1], colour: "--c-k" },
  ],
  points: [{ id: "p", label: "p", at: [0.5, 0.5, 0.5], colour: "--c-v" }],
  fallback: FLAT,
};

const live = () => document.querySelector('[aria-live="polite"]');
const liveText = () => live().textContent;
const last = () => scene.calls.at(-1);
const viewNode = () => document.querySelector(".gfx-view");
const stageGroup = () => screen.getByRole("group", { name: "Three vectors in space, 3D view" });

async function mounted() {
  await waitFor(() => expect(scene.calls.length).toBeGreaterThan(0));
  return last();
}

// Counts announcements: each status change inserts one new status node (React swaps the keyed span: a remove and an insert).
function watchLive() {
  let n = 0;
  const inserts = (records) => records.filter((r) => r.addedNodes.length > 0).length;
  const mo = new MutationObserver((records) => {
    n += inserts(records);
  });
  mo.observe(live(), { childList: true, subtree: true });
  return { count: () => n + inserts(mo.takeRecords()), stop: () => mo.disconnect() };
}

describe("Rotate3D: bad data stops the figure, not the page", () => {
  const withBad = (over) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    return { ...base, ...over };
  };

  it("a vector that is not three finite numbers throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Rotate3D {...base} vectors={[{ id: "q", label: "q", to: [1, 2], colour: "--c-q" }]} />)).toThrow(
      "Rotate3D: vector q needs three finite numbers",
    );
  });

  it("a point with NaN throws, and so does an Infinity in a vector", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Rotate3D {...base} points={[{ id: "p", at: [0, NaN, 1], colour: "--c-v" }]} />)).toThrow(
      "Rotate3D: point p needs three finite numbers",
    );
    expect(() => render(<Rotate3D {...base} vectors={[{ id: "d", to: [Infinity, 0, 0], colour: "--c-q" }]} />)).toThrow(
      "Rotate3D: vector d needs three finite numbers",
    );
  });

  it.each([
    ["a blank describe", { describe: " " }, "Rotate3D: describe is required"],
    ["a missing fallback", { fallback: undefined }, "Rotate3D: fallback is required"],
    ["an extent of zero", { extent: 0 }, "Rotate3D: extent must be a positive finite number"],
    ["axes with no short name for z", { axes: { x: "x", y: "y", z: "" } }, "Rotate3D: axes needs short names for x, y and z"],
    ["a vector colour that is not a token", { vectors: [{ id: "q", label: "q", to: [1, 0, 0], colour: "#5fb0ff" }] }, "Rotate3D: vector q needs a colour token such as --c-q"],
    ["a vector with no label", { vectors: [{ id: "q", to: [1, 0, 0], colour: "--c-q" }] }, "Rotate3D: vector q needs a label"],
    ["a defaultView with NaN for yaw", { defaultView: { yaw: Number.NaN, pitch: 20 } }, "Rotate3D: defaultView needs finite yaw and pitch numbers"],
    ["a defaultView with no pitch", { defaultView: { yaw: 30 } }, "Rotate3D: defaultView needs finite yaw and pitch numbers"],
    ["a camera typo", { camera: "perps" }, "Rotate3D: camera must be one of persp, perspective, ortho"],
  ])("%s throws", (_, over, msg) => {
    expect(() => render(<Rotate3D {...withBad(over)} />)).toThrow(msg);
    expect(scene.calls).toHaveLength(0);
  });

  // value is the legend's printed text: when given it must be a non-empty string, else it is a data error (FigureBoundary shows it).
  it.each([
    ["a vector value that is a number", { vectors: [{ id: "q", label: "q", to: [1, 0, 0], colour: "--c-q", value: 3 }] }, "Rotate3D: vector q value must be a non-empty string"],
    ["a vector value that is blank", { vectors: [{ id: "q", label: "q", to: [1, 0, 0], colour: "--c-q", value: "  " }] }, "Rotate3D: vector q value must be a non-empty string"],
    ["a point value that is an array", { points: [{ id: "p", label: "p", at: [0, 0, 1], colour: "--c-v", value: [0, 0, 1] }] }, "Rotate3D: point p value must be a non-empty string"],
  ])("%s is a FigureDataError", (_, over, msg) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let caught;
    try {
      render(<Rotate3D {...withBad(over)} />);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(Error);
    expect(caught.message).toBe(msg);
    expect(caught.name).toBe("FigureDataError");
  });

  it("a value string that is given is printed as the legend value, unchanged", () => {
    render(<Rotate3D {...base} vectors={[{ id: "q", label: "q", to: [1, 0, 0], colour: "--c-q", value: "[1, 0, 0] (exact)" }]} />);
    expect(screen.getByRole("list", { name: "Three vectors in space, values" })).toHaveTextContent("q[1, 0, 0] (exact)");
  });

  it("inside FigureBoundary the bad data shows the figure's own error and a retry, the rest of the page stays", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <div>
        <p>Text beside the figure</p>
        <FigureBoundary label="Three vectors in space">
          <Rotate3D {...base} vectors={[{ id: "q", label: "q", to: [1, Number.NaN], colour: "--c-q" }]} />
        </FigureBoundary>
      </div>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByText("Text beside the figure")).toBeInTheDocument();
  });

  it("a colour token the sheet does not define is a data error: the figure's own error shows, not a black drawing", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <FigureBoundary label="Three vectors in space">
        <Rotate3D {...base} vectors={[{ id: "q", label: "q", to: [1, 0, 0], colour: "--c-nope" }]} />
      </FigureBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(scene.calls).toHaveLength(0);
    expect(logged).toHaveBeenCalledWith(expect.stringContaining("failed"), expect.objectContaining({ message: expect.stringContaining("--c-nope") }));
  });
});

describe("Rotate3D: DOM twin", () => {
  it("is a named figure with a visible caption, the values in words and a legend", async () => {
    render(<Rotate3D {...base} />);
    const fig = screen.getByRole("figure", { name: "Three vectors in space" });
    expect(within(fig).getByText("Drag to turn the space, or use the arrow keys.").tagName).toBe("FIGCAPTION");
    expect(screen.getByText("The cosine of q and d1 is 0.9.")).toBeInTheDocument();
    const legend = screen.getByRole("list", { name: "Three vectors in space, values" });
    // showNum: non-integers print with four decimals.
    expect(legend).toHaveTextContent("q(0.9000, 0.4000, 0.2000)");
    expect(legend).toHaveTextContent("d1(0.7000, 0.6000, 0.1000)");
    expect(legend).toHaveTextContent("p(0.5000, 0.5000, 0.5000)");
    expect(legend).toHaveTextContent("Axesx axis x, y axis y, z axis z");
    const items = within(legend).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("vector, q(0.9000, 0.4000, 0.2000)");
    expect(items[2]).toHaveTextContent("point, p(0.5000, 0.5000, 0.5000)");
    expect(items[3].querySelector(".sr-only")).toBeNull(); // the axes row has no kind word
    await mounted();
  });

  it("hosted: the root is a group with a paragraph caption, and the stage keeps its own name", async () => {
    render(<Rotate3D {...base} hosted />);
    expect(screen.queryByRole("figure")).toBeNull();
    const root = screen.getByRole("group", { name: "Three vectors in space" });
    expect(root.querySelector(".gfx-cap").tagName).toBe("P");
    expect(stageGroup()).toBeInTheDocument();
    await mounted();
  });

  it("names the view group and the five controls, each a real button", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const group = screen.getByRole("group", { name: "Change the view" });
    for (const name of ["Turn left", "Turn right", "Tilt up", "Tilt down", "Reset view"]) {
      expect(within(group).getByRole("button", { name })).toHaveAttribute("type", "button");
    }
  });

  it("the stage is a focusable group named for the 3D view, and its aria-describedby reads the hint, the view and the describe text", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const group = stageGroup();
    expect(group).toHaveAttribute("tabindex", "0");
    const described = group.getAttribute("aria-describedby").split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual([
      "Drag to turn it (sideways on touch). Arrow keys turn and tilt it by 15 degrees, Home resets. The Tilt up and Tilt down buttons tilt it.",
      "View: 30 degrees right of front, 20 degrees down from level.",
      "The cosine of q and d1 is 0.9.",
    ]);
  });

  it("the buttons use the shared .ctl control, which carries the tap-size minimum", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    for (const b of screen.getAllByRole("button")) expect(b).toHaveClass("ctl");
  });

  it("hands the scene plain data: vectors, points, axes, the default view and the camera", async () => {
    render(<Rotate3D {...base} camera="ortho" />);
    const props = await mounted();
    expect(props.view).toEqual({ yaw: 30, pitch: 20 });
    expect(props.camera).toBe("ortho");
    expect(props.scene.vectors).toEqual([
      { to: [0.9, 0.4, 0.2], colour: "--c-q", label: "q" },
      { to: [0.7, 0.6, 0.1], colour: "--c-k", label: "d1" },
    ]);
    expect(props.scene.points).toEqual([{ at: [0.5, 0.5, 0.5], colour: "--c-v", label: "p" }]);
    expect(props.colours["--c-q"]).toBe("#5fb0ff");
    expect(props.colours["--ink-muted"]).toBe("#555555");
  });

  it("the live region is silent on mount", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    expect(liveText()).toBe("");
  });
});

describe("Rotate3D: keys and buttons", () => {
  it("an arrow key turns by 15 degrees and speaks the change once; the describe text stays out of the live region", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    expect(last().view).toEqual({ yaw: 45, pitch: 20 });
    expect(liveText()).toBe("Turned 15 degrees; now 45 degrees right of front.");
  });

  it("each arrow moves its own axis: left and right turn, up and down tilt", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    fireEvent.keyDown(stageGroup(), { key: "ArrowLeft" });
    expect(last().view).toEqual({ yaw: 15, pitch: 20 });
    expect(liveText()).toBe("Turned 15 degrees; now 15 degrees right of front.");
    fireEvent.keyDown(stageGroup(), { key: "ArrowUp" });
    expect(last().view).toEqual({ yaw: 15, pitch: 5 });
    expect(liveText()).toBe("Tilted 15 degrees; now 5 degrees down from level.");
    fireEvent.keyDown(stageGroup(), { key: "ArrowDown" });
    expect(last().view).toEqual({ yaw: 15, pitch: 20 });
    expect(liveText()).toBe("Tilted 15 degrees; now 20 degrees down from level.");
  });

  it("Home resets to the default view and says where it is now", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    fireEvent.keyDown(stageGroup(), { key: "ArrowDown" });
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    expect(last().view).toEqual({ yaw: 30, pitch: 20 });
    expect(liveText()).toBe("View reset; now 30 degrees right of front, 20 degrees down from level.");
  });

  it("the pitch stops at 90 degrees and says so, the yaw wraps round at 180", async () => {
    const { unmount } = render(<Rotate3D {...base} defaultView={{ yaw: 175, pitch: 85 }} />);
    await mounted();
    fireEvent.keyDown(stageGroup(), { key: "ArrowDown" });
    expect(last().view.pitch).toBe(90);
    expect(liveText()).toBe("Tilted 5 degrees; now 90 degrees down from level.");
    fireEvent.keyDown(stageGroup(), { key: "ArrowDown" });
    expect(last().view.pitch).toBe(90);
    expect(liveText()).toBe("Already tilted as far down as it goes.");
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    expect(last().view.yaw).toBe(-170);
    expect(liveText()).toBe("Turned 15 degrees; now 170 degrees left of front.");
    unmount();
  });

  it("the pitch stops at -90 going up, with its own no-op message", async () => {
    render(<Rotate3D {...base} defaultView={{ yaw: 0, pitch: -90 }} />);
    await mounted();
    fireEvent.keyDown(stageGroup(), { key: "ArrowUp" });
    expect(last().view.pitch).toBe(-90);
    expect(liveText()).toBe("Already tilted as far up as it goes.");
  });

  it("a view at zero reads as facing front and level", async () => {
    render(<Rotate3D {...base} defaultView={{ yaw: 0, pitch: 0 }} />);
    await mounted();
    expect(liveText()).toBe("");
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    expect(liveText()).toBe("Turned 15 degrees; now 15 degrees right of front.");
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    expect(liveText()).toBe("View reset; now facing front, level.");
  });

  it("Home at the default view says it is already there, and says it again on a repeat", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    expect(liveText()).toBe("View is already at the default.");
    const first = live().querySelector("span");
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    expect(liveText()).toBe("View is already at the default.");
    expect(live().querySelector("span")).not.toBe(first); // a new status node: a screen reader speaks it again
  });

  it("ignores keys with a modifier and keys it does not own", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const before = scene.calls.length;
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight", shiftKey: true });
    fireEvent.keyDown(stageGroup(), { key: "Home", ctrlKey: true });
    fireEvent.keyDown(stageGroup(), { key: "a" });
    expect(scene.calls.length).toBe(before);
  });

  it("the buttons turn and tilt by the same step and speak at once", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const group = screen.getByRole("group", { name: "Change the view" });
    // Turn left moves the view back toward the front: yaw 30 to 15, which still reads as "right" of front.
    fireEvent.click(within(group).getByRole("button", { name: "Turn left" }));
    expect(last().view).toEqual({ yaw: 15, pitch: 20 });
    expect(liveText()).toBe("Turned 15 degrees; now 15 degrees right of front.");
    fireEvent.click(within(group).getByRole("button", { name: "Tilt down" }));
    expect(last().view).toEqual({ yaw: 15, pitch: 35 });
    expect(liveText()).toBe("Tilted 15 degrees; now 35 degrees down from level.");
    fireEvent.click(within(group).getByRole("button", { name: "Turn right" }));
    fireEvent.click(within(group).getByRole("button", { name: "Tilt up" }));
    expect(last().view).toEqual({ yaw: 30, pitch: 20 });
    fireEvent.click(within(group).getByRole("button", { name: "Turn right" }));
    fireEvent.click(within(group).getByRole("button", { name: "Reset view" }));
    expect(last().view).toEqual({ yaw: 30, pitch: 20 });
    expect(liveText()).toBe("View reset; now 30 degrees right of front, 20 degrees down from level.");
  });
});

describe("Rotate3D: pointer drag", () => {
  it("while the pointer is down the view moves but the live region stays silent", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const settled = liveText();
    const w = watchLive();
    fireEvent.pointerDown(viewNode(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(viewNode(), { clientX: 10, clientY: 0, pointerId: 1 });
    expect(last().view).toEqual({ yaw: 35, pitch: 20 });
    fireEvent.pointerMove(viewNode(), { clientX: 20, clientY: 10, pointerId: 1 });
    expect(last().view).toEqual({ yaw: 40, pitch: 25 });
    expect(liveText()).toBe(settled);
    expect(w.count()).toBe(0);
    w.stop();
  });

  it("on release it speaks the final view once", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const w = watchLive();
    fireEvent.pointerDown(viewNode(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(viewNode(), { clientX: 20, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(viewNode(), { clientX: 40, clientY: 20, pointerId: 1 });
    expect(w.count()).toBe(0);
    fireEvent.pointerUp(viewNode(), { clientX: 40, clientY: 20, pointerId: 1 });
    expect(liveText()).toBe("Now 50 degrees right of front, 30 degrees down from level.");
    expect(w.count()).toBe(1);
    w.stop();
  });

  it("a press that does not move speaks nothing on release", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const settled = liveText();
    const w = watchLive();
    fireEvent.pointerDown(viewNode(), { clientX: 5, clientY: 5, button: 0, pointerId: 1 });
    fireEvent.pointerUp(viewNode(), { clientX: 5, clientY: 5, pointerId: 1 });
    expect(liveText()).toBe(settled);
    expect(w.count()).toBe(0);
    w.stop();
  });

  it("a right-button press does not start a drag", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const before = last().view;
    fireEvent.pointerDown(viewNode(), { clientX: 0, clientY: 0, button: 2, pointerId: 1 });
    fireEvent.pointerMove(viewNode(), { clientX: 30, clientY: 30, pointerId: 1 });
    expect(last().view).toEqual(before);
  });

  it("a second pointer that is not primary neither starts a drag nor steers the one in progress", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    fireEvent.pointerDown(viewNode(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerDown(viewNode(), { clientX: 0, clientY: 0, button: 0, pointerId: 2, isPrimary: false });
    fireEvent.pointerMove(viewNode(), { clientX: 40, clientY: 0, pointerId: 2, isPrimary: false });
    expect(last().view).toEqual({ yaw: 30, pitch: 20 });
    fireEvent.pointerMove(viewNode(), { clientX: 10, clientY: 0, pointerId: 1 });
    expect(last().view).toEqual({ yaw: 35, pitch: 20 });
    fireEvent.pointerUp(viewNode(), { clientX: 10, clientY: 0, pointerId: 1 });
  });

  it("pointercancel ends the drag and speaks the final view once; later moves do nothing", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    const w = watchLive();
    fireEvent.pointerDown(viewNode(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(viewNode(), { clientX: 20, clientY: 0, pointerId: 1 });
    fireEvent.pointerCancel(viewNode(), { clientX: 20, clientY: 0, pointerId: 1 });
    expect(liveText()).toBe("Now 40 degrees right of front, 20 degrees down from level.");
    expect(w.count()).toBe(1);
    const after = last().view;
    fireEvent.pointerMove(viewNode(), { clientX: 60, clientY: 60, pointerId: 1 });
    expect(last().view).toEqual(after);
    w.stop();
  });

});

describe("Rotate3D: fallback when WebGL is missing or lost", () => {
  it("a lost context swaps to the fallback node, says so in a visible note and in the live region", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    act(() => last().onLost());
    expect(screen.getByRole("table", { name: "Cosine of q with each vector" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(LOST);
    expect(liveText()).toBe(LOST);
    expect(screen.queryByRole("button", { name: "Turn left" })).toBeNull();
    expect(screen.queryByRole("group", { name: /3D view/ })).toBeNull();
    expect(document.querySelector('[data-testid="scene-canvas"]')).toBeNull();
  });

  it("if focus was in the figure when the context is lost, focus moves to the note", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    stageGroup().focus();
    expect(stageGroup()).toHaveFocus();
    act(() => last().onLost());
    expect(screen.getByRole("note")).toHaveFocus();
  });

  it("if focus was outside the figure when the context is lost, focus stays where it was", async () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Rotate3D {...base} />
      </>,
    );
    await mounted();
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    act(() => last().onLost());
    expect(screen.getByRole("note")).toHaveTextContent(LOST);
    expect(liveText()).toBe(LOST); // focus outside: the note is spoken, not focused
    expect(elsewhere).toHaveFocus();
  });

  it("the legend and the describe text stay after the swap", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    act(() => last().onLost());
    expect(screen.getByText("The cosine of q and d1 is 0.9.")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Three vectors in space, values" })).toBeInTheDocument();
  });

  it("a render error in the scene swaps to the fallback the same way", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    scene.fail = true;
    render(<Rotate3D {...base} />);
    expect(await screen.findByRole("note")).toHaveTextContent("A flat picture of the same values is shown.");
    expect(screen.getByRole("table", { name: "Cosine of q with each vector" })).toBeInTheDocument();
  });

  it("with no WebGL at all it shows the fallback from the start and never mounts the scene", async () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    vi.resetModules(); // the WebGL probe is cached per module: a fresh import probes again
    const { default: Fresh } = await import("./Rotate3D.jsx");
    render(<Fresh {...base} />);
    expect(screen.getByRole("note")).toHaveTextContent("The 3D view is not available here.");
    expect(screen.getByRole("table", { name: "Cosine of q with each vector" })).toBeInTheDocument();
    expect(scene.calls).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Turn left" })).toBeNull();
  });
});

describe("Rotate3D: forced colours", () => {
  it("the touch hint is only for a live view: plain, the hint is not in the DOM", () => {
    act(() => setMedia(FORCED, true));
    render(<Rotate3D {...base} />);
    expect(document.querySelector(".gfx-hint")).toBeNull();
  });

  it("the hint is there while the view is live", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    expect(document.querySelector(".gfx-hint")).toHaveTextContent("Drag to turn it (sideways on touch). Arrow keys turn and tilt it by 15 degrees, Home resets. The Tilt up and Tilt down buttons tilt it.");
  });

  it("focus inside the figure when forced colours turn on moves to the note, and nothing is spoken", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    stageGroup().focus();
    act(() => setMedia(FORCED, true));
    expect(screen.getByRole("note")).toHaveFocus();
    expect(liveText()).toBe("");
  });

  it("focus outside the figure when forced colours turn on: the note is spoken and focus stays put", async () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Rotate3D {...base} />
      </>,
    );
    await mounted();
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    act(() => setMedia(FORCED, true));
    expect(liveText()).toBe("High-contrast colours are on, so the 3D view is off. A flat picture of the same values is shown.");
    expect(elsewhere).toHaveFocus();
  });

  it("with forced colours on it shows the flat picture and the note, and never mounts the scene", () => {
    act(() => setMedia(FORCED, true));
    render(<Rotate3D {...base} />);
    expect(screen.getByRole("table", { name: "Cosine of q with each vector" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("High-contrast colours are on, so the 3D view is off. A flat picture of the same values is shown.");
    expect(scene.calls).toHaveLength(0);
    expect(screen.queryByRole("group", { name: /3D view/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Turn left" })).toBeNull();
  });

  it("switching forced colours on and off live swaps the 3D view both ways", async () => {
    render(<Rotate3D {...base} />);
    await mounted();
    act(() => setMedia(FORCED, true));
    expect(screen.getByRole("note")).toHaveTextContent("High-contrast colours are on");
    const seen = scene.calls.length;
    act(() => setMedia(FORCED, false));
    await waitFor(() => expect(scene.calls.length).toBeGreaterThan(seen));
    expect(screen.queryByRole("note")).toBeNull();
    expect(stageGroup()).toBeInTheDocument();
  });
});

describe("Rotate3D: reduced motion, cleanup", () => {
  it("unmount removes the window listeners the press tracker added", async () => {
    const off = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<Rotate3D {...base} />);
    await mounted();
    unmount();
    const names = off.mock.calls.map(([name]) => name);
    for (const name of ["pointerdown", "pointerup", "pointercancel", "keydown", "blur"]) expect(names).toContain(name);
  });

  it("unmount disconnects the overflow observer it created", async () => {
    const before = ResizeObserver.instances.size;
    const { unmount } = render(<Rotate3D {...base} />);
    await mounted();
    expect(ResizeObserver.instances.size).toBeGreaterThan(before);
    unmount();
    expect(ResizeObserver.instances.size).toBe(before);
  });
});

describe("Rotate3D: touch target size", () => {
  const css = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

  it("the tap-size token is 44px (2.75rem at the default 16px root)", () => {
    expect(css("../../styles/tokens.css")).toMatch(/--tap:\s*2\.75rem;/);
  });

  it("the buttons are .ctl, whose rule sets min-height to the tap token", () => {
    expect(css("../../shell/shell.css")).toMatch(/\.ctl\s*\{[^}]*min-height:\s*var\(--tap\)/);
  });

  it("canvas.css does not shrink the twin's controls below the tap size", () => {
    // The twin's buttons take .ctl from shell.css; canvas.css only lays out the group around them.
    expect(css("../canvas/canvas.css")).not.toMatch(/\.ctl[^{]*\{[^}]*min-height:\s*(?!var\(--tap\))/);
  });
});
