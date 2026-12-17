// Matrix and Network: table semantics, link names, tab order, the list fallback, and overflow handling.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "./FigureBoundary.jsx";
import { Matrix } from "./Matrix.jsx";
import { Network } from "./Network.jsx";
import { MAP_PITCH, wrapBands } from "./flowGeometry.js";
import { unitMaps } from "../pages/unitMaps.js";

// Pass-through spy: Network must hand wrapBands the map lane pitch.
vi.mock("./flowGeometry.js", async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, wrapBands: vi.fn(real.wrapBands) };
});

// Vitest does not process CSS imports: inject the real figures.css so getComputedStyle reads shipped rules.
const CSS = readFileSync(join(__dirname, "figures.css"), "utf8");
let styleEl;
beforeAll(() => {
  styleEl = document.createElement("style");
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);
});
afterAll(() => styleEl.remove());

// Overflow probe: only the two scrollers report a wider scrollWidth, and only while `overflowing`.
let overflowing = false;
let laidOut = false; // non-zero clientWidth while fitting
const restore = [];
function stubProp(key, getter) {
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, key);
  restore.push(() => (desc ? Object.defineProperty(Element.prototype, key, desc) : delete Element.prototype[key]));
  Object.defineProperty(Element.prototype, key, { configurable: true, get: getter });
}
const isScroller = (el) => !!el.classList && (el.classList.contains("matrix-scroll") || el.classList.contains("flow-scroll"));
beforeEach(() => {
  overflowing = false;
  laidOut = false;
  stubProp("scrollWidth", function scrollWidth() {
    return isScroller(this) && overflowing ? 400 : 0;
  });
  stubProp("clientWidth", function clientWidth() {
    return isScroller(this) && (overflowing || laidOut) ? 200 : 0;
  });
});
afterEach(() => {
  while (restore.length) restore.pop()();
});

// ---------- Matrix ----------

const columns = ["A", "B"];
const rows = [
  { label: "r1", cells: ["$x$", 2] },
  { label: "r2", cells: [<em key="e">rich</em>, "plain"] },
];
const renderMatrix = (props = {}) => render(<Matrix caption="C" columns={columns} rows={rows} {...props} />);

describe("Matrix semantics", () => {
  it("is a table named by its caption", () => {
    renderMatrix();
    expect(screen.getByRole("table", { name: "C" })).toBeInTheDocument();
  });

  it("column headers are th scope=col: the corner (Row) then the column names, in order", () => {
    renderMatrix();
    const heads = screen.getAllByRole("columnheader");
    expect(heads).toHaveLength(columns.length + 1);
    expect(heads.map((h) => h.textContent)).toEqual(["Row", "A", "B"]);
    for (const h of heads) expect(h).toHaveAttribute("scope", "col");
  });

  it("row headers are th scope=row and carry the row labels", () => {
    renderMatrix();
    const heads = screen.getAllByRole("rowheader");
    expect(heads.map((h) => h.textContent)).toEqual(["r1", "r2"]);
    for (const h of heads) expect(h).toHaveAttribute("scope", "row");
  });

  it("the header row has no td; the first th holds the corner name in an sr-only span", () => {
    const { container } = renderMatrix();
    expect(container.querySelectorAll("thead td")).toHaveLength(0);
    const first = container.querySelector('thead th[scope="col"]');
    expect(first.querySelector("span.sr-only")).toHaveTextContent("Row");
  });

  it("the corner prop names the top-left header", () => {
    const { container } = renderMatrix({ corner: "Model family" });
    const first = container.querySelector('thead th[scope="col"]');
    expect(first.querySelector("span.sr-only")).toHaveTextContent("Model family");
    expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("Model family");
  });

  it("a $...$ string renders as inline maths, not raw dollar signs", () => {
    const { container } = renderMatrix();
    const cell = container.querySelector("tbody tr td");
    expect(cell.querySelector('.math-inline[role="math"]')).not.toBeNull();
    expect(cell.textContent).not.toContain("$");
  });

  it("a number renders as its text", () => {
    const { container } = renderMatrix();
    expect(container.querySelectorAll("tbody tr td")[1]).toHaveTextContent(/^2$/);
  });

  it("a ReactNode cell passes through unchanged", () => {
    const { container } = renderMatrix();
    expect(container.querySelector("tbody tr:nth-child(2) td em")).toHaveTextContent("rich");
  });

  it("a plain string cell is text with no maths", () => {
    const { container } = renderMatrix();
    const cell = container.querySelectorAll("tbody tr:nth-child(2) td")[1];
    expect(cell).toHaveTextContent(/^plain$/);
    expect(cell.querySelector('[role="math"]')).toBeNull();
  });
});

