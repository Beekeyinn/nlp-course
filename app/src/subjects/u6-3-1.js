// 6.3.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, display strings under values.s. Numbers come from js/core.
import { claimSupport } from "../../../js/core/grounding.js";
import { groundedness } from "../../../js/core/rag.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";
import { ragData } from "./u6-shared.js";

// Compute input: not the worked answer. 5 claims, 3 supported; slips are the unsupported share, a denominator one short, and the inverted ratio.
const ALT = { claims: 5, supported: 3 };
const HIGH = 0.8; // stricter threshold shown beside the worked one

const trim = (x) => String(Number(x.toFixed(4))); // 0.6 -> "0.6"
const list = (w) => (w.length ? w.join(", ") : "none");
const verdict = (ok) => (ok ? "supported" : "not supported");

// A bad bind fails loud: NaN support (no content words) or a missing day count would print blanks.
function must(x, what) {
  if (!Number.isFinite(x)) throw new Error(`u6-3-1: ${what} is not a finite number`);
  return x;
}

// Day counts read from the authored texts, so the prose never types them.
function daysIn(text, re, what) {
  const m = re.exec(text);
  if (!m) throw new Error(`u6-3-1: no day count in ${what}`);
  return Number(m[1]);
}

export function bind(subject) {
  const { chunks, answer, threshold, closedBook, rag } = subject.data;
  const ex = subject.data.exam2;
  if (!(threshold > 0 && threshold < 1) || !(HIGH > threshold)) throw new Error("u6-3-1: need 0 < threshold < 1 and a stricter second threshold");

  const g = groundedness(answer, chunks, threshold);
  if (g.scoredCount !== g.sentences.length) throw new Error("u6-3-1: every worked sentence needs content words");
  const gh = groundedness(answer, chunks, HIGH);

  // Per sentence: words found = words in the sentence minus the ones the best chunk misses.
  const ground = g.sentences.map((s) => ({ support: must(s.support, "support"), total: s.tokens.length, found: s.tokens.length - s.missing.length, chunk: s.chunk, supported: s.supported ? 1 : 0 }));
  const cs = claimSupport(g.sentences.map((s) => s.supported));
  if (Math.abs(cs.rate - g.fraction) > 1e-12) throw new Error("u6-3-1: claimSupport and groundedness disagree");

  // Closed-book answer, scored against the same chunks.
  const gc = groundedness(closedBook.answer, chunks, threshold);
  const c0 = gc.sentences[0];
  const closed = { support: must(c0.support, "closed support"), total: c0.tokens.length, found: c0.tokens.length - c0.missing.length, supported: c0.supported ? 1 : 0 };

  // Compute question: claims as labels, rate from claimSupport.
  const labels = Array.from({ length: ALT.claims }, (_, i) => i < ALT.supported);
  const a = claimSupport(labels);
  const alt = {
    rate: must(a.rate, "alt rate"),
    unsupported: a.total - a.supported,
    share: (a.total - a.supported) / a.total, // the unsupported share
    fewer: a.total - 1,
    short: a.supported / (a.total - 1), // denominator one short
    inverted: a.total / a.supported, // ratio turned over
  };

  // Exam problem 3: support from the given overlaps, then the same rate maths.
  const exSupports = ex.found.map((n, i) => n / ex.total[i]);
  const exLabels = exSupports.map((x) => x >= threshold);
  const exCs = claimSupport(exLabels);

  // See-it: the same question through closed book and RAG lanes on the four-chunk corpus.
  const ragd = ragData({ question: rag.question, chunks: rag.chunks, topK: rag.topK, threshold });

  const raw = {
    threshold,
    high: HIGH,
    days: daysIn(chunks[0].text, /(\d+) working days/, "the first chunk"),
    closedDays: daysIn(closedBook.answer, /(\d+) days/, "the closed-book answer"),
    supportedCount: g.supportedCount,
    scoredCount: g.scoredCount,
    fraction: g.fraction,
    supportS1: ground[0].support,
    supportS2: ground[1].support,
    supportS3: ground[2].support,
    ground,
    hi: { supportedCount: gh.supportedCount, fraction: gh.fraction },
    closed,
    alt,
    ex: { found: ex.found, total: ex.total, supportedCount: exCs.supported, scoredCount: exCs.total },
    exSupports,
    exFraction: must(exCs.rate, "exam fraction"),
    rag: ragd,
  };

  const s = {
    tau: trim(threshold),
    hi: trim(HIGH),
    question: closedBook.question,
    closed: closedBook.answer,
    c1: chunks[0].text,
    c2: chunks[1].text,
    sent: g.sentences.map((x) => x.sentence),
    tok: g.sentences.map((x) => list(x.tokens)),
    miss: g.sentences.map((x) => list(x.missing)),
    chunk: g.sentences.map((x) => x.chunk),
    verdict: g.sentences.map((x) => verdict(x.supported)),
    closedVerdict: verdict(c0.supported),
    retrieved: ragd.retrieved.map((t) => `${t.id} ${fmt(t.score)}`).join(", "),
    cites: ragd.answer.cites.join(", "),
  };

  // Support scores and rates print at 4 dp even when whole (1.0000), so f is built with plainIntegers off.
  const f = fmtTree({ fraction: raw.fraction, ground: ground.map((x) => ({ support: x.support })), closed: { support: closed.support }, alt, exSupports, exFraction: raw.exFraction, rag: { grounded: { fraction: ragd.grounded.fraction } } }, { plainIntegers: false });

  return {
    values: { ...raw, f, s },
    compute: {
      input: { claims: ALT.claims, supported: ALT.supported },
      options: [alt.share, alt.short, alt.rate, alt.inverted],
      labels: { claims: "claims in the answer", supported: "claims supported" },
    },
  };
}
