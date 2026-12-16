// 6.2.2: bind, content, exam, R38 guard. Pattern: u4-2-1.test.js.
// Mutations killed (/tmp copy): M1 answer index; M2 Remember moved; M3 "1 mark:" count; M4 earn tail; M5 stride; M6 option order; M7 table cell.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u6/text/u6-2-2.js";
import { chunkCount } from "../../../js/core/rag.js";
import { SLIDE_REF, EXAM_REF, RAW_TEX } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject, validateCompute } from "../../../tests/content/validate.js";
import { bind } from "./u6-2-2.js";
import { texts, rawLeaves, symbolCount } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

const bound = bind(subject);
const { values, compute } = bound;
const { f: _f, m: _m, ...raw } = values;
const INPUT = compute.input;
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: INPUT } : values);

// Closed forms, written here and not read from js/core.
const chunksClosed = (L, s, o) => {
  const stride = s - o;
  return 1 + Math.ceil((L - s) / stride);
};

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before formatting; f and m are display strings and are skipped", () => {
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("chunk counts match the closed form: 1000/200/50 gives 7, 1000/200/100 gives 9, 1200/300/50 gives 5, 950/300/100 gives 5", () => {
    expect(values.count).toBe(chunksClosed(1000, 200, 50));
    expect(values.count).toBe(7);
    expect(values.countAlt).toBe(chunksClosed(1000, 200, 100));
    expect(values.countAlt).toBe(9);
    expect(values.alt.count).toBe(chunksClosed(1200, 300, 50));
    expect(values.alt.count).toBe(5);
    expect(values.design.count).toBe(chunksClosed(950, 300, 100));
    expect(values.design.count).toBe(5);
    // Core and closed form agree on every call the page makes.
    expect(chunkCount(1000, 200, 50)).toBe(values.count);
    expect(chunkCount(950, 300, 100)).toBe(values.design.count);
  });

  it("stride, ratio, total and the last window follow the closed form", () => {
    expect(values.stride).toBe(150);
    expect(values.stride).toBe(200 - 50);
    expect(values.ratio).toBeCloseTo(800 / 150, 12);
    expect(values.total).toBe(300 * 7);
    expect(values.lastStart).toBe(900);
    expect(values.lastWords).toBe(100);
    expect(values.sizePlusOverlap).toBe(250);
    expect(values.strideAlt).toBe(100);
  });

  it("the worked context budget: 3 whole chunks fit, 826 used including the reserve, 174 spare", () => {
    const room = 1000 - 15 - 11 - 200;
    expect(values.bud.room).toBe(room);
    expect(values.bud.fit).toBe(Math.floor(room / 200));
    expect(values.bud.fit).toBe(3);
    expect(values.bud.used).toBe(15 + 11 + 3 * 200 + 200);
    expect(values.bud.spare).toBe(1000 - values.bud.used);
  });

  it("the tf-idf toy scores printed in the text: C08 0.3263, C17 0.1822, C31 0.1051, C04 0.0000 (order by score)", () => {
    expect(values.all.map((t) => t.id)).toEqual(["C08", "C17", "C31", "C04"]);
    expect(values.f.all.map((t) => t.score)).toEqual(["0.3263", "0.1822", "0.1051", "0.0000"]);
    expect(values.all[3].score).toBe(0);
  });

  it("rerank is half the score plus half the coverage, and coverage is the share of question words found", () => {
    for (const x of values.reranked) {
      expect(x.rerankScore).toBeCloseTo(0.5 * x.score + 0.5 * x.coverage, 12);
    }
    expect(values.reranked.map((x) => x.id)).toEqual(["C08", "C17", "C31"]);
    expect(values.reranked.map((x) => x.coverage)).toEqual([0.75, 0.5, 0.25]);
  });

  it("the Intuition top-k prompts: k = 1 to 4 carry 39, 54, 65 and 72 tokens; only k = 3 fits the toy window of 70", () => {
    expect(values.byK.map((p) => p.total)).toEqual([39, 54, 65, 72]);
    const room = values.toy.window - values.toy.reserve;
    expect(room).toBe(70);
    expect(values.byK[2].total <= room).toBe(true);
    expect(values.byK[3].total > room).toBe(true);
  });

  it("the prompt segments add to the total, and the rule and question carry the toy token counts", () => {
    const segs = values.rag.prompt.segments;
    expect(segs.reduce((n, s) => n + s.tokens, 0)).toBe(values.rag.prompt.total);
    expect(values.rag.prompt.total).toBe(65);
    expect(segs[0].tokens).toBe(15);
    expect(segs.at(-1).tokens).toBe(11);
  });

  it("the answer cites the two supported chunks and the grounding check passes both sentences at 0.6000", () => {
    expect(values.rag.answer.cites).toEqual(["C08", "C17"]);
    expect(values.rag.answer.abstain).toBe(false);
    expect(values.rag.grounded.threshold).toBe(0.6);
    expect(values.rag.grounded.supportedCount).toBe(2);
    expect(values.rag.grounded.scoredCount).toBe(2);
  });

  it("the closed-book answer is not supported by any chunk (0 of 1 supported, best support 0.4444)", () => {
    expect(values.rag.closed.grounded.supportedCount).toBe(0);
    expect(values.rag.closed.grounded.scoredCount).toBe(1);
    expect(values.rag.closed.grounded.sentences[0].support).toBeCloseTo(4 / 9, 9);
  });

  it("exam design problem: 5 chunks per document, 2500 in all, 2500 vs 2000 without overlap, fit 7, prompt 1650, free 850", () => {
    const d = values.design;
    expect(d.stride).toBe(200);
    expect(d.count).toBe(5);
    expect(d.total).toBe(2500);
    expect(d.totalNoOverlap).toBe(2000);
    expect(d.room).toBe(3000 - 100 - 50 - 500);
    expect(d.fit).toBe(Math.floor(d.room / 300));
    expect(d.fit).toBe(7);
    expect(d.used).toBe(100 + 5 * 300 + 50);
    expect(d.budget).toBe(2500);
    expect(d.free).toBe(850);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-dp strings for the worked numbers; every f leaf matches the 4-dp pattern", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    const numeric = strings.filter((s) => /^-?\d/.test(s)); // the question and answer text are strings too
    expect(numeric.length).toBeGreaterThan(20);
    for (const s of numeric) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
    expect(values.f.ratio).toBe("5.3333");
  });

  it("values.m keeps the typed strings for the context budget and the matrices are absent (this page is RAG, not attention)", () => {
    expect(values.m.w).toBe("0.5");
    expect(JSON.stringify(values.m)).not.toMatch(/undefined|NaN/);
  });

  it("compute input is the alternative document, and the four options are distinct finite numbers", () => {
    expect(compute.input).toEqual({ words: 1200, size: 300, overlap: 50 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
  });

  it("the compute options are 4, 6, 24 and 5: the wrong slips then the right count", () => {
    expect(compute.options).toEqual([4, 6, 24, 5]);
    expect(compute.optionKeys).toEqual(["lengthOverSize", "overlapTwice", "lengthOverOverlap", "right"]);
  });

  it("the correct compute option (5) appears once, at index 3 = check[4].answer", () => {
    const q = subject.check[4];
    expect(q.answer).toBe(3);
    expect(compute.options.filter((n) => n === 5)).toHaveLength(1);
    expect(compute.options[q.answer]).toBe(chunksClosed(1200, 300, 50));
  });

  it("compute labels are plain words and cover exactly the input keys", () => {
    expect(validateCompute(compute, "u6-2-2")).toEqual([]);
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the intuition text is at most 80 words and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
  });

  it("the check has five questions, one compute question at index 4, and answers 1, 3, 0, 2, 3 by position", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 3]);
  });

  it("every check question fills against the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: INPUT } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.words\}\}/);
  });

  it("each compute option's why names the printed value of that option", () => {
    const q = subject.check[4];
    const why = q.why.map((w) => fill(w, { ...values, input: INPUT }));
    expect(why[0]).toMatch(/1200 \/ 300 = 4\b/);
    expect(why[1]).toMatch(/gives a stride of 200 and 6 chunks/);
    expect(why[2]).toMatch(/1200 \/ 50 = 24\b/);
    expect(why[3]).toMatch(/= 5\.$/);
  });

  it("seeIt has ten captions, one per RagFlow stage, and workItOut has nine steps", () => {
    expect(subject.seeIt.steps).toHaveLength(10);
    expect(subject.workItOut.steps).toHaveLength(9);
  });

  it("every string fills against the bound values with no leftover braces or NaN", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(150);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsFor(t.path)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(fill(t.s, valsFor(t.path)), true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, valsFor(t.path)))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThan(15); // inline and display maths in this text: 18 when written
  });

  it("every theory formula has symbols, and each symbol's maths appears in its formula (none is orphaned)", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas.length).toBeGreaterThan(0);
    for (const t of formulas) {
      expect(Array.isArray(t.symbols) && t.symbols.length > 0, `${t.label} needs symbols`).toBe(true);
      for (const s of t.symbols) {
        const inner = s.sym.replace(/^\$|\$$/g, "");
        expect(t.formula.includes(inner), `${t.label}: ${inner} not in formula`).toBe(true);
        expect(s.means.split(/\s+/).length, `${t.label}: means`).toBeLessThanOrEqual(20);
      }
    }
    expect(symbolCount(subject)).toBeGreaterThanOrEqual(7);
  });

  it("the last theory item is Remember with five points", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("exactly one theory item owns a table, and its rows match its columns (no missing cell)", () => {
    const owners = subject.theory.filter((t) => t.table);
    expect(owners).toHaveLength(1);
    const tb = owners[0].table;
    expect(tb.caption.length).toBeGreaterThan(0);
    expect(tb.cols).toHaveLength(4);
    expect(tb.rows).toHaveLength(5);
    for (const row of tb.rows) expect(row).toHaveLength(tb.cols.length);
    for (const row of tb.rows) for (const cell of row) expect(cell.trim()).not.toBe("");
  });

  it("the table prints no digits: its cells are hedged prose, not computed values", () => {
    const tb = subject.theory.find((t) => t.table).table;
    const cells = [...tb.cols, ...tb.rows.flat()];
    for (const c of cells) expect(c).not.toMatch(/\d/);
  });

  it("no class-material wording anywhere (SLIDE_REF, EXAM_REF, RAW_TEX find nothing in the authored text)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    // Raw TeX outside a $...$ pair: a backslash command or a stray dollar in plain text.
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const plain = t.s.replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(/\\[A-Za-z]|\$/);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("exam structure", () => {
  // The old site had four exam problems. Importance (js/importance.js) lists 6.2.2, so the length is old + 2.
  const OLD_EXAM_COUNT = 4;

  it("exam length is the old count plus two, because 6.2.2 is an Important subject", () => {
    expect(subject.exam).toHaveLength(OLD_EXAM_COUNT + 2);
  });

  it("each part's answer starts '1 mark:' and has one '1 mark:' per mark, so the part marks equal the count", () => {
    for (const [i, p] of subject.exam.entries()) {
      for (const [j, pt] of p.parts.entries()) {
        const ans = fill(pt.answer, values);
        expect(ans, `exam ${i}.${j}`).toMatch(/^1 mark:/);
        const n = (ans.match(/1 mark:/g) ?? []).length;
        expect(n, `exam ${i}.${j} marks`).toBe(pt.marks);
      }
    }
  });

  it("the part marks of every problem add to the problem marks", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0), p.title).toBe(p.marks);
    }
    expect(subject.exam.map((p) => p.marks)).toEqual([10, 5, 10, 5, 10, 10]);
  });

  it("the two appended problems are the numeric design (5) and the essay diagnosis (6), each 10 marks", () => {
    expect(subject.exam[4].title).toMatch(/^Design a RAG pipeline with numbers/);
    expect(subject.exam[5].title).toMatch(/^Diagnose a failing RAG assistant/);
    expect(subject.exam[4].marks).toBe(10);
    expect(subject.exam[5].marks).toBe(10);
  });

  it("the checked parts and their keys are the expected six (the old ones plus the two new problems)", () => {
    const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
    expect(checked.map((x) => x.at)).toEqual(["1.1", "1.2", "2.0", "4.1", "4.2", "4.3"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["exChunks", "exChunksAlt", "exCollection", "exDesignChunks", "exDesignFit", "exDesignUsed"]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each checked part accepts its true numbers and rejects a changed one", () => {
    const pairs = [
      ["exChunks", "150, 7"],
      ["exChunksAlt", "9"],
      ["exCollection", "7, 2100"],
      ["exDesignChunks", "5, 2500"],
      ["exDesignFit", "7"],
      ["exDesignUsed", "1650, 850"],
    ];
    for (const [key, typed] of pairs) {
      const want = [values[key]].flat(Infinity);
      expect(checkAnswer(typed, want).ok, key).toBe(true);
      expect(checkAnswer(typed.replace(/\d+/, (d) => String(Number(d) + 1)), want).ok, key).toBe(false);
    }
  });

  it("the checker is order sensitive: 7, 150 fails for exChunks", () => {
    expect(checkAnswer("7, 150", [values.exChunks].flat(Infinity)).ok).toBe(false);
  });

  it("every exam string fills against the bound values with no leftover braces or NaN", () => {
    for (const p of subject.exam) {
      expect(fill(p.prompt, values), p.title).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|\}\}|undefined|NaN/);
        expect(fill(pt.answer, values), pt.answer).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      }
    }
  });

  it("the exam prompt of the new numeric design problem prints its bound inputs (950 words, 500 documents, window 3000)", () => {
    const text = fill(subject.exam[4].prompt, values);
    expect(text).toContain("500 policy documents of 950 words each");
    expect(text).toContain("window of 3000 tokens");
  });
});

