// 10-mark answer trainer for exam Q1-Q3: Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1. Numbers from js/core.
import { attention, multiHeadScalar, peOmega, positionalEncoding } from "../../core/attention.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";
import { problems } from "./problems.js";

const given = (id) => problems.find((p) => p.id === id).given;

function q1() {
  const g = given("exam-q1");
  const e = attention(g.q, g.K, g.V);
  const hand = attention(g.q, g.K, g.V, { roundDigits: 4 });
  const plain = attention(g.q, g.K, g.V, { scale: false });
  const dk = g.q.length;
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("attention")} lets each token take a weighted blend of value vectors, with weights set by how well its ${dfn("query")} matches each ${dfn("key")}. In ${dfn("scaled dot-product attention")} the match score is the ${dfn("dot product", "dot product")} q·k divided by $\\sqrt{d_k}$.`, earn: "1 mark for the weighted-blend idea. 1 mark for dot-product scores divided by $\\sqrt{d_k}$." },
      { part: "Formula", marks: 2, text: "", tex: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)\v{V}`, inWords: "score, scale by $\\sqrt{d_k}$, softmax each row, blend the values.", earn: "1 mark for softmax of the scaled scores. 1 mark for multiplying by V and naming $d_k$." },
      {
        part: "Why √dₖ",
        marks: 3,
        text: `If the entries of q and k are independent with mean 0 and ${dfn("variance")} 1, then Var(q·k) = $d_k$, so scores grow like $\\sqrt{d_k}$. Large scores push ${dfn("softmax")} into ${dfn("saturation")}: one weight near 1, the rest near 0. The softmax slope a<sub>i</sub>(δ<sub>ij</sub> − a<sub>j</sub>) is then near 0, so the ${dfn("gradient")} vanishes and learning stalls. Dividing by $\\sqrt{d_k}$ brings the variance back to 1, keeps softmax sensitive and gradients usable. Here, without scaling, the weights would be ${fmtVec(plain.weights, 4)} instead of ${fmtVec(e.weights, 4)}.`,
        earn: "1 mark for Var(q·k) = $d_k$. 1 mark for saturation and vanishing gradient. 1 mark for $\\sqrt{d_k}$ restoring unit variance and stable gradients.",
      },
      { part: "Worked numeric", marks: 2, text: `$d_k$ = ${dk}. Scores q·K<sup>T</sup> = ${fmtVec(e.scores, 4)}. Scaled by √${dk} = ${fmt(Math.sqrt(dk), 4)}: ${fmtVec(e.scaled, 4)}. Softmax: ${fmtVec(e.weights, 4)}. Output = weights·V = ${fmtVec(hand.output, 4)} (exact value ${fmtVec(e.output, 4)}).`, earn: "1 mark for the weights. 1 mark for the output within ±0.001." },
      { part: "Conclusion", marks: 1, text: "Scaling by $\\sqrt{d_k}$ keeps scores at unit scale, so softmax stays out of saturation and training gradients stay stable.", earn: "1 mark for linking $\\sqrt{d_k}$ to gradient stability." },
    ],
    mistakes: [
      "Dividing by $d_k$ instead of $\\sqrt{d_k}$.",
      "Writing the formula but not saying why: 'for stability' alone earns nothing without the variance argument.",
      "Forgetting that the rows of K are the keys, so the scores are QKᵀ.",
      "Leaving softmax out, or not normalising so the weights add up to 1.",
      "Quoting weights rounded to 2 decimals, so the output is off by more than ±0.001.",
    ],
  };
}

