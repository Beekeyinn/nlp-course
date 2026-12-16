import { StageFlow } from "../StageFlow.jsx";

// op = what the box does (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind(). Seven boxes = the seven steps.
const STAGES = [
  {
    id: "setup",
    label: "Set up",
    op: "e, u⁺, u⁻",
    out: "1 real, 1 random",
    title: "Set up",
    body: (v) => ({
      grid: [["e", ...v.f.e], ["u⁺", ...v.f.uPos], ["u⁻", ...v.f.uNeg]],
      gridLabel: "Vectors before the update",
      lines: ["learning rate " + v.f.lr],
    }),
    lines: [
      String.raw`$\mathbf e$ = [{{e.0}}, {{e.1}}]`,
      String.raw`$\mathbf u^{+}$ = [{{uPos.0}}, {{uPos.1}}], label 1`,
      String.raw`$\mathbf u^{-}$ = [{{uNeg.0}}, {{uNeg.1}}], label 0`,
      "Learning rate {{lr}}.",
    ],
  },
  {
    id: "scores",
    label: "Scores",
    op: "e · u",
    out: "{{f.scores.0}}, {{f.scores.1}}",
    title: "Scores",
    body: (v) => ({ grid: [["s⁺", v.f.scores[0]], ["s⁻", v.f.scores[1]]], gridLabel: "Scores" }),
    lines: [
      String.raw`$s_{+}$ = {{e.0}}·({{uPos.0}}) + {{e.1}}·({{uPos.1}}) = {{f.scores.0}}`,
      String.raw`$s_{-}$ = {{e.0}}·({{uNeg.0}}) + {{e.1}}·({{uNeg.1}}) = {{f.scores.1}}`,
    ],
  },
  {
    id: "sigmoid",
    label: "Sigmoid",
    op: "σ(score)",
    out: "{{f.probs.0}}, {{f.probs.1}}",
    title: "Sigmoid",
    body: (v) => ({ grid: [["p⁺", v.f.probs[0]], ["p⁻", v.f.probs[1]]], gridLabel: "Probabilities" }),
    lines: [
      String.raw`$p_{+}$ = $\sigma$({{f.scores.0}}) = {{f.probs.0}}`,
      String.raw`$p_{-}$ = $\sigma$({{f.scores.1}}) = {{f.probs.1}}`,
    ],
  },
  {
    id: "loss",
    label: "Loss",
    op: "−ln p⁺, −ln(1 − p⁻)",
    out: "J = {{f.loss}}",
    title: "Loss",
    body: (v) => ({ grid: [["−ln p⁺", v.f.terms[0]], ["−ln(1 − p⁻)", v.f.terms[1]]], gridLabel: "Loss terms", lines: ["J = " + v.f.loss] }),
    lines: [
      String.raw`$-\ln p_{+}$ = {{f.terms.0}}`,
      String.raw`$-\ln(1-p_{-})$ = {{f.terms.1}}`,
      String.raw`$J$ = {{f.terms.0}} + {{f.terms.1}} = {{f.loss}} (the terms are rounded)`,
    ],
  },
  {
    id: "errors",
    label: "Errors",
    op: "p − label",
    out: "{{f.g.0}}, {{f.g.1}}",
    title: "Errors",
    body: (v) => ({ grid: [["g⁺", v.f.g[0]], ["g⁻", v.f.g[1]]], gridLabel: "Errors, probability minus label" }),
    lines: [String.raw`$g_{+}$ = {{f.probs.0}} − 1 = {{f.g.0}}`, String.raw`$g_{-}$ = {{f.probs.1}} − 0 = {{f.g.1}}`],
  },
  {
    id: "gradient",
    label: "Gradient",
    op: "Σ g · u",
    out: "[{{f.gE.0}}, {{f.gE.1}}]",
    title: "Gradient",
    body: (v) => ({ grid: [["g⁺u⁺", ...v.f.gradParts[0]], ["g⁻u⁻", ...v.f.gradParts[1]], ["sum", ...v.f.gE]], gridLabel: "Weighted vectors and their sum" }),
    lines: [
      String.raw`$g_{+}\mathbf u^{+}$ = [{{f.gradParts.0.0}}, {{f.gradParts.0.1}}]`,
      String.raw`$g_{-}\mathbf u^{-}$ = [{{f.gradParts.1.0}}, {{f.gradParts.1.1}}]`,
      "Sum = [{{f.gE.0}}, {{f.gE.1}}].",
    ],
  },
  {
    id: "update",
    label: "Update",
    op: "vector − rate · gradient",
    out: "e = [{{f.newE.0}}, {{f.newE.1}}]",
    title: "Update",
    body: (v) => ({
      grid: [
        ["e", ...v.f.e, "→", ...v.f.newE],
        ["u⁺", ...v.f.uPos, "→", ...v.f.newUPos],
        ["u⁻", ...v.f.uNeg, "→", ...v.f.newUNeg],
      ],
      gridLabel: "Each vector, before then after",
      lines: ["loss " + v.f.loss + " → " + v.f.lossAfter],
    }),
    lines: [
      String.raw`$\mathbf e'$ = [{{f.newE.0}}, {{f.newE.1}}]`,
      String.raw`$\mathbf u^{+}$ becomes [{{f.newUPos.0}}, {{f.newUPos.1}}]`,
      String.raw`$\mathbf u^{-}$ becomes [{{f.newUNeg.0}}, {{f.newUNeg.1}}]`,
      "Loss with the new vectors: {{f.lossAfter}}.",
    ],
  },
];

// Packet on each arrow = what the next box receives; d = vector length, k + 1 = one real word plus k random ones.
const PACKETS = ["e, u [d]", "s [k + 1]", "p [k + 1]", "J, p", "g [k + 1]", "∂J/∂e [d]"];

/** See-it figure for 2.4.3: one negative-sampling update in seven stages; the vectors before and after sit inside the boxes. */
export default function See443({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="One negative-sampling update, seven stages" />;
}
