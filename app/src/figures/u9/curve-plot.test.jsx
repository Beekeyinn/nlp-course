// CurvePlot: strokes, printed names and marks, sr-only dl, axes, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { numberProblems } from "../../test/figure-numbers.js";
import { stepSuccess, successCurve } from "../../../../js/core/safety.js";
import { subject as s913 } from "../../../../js/units/u9/text/u9-1-3.js";
import { subject as s932 } from "../../../../js/units/u9/text/u9-3-2.js";
import { bind as bind913 } from "../../subjects/u9-1-3.js";
import CurvePlot, { labelLayout, PLOT_BOTTOM } from "./curve-plot.jsx";

const css = readFileSync(join(__dirname, "curve-plot.css"), "utf8");
const BASE = {
  series: [
    { name: "eps 0.5", points: [[-4, 0.1], [0, 0.25], [4, 0.1]] },
    { name: "eps 1", points: [[-4, 0.02], [0, 0.5], [4, 0.02]] },
  ],
  marks: [{ series: "eps 1", x: 0, y: 0.5, text: "peak 0.5000" }],
  x: { label: "noise", min: -4, max: 4 },
  y: { label: "density", min: 0, max: 0.5 },
  label: "Test plot",
};
const bad = (props, re) => expect(() => render(<CurvePlot {...BASE} {...props} />)).toThrow(re);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("CurvePlot: printed values", () => {
  it("names each series at the line end, in print", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    expect([...container.querySelectorAll(".cplot-name")].map((n) => n.textContent)).toEqual(["eps 0.5", "eps 1"]);
  });

  it("prints axis labels and ends", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    const t = container.querySelector("svg").textContent;
    for (const s of ["noise", "density", "-4", "4", "0.5"]) expect(t).toContain(s);
  });

  it("prints each mark text as given, and a mark list for assistive tech", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    expect(container.querySelector(".cplot-mark text").textContent).toBe("peak 0.5000");
    const dl = container.querySelector("dl.sr-only");
    expect(dl.querySelector("dt").textContent).toBe("eps 1 at 0");
    expect(dl.querySelector("dd").textContent).toBe("peak 0.5000");
    expect(container.querySelector("svg").getAttribute("aria-hidden")).toBe("true");
  });

  it("lists every mark in order in the sr-only dl, one dt and dd each", () => {
    const m = [
      { series: "eps 0.5", x: 0, y: 0.25, text: "peak 0.25" },
      { series: "eps 1", x: 0, y: 0.5, text: "peak 0.5" },
    ];
    const { container } = render(<CurvePlot {...BASE} marks={m} />);
    const dl = container.querySelector("dl.sr-only");
    expect([...dl.querySelectorAll("dt")].map((t) => t.textContent)).toEqual(["eps 0.5 at 0", "eps 1 at 0"]);
    expect([...dl.querySelectorAll("dd")].map((d) => d.textContent)).toEqual(["peak 0.25", "peak 0.5"]);
  });

  it("each series name is printed inside the group of its own line, not told apart by colour", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    const groups = [...container.querySelectorAll("g[data-series]")].filter((g) => g.querySelector("polyline"));
    expect(groups).toHaveLength(2);
    groups.forEach((g, i) => {
      expect(g.querySelector(".cplot-name").textContent).toBe(BASE.series[i].name);
    });
  });

  it("numberProblems is clean", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    expect(numberProblems(container)).toEqual([]);
  });

  it("works with no marks and one series", () => {
    const { container } = render(<CurvePlot {...BASE} series={[BASE.series[0]]} marks={undefined} />);
    expect(container.querySelectorAll("polyline")).toHaveLength(1);
    expect(container.querySelectorAll("dt")).toHaveLength(0);
    expect(container.querySelector("dl")).toBeNull();
  });

  it("sr-only intro gives axes with ranges, each series stroke and its end values", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    const t = container.querySelector("p.sr-only").textContent;
    expect(t).toContain("density against noise");
    expect(t).toContain("noise runs from -4 to 4; density from 0 to 0.5");
    expect(t).toContain("eps 0.5, solid line, ends at noise 4, density 0.1");
    expect(t).toContain("eps 1, dashed line, ends at noise 4, density 0.02");
  });

  it("axis format prints ticks and spoken ranges", () => {
    const f = (v) => `${v.toFixed(1)}!`;
    const { container } = render(<CurvePlot {...BASE} x={{ ...BASE.x, format: f }} />);
    expect(container.querySelector("svg").textContent).toContain("-4.0!");
    expect(container.querySelector("p.sr-only").textContent).toContain("from -4.0! to 4.0!");
    bad({ x: { ...BASE.x, format: "no" } }, /format must be a function/);
  });
});

