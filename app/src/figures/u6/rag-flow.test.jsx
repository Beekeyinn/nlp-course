// RagFlow (6.2.1, 6.2.2, 6.3.1, 6.3.2 See-it): stage order per lane set, values from props, end state, abstain loop, guards.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ragData } from "../../subjects/u6-shared.js";
import { BLANK_TEXT, numberProblems } from "../../test/figure-numbers.js";
import RagFlow from "./rag-flow.jsx";

const HANDBOOK = {
  question: "How long do I have to request an assessment review?",
  chunks: [
    { id: "C17", text: "Students may request a review within 10 working days of the result being released." },
    { id: "C08", text: "A review request must include the assessment identifier and a written rationale." },
    { id: "C31", text: "Assessment results are released through the student portal after approval." },
    { id: "C04", text: "Parking permits must be renewed annually." },
  ],
  topK: 3,
  chunking: { length: 1000, size: 200, overlap: 50, docs: 300 },
};
const DOCS = {
  question: "How long do I have to request an assessment review?",
  docs: [
    "Students may request a review within 10 working days of the result being released. A review request must include the assessment identifier and a written rationale.",
    "Assessment results are released through the student portal after approval. Parking permits must be renewed annually.",
  ],
  size: 12,
  overlap: 3,
  topK: 2,
};
const NOHIT = { ...HANDBOOK, question: "zebra quartz violin" };

const BOTH_IDS = ["docs", "chunk", "embed", "index", "query", "embed-q", "retrieve", "prompt", "generate", "check"];
const QUERY_IDS = ["query", "embed-q", "retrieve", "prompt", "generate", "check"];
const CLOSED_IDS = ["c-query", "c-generate", "c-check", "r-query", "r-retrieve", "r-prompt", "r-generate", "r-check"];

const SRC = readFileSync(join(__dirname, "rag-flow.jsx"), "utf8");
const CSS = readFileSync(join(__dirname, "rag-flow.css"), "utf8");
const SHARED = readFileSync(join(__dirname, "../../subjects/u6-shared.js"), "utf8");

const view = (raw = HANDBOOK, props = {}) => render(<RagFlow data={ragData(raw)} animate={false} {...props} />);
const boxes = () => [...document.querySelectorAll(".flow-box")];
const currentIds = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
const flowList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
const dataGroup = () => screen.getByRole("group", { name: /data at this step/ });
const cellsOf = (node) => [...document.querySelectorAll(`.flow-box[data-node="${node}"] .flow-cell`)].map((c) => c.textContent);

// Vitest skips CSS imports; inject the shipped rules so pointer-events match the browser.
let styleEl;
beforeAll(() => {
  styleEl = document.createElement("style");
  styleEl.textContent = [join(__dirname, "../figures.css"), join(__dirname, "rag-flow.css")].map((f) => readFileSync(f, "utf8")).join("\n");
  document.head.appendChild(styleEl);
});
afterAll(() => styleEl.remove());

let errSpy;
beforeEach(() => {
  // React logs caught render errors; the throw assertions are the signal.
  errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => errSpy.mockRestore());

describe("ragData", () => {
  it("returns only finite numbers and the contract keys", () => {
    for (const raw of [HANDBOOK, DOCS, NOHIT]) {
      const d = ragData(raw);
      expect(Object.keys(d)).toEqual(expect.arrayContaining(["chunking", "retrieved", "reranked", "prompt", "answer", "grounded", "closed", "abstain"]));
      const nums = JSON.stringify(d, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? "BAD" : v));
      expect(nums).not.toContain("BAD");
    }
  });

  it("chunk windows and counts come from core: 1000 words, size 200, overlap 50 gives 7 windows, stride 150", () => {
    const c = ragData(HANDBOOK).chunking;
    expect(c).toMatchObject({ size: 200, overlap: 50, stride: 150, count: 7, total: 2100, docCount: 300 });
    expect(c.spans[0]).toEqual({ index: 0, start: 0, end: 200 });
    expect(c.spans.at(-1).end).toBe(1000);
  });

  it("prompt total is the sum of its parts", () => {
    const p = ragData(DOCS).prompt;
    expect(p.total).toBe(p.segments.reduce((a, s) => a + s.tokens, 0));
  });

  it("throws on a missing question, no corpus, and docs without a size", () => {
    expect(() => ragData({ chunks: HANDBOOK.chunks })).toThrow(/question/);
    expect(() => ragData({ question: "q" })).toThrow(/docs, corpus or chunks/);
    expect(() => ragData({ question: "q", docs: ["a b c"] })).toThrow(/chunk size/);
  });
});

