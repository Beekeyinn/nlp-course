import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "app/src/shell/shell.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rule = css.match(/\.sr-only\s*\{([^}]*)\}/)?.[1] ?? "";

// jsdom has no layout: pin the rule. Real-browser check: u2-5-2 at 375 px (html scrollWidth 426 -> 375).
describe(".sr-only page-overflow guard", () => {
  it("is absolute and pins x with left:0", () => {
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/(^|[\s;])left:\s*0\s*(;|$)/);
  });

  it("stays a 1px clipped box", () => {
    expect(rule).toMatch(/width:\s*1px/);
    expect(rule).toMatch(/height:\s*1px/);
    expect(rule).toMatch(/clip-path:\s*inset\(50%\)/);
  });
});
