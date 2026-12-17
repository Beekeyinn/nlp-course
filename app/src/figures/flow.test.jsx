import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Flow } from "./Flow.jsx";
import { FigureBoundary } from "./FigureBoundary.jsx";
import { SectionBoundary } from "../subject/SectionBoundary.jsx";

// Vitest does not process CSS imports, so the figures.css rules (pointer-events on boxes) are
// injected as a <style> element from the real file. getComputedStyle then reads the shipped rules.
let styleEl;
beforeAll(() => {
  styleEl = document.createElement("style");
  styleEl.textContent = readFileSync(join(__dirname, "figures.css"), "utf8");
  document.head.appendChild(styleEl);
});
afterAll(() => styleEl.remove());

const panel = (title, text) => ({ title, content: <p>{text}</p> });
const nodes = [
  { id: "qk", label: "Q K^T", sub: "scores", position: { x: 0, y: 0 }, math: panel("Scores", "Q times K transposed") },
  { id: "scale", label: "Scale", position: { x: 220, y: 0 } },
  { id: "soft", label: "Softmax", sub: "row-wise", position: { x: 440, y: 0 }, math: panel("Softmax", "Each row sums to one") },
  { id: "wv", label: "Weights·V", position: { x: 660, y: 0 }, math: panel("Weighted sum", "Weights times V") },
];
const edges = [
  { id: "e1", source: "qk", target: "scale", packet: "[2, 2]" },
  { id: "e2", source: "scale", target: "soft", packet: "[2, 1]" },
  { id: "e3", source: "soft", target: "wv" },
];
const base = { nodes, edges, activeIds: [], step: 0, label: "Attention pipeline" };

const renderFlow = (props = {}) => render(<Flow {...base} {...props} />);
const boxButton = (name) => screen.getByRole("button", { name });
// One MathPanel per Flow. Looked up by element: its accessible name is empty once closed (title clears).
const dialogOf = () => document.querySelector("dialog.mathpanel");
const showModal = () => HTMLDialogElement.prototype.showModal;

// Overflow probe: only .flow-scroll reports a wider scrollWidth, so only the wrapper overflows.
let overflowing = false;
let laidOut = false; // non-zero clientWidth while fitting
const restore = [];
function stubProp(key, getter) {
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, key);
  restore.push(() => (desc ? Object.defineProperty(Element.prototype, key, desc) : delete Element.prototype[key]));
  Object.defineProperty(Element.prototype, key, { configurable: true, get: getter });
}

beforeEach(() => {
  overflowing = false;
  laidOut = false;
  showModal().mockClear();
  stubProp("scrollWidth", function scrollWidth() {
    return this.classList?.contains("flow-scroll") && overflowing ? 400 : 0;
  });
  stubProp("clientWidth", function clientWidth() {
    return this.classList?.contains("flow-scroll") && (overflowing || laidOut) ? 200 : 0;
  });
});
afterEach(() => {
  while (restore.length) restore.pop()();
});