describe("CurvePlot: strokes", () => {
  it("first series solid, second dashed by default; dash prop overrides", () => {
    const { container } = render(<CurvePlot {...BASE} />);
    const g = [...container.querySelectorAll("g[data-series]")].filter((n) => n.querySelector("polyline"));
    expect(g.map((n) => n.hasAttribute("data-dash"))).toEqual([false, true]);
    const flip = render(<CurvePlot {...BASE} series={[{ ...BASE.series[0], dash: true }, { ...BASE.series[1], dash: false }]} marks={[]} />);
    const g2 = [...flip.container.querySelectorAll("g[data-series]")];
    expect(g2.map((n) => n.hasAttribute("data-dash"))).toEqual([true, false]);
  });

  it("marks differ by shape: circle for series 0, square for series 1", () => {
    const m = [{ series: "eps 0.5", x: 0, y: 0.25, text: "a" }, { series: "eps 1", x: 0, y: 0.5, text: "b" }];
    const { container } = render(<CurvePlot {...BASE} marks={m} />);
    const marks = [...container.querySelectorAll(".cplot-mark")];
    expect(marks[0].querySelector("circle")).not.toBeNull();
    expect(marks[1].querySelector("rect")).not.toBeNull();
  });

  it("stylesheet: ink and ink-muted strokes, dash from the data attribute", () => {
    expect(css).toMatch(/\.cplot-line \{[^}]*stroke: var\(--ink\)/);
    expect(css).toMatch(/\[data-dash\] > \.cplot-line \{[^}]*stroke: var\(--ink-muted\)[^}]*stroke-dasharray/);
    expect(css).toMatch(/\[data-dash\] > \.cplot-line \{[^}]*stroke-linecap: butt/);
    expect(css).toMatch(/paint-order: stroke/);
  });

  it("svg text is a fixed 12 user units, as labelLayout assumes, not rem", () => {
    expect(css).toMatch(/--cplot-fs: 12px/);
    expect(css).not.toMatch(/font-size: var\(--fs-/);
    expect(css).not.toMatch(/font-size: [\d.]+rem/);
  });

  it("forced colours: the dashed line is recoloured too", () => {
    expect(css).toMatch(/forced-colors[\s\S]*\.cplot-line, \[data-dash\] > \.cplot-line \{ stroke: CanvasText/);
  });

  it("no colour literals, concept colours or motion", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
    expect(css).not.toMatch(/--c-(?:q|k|v|w)\b/);
    expect(css).not.toMatch(/transition|animation|@keyframes/);
  });

  it("scales to the container with no fixed pixel width (320px reflow)", () => {
    expect(css).toMatch(/\.cplot-svg \{[^}]*width: 100%/);
    expect(css).not.toMatch(/overflow-x|min-width: [1-9]/);
  });
});

describe("CurvePlot: bad props throw", () => {
  it("label, axes, series, marks", () => {
    bad({ label: "" }, /label is required/);
    bad({ x: { label: "x", min: 1, max: 1 } }, /x.min must be a number below/);
    bad({ y: { label: "", min: 0, max: 1 } }, /y.label/);
    bad({ x: undefined }, /x must be/);
    bad({ series: [] }, /1 or 2 series/);
    bad({ series: [...BASE.series, { name: "c", points: [[0, 0], [1, 0]] }] }, /1 or 2 series/);
    bad({ series: [{ name: "", points: [[0, 0], [1, 0]] }] }, /name must be/);
    bad({ series: [BASE.series[0], { ...BASE.series[1], name: "eps 0.5" }] }, /repeats/);
    bad({ series: [{ name: "a", points: [[0, 0]] }] }, /at least 2/);
    bad({ series: [{ name: "a", points: [[0, 0], [1, NaN]] }] }, /finite/);
    bad({ series: [{ name: "a", points: [[0, 0], [9, 0]] }] }, /x 9 is outside/);
    bad({ series: [{ name: "a", points: [[0, 0], [1, 2]] }] }, /y 2 is outside/);
    bad({ series: [{ ...BASE.series[0], dash: true }, { ...BASE.series[1], dash: true }] }, /different strokes/);
    bad({ marks: [{ series: "nope", x: 0, y: 0, text: "t" }] }, /not a series name/);
    bad({ marks: [{ series: "eps 1", x: 9, y: 0, text: "t" }] }, /outside the axes/);
    bad({ marks: [{ series: "eps 1", x: 0, y: 0, text: "" }] }, /text must be/);
    bad({ marks: "x" }, /marks must be an array/);
  });

  it("FigureBoundary shows the message instead of crashing the page", () => {
    const { container } = render(
      <FigureBoundary>
        <CurvePlot {...BASE} label="" />
      </FigureBoundary>,
    );
    expect(container.textContent).toMatch(/could not be drawn/);
  });
});

