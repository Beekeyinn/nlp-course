import { useMemo } from "react";
import { scalePow } from "d3-scale";
import { fill } from "../../../../js/shared/fill.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";
import { Matrix } from "../Matrix.jsx";
import "./u2-3-2-intuition.css";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow
const LANE = 96; // second lane sits one box height plus a gap below the first

const num = (x) => (x === 0 ? "0" : fmt(x));

// op = what the box does (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines(v) = the box's maths for the dialog, already filled. col/row = grid position; the second lane is DF then IDF.
const STAGES = [
  {
    id: "docs",
    label: "Documents",
    op: "one text each",
    out: "{{N}} documents",
    col: 0,
    row: 0,
    title: "Documents",
    lines: (v) => [...v.docs.map((t, i) => `Doc ${i + 1}: ${t}`), `$N$ = ${v.N} documents`],
  },
  {
    id: "count",
    label: "Count matrix",
    op: "count each word",
    out: "NLP: {{nlp.count}} in Doc 1",
    col: 1,
    row: 0,
    title: "Count matrix",
    lines: (v) => [`NLP occurs ${v.nlp.count} time in Doc 1.`, `The matrix has ${v.N} rows (documents) and ${v.V} columns (words).`],
  },
  {
    id: "tf",
    label: "TF",
    op: "count / length",
    out: "NLP: {{f.nlp.tf}}",
    col: 2,
    row: 0,
    title: "TF",
    lines: (v) => [String.raw`$\mathrm{TF}$ = ${v.nlp.count} / ${v.nlp.len} = ${fmt(v.nlp.tf)}`],
  },
  {
    id: "df",
    label: "DF",
    op: "documents with it",
    out: "NLP: {{nlp.df}} of {{N}}",
    col: 2,
    row: 1,
    title: "DF",
    lines: (v) => [`NLP is in ${v.nlp.df} of ${v.N} documents.`, v.vocab.map((w, j) => `${w} ${v.df[j]}`).join(", ")],
  },
  {
    id: "idf",
    label: "IDF",
    op: "log10(N / DF)",
    out: "NLP: {{f.nlp.idf}}",
    col: 3,
    row: 1,
    title: "IDF",
    lines: (v) => [String.raw`$\mathrm{IDF}$ = $\log_{10}$ (${v.N} / ${v.nlp.df}) = ${fmt(v.nlp.idf)}`, v.vocab.map((w, j) => `${w} ${fmt(v.idf[j])}`).join(", ")],
  },
  {
    id: "tfidf",
    label: "TF × IDF",
    op: "multiply",
    out: "NLP: {{f.nlp.w}}",
    col: 4,
    row: 0,
    title: "TF × IDF",
    lines: (v) => [String.raw`$\mathrm{TF\text{-}IDF}$ = ${fmt(v.nlp.tf)} × ${fmt(v.nlp.idf)} = ${fmt(v.nlp.w)}`],
  },
];

// Packet on each arrow = what the next box receives, with live sizes (D documents by V words).
const EDGES = [
  { id: "e0", source: "docs", target: "count", packet: "word lists: {{N}}" },
  { id: "e1", source: "count", target: "tf", packet: "counts: {{N}} × {{V}}" },
  { id: "e2", source: "count", target: "df", packet: "counts: {{N}} × {{V}}" },
  { id: "e3", source: "df", target: "idf", packet: "DF: 1 × {{V}}" },
  { id: "e4", source: "tf", target: "tfidf", packet: "TF: {{N}} × {{V}}" },
  { id: "e5", source: "idf", target: "tfidf", packet: "IDF: 1 × {{V}}" },
];

// Box and arrows into it light at the step that reaches it; the last step joins both lanes.
const ACTIVE = [["docs"], ["e0", "count"], ["e1", "tf"], ["e2", "df"], ["e3", "idf"], ["e4", "e5", "tfidf"]];

/** See-it figure for 2.3.2: two lanes (TF and DF/IDF) meet in the product; the table below shows the matrix at each step. */
export default function See232({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), STAGES.length - 1);

  const nodes = useMemo(
    () =>
      STAGES.map((s, i) => ({
        id: s.id,
        label: s.label,
        sub: fill(at >= i ? s.out : s.op, values),
        position: { x: s.col * (BOX_W + GAP), y: s.row * LANE },
        math: {
          title: s.title,
          content: (
            <div>
              {s.lines(values).map((t) => (
                <p key={t}>
                  <MathText text={t} />
                </p>
              ))}
            </div>
          ),
        },
      })),
    [at, values],
  );
  const edges = useMemo(() => EDGES.map((e) => ({ ...e, packet: fill(e.packet, values) })), [values]);

  const { vocab, nlpCol } = values;
  const docRows = (cells) => values.docs.map((_, i) => ({ label: `Doc ${i + 1}`, cells: cells(i) }));
  const intRow = (label, v) => ({ label, cells: v.map(String) });
  // Heat scale: sqrt of w over its largest cell, capped at 50% purple so the printed number stays readable (>= 4.5:1).
  const top = Math.max(...values.w.flat());
  const heat = scalePow().exponent(0.5).domain([0, top]).range([0, 50]).clamp(true);

  const TABLES = [
    { caption: "Documents", columns: ["Text"], rows: docRows((i) => [values.docs[i]]) },
    {
      caption: "Counts of each word in each document",
      columns: vocab,
      rows: docRows((i) => values.counts[i].map(String)),
      highlight: { row: 0, col: nlpCol },
    },
    {
      caption: "TF: each count over its document length",
      columns: vocab,
      rows: docRows((i) => values.tf[i].map(num)),
      highlight: { row: 0, col: nlpCol },
    },
    {
      caption: "Counts, then DF: the documents that contain each word",
      columns: vocab,
      rows: [...docRows((i) => values.counts[i].map(String)), intRow("DF", values.df)],
      highlight: { row: values.N, col: nlpCol },
    },
    {
      caption: "DF, then IDF: log10 of N over DF",
      columns: vocab,
      rows: [intRow("DF", values.df), { label: "IDF", cells: values.idf.map(num) }],
      highlight: { row: 1, col: nlpCol },
    },
    {
      caption: "TF-IDF: each TF times the IDF of its word",
      columns: vocab,
      rows: docRows((i) =>
        values.w[i].map((x) => (
          <span className="u232-heat" style={{ "--heat": `${heat(x)}%` }}>
            {num(x)}
          </span>
        )),
      ),
      highlight: { row: 0, col: nlpCol },
    },
  ];
  const t = TABLES[at];

  return (
    <>
      <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[at]} step={at} animate={animate} label="TF-IDF, six stages in two lanes" />
      <div className="u232-table">
        <Matrix caption={t.caption} columns={t.columns} rows={t.rows} highlight={t.highlight} corner="Row" />
        {at === TABLES.length - 1 ? <p className="u232-note">Deeper shade means a larger TF-IDF. Every cell prints its value.</p> : null}
      </div>
    </>
  );
}
