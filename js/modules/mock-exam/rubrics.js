// Marking schemes for sample-paper Q1-Q3, which the attention module keeps private in its trainer. Node-safe, numbers from js/core.
import { attention, multiHeadScalar, peOmega, positionalEncoding } from "../../core/attention.js";
import { dfn } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";

function q1(g) {
  const e = attention(g.q, g.K, g.V);
  const hand = attention(g.q, g.K, g.V, { roundDigits: 4 });
  const dk = g.q.length;
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("attention")} gives each token a weighted blend of value vectors; the weights come from query-key dot products divided by √d<sub>k</sub> and passed through ${dfn("softmax")}.`, earn: "1 mark: weighted blend of values. 1 mark: dot-product scores divided by $\\sqrt{d_k}$." },
      { part: "Formula", marks: 2, text: "", tex: String.raw`\mathrm{Attention}(Q,K,V)=\mathrm{softmax}\!\left(\dfrac{QK^{\top}}{\sqrt{d_k}}\right)V`, inWords: "score, scale by $\\sqrt{d_k}$, softmax each row, blend the values.", earn: "1 mark: softmax of the scaled scores. 1 mark: multiplied by V, $d_k$ named." },
      { part: "Why √dₖ", marks: 3, text: `For unit-variance entries Var(q·k) = d<sub>k</sub>, so scores grow like √d<sub>k</sub>. Large scores push softmax into ${dfn("saturation")}: one weight near 1, the rest near 0, the softmax slope near 0 and the ${dfn("gradient")} vanishes. Dividing by √d<sub>k</sub> restores unit variance and keeps gradients usable.`, earn: "1 mark: Var(q·k) = $d_k$. 1 mark: saturation and vanishing gradient. 1 mark: $\\sqrt{d_k}$ restores unit variance, stable gradients." },
      { part: "Worked numeric", marks: 2, text: `d<sub>k</sub> = ${dk}. Scores ${fmtVec(e.scores, 4)}; scaled ${fmtVec(e.scaled, 4)}; weights ${fmtVec(e.weights, 4)}; output ${fmtVec(hand.output, 4)} (exact ${fmtVec(e.output, 4)}).`, earn: "Marked from your numbers: weights and output within ±0.001." },
      { part: "Conclusion", marks: 1, text: "Scaling keeps scores at unit size, so softmax stays sensitive and training gradients stay stable.", earn: "1 mark: links $\\sqrt{d_k}$ to gradient stability." },
    ],
    mistakes: ["Dividing by $d_k$ instead of $\\sqrt{d_k}$.", "Saying 'for stability' with no variance argument.", "Forgetting that the rows of K are the keys, so the scores are Q Kᵀ."],
  };
}

function q2(g) {
  const pe = positionalEncoding(g.pos, g.d);
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `Attention treats a sentence as a set, so shuffling words leaves each output unchanged. A ${dfn("positional encoding")} is a position-dependent vector added to every ${dfn("embedding")} so word order can be used.`, earn: "1 mark: attention ignores order. 1 mark: PE added to embeddings." },
      { part: "Formula", marks: 2, text: "", tex: String.raw`PE_{(pos,2i)}=\sin\!\left(\dfrac{pos}{10000^{2i/d}}\right),\quad PE_{(pos,2i+1)}=\cos\!\left(\dfrac{pos}{10000^{2i/d}}\right)`, inWords: "even dimensions take a sine, odd dimensions the cosine, of an angle that shrinks as i grows.", earn: "1 mark: sine on even, cosine on odd dimensions. 1 mark: the $10000^{2i/d}$ term." },
      { part: "Why sinusoids", marks: 3, text: `Values stay in [−1, 1]; no parameters are learned; every position gets a distinct code from waves of many ${dfn("wavelength", "wavelengths")}; any length works; PE(pos + k) is a fixed rotation of PE(pos), so relative offsets are easy to learn.`, earn: "1 mark: bounded and parameter-free. 1 mark: unique codes, any length. 1 mark: rotation or relative-position property." },
      { part: "Worked numeric", marks: 2, text: `pos = ${g.pos}, d = ${g.d}: angles ${fmt(g.pos * peOmega(0, g.d), 4)} and ${fmt(g.pos * peOmega(1, g.d), 4)} radians, so PE = ${fmtVec(pe, 4)}.`, earn: "Marked from your numbers: all values within ±0.001." },
      { part: "Conclusion", marks: 1, text: "Sinusoidal codes give order information for free, bounded, and usable beyond the training length.", earn: "1 mark: a one-line conclusion tied to the advantage." },
    ],
    mistakes: ["Using degrees instead of radians.", "Dividing the second pair by 10000 instead of $10000^{2/4}$ = 100.", "Starting pos or i at 1.", "Concatenating instead of adding the encoding."],
  };
}

function q3(g) {
  const r = multiHeadScalar(g.x, g.heads);
  const [a, b] = r.heads;
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("multi-head attention")} runs several attentions in parallel, each with its own W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>; the outputs are ${dfn("concatenation", "concatenated")} and mixed by W<sub>O</sub>.`, earn: "1 mark: parallel heads with separate projections. 1 mark: concatenation and $W_O$." },
      { part: "Formula", marks: 2, text: "", tex: String.raw`\mathrm{head}_i=\mathrm{Attention}(QW_Q^{(i)},KW_K^{(i)},VW_V^{(i)}),\quad \mathrm{MultiHead}=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)W_O`, inWords: "each head attends in its own subspace; the results are joined and mixed.", earn: "1 mark: head_i. 1 mark: Concat and $W_O$." },
      { part: "Why several heads", marks: 3, text: "One head makes one softmax, so one blend and one attention pattern. Separate projections let each head compare tokens in a different subspace (for example syntax in one, meaning in another). With d<sub>k</sub> = d<sub>model</sub>/h the cost matches one full-width head but more relations are represented.", earn: "1 mark: one head gives one pattern. 1 mark: different subspaces and relations. 1 mark: same cost, more representational power." },
      { part: "Worked numeric", marks: 2, text: `x = ${g.x}. Head 1 has one token, so the softmax over the single score ${fmt(a.score, 0)} is exactly ${fmt(a.weight, 0)} and the output is v = ${fmt(a.output, 0)}. Head 2 gives ${fmt(b.output, 0)}. Concatenated: ${fmtVec(r.concat, 0)}.`, earn: "Marked from your numbers: both head outputs and the concatenation." },
      { part: "Conclusion", marks: 1, text: "Several heads give several views of the same tokens at the same cost, which raises representational power.", earn: "1 mark: link to representational power." },
    ],
    mistakes: ["Treating the scores as the answer: with one token the weight is 1 and the output is v.", "Adding the head outputs instead of concatenating them.", "Taking one softmax across the two heads."],
  };
}

const BY_ID = { "exam-q1": q1, "exam-q2": q2, "exam-q3": q3 };

/** Problem with a modelAnswer: its own, else a local scheme for the three sample-paper attention questions. */
export function withRubric(p) {
  if (Array.isArray(p.modelAnswer) && p.modelAnswer.length) return p;
  const make = BY_ID[p.id];
  return make && p.given ? { ...p, ...make(p.given) } : p;
}
