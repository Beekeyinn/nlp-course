// TokenMatch: printed counts and ratios from props, match word and dashed/solid state, bigrams, sr-only totals, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { numberProblems } from "../../test/figure-numbers.js";
import TokenMatch from "./token-match.jsx";

const css = readFileSync(join(__dirname, "token-match.css"), "utf8");

// Repeated "the" in the gold row: one pair matches the first, the second stays unmatched.
const TOP = { role: "prediction", tokens: ["the", "cat", "sat", "on", "mat"] };
const BOT = { role: "gold", tokens: ["the", "cat", "is", "on", "the", "mat"] };
const MATCHES = [[0, 0], [1, 1], [3, 3], [4, 5]];
const COUNTS = { matched: 4, top: 5, bottom: 6 };
const RATIOS = [
  { label: "Precision", value: "4/5" },
  { label: "Recall", value: 0.5 },
  { label: "F1", value: 0.6667 },
  { label: "Whole", value: 1 },
];
const BASE = { rows: [TOP, BOT], matches: MATCHES, counts: COUNTS, ratios: RATIOS };

const chips = (c, where) => [...c.querySelectorAll(`[data-row="${where}"] .tmatch-tok`)];
const chipText = (li) => li.querySelector(".tmatch-text").textContent;
const tagText = (li) => li.querySelector(".tmatch-tag").textContent;
const total = (c, where) => c.querySelector(`[data-row="${where}"] .tmatch-role-total`).textContent;
const countOf = (c, label) => {
  const div = [...c.querySelectorAll(".tmatch-counts > div")].find((d) => d.querySelector("dt").textContent === label);
  if (!div) throw new Error(`no counts entry "${label}"`);
  return div.querySelector("dd").textContent;
};

describe("TokenMatch: printed counts and ratios", () => {
  it("matches and both row totals print the counts prop; matchLabel renames the first entry", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    expect(countOf(container, "Matches")).toBe("4");
    const named = render(<TokenMatch {...BASE} matchLabel="Clipped matches" />);
    expect(countOf(named.container, "Clipped matches")).toBe("4");
    named.unmount();
    expect(countOf(container, "prediction total")).toBe("5");
    expect(countOf(container, "gold total")).toBe("6");
    expect(total(container, "top")).toBe("5 tokens");
    expect(total(container, "bottom")).toBe("6 tokens");
  });

  it("ratios print as given: strings verbatim, whole numbers plain, others at 4 dp", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    expect(countOf(container, "Precision")).toBe("4/5");
    expect(countOf(container, "Recall")).toBe("0.5000");
    expect(countOf(container, "F1")).toBe("0.6667");
    expect(countOf(container, "Whole")).toBe("1");
  });

  it("no ratios: the strip holds only the three counts", () => {
    const { container } = render(<TokenMatch rows={[TOP, BOT]} matches={MATCHES} counts={COUNTS} />);
    expect(container.querySelectorAll(".tmatch-counts > div")).toHaveLength(3);
  });

  it("numberProblems clean with ratios", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    expect(numberProblems(container)).toEqual([]);
  });

  it("numberProblems clean with no matches and with every token matched", () => {
    const none = render(<TokenMatch rows={[TOP, BOT]} matches={[]} counts={{ matched: 0, top: 5, bottom: 6 }} />);
    expect(numberProblems(none.container)).toEqual([]);
    expect(countOf(none.container, "Matches")).toBe("0");
    none.unmount();
    const all = render(<TokenMatch rows={[TOP, BOT]} matches={[[0, 0], [1, 1], [2, 2], [3, 3], [4, 5]]} counts={{ matched: 5, top: 5, bottom: 6 }} />);
    expect(numberProblems(all.container)).toEqual([]);
  });
});