describe("Matrix highlight", () => {
  it("marks exactly the given cell with data-highlight and the word Marked", () => {
    const { container } = renderMatrix({ highlight: { row: 0, col: 1 } });
    const marked = container.querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0]).toBe(container.querySelectorAll("tbody tr")[0].querySelectorAll("td")[1]);
    expect(marked[0].querySelector(".matrix-mark")).toHaveTextContent("Marked");
  });

  it("with no highlight, no cell is marked and no Marked word appears", () => {
    const { container } = renderMatrix();
    expect(container.querySelector("td[data-highlight]")).toBeNull();
    expect(screen.queryByText("Marked")).toBeNull();
  });

  it("the highlight rule is a border (not colour alone) in figures.css", () => {
    expect(CSS).toMatch(/\.matrix td\[data-highlight\]\s*\{[^}]*border:/);
  });
});

describe("Matrix overflow wrapper", () => {
  it("is not focusable or named while the table fits", () => {
    const { container } = renderMatrix();
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("becomes a focusable named group while it overflows, and drops that when it stops", () => {
    overflowing = true;
    const { container } = renderMatrix();
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(screen.getByRole("group", { name: "C (scrolls sideways)" })).toBe(scroller);

    laidOut = true; // measured and fits
    overflowing = false;
    act(() => {
      for (const ro of ResizeObserver.instances) ro.trigger();
    });
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });
});

// ---------- Network ----------

const nodes = [
  { id: "a", label: "Alpha", sub: "1.1", href: "#/a", position: { x: 0, y: 0 } },
  { id: "b", label: "Beta", sub: "1.2", href: "#/b", position: { x: 300, y: 0 } },
  { id: "c", label: "Gamma", href: "#/c", position: { x: 300, y: 120 } },
];
const edges = [
  { id: "e1", source: "a", target: "b" },
  { id: "e2", source: "b", target: "c", relation: "extends" },
];
const renderNet = (props = {}) => render(<Network nodes={nodes} edges={edges} label="Map label" {...props} />);
const netLinks = (container) => [...container.querySelectorAll("a.net-node")];

describe("Network nodes are links", () => {
  it("each node is a link named by its visible text, label first, with its href", () => {
    renderNet();
    expect(screen.getByRole("link", { name: "Alpha 1.1" })).toHaveAttribute("href", "#/a");
    expect(screen.getByRole("link", { name: "Beta 1.2" })).toHaveAttribute("href", "#/b");
  });

  it("a node without sub is a link named by its label alone", () => {
    renderNet();
    expect(screen.getByRole("link", { name: "Gamma" })).toHaveAttribute("href", "#/c");
  });

  it("every node is an anchor with href (not a div or button)", () => {
    const { container } = renderNet();
    expect(netLinks(container)).toHaveLength(nodes.length);
    expect(container.querySelectorAll(".flow-box.net-node[href]")).toHaveLength(nodes.length);
  });

  it("the Tab order follows the nodes array", async () => {
    const user = userEvent.setup();
    renderNet();
    const seen = [];
    for (let i = 0; i < 3; i += 1) {
      await user.tab();
      seen.push(document.activeElement.textContent);
    }
    expect(seen).toEqual(["Alpha 1.1", "Beta 1.2", "Gamma"]);
  });

  it("the root is a named group inside an xyflow root that is presentation, not application", () => {
    const { container } = renderNet();
    expect(screen.getByRole("group", { name: "Map label" })).toHaveClass("network");
    expect(container.querySelector(".flow.network .react-flow")).toHaveAttribute("role", "presentation");
    expect(container.querySelector(".react-flow")).not.toHaveAttribute("role", "application");
  });
});

describe("Network current node", () => {
  it("currentId gets aria-current=page, and no other node does", () => {
    renderNet({ currentId: "b" });
    expect(screen.getByRole("link", { name: "Beta 1.2" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("without currentId no node has aria-current", () => {
    const { container } = renderNet();
    expect(container.querySelector("[aria-current]")).toBeNull();
  });

  it("the current node has a thicker accent border rule in figures.css", () => {
    expect(CSS).toMatch(/\.net-node\[aria-current="page"\]\s*\{[^}]*border:/);
  });
});

describe("Network hidden list", () => {
  it("Show as list is a closed details whose list has one item per edge", () => {
    const { container } = renderNet();
    const details = container.querySelector("details.net-list");
    expect(details).not.toHaveAttribute("open");
    expect(within(details).getByText("Show as list")).toBeInTheDocument();
    expect(details.querySelectorAll("ul li")).toHaveLength(edges.length);
  });

  it("list items name nodes by label, default verb feeds, custom relation when given", () => {
    const { container } = renderNet();
    const items = [...container.querySelectorAll("details.net-list ul li")].map((li) => li.textContent);
    expect(items).toEqual(["Alpha feeds Beta", "Beta extends Gamma"]);
    for (const text of items) expect(text).not.toMatch(/\b[abc]\b/);
  });

  it("no edges means no list at all", () => {
    const { container } = renderNet({ edges: [] });
    expect(container.querySelector("details")).toBeNull();
  });
});

describe("Network authoring errors", () => {
  it("an edge with an unknown node throws with the edge and node named", () => {
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => renderNet({ edges: [{ id: "e1", source: "a", target: "zz" }] })).toThrow(
        'Network edge "e1": unknown node "zz"',
      );
    } finally {
      errs.mockRestore();
    }
  });

  it("inside a FigureBoundary the same error shows the figure fallback with Try again", () => {
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <FigureBoundary label="Map">
          <Network nodes={nodes} edges={[{ id: "e1", source: "zz", target: "a" }]} label="Map label" />
        </FigureBoundary>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    } finally {
      errs.mockRestore();
    }
  });

  it("no nodes shows the empty message and draws no xyflow canvas", () => {
    const { container } = render(<Network nodes={[]} edges={[]} label="Empty" />);
    expect(screen.getByText("This map has no subjects yet.")).toBeInTheDocument();
    expect(container.querySelector(".react-flow")).toBeNull();
  });
});

describe("Network drawing layer", () => {
  it("draws one line per edge inside an aria-hidden overlay, with an arrow marker defined", () => {
    const { container } = renderNet();
    const overlay = container.querySelector(".flow-overlay");
    expect(overlay).toHaveAttribute("aria-hidden", "true");
    const lines = overlay.querySelectorAll("line.flow-edge");
    expect(lines).toHaveLength(edges.length);
    const marker = container.querySelector("marker");
    expect(marker).not.toBeNull();
    for (const line of lines) expect(line.getAttribute("marker-end")).toBe(`url(#${marker.id})`);
  });

  it("an in-band horizontal edge crossed by another edge is a path with a hop; an uncrossed edge stays a line", () => {
    // a to c runs level at y 246 (canvas px); b to d drops through it at x 400.
    const cross = [
      { id: "a", label: "A", href: "#/a", position: { x: 0, y: 200 } },
      { id: "c", label: "C", href: "#/c", position: { x: 600, y: 200 } },
      { id: "b", label: "B", href: "#/b", position: { x: 300, y: 0 } },
      { id: "d", label: "D", href: "#/d", position: { x: 300, y: 400 } },
    ];
    const links = [
      { id: "ac", source: "a", target: "c" },
      { id: "bd", source: "b", target: "d" },
    ];
    const { container } = render(<Network nodes={cross} edges={links} label="Cross map" />);
    const overlay = container.querySelector(".flow-overlay");
    const paths = overlay.querySelectorAll("path.flow-edge");
    expect(paths).toHaveLength(1);
    expect(paths[0].getAttribute("d")).toContain("Q400 238");
    expect(paths[0].getAttribute("marker-end")).toBe(`url(#${container.querySelector("marker").id})`);
    expect(overlay.querySelectorAll("line.flow-edge")).toHaveLength(1);
  });

  it("xyflow edges are never drawn (no react-flow__edge elements)", () => {
    const { container } = renderNet();
    expect(container.querySelectorAll(".react-flow__edge")).toHaveLength(0);
  });

  it("the wheel leaves the viewport unchanged (pan and zoom are off)", () => {
    const { container } = renderNet();
    const vp = container.querySelector(".react-flow__viewport");
    const before = vp.style.transform;
    const notPrevented = fireEvent.wheel(vp, { deltaY: 120 });
    expect(notPrevented).toBe(true);
    expect(vp.style.transform).toBe(before);
  });

  it("node boxes compute pointer-events:auto so links receive clicks", () => {
    const { container } = renderNet();
    expect(getComputedStyle(container.querySelector("a.net-node")).pointerEvents).toBe("auto");
  });

  it("figures.css sets the xyflow pane to touch-action:auto", () => {
    const rules = [...document.styleSheets].flatMap((s) => [...s.cssRules]);
    const rule = rules.find((r) => r.selectorText === ".flow .react-flow__pane");
    expect(rule?.style.getPropertyValue("touch-action")).toBe("auto");
  });
});

describe("Network scrolling region", () => {
  it("the scroller is not focusable or named while the map fits", () => {
    const { container } = renderNet();
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("a map too wide to cut or scale to the column lists its stages: no focusable scroller", () => {
    overflowing = true;
    // 180 px column: under one box, so no wrap or scale; lists stages.
    stubProp("clientWidth", function clientWidth() {
      return this.classList?.contains("flow-scroll") ? 180 : 0;
    });
    const { container } = renderNet();
    const scroller = container.querySelector(".flow-scroll");
    expect(container.querySelector("ol.net-stages")).not.toBeNull();
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(screen.queryByRole("group", { name: /scrolls/ })).toBeNull();
  });
});

describe("Network scrolling state", () => {
  // Unit 1 map fits the 928 column by cutting into bands, yet still overflows its scroller.
  const scrollingMap = () => {
    stubProp("clientWidth", function clientWidth() {
      return this.classList?.contains("flow-scroll") ? 928 : 0;
    });
    stubProp("scrollWidth", function scrollWidth() {
      return this.classList?.contains("flow-scroll") ? 1200 : 0;
    });
    const { nodes, edges } = unitMaps.u1;
    return render(<Network nodes={nodes} edges={edges} label="Unit 1 map" />);
  };

  it("shows the cue above the scroller inside .flow-viewport, and describes the scroller by it", () => {
    const { container } = scrollingMap();
    const vp = container.querySelector(".flow-viewport");
    const scroller = vp.querySelector(".flow-scroll");
    const cue = screen.getByText("The map scrolls sideways.");
    expect(cue.parentElement).toBe(vp);
    expect(cue.compareDocumentPosition(scroller) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cue.textContent).toBe("The map scrolls sideways.");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("aria-describedby", cue.id);
    expect(scroller).toHaveAccessibleName("Concept map (scrolls sideways)");
    expect(scroller).toHaveAccessibleDescription("The map scrolls sideways.");
  });

  it("the edge fade shows while more lies right, and goes at the right end", () => {
    const { container } = scrollingMap();
    const vp = container.querySelector(".flow-viewport");
    const scroller = vp.querySelector(".flow-scroll");
    expect(vp).toHaveAttribute("data-more");
    Object.defineProperty(scroller, "scrollLeft", { configurable: true, get: () => 300 }); // 300 + 928 >= 1200 - 1
    fireEvent.scroll(scroller);
    expect(vp).not.toHaveAttribute("data-more");
  });
});

// Real unit maps at a fixed column width (the scroller's clientWidth, read by useWidth on mount).
describe("Network fit at a column width", () => {
  const atColumn = (px) =>
    stubProp("clientWidth", function clientWidth() {
      return this.classList?.contains("flow-scroll") ? px : 0;
    });
  const hrefs = (root) => [...root.querySelectorAll("a.net-node")].map((a) => a.getAttribute("href"));

  it("at 928 the unit 1 map is drawn, with its return edges routed between bands", () => {
    atColumn(928);
    const { nodes, edges } = unitMaps.u1;
    const { container } = render(<Network nodes={nodes} edges={edges} label="Unit 1 map" />);
    expect(container.querySelector("ol.net-stages")).toBeNull();
    expect(container.querySelector(".react-flow")).not.toBeNull();
    expect(container.querySelectorAll("path.flow-edge").length).toBeGreaterThan(0);
  });

  it("at 928 the unit 6 map wraps into bands: drawn, not listed, the summary offers the list and the relations list is closed", () => {
    atColumn(928);
    const { nodes, edges } = unitMaps.u6;
    const { container } = render(<Network nodes={nodes} edges={edges} label="Unit 6 map" />);
    expect(container.querySelector("ol.net-stages")).toBeNull();
    expect(container.querySelector(".react-flow")).not.toBeNull();
    const details = container.querySelector("details.net-list");
    expect(details).not.toHaveAttribute("open");
    expect(details.querySelector("summary").textContent).toBe("Show as list");
    expect(hrefs(container)).toEqual(nodes.map((n) => n.href));
  });

  it("a map that cannot fit or wrap lists its stages in map order, relations list open, summary 'Concepts and relations'", () => {
    atColumn(928);
    // Two 1000 px boxes side by side: no band cut fits the column and the scale would fall under FIT_MIN.
    const nodes = [
      { id: "a", label: "Alpha", href: "#/a", position: { x: 0, y: 0 }, width: 1000 },
      { id: "b", label: "Beta", href: "#/b", position: { x: 1000, y: 0 }, width: 1000 },
    ];
    const edges = [{ id: "ab", source: "a", target: "b", relation: "feeds" }];
    const { container } = render(<Network nodes={nodes} edges={edges} label="Wide map" />);
    expect(container.querySelector("ol.net-stages")).not.toBeNull();
    expect(container.querySelector(".react-flow")).toBeNull();
    const details = container.querySelector("details.net-list");
    expect(details).toHaveAttribute("open");
    expect(details.querySelector("summary").textContent).toBe("Concepts and relations");
    expect(hrefs(container)).toEqual(["#/a", "#/b"]);
    for (const el of container.querySelectorAll("[aria-label]")) {
      expect(el.getAttribute("aria-label")).not.toMatch(/scrolls/);
    }
  });

  it("the learner's own open and close of the list sticks across a re-render; the layout does not undo it", async () => {
    atColumn(928);
    const user = userEvent.setup();
    const { nodes, edges } = unitMaps.u1;
    const ui = <Network nodes={nodes} edges={edges} label="Unit 1 map" />;
    const { container, rerender } = render(ui);
    const details = container.querySelector("details.net-list");
    const summary = details.querySelector("summary");
    expect(details).not.toHaveAttribute("open");
    await user.click(summary);
    await waitFor(() => expect(details).toHaveAttribute("open"));
    rerender(ui); // same props: the layout would say closed, the learner said open
    expect(container.querySelector("details.net-list")).toHaveAttribute("open");
    await user.click(container.querySelector("details.net-list summary"));
    await waitFor(() => expect(container.querySelector("details.net-list")).not.toHaveAttribute("open"));
    rerender(ui);
    expect(container.querySelector("details.net-list")).not.toHaveAttribute("open");
  });

  it("at 3000 the same unit 6 map is the plain diagram, links in the same order, relations list closed", () => {
    atColumn(3000);
    const { nodes, edges } = unitMaps.u6;
    const { container } = render(<Network nodes={nodes} edges={edges} label="Unit 6 map" />);
    expect(container.querySelector("ol.net-stages")).toBeNull();
    expect(container.querySelector(".react-flow")).not.toBeNull();
    expect(container.querySelector("details.net-list")).not.toHaveAttribute("open");
    expect(hrefs(container)).toEqual(nodes.map((n) => n.href));
  });
});

describe("Network wrapped map: lane pitch", () => {
  const atColumn = (px) =>
    stubProp("clientWidth", function clientWidth() {
      return this.classList?.contains("flow-scroll") ? px : 0;
    });
  it("calls wrapBands with MAP_PITCH (16), so a map's wrap lanes are 16 px apart", () => {
    atColumn(928);
    const { nodes, edges } = unitMaps.u6;
    render(<Network nodes={nodes} edges={edges} label="Unit 6 map" />);
    expect(MAP_PITCH).toBe(16);
    expect(wrapBands).toHaveBeenCalledWith(expect.any(Array), expect.any(Array), [], expect.any(Number), MAP_PITCH);
  });

  it("a wrapped map draws its wrap edges as paths, not lines", () => {
    atColumn(928);
    const { nodes, edges } = unitMaps.u6;
    const { container } = render(<Network nodes={nodes} edges={edges} label="Unit 6 map" />);
    const paths = [...container.querySelectorAll("path.flow-edge")];
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) expect(p.getAttribute("d")).toMatch(/^M[\d.]+ [\d.]+/);
  });
});

describe("figures.css concept map list summary", () => {
  const summary = /\.net-list\s*>\s*summary\s*\{([^}]*)\}/.exec(CSS)[1];
  const chevron = /\.net-list\s*>\s*summary::before\s*\{([^}]*)\}/.exec(CSS)[1];

  it("the summary is small, muted and uses the tap-size height", () => {
    expect(summary).toMatch(/font-size:\s*var\(--fs-s\)/);
    expect(summary).toMatch(/color:\s*var\(--ink-muted\)/);
    expect(summary).toMatch(/min-height:\s*var\(--tap\)/);
  });

  it("the disclosure marker is a drawn chevron, not a text glyph", () => {
    expect(chevron).toMatch(/border-right:/);
    expect(chevron).toMatch(/border-bottom:/);
    expect(chevron).toMatch(/transform:\s*rotate\(/);
    expect(chevron).toMatch(/content:\s*""/);
    expect(CSS).not.toMatch(/\.net-list\s*>\s*summary::before\s*\{[^}]*content:\s*"[^"]/);
  });

  it("the chevron has a fixed box and turns about its ink centre: both states carry the same translate and no size", () => {
    const open = /\.net-list\[open\]\s*>\s*summary::before\s*\{([^}]*)\}/.exec(CSS)[1];
    expect(chevron).toMatch(/box-sizing:\s*border-box/);
    expect(chevron).toMatch(/rotate\(-45deg\)\s*translate\(-25%,\s*-25%\)/);
    expect(open).toMatch(/rotate\(45deg\)\s*translate\(-25%,\s*-25%\)/);
    expect(open).not.toMatch(/width|height|margin|border/);
  });
});
