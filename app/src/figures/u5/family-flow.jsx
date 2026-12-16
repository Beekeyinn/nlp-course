import { useMemo } from "react";
import { fmt, fmtVec } from "../../../../js/ui/format.js";
import { FAM_VEC, MASK_VEC, rms } from "../../../../js/core/lm.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./fam-shared.css";
import "./family-flow.css";

// Toy forward pass per family kind, one stage per step. data = famForward(kind, tokens) + words (+ tokens).
// Stage: body = in box, lines = dialog, io = In/Out strip.

const NONE = {}; // StageFlow values: every string here is final, no {{ }}.
const BLOCKED = "blocked";
const LIFT = 44; // skip arcs clear the repeat frame
const NAMES = { bert: "BERT", gpt: "GPT", t5: "T5", llama: "LLaMA" };

const named = (names, M) => M.map((r, i) => [names[i], ...r]); // token name leads each row
const rowsText = (names, M) => M.map((r, i) => `${names[i]}: ${fmtVec(r)}`);
const top = (v) => v.indexOf(Math.max(...v));
const byWord = (words, v) => words.map((w, i) => `${w} ${fmt(v[i])}`).join(", ");
const io = (input, output) => ({
  input: input.map(([name, value]) => ({ name, value })),
  output: output.map(([name, value]) => ({ name, value })),
});
// Weights grid: row = reading token. Causal: right of the diagonal prints "blocked" (text, not hue).
const wGrid = (names, W, causal) => W.map((row, i) => [names[i], ...row.map((x, j) => (causal && j > i ? BLOCKED : x))]);
const cols = (names) => `columns in order: ${names.join(" ")}`;
const chain = (stages, packets) => stages.slice(1).map((s, i) => ({ id: `${stages[i].id}-${s.id}`, source: stages[i].id, target: s.id, packet: packets[i] }));

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// Token names: data.tokens if given, else matched back from the vectors. Bert's last row is the mask vector.
function labelsOf(d) {
  const w = d.tokens ?? d.X.map((r) => (same(r, MASK_VEC) ? "[MASK]" : (Object.keys(FAM_VEC).find((k) => same(FAM_VEC[k], r)) ?? "?")));
  return d.kind === "bert" ? w.map((t, i) => (i === d.headRow ? "[MASK]" : t)) : w;
}

// Attention dialog lines. intro = which rows play Q, K, V.
const attnLines = (intro, names, W, causal, dk) => [
  intro,
  String.raw`$\attn{A}$ = softmax($\q{Q}\k{K}^{\top} / \sqrt{d_k}$), with $d_k$ = ${dk}.`,
  ...(causal ? [W.length === 1 ? ONE_TOKEN : "Cells right of the diagonal are blocked before the softmax, so they get weight 0."] : []),
  ...rowsText(names, W),
];
const ONE_TOKEN = "One token, so nothing lies to its right and nothing is blocked. From the second target token on, cells right of the diagonal are blocked.";
const SAME_QKV = String.raw`Toy: $\q{Q}$, $\k{K}$ and $\v{V}$ are all the input rows; there are no learned projections.`;

// Last stages shared by every kind. Readout grid: word, logit, probability.
const readLines = (d, h) => [
  String.raw`Logit of a word = $h \cdot$ its word vector, with h = ${fmtVec(h)}.`,
  `Softmax turns the logits into probabilities; the highest is ${d.best} at ${fmt(Math.max(...d.probs))}.`,
];

