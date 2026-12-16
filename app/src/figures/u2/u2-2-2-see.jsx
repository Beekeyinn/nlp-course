import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { fmt } from "../../../../js/ui/format.js";
import { Flow } from "../Flow.jsx";
import { Matrix } from "../Matrix.jsx";
import { Marked } from "./u2-2-1-gram.jsx";

const BOX_W = 160;
const GAP = 130; // fits widest packet label centred on arrow

// Zero prints as plain 0 so the table reads cleanly.
const share = (p) => (p === 0 ? "0" : fmt(p));

// op = what box does (until its step); out = live result ({{x}} fills from bind(); Flow sub is text only).
// lines(v) = dialog rows built from live arrays.
const STAGES = [
  { id: "corpus", label: "Corpus", op: "training sentences", out: "{{exSentences}} sentences", title: "Corpus", lines: (v) => v.s.exCorpus },
  { id: "tokens", label: "Tokens + markers", op: "add start and end markers", out: "{{exTokens}} tokens", title: "Tokens and markers", lines: (v) => v.s.exTokenised },
  { id: "pairs", label: "Count C(pair)", op: "count every pair", out: "{{exPairKinds}} kinds of pair", title: "Pair counts", lines: (v) => v.s.exPairs.map((p, i) => `${p}: ${v.exPairC[i]}`) },
  { id: "hist", label: "Count C(first word)", op: "count first words", out: "{{exHistKinds}} first words", title: "First-word counts", lines: (v) => v.s.exHist.map((h, i) => `${h}: ${v.exCtx[i]}`) },
  {
    id: "divide",
    label: "Divide",
    op: "pair ÷ first word",
    out: "{{exPairKinds}} shares",
    title: "Divide",
    lines: (v) => v.s.exPairs.map((p, i) => `${p}: ${v.exPairC[i]} / ${v.exPairH[i]} = ${fmt(v.exPairP[i])}`),
  },
  {
    id: "table",
    label: "Probability table",
    op: "one row per first word",
    out: "{{exHistKinds}} rows",
    title: "Probability table",
    lines: (v) => v.s.exHist.map((h, i) => `Row ${h} adds up to ${fmt(v.exRowSums[i])}`),
  },
];

// Packet on each arrow = what the next box receives.
const PACKETS = ["{{exSentences}} sentences", "{{exTokens}} tokens", "{{exPairKinds}} pair counts", "{{exHistKinds}} history counts", "{{exPairKinds}} shares"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

// Table shows from the pair-count step on: counts, counts + totals, shares, shares + row sums.
const TABLES = [
  { step: 2, caption: "Pair counts", total: null },
  { step: 3, caption: "Pair counts with first-word counts", total: "First-word count" },
  { step: 4, caption: "Shares: pair count divided by first-word count", total: null },
  { step: 5, caption: "Shares with row sums", total: "Row sum" },
];

function Table({ step, v }) {
  const t = TABLES.find((x) => x.step === step);
  if (!t) return null;
  const shares = step >= 4;
  const rows = v.s.exHist.map((h, r) => {
    const cells = (shares ? v.exProbs[r].map(share) : v.exCounts[r].map(String)).concat(
      step === 3 ? [String(v.exCtx[r])] : step === 5 ? [fmt(v.exRowSums[r])] : [],
    );
    return { label: <Marked text={h} />, cells };
  });
  return (
    <Matrix
      caption={t.caption}
      corner="First word"
      columns={(t.total ? [...v.s.exVocab, t.total] : v.s.exVocab).map((w) => <Marked key={w} text={w} />)}
      rows={rows}
      highlight={step === 4 ? { row: v.exMark[0], col: v.exMark[1] } : undefined}
    />
  );
}

/** See-it figure for 2.2.2: counts to shares in six stages; a box shows its result once its step is reached, and the table grows beneath. */
export default function See222({ step = 0, values, animate = true }) {
  const nodes = useMemo(
    () =>
      STAGES.map((s, i) => ({
        id: s.id,
        label: s.label,
        sub: fill(step >= i ? s.out : s.op, values),
        position: { x: i * (BOX_W + GAP), y: 0 },
        math: {
          title: s.title,
          content: (
            <div>
              {s.lines(values).map((t, k) => (
                <p key={k}>
                  <Marked text={t} />
                </p>
              ))}
            </div>
          ),
        },
      })),
    [step, values],
  );
  const edges = useMemo(
    () => PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet: fill(packet, values) })),
    [values],
  );

  return (
    <div style={{ display: "grid", gap: "var(--sp-3)", minWidth: 0 }}>
      <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="From counts to probabilities, six stages" />
      <Table step={step} v={values} />
    </div>
  );
}
