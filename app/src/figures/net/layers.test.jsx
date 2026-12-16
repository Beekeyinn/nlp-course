// LayerNet and its helpers: pure layout, state, line gating, edge lighting, dot motion, dialog and text equivalents.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { BLANK_TEXT } from "../../test/figure-numbers.js";
import { LayerNet, NODE_W, cell, netLayout, oneHotRow, raw } from "./layers.jsx";

const math = (title) => ({ title, content: <p>{title} maths 0.5</p> });
const layers = [
  { id: "in", title: "Input", neurons: [{ id: "a", name: "A", reachedAt: 0, lines: ["x = 1"] }, { id: "b", name: "B", reachedAt: 0, lines: ["x = 2"] }] },
  {
    id: "hid",
    title: "Hidden",
    neurons: [
      { id: "h", name: "H", reachedAt: 2, lines: ["bias 0.1", { t: "sum 0.5000", at: 1 }, { t: "act 0.4621", at: 2 }], math: math("H") },
    ],
  },
  { id: "out", title: "Output", neurons: [{ id: "o", name: "O", reachedAt: 3, lines: [{ t: "y 0.6", at: 3 }] }] },
];
const links = [
  { id: "a-h", source: "a", target: "h", w: "0.5" },
  { id: "b-h", source: "b", target: "h", w: "-0.25" },
  { id: "h-o", source: "h", target: "o", w: "2" },
];
const LIT = [["a", "b"], ["a-h", "b-h", "h"], ["h"], ["h-o", "o"]];

const show = (step, props = {}) => render(<LayerNet layers={layers} links={links} activeIds={LIT[step]} step={step} animate={false} label="Toy network" {...props} />);
const node = (id) => document.querySelector(`[data-node="${id}"]`);
const bodyLines = (id) => [...node(id).querySelectorAll(".flow-line")].map((l) => l.textContent);

describe("helpers", () => {
  it("cell prints whole numbers plain and others to 4 decimals", () => {
    expect(cell(2)).toBe("2");
    expect(cell(0.5)).toBe("0.5000");
    expect(cell(-0.30469)).toBe("-0.3047");
    expect(cell(0)).toBe("0");
  });

  it("raw prints a parameter as typed", () => {
    expect(raw(0.5)).toBe("0.5");
    expect(raw(-0.25)).toBe("-0.25");
    expect(raw(1)).toBe("1");
  });

  it("oneHotRow has one 1 at the slot", () => {
    expect(oneHotRow(5, 2)).toEqual([0, 0, 1, 0, 0]);
    expect(oneHotRow(3, 0)).toEqual([1, 0, 0]);
  });
});

describe("netLayout (pure)", () => {
  const g = netLayout(layers, links);

  it("columns run left to right, one x per layer, equal box width", () => {
    const x = (id) => g.byId.get(id).x;
    expect(x("a")).toBe(x("b"));
    expect(x("a")).toBeLessThan(x("h"));
    expect(x("h")).toBeLessThan(x("o"));
    for (const b of g.byId.values()) expect(b.w).toBe(NODE_W);
  });

  it("neurons stack top to bottom and a short column is centred on the tallest", () => {
    const { a, b, h, o } = Object.fromEntries([...g.byId].map(([k, v]) => [k, v]));
    expect(a.y).toBeLessThan(b.y);
    expect(h.y + h.h / 2).toBeCloseTo((a.y + b.y + b.h) / 2, 5);
    expect(o.y).toBe(h.y);
  });

  it("every box has the height of the tallest, grown for its lines", () => {
    const hs = new Set([...g.byId.values()].map((b) => b.h));
    expect(hs.size).toBe(1);
    expect([...hs][0]).toBeGreaterThanOrEqual(64);
  });

  it("an edge runs from the right middle of its source to the left middle of its target; its label lies between", () => {
    const s = g.byId.get("a");
    const t = g.byId.get("h");
    const e = g.shapes[0];
    expect([e.sx, e.sy, e.tx, e.ty]).toEqual([s.x + s.w, s.y + s.h / 2, t.x, t.y + t.h / 2]);
    expect(e.mx).toBeGreaterThan(e.sx);
    expect(e.mx).toBeLessThan(e.tx);
  });

  it("the two weight labels into one neuron do not share a spot", () => {
    expect(g.shapes[0].my).not.toBeCloseTo(g.shapes[1].my, 0);
  });

  it("the canvas holds every box", () => {
    for (const b of g.byId.values()) {
      expect(b.x + b.w).toBeLessThanOrEqual(g.width);
      expect(b.y + b.h).toBeLessThanOrEqual(g.height);
    }
  });

  it("an edge to an unknown neuron throws a named error", () => {
    expect(() => netLayout(layers, [{ id: "bad", source: "a", target: "zz" }])).toThrow(/bad.*zz/);
  });
});