describe("trainer", () => {
  const T = subject.trainer;

  it("the five parts add to the trainer marks and each part has an earn line", () => {
    expect(T.parts.reduce((n, p) => n + p.marks, 0)).toBe(T.marks);
    expect(T.marks).toBe(10);
    for (const p of T.parts) expect(typeof p.earn, p.name).toBe("string");
  });

  it("each earn line lists one '1 mark for' per mark of its part", () => {
    for (const p of T.parts) {
      const n = (p.earn.match(/1 mark for/g) ?? []).length;
      expect(n, p.name).toBe(p.marks);
    }
  });

  it("no 'Marks:' tail is left in any trainer string", () => {
    expect(JSON.stringify(T)).not.toMatch(/Marks:/);
  });

  it("the trainer question names the marks and the time, 90 minutes for 5 questions is 18 minutes each", () => {
    expect(T.question).toMatch(/\(10 marks, about 18 minutes\)$/);
    expect(90 / 5).toBe(18);
  });
});

describe("compute option checks", () => {
  it("each Check distractor is wrong for the stated reason: the value it gives is not the right count", () => {
    const right = chunksClosed(1200, 300, 50);
    expect(right).toBe(5);
    expect(1200 / 300).not.toBe(right);
    expect(chunkCount(1200, 300, 100)).not.toBe(right);
    expect(1200 / 50).not.toBe(right);
  });

  it("the compute checker is the chunk count at the alternative document: 5 chunks, not 4, 6 or 24", () => {
    expect(values.alt.count).toBe(5);
    expect(checkAnswer("5", [values.alt.count]).ok).toBe(true);
    for (const wrong of ["4", "6", "24"]) expect(checkAnswer(wrong, [values.alt.count]).ok, wrong).toBe(false);
  });
});