// jsdom has no layout: test the pure position function on the boxes it returns.
const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const clash = (lay) => {
  const boxes = [...lay.names.map((n) => n.box), ...lay.marks.map((m) => m.box)];
  const out = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlap(boxes[i], boxes[j])) out.push([i, j]);
  return out;
};

describe("CurvePlot: label boxes never overlap", () => {
  it("9.1.3: every pair of budgets, names above the lines and clear of the x ticks", () => {
    const { curve } = bind913(s913).values;
    const show = (e) => String(+e.toFixed(4));
    let pairs = 0;
    for (const a of curve.stops) {
      for (const b of curve.stops) {
        if (a === b) continue;
        pairs++;
        const lay = labelLayout({
          series: [{ name: `ε = ${show(a.eps)}`, points: a.points }, { name: `ε = ${show(b.eps)}`, points: b.points }],
          marks: [{ series: `ε = ${show(a.eps)}`, x: 0, y: a.peak, text: `peak ${show(a.peak)}` }],
          x: { label: "n", min: curve.x.min, max: curve.x.max },
          y: { label: "d", min: 0, max: curve.yMax },
        });
        expect(clash(lay), `${a.eps} vs ${b.eps}`).toEqual([]);
        for (const n of lay.names) expect(n.box.y1, `${a.eps} vs ${b.eps} name on the x tick`).toBeLessThanOrEqual(PLOT_BOTTOM);
        for (const m of lay.marks) expect(m.box.y1, `${a.eps} vs ${b.eps} mark on the x tick`).toBeLessThanOrEqual(PLOT_BOTTOM);
      }
    }
    expect(pairs).toBeGreaterThan(2);
  });

  it("near ends: both names above, upper at -20 and lower at -6 from the end", () => {
    const lay = labelLayout({
      series: [{ name: "a", points: [[0, 0.1], [1, 0.30]] }, { name: "b", points: [[0, 0.1], [1, 0.32]] }],
      x: { label: "x", min: 0, max: 1 },
      y: { label: "y", min: 0, max: 1 },
    });
    const [upper, lower] = lay.endY[1] < lay.endY[0] ? [1, 0] : [0, 1];
    expect(lay.names[upper].y - lay.endY[upper]).toBe(-20);
    expect(lay.names[lower].y - lay.endY[lower]).toBe(-6);
  });

  it("9.3.2: every rate against the higher one, every step count", () => {
    const { ranges, nMax, ref } = { ranges: s932.data.ranges, nMax: s932.data.ranges.steps.max, ref: { p: s932.data.reliability.perStep[1] } };
    const show = (v) => String(+v.toFixed(4));
    const curve = (p) => successCurve(p, nMax).map((y, i) => [i + 1, y]);
    let cases = 0;
    for (let k = Math.round(ranges.p.min * 100); k < Math.round(ref.p * 100); k++) {
      const p = k / 100;
      for (let n = ranges.steps.min; n <= nMax; n++) {
        cases++;
        const own = { name: `p = ${show(p)}`, points: curve(p) };
        const lay = labelLayout({
          series: [own, { name: `p = ${show(ref.p)}`, points: curve(ref.p) }],
          marks: [{ series: own.name, x: n, y: stepSuccess(p, n), text: `${n} ${n === 1 ? "step" : "steps"}: ${show(stepSuccess(p, n))}` }],
          x: { label: "steps", min: 1, max: nMax },
          y: { label: "chance", min: 0, max: 1 },
        });
        expect(clash(lay), `p ${p}, n ${n}`).toEqual([]);
        expect(lay.marks[0].box.y1, `p ${p}, n ${n} mark on the x tick`).toBeLessThanOrEqual(PLOT_BOTTOM);
      }
    }
    expect(cases).toBeGreaterThan(100);
  });

  it("9.3.2 reported case: p 0.97, n 10 against 0.99", () => {
    const curve = (p) => successCurve(p, 20).map((y, i) => [i + 1, y]);
    const lay = labelLayout({
      series: [{ name: "p = 0.97", points: curve(0.97) }, { name: "p = 0.99", points: curve(0.99) }],
      marks: [{ series: "p = 0.97", x: 10, y: stepSuccess(0.97, 10), text: "10 steps: 0.7374" }],
      x: { label: "steps", min: 1, max: 20 },
      y: { label: "chance", min: 0, max: 1 },
    });
    expect(clash(lay)).toEqual([]);
    expect(lay.marks[0].box.y1).toBeLessThanOrEqual(PLOT_BOTTOM);
  });
});
