import { useMemo } from "react";
import { StageFlow } from "../StageFlow.jsx";
import { lit } from "./transformer-block.jsx";

const GAP = 96; // fits "K, V: 4×4" beside the arrow

// Stacks bottom to top. cols 0 enc-only, 1 dec-only, 2 enc, 3 dec. at = reach step, lit = lit steps (0 full, 1 causal, 2 blocked, 3 cross, 4 all).
function stagesFor(blocked) {
  const causalSub = blocked ? "{{causalPairs}} visible, {{blockedPairs}} hidden" : "{{causalPairs}} pairs";
  return [
    { id: "a-in", label: "Tokens", col: 0, row: 3, at: 0, op: "{{n}} tokens", out: "{{n}} tokens", title: "Tokens", lines: ["{{n}} tokens go in, one row each."] },
    {
      id: "a-layer",
      label: "Encoder-only layers (BERT)",
      col: 0,
      row: 2,
      at: 0,
      lit: [0, 4],
      op: "{{n}} × {{n}}",
      out: "{{fullPairs}} pairs",
      title: "Encoder-only layers",
      body: (v) => ({ grid: v.f.fullMask, gridLabel: "Full grid, 1 means the token can read that token" }),
      lines: [String.raw`$n^{2}$ = {{n}}·{{n}} = {{fullPairs}} visible pairs`, "Every token reads every token, so the grid is all 1."],
    },
    { id: "a-out", label: "Token vectors", col: 0, row: 1, at: 0, op: "one per token", out: "{{n}} rows", title: "Token vectors", lines: ["{{n}} vectors come out, one for each token."] },

    { id: "b-in", label: "Tokens", col: 1, row: 3, at: 1, op: "{{n}} tokens", out: "{{n}} tokens", title: "Tokens", lines: ["{{n}} tokens go in, one row each."] },
    {
      id: "b-layer",
      label: "Decoder-only layers (GPT)",
      col: 1,
      row: 2,
      at: 1,
      lit: [1, 2, 4],
      op: "on and below the diagonal",
      out: causalSub,
      title: "Decoder-only layers",
      body: (v) => ({ grid: v.f.causalMask, gridLabel: "Causal grid, 1 means the token can read that token, 0 means blocked" }),
      lines: [
        "Visible per row: {{causalRows.0}}, {{causalRows.1}}, {{causalRows.2}}, {{causalRows.3}}",
        String.raw`$\frac{n(n+1)}{2}$ = {{n}}·{{nPlus1}} / 2 = {{causalPairs}}`,
        "{{fullPairs}} − {{causalPairs}} = {{blockedPairs}} pairs above the diagonal are blocked.",
      ],
    },
    { id: "b-out", label: "Next-word scores", col: 1, row: 1, at: 1, op: "one per token", out: "{{n}} rows", title: "Next-word scores", lines: ["Each position scores the word that follows it."] },

    { id: "c-src", label: "Source tokens", col: 2, row: 3, at: 3, op: "{{nSrc}} tokens", out: "{{nSrc}} tokens", title: "Source tokens", lines: ["{{nSrc}} source tokens go in, one row each."] },
    {
      id: "c-enc",
      label: "Encoder layers (T5)",
      col: 2,
      row: 2,
      at: 3,
      op: "{{nSrc}} × {{nSrc}}",
      out: "{{encPairs}} pairs",
      title: "Encoder layers",
      body: (v) => ({ grid: v.f.srcMask, gridLabel: "Source grid, 1 means the token can read that token" }),
      lines: [String.raw`$n^{2}$ = {{nSrc}}·{{nSrc}} = {{encPairs}} visible pairs`],
    },
    { id: "c-mem", label: "Encoder output", col: 2, row: 1, at: 3, op: "one per source token", out: "{{nSrc}} rows", title: "Encoder output", lines: ["{{nSrc}} rows of keys and values for the decoder to read."] },

    { id: "c-tgt", label: "Target tokens", col: 3, row: 3, at: 3, op: "{{nTgt}} tokens", out: "{{nTgt}} tokens", title: "Target tokens", lines: ["{{nTgt}} target tokens go in, one row each."] },
    {
      id: "c-ms",
      label: "Masked self-attention",
      col: 3,
      row: 2,
      at: 3,
      op: "{{nTgt}} × {{nTgt}}, causal",
      out: "{{decPairs}} pairs",
      title: "Masked self-attention",
      body: (v) => ({ grid: v.f.tgtMask, gridLabel: "Target grid, 1 means the token can read that token, 0 means blocked" }),
      lines: [String.raw`$\frac{n(n+1)}{2}$ = {{nTgt}}·({{nTgt}}+1) / 2 = {{decPairs}} visible pairs`],
    },
    {
      id: "c-xa",
      label: "Cross-attention",
      col: 3,
      row: 1,
      at: 3,
      lit: [3, 4],
      op: "target × source",
      out: "{{crossPairs}} pairs",
      title: "Cross-attention",
      body: (v) => ({ grid: v.f.crossMask, gridLabel: "Cross grid, rows are target tokens, columns are source tokens, 1 means readable" }),
      lines: [String.raw`$n_q\,n_k$ = {{nTgt}}·{{nSrc}} = {{crossPairs}}`, "Every target token reads every source token, so the grid is all 1."],
    },
    { id: "c-out", label: "Next-word scores", col: 3, row: 0, at: 3, op: "one per target token", out: "{{nTgt}} rows", title: "Next-word scores", lines: ["Each target position scores the word that follows it."] },

    {
      id: "total",
      label: "One layer of each",
      col: 99,
      x: 0,
      row: 0,
      width: 2 * 160 + GAP,
      at: 4,
      op: "add the three",
      out: "{{encPairs}} + {{decPairs}} + {{crossPairs}} = {{allPairs}} pairs",
      title: "One layer of each",
      lines: ["encoder {{encPairs}} + decoder {{decPairs}} + cross {{crossPairs}} = {{allPairs}}"],
    },
  ];
}