describe("content claims the text makes", () => {
  it("the retrieval order named in the text (C08 first, C17 second) matches the bound ranking", () => {
    expect(values.retrieved.map((t) => t.id)).toEqual(["C08", "C17", "C31"]);
    expect(values.all.at(-1).id).toBe("C04");
  });

  it("'With k = 2 it is left out': the top two of the ranking do not include C31", () => {
    expect(values.byK[1].ids).not.toContain("C31");
    expect(values.byK[2].ids).toContain("C31");
  });

  it("the 10-working-day window and the request contents are in the source chunks the text cites", () => {
    const chunks = subject.data.handbook.chunks;
    const c17 = chunks.find((c) => c.id === "C17").text;
    const c08 = chunks.find((c) => c.id === "C08").text;
    expect(c17).toMatch(/10 working days/);
    expect(c08).toMatch(/assessment identifier and a written rationale/);
  });

  it("the closed-book answer names 14 days (typed in the text) and is not in the chunks", () => {
    expect(values.rag.closed.text).toMatch(/14 days/);
    const all = subject.data.handbook.chunks.map((c) => c.text).join(" ");
    expect(all).not.toMatch(/14 days/);
  });

  it("the rerank order is the score order here, so reranking changes nothing on this toy", () => {
    expect(values.reranked.map((x) => x.id)).toEqual(values.retrieved.map((x) => x.id));
  });

  it("no sentence claims a tolerance, a rounding gap or an off-by size (R40)", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        // "cut off by the window" is fine; only an "off by <size>" claim is banned.
        expect(sentence, t.path).not.toMatch(/tolerance|\boff by (?=\d|about\b|a (?:small|few)\b)|more than 0\.|less than 0\.|within 0\./i);
      }
    }
  });
});

