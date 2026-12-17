// MaskGrid: real table, reads/blocked words, target row, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { numberProblems } from "../../test/figure-numbers.js";
import MaskGrid from "./mask-grid.jsx";

const css = readFileSync(join(__dirname, "mask-grid.css"), "utf8");
const tokensCss = readFileSync(join(__dirname, "../../styles/tokens.css"), "utf8");

const FULL_CAPTION = "Each token reads every token";
const CAUSAL_CAPTION = "Each token reads itself and the tokens before it";

// Body cell words, row = reader, column = token read.
const words = (c) => [...c.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent.trim()));
const countWord = (c, w) => words(c).flat().filter((x) => x === w).length;
// Mask rule written out: full = every cell reads; causal = row i reads columns 0..i.
const expectedWords = (n, kind) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (kind === "full" || j <= i ? "reads" : "blocked")));

describe("MaskGrid: cell counts", () => {
  it.each([
    [1, "full", 1, 0],
    [1, "causal", 1, 0],
    [2, "full", 4, 0],
    [2, "causal", 3, 1],
    [4, "full", 16, 0],
    [4, "causal", 10, 6],
    [8, "full", 64, 0],
    [8, "causal", 36, 28],
  ])("n=%i %s: %i reads, %i blocked", (n, kind, reads, blocked) => {
    const { container } = render(<MaskGrid n={n} kind={kind} />);
    expect(container.querySelectorAll("td.mgrid-read")).toHaveLength(reads);
    expect(container.querySelectorAll("td.mgrid-block")).toHaveLength(blocked);
    expect(countWord(container, "reads")).toBe(reads);
    expect(countWord(container, "blocked")).toBe(blocked);
    expect(container.querySelectorAll("tbody td")).toHaveLength(n * n);
  });

  it.each([["full"], ["causal"]])("%s n=4: printed words match the mask rule row by row", (kind) => {
    const { container } = render(<MaskGrid n={4} kind={kind} />);
    expect(words(container)).toEqual(expectedWords(4, kind));
  });
});

describe("MaskGrid: semantics", () => {
  it("real table with caption as first child, named by the caption", () => {
    render(<MaskGrid n={4} kind="causal" />);
    const t = screen.getByRole("table", { name: CAUSAL_CAPTION });
    expect(t.tagName).toBe("TABLE");
    expect(t.firstElementChild.tagName).toBe("CAPTION");
    expect(t.querySelector("thead")).not.toBeNull();
    expect(t.querySelector("tbody")).not.toBeNull();
  });

  it("corner is th scope=col: visible axis cue is aria-hidden, full wording stays sr-only", () => {
    const { container } = render(<MaskGrid n={4} kind="full" />);
    const corner = container.querySelector("thead tr > th:first-child");
    expect(corner.tagName).toBe("TH");
    expect(corner).toHaveAttribute("scope", "col");
    const cue = corner.querySelector(".mgrid-corner");
    expect(cue.textContent).toBe("Row reads column");
    expect(cue).toHaveAttribute("aria-hidden", "true");
    expect(cue.classList.contains("sr-only")).toBe(false);
    const sr = corner.querySelector(".sr-only");
    expect(sr).not.toBeNull();
    expect(sr.textContent).toMatch(/rows/);
    expect(sr.textContent).toMatch(/columns/);
    // Name for assistive tech comes from the sr-only wording only.
    expect(corner).toHaveAccessibleName(sr.textContent);
  });

  it("column headers th scope=col, row headers th scope=row", () => {
    const { container } = render(<MaskGrid n={4} kind="full" />);
    const colTh = [...container.querySelectorAll("thead tr > th")].slice(1);
    expect(colTh).toHaveLength(4);
    for (const th of colTh) expect(th).toHaveAttribute("scope", "col");
    const rowTh = [...container.querySelectorAll("tbody tr > th")];
    expect(rowTh).toHaveLength(4);
    for (const th of rowTh) expect(th).toHaveAttribute("scope", "row");
  });

  it("no empty td: every body cell is exactly reads or blocked, class agrees with word", () => {
    const { container } = render(<MaskGrid n={4} kind="causal" />);
    const tds = [...container.querySelectorAll("tbody td")];
    expect(tds).toHaveLength(16);
    for (const td of tds) {
      const w = td.textContent.trim();
      expect(["reads", "blocked"]).toContain(w);
      expect(td.classList.contains(w === "reads" ? "mgrid-read" : "mgrid-block")).toBe(true);
    }
  });
});

describe("MaskGrid: row header alignment", () => {
  it("row header cells are vertically centred on their row (vertical-align: middle in mask-grid.css)", () => {
    expect(css.replace(/\n/g, " ")).toMatch(/\.mgrid tbody th\s*\{[^}]*vertical-align:\s*middle/);
  });

  it("rendered row header cells are th scope=row in the body (the rule above targets them)", () => {
    const { container } = render(<MaskGrid n={3} kind="causal" />);
    for (const th of container.querySelectorAll("tbody tr > th")) expect(th.tagName).toBe("TH");
  });
});

