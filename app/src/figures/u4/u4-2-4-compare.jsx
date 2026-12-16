import { Matrix } from "../Matrix.jsx";
import "./u4-2-4-compare.css";

/** Extra panel: the three position methods side by side. The learned-table size comes from js/core. */
export default function Compare424({ values }) {
  const { maxLen, learnedD, learnedParams } = values ?? {};
  if (![maxLen, learnedD, learnedParams].every(Number.isFinite)) return null;
  const rows = [
    { label: "Where it acts", cells: ["Added to the embeddings", "Added to the embeddings", "Turns q and k in every attention layer"] },
    { label: `Extra parameters (${maxLen} positions, width ${learnedD})`, cells: ["0", learnedParams.toLocaleString("en-US"), "0"] },
    { label: "Kind", cells: ["Absolute", "Absolute", "Relative"] },
    { label: "Longer than training", cells: ["Computable, quality not guaranteed", `No row past position ${maxLen}`, "Computable, quality not guaranteed"] },
    { label: "Seen in", cells: ["Original Transformer", "BERT, GPT-2", "LLaMA-style models"] },
  ];
  return (
    <section className="u424c" role="group" aria-label="Position methods compared">
      <Matrix caption="Position methods compared" corner="Criterion" columns={["Sinusoidal", "Learned", "Rotary (RoPE)"]} rows={rows} />
    </section>
  );
}