describe("Flow structure and names", () => {
  it("is a group named by its label", () => {
    renderFlow();
    expect(screen.getByRole("group", { name: "Attention pipeline" })).toBeInTheDocument();
  });

  it("a node with math is a button with aria-haspopup=dialog, named by label then sub, and no aria-label", () => {
    renderFlow();
    const qk = boxButton(/^Q K\^T/);
    expect(qk.tagName).toBe("BUTTON");
    expect(qk).toHaveAttribute("aria-haspopup", "dialog");
    expect(qk).toHaveAccessibleName("Q K^T scores");
    expect(qk).not.toHaveAttribute("aria-label");
  });

  it("a node without math is a plain box, not a button", () => {
    const { container } = renderFlow();
    const scale = container.querySelector(".flow-box:not(button)");
    expect(scale.tagName).toBe("DIV");
    expect(scale).toHaveTextContent("Scale");
    expect(screen.queryByRole("button", { name: /Scale/ })).toBeNull();
  });

  it("node buttons follow the nodes array in DOM (tab) order", () => {
    const { container } = renderFlow();
    const order = [...container.querySelectorAll(".flow-box")].map((n) => n.textContent);
    expect(order).toEqual(["Q K^T scores", "Scale", "Softmax row-wise", "Weights·V"]);
    expect(container.querySelectorAll("button.flow-box")).toHaveLength(3);
  });

  it("the visible packet labels are text in the overlay, which is aria-hidden", () => {
    const { container } = renderFlow();
    expect(screen.getByText("[2, 2]")).toBeInTheDocument();
    expect(screen.getByText("[2, 1]")).toBeInTheDocument();
    expect(container.querySelector(".flow-overlay")).toHaveAttribute("aria-hidden", "true");
  });

  it("a hidden list of edges gives the flow in words, with and without a packet", () => {
    renderFlow();
    const list = screen.getByRole("list", { name: "Data flow" });
    expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Q K^T to Scale: [2, 2]",
      "Scale to Softmax: [2, 1]",
      "Softmax to Weights·V",
    ]);
  });

  it("the xyflow attribution is hidden (licence notice ships in THIRD-PARTY-LICENSES.md)", () => {
    const { container } = renderFlow();
    expect(container.querySelector(".react-flow__attribution")).toBeNull();
    expect(container.querySelector('a[href*="reactflow.dev"], a[href*="xyflow.com"]')).toBeNull();
  });

  it("shows the maths hint only when some node has math", () => {
    const { unmount } = renderFlow();
    expect(screen.getByText("Select a box to see its maths.")).toBeInTheDocument();
    unmount();
    renderFlow({ nodes: [{ id: "a", label: "Plain", position: { x: 0, y: 0 } }], edges: [] });
    expect(screen.queryByText("Select a box to see its maths.")).toBeNull();
  });
});