describe("MaskGrid: tokens and captions", () => {
  it("default tokens are Token 1..n on both axes; default captions per kind", () => {
    const full = render(<MaskGrid n={4} kind="full" />);
    expect(full.container.querySelector("caption").textContent).toBe(FULL_CAPTION);
    const headers = [...full.container.querySelectorAll("thead tr > th")].slice(1).map((th) => th.textContent);
    const rows = [...full.container.querySelectorAll("tbody tr > th")].map((th) => th.textContent);
    expect(headers).toEqual(["Token 1", "Token 2", "Token 3", "Token 4"]);
    expect(rows).toEqual(["Token 1", "Token 2", "Token 3", "Token 4"]);
    full.unmount();
    const causal = render(<MaskGrid n={2} kind="causal" />);
    expect(causal.container.querySelector("caption").textContent).toBe(CAUSAL_CAPTION);
  });

  it("custom tokens and caption render in place", () => {
    const tokens = ["The", "bank", "approved", "loan"];
    const { container } = render(<MaskGrid n={4} kind="full" tokens={tokens} caption="Who reads whom" />);
    expect(container.querySelector("caption").textContent).toBe("Who reads whom");
    expect([...container.querySelectorAll("thead tr > th")].slice(1).map((th) => th.textContent)).toEqual(tokens);
    expect([...container.querySelectorAll("tbody tr > th")].map((th) => th.textContent)).toEqual(tokens);
  });
});

describe("MaskGrid: target row", () => {
  it.each([[0], [1], [3]])("target %i: one data-target row at that index, with a visible target mark", (target) => {
    const { container } = render(<MaskGrid n={4} kind="full" target={target} />);
    const marked = container.querySelectorAll("[data-target]");
    expect(marked).toHaveLength(1);
    expect(marked[0].tagName).toBe("TR");
    expect(marked[0]).toBe(container.querySelectorAll("tbody tr")[target]);
    const marks = container.querySelectorAll(".mgrid-mark");
    expect(marks).toHaveLength(1);
    expect(marks[0].textContent).toBe("target");
    expect(marks[0].classList.contains("sr-only")).toBe(false);
    expect(marked[0].contains(marks[0])).toBe(true);
    // Row header text before the mark is the token of that row.
    expect(marked[0].querySelector("th").childNodes[0].textContent).toBe(`Token ${target + 1}`);
  });

  it("targetLabel prop replaces the word in the mark", () => {
    const { container } = render(<MaskGrid n={4} kind="full" target={2} targetLabel="hidden word" />);
    expect(container.querySelector(".mgrid-mark").textContent).toBe("hidden word");
  });

  it("mark CSS never hides the target word", () => {
    expect(css).not.toMatch(/\.mgrid-mark\s*\{[^}]*display:\s*none/);
  });

  it("no target (omitted or null): no data-target row and no mark", () => {
    const omitted = render(<MaskGrid n={4} kind="full" />);
    expect(omitted.container.querySelectorAll("[data-target], .mgrid-mark")).toHaveLength(0);
    omitted.unmount();
    const nul = render(<MaskGrid n={4} kind="full" target={null} />);
    expect(nul.container.querySelectorAll("[data-target], .mgrid-mark")).toHaveLength(0);
  });
});