// R38: typed prose literals equal bound values at the digits they print. Placeholders, TeX and "1 mark:" are removed first.
const PROSE_PATHS = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex" && t.key !== "figure" && !/^s\.(id|title)$/.test(t.path));
const bare = (s) =>
  s
    .replace(/\{\{[^}]*\}\}/g, "#")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/\b\d+ marks?\b/g, " ")
    .replace(/\b1 mark(?:s)? (?:for|:)/g, " ")
    .replace(/Recall@\d+|Recall@k|Precision@k/g, " ");

// Typed literal -> bound numbers it must equal at its printed digits. Source noted per row.
const HANDBOOK_TEN = Number(subject.data.handbook.chunks.find((c) => c.id === "C17").text.match(/(\d+) working days/)[1]);
const CLOSED_FOURTEEN = Number(values.rag.closed.text.match(/(\d+) days/)[1]);
const TYPED = new Map([
  ["1000", [values.length]], // document length (data.chunking.length), also "1,000" after comma removal
  ["800", [values.length - values.size]], // length minus size
  ["200", [values.size]], // chunk size
  ["50", [values.overlap]], // worked overlap
  ["100", [values.overlapAlt, values.strideAlt]], // alternative overlap, and its stride
  ["150", [values.stride]], // stride
  ["7", [values.count]], // chunks of one document
  ["9", [values.countAlt]], // chunks with overlap 100
  ["5.33", [values.ratio]], // ratio cut to 2 dp
  ["6", [values.ceilRatio]], // ceil of the ratio
  ["5", [values.length / values.size, values.design.k, values.alt.count]], // length over size (wrong first slip), design k, compute answer
  ["3", [values.topK]], // top k of the worked example
  ["2100", [values.total]], // 300 documents times 7 chunks
  ["300", [values.docs, values.size, values.alt.size]], // documents, and the chunk sizes of the compute and design problems
  ["10", [HANDBOOK_TEN]], // working days (chunk C17 text)
  ["14", [CLOSED_FOURTEEN]], // closed-book days (closed-book answer text)
  ["18", [90 / 5]], // minutes per question (90 minutes, 5 questions)
  ["2", [values.byK[1].ids.length]], // "k = 2" in the pitfall: the top two chunks
]);
// Structural digits: the "1 +" of the chunk-count formula and ordinals. Not computed values, so not pinned.
const STRUCTURAL = new Set(["1", "0"]);