describe("Flow active state", () => {
  it("active nodes get aria-current=step; others do not", () => {
    const { container } = renderFlow({ activeIds: ["qk", "e1"] });
    expect(boxButton(/^Q K/)).toHaveAttribute("aria-current", "step");
    expect(boxButton(/^Softmax/)).not.toHaveAttribute("aria-current");
    expect(container.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
  });

  it("an active edge gets one packet dot; inactive edges get none", () => {
    const { container } = renderFlow({ activeIds: ["e1"] });
    expect(container.querySelectorAll(".flow-dot")).toHaveLength(1);
    expect(container.querySelector('.flow-edge[data-active]')).not.toBeNull();
  });

  it("no active edge means no dot", () => {
    const { container } = renderFlow({ activeIds: [] });
    expect(container.querySelector(".flow-dot")).toBeNull();
  });
});

describe("Flow packet motion", () => {
  it("animate=false: a forward step never adds the moving class", () => {
    const { rerender, container } = renderFlow({ activeIds: ["e1"], animate: false, step: 0 });
    rerender(<Flow {...base} activeIds={["e2"]} animate={false} step={1} />);
    expect(container.querySelector(".flow-dot")).not.toBeNull();
    expect(container.querySelector(".flow-dot-move")).toBeNull();
  });

  it("animate=true: a forward step adds the moving class", () => {
    const { rerender, container } = renderFlow({ activeIds: ["e1"], animate: true, step: 0 });
    rerender(<Flow {...base} activeIds={["e2"]} animate step={1} />);
    expect(container.querySelector(".flow-dot-move")).not.toBeNull();
  });

  it("a backward step never adds the moving class (Back shows the earlier state at once)", () => {
    const { rerender, container } = renderFlow({ activeIds: ["e2"], animate: true, step: 1 });
    rerender(<Flow {...base} activeIds={["e1"]} animate step={0} />);
    expect(container.querySelector(".flow-dot")).not.toBeNull();
    expect(container.querySelector(".flow-dot-move")).toBeNull();
  });
});

describe("Flow opening MathPanel", () => {
  it("Enter on a node opens its maths panel, focuses Close and reports the node", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderFlow({ onOpen });
    const qk = boxButton(/^Q K/);
    qk.focus();
    await user.keyboard("{Enter}");
    expect(showModal()).toHaveBeenCalled();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    expect(dlg).toHaveAttribute("open");
    expect(dlg).toHaveTextContent("Q times K transposed");
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "qk", label: "Q K^T" }));
  });

  it("Space on a node opens its maths panel", async () => {
    const user = userEvent.setup();
    renderFlow();
    boxButton(/^Softmax/).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("dialog", { name: "Softmax" })).toHaveAttribute("open");
  });

  it("a mouse click on a node opens its maths panel", async () => {
    // userEvent refuses targets whose nearest pointer-events value is none. xyflow puts none on the
    // node wrapper; .flow-box{pointer-events:auto} must win for the button to be clickable.
    const user = userEvent.setup();
    renderFlow();
    await user.click(boxButton(/^Q K/));
    expect(dialogOf()).toHaveAttribute("open");
    expect(screen.getByRole("dialog", { name: "Scores" })).toBeInTheDocument();
  });

  it("raw mousedown, mouseup and click on a node open its maths panel", () => {
    renderFlow();
    const qk = boxButton(/^Q K/);
    fireEvent.mouseDown(qk, { button: 0 });
    fireEvent.mouseUp(qk, { button: 0 });
    fireEvent.click(qk, { button: 0 });
    expect(dialogOf()).toHaveAttribute("open");
  });

  it("a maths button computes pointer-events:auto, so the node wrapper's none does not reach it", () => {
    renderFlow();
    expect(getComputedStyle(boxButton(/^Q K/)).pointerEvents).toBe("auto");
    expect(getComputedStyle(boxButton(/^Softmax/)).pointerEvents).toBe("auto");
  });

  it("a plain box without math also computes pointer-events:auto", () => {
    const { container } = renderFlow();
    expect(getComputedStyle(container.querySelector(".flow-box:not(button)")).pointerEvents).toBe("auto");
  });

  it("nodes stay fixed: not draggable, not selectable, not focusable through xyflow", () => {
    const { container } = renderFlow();
    expect(container.querySelectorAll(".react-flow__node")).toHaveLength(nodes.length);
    for (const wrapper of container.querySelectorAll(".react-flow__node")) {
      expect(wrapper.classList.contains("draggable")).toBe(false);
      expect(wrapper.classList.contains("selectable")).toBe(false);
      expect(wrapper).not.toHaveAttribute("tabindex");
    }
  });

  it("the maths dialog is named by its title", () => {
    renderFlow();
    fireEvent.click(boxButton(/^Softmax/));
    expect(screen.getByRole("dialog", { name: "Softmax" })).toBeInTheDocument();
  });
});

describe("Flow closing MathPanel and focus return", () => {
  const closers = {
    "Close button": () => fireEvent.click(screen.getByRole("button", { name: "Close" })),
    "backdrop click": () => {
      fireEvent.pointerDown(dialogOf());
      fireEvent.click(dialogOf());
    },
    "cancel event": () => fireEvent(dialogOf(), new Event("cancel", { cancelable: true })),
    "Escape keydown": () => fireEvent.keyDown(screen.getByRole("button", { name: "Close" }), { key: "Escape" }),
  };
  it.each(Object.keys(closers))("%s closes it, removes the content and returns focus to that node", (how) => {
    renderFlow();
    const qk = boxButton(/^Q K/);
    // fireEvent skips the pointer-events check that blocks a real mouse (see the mouse-click test).
    fireEvent.click(qk);
    expect(dialogOf()).toHaveAttribute("open");
    closers[how]();
    expect(dialogOf()).not.toHaveAttribute("open");
    expect(screen.queryByText("Q times K transposed")).toBeNull();
    expect(document.activeElement).toBe(qk);
  });

  it("a click inside the panel body does not close it", async () => {
    const user = userEvent.setup();
    renderFlow();
    const qk = boxButton(/^Q K/);
    qk.focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByText("Q times K transposed"));
    expect(dialogOf()).toHaveAttribute("open");
  });

  it("a lone click on the dialog after a keyboard reopen does not close it (backdrop race)", async () => {
    const user = userEvent.setup();
    renderFlow();
    const qk = boxButton(/^Q K/);
    qk.focus();
    await user.keyboard("{Enter}");
    expect(dialogOf()).toHaveAttribute("open");
    // The stray click a real pointer parked over the backdrop can leave behind: no pointerdown.
    fireEvent.click(dialogOf());
    expect(dialogOf()).toHaveAttribute("open");
  });

  it("focus returns to the second node when that node opened the panel", () => {
    renderFlow();
    const soft = boxButton(/^Softmax/);
    fireEvent.click(soft);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(document.activeElement).toBe(soft);
  });
});

