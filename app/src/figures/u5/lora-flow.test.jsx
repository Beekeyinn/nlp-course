// LoraFlow: integer worked case, two lanes, step ids, printed numbers, clamping, dialogs, colour and purity.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { loraForward } from "../../../../js/core/foundation.js";
import { numberProblems } from "../../test/figure-numbers.js";
import LoraFlow, { loraSpec } from "./lora-flow.jsx";

const src = readFileSync(join(__dirname, "lora-flow.jsx"), "utf8");
const css = readFileSync(join(__dirname, "lora-flow.css"), "utf8");

// Integer case: W0 = I, x = [1,2,3], B = [1,2,3]^T, A = [1,0,-1], alpha = r = 1.
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const X = [[1], [2], [3]];
const B = [[1], [2], [3]];
const A = [[1, 0, -1]];

// data = loraForward result + inputs. Deep copy so a test edit never leaks into another.
function makeData(over = {}) {
  const p = structuredClone({ x: X, W0: I3, B, A, alpha: 1, r: 1, ...over });
  return { ...loraForward(p.x, p.W0, p.B, p.A, p.alpha, p.r), ...p };
}

// Designer's lit ids per step: box(es) + feeding edges.
const STEP_IDS = [
  { boxes: ["x"], edges: [] },
  { boxes: ["w0"], edges: ["x-w0"] },
  { boxes: ["a"], edges: ["x-a"] },
  { boxes: ["b"], edges: ["a-b"] },
  { boxes: ["s"], edges: ["b-s"] },
  { boxes: ["add"], edges: ["w0-add", "s-add"] },
  { boxes: ["mrg"], edges: ["add-mrg"] },
];
const ALL_BOX_IDS = ["x", "w0", "a", "b", "s", "add", "mrg"];

const box = (c, id) => c.querySelector(`[data-node="${id}"]`);
const litBoxes = (c) => [...c.querySelectorAll('[data-node][aria-current="step"]')].map((el) => el.dataset.node);
// Edge DOM order matches spec.edges order (Flow maps shapes in edge order).
// Read by data-edge: lit edges paint last, so DOM position is not edge order.
const litEdges = (c, data) => {
  const ids = loraSpec(data).edges.map((e) => e.id);
  return ids.filter((id) => c.querySelector(`.flow-edge[data-edge="${id}"][data-active]`));
};
const cellsOf = (c, id) => [...box(c, id).querySelectorAll(".flow-cell")].map((el) => el.textContent);
const linesOf = (c, id) => [...box(c, id).querySelectorAll(".flow-line")].map((el) => el.textContent);
const strip = (c) => c.querySelector('[role="group"][aria-label="LoRA forward pass: data at this step"]');
const dataFlow = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
const vec = (s) => s.match(/\[[^\]]*\]/)[0];

describe("LoraFlow: two lanes", () => {
  it("frozen and trainable badges print their text, in that order", () => {
    const { container } = render(<LoraFlow step={0} data={makeData()} />);
    const badges = [...container.querySelectorAll(".flow-group-badge")].map((el) => el.textContent);
    expect(badges).toEqual(["frozen, no gradient", "trainable, r = 1"]);
  });

  it("sr-only Data flow list names both groups and their members", () => {
    render(<LoraFlow step={0} data={makeData()} />);
    const items = dataFlow();
    expect(items).toContain("frozen, no gradient: Frozen W₀ · x");
    expect(items).toContain("trainable, r = 1: A · x, B · (A x), Scale α / r");
  });

  it("frozen box is on its own row; A, B, scale share the adapter row", () => {
    const spec = loraSpec(makeData());
    const row = (id) => spec.stages.find((s) => s.id === id).row;
    expect(row("w0")).not.toBe(row("a"));
    expect(row("a")).toBe(row("b"));
    expect(row("b")).toBe(row("s"));
    expect(spec.groups.find((g) => g.id === "frozen").nodeIds).toEqual(["w0"]);
    expect(spec.groups.find((g) => g.id === "trainable").nodeIds).toEqual(["a", "b", "s"]);
  });

  it("adapter badge reads r from data (r = 2 case with B 3x2, A 2x3)", () => {
    const data = makeData({
      B: [[1, 0], [2, 0], [3, 0]],
      A: [[1, 0, -1], [0, 1, 0]],
      alpha: 2,
      r: 2,
    });
    const { container } = render(<LoraFlow step={2} data={data} animate={false} />);
    const badges = [...container.querySelectorAll(".flow-group-badge")].map((el) => el.textContent);
    expect(badges).toEqual(["frozen, no gradient", "trainable, r = 2"]);
    expect(strip(container).textContent).toContain("A (2×3) = [[1, 0, -1], [0, 1, 0]]");
    expect(strip(container).textContent).toContain("A x (2×1) = [-2, 2]");
    expect(dataFlow()).toContain("trainable, r = 2: A · x, B · (A x), Scale α / r");
    const done = render(<LoraFlow step={6} data={data} animate={false} />);
    expect(linesOf(done.container, "s")).toEqual(["α / r = 2 / 2 = 1"]);
    expect(cellsOf(done.container, "s")).toEqual(["-2", "-4", "-6"]);
  });
});