// BERT (full grid, [MASK] row) and GPT (causal grid, last row): six stages.
function stack(d, names) {
  const { n, X, Xp, att, headRow: r, words, logits, probs, hidden, best } = d;
  const causal = d.kind === "gpt";
  const dk = X[0].length;
  const hi = { row: r };
  const V = words.length;
  const stages = [
    {
      id: "tokens",
      label: "Tokens",
      op: causal ? "read left to right" : "last token is [MASK]",
      out: `X: ${n}×${dk}`,
      body: { grid: named(names, X), hi, gridLabel: "Token vectors, one row per token" },
      lines: causal ? rowsText(names, X) : [`Row ${r + 1} is the [MASK] vector, not a word vector.`, ...rowsText(names, X)],
      io: io([["Tokens", names.join(" ")]], [["X", X]]),
    },
    {
      id: "pos",
      label: "Add position",
      op: "X + position",
      out: `Xp: ${n}×${dk}`,
      body: { grid: named(names, Xp), hi, gridLabel: "Token vectors plus position, one row per token" },
      lines: ["Xp = X + the position row for each place.", ...rowsText(names, Xp)],
      io: io([["X", X]], [["Xp", Xp]]),
    },
    {
      id: "attn",
      label: causal ? "Causal self-attention" : "Self-attention",
      op: causal ? "each reads itself and earlier" : "every token reads every token",
      out: `weights: ${n}×${n}`,
      body: { lines: [cols(names)], grid: wGrid(names, att.weights, causal), hi, gridLabel: "Attention weights, one row per reading token" },
      lines: attnLines(SAME_QKV, names, att.weights, causal, dk),
      io: io([["Xp", Xp]], [["Attention output", att.output]]),
    },
    {
      id: "row",
      label: causal ? "Read the last row" : "Read the [MASK] row",
      op: `take row ${r + 1}`,
      out: `h: 1×${dk}`,
      body: { grid: [[names[r], ...hidden]], gridLabel: `Attention output, row ${r + 1}` },
      lines: [`Row ${r + 1} of the attention output is h = ${fmtVec(hidden)}.`],
      io: io([["Attention output", att.output]], [[`h (row ${r + 1})`, hidden]]),
    },
    {
      id: "logits",
      label: "Dot with word vectors",
      op: "h · each word vector",
      out: `${V} logits`,
      body: { lines: ["word · logit"], grid: words.map((w, i) => [w, logits[i]]), hi: { row: top(logits) }, gridLabel: "Logit per word" },
      lines: readLines(d, hidden),
      io: io([[`h (row ${r + 1})`, hidden]], [["Logits", byWord(words, logits)]]),
    },
    {
      id: "soft",
      label: "Most likely word",
      op: "logits to probabilities",
      out: `highest probability: ${best}`,
      body: { lines: ["word · probability"], grid: words.map((w, i) => [w, probs[i]]), hi: { row: top(probs) }, gridLabel: "Probability per word" },
      lines: [`Softmax over the ${V} logits; the probabilities add to 1.`],
      io: io([["Logits", byWord(words, logits)]], [["Probabilities", byWord(words, probs)], ["Highest-probability word", best]]),
    },
  ];
  return { stages: level(stages), edges: chain(stages, [`X: ${n}×${dk}`, `Xp: ${n}×${dk}`, `out: ${n}×${dk}`, `h: 1×${dk}`, `logits: 1×${V}`]) };
}

// Size a box would get, to give two boxes of one column the same width.
const probe = (s) => boxSize({ label: s.label, op: s.op, out: s.out, lines: s.body?.lines, grid: s.body?.grid, width: s.width });

// Centre every box in its row so straight edges run level. Explicit y beats StageFlow's top-aligned rows.
function level(stages, rowGap = 0) {
  const rowOf = (s) => s.row ?? 0;
  const high = [];
  for (const s of stages) high[rowOf(s)] = Math.max(high[rowOf(s)] ?? 0, probe(s).h);
  const top0 = high.reduce((t, h, i) => [...t, i === 0 ? 0 : t[i - 1] + high[i - 1] + rowGap], []);
  return stages.map((s) => ({ ...s, y: top0[rowOf(s)] + (high[rowOf(s)] - probe(s).h) / 2 }));
}