const up = { fromSide: "top", toSide: "bottom" }; // data flows up the stack
const EDGES = [
  { id: "a1", source: "a-in", target: "a-layer", ...up, packet: "{{n}} rows", at: 0 },
  { id: "a2", source: "a-layer", target: "a-out", ...up, packet: "{{n}} rows", at: 0 },
  { id: "b1", source: "b-in", target: "b-layer", ...up, packet: "{{n}} rows", at: 1 },
  { id: "b2", source: "b-layer", target: "b-out", ...up, packet: "{{n}} rows", at: 1 },
  { id: "c1", source: "c-src", target: "c-enc", ...up, packet: "{{nSrc}} rows", at: 3 },
  { id: "c2", source: "c-enc", target: "c-mem", ...up, packet: "{{nSrc}} rows", at: 3 },
  { id: "c3", source: "c-tgt", target: "c-ms", ...up, packet: "{{nTgt}} rows", at: 3 },
  { id: "c4", source: "c-ms", target: "c-xa", ...up, packet: "{{nTgt}} rows", at: 3 },
  { id: "c5", source: "c-mem", target: "c-xa", packet: "K, V: {{nSrc}}×{{nSrc}}", at: 3, lit: [3, 4] },
  { id: "c6", source: "c-xa", target: "c-out", ...up, packet: "{{nTgt}} rows", at: 3 },
];

// One repeat frame per stack: its layer boxes run N times.
const GROUPS = [
  { id: "ga", label: "× N layers", nodeIds: ["a-layer"] },
  { id: "gb", label: "× N layers", nodeIds: ["b-layer"] },
  { id: "gc", label: "× N layers", nodeIds: ["c-enc"] },
  { id: "gd", label: "× N layers", nodeIds: ["c-ms", "c-xa"] },
];

/** See-it figure for 4.4.2: encoder-only, decoder-only and encoder-decoder stacks with their mask grids; the counts appear as each is reached. */
export default function See442({ step = 0, values, animate = true }) {
  const blocked = step >= 2;
  const stages = useMemo(() => stagesFor(blocked), [blocked]);
  const active = useMemo(() => lit(stages, EDGES, stages.length), [stages]);
  return (
    <>
      <StageFlow
        stages={stages}
        edges={EDGES}
        groups={GROUPS}
        active={active}
        step={step}
        values={values}
        gap={GAP}
        rowGap={56}
        animate={animate}
        label="Three model families as stacks, with their attention grids"
      />
      <p className="flow-hint">In each grid a row is a token that reads and a column is a token it can read: 1 can read, 0 is blocked.</p>
    </>
  );
}
