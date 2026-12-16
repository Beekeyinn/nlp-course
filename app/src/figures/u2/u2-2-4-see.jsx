import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

// op = what the box does (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "tokens",
    label: "Sentence + markers",
    op: "test sentence",
    out: "{{N}} predicted tokens",
    title: "Sentence + markers",
    lines: ["Test sentence: {{s.sentence}}", "With markers: {{s.tokens}}", "The start marker is context only: {{N}} tokens are predicted."],
  },
  {
    id: "pairs",
    label: "P(w | previous)",
    op: "look up each pair",
    out: "{{f.factors.0}}, {{f.factors.1}}, {{f.factors.2}}, {{f.factors.3}}",
    title: "P(w | previous)",
    lines: [
      "{{s.pair0}} = {{pairCounts.0.0}} / {{pairCounts.0.1}} = {{f.factors.0}}",
      "{{s.pair1}} = {{pairCounts.1.0}} / {{pairCounts.1.1}} = {{f.factors.1}}",
      "{{s.pair2}} = {{pairCounts.2.0}} / {{pairCounts.2.1}} = {{f.factors.2}}",
      "{{s.pair3}} = {{pairCounts.3.0}} / {{pairCounts.3.1}} = {{f.factors.3}}",
      "The product is {{f.prob}}.",
    ],
  },
  {
    id: "logs",
    label: "ln P",
    op: "take the logs",
    out: "{{f.logs.0}}, {{f.logs.1}}, {{f.logs.2}}, {{f.logs.3}}",
    title: "ln P",
    lines: [
      String.raw`$\ln$ {{f.factors.0}} = {{f.logs.0}}`,
      String.raw`$\ln$ {{f.factors.1}} = {{f.logs.1}}`,
      String.raw`$\ln$ {{f.factors.2}} = {{f.logs.2}}`,
      String.raw`$\ln$ {{f.factors.3}} = {{f.logs.3}}`,
      "Sum of the logs = {{f.logSum}}",
    ],
  },
  {
    id: "average",
    label: "Average, flip sign",
    op: "−(1/N) Σ ln P",
    out: "H = {{f.nats}}",
    title: "Average, flip sign",
    lines: [String.raw`$H$ = {{f.negLogSum}} / {{N}} = {{f.nats}} nats`, String.raw`$H$ in bits = {{f.bits}}`],
  },
  {
    id: "exp",
    label: "exp(H)",
    op: "e to the H",
    out: "{{f.pp}}",
    title: "exp(H)",
    lines: [String.raw`$e^{H}$ = {{f.pp}}`, String.raw`$2^{H}$ with H in bits = {{f.twoToH}}`],
  },
  {
    id: "result",
    label: "Perplexity",
    op: "read as choices",
    out: "about {{f.pp}} choices",
    title: "Perplexity",
    lines: [String.raw`$\mathrm{PP}$ = {{f.pp}}`, "The model is about as unsure as picking between {{f.pp}} equally likely words at each step."],
  },
];

// Packet on each arrow = what the next box receives.
const PACKETS = ["{{tokenCount}} tokens", "P: {{N}} numbers", "ln P: {{N}} numbers", "H: 1 number", "PP: 1 number"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

/** See-it figure for 2.2.4: six stages from the test sentence to perplexity; a box shows its result once its step is reached. */
export default function See224({ step = 0, values, animate = true }) {
  const edges = useMemo(
    () => PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet: fill(packet, values) })),
    [values],
  );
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
              {s.lines.map((t) => (
                <p key={t}>
                  <MathText text={fill(t, values)} />
                </p>
              ))}
            </div>
          ),
        },
      })),
    [step, values],
  );

  return <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="From test sentence to perplexity, six stages" />;
}
