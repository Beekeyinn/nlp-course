// u9-shared: generalise toggles on the research records, sciText strings, guards.
import { describe, expect, it } from "vitest";
import { cap, generalise, sciText, trim4, vec } from "./u9-shared.js";

const R = [
  ["R1", "30-39", "44600"],
  ["R2", "30-39", "44600"],
  ["R3", "30-39", "44600"],
  ["R4", "40-49", "44600"],
  ["R5", "40-49", "44600"],
  ["R6", "50-59", "44700"],
];
const sizes = (rows) => [...rows.reduce((m, [, a, p]) => m.set(`${a}|${p}`, (m.get(`${a}|${p}`) ?? 0) + 1), new Map()).values()];

describe("generalise", () => {
  it("no toggle: rows unchanged, groups 3, 2, 1", () => {
    expect(generalise(R, {})).toEqual(R);
    expect(sizes(generalise(R, {}))).toEqual([3, 2, 1]);
  });

  it("age only and postcode only: groups stay 3, 2, 1", () => {
    expect(sizes(generalise(R, { age: true }))).toEqual([3, 2, 1]);
    expect(sizes(generalise(R, { postcode: true }))).toEqual([3, 2, 1]);
  });

  it("both: ages 40-49 and 50-59 become 40-59, postcodes 44xxx, groups 3, 3", () => {
    const g = generalise(R, { age: true, postcode: true });
    expect(g.map((r) => r[1])).toEqual(["30-39", "30-39", "30-39", "40-59", "40-59", "40-59"]);
    expect(g.every((r) => r[2] === "44xxx")).toBe(true);
    expect(sizes(g)).toEqual([3, 3]);
  });

  it("does not change its input", () => {
    const before = JSON.stringify(R);
    generalise(R, { age: true, postcode: true });
    expect(JSON.stringify(R)).toBe(before);
  });

  it("throws on malformed rows", () => {
    expect(() => generalise("x")).toThrow(/array/);
    expect(() => generalise([["R1", "30-39"]])).toThrow(/rows\[0\]/);
    expect(() => generalise([["R1", "young", "44600"]])).toThrow(/age band/);
    expect(() => generalise([["R1", "30-39", "446"]])).toThrow(/5 digits/);
  });
});

describe("sciText", () => {
  it("4.2e22 at 1 dp: 4.2 and 22", () => {
    expect(sciText(4.2e22, 1)).toEqual({ mantissa: "4.2", exponent: "22" });
  });

  it("research section 2 GPU-hours value 93482.906 at 4 dp: 9.3483 and 4", () => {
    expect(sciText(93482.906, 4)).toEqual({ mantissa: "9.3483", exponent: "4" });
  });

  it("small, zero and negative values", () => {
    expect(sciText(0.00123, 2)).toEqual({ mantissa: "1.23", exponent: "-3" });
    expect(sciText(0, 1)).toEqual({ mantissa: "0.0", exponent: "0" });
    expect(sciText(-5e3, 0)).toEqual({ mantissa: "-5", exponent: "3" });
  });

  it("a mantissa that rounds up to 10 carries into the exponent", () => {
    expect(sciText(9.96e5, 1)).toEqual({ mantissa: "1.0", exponent: "6" });
  });

  it("throws on bad input", () => {
    expect(() => sciText(NaN, 1)).toThrow(/finite/);
    expect(() => sciText(Infinity, 1)).toThrow(/finite/);
    expect(() => sciText(1, -1)).toThrow(/whole number/);
    expect(() => sciText(1, 1.5)).toThrow(/whole number/);
  });
});

describe("cap", () => {
  it("capitalises the first letter only", () => {
    expect(cap("coal grid")).toBe("Coal grid");
    expect(cap("")).toBe("");
    expect(cap("Hydro")).toBe("Hydro");
  });
});

describe("trim4 and vec", () => {
  it("trims to 4 decimals without trailing zeros", () => {
    expect(trim4(0.5987)).toBe("0.5987");
    expect(trim4(1)).toBe("1");
    expect(trim4(1.33333)).toBe("1.3333");
    expect(trim4(0.5)).toBe("0.5");
  });
  it("vec joins trimmed entries, or uses a custom formatter", () => {
    expect(vec([2, 0.12345])).toBe("[2, 0.1235]");
    expect(vec([1, 2], (x) => `<${x}>`)).toBe("[<1>, <2>]");
  });
});