// T5: encoder row (input, position, self-attention as memory), decoder row (start token, masked self-attention, cross-attention, readout).
function encDec(d, names) {
  const { n, X, Xp, enc, Y, msa, cross, words, hidden, best } = d;
  const dk = X[0].length;
  const start = ["start"];
  const stages = [
    {
      id: "enc",
      label: "Encoder input",
      col: 0,
      row: 0,
      op: `${n} source tokens`,
      out: `X: ${n}×${dk}`,
      body: { grid: named(names, X), gridLabel: "Source token vectors, one row per token" },
      lines: rowsText(names, X),
      io: io([["Tokens", names.join(" ")]], [["X", X]]),
    },
    {
      id: "pos",
      label: "Add position",
      col: 1,
      row: 0,
      op: "X + position",
      out: `Xp: ${n}×${dk}`,
      body: { grid: named(names, Xp), gridLabel: "Source vectors plus position, one row per token" },
      lines: ["Xp = X + the position row for each place.", ...rowsText(names, Xp)],
      io: io([["X", X]], [["Xp", Xp]]),
    },
    {
      id: "encAttn",
      label: "Encoder self-attention",
      col: 2,
      row: 0,
      op: "every token reads every token",
      out: `memory: ${n}×${dk}`,
      body: { lines: [cols(names)], grid: wGrid(names, enc.weights, false), gridLabel: "Encoder attention weights, one row per reading token" },
      lines: attnLines(SAME_QKV, names, enc.weights, false, dk),
      io: io([["Xp", Xp]], [["Memory (attention output)", enc.output]]),
    },
    {
      id: "dec",
      label: "Decoder start token",
      col: 0,
      row: 1,
      op: "start token + position 0",
      out: `Y: 1×${dk}`,
      body: { grid: named(start, Y), gridLabel: "Decoder start vector" },
      lines: [`Decoder input so far is the start token alone: Y = ${fmtVec(Y[0])}.`],
      io: io([["Token", "start"]], [["Y", Y]]),
    },
    {
      id: "msa",
      label: "Masked self-attention",
      col: 1,
      row: 1,
      op: "one token reads itself; nothing to mask yet",
      out: `out: 1×${dk}`,
      body: { lines: [cols(start)], grid: wGrid(start, msa.weights, true), gridLabel: "Masked attention weight, one token" },
      lines: attnLines(String.raw`Toy: $\q{Q}$, $\k{K}$ and $\v{V}$ are the one decoder row Y.`, start, msa.weights, true, dk),
      io: io([["Y", Y]], [["Attention output", msa.output]]),
    },
    {
      id: "cross",
      label: "Cross-attention",
      col: 2,
      row: 1,
      op: "queries here, memory as keys and values",
      out: `reads ${n} source tokens`,
      body: { lines: [cols(names)], grid: wGrid(start, cross.weights, false), hi: { col: top(cross.weights[0]) + 1 }, gridLabel: "Cross-attention weights over the source tokens" },
      lines: [
        String.raw`$\q{Q}$ = the decoder row; $\k{K}$ and $\v{V}$ = the ${n} memory rows from the encoder.`,
        String.raw`$\attn{A}$ = softmax($\q{Q}\k{K}^{\top} / \sqrt{d_k}$), with $d_k$ = ${dk}.`,
        ...rowsText(start, cross.weights),
        `Output row: ${fmtVec(cross.output[0])}.`,
      ],
      io: io([["Q (decoder row)", msa.output], ["K and V (memory)", enc.output]], [["Attention output", cross.output]]),
    },
    {
      id: "out",
      label: "Readout",
      col: 3,
      row: 1,
      op: "h · word vectors, softmax",
      out: `highest probability: ${best}`,
      body: { lines: ["word · logit · probability"], grid: words.map((w, i) => [w, d.logits[i], d.probs[i]]), hi: { row: top(d.probs) }, gridLabel: "Word, logit and probability" },
      lines: readLines(d, hidden),
      io: io([["h", hidden]], [["Logits", byWord(words, d.logits)], ["Probabilities", byWord(words, d.probs)], ["Highest-probability word", best]]),
    },
  ];
  // Same width for the two boxes in column 2 so the memory edge runs straight down.
  const w = Math.max(probe(stages[2]).w, probe(stages[5]).w);
  stages[2].width = w;
  stages[5].width = w;
  const [enc0, pos, encAttn, dec, ms, xa, out] = stages;
  const edge = (a, b, packet, extra) => ({ id: `${a.id}-${b.id}`, source: a.id, target: b.id, packet, ...extra });
  const edges = [
    edge(enc0, pos, `X: ${n}×${dk}`),
    edge(pos, encAttn, `Xp: ${n}×${dk}`),
    edge(encAttn, xa, `memory: ${n}×${dk}`, { fromSide: "bottom", toSide: "top" }),
    edge(dec, ms, `Y: 1×${dk}`),
    edge(ms, xa, `Q: 1×${dk}`),
    edge(xa, out, `h: 1×${dk}`),
  ];
  return { stages: level(stages, 56), edges, rowGap: 56 };
}

