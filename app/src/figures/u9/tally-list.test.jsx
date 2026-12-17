// TallyList: printed words and counts from props, border style per verdict, sample counts, sr-only summary, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { numberProblems } from "../../test/figure-numbers.js";
import TallyList from "./tally-list.jsx";

const css = readFileSync(join(__dirname, "tally-list.css"), "utf8");
const L = "Test tally";
const V = { hit: { word: "match", style: "solid" }, miss: { word: "miss", style: "dashed" } };
const ITEMS = [
  { text: "Row one", verdict: "hit" },
  { text: "Row two", verdict: "miss", note: "off by one" },
  { text: "Row three", verdict: "hit" },
];
const BASE = { items: ITEMS, verdicts: V, counts: { hit: 2, total: 3 }, label: L };

const lis = (c) => [...c.querySelectorAll(".tally-item")];
const num = (c, cls) => c.querySelector(`.${cls}`).textContent;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("TallyList: printed values", () => {
  it("is a real list with role=list and one item per entry", () => {
    const { container } = render(<TallyList {...BASE} />);
    const ul = container.querySelector("ul");
    expect(ul.getAttribute("role")).toBe("list");
    expect(lis(container)).toHaveLength(3);
  });

  it("each item prints its text, verdict word and note", () => {
    const { container } = render(<TallyList {...BASE} />);
    expect(lis(container).map((li) => li.querySelector(".tally-text").textContent)).toEqual(["Row one", "Row two", "Row three"]);
    expect(lis(container).map((li) => li.querySelector(".tally-word").textContent)).toEqual(["match", "miss", "match"]);
    expect(lis(container)[1].querySelector(".tally-note").textContent).toBe("off by one");
    expect(lis(container)[0].querySelector(".tally-note")).toBeNull();
  });

  it("hit and total print the counts prop; hitLabel renames the first entry", () => {
    const { container } = render(<TallyList {...BASE} hitLabel="Supported" />);
    expect(num(container, "tally-hit")).toBe("2");
    expect(num(container, "tally-total")).toBe("3");
    expect(container.querySelector(".tally-counts dt").textContent).toBe("Supported");
    expect(container.querySelector(".tally-shown")).toBeNull();
  });

  it("ratio prints label and text as given", () => {
    const { container } = render(<TallyList {...BASE} ratio={{ label: "Flip rate", text: "0.6667" }} />);
    expect(num(container, "tally-ratio")).toBe("0.6667");
    expect(container.textContent).toContain("Flip rate");
  });

  it("numberProblems is clean", () => {
    const { container } = render(<TallyList {...BASE} ratio={{ label: "Rate", text: "0.6667" }} />);
    expect(numberProblems(container)).toEqual([]);
  });

  it("sr-only summary says the counts once", () => {
    const { container } = render(<TallyList {...BASE} ratio={{ label: "Rate", text: "0.6667" }} />);
    expect(container.querySelector(".sr-only").textContent).toBe("Hits: 2 of 3, Rate 0.6667");
    expect(container.querySelector(".tally-counts").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("TallyList: verdict state", () => {
  it("solid and dashed styles come from the verdict, with the word beside", () => {
    const { container } = render(<TallyList {...BASE} />);
    expect(lis(container).map((li) => li.dataset.style)).toEqual(["solid", "dashed", "solid"]);
  });

  it("every item shows its verdict word and a solid or dashed style, not hue alone", () => {
    const { container } = render(<TallyList {...BASE} />);
    for (const li of lis(container)) {
      const item = ITEMS.find((it) => it.text === li.querySelector(".tally-text").textContent);
      expect(li.querySelector(".tally-word").textContent).toBe(V[item.verdict].word);
      expect(["solid", "dashed"]).toContain(li.dataset.style);
      expect(li.dataset.style).toBe(V[item.verdict].style);
      expect(li.closest('[aria-hidden="true"]')).toBeNull();
    }
  });

  it("stylesheet: dashed base, solid override, same border width", () => {
    const base = css.match(/\.tally-item \{[^}]*\}/)?.[0] ?? "";
    const solid = css.match(/\.tally-item\[data-style="solid"\] \{[^}]*\}/)?.[0] ?? "";
    expect(base).toMatch(/border:[^;]*dashed/);
    expect(solid).toMatch(/border-style:\s*solid/);
    expect(solid).not.toMatch(/border-width/);
  });

  it("forced colours keep solid versus dashed", () => {
    const forced = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forced).toMatch(/GrayText/);
    expect(forced).toMatch(/Highlight/);
  });

  it("no colour literals, concept colours or motion", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
    expect(css).not.toMatch(/--c-(?:q|k|v|w)\b/);
    expect(css).not.toMatch(/transition|animation|@keyframes/);
  });
});

describe("TallyList: sample of a larger set", () => {
  const sample = { ...BASE, counts: { hit: 40, total: 100 } };

  it("prints shown, hit and total", () => {
    const { container } = render(<TallyList {...sample} />);
    expect(num(container, "tally-shown")).toBe("3");
    expect(num(container, "tally-total")).toBe("100");
    expect(container.querySelector(".sr-only").textContent).toBe("Hits: 40 of 100, 3 shown");
  });

  it("throws when the hits cannot fit the sample", () => {
    expect(() => render(<TallyList {...BASE} counts={{ hit: 1, total: 100 }} />)).toThrow(/cannot fit 2 solid/);
    expect(() => render(<TallyList {...BASE} counts={{ hit: 100, total: 100 }} />)).toThrow(/cannot fit/);
  });
});

describe("TallyList: bad props throw", () => {
  const bad = (props, re) => expect(() => render(<TallyList {...BASE} {...props} />)).toThrow(re);

  it("label, items, verdicts, counts", () => {
    bad({ label: "" }, /label is required/);
    bad({ label: undefined }, /label is required/);
    bad({ items: [] }, /items must be a non-empty array/);
    bad({ items: [{ text: "x", verdict: "nope" }] }, /not in verdicts/);
    bad({ items: [{ text: "", verdict: "hit" }] }, /text must be/);
    bad({ items: [{ text: "x", verdict: "hit", note: "" }] }, /note must be/);
    bad({ verdicts: { hit: { word: "", style: "solid" } } }, /word must be/);
    bad({ verdicts: { ...V, hit: { word: "match", style: "dotted" } } }, /style must be/);
    bad({ counts: { hit: 3, total: 3 } }, /but 2 items have a solid/);
    bad({ counts: { hit: 2, total: 2 } }, /below the 3 items/);
    bad({ counts: { hit: 4, total: 3 } }, /above counts.total/);
    bad({ counts: { hit: 1.5, total: 3 } }, /whole numbers/);
    bad({ counts: undefined }, /counts must be/);
    bad({ ratio: { label: "x" } }, /ratio must be/);
  });

  it("FigureBoundary shows the message instead of crashing the page", () => {
    const { container } = render(
      <FigureBoundary>
        <TallyList {...BASE} label="" />
      </FigureBoundary>,
    );
    expect(container.textContent).toMatch(/could not be drawn/);
  });
});