// held: target known, frame off. Mark in layout: no row growth on reveal.
describe("MaskGrid: held target", () => {
  it("held: no data-target row, mark kept in the row header, hidden from AT", () => {
    const { container } = render(<MaskGrid n={4} kind="full" target={1} held />);
    expect(container.querySelectorAll("[data-target]")).toHaveLength(0);
    expect(container.querySelectorAll("tbody tr")).toHaveLength(4);
    const mark = container.querySelector(".mgrid-mark");
    expect(mark.textContent).toBe("target");
    expect(mark).toHaveAttribute("data-held", "");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    // Mark word in layout: header width = shown state.
    expect(container.querySelectorAll("tbody tr")[1].querySelector("th").textContent).toBe("Token 2 target");
  });

  it("held: mark is hidden by visibility, never display:none (layout stays the same)", () => {
    expect(css).toMatch(/\.mgrid-mark\[data-held\]\s*\{\s*visibility:\s*hidden;?\s*\}/);
    expect(css).not.toMatch(/\.mgrid-mark\[data-held\][^{]*\{[^}]*display:\s*none/);
  });

  it("not held: target row has data-target and the mark is visible to AT", () => {
    const { container } = render(<MaskGrid n={4} kind="full" target={1} />);
    expect(container.querySelectorAll("[data-target]")).toHaveLength(1);
    expect(container.querySelectorAll("tbody tr")[1]).toHaveAttribute("data-target", "");
    const mark = container.querySelector(".mgrid-mark");
    expect(mark).not.toHaveAttribute("data-held");
    expect(mark).not.toHaveAttribute("aria-hidden");
  });

  it("held with no target renders no mark and no data-target", () => {
    const { container } = render(<MaskGrid n={4} kind="full" held />);
    expect(container.querySelectorAll("[data-target], .mgrid-mark")).toHaveLength(0);
  });
});

describe("MaskGrid: sideways scroll", () => {
  const widths = (scrollWidth, clientWidth) => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
  };
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fits: no cue, region is not focusable or a group", () => {
    widths(100, 100);
    const { container } = render(<MaskGrid n={8} kind="full" />);
    const region = container.querySelector(".mgrid-scroll");
    expect(screen.queryByText("The table scrolls sideways.")).toBeNull();
    expect(region).not.toHaveAttribute("tabindex");
    expect(region).not.toHaveAttribute("role");
    expect(region).not.toHaveAttribute("aria-describedby");
  });

  it("overflows: cue shows outside the scroller, region is a focusable group named '<caption> (scrolls sideways)' and described by the cue", () => {
    widths(500, 100);
    const { container } = render(<MaskGrid n={8} kind="full" caption="Who reads whom" />);
    const region = container.querySelector(".mgrid-scroll");
    const cue = screen.getByText("The table scrolls sideways.");
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveAttribute("role", "group");
    expect(region).toHaveAccessibleName("Who reads whom (scrolls sideways)");
    expect(region).toHaveAttribute("aria-describedby", cue.id);
    expect(region).toHaveAccessibleDescription("The table scrolls sideways.");
    expect(region.contains(cue)).toBe(false);
    expect(cue.previousElementSibling).toBe(region);
  });
});

describe("MaskGrid: kind switch", () => {
  it("switching kind re-prints the counts and the caption", () => {
    const { container, rerender } = render(<MaskGrid n={4} kind="full" />);
    expect(countWord(container, "reads")).toBe(16);
    rerender(<MaskGrid n={4} kind="causal" />);
    expect(countWord(container, "reads")).toBe(10);
    expect(countWord(container, "blocked")).toBe(6);
    expect(container.querySelector("caption").textContent).toBe(CAUSAL_CAPTION);
    rerender(<MaskGrid n={4} kind="full" />);
    expect(countWord(container, "blocked")).toBe(0);
  });
});

describe("MaskGrid: printed numbers", () => {
  it.each([
    [4, "full", undefined],
    [4, "causal", 1],
    [8, "causal", 7],
  ])("n=%i %s target=%s: numberProblems clean", (n, kind, target) => {
    const { container } = render(<MaskGrid n={n} kind={kind} target={target} />);
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("MaskGrid: bad props throw", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["n 0", { n: 0, kind: "full" }, /n must be a whole number >= 1, got 0/],
    ["n 2.5", { n: 2.5, kind: "full" }, /got 2\.5/],
    ["n string", { n: "4", kind: "full" }, /n must be a whole number/],
    ["kind x", { n: 4, kind: "x" }, /kind must be "full" or "causal", got x/],
    ["kind missing", { n: 4 }, /kind must be/],
    ["tokens short", { n: 4, kind: "full", tokens: ["a", "b"] }, /tokens has 2 entries, n is 4/],
    ["target 4 of 4", { n: 4, kind: "full", target: 4 }, /target must be a row index from 0 to 3, got 4/],
    ["target -1", { n: 4, kind: "full", target: -1 }, /got -1/],
    ["target 1.5", { n: 4, kind: "full", target: 1.5 }, /got 1\.5/],
    ["target string", { n: 4, kind: "full", target: "1" }, /target must be a row index/],
  ])("%s", (_, props, msg) => {
    expect(() => render(<MaskGrid {...props} />)).toThrow(msg);
  });
});

describe("MaskGrid: styling", () => {
  it("row headers and corner are sticky at left 0 on --surface-2", () => {
    const rule = css.match(/\.mgrid thead th:first-child,\s*\.mgrid tbody th\s*\{([^}]*)\}/);
    expect(rule).not.toBeNull();
    expect(rule[1]).toMatch(/position:\s*sticky/);
    expect(rule[1]).toMatch(/left:\s*0/);
    expect(rule[1]).toMatch(/background:\s*var\(--surface-2\)/);
  });

  it("no colour literals in mask-grid.css (hex, rgb, hsl, and modern forms)", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
  });

  it("every var(--token) in mask-grid.css is declared in tokens.css (no new tokens)", () => {
    const used = [...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))];
    expect(used.length).toBeGreaterThan(0);
    for (const t of used) expect(tokensCss).toMatch(new RegExp(`${t}:`));
  });
});