describe("RagFlow: stage order", () => {
  it("index and query lanes: ten boxes in order, last lit at the end state", () => {
    view();
    expect(boxes().map((b) => b.dataset.node)).toEqual(BOTH_IDS);
  });

  it("query lane alone: six boxes", () => {
    view(HANDBOOK, { lanes: ["query"] });
    expect(boxes().map((b) => b.dataset.node)).toEqual(QUERY_IDS);
    expect(flowList().join("\n")).not.toContain("Index");
  });

  it("index lane alone: four boxes", () => {
    view(HANDBOOK, { lanes: ["index"] });
    expect(boxes().map((b) => b.dataset.node)).toEqual(["docs", "chunk", "embed", "index"]);
  });

  it("closed and rag lanes: three then five boxes, ids prefixed", () => {
    view(HANDBOOK, { lanes: ["closed", "rag"] });
    expect(boxes().map((b) => b.dataset.node)).toEqual(CLOSED_IDS);
  });

  it.each([
    [["index", "query"], 10],
    [["query"], 6],
    [["closed", "rag"], 8],
  ])("aria-current walks one stage per step for %j", (lanes, n) => {
    const { rerender } = view(HANDBOOK, { lanes, step: 0 });
    const all = boxes().map((b) => b.dataset.node);
    for (let s = 0; s < n; s++) {
      rerender(<RagFlow data={ragData(HANDBOOK)} animate={false} lanes={lanes} step={s} />);
      expect(currentIds(), `step ${s}`).toEqual([all[s]]);
    }
  });

  it("steps past the end clamp to the last stage, below zero to the first", () => {
    const { rerender } = view(HANDBOOK, { step: 99 });
    expect(currentIds()).toEqual(["check"]);
    rerender(<RagFlow data={ragData(HANDBOOK)} animate={false} step={-1} />);
    expect(currentIds()).toEqual(["docs"]);
  });

  it("boxes before the step are done, after it idle", () => {
    view(HANDBOOK, { step: 5 });
    boxes().forEach((b, i) => expect(b.dataset.state, `box ${i}`).toBe(i < 5 ? "done" : i === 5 ? "active" : "idle"));
  });

  it("the index box feeds the retrieve box", () => {
    view();
    expect(flowList().some((t) => t.startsWith("Index to Retrieve top 3"))).toBe(true);
  });
});

describe("RagFlow: end state and motion", () => {
  it("animate=false with no step shows the last stage", () => {
    view();
    expect(currentIds()).toEqual(["check"]);
    expect(document.querySelectorAll(".flow-box[data-state='idle']")).toHaveLength(0);
  });

  it("animate=true with no step starts at the first stage and never steps by itself", () => {
    view(HANDBOOK, { animate: true });
    expect(currentIds()).toEqual(["docs"]);
  });

  it("reduced motion with no step shows the end state", () => {
    document.documentElement.dataset.motion = "reduced";
    try {
      view(HANDBOOK, { animate: true });
      expect(currentIds()).toEqual(["check"]);
    } finally {
      delete document.documentElement.dataset.motion;
    }
  });

  it("an explicit step wins over the end state", () => {
    view(HANDBOOK, { step: 2 });
    expect(currentIds()).toEqual(["embed"]);
  });
});

