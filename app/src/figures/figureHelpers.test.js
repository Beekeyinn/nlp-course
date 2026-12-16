import { describe, expect, it } from "vitest";
import { bar, clampInt, clampTo, groupCount, showNum, wholeIn } from "./figureHelpers.js";
import { scrollRegion } from "./scrollRegion.js";

describe("figureHelpers", () => {
  it("bar maps 0..1 to 0..100 and clamps overshoot", () => {
    expect(bar(0)).toBe(0);
    expect(bar(0.5)).toBe(50);
    expect(bar(1.0000000000000002)).toBe(100);
    expect(bar(-0.1)).toBe(0);
  });
  it("clampTo keeps fractions, clampInt rounds first", () => {
    expect(clampTo(2.4, 1, 5)).toBe(2.4);
    expect(clampTo(9, 1, 5)).toBe(5);
    expect(clampInt(2.6, 1, 5)).toBe(3);
    expect(clampInt(-4, 1, 5)).toBe(1);
  });
  it("wholeIn accepts only whole numbers in range", () => {
    expect(wholeIn("3", 1, 5)).toBe(true);
    expect(wholeIn(" 3 ", 1, 5)).toBe(true);
    expect(wholeIn("", 1, 5)).toBe(false);
    expect(wholeIn("  ", 1, 5)).toBe(false);
    expect(wholeIn("2.5", 1, 5)).toBe(false);
    expect(wholeIn("6", 1, 5)).toBe(false);
    expect(wholeIn("0", 1, 5)).toBe(false);
    expect(wholeIn("abc", 1, 5)).toBe(false);
  });
  it("showNum prints integers bare and others with fmt", () => {
    expect(showNum(3)).toBe("3");
    expect(showNum(0.5)).toBe("0.5000");
  });
  it("groupCount groups from 10,000 up and leaves smaller counts bare", () => {
    expect(groupCount(9999)).toBe("9999");
    expect(groupCount(10000)).toBe("10,000");
    expect(groupCount(1048576)).toBe("1,048,576");
    expect(groupCount(0)).toBe("0");
  });
});

describe("scrollRegion", () => {
  it("is empty while the box fits", () => {
    expect(scrollRegion(false, "Chart")).toEqual({});
  });
  it("names and focuses an overflowing box", () => {
    expect(scrollRegion(true, "Chart")).toEqual({ tabIndex: 0, role: "group", "aria-label": "Chart (scrolls sideways)" });
  });
});