// Every decimal and integer outside brackets, not part of an id, a chunk label or a @ metric.
const typedNumbers = (s) => [...bare(s).matchAll(/(?<![\w.@])\d[\d,]*(?:\.\d+)?(?![\w])/g)].map((m) => m[0].replace(/,/g, ""));

describe("typed-literal guard (R38)", () => {
  const found = new Map();
  for (const t of PROSE_PATHS) for (const lit of typedNumbers(t.s)) found.set(lit, [...(found.get(lit) ?? []), t.path]);

  it("every typed number in prose is in the pinned table or structural", () => {
    const unknown = [...found.keys()].filter((lit) => !TYPED.has(lit) && !STRUCTURAL.has(lit));
    expect(unknown, unknown.map((u) => `${u} at ${found.get(u)[0]}`).join("; ")).toEqual([]);
  });

  it("each pinned literal equals one of its bound numbers at the digits it prints", () => {
    for (const [lit, nums] of TYPED) {
      const dp = (lit.split(".")[1] ?? "").length;
      const ok = nums.some((n) => Number(n).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${nums.map((n) => Number(n).toFixed(dp)).join(" / ")}`).toBe(true);
    }
  });

  it("the table never lists a literal that no longer appears in prose (stale entries fail)", () => {
    for (const lit of TYPED.keys()) expect(found.has(lit), `stale entry ${lit}`).toBe(true);
  });

  it("the 5.33 ratio is the bound ratio cut to 2 dp, and the printed 4-dp ratio is 5.3333", () => {
    expect(values.ratio.toFixed(2)).toBe("5.33");
    expect(values.f.ratio).toBe("5.3333");
  });

  it("the square root of d_k is not typed here: the page has no sqrt literal in prose", () => {
    expect(PROSE_PATHS.some((t) => /√2/.test(t.s))).toBe(false);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-2-2.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });

  it("registry loads { subject, bind } for u6-2-2 and wires its lazy figures", async () => {
    await expectRegistryWired("u6-2-2");
  });

  it("the bind module imports only core functions and its own helpers (no React, no DOM, no figure code)", () => {
    const body = src("app/src/subjects/u6-2-2.js");
    const specs = [...body.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
    const allowed = ["../../../js/core/rag.js", "../../../js/core/retrieval.js", "../../../js/core/generation.js", "./fmt-tree.js", "./u6-shared.js"];
    expect(specs.sort()).toEqual(allowed.sort());
  });
});

describe("student-facing wording", () => {
  it("no bound string names the class slides, lectures or class materials", () => {
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("the design's compute labels never name a slide or lecture", () => {
    expect(JSON.stringify(compute.labels)).not.toMatch(SLIDE_REF);
  });
});

describe("source guards", () => {
  it("the bind keeps the rerank weight check, so the printed 0.5 weight cannot drift from js/core", () => {
    const body = src("app/src/subjects/u6-2-2.js");
    expect(body).toMatch(/rerank weight no longer 0\.5/);
  });
});