describe("RagFlow: values come from the data", () => {
  it("chunk stage prints the stride arithmetic and one row per window", () => {
    view(HANDBOOK, { step: 1 });
    expect(cellsOf("chunk")).toHaveLength(7 * 3);
    expect(cellsOf("chunk").slice(0, 3)).toEqual(["window 1", "0", "200"]);
    expect(document.querySelector('.flow-box[data-node="chunk"] .flow-sub').textContent).toBe("7 chunks per document");
    expect(flowList().join("\n")).toContain("2100 chunks");
  });

  it("retrieve stage lists each chunk with the score the core computed", () => {
    const d = ragData(HANDBOOK);
    view(HANDBOOK, { step: 6 });
    const cells = cellsOf("retrieve");
    expect(cells).toHaveLength(d.topK * 2);
    d.retrieved.forEach((t, i) => expect(cells.slice(i * 2, i * 2 + 2)).toEqual([t.id, Number(t.score.toFixed(4)).toString()]));
    expect(document.querySelector('.flow-box[data-node="retrieve"] .flow-label').textContent).toBe(`Retrieve top ${d.topK}`);
  });

  it("prompt stage prints a row per part plus the total", () => {
    const d = ragData(HANDBOOK);
    view(HANDBOOK, { step: 7 });
    const cells = cellsOf("prompt");
    expect(cells.slice(-2)).toEqual(["Total", String(d.prompt.total)]);
    expect(cells).toHaveLength((d.prompt.segments.length + 1) * 2);
  });

  it("check stage prints supported by word, never by hue alone", () => {
    const d = ragData(HANDBOOK);
    view(HANDBOOK, { step: 9 });
    const cells = cellsOf("check");
    expect(cells.filter((c) => c === "yes" || c === "no")).toHaveLength(d.grounded.sentences.length);
    expect(document.querySelector('.flow-box[data-node="check"] .flow-sub').textContent).toBe(`${d.grounded.supportedCount} of ${d.grounded.scoredCount} supported`);
  });

  it("the data strip follows the active step", () => {
    const { rerender } = view(HANDBOOK, { step: 6 });
    expect(dataGroup().textContent).toContain("Top 3");
    rerender(<RagFlow data={ragData(HANDBOOK)} animate={false} step={7} />);
    expect(dataGroup().textContent).toContain(String(ragData(HANDBOOK).prompt.total));
  });

  it("a different question changes the printed numbers", () => {
    const a = view(HANDBOOK, { step: 7 });
    const first = cellsOf("prompt").join("|");
    a.unmount();
    view({ ...HANDBOOK, question: "Where do I renew a parking permit?" }, { step: 7 });
    expect(cellsOf("prompt").join("|")).not.toBe(first);
  });

  it("a typed chunk score is ignored: the core recomputes", () => {
    const typed = { ...HANDBOOK, chunks: HANDBOOK.chunks.map((c) => ({ ...c, score: 0.99 })) };
    expect(ragData(typed).retrieved).toEqual(ragData(HANDBOOK).retrieved);
  });
});

describe("RagFlow: abstain loop", () => {
  const lit = () => document.querySelectorAll('path.flow-edge[data-route="loop"][data-active]').length;

  it("the loop edge is always named in the flow list", () => {
    view();
    expect(flowList().some((t) => t.includes("back to Query"))).toBe(true);
  });

  it("answerable question: loop never lights, even at the last step", () => {
    view(HANDBOOK, { step: 9 });
    expect(ragData(HANDBOOK).abstain).toBe(false);
    expect(lit()).toBe(0);
  });

  it("no chunk shares a word with the question: loop lights at the check step and the answer abstains", () => {
    const d = ragData(NOHIT);
    expect(d.abstain).toBe(true);
    view(NOHIT, { step: 9 });
    expect(lit()).toBe(1);
    expect(document.querySelector('.flow-box[data-node="generate"] .flow-sub').textContent).toBe("abstains");
  });
});

describe("RagFlow: closed book against RAG", () => {
  it("closed lane has no retrieve or prompt box; the rag lane has both", () => {
    view(HANDBOOK, { lanes: ["closed", "rag"] });
    const names = boxes().map((b) => b.dataset.node);
    expect(names.filter((n) => n.startsWith("c-"))).toEqual(["c-query", "c-generate", "c-check"]);
    expect(names).toContain("r-retrieve");
    expect(names).toContain("r-prompt");
  });

  it("both lanes run the same check on their own answer", () => {
    const d = ragData(HANDBOOK);
    view(HANDBOOK, { lanes: ["closed", "rag"] });
    expect(document.querySelector('.flow-box[data-node="c-check"] .flow-sub')).toBeTruthy();
    expect(document.querySelector('.flow-box[data-node="r-check"] .flow-label').textContent).toBe("Cite and check");
    expect(document.querySelector('.flow-box[data-node="c-check"] .flow-label').textContent).toBe("Check against the corpus");
    expect(d.closed.grounded.sentences.length).toBeGreaterThan(0);
  });

  it("lane frames name each lane in words", () => {
    view(HANDBOOK, { lanes: ["closed", "rag"] });
    const text = [...document.querySelectorAll(".flow-group-badge")].map((e) => e.textContent);
    expect(text).toEqual(["Closed book (no retrieval)", "RAG (retrieve first)"]);
  });
});

