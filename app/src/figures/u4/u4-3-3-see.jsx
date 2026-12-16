import { useMemo, useRef } from "react";
import { heatStyle } from "../heat.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { lit } from "./transformer-block.jsx";
import "./u4-3-3-intuition.css";

const GAP = 96; // fits "scores: 1 × 3" beside the arrow
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const row = (a) => [a.map(show)];
const col = (a) => a.map((x) => [String(x)]);
const rows = (M) => M.map((r) => r.map(show));
const top = (w) => w.indexOf(Math.max(...w));

// Wiring first: encoder states give K and V, the decoder state gives Q. Then the five steps of one query row.
// row 0 encoder side, row 1 the chain, row 2 values. at = reach step; edges light with the box they feed (V joins at blend).
const STAGES = [
  {
    id: "enc",
    label: "Encoder states",
    col: 0,
    row: 0,
    at: 0,
    op: "one per source word",
    out: "{{cols}} source words",
    title: "Encoder states",
    body: (v) => ({ grid: col(v.source), gridLabel: "Source words" }),
    lines: ["Source words: {{source.0}}, {{source.1}}, {{source.2}}", "Each encoder state gives one key and one value."],
  },
  {
    id: "dec",
    label: "Decoder state",
    col: 0,
    row: 1,
    at: 0,
    op: "current target word",
    out: "word: {{decoder.0}}",
    title: "Decoder state",
    lines: ["Target word: {{decoder.0}}", "Its state gives the query."],
  },
  {
    id: "key",
    label: "Keys K",
    col: 1,
    row: 0,
    at: 0,
    op: "from the encoder",
    out: "{{cols}} × {{dk}}",
    title: "Keys K",
    body: (v) => ({ grid: rows(v.K), gridLabel: "Keys, one row per source word" }),
    lines: [String.raw`$\k{K}$ = [[{{K.0.0}}, {{K.0.1}}], [{{K.1.0}}, {{K.1.1}}], [{{K.2.0}}, {{K.2.1}}]], one row per source word`],
  },
  {
    id: "query",
    label: "Query Q",
    col: 1,
    row: 1,
    at: 0,
    op: "from the decoder",
    out: "1 × {{dk}}",
    title: "Query Q",
    body: (v) => ({ grid: row(v.Q[0]), gridLabel: "Query of the current target word" }),
    lines: [String.raw`$\q{q}$ = [{{Q.0.0}}, {{Q.0.1}}] ({{decoder.0}})`],
  },
  {
    id: "value",
    label: "Values V",
    col: 1,
    row: 2,
    at: 0,
    op: "from the encoder",
    out: "{{cols}} × {{dv}}",
    title: "Values V",
    body: (v) => ({ grid: rows(v.V), gridLabel: "Values, one row per source word" }),
    lines: [String.raw`$\v{V}$ = [[{{V.0.0}}, {{V.0.1}}], [{{V.1.0}}, {{V.1.1}}], [{{V.2.0}}, {{V.2.1}}]], one row per source word`],
  },
  {
    id: "score",
    label: "Score",
    col: 2,
    row: 1,
    at: 1,
    op: "q · kⱼ",
    out: "{{cols}} scores",
    title: "Score",
    body: (v) => ({ grid: row(v.chatScores), gridLabel: "Scores, one per source word" }),
    lines: [
      String.raw`$\q{q}\cdot\k{k}_1$ = {{chatScores.0}} ({{source.0}})`,
      String.raw`$\q{q}\cdot\k{k}_2$ = {{chatScores.1}} ({{source.1}})`,
      String.raw`$\q{q}\cdot\k{k}_3$ = {{chatScores.2}} ({{source.2}})`,
    ],
  },
  {
    id: "scale",
    label: "Scale",
    col: 3,
    row: 1,
    at: 2,
    op: "÷ √dₖ",
    out: "÷ {{f.sqrtDk}}",
    title: "Scale",
    body: (v) => ({ grid: [v.f.chatScaled], gridLabel: "Scaled scores" }),
    lines: [String.raw`$\sqrt{d_k}$ = {{f.sqrtDk}}`, String.raw`$S/\sqrt{d_k}$ = [{{f.chatScaled.0}}, {{f.chatScaled.1}}, {{f.chatScaled.2}}]`],
  },
  {
    id: "softmax",
    label: "Softmax",
    col: 4,
    row: 1,
    at: 3,
    op: "row softmax",
    out: "{{chatTop}} {{f.chatTopWeight}}",
    title: "Softmax",
    body: (v) => ({ grid: [v.f.chatWeights], hi: { col: top(v.chatWeights) }, gridLabel: "Attention weights" }),
    lines: [String.raw`$\attn{a}$ = [{{f.chatWeights.0}}, {{f.chatWeights.1}}, {{f.chatWeights.2}}]`, "The weights add up to {{f.chatSum}}."],
  },
  {
    id: "blend",
    label: "Blend",
    col: 5,
    row: 1,
    at: 4,
    op: "weights × V",
    out: "context of {{decoder.0}}",
    title: "Blend",
    body: (v) => ({ grid: [v.f.chatContext], gridLabel: "Context row" }),
    lines: [
      String.raw`$\attn{a}\,\v{V}$ = [{{f.chatContext.0}}, {{f.chatContext.1}}]`,
      String.raw`Largest share: {{chatTop}}, with $\v{v}$ = [{{chatTopValue.0}}, {{chatTopValue.1}}] at {{f.chatTopWeight}}.`,
    ],
  },
  {
    id: "next",
    label: "Next word",
    col: 6,
    row: 1,
    at: 5,
    op: "new query row",
    out: "{{decoder.1}} reads {{dortTop}}",
    title: "Next word",
    body: (v) => ({ grid: [v.f.dortWeights], hi: { col: top(v.dortWeights) }, gridLabel: "Attention weights of the next word" }),
    lines: [
      String.raw`$\q{q}$ = [{{Q.1.0}}, {{Q.1.1}}] ({{decoder.1}})`,
      String.raw`$\attn{a}$ = [{{f.dortWeights.0}}, {{f.dortWeights.1}}, {{f.dortWeights.2}}]`,
      "Context = [{{f.dortContext.0}}, {{f.dortContext.1}}].",
      "The table now has {{rows}} rows and {{cols}} columns.",
    ],
  },
];

