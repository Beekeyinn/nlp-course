// PromptStack: role words, token counts, running total, window bar, reserve, overflow, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { numberProblems } from "../../test/figure-numbers.js";
import PromptStack from "./prompt-stack.jsx";

const css = readFileSync(join(__dirname, "prompt-stack.css"), "utf8");
const src = readFileSync(join(__dirname, "prompt-stack.jsx"), "utf8");
const tokensCss = readFileSync(join(__dirname, "../../styles/tokens.css"), "utf8");

const SEGS = [
  { role: "instruction", text: "Answer in one line.", tokens: 5 },
  { role: "example", text: "Q: 2+2. A: 4.", tokens: 7 },
  { role: "context", text: "Paris is in France.", tokens: 6 },
  { role: "query", text: "Where is Paris?", tokens: 4 },
];
const view = (props = {}) => render(<PromptStack segments={SEGS} window={100} reserve={20} {...props} />);
const txt = (el) => el.textContent.replace(/\s+/g, " ").trim();

describe("PromptStack: list", () => {
  it("real ordered list, one item per segment, in order", () => {
    const { container } = view();
    const items = container.querySelectorAll("ol > li");
    expect(items).toHaveLength(4);
    expect([...items].map((li) => li.dataset.role)).toEqual(["instruction", "example", "context", "query"]);
  });

  it("each item prints its role word, token count and text", () => {
    const { container } = view();
    const items = [...container.querySelectorAll("li")];
    expect(items.map((li) => li.querySelector(".pstack-role").textContent)).toEqual(["Instruction", "Example", "Context", "Query"]);
    expect(items.map((li) => li.querySelector(".pstack-count").textContent)).toEqual(["5 tokens", "7 tokens", "6 tokens", "4 tokens"]);
    expect(items[1].querySelector(".pstack-text").textContent).toBe("Q: 2+2. A: 4.");
  });

  it("running total is the cumulative sum", () => {
    const { container } = view();
    expect([...container.querySelectorAll(".pstack-total")].map((e) => e.textContent)).toEqual(["5", "12", "18", "22"]);
  });

  it("output role is accepted and printed", () => {
    const { container } = view({ segments: [...SEGS, { role: "output", text: "France.", tokens: 2 }] });
    expect(container.querySelector('li[data-role="output"] .pstack-role').textContent).toBe("Output");
  });

  it("every role has its own border style in CSS, and never a colour var alone", () => {
    for (const r of ["instruction", "example", "query", "context", "output"]) {
      expect(css).toMatch(new RegExp(`\\.pstack-seg\\[data-role="${r}"\\]\\s*\\{[^}]*border`));
    }
    const styles = ["solid", "dashed", "double", "dotted"];
    for (const s of styles) expect(css).toMatch(new RegExp(`\\.pstack-seg\\[data-role="[a-z]+"\\]\\s*\\{[^}]*${s}`));
  });
});