describe("RagFlow: text, names and accessibility", () => {
  it.each([HANDBOOK, DOCS, NOHIT])("every step of every lane set prints clean numbers", (raw) => {
    for (const lanes of [["index", "query"], ["query"], ["closed", "rag"]]) {
      const n = lanes.join() === "closed,rag" ? 8 : lanes.length === 2 ? 10 : 6;
      for (let s = 0; s < n; s++) {
        const { container, unmount } = view(raw, { lanes, step: s });
        expect(numberProblems(container), `${lanes} step ${s}`).toEqual([]);
        expect(container.textContent).not.toMatch(BLANK_TEXT);
        unmount();
      }
    }
  });

  it("an sr-only summary carries the totals", () => {
    const d = ragData(HANDBOOK);
    const { container } = view();
    const sr = [...container.querySelectorAll("p.sr-only")].map((p) => p.textContent).join(" ");
    expect(sr).toContain(`${d.chunking.total} chunks stored`);
    expect(sr).toContain(`prompt of ${d.prompt.total} tokens`);
    expect(sr).toContain(`${d.grounded.supportedCount} of ${d.grounded.scoredCount} answer sentences supported`);
  });

  it("the diagram is a named group and the data strip is a named group", () => {
    view();
    expect(screen.getByRole("group", { name: "RAG pipeline" })).toBeInTheDocument();
    expect(dataGroup()).toBeInTheDocument();
  });

  it("a label prop renames both groups", () => {
    view(HANDBOOK, { label: "Handbook question" });
    expect(screen.getByRole("group", { name: "Handbook question" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Handbook question: data at this step" })).toBeInTheDocument();
  });

  const MONEY = { ...HANDBOOK, question: "What is the review fee per request?", chunks: [{ id: "C1", text: "The review fee is $5 per request." }, ...HANDBOOK.chunks.slice(1)] };

  it("a dollar sign in chunk text does not throw", () => {
    expect(() => view(MONEY, { step: 7 })).not.toThrow();
  });

  it("the answer's dollar prints once in the dialog (escaped for maths) and plain in the box and data strip", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const d = ragData(MONEY);
    expect(d.answer.text).toContain("$5");
    view(MONEY, { step: 8 });
    expect(document.querySelector('.flow-box[data-node="generate"]').textContent).not.toContain("\\");
    expect(dataGroup().textContent).toContain("$5");
    expect(dataGroup().textContent).not.toContain("\\$");
    await user.click(screen.getByRole("button", { name: /Generate/ }));
    const dialog = screen.getByRole("dialog", { name: "Generate" });
    expect(dialog.textContent).toContain("$5");
    expect(dialog.textContent).not.toContain("\\$");
    await user.keyboard("{Escape}");
  });

  it("the question's dollar is escaped in the dialog only", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    view({ ...MONEY, question: "Is the review fee $5 per request?" }, { step: 4 });
    expect(document.querySelector('.flow-box[data-node="query"]').textContent).not.toContain("\\");
    await user.click(screen.getByRole("button", { name: /Query/ }));
    expect(screen.getByRole("dialog", { name: "Query" }).textContent).toContain("$5");
    await user.keyboard("{Escape}");
  });

  it("check dialog opens with the live threshold, not a definition", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const d = ragData(HANDBOOK);
    view(HANDBOOK, { step: 9 });
    await user.click(screen.getByRole("button", { name: /Cite and check/ }));
    const t = screen.getByRole("dialog", { name: "Cite and check" }).textContent;
    expect(t).toContain(`Threshold: ${d.grounded.threshold}`);
    expect(t).not.toMatch(/share of a sentence/);
    await user.keyboard("{Escape}");
  });
});

