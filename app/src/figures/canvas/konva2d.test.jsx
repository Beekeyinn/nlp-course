import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import Konva2D from "./Konva2D.jsx";

// konva and react-konva are only imported by KonvaStage.jsx: that is mocked, so jsdom never loads the library.
// The mock records each render's props and mirrors the real pick(): a missing colour token throws inside the swap.
const konva = vi.hoisted(() => ({ calls: [], fail: false }));
vi.mock("./KonvaStage.jsx", async () => {
  const { createElement } = await import("react");
  return {
    default: function KonvaStageMock(props) {
      konva.calls.push(props);
      const missing = props.shapes.find((s) => s.colour && !props.colours[s.colour]);
      if (konva.fail || missing) throw new Error(`Konva2D: no colour for token ${missing?.colour ?? "(forced)"}`);
      return createElement("span", { "data-testid": "konva-stage" });
    },
  };
});

const sheet = document.createElement("style");
beforeAll(() => {
  sheet.textContent = `
    :root { --c-w: #b88cff; --c-q: #5fb0ff; --ink: #111111; --ink-muted: #555555; --font-mono: monospace; }
    [data-theme="dark"] { --c-w: #d0b0ff; --c-q: #8fd0ff; --ink: #f5f5f5; }
  `;
  document.head.append(sheet);
});
afterAll(() => sheet.remove());

// jsdom has no layout (width 0 = no stage) and no 2D canvas: both are stubbed for the Konva2D under test.
const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
beforeEach(() => {
  konva.calls.length = 0;
  konva.fail = false;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({});
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => 320 });
});
afterEach(() => {
  Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
  document.documentElement.removeAttribute("data-theme");
  vi.restoreAllMocks();
});

const LOSS = [9, 6.25, 4, 2.25];
const STAGE = "Loss during gradient descent, plot";
const base = {
  label: "Loss during gradient descent",
  caption: "Each point is one update.",
  describe: "Step 1: weight 0, loss 9.",
  viewBox: [320, 180],
  shapes: [
    { type: "line", points: [30, 10, 30, 150, 310, 150], colour: "--ink-muted", width: 1 },
    { type: "circle", x: 30, y: 60, r: 4, colour: "--c-w", fill: true },
  ],
  legend: [{ id: "loss", label: "Loss", value: "9", swatch: "--ink", shape: "dot" }],
  fallback: <table><caption>Loss by step</caption><tbody>{LOSS.map((l, i) => <tr key={i}><th scope="row">Step {i + 1}</th><td>{l}</td></tr>)}</tbody></table>,
  steps: 4,
};

const live = () => document.querySelector('[aria-live="polite"]');
const stageGroup = () => screen.getByRole("group", { name: STAGE });

async function drawn() {
  await waitFor(() => expect(konva.calls.length).toBeGreaterThan(0));
  return konva.calls.at(-1);
}

