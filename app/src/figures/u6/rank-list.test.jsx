// RankList: real table, printed words, cut at K, show columns, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dcgTerms } from "../../../../js/core/rag.js";
import { numberProblems } from "../../test/figure-numbers.js";
import RankList from "./rank-list.jsx";

const css = readFileSync(join(__dirname, "rank-list.css"), "utf8");
const rels = [3, 2, 0, 1, 0];
// Rows as bind would build them: terms exist for the first K only.
const build = (K) => {
  const t = dcgTerms(rels, K);
  return rels.map((rel, i) => ({ id: `D${i + 1}`, score: 0.9 - i * 0.1, rel, ...(t[i] ?? {}) }));
};
const body = (c) => [...c.querySelectorAll("tbody tr:not(.rlist-cut)")];
const cells = (tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent.trim());
const ALL = ["gain", "discount", "term"];

describe("RankList: semantics", () => {
  it("real table named by its caption, th scope col and row", () => {
    const { container } = render(<RankList rows={build(3)} K={3} label="Search results" />);
    const t = screen.getByRole("table", { name: "Search results" });
    expect(t.firstElementChild.tagName).toBe("CAPTION");
    const cols = [...container.querySelectorAll("thead th")];
    expect(cols.map((th) => th.textContent)).toEqual(["Rank", "Result", "Score", "Relevance", "Position"]);
    for (const th of cols) expect(th).toHaveAttribute("scope", "col");
    const rowTh = [...container.querySelectorAll("tbody th")];
    expect(rowTh.map((th) => th.textContent)).toEqual(["1", "2", "3", "4", "5"]);
    for (const th of rowTh) expect(th).toHaveAttribute("scope", "row");
  });

  it("default label, and sr-only wording of the cut", () => {
    const { container } = render(<RankList rows={build(3)} K={3} />);
    expect(container.querySelector("caption").textContent).toBe("Ranked results");
    expect(container.querySelector(".sr-only").textContent).toBe("5 results. Top K is the first 3; the other 2 are not counted.");
  });
});