describe("Flow packet label placement", () => {
  it("a horizontal edge's packet label has data-side=above", () => {
    const { container } = renderFlow();
    expect(screen.getByText("[2, 2]")).toHaveAttribute("data-side", "above");
    expect(container.querySelectorAll('.flow-packet[data-side="above"]')).toHaveLength(2);
  });

  it("a mostly vertical edge's packet label has data-side=right when the chip clears the target, and the hidden list still reads it", () => {
    const tall = [
      { id: "top", label: "Top", position: { x: 0, y: 0 } },
      { id: "bottom", label: "Bottom", position: { x: 400, y: 300 } },
    ];
    renderFlow({ nodes: tall, edges: [{ id: "v", source: "top", target: "bottom", packet: "[1]" }] });
    expect(screen.getByText("[1]")).toHaveAttribute("data-side", "right");
    expect(within(screen.getByRole("list", { name: "Data flow" })).getByText("Top to Bottom: [1]")).toBeInTheDocument();
  });

  it("a steep edge whose side chip would run into the target box puts its label above instead", () => {
    const tall = [
      { id: "top", label: "Top", position: { x: 0, y: 0 } },
      { id: "bottom", label: "Bottom", position: { x: 200, y: 300 } },
    ];
    renderFlow({ nodes: tall, edges: [{ id: "v", source: "top", target: "bottom", packet: "[1]" }] });
    expect(screen.getByText("[1]")).toHaveAttribute("data-side", "above");
  });

  it("packet labels sit inside the aria-hidden overlay, so the list is the only accessible form", () => {
    renderFlow();
    const label = screen.getByText("[2, 1]");
    expect(label.closest(".flow-overlay")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("list", { name: "Data flow" })).toBeInTheDocument();
  });
});

describe("Flow pan and zoom are off", () => {
  it("wheel and drag leave the viewport and node positions unchanged", () => {
    const { container } = renderFlow();
    const vp = container.querySelector(".react-flow__viewport");
    const firstNode = container.querySelector(".react-flow__node");
    const viewportBefore = vp.style.transform;
    const nodeBefore = firstNode.style.transform;
    const wheelNotPrevented = fireEvent.wheel(vp, { deltaY: 120 });
    expect(wheelNotPrevented).toBe(true);
    fireEvent.mouseDown(firstNode, { clientX: 10, clientY: 10, button: 0 });
    fireEvent.mouseMove(firstNode, { clientX: 200, clientY: 150, button: 0 });
    fireEvent.mouseUp(firstNode, { clientX: 200, clientY: 150, button: 0 });
    expect(vp.style.transform).toBe(viewportBefore);
    expect(vp.style.transform).toMatch(/translate\(0px,\s*0px\)\s*scale\(1\)/);
    expect(firstNode.style.transform).toBe(nodeBefore);
  });
});

