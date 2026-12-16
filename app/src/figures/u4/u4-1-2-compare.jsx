import { seq2seqAttention } from "../../../../js/core/additive.js";
import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";

const COLUMNS = ["Additive (Bahdanau)", "Dot product (Luong)", "Scaled dot product (Transformer)"];
const list = (v) => `[${v.map((x) => fmt(x)).join(", ")}]`;

/** Intuition figure part: the three scores side by side. Parameter counts and weights come from js/core. */
export default function Compare412({ values }) {
  const { s, H, addW, params, paramsBig, bigSize, size } = values.s2s;
  const w = ["additive", "dot", "scaled"].map((k) => seq2seqAttention(s, H, k, addW).weights);
  const rows = [
    { label: "Score", cells: [String.raw`$\mathbf{v}^{\top}\tanh(W_s s + W_h h)$`, String.raw`$s \cdot h$`, String.raw`$s \cdot h \,/\, \sqrt{d_k}$`] },
    { label: `Extra parameters, size ${size}`, cells: [String(params), "0", "0"] },
    { label: `Extra parameters, size ${bigSize}`, cells: [String(paramsBig), "0", "0"] },
    { label: "Same size needed for the two vectors", cells: ["No: the matrices map both", "Yes", "Yes"] },
    { label: "All scores computed by", cells: ["A small network for every pair", "One matrix product", "One matrix product"] },
    { label: "Weights on the three source states", cells: w.map(list) },
    { label: "Introduced in", cells: ["Bahdanau et al. 2014", "Luong et al. 2015", "Vaswani et al. 2017"] },
  ];
  return <Matrix caption="Three ways to score a decoder state against the source states" columns={COLUMNS} rows={rows} corner="Property" />;
}