describe("TokenMatch: matched and unmatched chips", () => {
  it("one chip per token in each row, in order", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    expect(chips(container, "top").map(chipText)).toEqual(TOP.tokens);
    expect(chips(container, "bottom").map(chipText)).toEqual(BOT.tokens);
  });

  it("matched chips carry the word match and their pair number; unmatched carry no match", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    const top = chips(container, "top");
    expect(top.map((li) => li.dataset.state)).toEqual(["match", "match", "none", "match", "match"]);
    expect(tagText(top[0])).toBe("match 1");
    expect(tagText(top[1])).toBe("match 2");
    expect(tagText(top[2])).toBe("no match");
    expect(tagText(top[3])).toBe("match 3");
    expect(tagText(top[4])).toBe("match 4");
    const bot = chips(container, "bottom");
    expect(bot.map((li) => li.dataset.state)).toEqual(["match", "match", "none", "match", "none", "match"]);
    expect(tagText(bot[5])).toBe("match 4");
  });

  it("the repeated word is told apart by its state, not by its text", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    const bot = chips(container, "bottom");
    expect(chipText(bot[0])).toBe("the");
    expect(chipText(bot[4])).toBe("the");
    expect(tagText(bot[0])).toBe("match 1");
    expect(tagText(bot[4])).toBe("no match");
  });

  it("unmatched and matched differ in the words and the border style in the CSS, not in hue", () => {
    // jsdom has no layout: check the stylesheet rules that carry the state.
    const base = css.match(/\.tmatch-tok \{[^}]*\}/)?.[0] ?? "";
    const matched = css.match(/\.tmatch-tok\[data-state="match"\] \{[^}]*\}/)?.[0] ?? "";
    expect(base).toMatch(/border:[^;]*dashed/);
    expect(matched).toMatch(/border-style:\s*solid/);
    expect(matched).not.toMatch(/border-width/);
    expect(base).not.toMatch(/border-width/);
  });

  it("forced colours keep solid versus dashed through system colours", () => {
    const forced = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forced).toMatch(/\.tmatch-tok \{ border-color: GrayText; \}/);
    expect(forced).toMatch(/data-state="match"\] \{ border-color: Highlight; \}/);
  });

  it("no colour literals and no concept colours in the stylesheet", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
    expect(css).not.toMatch(/--c-(?:q|k|v|w)\b/);
  });

  it("no motion in the stylesheet", () => {
    expect(css).not.toMatch(/transition|animation|@keyframes/);
  });
});

describe("TokenMatch: bigrams (n = 2)", () => {
  const TOP2 = { role: "candidate", tokens: [["the", "cat"], ["cat", "sat"], ["sat", "on"]] };
  const REF2 = { role: "reference", tokens: [["the", "cat"], ["cat", "is"]] };
  const N2 = { rows: [TOP2, REF2], matches: [[0, 0]], counts: { matched: 1, top: 3, bottom: 2 }, n: 2 };

  it("joins bigram arrays with a space and prints them as chips", () => {
    const { container } = render(<TokenMatch {...N2} />);
    expect(chips(container, "top").map(chipText)).toEqual(["the cat", "cat sat", "sat on"]);
    expect(chips(container, "bottom").map(chipText)).toEqual(["the cat", "cat is"]);
    expect(tagText(chips(container, "top")[0])).toBe("match 1");
    expect(tagText(chips(container, "top")[1])).toBe("no match");
  });

  it("totals use the unit bigram, singular at 1", () => {
    const { container } = render(<TokenMatch {...N2} />);
    expect(total(container, "top")).toBe("3 bigrams");
    expect(total(container, "bottom")).toBe("2 bigrams");
    const one = render(<TokenMatch rows={[{ role: "a", tokens: [["x", "y"]] }, { role: "b", tokens: [["x", "y"]] }]} matches={[[0, 0]]} counts={{ matched: 1, top: 1, bottom: 1 }} n={2} />);
    expect(total(one.container, "top")).toBe("1 bigram");
  });

  it("numberProblems clean for bigrams", () => {
    const { container } = render(<TokenMatch {...N2} />);
    expect(numberProblems(container)).toEqual([]);
  });

  it("plain string bigrams also render as given", () => {
    const { container } = render(<TokenMatch rows={[{ role: "a", tokens: ["the cat"] }, { role: "b", tokens: ["the cat"] }]} matches={[[0, 0]]} counts={{ matched: 1, top: 1, bottom: 1 }} n={2} />);
    expect(chipText(chips(container, "top")[0])).toBe("the cat");
  });
});

describe("TokenMatch: sr-only list totals", () => {
  it("each row is a real list named by its heading, with the matched count spoken", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(2);
    const topHead = container.querySelector('[data-row="top"] .tmatch-role');
    expect(topHead.querySelector(".sr-only").textContent).toBe(", 4 matched");
    const topList = within(container.querySelector('[data-row="top"]')).getByRole("list");
    expect(topList.getAttribute("aria-labelledby")).toBe(topHead.id);
    const bottomHead = container.querySelector('[data-row="bottom"] .tmatch-role');
    expect(bottomHead.querySelector(".sr-only").textContent).toBe(", 4 matched");
  });

  it("the list name reads role, total, then matched count", () => {
    render(<TokenMatch {...BASE} />);
    expect(screen.getByRole("list", { name: /prediction\s*5 tokens\s*,\s*4 matched/ })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: /gold\s*6 tokens\s*,\s*4 matched/ })).toBeInTheDocument();
  });

  it("the sr-only matched count matches the drawn matched chips", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    for (const where of ["top", "bottom"]) {
      const srText = container.querySelector(`[data-row="${where}"] .sr-only`).textContent;
      const drawn = chips(container, where).filter((li) => li.dataset.state === "match").length;
      expect(srText).toBe(`, ${drawn} matched`);
    }
  });
});

