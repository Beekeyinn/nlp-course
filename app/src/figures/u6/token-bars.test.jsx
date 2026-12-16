// TokenBars: real table, printed values, cut/chosen words, sr-only totals, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { numberProblems } from "../../test/figure-numbers.js";
import TokenBars from "./token-bars.jsx";

const css = readFileSync(join(__dirname, "token-bars.css"), "utf8");
const tokensCss = readFileSync(join(__dirname, "../../styles/tokens.css"), "utf8");

const TOKENS = ["cat", "dog", "fish", "bird"];
const PROBS = [0.5, 0.3, 0.15, 0.05];
const rows = (c) => [...c.querySelectorAll("tbody tr")];
const words = (c) => rows(c).map((tr) => tr.querySelector(".tbars-state .tbars-chip").textContent);

describe("TokenBars: semantics", () => {
  it("real table named by its caption, th scope col and row", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} label="Next word" />);
    const t = screen.getByRole("table", { name: "Next word" });
    expect(t.firstElementChild.tagName).toBe("CAPTION");
    for (const th of container.querySelectorAll("thead th")) expect(th).toHaveAttribute("scope", "col");
    const rowTh = container.querySelectorAll("tbody th");
    expect(rowTh).toHaveLength(4);
    for (const th of rowTh) expect(th).toHaveAttribute("scope", "row");
    expect([...rowTh].map((th) => th.textContent)).toEqual(TOKENS);
  });

  it("default caption when label omitted; bars are aria-hidden, no empty td", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} />);
    expect(container.querySelector("caption").textContent).toBe("Next-token probabilities");
    for (const bar of container.querySelectorAll(".tbars-track")) expect(bar).toHaveAttribute("aria-hidden", "true");
    for (const td of container.querySelectorAll("tbody td")) expect(td.textContent.trim()).not.toBe("");
  });
});

describe("TokenBars: printed values", () => {
  it("each row prints its probability at 4 decimals, from props", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={[0.659, 0.2424, 0.0986, 0]} />);
    expect([...container.querySelectorAll(".tbars-num")].map((n) => n.textContent)).toEqual(["0.6590", "0.2424", "0.0986", "0.0000"]);
  });

  it("bar width equals the probability", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} />);
    expect([...container.querySelectorAll(".tbars-fill")].map((f) => f.style.width)).toEqual(["50%", "30%", "15%", "5%"]);
  });

  it("numberProblems clean with keep and chosen", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[0, 1]} chosen={1} />);
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("TokenBars: kept, cut, chosen", () => {
  it("no keep: no Status column, no cut row", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} />);
    expect([...container.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["Token", "Probability"]);
    expect(container.querySelectorAll(".tbars-state")).toHaveLength(0);
    expect(container.querySelectorAll(".tbars-chip")).toHaveLength(0);
    expect(container.querySelectorAll('[data-state="cut"]')).toHaveLength(0);
  });

  it("no keep, chosen: a chip in the Token cell, still no Status column", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} chosen={1} />);
    expect(container.querySelectorAll(".tbars-state")).toHaveLength(0);
    const chips = container.querySelectorAll(".tbars-chip");
    expect(chips).toHaveLength(1);
    expect(chips[0].textContent).toBe("chosen");
    expect(chips[0].closest("th")).toBe(rows(container)[1].querySelector("th"));
    expect(rows(container)[1]).toHaveAttribute("data-chosen");
  });

  it("with keep: Status column returns, no chip in the Token cell", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[0, 1]} chosen={1} />);
    expect([...container.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["Token", "Probability", "Status"]);
    expect(container.querySelectorAll("tbody th .tbars-chip")).toHaveLength(0);
  });

  it("keep marks the rest cut with the printed word cut", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[0, 1]} />);
    expect(words(container)).toEqual(["kept", "kept", "cut", "cut"]);
    expect(container.querySelectorAll('tr[data-state="cut"]')).toHaveLength(2);
  });

  it("keep order does not matter; empty keep cuts all", () => {
    const a = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[1, 0]} />);
    expect(words(a.container)).toEqual(["kept", "kept", "cut", "cut"]);
    a.unmount();
    const b = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[]} />);
    expect(words(b.container)).toEqual(["cut", "cut", "cut", "cut"]);
  });

  it("chosen row prints the word chosen and carries data-chosen", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[0, 1]} chosen={1} />);
    expect(words(container)).toEqual(["kept", "chosen", "cut", "cut"]);
    const marked = container.querySelectorAll("[data-chosen]");
    expect(marked).toHaveLength(1);
    expect(marked[0]).toBe(rows(container)[1]);
  });

  it("chosen null or omitted marks nothing", () => {
    const a = render(<TokenBars tokens={TOKENS} probs={PROBS} chosen={null} />);
    expect(a.container.querySelectorAll("[data-chosen]")).toHaveLength(0);
    a.unmount();
    const b = render(<TokenBars tokens={TOKENS} probs={PROBS} />);
    expect(b.container.querySelectorAll("[data-chosen]")).toHaveLength(0);
  });
});