describe("RagFlow: sr-only summary per lane set", () => {
  const sr = (raw, lanes) => {
    const { container, unmount } = view(raw, { lanes });
    const t = [...container.querySelectorAll("p.sr-only")].map((p) => p.textContent).join(" ");
    unmount();
    return t;
  };

  it("index lane: index figures only", () => {
    const t = sr(HANDBOOK, ["index"]);
    expect(t).toContain("2100 chunks stored");
    expect(t).not.toMatch(/prompt|retrieved|supported|abstain/);
  });

  it("query lane: no chunks stored (no index lane), has retrieval, prompt and support", () => {
    const d = ragData(HANDBOOK);
    const t = sr(HANDBOOK, ["query"]);
    expect(t).not.toMatch(/stored/);
    expect(t).toContain(`top ${d.topK} retrieved`);
    expect(t).toContain(`${d.grounded.supportedCount} of ${d.grounded.scoredCount} answer sentences supported`);
  });

  it("closed and rag lanes: both results", () => {
    const d = ragData(HANDBOOK);
    const t = sr(HANDBOOK, ["closed", "rag"]);
    expect(t).toContain(`${d.closed.grounded.supportedCount} of ${d.closed.grounded.scoredCount} the closed-book answer sentences supported`);
    expect(t).toContain(`${d.grounded.supportedCount} of ${d.grounded.scoredCount} the RAG answer sentences supported`);
  });

  it.each([[["index", "query"]], [["query"]], [["closed", "rag"]]])("abstain says so and never prints 0 of 0 for %j", (lanes) => {
    const t = sr(NOHIT, lanes);
    expect(t).toMatch(/abstain/);
    expect(t).not.toMatch(/\b0 of 0\b/);
    expect(t).not.toMatch(/undefined|NaN/);
  });
});

describe("RagFlow: chunk counts per document", () => {
  it("ragData gives each document its own count", () => {
    const c = ragData(DOCS).chunking;
    expect(c.perDoc.map((p) => p.id)).toEqual(["D1", "D2"]);
    expect(c.perDoc.reduce((a, p) => a + p.count, 0)).toBe(c.total);
    expect(c.perDoc[0].count).not.toBe(c.perDoc[1].count);
  });

  it("documents of different length: no 'per document' claim, per-document lines and the true total", () => {
    const c = ragData(DOCS).chunking;
    view(DOCS, { step: 1 });
    expect(document.querySelector('.flow-box[data-node="chunk"] .flow-sub').textContent).toBe(`${c.total} chunks in all`);
    expect(flowList().join("\n")).not.toContain("chunks per document");
  });

  it("no-spans fallback grid has two columns to match its header, no invented 0", () => {
    const noSizes = { ...HANDBOOK, chunking: undefined };
    view(noSizes, { step: 1 });
    const cells = cellsOf("chunk");
    expect(cells).toHaveLength(HANDBOOK.chunks.length * 2);
    expect(cells[0]).toBe("C17");
    expect(Number(cells[1])).toBeGreaterThan(0);
    expect(cells.filter((x) => x === "0")).toHaveLength(0);
  });
});

describe("RagFlow: guards", () => {
  it("throws on a bad lane list", () => {
    expect(() => render(<RagFlow data={ragData(HANDBOOK)} lanes={["rag"]} />)).toThrow(/lanes must be/);
    expect(() => render(<RagFlow data={ragData(HANDBOOK)} lanes={["closed", "query"]} />)).toThrow(/lanes must be/);
  });

  it("throws when data did not come from ragData", () => {
    expect(() => render(<RagFlow data={{}} />)).toThrow(/ragData/);
  });
});

describe("RagFlow: source guards", () => {
  it("no colour literal and no concept colour token in the new files", () => {
    for (const [name, text] of [["rag-flow.jsx", SRC], ["rag-flow.css", CSS], ["u6-shared.js", SHARED]]) {
      expect(text, name).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgba?\(|hsla?\(/);
      expect(text, name).not.toMatch(/--c-(q|k|v|w)\b/);
    }
  });

  it("css uses var() tokens only for spacing", () => {
    expect(CSS).toMatch(/var\(--sp-3\)/);
    expect(CSS).not.toMatch(/\d+px/);
  });
});
