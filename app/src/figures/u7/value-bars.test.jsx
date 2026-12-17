// ValueBars: printed text from props, mark word and frame, bracket (indexes), max scaling, value column, empty value,
// label and max rules, sr-only dl, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { numberProblems } from "../../test/figure-numbers.js";
import ValueBars from "./value-bars.jsx";

const css = readFileSync(join(__dirname, "value-bars.css"), "utf8");
const L = "Test figure";

// Two bars, one marked. Printed text is the bind string, not a number computed from value.
const two = () => [
  {
    title: "Raw",
    bars: [
      { label: "Negative", value: 0.25, text: "0.2500" },
      { label: "Positive", value: 0.75, text: "0.7500", mark: "chosen" },
    ],
  },
];
const pair = () => [
  {
    bars: [
      { label: "A", value: 0.25, text: "a" },
      { label: "B", value: 0.75, text: "b" },
    ],
  },
];

const visualRows = (c) => [...c.querySelectorAll(".vbars-visual .vbars-row:not(.vbars-gaprow)")];
const printed = (c) => [...c.querySelectorAll(".vbars-visual .vbars-val")].map((n) => n.textContent);
const fills = (c) => [...c.querySelectorAll(".vbars-fill")].map((n) => n.style.transform);
const basis = (c) => [...c.querySelectorAll(".vbars-visual .vbars-val")].map((n) => n.style.flexBasis);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ValueBars: printed values match props", () => {
  it("prints each bar's text prop in order, once per bar", () => {
    const { container } = render(<ValueBars label={L} groups={two()} max={1} />);
    expect(printed(container)).toEqual(["0.2500", "0.7500"]);
  });

  it("prints the text prop, never a number computed from value", () => {
    const groups = [{ bars: [{ label: "Only", value: 0.5, text: "7503" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} />);
    expect(printed(container)).toEqual(["7503"]);
    expect(container.textContent).not.toContain("0.5000");
  });

  it("prints labels and group titles", () => {
    const { container } = render(<ValueBars label={L} groups={two()} max={1} />);
    expect(visualRows(container).map((r) => r.querySelector(".vbars-label").firstChild.textContent)).toEqual([
      "Negative",
      "Positive",
    ]);
    expect(container.querySelector(".vbars-title").textContent).toBe("Raw");
  });

  it("numberProblems is clean with marks and a bracket", () => {
    const groups = [
      {
        bars: [
          { label: "A", value: 0.25, text: "0.2500" },
          { label: "B", value: 0.75, text: "0.7500", mark: true },
        ],
      },
    ];
    const { container } = render(
      <ValueBars label={L} groups={groups} max={1} bracket={{ from: 0, to: 1, text: "0.5000" }} />,
    );
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("ValueBars: label names the figure", () => {
  it("root is a group named by label", () => {
    const { rerender } = render(<ValueBars label={L} groups={two()} max={1} />);
    expect(screen.getByRole("group", { name: L })).toBeInTheDocument();
    rerender(<ValueBars label="Weights" groups={two()} max={1} />);
    expect(screen.getByRole("group", { name: "Weights" })).toBeInTheDocument();
  });

  it.each([[undefined], [null], [""], ["   "], [3]])("label %j throws, it is required", (lab) => {
    expect(() => render(<ValueBars label={lab} groups={two()} max={1} />)).toThrow(/label is required/);
  });
});

describe("ValueBars: max rule", () => {
  it("two groups without max throw", () => {
    const groups = [
      { title: "One", bars: [{ label: "a", value: 1, text: "1" }] },
      { title: "Two", bars: [{ label: "b", value: 2, text: "2" }] },
    ];
    expect(() => render(<ValueBars label={L} groups={groups} />)).toThrow(/max is required with 2 groups/);
  });

  it("three groups name the count", () => {
    const groups = ["a", "b", "c"].map((t) => ({ title: t, bars: [{ label: t, value: 1, text: "1" }] }));
    expect(() => render(<ValueBars label={L} groups={groups} />)).toThrow(/max is required with 3 groups/);
  });

  it("two groups with max render", () => {
    const groups = [
      { title: "One", bars: [{ label: "a", value: 1, text: "1" }] },
      { title: "Two", bars: [{ label: "b", value: 2, text: "2" }] },
    ];
    expect(() => render(<ValueBars label={L} groups={groups} max={2} />)).not.toThrow();
  });

  it("one group may omit max and scales on its own largest value", () => {
    const { container } = render(<ValueBars label={L} groups={[{ bars: [{ label: "a", value: 2, text: "2" }, { label: "b", value: 4, text: "4" }] }]} />);
    expect(fills(container)).toEqual(["scaleX(0.5)", "scaleX(1)"]);
  });
});

describe("ValueBars: mark word and frame", () => {
  it("a mark prints its word in a chip; mark true prints marked", () => {
    const { container, rerender } = render(<ValueBars label={L} groups={two()} max={1} />);
    expect([...container.querySelectorAll(".vbars-chip")].map((n) => n.textContent)).toEqual(["chosen"]);
    rerender(<ValueBars label={L} groups={[{ bars: [{ label: "X", value: 1, text: "1", mark: true }] }]} />);
    expect([...container.querySelectorAll(".vbars-chip")].map((n) => n.textContent)).toEqual(["marked"]);
  });

  it("only the marked row carries data-mark", () => {
    const { container } = render(<ValueBars label={L} groups={two()} max={1} />);
    const rows = visualRows(container);
    expect(rows[0]).not.toHaveAttribute("data-mark");
    expect(rows[1]).toHaveAttribute("data-mark");
  });

  it("the spoken value gives the word with the number", () => {
    const { container } = render(<ValueBars label={L} groups={two()} max={1} />);
    const dds = [...container.querySelectorAll(".sr-only dd")].map((n) => n.textContent);
    expect(dds).toEqual(["0.2500", "0.7500, chosen"]);
  });

  it("the thick frame and the double-line chip are in the CSS, so state is not hue alone", () => {
    expect(css).toMatch(/\.vbars-row\[data-mark\]\s*\{[^}]*inset 0 0 0 calc\(var\(--ring-w\) \* 1\.5\)/);
    expect(css).toMatch(/\.vbars-chip\s*\{[^}]*double/);
    expect(css).toMatch(/forced-colors[\s\S]*\.vbars-row\[data-mark\][^}]*outline/);
  });
});

describe("ValueBars: bracket (flat bar indexes)", () => {
  it("prints its value and the row reads gap between A and B", () => {
    const { container } = render(<ValueBars label={L} groups={pair()} max={1} bracket={{ from: 0, to: 1, text: "0.5000" }} />);
    const gap = container.querySelector(".vbars-gaprow");
    expect(gap.querySelector(".vbars-label").textContent).toBe("gap between A and B");
    expect(gap.querySelector(".vbars-gapword").textContent).toBe("gap");
    expect(gap.querySelector(".vbars-val").textContent).toBe("0.5000");
    expect(gap.previousElementSibling).toBe(visualRows(container)[1]);
  });

  it("the spoken form names the gap between the two labels with its value", () => {
    const { container } = render(<ValueBars label={L} groups={pair()} max={1} bracket={{ from: 1, to: 0, text: "0.5000" }} />);
    const dts = [...container.querySelectorAll(".sr-only dt")].map((n) => n.textContent);
    const dds = [...container.querySelectorAll(".sr-only dd")].map((n) => n.textContent);
    expect(dts.at(-1)).toBe("gap between B and A");
    expect(dds.at(-1)).toBe("0.5000");
  });

  it("word can be replaced", () => {
    const { container } = render(
      <ValueBars label={L} groups={pair()} max={1} bracket={{ from: 0, to: 1, text: "0.5000", word: "difference" }} />,
    );
    expect(container.querySelector(".vbars-gaprow .vbars-label").textContent).toBe("difference between A and B");
  });

  it("bracket spans the two bar ends on the shared scale", () => {
    const { container } = render(<ValueBars label={L} groups={pair()} max={1} bracket={{ from: 0, to: 1, text: "0.5000" }} />);
    const b = container.querySelector(".vbars-bracket");
    expect(b.style.left).toBe("25%");
    expect(b.style.width).toBe("50%");
  });

  it("labels are not looked up: a label string throws, an index works", () => {
    expect(() => render(<ValueBars label={L} groups={pair()} max={1} bracket={{ from: "A", to: 1, text: "1" }} />)).toThrow(
      /bracket.from must be a bar index from 0 to 1, got A/,
    );
  });

  it("labels may repeat across groups; indexes pick the bars in one group", () => {
    const groups = [
      { title: "Raw", bars: [{ label: "share", value: 0.2, text: "0.2" }] },
      {
        title: "Flat",
        bars: [
          { label: "share", value: 0.4, text: "0.4" },
          { label: "share", value: 0.8, text: "0.8" },
        ],
      },
    ];
    const { container } = render(<ValueBars label={L} groups={groups} max={1} bracket={{ from: 1, to: 2, text: "0.4000" }} />);
    const gaps = container.querySelectorAll(".vbars-gaprow");
    expect(gaps).toHaveLength(1);
    expect(gaps[0].closest(".vbars-group").querySelector(".vbars-title").textContent).toBe("Flat");
    expect(gaps[0].querySelector(".vbars-label").textContent).toBe("gap between share and share");
  });

  it("a fractional or negative index throws", () => {
    for (const k of [0.5, -1]) {
      expect(() => render(<ValueBars label={L} groups={pair()} max={1} bracket={{ from: k, to: 1, text: "1" }} />)).toThrow(
        /bracket.from must be a bar index from 0 to 1/,
      );
    }
  });
});

describe("ValueBars: value column", () => {
  it("every value in a group shares one flex-basis from its longest text", () => {
    const groups = [{ title: "Short", bars: [{ label: "a", value: 0.2, text: "0.2500" }, { label: "b", value: 0.4, text: "1" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} max={1} />);
    expect(basis(container)).toEqual(["6ch", "6ch"]);
  });

  it("each group has its own column width", () => {
    const groups = [
      { title: "A", bars: [{ label: "a", value: 0.2, text: "1" }] },
      { title: "B", bars: [{ label: "b", value: 0.4, text: "12345678" }] },
    ];
    const { container } = render(<ValueBars label={L} groups={groups} max={1} />);
    expect(basis(container)).toEqual(["1ch", "8ch"]);
  });

  it("the gap text counts toward the group column", () => {
    const { container } = render(
      <ValueBars label={L} groups={pair()} max={1} bracket={{ from: 0, to: 1, text: "0.500000" }} />,
    );
    expect(basis(container)).toEqual(["8ch", "8ch", "8ch"]);
    expect(container.querySelector(".vbars-gaprow .vbars-val").style.flexBasis).toBe("8ch");
  });

  it("tracks and the gap track take the same flexible width in the CSS", () => {
    expect(css).toMatch(/\.vbars-track\s*\{[^}]*flex:\s*1 1 0/);
    expect(css).toMatch(/\.vbars-gaptrack\s*\{[^}]*flex:\s*1 1 0/);
  });
});

describe("ValueBars: empty value", () => {
  it.each([[null], [NaN], [Infinity]])("value %s draws an empty dashed track and prints its text", (v) => {
    const groups = [{ bars: [{ label: "gone", value: v, text: "n/a" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} max={1} />);
    const track = container.querySelector(".vbars-track");
    expect(track).toHaveAttribute("data-empty");
    expect(fills(container)).toEqual(["scaleX(0)"]);
    expect(printed(container)).toEqual(["n/a"]);
  });

  it("a finite bar keeps its track; only empty ones carry data-empty", () => {
    const groups = [{ bars: [{ label: "gone", value: null, text: "n/a" }, { label: "ok", value: 0.5, text: "0.5" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} max={1} />);
    const tracks = [...container.querySelectorAll(".vbars-track")];
    expect(tracks[0]).toHaveAttribute("data-empty");
    expect(tracks[1]).not.toHaveAttribute("data-empty");
  });

  it("an empty bar is left out of the group scale", () => {
    const groups = [{ bars: [{ label: "gone", value: null, text: "n/a" }, { label: "four", value: 4, text: "4" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} />);
    expect(fills(container)).toEqual(["scaleX(0)", "scaleX(1)"]);
  });

  it("the dashed edge is in the CSS", () => {
    expect(css).toMatch(/\.vbars-track\[data-empty\]\s*\{[^}]*dashed/);
  });

  it("a bracket on an empty bar throws", () => {
    const groups = [{ bars: [{ label: "gone", value: null, text: "n/a" }, { label: "ok", value: 0.5, text: "0.5" }] }];
    expect(() => render(<ValueBars label={L} groups={groups} max={1} bracket={{ from: 0, to: 1, text: "1" }} />)).toThrow(
      /bracket.from bar 0 has no value to measure from/,
    );
  });
});

describe("ValueBars: scaling", () => {
  it("max is the full track: value over max sets the fill", () => {
    const groups = [{ bars: [{ label: "Half", value: 5, text: "5" }, { label: "Full", value: 10, text: "10" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} max={10} />);
    expect(fills(container)).toEqual(["scaleX(0.5)", "scaleX(1)"]);
  });

  it("value equal to max fills the track exactly", () => {
    const groups = [{ bars: [{ label: "Top", value: 3, text: "3" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} max={3} />);
    expect(fills(container)).toEqual(["scaleX(1)"]);
  });

  it("with max, two groups share one scale", () => {
    const groups = [
      { title: "One", bars: [{ label: "a", value: 2, text: "2" }, { label: "b", value: 4, text: "4" }] },
      { title: "Two", bars: [{ label: "c", value: 1, text: "1" }, { label: "d", value: 8, text: "8" }] },
    ];
    const { container } = render(<ValueBars label={L} groups={groups} max={8} />);
    expect(fills(container)).toEqual(["scaleX(0.25)", "scaleX(0.5)", "scaleX(0.125)", "scaleX(1)"]);
  });

  it("an all-zero group does not divide by zero", () => {
    const groups = [{ bars: [{ label: "z", value: 0, text: "0" }, { label: "y", value: 0, text: "0" }] }];
    const { container } = render(<ValueBars label={L} groups={groups} />);
    expect(fills(container)).toEqual(["scaleX(0)", "scaleX(0)"]);
  });
});

describe("ValueBars: sr-only list", () => {
  it("one sr-only dl per group, titles in sr-only p, visual rows hidden", () => {
    const groups = [
      { title: "Raw", bars: [{ label: "a", value: 1, text: "1" }] },
      { title: "Flat", bars: [{ label: "b", value: 2, text: "2" }] },
    ];
    const { container } = render(<ValueBars label={L} groups={groups} max={2} />);
    expect(container.querySelectorAll(".sr-only dl")).toHaveLength(2);
    expect([...container.querySelectorAll(".sr-only p")].map((n) => n.textContent)).toEqual(["Raw", "Flat"]);
    expect(container.querySelector(".vbars-visual")).toHaveAttribute("aria-hidden", "true");
  });

  it("dt is the label, dd is the printed text, in bar order", () => {
    const { container } = render(<ValueBars label={L} groups={two()} max={1} />);
    const pairs = [...container.querySelectorAll(".sr-only dl")].flatMap((dl) => [...dl.children].map((n) => n.textContent));
    expect(pairs).toEqual(["Negative", "0.2500", "Positive", "0.7500, chosen"]);
  });
});

describe("ValueBars: animate and motion", () => {
  it("nothing animates unless animate is set", () => {
    const { container, rerender } = render(<ValueBars label={L} groups={two()} max={1} />);
    expect(container.querySelector(".vbars")).not.toHaveAttribute("data-animate");
    rerender(<ValueBars label={L} groups={two()} max={1} animate />);
    expect(container.querySelector(".vbars")).toHaveAttribute("data-animate");
  });

  it("motion eases transform only, on the step token", () => {
    expect(css).toMatch(/\.vbars\[data-animate\] \.vbars-fill\s*\{\s*transition:\s*transform var\(--dur-step\)/);
    expect(css).not.toMatch(/@keyframes|animation:/);
  });
});

describe("ValueBars: bad props throw into the figure boundary", () => {
  const bar = (patch = {}) => ({ label: "x", value: 1, text: "1", ...patch });
  const bad = (props) => () => render(<ValueBars label={L} groups={[{ bars: [bar()] }]} {...props} />);

  it("through FigureBoundary: the alert shows and no bars draw", () => {
    const { container } = render(
      <FigureBoundary label="values">
        <ValueBars label={L} groups={[]} />
      </FigureBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(container.querySelector(".vbars")).toBeNull();
  });

  it.each([
    ["groups empty", { groups: [] }, /groups must be a non-empty array/],
    ["groups missing", { groups: undefined }, /groups must be a non-empty array/],
    ["group is null", { groups: [null] }, /groups\[0\] must be an object/],
    ["bars empty", { groups: [{ bars: [] }] }, /bars must be a non-empty array/],
    ["two groups, one untitled", { max: 1, groups: [{ title: "a", bars: [bar()] }, { bars: [bar()] }] }, /title is missing/],
    ["title empty string", { groups: [{ title: " ", bars: [bar()] }] }, /title must be a non-empty string/],
    ["bar is null", { groups: [{ bars: [null] }] }, /bars\[0\] must be an object/],
    ["label on bar empty", { groups: [{ bars: [bar({ label: "" })] }] }, /label must be a non-empty string/],
    ["value negative", { groups: [{ bars: [bar({ value: -1 })] }] }, /value must be a number from 0 up, got -1/],
    ["value a string", { groups: [{ bars: [bar({ value: "3" })] }] }, /value must be a number from 0 up, or null for no value/],
    ["value undefined", { groups: [{ bars: [bar({ value: undefined })] }] }, /or null for no value/],
    ["text missing", { groups: [{ bars: [bar({ text: undefined })] }] }, /text must be the printed value/],
    ["text empty", { groups: [{ bars: [bar({ text: "" })] }] }, /text must be the printed value/],
    ["mark a number", { groups: [{ bars: [bar({ mark: 3 })] }] }, /mark must be a word or true/],
    ["mark empty word", { groups: [{ bars: [bar({ mark: "" })] }] }, /mark must be a word or true/],
    ["max zero", { max: 0 }, /max must be a number above 0/],
    ["max a string", { max: "10" }, /max must be a number above 0/],
    ["value above max", { max: 1, groups: [{ bars: [bar({ value: 2 })] }] }, /is above max 1/],
    ["bracket not an object", { bracket: "gap" }, /bracket must be an object/],
    ["bracket text empty", { bracket: { from: 0, to: 0, text: "" } }, /bracket.text must be the printed value/],
    ["bracket word empty", { groups: [{ bars: [bar({ label: "a" }), bar({ label: "b" })] }], bracket: { from: 0, to: 1, text: "1", word: "" } }, /bracket.word must be a non-empty string/],
    ["bracket index out of range", { groups: [{ bars: [bar({ label: "a" }), bar({ label: "b" })] }], bracket: { from: 0, to: 5, text: "1" } }, /bracket.to must be a bar index from 0 to 1, got 5/],
    ["bracket label, not index", { groups: [{ bars: [bar({ label: "a" }), bar({ label: "b" })] }], bracket: { from: "a", to: 1, text: "1" } }, /bracket.from must be a bar index/],
    ["bracket on one bar", { groups: [{ bars: [bar({ label: "a" }), bar({ label: "b" })] }], bracket: { from: 0, to: 0, text: "1" } }, /same bar/],
    ["bracket across groups", { max: 1, groups: [{ title: "a", bars: [bar({ label: "a" })] }, { title: "b", bars: [bar({ label: "b" })] }], bracket: { from: 0, to: 1, text: "1" } }, /join two bars of one group/],
  ])("%s", (_name, props, msg) => {
    expect(bad(props)).toThrow(msg);
  });

  it("a null value is not a bad prop", () => {
    expect(bad({ groups: [{ bars: [bar({ value: null })] }] })).not.toThrow();
  });

  it("a title is optional for a single group", () => {
    expect(() => render(<ValueBars label={L} groups={[{ bars: [bar()] }]} />)).not.toThrow();
  });
});

describe("ValueBars: tokens only", () => {
  it("no colour literals, no concept colours", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(css).not.toMatch(/--c-q|--c-k|--c-v|--c-w/);
  });

  it("every var() used exists in tokens.css", () => {
    const tokens = readFileSync(join(__dirname, "../../styles/tokens.css"), "utf8");
    for (const [, name] of css.matchAll(/var\((--[a-z0-9-]+)/g)) expect(tokens, name).toContain(`${name}:`);
  });
});