describe("RankList: printed values match props", () => {
  it("prints id, score and relevance per row in rank order", () => {
    const { container } = render(<RankList rows={build(3)} K={3} />);
    expect(body(container).map(cells).map((c) => c.slice(0, 3))).toEqual([
      ["D1", "0.9000", "3"],
      ["D2", "0.8000", "2"],
      ["D3", "0.7000", "0"],
      ["D4", "0.6000", "1"],
      ["D5", "0.5000", "0"],
    ]);
  });

  it("show columns print gain, discount, term from dcgTerms", () => {
    const rows = build(3);
    const { container } = render(<RankList rows={rows} K={3} show={ALL} />);
    expect([...container.querySelectorAll("thead th")].slice(5).map((th) => th.textContent)).toEqual(["Gain", "Discount", "Term"]);
    const first = cells(body(container)[0]);
    expect(first.slice(4)).toEqual(["7", "1", "7"]);
    const second = cells(body(container)[1]);
    expect(second[4]).toBe("3");
    expect(second[5]).toBe("1.5850");
    expect(second[6]).toBe("1.8928");
  });

  it("without show there are no DCG columns", () => {
    const { container } = render(<RankList rows={build(3)} K={3} />);
    expect(container.querySelectorAll("thead th")).toHaveLength(5);
    expect(container.querySelector(".rlist-gain")).toBeNull();
  });

  it("show order decides column order; a single column works", () => {
    const { container } = render(<RankList rows={build(3)} K={3} show={["term", "gain"]} />);
    expect([...container.querySelectorAll("thead th")].slice(5).map((th) => th.textContent)).toEqual(["Term", "Gain"]);
    expect(cells(body(container)[0]).slice(4)).toEqual(["7", "7"]);
  });

  it("numberProblems is clean", () => {
    const { container } = render(<RankList rows={build(3)} K={3} show={ALL} />);
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("RankList: cut at K", () => {
  it.each([[1], [3], [5]])("K=%i: one cut row after row K with the words", (K) => {
    const { container } = render(<RankList rows={build(K)} K={K} />);
    const cuts = container.querySelectorAll("tr.rlist-cut");
    expect(cuts).toHaveLength(1);
    expect(cuts[0].textContent).toBe("top K ends here");
    expect(cuts[0].previousElementSibling).toBe(container.querySelectorAll("tbody tr")[K - 1]);
    expect(cuts[0].querySelector("td")).toHaveAttribute("colspan", "5");
  });

  it("every row says in top K or beyond K, matching the cut", () => {
    const { container } = render(<RankList rows={build(2)} K={2} />);
    expect(body(container).map((tr) => cells(tr)[3])).toEqual(["in top K", "in top K", "beyond K", "beyond K", "beyond K"]);
    expect(container.querySelectorAll("tr[data-in-k]")).toHaveLength(2);
    expect(container.querySelectorAll("tr[data-beyond]")).toHaveLength(3);
  });

  it("rows beyond K print not counted in each show column, never an empty cell", () => {
    const { container } = render(<RankList rows={build(2)} K={2} show={ALL} />);
    for (const tr of body(container).slice(2)) expect(cells(tr).slice(4)).toEqual(["not counted", "not counted", "not counted"]);
    for (const td of container.querySelectorAll("tbody td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("cut row spans all columns when show adds columns", () => {
    const { container } = render(<RankList rows={build(3)} K={3} show={ALL} />);
    expect(container.querySelector(".rlist-cut td")).toHaveAttribute("colspan", "8");
  });

  it("cut is drawn by border and text, not only colour", () => {
    expect(css).toMatch(/\.rlist-cut td\s*\{[^}]*dashed/);
    expect(css).not.toMatch(/\.rlist-cut-text\s*\{[^}]*display:\s*none/);
  });
});

describe("RankList: bad props throw", () => {
  const bad = (props) => () => render(<RankList rows={build(3)} K={3} {...props} />);
  it("rows empty or not an array", () => {
    expect(bad({ rows: [] })).toThrow(/non-empty/);
    expect(bad({ rows: null })).toThrow(/non-empty/);
  });
  it.each([[0], [6], [1.5], [undefined]])("K=%s", (K) => {
    expect(bad({ K })).toThrow(/K must be/);
  });
  it("show that is not an array throws the RankList message, not a TypeError on join", () => {
    for (const show of ["gain", 5, {}, null]) expect(bad({ show })).toThrow(/RankList: show must be an array/);
  });

  it("unknown show entry", () => {
    expect(bad({ show: ["dcg"] })).toThrow(/gain, discount or term/);
  });
  it("non-finite score or rel", () => {
    expect(bad({ rows: [{ id: "a", score: NaN, rel: 1 }], K: 1 })).toThrow(/score/);
    expect(bad({ rows: [{ id: "a", score: 1, rel: "x" }], K: 1 })).toThrow(/rel/);
  });
  it("missing id", () => {
    expect(bad({ rows: [{ score: 1, rel: 1 }], K: 1 })).toThrow(/id is missing/);
  });
  it("requested show value missing inside K, but fine beyond K", () => {
    const rows = [{ id: "a", score: 1, rel: 1 }];
    expect(bad({ rows, K: 1, show: ["gain"] })).toThrow(/gain must be/);
    const mixed = [{ id: "a", score: 1, rel: 1, gain: 1 }, { id: "b", score: 0.5, rel: 0 }];
    expect(() => render(<RankList rows={mixed} K={1} show={["gain"]} />)).not.toThrow();
  });
});

describe("RankList: tokens only", () => {
  it("no colour literals, no motion, no concept colours", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgba?\(|hsla?\(/);
    expect(css).not.toMatch(/--c-q|--c-k|--c-v|--c-w/);
    expect(css).not.toMatch(/transition|animation/);
  });
  it("rank column is sticky for sideways scroll", () => {
    expect(css).toMatch(/\.rlist tbody th\s*\{[^}]*position:\s*sticky/);
    expect(css).toMatch(/\.rlist thead th:first-child/);
  });
  it("every var() used exists in tokens.css", () => {
    const tokens = readFileSync(join(__dirname, "../../styles/tokens.css"), "utf8");
    for (const [, name] of css.matchAll(/var\((--[a-z0-9-]+)/g)) expect(tokens, name).toContain(`${name}:`);
  });
});