describe("TokenMatch: empty row and list semantics", () => {
  it("an empty row renders the words no tokens and a 0 total, with no list", () => {
    const { container } = render(<TokenMatch rows={[{ role: "prediction", tokens: [] }, BOT]} matches={[]} counts={{ matched: 0, top: 0, bottom: 6 }} />);
    expect(container.querySelector('[data-row="top"] .tmatch-empty').textContent).toBe("no tokens");
    expect(container.querySelector('[data-row="top"] ul')).toBeNull();
    expect(total(container, "top")).toBe("0 tokens");
    expect(countOf(container, "prediction total")).toBe("0");
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(numberProblems(container)).toEqual([]);
  });

  it("the list keeps an explicit list role for Safari", () => {
    const { container } = render(<TokenMatch {...BASE} />);
    for (const ul of container.querySelectorAll("ul")) expect(ul.getAttribute("role")).toBe("list");
  });
});

describe("TokenMatch: bad props throw into the figure boundary", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["one row only", { rows: [TOP] }, /exactly two rows/],
    ["row without role", { rows: [{ tokens: TOP.tokens }, BOT] }, /rows\[0\]\.role must be a non-empty string/],
    ["row tokens not an array", { rows: [{ role: "p", tokens: "the cat" }, BOT] }, /rows\[0\]\.tokens must be an array/],
    ["n is a prototype key", { n: "constructor" }, /n must be 1, 2, 3 or 4/],
    ["empty token string", { rows: [{ role: "p", tokens: ["the", ""] }, BOT], counts: { matched: 4, top: 2, bottom: 6 }, matches: [[0, 0]] }, /rows\[0\]\.tokens\[1\] must be a non-empty string/],
    ["matched count too high", { counts: { matched: 5, top: 5, bottom: 6 } }, /counts\.matched is 5, matches has 4 pairs/],
    ["matched count too low", { counts: { matched: 3, top: 5, bottom: 6 } }, /counts\.matched is 3, matches has 4 pairs/],
    ["top total mismatch", { counts: { matched: 4, top: 4, bottom: 6 } }, /counts\.top is 4, prediction has 5 tokens/],
    ["bottom total mismatch", { counts: { matched: 4, top: 5, bottom: 5 } }, /counts\.bottom is 5, gold has 6 tokens/],
    ["negative count", { counts: { matched: -1, top: 5, bottom: 6 } }, /counts\.matched must be a whole number of 0 or more/],
    ["fractional count", { counts: { matched: 4, top: 5.5, bottom: 6 } }, /counts\.top must be a whole number/],
    ["counts missing", { counts: null }, /counts must be an object/],
    ["top token matched twice", { matches: [[0, 0], [0, 1]], counts: { matched: 2, top: 5, bottom: 6 } }, /prediction token 0 is matched twice/],
    ["bottom token matched twice", { matches: [[0, 0], [1, 0]], counts: { matched: 2, top: 5, bottom: 6 } }, /gold token 0 is matched twice/],
    ["pair index past the row", { matches: [[9, 0]], counts: { matched: 1, top: 5, bottom: 6 } }, /matches\[0\]\[0\] must be 0 to 4, got 9/],
    ["pair index on bottom past the row", { matches: [[0, 6]], counts: { matched: 1, top: 5, bottom: 6 } }, /matches\[0\]\[1\] must be 0 to 5, got 6/],
    ["pair not a two-item array", { matches: [[0]], counts: { matched: 1, top: 5, bottom: 6 } }, /matches\[0\] must be a pair/],
    ["matches not an array", { matches: null }, /matches must be an array/],
    ["n not supported", { n: 5 }, /n must be 1, 2, 3 or 4, got 5/],
    ["n fractional", { n: 1.5 }, /n must be 1, 2, 3 or 4/],
    ["ratio value NaN", { ratios: [{ label: "F1", value: NaN }] }, /ratios\[0\]\.value must be a finite number/],
    ["ratio without label", { ratios: [{ value: 0.5 }] }, /ratios\[0\]\.label must be a non-empty string/],
  ])("%s", (_, override, msg) => {
    expect(() => render(<TokenMatch {...BASE} {...override} />)).toThrow(msg);
  });

  it("a bad prop shows the figure error with the retry control, not a blank page", () => {
    render(
      <FigureBoundary label="Overlap">
        <TokenMatch {...BASE} counts={{ matched: 9, top: 5, bottom: 6 }} />
      </FigureBoundary>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("The figure could not be drawn.");
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });
});