describe("Flow overflow wrapper", () => {
  it("is not focusable or named when it does not overflow", () => {
    const { container } = renderFlow();
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("becomes a labelled, focusable group while it overflows, and drops that when it stops", () => {
    overflowing = true;
    const { container } = renderFlow();
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(screen.getByRole("group", { name: "Diagram (scrolls sideways)" })).toBe(scroller);

    laidOut = true; // measured, fits (zero read = hidden panel, ignored)
    overflowing = false;
    act(() => {
      for (const ro of ResizeObserver.instances) ro.trigger();
    });
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });
});

// Auto-scroll of the lit box inside the diagram's own scroller. Boxes sit at x 8..168, 243.8..403.8, 479.6..639.6, 699.6..859.6 (edge gaps widened for labels); canvas 867.6 wide.
describe("Flow keeps the active box in view inside its scroller", () => {
  const dims = { scrollWidth: 868, clientWidth: 300 };
  let sl;
  let scrollTo;

  // Per-element probes beat the prototype stubs, so layout numbers are controlled and scrollLeft round-trips.
  function arm(scroller, { view = dims.clientWidth, withScrollTo = true } = {}) {
    sl = 0;
    Object.defineProperty(scroller, "scrollWidth", { configurable: true, get: () => dims.scrollWidth });
    Object.defineProperty(scroller, "clientWidth", { configurable: true, get: () => view });
    Object.defineProperty(scroller, "scrollLeft", { configurable: true, get: () => sl, set: (v) => (sl = v) });
    scrollTo = vi.fn(({ left }) => {
      sl = left;
    });
    scroller.scrollTo = withScrollTo ? scrollTo : undefined;
  }
  const mount = (props = {}, armOpts) => {
    overflowing = true;
    const utils = renderFlow({ activeIds: ["qk"], step: 0, ...props });
    const scroller = utils.container.querySelector(".flow-scroll");
    arm(scroller, armOpts);
    const go = (extra) => utils.rerender(<Flow {...base} {...extra} />);
    return { ...utils, scroller, go };
  };
  const pageScroll = () => {
    const a = vi.spyOn(Element.prototype, "scrollIntoView");
    const b = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    return [a, b];
  };

  // 150 px column: under one box (160), so no wrap or scale; must cut.
  beforeEach(() => {
    stubProp("clientWidth", function clientWidth() {
      return this.classList?.contains("flow-scroll") ? 150 : 0;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    setMedia("(prefers-reduced-motion: reduce)", false);
    delete document.documentElement.dataset.motion;
  });

  it("a step to a box off screen scrolls the scroller (smooth) and never the page", () => {
    const spies = pageScroll();
    const { go } = mount();
    go({ activeIds: ["e2", "soft"], step: 2 });
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ left: expect.closeTo(355.6, 5), behavior: "smooth" }); // Softmax right 639.6 + 16 - 300
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it("stepping back to the first box scrolls the scroller home", () => {
    const { go } = mount();
    go({ activeIds: ["wv"], step: 3 });
    expect(sl).toBe(868 - 300); // the last box would reach 575.6; the canvas stops at 568

    go({ activeIds: ["qk"], step: 0 });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: "smooth" });
    expect(sl).toBe(0);
  });

  it("does nothing when the lit part is already inside the view", () => {
    const { go } = mount({}, { view: 900 });
    go({ activeIds: ["soft"], step: 2 });
    go({ activeIds: ["e1", "scale"], step: 1 });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("scrolls only as far as needed: a box just past the right edge moves the view by the overshoot", () => {
    const { go } = mount();
    go({ activeIds: ["scale"], step: 1 }); // 243.8..403.8 + 16 = 419.8 > 300
    expect(scrollTo).toHaveBeenCalledWith({ left: expect.closeTo(119.8, 5), behavior: "smooth" });
  });

  it("uses behavior auto under the OS reduced-motion preference", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { go } = mount();
    go({ activeIds: ["wv"], step: 3 });
    expect(scrollTo).toHaveBeenCalledWith({ left: 568, behavior: "auto" });
  });

  it("uses behavior auto under the site Motion switch too", () => {
    document.documentElement.dataset.motion = "reduced";
    const { go } = mount();
    go({ activeIds: ["wv"], step: 3 });
    expect(scrollTo).toHaveBeenCalledWith({ left: 568, behavior: "auto" });
  });

  it("when the lit part is wider than the view it keeps the latest (right) end visible", () => {
    const { go } = mount({}, { view: 100 });
    go({ activeIds: ["e2", "soft"], step: 2 }); // 387.8..655.6 is 267.8 wide
    expect(scrollTo).toHaveBeenCalledWith({ left: expect.closeTo(655.6 - 100, 5), behavior: "smooth" });
  });

  it("falls back to scrollLeft where Element.scrollTo is missing", () => {
    const { go } = mount({}, { withScrollTo: false });
    go({ activeIds: ["wv"], step: 3 });
    expect(sl).toBe(568);
  });

  it("a plain re-render on the same step does not undo the learner's own scrolling", () => {
    const { go } = mount();
    go({ activeIds: ["soft"], step: 2 });
    scrollTo.mockClear();
    sl = 90; // learner scrolled by hand
    go({ activeIds: ["soft"], step: 2 });
    go({ activeIds: ["soft"], step: 2 });
    expect(scrollTo).not.toHaveBeenCalled();
    expect(sl).toBe(90);
  });

  it("does not scroll when the diagram fits, and shows no cue", () => {
    const { container, rerender } = renderFlow({ activeIds: ["qk"], step: 0 });
    const scroller = container.querySelector(".flow-scroll");
    arm(scroller);
    Object.defineProperty(scroller, "scrollWidth", { configurable: true, get: () => 300 });
    rerender(<Flow {...base} activeIds={["wv"]} step={3} />);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.queryByText("The diagram scrolls sideways.")).toBeNull();
    expect(scroller).not.toHaveAttribute("aria-describedby");
  });

  it("focusing a box that is off screen scrolls it into view inside the scroller", () => {
    const spies = pageScroll();
    const { scroller } = mount();
    act(() => boxButton(/^Softmax/).focus());
    expect(scrollTo).toHaveBeenCalledWith({ left: expect.closeTo(355.6, 5), behavior: "smooth" });
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    expect(scroller.scrollLeft).toBeCloseTo(355.6, 5);
  });

  it("focusing a box that is already visible does not scroll", () => {
    mount();
    act(() => boxButton(/^Q K/).focus());
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("shows a text cue while it overflows, and the scroll region is described by it", () => {
    const { scroller } = mount();
    const cue = screen.getByText("The diagram scrolls sideways.");
    expect(cue).toBeVisible();
    expect(scroller).toHaveAttribute("aria-describedby", cue.id);
    expect(scroller).toHaveAccessibleDescription("The diagram scrolls sideways.");
    expect(scroller).toHaveAccessibleName("Diagram (scrolls sideways)");
    expect(cue.closest(".flow")).not.toBeNull();
    expect(scroller.parentElement.contains(cue)).toBe(true);
    expect(cue.nextElementSibling).toBe(scroller); // cue sits above the canvas, before the scroller
  });

  it("drops the cue and the description when it stops overflowing", () => {
    const { scroller } = mount();
    expect(screen.getByText("The diagram scrolls sideways.")).toBeInTheDocument();
    overflowing = false;
    Object.defineProperty(scroller, "scrollWidth", { configurable: true, get: () => 200 });
    Object.defineProperty(scroller, "clientWidth", { configurable: true, get: () => 200 });
    act(() => {
      for (const ro of ResizeObserver.instances) ro.trigger();
    });
    expect(screen.queryByText("The diagram scrolls sideways.")).toBeNull();
    expect(scroller).not.toHaveAttribute("aria-describedby");
  });
});

describe("Flow viewport wrapper", () => {
  it("the cue and the scroller sit in one .flow-viewport, cue first, the scroller keeps its group role and description", () => {
    overflowing = true;
    const { container } = renderFlow();
    const vp = container.querySelector(".flow-viewport");
    const scroller = vp.querySelector(".flow-scroll");
    const cue = screen.getByText("The diagram scrolls sideways.");
    expect(cue.parentElement).toBe(vp);
    expect(scroller.parentElement).toBe(vp);
    expect(cue.compareDocumentPosition(scroller) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-describedby", cue.id);
  });

  it("data-more (edge fade) is set while more lies right and removed at the right end", () => {
    overflowing = true;
    const { container } = renderFlow();
    const vp = container.querySelector(".flow-viewport");
    const scroller = vp.querySelector(".flow-scroll");
    expect(vp).toHaveAttribute("data-more");
    Object.defineProperty(scroller, "scrollLeft", { configurable: true, get: () => 200 }); // 200 + 200 = scrollWidth 400
    fireEvent.scroll(scroller);
    expect(vp).not.toHaveAttribute("data-more");
  });

  it("no data-more when the diagram fits", () => {
    const { container } = renderFlow();
    expect(container.querySelector(".flow-viewport")).not.toHaveAttribute("data-more");
  });
});

describe("Flow xyflow root role", () => {
  it("is presentation after render and after a step change", () => {
    const { container, rerender } = renderFlow({ activeIds: ["qk"], step: 0 });
    const root = container.querySelector(".react-flow");
    expect(root).toHaveAttribute("role", "presentation");
    rerender(<Flow {...base} activeIds={["e1"]} step={1} />);
    expect(container.querySelector(".react-flow")).toHaveAttribute("role", "presentation");
  });
});

describe("Flow keeps an open panel live", () => {
  it("updates the open panel's title and content when nodes change", () => {
    const { rerender } = renderFlow();
    fireEvent.click(boxButton(/^Q K/));
    expect(screen.getByRole("dialog", { name: "Scores" })).toHaveTextContent("Q times K transposed");
    const changed = nodes.map((n) => (n.id === "qk" ? { ...n, math: panel("Scores v2", "Fresh body") } : n));
    rerender(<Flow {...base} nodes={changed} />);
    const dlg = screen.getByRole("dialog", { name: "Scores v2" });
    expect(dlg).toHaveAttribute("open");
    expect(dlg).toHaveTextContent("Fresh body");
    expect(dlg).not.toHaveTextContent("Q times K transposed");
  });

  it("closes the panel when its node is removed from the nodes", () => {
    const { rerender } = renderFlow();
    fireEvent.click(boxButton(/^Q K/));
    expect(dialogOf()).toHaveAttribute("open");
    rerender(
      <Flow
        {...base}
        nodes={nodes.filter((n) => n.id !== "qk")}
        edges={edges.filter((e) => e.source !== "qk" && e.target !== "qk")}
      />,
    );
    expect(dialogOf()).not.toHaveAttribute("open");
    expect(screen.queryByText("Q times K transposed")).toBeNull();
  });
});

describe("Flow authoring errors and labels", () => {
  it("an edge with an unknown endpoint throws; a section boundary shows the message", () => {
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <SectionBoundary id="flow">
          <Flow {...base} edges={[{ id: "e1", source: "zzz", target: "scale" }]} />
        </SectionBoundary>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent('Flow edge "e1": unknown node "zzz"');
    } finally {
      errs.mockRestore();
    }
  });

  it("the same error inside a FigureBoundary shows the figure fallback", () => {
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <FigureBoundary label="Pipeline">
          <Flow {...base} edges={[{ id: "e1", source: "qk", target: "zzz" }]} />
        </FigureBoundary>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The figure could not be drawn. The text below still explains this step.",
      );
    } finally {
      errs.mockRestore();
    }
  });

  it("the hidden data-flow list names boxes by label, never by raw id", () => {
    renderFlow();
    const text = screen.getByRole("list", { name: "Data flow" }).textContent;
    for (const id of ["qk", "scale", "soft", "wv"]) expect(text).not.toMatch(new RegExp(`\\b${id}\\b`));
  });

  it("the packet dot is sized by a token and centred with translate(-50%, -50%)", () => {
    const css = readFileSync(join(__dirname, "figures.css"), "utf8");
    const block = /\.flow-dot\s*\{([^}]*)\}/.exec(css)[1];
    expect(block).not.toMatch(/0\.75rem/);
    expect(block).toMatch(/var\(--sp-3\)/);
    expect(block).toMatch(/translate\(-50%,\s*-50%\)/);
  });
});

describe("Flow touch and the xyflow pane", () => {
  // jsdom has no computed touch-action (getComputedStyle returns ""), so this reads the shipped rule.
  // The real computed value is checked in Chromium (touch swipe recheck).
  it("figures.css overrides xyflow's pane touch-action to auto", () => {
    const rules = [...document.styleSheets].flatMap((s) => [...s.cssRules]);
    const rule = rules.find((r) => r.selectorText === ".flow .react-flow__pane");
    expect(rule?.style.getPropertyValue("touch-action")).toBe("auto");
    const { container } = renderFlow();
    expect(container.querySelector(".react-flow__pane").matches(".flow .react-flow__pane")).toBe(true);
  });
});
