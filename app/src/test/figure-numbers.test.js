// Guard self-test: the helper must flag what it is meant to flag.
import { describe, expect, it } from "vitest";
import { badNames, numberProblems } from "./figure-numbers.js";

const dom = (html) => {
  const el = document.createElement("div");
  el.innerHTML = html;
  document.body.append(el);
  return el;
};

describe("numberProblems", () => {
  it("passes clean figures", () => {
    expect(numberProblems(dom("<dl><dd>10</dd></dl><table><tbody><tr><td>0.0294</td></tr></tbody></table>"), { numeric: "td, dd" })).toEqual([]);
  });

  it("flags NaN, undefined, null and Infinity text", () => {
    for (const bad of ["NaN", "undefined", "null", "Infinity", "-Infinity", "[object Object]"]) expect(numberProblems(dom(`<p>${bad} tokens</p>`)), bad).toHaveLength(1);
  });

  it("flags an empty or dash number slot", () => {
    expect(numberProblems(dom("<dl><dd>-</dd></dl>"))).toHaveLength(1);
    expect(numberProblems(dom("<dl><dd>—</dd></dl>"))).toHaveLength(1);
    expect(numberProblems(dom("<table><tbody><tr><td></td></tr></tbody></table>"))).toHaveLength(1);
    expect(numberProblems(dom('<span class="x-count"> </span>'))).toHaveLength(1);
  });

  it("lets skip allow an intended dash", () => {
    expect(numberProblems(dom('<dl><dd class="gap">—</dd></dl>'), { skip: ".gap" })).toEqual([]);
  });

  it("flags a numeric slot that is not a bare number", () => {
    expect(numberProblems(dom('<dd class="n">abc</dd>'), { numeric: ".n" })).toHaveLength(1);
    expect(numberProblems(dom('<dd class="n">1,024</dd><dd class="n">-3</dd><dd class="n">0.5</dd>'), { numeric: ".n" })).toEqual([]);
  });
});

describe("badNames", () => {
  it("flags a control name that speaks MathML or leaks TeX", () => {
    expect(badNames(dom('<button aria-label="x sub t">go</button>'))).toHaveLength(1);
    expect(badNames(dom('<button aria-label="\\delta value">go</button>'))).toHaveLength(1);
    expect(badNames(dom('<label>Length $T$<input></label>'))).toHaveLength(1);
  });

  it("passes plain names", () => {
    expect(badNames(dom('<button aria-label="Sentence length T">go</button>'))).toEqual([]);
  });
});