const EDGES = [
  { id: "enc-key", source: "enc", target: "key", packet: "keys: {{cols}} × {{dk}}", at: 0 },
  { id: "enc-val", source: "enc", target: "value", packet: "values: {{cols}} × {{dv}}", at: 0 },
  { id: "dec-q", source: "dec", target: "query", packet: "query: 1 × {{dk}}", at: 0 },
  { id: "key-score", source: "key", target: "score", packet: "K: {{cols}} × {{dk}}", at: 1 },
  { id: "q-score", source: "query", target: "score", packet: "q: 1 × {{dk}}", at: 1 },
  { id: "score-scale", source: "score", target: "scale", packet: "scores: 1 × {{cols}}", at: 2 },
  { id: "scale-soft", source: "scale", target: "softmax", packet: "scaled: 1 × {{cols}}", at: 3 },
  { id: "soft-blend", source: "softmax", target: "blend", packet: "weights: 1 × {{cols}}", at: 4 },
  { id: "val-blend", source: "value", target: "blend", route: "skip", fromSide: "bottom", toSide: "bottom", packet: "V: {{cols}} × {{dv}}", at: 4 },
  { id: "blend-next", source: "blend", target: "next", packet: "context: 1 × {{dv}}", at: 5 },
];
const ACTIVE = lit(STAGES, EDGES, STAGES.length);

// Strip under the pipeline: what the row holds at each step. heat = weights to colour; sum = row total column.
const entries = (n) => Array.from({ length: n }, (_, j) => `Entry ${j + 1}`);
const STRIP = [
  (v) => ({ caption: "Key and value of each source word", heads: v.source, rows: [{ name: "Key", cells: v.K.map((k) => `[${k.map(show).join(", ")}]`) }, { name: "Value", cells: v.V.map((x) => `[${x.map(show).join(", ")}]`) }] }),
  (v) => ({ caption: `Row of ${v.decoder[0]}`, heads: v.source, rows: [{ name: "Scores", cells: v.chatScores.map(show) }] }),
  (v) => ({ caption: `Row of ${v.decoder[0]}`, heads: v.source, rows: [{ name: "Scaled", cells: v.chatScaled.map(show) }] }),
  (v) => ({
    caption: `Row of ${v.decoder[0]}`,
    heads: v.source,
    rows: [{ name: "Weights", cells: v.chatWeights.map((w) => fmt(w)), heat: v.chatWeights, sum: fmt(v.chatSum), top: v.chatWeights.indexOf(Math.max(...v.chatWeights)) }],
  }),
  (v) => ({ caption: `Context of ${v.decoder[0]}`, heads: entries(v.dv), rows: [{ name: "Context", cells: v.chatContext.map((x) => fmt(x)) }] }),
  (v) => ({
    caption: "Both rows of the weight table",
    heads: v.source,
    rows: v.decoder.map((d, i) => ({ name: d, cells: v.mapWeights[i].map((w) => fmt(w)), heat: v.mapWeights[i], sum: fmt(v.mapRowSums[i]) })),
  }),
];

/** See-it figure for 4.3.3: wiring (encoder states to K and V, decoder state to Q), then score, scale, softmax, blend and the next word. */
export default function See433({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), STRIP.length - 1);
  const strip = STRIP[at](values);
  const hasSum = strip.rows.some((r) => r.sum != null);
  // Strip widens at later steps (Sum column): re-measure per step; focusable only while it scrolls.
  const scroller = useRef(null);
  const over = useOverflow(scroller, at);

  return (
    <>
      <StageFlow stages={STAGES} edges={EDGES} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label="Cross-attention: encoder states give K and V, the decoder state gives Q" />
      <div
        ref={scroller}
        className="u433-scroll u433-strip"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": `${strip.caption} (scrolls sideways)` } : {})}
      >
        <table className="u433-map">
          <caption>{strip.caption}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Row</span>
              </th>
              {strip.heads.map((t) => (
                <th key={t} scope="col">
                  {t}
                </th>
              ))}
              {hasSum ? <th scope="col">Sum</th> : null}
            </tr>
          </thead>
          <tbody>
            {strip.rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                {r.cells.map((c, j) => (
                  <td key={strip.heads[j]} className="u433-cell" style={r.heat ? heatStyle(r.heat[j]) : undefined}>
                    {c}
                    {j === r.top ? <span className="u433-mark">most</span> : null}
                  </td>
                ))}
                {hasSum ? <td className="u433-sum">{r.sum}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
