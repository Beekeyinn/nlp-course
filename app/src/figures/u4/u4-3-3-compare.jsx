import { Matrix } from "../Matrix.jsx";
import "./u4-3-3-compare.css";

/** Extra panel: padding-masked, causal and cross attention side by side. Table sizes and open pairs come from js/core. */
export default function Compare433({ values }) {
  const { wide, cmp } = values ?? {};
  if (!wide || !cmp || ![wide.nq, wide.nk, cmp.causalOpen, cmp.causalTotal, cmp.crossOpen].every(Number.isFinite)) return null;
  const rows = [
    { label: "Q comes from", cells: ["The same sequence", "The decoder's own tokens", "The decoder"] },
    { label: "K and V come from", cells: ["The same sequence", "The decoder's own tokens", "The encoder output"] },
    { label: `Weight table (${wide.nq} decoder tokens, ${wide.nk} source tokens)`, cells: [`${wide.nq} by ${wide.nq}`, `${wide.nq} by ${wide.nq}`, `${wide.nq} by ${wide.nk}`] },
    { label: "Mask", cells: ["Minus infinity on the pad keys", "Minus infinity above the diagonal", "None; padding only"] },
    { label: "Open pairs", cells: ["All but the pad keys", `${cmp.causalOpen} of ${cmp.causalTotal}`, `${cmp.crossOpen} of ${cmp.crossOpen}`] },
    { label: "Where used", cells: ["Any layer over padded batches", "Decoder self-attention", "Decoder layer, after self-attention"] },
  ];
  return (
    <section className="u433c" role="group" aria-label="Masked, causal and cross attention compared">
      <Matrix caption="Masked, causal and cross attention compared" corner="Criterion" columns={["Padding-masked", "Causal self-attention", "Cross-attention"]} rows={rows} />
    </section>
  );
}
