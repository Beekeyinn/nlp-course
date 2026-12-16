import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";

// Shared drawing of one Transformer layer for 4.4.1: boxes, skip edges, repeat badge, live numbers.
// Stage {id,label,op,out,at,width,body,lines,title}; edge {id,source,target,packet,at,route?,...}. at = step that lights it.

export const GAP = 96; // fits "K, V: 3×4" centred on the arrow
const SKIP_LIFT = 44; // skip arcs clear the repeat frame
const ROW_AIR = 40; // air between head lanes
const MEM_AIR = 56; // memory box sits this far under the decoder row

/** "[{{path.0}}, {{path.1}}]" for n numbers: a placeholder row for fill(). */
export const vec = (path, n) => `[${Array.from({ length: n }, (_, i) => `{{${path}.${i}}}`).join(", ")}]`;
const one = (a) => [a]; // grid: one row
const col = (a) => a.map((x) => [x]); // grid: one column
const top = (w) => w.indexOf(Math.max(...w)); // column of the largest weight

// Ids lit at each step: stages and edges whose lit list (default [at]) holds the step. n = number of steps.
export function lit(stages, edges, n) {
  const on = (x, s) => (x.lit ?? [x.at]).includes(s);
  return Array.from({ length: n }, (_, s) => [...stages, ...edges].filter((x) => on(x, s)).map((x) => x.id));
}

const bodyOf = (s, v) => (typeof s.body === "function" ? s.body(v) : s.body);

// Real size of a stage, same inputs as StageFlow's own draft, so centring matches what is drawn.
export function sizeOf(s, v) {
  const b = bodyOf(s, v);
  return boxSize({
    label: s.label,
    op: s.op === undefined ? undefined : fill(s.op, v),
    out: s.out === undefined ? undefined : fill(s.out, v),
    lines: b?.lines?.map((l) => fill(l, v)),
    grid: b?.grid,
    digits: b?.digits,
    width: s.width,
  });
}

// x runs left to right by width; stack = same column as the box before it. y centres the box on `mid` unless s.y is set.
function place(stages, v, mid) {
  let next = 0;
  let last = 0;
  return stages.map((s) => {
    const { w, h } = sizeOf(s, v);
    const x = s.stack ? last : next;
    last = x;
    next = Math.max(next, x + w + GAP);
    return { ...s, x, y: s.y ?? mid - h / 2 };
  });
}

const aan = (n, tail) => ({
  label: `Add & Norm ${n}`,
  width: 220,
  op: "add, then normalise",
  out: `mean {{f.${tail}.mean${n}}}`,
});

// Dialog lines of an Add & Norm box: the sum, its mean and variance, the normalised row.
const addNorm = (p, n, sum, norm, key, d, what) => [
  String.raw`Add: ${what} = ${vec(`f.${p}.${sum}`, d)}`,
  `Mean {{f.${p}.mean${n}}}, variance {{f.${p}.var${n}}}`,
  `${norm}: ${vec(`f.${p}.${key}`, d)}`,
];

// Lines inside an Add & Norm box (short labels).
const anBody = (p, n, sum, out, d) => ({ lines: [`sum ${vec(`f.${p}.${sum}`, d)}`, `variance {{f.${p}.var${n}}}`, `norm ${vec(`f.${p}.${out}`, d)}`] });