describe("PromptStack: window and reserve", () => {
  it("summary and facts print window, reserve, total, free", () => {
    const { container } = view();
    expect(txt(container.querySelector(".pstack-sum"))).toBe("22 of 80 prompt tokens used: 58 free");
    const dd = [...container.querySelectorAll("dd")].map((e) => e.textContent);
    expect(dd).toEqual(["100", "20", "22"]);
    expect([...container.querySelectorAll("dt")].map((e) => e.textContent)).toEqual(["Window", "Reserved for the answer", "Prompt total"]);
  });

  it("bar has one fill per segment sized by tokens over window, plus the reserve", () => {
    const { container } = view();
    const fills = [...container.querySelectorAll(".pstack-fill")];
    expect(fills.map((f) => f.style.width)).toEqual(["5%", "7%", "6%", "4%"]);
    expect(container.querySelector(".pstack-reserve").style.width).toBe("20%");
    expect(container.querySelector(".pstack-reserve").style.left).toBe("80%");
    expect(container.querySelector(".pstack-edge")).toBeNull();
    expect(container.querySelector(".pstack-flag")).toBeNull();
  });

  it("reserve 0: no reserve block", () => {
    const { container } = view({ reserve: 0 });
    expect(container.querySelector(".pstack-reserve")).toBeNull();
    expect(txt(container.querySelector(".pstack-sum"))).toBe("22 of 100 prompt tokens used: 78 free");
  });

  it("bar is hidden from assistive tech; the text summary carries the facts", () => {
    const { container } = view();
    expect(container.querySelector(".pstack-bar")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".pstack-sum")).not.toHaveAttribute("aria-hidden");
  });

  it("exactly full: zero free, no overflow flag", () => {
    const { container } = view({ window: 42, reserve: 20 });
    expect(txt(container.querySelector(".pstack-sum"))).toBe("22 of 22 prompt tokens used: 0 free");
    expect(container.querySelector(".pstack-flag")).toBeNull();
  });

  it("reserve ends exactly at the window end, also when the bar is rescaled", () => {
    for (const props of [{}, { window: 20, reserve: 5 }, { window: 50, reserve: 10 }]) {
      const { container, unmount } = view(props);
      const r = container.querySelector(".pstack-reserve");
      expect(parseFloat(r.style.left) + parseFloat(r.style.width)).toBeCloseTo(((props.window ?? 100) / Math.max(props.window ?? 100, 22)) * 100, 1);
      unmount();
    }
  });

  it("prompt inside the window but over the budget: flag, no edge marker, fills do not exceed the bar", () => {
    const { container } = view({ window: 30, reserve: 10 });
    expect(container.querySelector(".pstack-flag")).not.toBeNull();
    expect(container.querySelector(".pstack-edge")).toBeNull();
    const sum = [...container.querySelectorAll(".pstack-fill")].reduce((a, f) => a + parseFloat(f.style.width), 0);
    expect(sum).toBeLessThanOrEqual(100);
  });

  it("overflow: printed flag, window edge marker, bar rescaled so every segment fits", () => {
    const { container } = view({ window: 20, reserve: 5 });
    expect(container.querySelector(".pstack-sum")).toHaveAttribute("data-over");
    expect(txt(container.querySelector(".pstack-sum"))).toBe("22 of 15 prompt tokens used: over budget by 7");
    expect(container.querySelector(".pstack-flag").textContent).toMatch(/Over budget by 7 tokens/);
    expect(container.querySelector(".pstack-flag")).not.toHaveAttribute("role");
    expect(container.querySelector("[role='status'], [aria-live]")).toBeNull();
    expect(container.querySelector(".pstack-edge")).not.toBeNull();
    const widths = [...container.querySelectorAll(".pstack-fill")].map((e) => parseFloat(e.style.width));
    expect(widths.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 5);
  });

  it("counts follow groupCount: plain below 10,000, grouped from there", () => {
    const { container } = view({ segments: [{ role: "context", text: "x", tokens: 3000 }], window: 4096, reserve: 512 });
    expect(container.querySelector(".pstack-total").textContent).toBe("3000");
    expect([...container.querySelectorAll("dd")].map((e) => e.textContent)).toEqual(["4096", "512", "3000"]);
    const big = view({ segments: [{ role: "context", text: "x", tokens: 12000 }], window: 128000, reserve: 1000 });
    expect(big.container.querySelector(".pstack-total").textContent).toBe("12,000");
  });
});

