import { describe, it, expect } from "vitest";
import { mapLegacySection, SECTIONS } from "./legacy.js";

describe("mapLegacySection", () => {
  it.each([
    ["theory", "theory"],
    ["dataflow", "see"],
    ["step", "see"],
    ["exam", "exam"],
    ["trainer", "practise"],
  ])("maps old part %s to %s", (part, expected) => {
    expect(mapLegacySection(part)).toBe(expected);
  });

  it.each(["intuition", "work", "see", "check", "practise"])("passes new section %s through unchanged", (id) => {
    expect(mapLegacySection(id)).toBe(id);
  });

  it("returns null for an unknown part", () => {
    expect(mapLegacySection("bogus")).toBeNull();
  });

  it("returns null for inherited Object keys (no prototype leak)", () => {
    expect(mapLegacySection("constructor")).toBeNull();
    expect(mapLegacySection("__proto__")).toBeNull();
  });

  it("covers every section id in SECTIONS", () => {
    expect(SECTIONS).toEqual(["theory", "intuition", "work", "see", "check", "exam", "practise"]);
    for (const id of SECTIONS) expect(mapLegacySection(id)).toBe(id);
  });
});