/** Encoder layer: one source token. Heads run in two lanes, merge, then the two skip connections. */
export function encoderSpec(v) {
  const d = v.toyD;
  const nTok = v.toyN;
  const base = [
    {
      id: "enc-in",
      label: "Token row",
      width: 250,
      at: 0,
      op: "one source token",
      out: "token 1 of {{toyN}}",
      title: "Token row",
      body: (x) => ({ grid: one(x.f.pass.x), gridLabel: "Source token 1" }),
      lines: [String.raw`Source token 1 of {{toyN}}: $x$ = ${vec("f.pass.x", d)}`],
    },
    {
      id: "enc-h1",
      label: "Self-attention, head 1",
      width: 210,
      at: 1,
      op: "reads all tokens",
      out: `out ${vec("f.pass.h1out", v.pass.headDim)}`,
      title: "Self-attention, head 1",
      body: (x) => ({ lines: ["attention weights"], grid: one(x.f.pass.w1), hi: { col: top(x.pass.w1) }, gridLabel: "Head 1 weights over the source tokens" }),
      lines: [`Head 1 weights over the {{toyN}} source tokens: ${vec("f.pass.w1", nTok)}`, `Head 1 output row: ${vec("f.pass.h1out", v.pass.headDim)}`],
    },
    {
      id: "enc-h2",
      label: "Self-attention, head 2",
      width: 210,
      at: 1,
      stack: true,
      op: "reads all tokens",
      out: `out ${vec("f.pass.h2out", v.pass.headDim)}`,
      title: "Self-attention, head 2",
      body: (x) => ({ lines: ["attention weights"], grid: one(x.f.pass.w2), hi: { col: top(x.pass.w2) }, gridLabel: "Head 2 weights over the source tokens" }),
      lines: [`Head 2 weights over the {{toyN}} source tokens: ${vec("f.pass.w2", nTok)}`, `Head 2 output row: ${vec("f.pass.h2out", v.pass.headDim)}`],
    },
    {
      id: "enc-cat",
      label: "Concat + output matrix",
      width: 250,
      at: 2,
      op: "join, then multiply",
      out: "{{pass.nHeads}} × {{pass.headDim}} = {{toyD}}" ,
      title: "Concat + output matrix",
      body: (x) => ({ grid: one(x.f.pass.attn), gridLabel: "Self-attention output row" }),
      lines: [
        `Head 1: ${vec("f.pass.h1out", v.pass.headDim)}, head 2: ${vec("f.pass.h2out", v.pass.headDim)}`,
        `Joined: ${vec("f.pass.concat", d)}`,
        `After the output matrix: ${vec("f.pass.attn", d)}`,
      ],
    },
    {
      id: "enc-an1",
      ...aan(1, "pass"),
      at: 3,
      title: "Add & Norm 1",
      body: (x) => anBody("pass", 1, "sum1", "an1", d),
      lines: addNorm("pass", 1, "sum1", "Normalise", "an1", d, String.raw`$x + \mathrm{MHA}(x)$`),
    },
    {
      id: "enc-w",
      label: "Widen + ReLU",
      width: 170,
      at: 4,
      op: "{{toyD}} → {{toyHidden}}, negatives to 0",
      out: "{{pass.zeroed}} of {{toyHidden}} set to 0",
      title: "Widen + ReLU",
      body: (x) => ({ grid: col(x.f.pass.hidden), gridLabel: "Widened row after ReLU" }),
      lines: [
        String.raw`Widen: $xW_1 + b_1$ = ${vec("f.pass.pre", v.toyHidden)}`,
        String.raw`Keep the positives: $\max(0, xW_1 + b_1)$ = ${vec("f.pass.hidden", v.toyHidden)}`,
      ],
    },
    {
      id: "enc-n",
      label: "Narrow",
      width: 250,
      at: 5,
      op: "multiply, add bias",
      out: "{{toyHidden}} → {{toyD}}",
      title: "Narrow",
      body: (x) => ({ grid: one(x.f.pass.ffn), gridLabel: "Feed-forward output row" }),
      lines: [String.raw`Narrow: $hW_2 + b_2$ = ${vec("f.pass.ffn", d)}`],
    },
    {
      id: "enc-an2",
      ...aan(2, "pass"),
      at: 6,
      title: "Add & Norm 2",
      body: (x) => anBody("pass", 2, "sum2", "out", d),
      lines: addNorm("pass", 2, "sum2", "Layer output row", "out", d, String.raw`$x' + \mathrm{FFN}(x')$`),
    },
  ];
  const edges = [
    { id: "in-h1", source: "enc-in", target: "enc-h1", packet: "x: 1×{{toyD}}", at: 1 },
    { id: "in-h2", source: "enc-in", target: "enc-h2", packet: "x: 1×{{toyD}}", at: 1 },
    { id: "h1-cat", source: "enc-h1", target: "enc-cat", packet: "z: 1×{{pass.headDim}}", at: 2 },
    { id: "h2-cat", source: "enc-h2", target: "enc-cat", packet: "z: 1×{{pass.headDim}}", at: 2 },
    { id: "cat-an1", source: "enc-cat", target: "enc-an1", packet: "attn: 1×{{toyD}}", at: 3 },
    { id: "skip1", source: "enc-in", target: "enc-an1", route: "skip", fromSide: "top", toSide: "top", lift: SKIP_LIFT, packet: "skip: 1×{{toyD}}", at: 3 },
    { id: "an1-w", source: "enc-an1", target: "enc-w", packet: "x′: 1×{{toyD}}", at: 4 },
    { id: "w-n", source: "enc-w", target: "enc-n", packet: "h: 1×{{toyHidden}}", at: 5 },
    { id: "n-an2", source: "enc-n", target: "enc-an2", packet: "ffn: 1×{{toyD}}", at: 6 },
    { id: "skip2", source: "enc-an1", target: "enc-an2", route: "skip", fromSide: "top", toSide: "top", lift: SKIP_LIFT, packet: "skip: 1×{{toyD}}", at: 6 },
  ];
  return { base, edges, groups: [{ id: "enc-n-layers", label: "× N layers", nodeIds: base.slice(1).map((s) => s.id) }] };
}