describe("TokenBars: sr-only totals", () => {
  const sr = (c) => c.querySelector("p.sr-only").textContent;

  it("reports kept and cut totals and the chosen token", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} keep={[0, 1]} chosen={0} />);
    const t = sr(container);
    expect(t).toMatch(/Kept tokens: 2, total probability 0\.8000/);
    expect(t).toMatch(/Cut tokens: 2, total probability 0\.2000/);
    expect(t).toMatch(/Chosen token: cat/);
  });

  it("no cut: says so", () => {
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} />);
    expect(sr(container)).toMatch(/Kept tokens: 4, total probability 1\.0000/);
    expect(sr(container)).toMatch(/No token is cut/);
    expect(sr(container)).not.toMatch(/Chosen/);
  });
});

describe("TokenBars: sideways scroll", () => {
  const widths = (scrollWidth, clientWidth) => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
  };
  afterEach(() => vi.restoreAllMocks());

  it("fits: no cue, not focusable", () => {
    widths(100, 100);
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} />);
    expect(container.querySelector(".tbars-cue")).toBeNull();
    expect(container.querySelector(".tbars-scroll")).not.toHaveAttribute("tabindex");
  });

  it("overflows: cue shown, region focusable and named", () => {
    widths(500, 100);
    const { container } = render(<TokenBars tokens={TOKENS} probs={PROBS} label="Next word" />);
    const region = container.querySelector(".tbars-scroll");
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveAccessibleName("Next word (scrolls sideways)");
    expect(region).toHaveAccessibleDescription("The table scrolls sideways.");
  });
});

describe("TokenBars: bad props throw", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["tokens missing", { probs: PROBS }, /tokens must be a non-empty array/],
    ["tokens empty", { tokens: [], probs: [] }, /non-empty/],
    ["probs short", { tokens: TOKENS, probs: [0.5] }, /probs has 1 entries, tokens has 4/],
    ["probs missing", { tokens: TOKENS }, /probs has no entries/],
    ["prob NaN", { tokens: ["a"], probs: [NaN] }, /probs\[0\] must be a number from 0 to 1, got NaN/],
    ["prob > 1", { tokens: ["a"], probs: [1.2] }, /got 1\.2/],
    ["prob negative", { tokens: ["a"], probs: [-0.1] }, /got -0\.1/],
    ["prob string", { tokens: ["a"], probs: ["0.5"] }, /got 0\.5/],
    ["keep not array", { tokens: TOKENS, probs: PROBS, keep: 2 }, /keep must be an array/],
    ["keep out of range", { tokens: TOKENS, probs: PROBS, keep: [4] }, /keep index must be 0 to 3, got 4/],
    ["keep fraction", { tokens: TOKENS, probs: PROBS, keep: [1.5] }, /got 1\.5/],
    ["chosen out of range", { tokens: TOKENS, probs: PROBS, chosen: 9 }, /chosen must be a token index from 0 to 3, got 9/],
    ["chosen string", { tokens: TOKENS, probs: PROBS, chosen: "1" }, /chosen must be a token index/],
    ["chosen is cut", { tokens: TOKENS, probs: PROBS, keep: [0], chosen: 2 }, /chosen token 2 is cut/],
  ])("%s", (_, props, msg) => {
    expect(() => render(<TokenBars {...props} />)).toThrow(msg);
  });
});

describe("TokenBars: styling", () => {
  it("no colour literals, no concept colours", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
    expect(css).not.toMatch(/--c-(?:q|k|v|w)\b/);
  });

  it("every var(--token) is declared in tokens.css", () => {
    const used = [...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))];
    expect(used.length).toBeGreaterThan(0);
    for (const t of used) expect(tokensCss).toMatch(new RegExp(`${t}:`));
  });

  it("cut hatch has a forced-colours fallback in system colours", () => {
    const forced = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forced).toMatch(/data-state="cut"\] \.tbars-fill[^}]*repeating-linear-gradient[^}]*Canvas/);
  });

  it("no motion: no transition or animation", () => {
    expect(css).not.toMatch(/transition|animation|@keyframes/);
  });
});