describe("LoraFlow: step ids", () => {
  it("designer's active table is exact", () => {
    expect(loraSpec(makeData()).active).toEqual([
      ["x"],
      ["w0", "x-w0"],
      ["a", "x-a"],
      ["b", "a-b"],
      ["s", "b-s"],
      ["add", "w0-add", "s-add"],
      ["mrg", "add-mrg"],
    ]);
  });

  it.each(STEP_IDS.map((s, i) => [i, s.boxes, s.edges]))("step %i lights boxes %j and edges %j", (step, boxes, edges) => {
    const data = makeData();
    const { container } = render(<LoraFlow step={step} data={data} animate={false} />);
    expect(litBoxes(container)).toEqual(boxes);
    expect(litEdges(container, data)).toEqual(edges);
  });

  it("sr-only list has 7 edges then 2 groups, in order, with × packet labels", () => {
    render(<LoraFlow step={0} data={makeData()} />);
    expect(dataFlow()).toEqual([
      "Input x to Frozen W₀ · x: x: 3×1",
      "Input x to A · x: x: 3×1",
      "A · x to B · (A x): A x: 1×1",
      "B · (A x) to Scale α / r: B A x: 3×1",
      "Frozen W₀ · x to Add: base: 3×1",
      "Scale α / r to Add: update: 3×1",
      "Add to Merged W′ · x: compare with h: 3×1",
      "frozen, no gradient: Frozen W₀ · x",
      "trainable, r = 1: A · x, B · (A x), Scale α / r",
    ]);
  });

  it("packet labels use × with no spaces around it", () => {
    const packets = loraSpec(makeData()).edges.map((e) => e.packet);
    expect(packets).toEqual(["x: 3×1", "x: 3×1", "A x: 1×1", "B A x: 3×1", "base: 3×1", "update: 3×1", "compare with h: 3×1"]);
    for (const p of packets) expect(p).not.toMatch(/\s×|×\s/);
  });

  it.each([
    [-1, 0],
    [9, 6],
  ])("step %i clamps to step %i", (step, clamped) => {
    const data = makeData();
    const { container } = render(<LoraFlow step={step} data={data} />);
    expect(litBoxes(container)).toEqual(STEP_IDS[clamped].boxes);
    expect(litEdges(container, data)).toEqual(STEP_IDS[clamped].edges);
  });
});