/** Decoder layer: one target token. Masked self-attention, cross-attention fed by the encoder output, feed-forward. */
export function decoderSpec(v) {
  const d = v.toyD;
  const dp = "decPass";
  const base = [
    {
      id: "dec-in",
      label: "Target token",
      width: 250,
      at: 0,
      op: "one target token",
      out: "token {{decAt}} of {{toyM}}",
      title: "Target token",
      body: (x) => ({ grid: one(x.f.decPass.y), gridLabel: "Target token" }),
      lines: [String.raw`Target token {{decAt}} of {{toyM}}: $y$ = ${vec("f.decPass.y", d)}`],
    },
    {
      id: "dec-ms",
      label: "Masked self-attention",
      width: 250,
      at: 1,
      op: "reads itself and earlier tokens",
      out: "later tokens hidden: {{hiddenAhead}}",
      title: "Masked self-attention",
      body: (x) => ({
        lines: [`head 1 weights ${vec("f.decPass.w1", v.toyM)}`, `head 2 weights ${vec("f.decPass.w2", v.toyM)}`],
        grid: one(x.f.decPass.msa),
        gridLabel: "Masked self-attention output row",
      }),
      lines: [
        `Head 1 weights over the {{toyM}} target tokens: ${vec("f.decPass.w1", v.toyM)}`,
        `Head 2 weights over the {{toyM}} target tokens: ${vec("f.decPass.w2", v.toyM)}`,
        `Output row: ${vec("f.decPass.msa", d)}`,
      ],
    },
    {
      id: "dec-an1",
      ...aan(1, dp),
      at: 2,
      title: "Add & Norm 1",
      body: () => anBody(dp, 1, "sum1", "an1", d),
      lines: addNorm(dp, 1, "sum1", "Normalise", "an1", d, String.raw`$y + \mathrm{MaskedMHA}(y)$`),
    },
    {
      id: "dec-xa",
      label: "Cross-attention",
      width: 250,
      at: 3,
      op: "queries here, keys and values from the encoder",
      out: "reads {{toyN}} source tokens",
      title: "Cross-attention",
      body: (x) => ({
        lines: [`head 1 weights ${vec("f.decPass.xw1", v.toyN)}`, `head 2 weights ${vec("f.decPass.xw2", v.toyN)}`],
        grid: one(x.f.decPass.xa),
        gridLabel: "Cross-attention output row",
      }),
      lines: [
        `Head 1 weights over the {{toyN}} source tokens: ${vec("f.decPass.xw1", v.toyN)}`,
        `Head 2 weights over the {{toyN}} source tokens: ${vec("f.decPass.xw2", v.toyN)}`,
        `Output row: ${vec("f.decPass.xa", d)}`,
      ],
    },
    {
      id: "dec-an2",
      ...aan(2, dp),
      at: 4,
      title: "Add & Norm 2",
      body: () => anBody(dp, 2, "sum2", "an2", d),
      lines: addNorm(dp, 2, "sum2", "Normalise", "an2", d, String.raw`$y' + \mathrm{CrossMHA}(y')$`),
    },
    {
      id: "dec-w",
      label: "Widen + ReLU",
      width: 170,
      at: 5,
      op: "{{toyD}} → {{toyHidden}}, negatives to 0",
      out: "{{decPass.zeroed}} of {{toyHidden}} set to 0",
      title: "Widen + ReLU",
      body: (x) => ({ grid: col(x.f.decPass.hidden), gridLabel: "Widened row after ReLU" }),
      lines: [
        String.raw`Widen: $xW_1 + b_1$ = ${vec("f.decPass.pre", v.toyHidden)}`,
        String.raw`Keep the positives: $\max(0, xW_1 + b_1)$ = ${vec("f.decPass.hidden", v.toyHidden)}`,
      ],
    },
    {
      id: "dec-n",
      label: "Narrow",
      width: 250,
      at: 6,
      op: "multiply, add bias",
      out: "{{toyHidden}} → {{toyD}}",
      title: "Narrow",
      body: (x) => ({ grid: one(x.f.decPass.ffn), gridLabel: "Feed-forward output row" }),
      lines: [String.raw`Narrow: $hW_2 + b_2$ = ${vec("f.decPass.ffn", d)}`],
    },
    {
      id: "dec-an3",
      label: "Add & Norm 3",
      width: 220,
      at: 7,
      op: "add, then normalise",
      out: "mean {{f.decPass.mean3}}",
      title: "Add & Norm 3",
      body: () => anBody(dp, 3, "sum3", "out", d),
      lines: addNorm(dp, 3, "sum3", "Layer output row", "out", d, String.raw`$y'' + \mathrm{FFN}(y'')$`),
    },
  ];
  const memory = {
    id: "dec-mem",
    label: "Encoder output",
    width: 250,
    at: 0,
    lit: [3],
    op: "from the top encoder layer",
    out: "{{toyN}} rows of {{toyD}}",
    title: "Encoder output",
    body: (x) => ({ grid: x.f.decPass.memory, gridLabel: "Encoder output, one row per source token" }),
    lines: ["Keys and values for cross-attention are built from these {{toyN}} rows, one per source token."],
  };
  const edges = [
    { id: "in-ms", source: "dec-in", target: "dec-ms", packet: "y: 1×{{toyD}}", at: 1 },
    { id: "ms-an1", source: "dec-ms", target: "dec-an1", packet: "attn: 1×{{toyD}}", at: 2 },
    { id: "skip1", source: "dec-in", target: "dec-an1", route: "skip", fromSide: "top", toSide: "top", lift: SKIP_LIFT, packet: "skip: 1×{{toyD}}", at: 2 },
    { id: "an1-xa", source: "dec-an1", target: "dec-xa", packet: "Q: 1×{{toyD}}", at: 3 },
    { id: "mem-xa", source: "dec-mem", target: "dec-xa", fromSide: "top", toSide: "bottom", packet: "K, V: {{toyN}}×{{toyD}}", at: 3 },
    { id: "xa-an2", source: "dec-xa", target: "dec-an2", packet: "attn: 1×{{toyD}}", at: 4 },
    { id: "skip2", source: "dec-an1", target: "dec-an2", route: "skip", fromSide: "top", toSide: "top", lift: SKIP_LIFT, packet: "skip: 1×{{toyD}}", at: 4 },
    { id: "an2-w", source: "dec-an2", target: "dec-w", packet: "y″: 1×{{toyD}}", at: 5 },
    { id: "w-n", source: "dec-w", target: "dec-n", packet: "h: 1×{{toyHidden}}", at: 6 },
    { id: "n-an3", source: "dec-n", target: "dec-an3", packet: "ffn: 1×{{toyD}}", at: 7 },
    { id: "skip3", source: "dec-an2", target: "dec-an3", route: "skip", fromSide: "top", toSide: "top", lift: SKIP_LIFT, packet: "skip: 1×{{toyD}}", at: 7 },
  ];
  return { base, memory, edges, groups: [{ id: "dec-n-layers", label: "× N layers", nodeIds: base.slice(1).map((s) => s.id) }] };
}