describe("LayerNet", () => {
  it("is a named group; neurons are in layer order, layer titles are drawn, every edge has a label", () => {
    show(0);
    expect(screen.getByRole("group", { name: "Toy network" })).toBeInTheDocument();
    expect([...document.querySelectorAll(".flow-label")].map((l) => l.textContent)).toEqual(["A", "B", "H", "O"]);
    expect([...document.querySelectorAll(".layernet-head")].map((l) => l.textContent)).toEqual(["Input", "Hidden", "Output"]);
    expect([...document.querySelectorAll(".layernet-w")].map((l) => l.textContent)).toEqual(["0.5", "-0.25", "2"]);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(3);
  });

  it("a line shows from its step on; earlier steps show only the always-on lines", () => {
    const seen = [];
    for (let s = 0; s < 4; s += 1) {
      const { unmount } = show(s);
      seen.push(bodyLines("h"));
      unmount();
    }
    expect(seen).toEqual([["bias 0.1"], ["bias 0.1", "sum 0.5000"], ["bias 0.1", "sum 0.5000", "act 0.4621"], ["bias 0.1", "sum 0.5000", "act 0.4621"]]);
  });

  it("lit neurons are aria-current with state active; passed ones are done with a check read as done; later ones idle", () => {
    show(1);
    expect(node("h").getAttribute("aria-current")).toBe("step");
    expect(node("h").dataset.state).toBe("active");
    expect(node("a").dataset.state).toBe("done");
    expect(node("o").dataset.state).toBe("idle");
    expect(node("o").hasAttribute("aria-current")).toBe(false);
    expect(node("a").textContent).toContain("(done)");
    expect(node("o").textContent).not.toContain("(done)");
  });

  it("only the lit edges and their labels are marked, and each carries one dot", () => {
    show(1);
    expect(document.querySelectorAll(".flow-edge[data-active]")).toHaveLength(2);
    expect(document.querySelectorAll(".layernet-w[data-active]")).toHaveLength(2);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(2);
  });

  it("the dot moves only on a forward step and only when animation is on", () => {
    const { rerender } = show(0, { animate: true });
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    rerender(<LayerNet layers={layers} links={links} activeIds={LIT[1]} step={1} animate label="Toy network" />);
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(2);
    rerender(<LayerNet layers={layers} links={links} activeIds={LIT[0]} step={0} animate label="Toy network" />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<LayerNet layers={layers} links={links} activeIds={LIT[1]} step={1} animate={false} label="Toy network" />);
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the connections are listed in words with their weights; the visual layer is hidden from assistive tech", () => {
    show(0);
    const items = [...screen.getByRole("list", { name: "Connections" }).querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toEqual(["A to H: 0.5", "B to H: -0.25", "H to O: 2"]);
    expect(document.querySelector(".flow-overlay")).toHaveAttribute("aria-hidden", "true");
  });

  it("a neuron with maths is a button named by its label; Escape closes the dialog and returns focus", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    show(2);
    const b = screen.getByRole("button", { name: /^H/ });
    expect(screen.queryByRole("button", { name: /^A/ })).toBeNull();
    await user.click(b);
    expect(screen.getByRole("dialog", { name: "H" }).textContent).toContain("H maths 0.5");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("prints nothing blank, NaN or undefined at any step", () => {
    for (let s = 0; s < 4; s += 1) {
      const { unmount, container } = show(s);
      expect(container.textContent, `step ${s}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
  });

  it("different numbers in the layers change what is drawn", () => {
    const moved = layers.map((l) => ({ ...l, neurons: l.neurons.map((n) => (n.id === "h" ? { ...n, lines: ["bias 9", { t: "sum 7.0000", at: 1 }] } : n)) }));
    render(<LayerNet layers={moved} links={[{ ...links[0], w: "7" }, ...links.slice(1)]} activeIds={LIT[1]} step={1} animate={false} label="Toy network" />);
    expect(bodyLines("h")).toEqual(["bias 9", "sum 7.0000"]);
    expect(document.querySelector(".layernet-w").textContent).toBe("7");
  });

  it("an unknown neuron in a link surfaces as an error to the enclosing boundary", () => {
    const quiet = () => {};
    const orig = console.error;
    console.error = quiet;
    try {
      expect(() => render(<LayerNet layers={layers} links={[{ id: "bad", source: "a", target: "zz" }]} step={0} label="x" />)).toThrow(/zz/);
    } finally {
      console.error = orig;
    }
  });
});