describe("LoraFlow: printed numbers", () => {
  it("unreached boxes print no digits and no grid cells at every step", () => {
    for (let step = 0; step < 7; step++) {
      const { container, unmount } = render(<LoraFlow step={step} data={makeData()} animate={false} />);
      const idle = [...container.querySelectorAll('[data-node][data-state="idle"]')];
      for (const el of idle) {
        expect(el.textContent, `step ${step} ${el.dataset.node}`).not.toMatch(/\d/);
        expect(el.querySelectorAll(".flow-cell"), `step ${step} ${el.dataset.node} cells`).toHaveLength(0);
      }
      unmount();
    }
  });

  it("integer case: every reached box prints the worked numbers", () => {
    const { container } = render(<LoraFlow step={6} data={makeData()} animate={false} />);
    expect(cellsOf(container, "w0")).toEqual(["1", "0", "0", "0", "1", "0", "0", "0", "1"]);
    expect(linesOf(container, "w0")).toEqual(["base = [1, 2, 3]"]);
    expect(linesOf(container, "a")).toEqual(["A x = [-2]"]);
    expect(cellsOf(container, "a")).toEqual(["1", "0", "-1"]);
    expect(linesOf(container, "b")).toEqual(["B A x = [-2, -4, -6]"]);
    expect(linesOf(container, "s")).toEqual(["α / r = 1 / 1 = 1"]);
    expect(cellsOf(container, "s")).toEqual(["-2", "-4", "-6"]);
    expect(cellsOf(container, "add")).toEqual(["-1", "-2", "-3"]);
    expect(linesOf(container, "mrg")).toEqual(["W′ x = [-1, -2, -3]", "h = [-1, -2, -3]"]);
    expect(cellsOf(container, "mrg")).toEqual(["2", "0", "-1", "2", "1", "-2", "3", "0", "-2"]);
  });

  it("at step 6 the merged W′ x and h digits are identical, in the box and in the strip", () => {
    const { container } = render(<LoraFlow step={6} data={makeData()} animate={false} />);
    const [wx, h] = linesOf(container, "mrg").map(vec);
    expect(wx).toBe(h);
    expect(cellsOf(container, "add").join(", ")).toBe(h.slice(1, -1));
    expect(strip(container).textContent).toContain("W′ x (3×1) = [-1, -2, -3]");
    expect(strip(container).textContent).toContain("h from the two lanes = [-1, -2, -3]");
  });

  it("changing the W0 entry changes the shown base and h, and the merged W′ x still equals h", () => {
    const data = makeData({ W0: [[5, 0, 0], [0, 1, 0], [0, 0, 1]] });
    const { container } = render(<LoraFlow step={6} data={data} animate={false} />);
    expect(linesOf(container, "w0")).toEqual(["base = [5, 2, 3]"]);
    expect(cellsOf(container, "add")).toEqual(["3", "-2", "-3"]);
    expect(linesOf(container, "mrg")).toEqual(["W′ x = [3, -2, -3]", "h = [3, -2, -3]"]);
    expect(cellsOf(container, "mrg")).toEqual(["6", "0", "-1", "2", "1", "-2", "3", "0", "-2"]);
  });

  it("alpha 1.5 (r 1): non-integers print 4 dp, integers print bare, merged W′ x equals h", () => {
    const data = makeData({ alpha: 1.5 });
    const { container } = render(<LoraFlow step={6} data={data} animate={false} />);
    expect(linesOf(container, "s")).toEqual(["α / r = 1.5000 / 1 = 1.5000"]);
    expect(cellsOf(container, "s")).toEqual(["-3", "-6", "-9"]);
    expect(linesOf(container, "mrg")).toEqual(["W′ x = [-2, -4, -6]", "h = [-2, -4, -6]"]);
    expect(cellsOf(container, "mrg")).toEqual(["2.5000", "0", "-1.5000", "3", "1", "-3", "4.5000", "0", "-3.5000"]);
  });

  it("alpha 3, r 1: the scale and update follow the data", () => {
    const data = makeData({ alpha: 3 });
    const { container } = render(<LoraFlow step={6} data={data} animate={false} />);
    expect(linesOf(container, "s")).toEqual(["α / r = 3 / 1 = 3"]);
    expect(cellsOf(container, "s")).toEqual(["-6", "-12", "-18"]);
    expect(cellsOf(container, "add")).toEqual(["-5", "-10", "-15"]);
    expect(linesOf(container, "mrg")).toEqual(["W′ x = [-5, -10, -15]", "h = [-5, -10, -15]"]);
    expect(cellsOf(container, "mrg")).toEqual(["4", "0", "-3", "6", "1", "-6", "9", "0", "-8"]);
  });

  it("numberProblems is clean at all seven steps", () => {
    for (let step = 0; step < 7; step++) {
      const { container, unmount } = render(<LoraFlow step={step} data={makeData()} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      unmount();
    }
  });
});

describe("LoraFlow: rendering and interaction", () => {
  it("animate=false renders the end state; a forward step with animate moves the dot", () => {
    const { container, rerender } = render(<LoraFlow step={2} animate={false} data={makeData()} />);
    rerender(<LoraFlow step={3} animate={false} data={makeData()} />);
    expect(litBoxes(container)).toEqual(["b"]);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    expect(container.querySelectorAll(".flow-dot")).toHaveLength(1);

    const second = render(<LoraFlow step={2} animate data={makeData()} />);
    second.rerender(<LoraFlow step={3} animate data={makeData()} />);
    expect(second.container.querySelectorAll(".flow-dot-move")).toHaveLength(1);
  });

  it("every box is a button; one click opens its dialog with the maths", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<LoraFlow step={6} animate={false} data={makeData()} />);
    for (const id of ALL_BOX_IDS) expect(box(container, id).tagName, id).toBe("BUTTON");
    await user.click(screen.getByRole("button", { name: /^Input x/ }));
    const dialog = screen.getByRole("dialog", { name: "Input x" });
    expect(dialog.textContent).toContain("[1, 2, 3]");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("step-data strip prints the In and Out values for the step", () => {
    const { container } = render(<LoraFlow step={3} animate={false} data={makeData()} />);
    const text = strip(container).textContent;
    expect(text).toContain("A x (1×1) = [-2]");
    expect(text).toContain("B (3×1) = [[1], [2], [3]]");
    expect(text).toContain("B A x (3×1) = [-2, -4, -6]");
  });

  it("no colour literals in lora-flow.jsx or lora-flow.css", () => {
    const hex = /#[0-9a-fA-F]{3,8}\b/;
    const fn = /\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color)\(/i;
    expect(src).not.toMatch(hex);
    expect(css).not.toMatch(hex);
    expect(src).not.toMatch(fn);
    expect(css).not.toMatch(fn);
  });

  it("loraSpec is pure: same input gives same output, input not mutated", () => {
    const data = makeData();
    const before = structuredClone(data);
    const first = loraSpec(data);
    const second = loraSpec(data);
    expect(second).toEqual(first);
    expect(data).toEqual(before);
  });
});
