import { Matrix } from "../Matrix.jsx";
import FamilyFlow from "./family-flow.jsx";

/** See-it figure for 5.2.3: the toy LLaMA layer on the shared sentence, one stage per step (9 steps); the T5 span example sits under it and does not step. */
export default function See523({ step = 0, values, animate = true }) {
  const { s } = values;
  const rows = [
    { label: "Original tokens", cells: [s.spanFull] },
    { label: "Hidden spans", cells: [values.spanHidden.join(" | ")] },
    { label: "Encoder input", cells: [s.spanInput] },
    { label: "Decoder target", cells: [s.spanTarget] },
  ];
  return (
    <div className="fam">
      <FamilyFlow kind="llama" step={step} animate={animate} data={values.fam} label={`LLaMA toy layer: ${s.famTokens}`} />
      <Matrix caption="T5 span corruption example" columns={["Tokens"]} rows={rows} />
    </div>
  );
}
