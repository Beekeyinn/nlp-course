// Matrix and Network: table semantics, link names, tab order, the list fallback, and overflow handling.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "./FigureBoundary.jsx";
import { Matrix } from "./Matrix.jsx";
import { Network } from "./Network.jsx";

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
const restore = [];
function stubProp(key, getter) {
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, key);
  restore.push(() => (desc ? Object.defineProperty(Element.prototype, key, desc) : delete Element.prototype[key]));
  Object.defineProperty(Element.prototype, key, { configurable: true, get: getter });
}
const isScroller = (el) => !!el.classList && (el.classList.contains("matrix-scroll") || el.classList.contains("flow-scroll"));
beforeEach(() => {
  overflowing = false;
  stubProp("scrollWidth", function scrollWidth() {
    return isScroller(this) && overflowing ? 400 : 0;
  });
  stubProp("clientWidth", function clientWidth() {
    return isScroller(this) && overflowing ? 200 : 0;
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

  it("while the map overflows it is a focusable group named for sideways scrolling", () => {
    overflowing = true;
    const { container } = renderNet();
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(screen.getByRole("group", { name: "Concept map (scrolls sideways)" })).toBe(scroller);
  });
});