// LLaMA: nine stages, two residual skip edges, layer stages inside "x N layers".
function llama(d, names) {
  const { n, X, norm1, Qr, att, res1, norm2, ff, res2, words, hidden, best, headRow: r } = d;
  const dk = X[0].length;
  const hi = { row: r };
  const ffOut = ff.map((f) => f.output);
  const wide = ff[0].hidden.length;
  const stages = [
    {
      id: "tokens",
      label: "Tokens",
      op: "read left to right",
      out: `X: ${n}×${dk}`,
      body: { grid: named(names, X), hi, gridLabel: "Token vectors, one row per token" },
      lines: rowsText(names, X),
      io: io([["Tokens", names.join(" ")]], [["X", X]]),
    },
    {
      id: "norm1",
      label: "RMSNorm 1",
      op: "x ÷ rms(x)",
      out: `${n}×${dk}`,
      body: { grid: named(names, norm1), hi, gridLabel: "Row-normalised vectors" },
      lines: [String.raw`Each row is divided by its own root mean square: x / $\sqrt{\mathrm{mean}(x^2) + \epsilon}$.`, ...X.map((x, i) => `${names[i]}: rms ${fmt(rms(x))}, row ${fmtVec(norm1[i])}`)],
      io: io([["X", X]], [["Normalised", norm1]]),
    },
    {
      id: "rope",
      label: "RoPE on Q and K",
      op: "rotate pairs by position",
      out: `Q, K: ${n}×${dk}`,
      body: { grid: named(names, Qr), hi, gridLabel: "Rotated Q and K, one row per token" },
      lines: [
        String.raw`Row i is turned by position i: the pairs (x0, x1) and (x2, x3) each rotate through an angle that grows with i.`,
        String.raw`Toy: $\q{Q}$ = $\k{K}$ = the rotated rows; $\v{V}$ = the normalised rows, not rotated.`,
        ...rowsText(names, Qr),
      ],
      io: io([["Normalised", norm1]], [["Q = K (rotated)", Qr]]),
    },
    {
      id: "attn",
      label: "Causal attention",
      op: "each reads itself and earlier",
      out: `weights: ${n}×${n}`,
      body: { lines: [cols(names)], grid: wGrid(names, att.weights, true), hi, gridLabel: "Attention weights, one row per reading token" },
      lines: attnLines(String.raw`Rows: $\q{Q}$ and $\k{K}$ are the rotated rows, $\v{V}$ the normalised rows.`, names, att.weights, true, dk),
      io: io([["Q = K (rotated)", Qr], ["V (normalised)", norm1]], [["Attention output", att.output]]),
    },
    {
      id: "add1",
      label: "Residual add 1",
      op: "x + attention",
      out: `${n}×${dk}`,
      body: { grid: named(names, res1), hi, gridLabel: "Input plus attention output" },
      lines: [`The layer input is added back to the attention output, row by row.`, ...rowsText(names, res1)],
      io: io([["X (skip)", X], ["Attention output", att.output]], [["x + attention", res1]]),
    },
    {
      id: "norm2",
      label: "RMSNorm 2",
      op: "x ÷ rms(x)",
      out: `${n}×${dk}`,
      body: { grid: named(names, norm2), hi, gridLabel: "Row-normalised vectors, second norm" },
      lines: [`Second RMSNorm, applied to the sum.`, ...res1.map((x, i) => `${names[i]}: rms ${fmt(rms(x))}, row ${fmtVec(norm2[i])}`)],
      io: io([["x + attention", res1]], [["Normalised", norm2]]),
    },
    {
      id: "ffn",
      label: "SwiGLU",
      op: "silu(gate) × up, then down",
      out: `${dk} to ${wide} to ${dk}`,
      body: { grid: named(names, ffOut), hi, gridLabel: "SwiGLU output, one row per token" },
      lines: [`silu(gate) × up gives ${wide} numbers per row; the down matrix maps them back to ${dk}.`, ...ff.map((f, i) => `${names[i]}: hidden ${fmtVec(f.hidden)}`)],
      io: io([["Normalised", norm2]], [["SwiGLU output", ffOut]]),
    },
    {
      id: "add2",
      label: "Residual add 2",
      op: "x + SwiGLU",
      out: `${n}×${dk}`,
      body: { grid: named(names, res2), hi, gridLabel: "Layer output, one row per token" },
      lines: [`The first sum is added back to the SwiGLU output.`, ...rowsText(names, res2)],
      io: io([["x + attention", res1], ["SwiGLU output", ffOut]], [["x + SwiGLU", res2]]),
    },
    {
      id: "out",
      label: "Readout",
      op: "h · word vectors, softmax",
      out: `highest probability: ${best}`,
      body: { lines: ["word · logit · probability"], grid: words.map((w, i) => [w, d.logits[i], d.probs[i]]), hi: { row: top(d.probs) }, gridLabel: "Word, logit and probability" },
      lines: readLines(d, hidden),
      io: io([[`h (row ${r + 1})`, hidden]], [["Logits", byWord(words, d.logits)], ["Probabilities", byWord(words, d.probs)], ["Highest-probability word", best]]),
    },
  ];
  const skip = (a, b) => ({ id: `skip-${b}`, source: a, target: b, route: "skip", fromSide: "top", toSide: "top", lift: LIFT, packet: `skip: ${n}×${dk}` });
  const edges = [
    ...chain(stages, [`X: ${n}×${dk}`, `norm: ${n}×${dk}`, `Q, K: ${n}×${dk}`, `attn: ${n}×${dk}`, `sum: ${n}×${dk}`, `norm: ${n}×${dk}`, `ffn: ${n}×${dk}`, `last row: 1×${dk}`]),
    skip("tokens", "add1"),
    skip("add1", "add2"),
  ];
  const groups = [{ id: "layers", label: "× N layers (one shown)", nodeIds: ["norm1", "rope", "attn", "add1", "norm2", "ffn", "add2"] }];
  return { stages: level(stages), edges, groups };
}

const BUILD = { bert: stack, gpt: stack, t5: encDec, llama };

/** One toy forward pass per family kind, one stage per step. Default export for React.lazy. */
export default function FamilyFlow({ kind, step = 0, animate = true, data, label }) {
  const spec = useMemo(() => {
    if (!Object.hasOwn(BUILD, kind)) throw new Error(`FamilyFlow: unknown kind "${kind}"`);
    if (data?.kind !== kind) throw new Error(`FamilyFlow: data is for "${data?.kind}", kind is "${kind}"`);
    return BUILD[kind](data, labelsOf(data));
  }, [kind, data]);
  const at = Math.min(Math.max(step, 0), spec.stages.length - 1);
  const name = label ?? `${NAMES[kind]} toy forward pass`;
  return (
    <div className="fam">
      <StageFlow stages={spec.stages} edges={spec.edges} groups={spec.groups} step={step} values={NONE} rowGap={spec.rowGap} animate={animate} label={name} />
      <StepData label={`${name}: data at this step`} {...spec.stages[at].io} />
    </div>
  );
}