describe("PromptStack: semantics and label", () => {
  it("a div role=group named by label (no nested figure); default label when omitted", () => {
    const a = view({ label: "RAG prompt" });
    const g = a.container.querySelector(".pstack");
    expect(g.tagName).toBe("DIV");
    expect(g).toHaveAttribute("role", "group");
    expect(g).toHaveAttribute("aria-label", "RAG prompt");
    expect(a.container.querySelector("figure, figcaption")).toBeNull();
    expect(a.container.querySelector(".pstack-title").textContent).toBe("RAG prompt");
    a.unmount();
    const b = view();
    expect(b.container.querySelector(".pstack-title").textContent).toBe("Prompt budget");
  });

  it("totals are real text, not only a drawing: no svg/canvas, dl pairs dt with dd", () => {
    const { container } = view();
    expect(container.querySelector("svg, canvas")).toBeNull();
    expect(container.querySelectorAll("dt")).toHaveLength(container.querySelectorAll("dd").length);
  });

  it("end state is the only state: no buttons, no autoplay, no timers", () => {
    vi.useFakeTimers();
    const { container } = view();
    expect(container.querySelectorAll("button, input")).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
    expect(src).not.toMatch(/setInterval|setTimeout|requestAnimationFrame/);
  });

  it("zero-token segment renders and counts as 0", () => {
    const { container } = view({ segments: [{ role: "query", text: "", tokens: 0 }] });
    expect(container.querySelector(".pstack-count").textContent).toBe("0 tokens");
    expect(container.querySelector(".pstack-fill").style.width).toBe("0%");
  });
});

describe("PromptStack: printed numbers", () => {
  it.each([
    ["fits", {}],
    ["no reserve", { reserve: 0 }],
    ["overflow", { window: 20, reserve: 5 }],
  ])("%s: numberProblems clean", (_, props) => {
    const { container } = view(props);
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("PromptStack: bad props throw", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["no segments", { segments: [] }, /segments must be a non-empty array/],
    ["segments missing", { segments: undefined }, /segments must be a non-empty array/],
    ["unknown role", { segments: [{ role: "system", text: "a", tokens: 1 }] }, /role must be one of .*got system/],
    ["text not string", { segments: [{ role: "query", text: 5, tokens: 1 }] }, /text must be a string/],
    ["tokens fraction", { segments: [{ role: "query", text: "a", tokens: 1.5 }] }, /tokens must be a whole number >= 0, got 1\.5/],
    ["tokens negative", { segments: [{ role: "query", text: "a", tokens: -1 }] }, /got -1/],
    ["tokens NaN", { segments: [{ role: "query", text: "a", tokens: NaN }] }, /got NaN/],
    ["window 0", { window: 0 }, /window must be a whole number >= 1, got 0/],
    ["window missing", { window: undefined }, /window must be a whole number/],
    ["reserve negative", { reserve: -3 }, /reserve must be a whole number >= 0, got -3/],
    ["reserve fraction", { reserve: 2.5 }, /got 2\.5/],
  ])("%s", (_, props, msg) => {
    expect(() => view(props)).toThrow(msg);
  });
});

describe("PromptStack: styling", () => {
  it("no colour literals in the css", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
  });

  it("never uses the attention concept colours", () => {
    expect(css + src).not.toMatch(/--c-(q|k|v|w)\b/);
  });

  it("every var(--token) is declared in tokens.css", () => {
    const used = [...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))];
    expect(used.length).toBeGreaterThan(0);
    for (const t of used) expect(tokensCss).toMatch(new RegExp(`${t}:`));
  });

  it("fill borders are drawn inside the clipped box, never as a real border that widens a thin segment", () => {
    expect(css).toMatch(/\.pstack-fill\s*\{[^}]*overflow:\s*hidden/);
    expect(css).not.toMatch(/\.pstack-fill\s*\{[^}]*border/);
    expect(css).toMatch(/\.pstack-fill::before/);
  });

  it("reserve hatch has a forced-colours fallback in system colours", () => {
    const forced = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forced).toMatch(/\.pstack-reserve\s*\{[^}]*repeating-linear-gradient[^}]*Canvas/);
  });

  it("no transitions or animations (static figure, reduced motion safe)", () => {
    expect(css).not.toMatch(/transition|animation|@keyframes/);
  });
});