function q2() {
  const g = given("exam-q2");
  const pe = positionalEncoding(g.pos, g.d);
  const angles = Array.from({ length: g.d / 2 }, (_, i) => g.pos * peOmega(i, g.d));
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("attention")} treats a sentence as a set: shuffle the words and each word's output stays the same. ${dfn("positional encoding")} adds a position-dependent vector to every ${dfn("embedding")} so the model can use word order.`, earn: "1 mark for attention being order-blind. 1 mark for PE being added to the embeddings." },
      { part: "Formula", marks: 2, text: "", tex: T`\pos{PE}_{(pos,2i)}=\sin\!\left(\dfrac{pos}{10000^{2i/d}}\right),\quad \pos{PE}_{(pos,2i+1)}=\cos\!\left(\dfrac{pos}{10000^{2i/d}}\right)`, inWords: "even dimensions take the sine, odd ones the cosine, of an angle that shrinks as i grows.", earn: "1 mark for sine on even and cosine on odd dimensions. 1 mark for the $10000^{2i/d}$ term." },
      {
        part: "Why sinusoids",
        marks: 3,
        text: `Values stay in [−1, 1]. There are no parameters to learn. Every position gets a distinct code from waves of many ${dfn("wavelength", "wavelengths")}. It works for any length, even longer than training (${dfn("extrapolation")}). PE(pos + k) is a fixed ${dfn("rotation")} of PE(pos), so attention can learn relative offsets easily.`,
        earn: "1 mark for bounded and parameter-free. 1 mark for unique codes at many frequencies, any length. 1 mark for the rotation or relative-position property.",
      },
      { part: "Worked numeric", marks: 2, text: `pos = ${g.pos}, d = ${g.d}. Pair i = 0: angle ${fmt(angles[0], 4)} rad gives sin = ${fmt(pe[0], 4)}, cos = ${fmt(pe[1], 4)}. Pair i = 1: angle ${g.pos}/${fmt(1 / peOmega(1, g.d), 0)} = ${fmt(angles[1], 4)} rad gives sin = ${fmt(pe[2], 4)}, cos = ${fmt(pe[3], 4)}. So PE = ${fmtVec(pe, 4)}.`, earn: "1 mark for correct angles (radians, divisor 1 and 100). 1 mark for the 4 values." },
      { part: "Conclusion", marks: 1, text: "Sinusoidal encodings give the model order information for free, bounded, and usable beyond the training length.", earn: "1 mark for a one-line conclusion tied to the advantage." },
    ],
    mistakes: [
      "Using degrees instead of radians. Switch the calculator to radian mode.",
      "Using 10000 as the divisor for the second pair when d = 4; it is $10000^{2/4}$ = 100.",
      "Starting positions or pair indices at 1.",
      "Writing all sines first, then all cosines. The layout is interleaved.",
      "Saying the encoding is concatenated to the embedding. It is added.",
    ],
  };
}

function q3() {
  const g = given("exam-q3");
  const r = multiHeadScalar(g.x, g.heads);
  const [a, b] = r.heads;
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("multi-head attention")} runs several attentions (${dfn("head", "heads")}) in parallel. Each has its own projection matrices W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>. Their outputs are ${dfn("concatenation", "concatenated")} and mixed by ${dfn("w_o", "W_O")}.`, earn: "1 mark for parallel heads with separate projections. 1 mark for concatenation and $W_O$." },
      { part: "Formula", marks: 2, text: "", tex: T`\mathrm{head}_i=\mathrm{Attention}(QW_Q^{(i)},KW_K^{(i)},VW_V^{(i)}),\quad \mathrm{MultiHead}=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)W_O`, inWords: "each head attends in its own subspace, then the results are joined and mixed.", earn: "1 mark for $\\mathrm{head}_i$. 1 mark for Concat and $W_O$." },
      {
        part: "Why several heads",
        marks: 3,
        text: `One head makes one softmax, so each token gets a single blend of values and one attention pattern. Separate projections let each head compare tokens in a different subspace, for example syntax in one head and meaning in another, and the concatenation keeps them all. With d<sub>k</sub> = d<sub>model</sub>/h the cost matches one full-width head, but the model can represent more relations at once. W<sub>O</sub> lets later layers combine them.`,
        earn: "1 mark for one head giving one pattern. 1 mark for different subspaces and relations. 1 mark for the same cost with more representational power.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `x = ${g.x}. Head 1: q = ${fmt(a.q, 0)}, k = ${fmt(a.k, 0)}, v = ${fmt(a.v, 0)}. There is one token, so softmax over the single score ${fmt(a.score, 0)} is exactly ${fmt(a.weight, 0)}, and the output is ${fmt(a.output, 0)}. Head 2: q = ${fmt(b.q, 0)}, k = ${fmt(b.k, 0)}, v = ${fmt(b.v, 0)}, score ${fmt(b.score, 0)}, weight ${fmt(b.weight, 0)}, output ${fmt(b.output, 0)}. Concatenate: ${fmtVec(r.concat, 0)}.`,
        earn: "1 mark for each head's output. State that the single-token softmax is 1.",
      },
      { part: "Conclusion", marks: 1, text: "Several heads give several views of the same tokens at the same cost, which raises representational power.", earn: "1 mark for the link to representational power." },
    ],
    mistakes: [
      `Treating the scores ${fmt(a.score, 0)} and ${fmt(b.score, 0)} as the answer. With one token, the weight is ${fmt(a.weight, 0)} and the output is v.`,
      "Taking a softmax across the two heads. Each head has its own softmax.",
      `Adding the head outputs (${fmt(r.concat[0] + r.concat[1], 0)}) instead of concatenating them (${fmtVec(r.concat, 0)}).`,
      "Applying a $W_O$ that the question does not give.",
      "Giving only 'different heads learn different things' with no reason such as separate projections.",
    ],
  };
}

export function buildTrainer(body, env) {
  const sets = [
    ["Q1 Scaled attention", q1()],
    ["Q2 Positional encoding", q2()],
    ["Q3 Multi-head", q3()],
  ];
  const panels = sets.map(([, data]) => {
    const panel = h("div", { class: "tr-panel" });
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return panel;
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: sets.map(([label], i) => ({ label, panel: panels[i] })) });
}
