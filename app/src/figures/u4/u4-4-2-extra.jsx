import { useId } from "react";
import { Matrix } from "../Matrix.jsx";
import "./u4-4-2-extra.css";

const num = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

/** Extra Intuition panel for 4.4.2: the three families side by side, with the pretraining objectives run on one sentence. */
export default function Extra442({ values }) {
  const uid = useId();
  const f = values?.f;
  if (!f?.mlmInput) return null;

  const n = num(values.n, 4);
  const total = n * n;
  const masked = num(values.mlmAt?.length);
  const words = num(values.spanTokens);

  const rows = [
    { label: "Models", cells: ["BERT", "GPT, Llama", "T5, translation models"] },
    { label: "Attention", cells: ["Bidirectional", "Causal", "Bidirectional encoder; causal decoder plus cross-attention"] },
    {
      label: `Pairs for ${n} tokens`,
      cells: [`${values.fullPairs} of ${total}`, `${values.causalPairs} of ${total}`, `${values.allPairs} (${values.encPairs} + ${values.decPairs} + ${values.crossPairs})`],
    },
    { label: "Pretraining objective", cells: ["Masked language modelling", "Next-token prediction", "Span corruption"] },
    { label: "Model reads", cells: [f.mlmInput, f.clmInput, `Encoder: ${f.spanInput}`] },
    {
      label: "Model predicts",
      cells: [`${f.mlmTarget} (${masked} of ${words} tokens)`, `Each next token (${words - 1} predictions)`, `Decoder: ${f.spanTarget}`],
    },
    { label: "Typical tasks", cells: ["Classification, tagging, retrieval", "Writing text, chat, instructions", "Translation, summarisation"] },
  ];

  return (
    <div role="group" aria-labelledby={`${uid}-cmp`} className="u442x">
      <p id={`${uid}-cmp`} className="u442x-title">
        The three families side by side
      </p>
      <Matrix caption="Encoder-only, decoder-only and encoder-decoder compared" columns={["Encoder-only", "Decoder-only", "Encoder-decoder"]} rows={rows} corner="Criterion" />
    </div>
  );
}