// Encoder canvas: the two head lanes sit one above and one below the centre line; every other box centres on it.
function encoderStages(v) {
  const { base, edges, groups } = encoderSpec(v);
  const sizes = new Map(base.map((s) => [s.id, sizeOf(s, v).h]));
  const h1 = sizes.get("enc-h1");
  const isLane = (s) => s.id === "enc-h1" || s.id === "enc-h2";
  const mid = Math.max(Math.max(...base.filter((s) => !isLane(s)).map((s) => sizes.get(s.id))) / 2, h1 + ROW_AIR / 2);
  const lanes = { "enc-h1": mid - ROW_AIR / 2 - h1, "enc-h2": mid + ROW_AIR / 2 };
  return { stages: place(base.map((s) => (s.id in lanes ? { ...s, y: lanes[s.id] } : s)), v, mid), edges, groups };
}

// Decoder canvas: one row; the encoder output sits under the cross-attention box so no skip arc has to clear it.
function decoderStages(v) {
  const { base, memory, edges, groups } = decoderSpec(v);
  const tallest = Math.max(...base.map((s) => sizeOf(s, v).h));
  const placed = place(base, v, tallest / 2);
  const xa = placed.find((s) => s.id === "dec-xa");
  const mem = { ...memory, x: xa.x + xa.width / 2 - memory.width / 2, y: tallest + MEM_AIR };
  return { stages: [...placed, mem], edges, groups };
}

/** One layer as a Flow. kind "encoder" | "decoder"; step is the layer's own step (0 = first). */
export function BlockFlow({ kind, step, values, animate = true, label }) {
  const spec = useMemo(() => (kind === "encoder" ? encoderStages(values) : decoderStages(values)), [kind, values]);
  const active = useMemo(() => lit(spec.stages, spec.edges, spec.stages.length), [spec]);
  return <StageFlow stages={spec.stages} edges={spec.edges} groups={spec.groups} active={active} step={step} values={values} animate={animate} label={label} />;
}