describe("Konva2D: DOM twin around the canvas", () => {
  it("is a named figure with its caption, the step's values in words and the legend", async () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    const fig = screen.getByRole("figure", { name: "Loss during gradient descent" });
    expect(within(fig).getByText("Each point is one update.").tagName).toBe("FIGCAPTION");
    expect(screen.getByText("Step 1: weight 0, loss 9.")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Loss during gradient descent, values" })).toHaveTextContent("Loss9");
    await drawn();
  });

  it("hosted: the root is a group with a paragraph caption, not a figure", async () => {
    render(<Konva2D {...base} hosted step={0} onStep={() => {}} />);
    expect(screen.queryByRole("figure")).toBeNull();
    expect(screen.getByRole("group", { name: "Loss during gradient descent" })).toBeInTheDocument();
    expect(screen.getByText("Each point is one update.").tagName).toBe("P");
    await drawn();
  });

  it("hides the canvas picture from assistive tech (the twin carries the meaning)", async () => {
    const { container } = render(<Konva2D {...base} step={0} onStep={() => {}} />);
    await drawn();
    const picture = container.querySelector('[aria-hidden="true"] [data-testid="konva-stage"]');
    expect(picture).not.toBeNull();
  });

  it("passes the logical size, the measured width and the colour of each token to the stage", async () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    const props = await drawn();
    expect(props.width).toBe(320);
    expect(props.viewW).toBe(320);
    expect(props.viewH).toBe(180);
    expect(props.shapes).toBe(base.shapes);
    expect(props.colours["--c-w"]).toBe("#b88cff");
    expect(props.colours["--ink-muted"]).toBe("#555555");
    expect(props.colours["--font-mono"]).toBe("monospace");
  });

  it("without onStep the host owns stepping: no step controls and no stage group", async () => {
    render(<Konva2D {...base} step={1} />);
    await drawn();
    expect(screen.queryByRole("group", { name: "Steps" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Next step" })).toBeNull();
    expect(screen.queryByRole("group", { name: STAGE })).toBeNull();
  });
});

describe("Konva2D: step controls", () => {
  it("Previous is aria-disabled at the first step, Next at the last, and neither is removed from focus", () => {
    const { rerender } = render(<Konva2D {...base} step={0} onStep={() => {}} />);
    const prev = screen.getByRole("button", { name: "Previous step" });
    const next = screen.getByRole("button", { name: "Next step" });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    expect(prev).not.toBeDisabled();
    expect(next).toHaveAttribute("aria-disabled", "false");
    rerender(<Konva2D {...base} step={3} onStep={() => {}} />);
    expect(screen.getByRole("button", { name: "Next step" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Next step" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous step" })).toHaveAttribute("aria-disabled", "false");
  });

  it("shows Step i of n between the buttons", () => {
    render(<Konva2D {...base} step={2} onStep={() => {}} />);
    expect(screen.getByRole("group", { name: "Steps" })).toHaveTextContent("Step 3 of 4");
  });

  it("clicking Next and Previous asks for the adjacent step", () => {
    const onStep = vi.fn();
    render(<Konva2D {...base} step={1} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(onStep).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
    expect(onStep).toHaveBeenLastCalledWith(0);
  });

  it("clicking an aria-disabled end does nothing", () => {
    const onStep = vi.fn();
    const { rerender } = render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
    rerender(<Konva2D {...base} step={3} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(onStep).not.toHaveBeenCalled();
  });
});

describe("Konva2D: keys on the focused view", () => {
  it("the view is a named, focusable group tied by aria-describedby to its keys and its describe text", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    const group = stageGroup();
    expect(group).toHaveAttribute("tabindex", "0");
    const described = group.getAttribute("aria-describedby").split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Left and Right arrows change the step. Home and End go to the first and last step.", "Step 1: weight 0, loss 9."]);
  });

  // [key, the step shown, the step asked for]
  it.each([
    ["ArrowRight", 1, 2],
    ["ArrowLeft", 1, 0],
    ["Home", 2, 0],
    ["End", 2, 3],
  ])("%s from step %i asks for step %i", (key, from, expected) => {
    const onStep = vi.fn();
    render(<Konva2D {...base} step={from} onStep={onStep} />);
    fireEvent.keyDown(stageGroup(), { key });
    expect(onStep).toHaveBeenCalledWith(expected);
  });

  it("does nothing past either end, or for a key it does not own", () => {
    const onStep = vi.fn();
    const { rerender } = render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowLeft" });
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    fireEvent.keyDown(stageGroup(), { key: "a" });
    rerender(<Konva2D {...base} step={3} onStep={onStep} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    fireEvent.keyDown(stageGroup(), { key: "End" });
    expect(onStep).not.toHaveBeenCalled();
  });

  it("ignores keys with a modifier, so browser shortcuts keep working", () => {
    const onStep = vi.fn();
    render(<Konva2D {...base} step={1} onStep={onStep} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight", altKey: true });
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight", ctrlKey: true });
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight", metaKey: true });
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight", shiftKey: true });
    expect(onStep).not.toHaveBeenCalled();
  });
});

describe("Konva2D: the live region", () => {
  it("is silent on the first render", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    expect(live()).toHaveTextContent("");
  });

  it("stays silent when the host owns stepping (no onStep)", () => {
    const { rerender } = render(<Konva2D {...base} step={0} />);
    rerender(<Konva2D {...base} step={2} describe="Step 3." />);
    expect(live()).toHaveTextContent("");
  });
});

describe("Konva2D: announceSteps", () => {
  it("a user step (key) says Step i of n and the describe text once the host applies it", () => {
    const onStep = vi.fn();
    const { rerender } = render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    expect(onStep).toHaveBeenLastCalledWith(1);
    expect(live().textContent).toBe(""); // the host has not moved the step yet
    rerender(<Konva2D {...base} step={1} describe="Step 2: weight 1.5, loss 6.25." onStep={onStep} />);
    expect(live()).toHaveTextContent("Step 2 of 4. Step 2: weight 1.5, loss 6.25.");
  });

  it("a user step by button speaks too", () => {
    const onStep = vi.fn();
    const { rerender } = render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    rerender(<Konva2D {...base} step={1} describe="Step 2." onStep={onStep} />);
    expect(live()).toHaveTextContent("Step 2 of 4. Step 2.");
  });

  it("a host-driven step change is silent even with onStep set (Play)", () => {
    const { rerender } = render(<Konva2D {...base} step={0} onStep={() => {}} />);
    rerender(<Konva2D {...base} step={2} describe="Step 3." onStep={() => {}} />);
    expect(live().textContent).toBe("");
  });

  it("a stale ask stays silent: Next asks for step 2, the host jumps to 4, and later landing on 2 says nothing", () => {
    const onStep = vi.fn();
    const { rerender } = render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(onStep).toHaveBeenLastCalledWith(1);
    rerender(<Konva2D {...base} step={3} describe="Step 4." onStep={onStep} />);
    rerender(<Konva2D {...base} step={1} describe="Step 2." onStep={onStep} />);
    expect(live().textContent).toBe("");
  });

  it("announceSteps={false} keeps a user step silent", () => {
    const onStep = vi.fn();
    const { rerender } = render(<Konva2D {...base} step={0} onStep={onStep} announceSteps={false} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    rerender(<Konva2D {...base} step={1} describe="Step 2." onStep={onStep} announceSteps={false} />);
    expect(live().textContent).toBe("");
  });
});

describe("Konva2D: a step that cannot move says so", () => {
  it("ArrowLeft at the first step says First step. and asks for nothing", () => {
    const onStep = vi.fn();
    render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowLeft" });
    expect(onStep).not.toHaveBeenCalled();
    expect(live().textContent).toBe("First step.");
  });

  it("Home at the first step also says First step.", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    expect(live().textContent).toBe("First step.");
  });

  it("ArrowRight at the last step says Last step.", () => {
    render(<Konva2D {...base} step={3} onStep={() => {}} />);
    fireEvent.keyDown(stageGroup(), { key: "ArrowRight" });
    expect(live().textContent).toBe("Last step.");
  });

  it("Previous at the first step (aria-disabled) says First step. and asks for nothing", () => {
    const onStep = vi.fn();
    render(<Konva2D {...base} step={0} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
    expect(onStep).not.toHaveBeenCalled();
    expect(live().textContent).toBe("First step.");
  });

  it("with one step, Next and End both say Last step. (the step is both first and last)", () => {
    const onStep = vi.fn();
    render(<Konva2D {...base} steps={1} step={0} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(onStep).not.toHaveBeenCalled();
    expect(live().textContent).toBe("Last step.");
    fireEvent.keyDown(stageGroup(), { key: "End" });
    expect(live().textContent).toBe("Last step.");
  });

  it("with one step, Previous says First step.", () => {
    const onStep = vi.fn();
    render(<Konva2D {...base} steps={1} step={0} onStep={onStep} />);
    fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
    expect(onStep).not.toHaveBeenCalled();
    expect(live().textContent).toBe("First step.");
  });

  it("a repeated no-op speaks again: the same message is a new status node", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    const first = live().querySelector("span");
    fireEvent.keyDown(stageGroup(), { key: "Home" });
    const second = live().querySelector("span");
    expect(second.textContent).toBe("First step.");
    expect(second).not.toBe(first);
  });
});

describe("Konva2D: colour tokens and theme", () => {
  it("re-reads the colours on a theme flip and hands the new ones to the stage", async () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    expect((await drawn()).colours["--c-w"]).toBe("#b88cff");
    document.documentElement.setAttribute("data-theme", "dark");
    await waitFor(() => expect(konva.calls.at(-1).colours["--c-w"]).toBe("#d0b0ff"));
  });

  it("a missing token is a data error: the figure's own error shows, never a silent plain picture", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const bad = { ...base, shapes: [{ type: "circle", x: 1, y: 1, r: 2, colour: "--c-nope", fill: true }] };
    render(
      <FigureBoundary label="Loss">
        <Konva2D {...bad} step={0} onStep={() => {}} />
      </FigureBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(screen.queryByRole("table", { name: "Loss by step" })).toBeNull();
    expect(screen.queryByRole("note")).toBeNull();
    expect(logged).toHaveBeenCalledWith(expect.stringContaining('Figure "Loss" failed'), expect.objectContaining({ message: expect.stringContaining("--c-nope") }));
  });
});

describe("Konva2D: forced colours", () => {
  afterEach(() => act(() => setMedia("(forced-colors: active)", false)));

  it("with forced colours on it shows the plain table and the note, and never mounts the stage", () => {
    act(() => setMedia("(forced-colors: active)", true));
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    expect(screen.getByRole("table", { name: "Loss by step" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("High-contrast colours are on, so the drawing is off.");
    expect(konva.calls).toHaveLength(0);
    expect(screen.queryByRole("group", { name: STAGE })).toBeNull();
  });

  it("the note comes before the plain table in the DOM", () => {
    act(() => setMedia("(forced-colors: active)", true));
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    const note = screen.getByRole("note");
    const table = screen.getByRole("table", { name: "Loss by step" });
    expect(note.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("the keys line is only for a live plot: plain, it is not in the DOM", () => {
    act(() => setMedia("(forced-colors: active)", true));
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    expect(screen.queryByText("Left and Right arrows change the step. Home and End go to the first and last step.")).toBeNull();
  });

  it("focus inside the figure when it goes plain moves to the note, and nothing is spoken (focus speaks)", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    stageGroup().focus();
    act(() => setMedia("(forced-colors: active)", true));
    expect(screen.getByRole("note")).toHaveFocus();
    expect(live().textContent).toBe("");
  });

  it("focus outside the figure when it goes plain: the note is spoken, focus stays put", () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Konva2D {...base} step={0} onStep={() => {}} />
      </>,
    );
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    act(() => setMedia("(forced-colors: active)", true));
    expect(live().textContent).toBe("High-contrast colours are on, so the drawing is off. A plain version of the same values is shown.");
    expect(elsewhere).toHaveFocus();
  });

  it("a canvas that fails while drawing, with focus outside, speaks its note too", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    konva.fail = true;
    render(
      <>
        <button type="button">Elsewhere</button>
        <Konva2D {...base} step={0} onStep={() => {}} />
      </>,
    );
    expect(await screen.findByRole("table", { name: "Loss by step" })).toBeInTheDocument();
    expect(live().textContent).toBe("The drawing is not available here. A plain version of the same values is shown.");
  });

  it("switching forced colours on and off live swaps the drawing both ways", async () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    await drawn();
    act(() => setMedia("(forced-colors: active)", true));
    expect(screen.getByRole("table", { name: "Loss by step" })).toBeInTheDocument();
    const seen = konva.calls.length;
    act(() => setMedia("(forced-colors: active)", false));
    await waitFor(() => expect(konva.calls.length).toBeGreaterThan(seen));
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.getByRole("group", { name: STAGE })).toBeInTheDocument();
  });
});

describe("Konva2D: bad data stops the figure, not the page", () => {
  const withBad = (over) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    return { ...base, step: 0, onStep: () => {}, ...over };
  };

  it.each([
    ["a viewBox that is not two positive numbers", { viewBox: [0, 180] }, "Konva2D: viewBox width must be a positive finite number"],
    ["a shape type it does not draw", { shapes: [{ type: "star", colour: "--c-w" }] }, "Konva2D: shape 0 has unknown type star"],
    ["a shape colour that is not a token", { shapes: [{ type: "circle", x: 1, y: 1, r: 2, colour: "#ff0000" }] }, "Konva2D: shape 0 needs a colour token such as --c-w"],
    ["a shape coordinate that is not a number", { shapes: [{ type: "circle", x: Number.NaN, y: 1, r: 2, colour: "--c-w" }] }, "Konva2D: shape 0 x must be a finite number"],
    ["a missing fallback", { fallback: undefined }, "Konva2D: fallback is required"],
    ["a step past the last one", { step: 4 }, "Konva2D: step must be a whole number from 0 to 3"],
    ["a blank label", { label: "  " }, "Konva2D: label must be a non-empty string"],
    ["a legend row with no label", { legend: [{ id: "l", label: " ", swatch: "--ink", shape: "dot" }] }, "Konva2D: legend 0 needs a label"],
    ["a legend swatch that is not a token", { legend: [{ id: "l", label: "Loss", swatch: "#111111", shape: "dot" }] }, "Konva2D: legend 0 needs a swatch colour token such as --c-w"],
    ["a text size under 12px", { shapes: [{ type: "text", x: 1, y: 1, text: "loss", colour: "--ink-muted", size: 11 }] }, "Konva2D: shape 0 size must be a number of at least 12"],
  ])("%s throws, and does not reach the canvas", (_, over, msg) => {
    expect(() => render(<Konva2D {...withBad(over)} />)).toThrow(msg);
    expect(konva.calls).toHaveLength(0);
  });

  it("inside FigureBoundary the bad data shows the figure's own error and a retry, and the page stays", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <div>
        <p>Text beside the figure</p>
        <FigureBoundary label="Loss during gradient descent">
          <Konva2D {...base} viewBox={[0, 180]} step={0} onStep={() => {}} />
        </FigureBoundary>
      </div>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByText("Text beside the figure")).toBeInTheDocument();
  });
});

describe("Konva2D: failure paths", () => {
  it("a throw while drawing swaps to the fallback table with a note", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    konva.fail = true;
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    expect(await screen.findByRole("table", { name: "Loss by step" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("A plain version of the same values is shown.");
    expect(screen.queryByRole("group", { name: STAGE })).toBeNull();
    // The step buttons stay: they move the describe text and the live region, not the drawing.
    expect(screen.getByRole("group", { name: "Steps" })).toBeInTheDocument();
  });

  it("with no 2D canvas at all, it never mounts the stage and shows the fallback from the start", async () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    vi.resetModules(); // the 2D probe is cached per module: a fresh import probes again
    const { default: Fresh } = await import("./Konva2D.jsx");
    render(<Fresh {...base} step={0} onStep={() => {}} />);
    expect(screen.getByRole("table", { name: "Loss by step" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("The drawing is not available here.");
    expect(konva.calls).toHaveLength(0);
    expect(screen.queryByRole("group", { name: STAGE })).toBeNull();
  });
});

describe("Konva2D: legend words and keys line", () => {
  it("a legend row with no kind given says no word (the default kind is empty)", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    const row = within(screen.getByRole("list", { name: "Loss during gradient descent, values" })).getByRole("listitem");
    expect(row.querySelector(".sr-only")).toBeNull();
    expect(row).toHaveTextContent("Loss9");
  });

  it("a legend row with a kind says that word", () => {
    render(<Konva2D {...base} step={0} onStep={() => {}} legend={[{ id: "s", label: "Series", value: "9", swatch: "--ink", shape: "dot", kind: "series" }]} />);
    const row = within(screen.getByRole("list", { name: "Loss during gradient descent, values" })).getByRole("listitem");
    expect(row.querySelector(".sr-only")).toHaveTextContent("series,");
  });

  it("the keys line is in the DOM only for a live plot with onStep", () => {
    const keys = "Left and Right arrows change the step. Home and End go to the first and last step.";
    const { unmount } = render(<Konva2D {...base} step={0} />);
    expect(screen.queryByText(keys)).toBeNull();
    unmount();
    render(<Konva2D {...base} step={0} onStep={() => {}} />);
    expect(screen.getByText(keys)).toBeInTheDocument();
  });
});
