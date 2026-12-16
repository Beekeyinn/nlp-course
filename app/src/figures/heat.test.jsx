import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Matrix } from "./Matrix.jsx";
import { MAX_MIX, fillLabel, fillStyle, mixHex } from "./heat.js";
import { THEMES } from "../styles/tokens.js";
import { contrastRatio } from "../styles/color.js";

describe("fillLabel (R86)", () => {
  it("never exceeds the cap and passes 4.5:1 in both themes across a grid", () => {
    for (const c of ["c-q", "c-k", "c-v", "c-w"]) {
      for (let mix = 0; mix <= 100; mix += 5) {
        const f = fillLabel(c, mix);
        expect(f.mix).toBeLessThanOrEqual(MAX_MIX);
        for (const [name, t] of Object.entries(THEMES)) {
          expect(contrastRatio(t[f[name]], mixHex(t["surface-2"], t[c], f.mix))).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
  it("mixHex matches a plain sRGB blend", () => {
    expect(mixHex("#000000", "#ffffff", 50)).toBe("#808080");
    expect(mixHex("#102030", "#ffffff", 0)).toBe("#102030");
  });
});

describe("Matrix fills", () => {
  it("a filled cell carries the concept, mix and per-theme label tokens", () => {
    const rows = [{ label: "a", cells: ["0.3", "0.7"], fills: [{ concept: "c-w", mix: 30 }, undefined] }];
    render(<Matrix caption="m" columns={["x", "y"]} rows={rows} />);
    const [filled, plain] = screen.getAllByRole("cell");
    const f = fillLabel("c-w", 30);
    expect(filled).toHaveAttribute("data-fill");
    expect(filled.style.getPropertyValue("--fill-mix")).toBe(`${f.mix}%`);
    expect(filled.style.getPropertyValue("--fill-label-dark")).toBe(`var(--${f.dark})`);
    expect(filled.style.getPropertyValue("--fill-label-light")).toBe(`var(--${f.light})`);
    expect(plain).not.toHaveAttribute("data-fill");
    expect(fillStyle("c-q", 10)["--fill-concept"]).toBe("var(--c-q)");
  });
});
