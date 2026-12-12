// Prose sections: idea, core theory (formulas, derivations, variant notes, sources), pitfalls. The shell page nav replaces the old jump bar.
import { attention, multiHeadScalar, peOmega, positionalEncoding, scoresToWeights, sinDeg, softmax } from "../../core/attention.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";

export function buildIdea(body, env) {
  const { ctx } = env;
  const { intuition, prose } = ctx.sections;
  intuition(
    body,
    `Picture a library. You carry a question (the ${dfn("query")}). Every book has a label (its ${dfn("key")}) and contents (its ${dfn("value")}). You compare your question with each label, then read a blend of the books, borrowing most from the best matches. ${dfn("attention")} does this for every word in a sentence, all at once.`,
  );
  prose(body, "Start with the lab: it holds the exam's own numbers. Change any value and every number below follows.");
}

export function buildTheory(body, env) {
  const { ctx } = env;
  const { prose, source, collapsible } = ctx.sections;
  const { formula } = ctx.katex;

  prose(body, `${dfn("attention")} gives each ${dfn("token")} a weighted average of value vectors. The weights come from comparing its query with every key, scaled by √d_k and normalised by ${dfn("softmax")}.`);
  formula(
    body,
    T`\mathrm{Attention}(\q{Q},\k{K},\v{V})=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V}`,
    "score every query against every key, shrink by √d_k, block forbidden pairs with M, turn each row into shares that add up to 1, then blend the value rows with those shares.",
  );

  prose(body, `Why √d_k? If query and key entries are independent with mean 0 and ${dfn("variance")} 1, then Var(q·k) = d_k. Big scores cause ${dfn("saturation")}, the ${dfn("gradient")} ${dfn("vanishing gradient", "vanishes")}, and training stalls. Dividing by √d_k restores variance 1.`);
  formula(body, T`\operatorname{Var}(\q{q}\cdot\k{k})=\sum_{i=1}^{d_k}\operatorname{Var}(q_ik_i)=d_k\qquad\Rightarrow\qquad \operatorname{Var}\!\left(\dfrac{\q{q}\cdot\k{k}}{\sqrt{d_k}}\right)=1`, "adding d_k independent unit-variance terms gives variance d_k; dividing by √d_k gives variance 1 again.");
  formula(body, T`\dfrac{\partial a_i}{\partial z_j}=a_i(\delta_{ij}-a_j)`, "if one weight a_i is near 1 or near 0, this slope is near 0, so no learning signal gets through.");

  prose(body, `${dfn("multi-head attention", "Multi-head attention")} runs h attentions in parallel, each with its own ${dfn("projection", "projections")}, then ${dfn("concatenation", "concatenates")} and mixes them with ${dfn("w_o", "W_O")}. Each ${dfn("head")} can follow a different relation.`);
  formula(body, T`\mathrm{head}_i=\mathrm{Attention}(QW_q^{(i)},KW_k^{(i)},VW_v^{(i)}),\quad \mathrm{MultiHead}=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)\,W_O`, "each head attends in its own subspace; their outputs are placed side by side and mixed by W_O. Usually d_k = d_model / h.");

  prose(body, `Attention ignores word order, so we add a ${dfn("positional encoding")} to each ${dfn("embedding")}. ${dfn("sinusoidal", "Sine")} and cosine pairs at geometric ${dfn("wavelength", "wavelengths")} give every position a bounded code with no parameters, and any length works.`);
  formula(body, T`\pos{PE}_{(pos,2i)}=\sin\!\left(\dfrac{pos}{10000^{2i/d_{\text{model}}}}\right),\qquad \pos{PE}_{(pos,2i+1)}=\cos\!\left(\dfrac{pos}{10000^{2i/d_{\text{model}}}}\right)`, "even dimensions take a sine and odd dimensions the cosine of the same angle; pos and i both start at 0, and the angle is in radians.");

  prose(body, `A ${dfn("decoder")} blocks the future by adding −∞ before softmax (a ${dfn("causal mask")}). ${dfn("cross-attention")} takes queries from the decoder and keys and values from the ${dfn("encoder")}.`);
  formula(body, T`\mask{M}_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases},\qquad \mathrm{softmax}\!\left(\dfrac{Q_dK_e^{\top}}{\sqrt{d_k}}\right)V_e`, "a word may see itself and the past; for cross-attention no mask is needed because the whole source is known.");

  source(
    body,
    "class_materials/Transformer_Lecture_20_Slides.pdf p.15 (attention), p.5-11 (positional encoding), p.18 (multi-head), p.19-23 (masking, cross-attention), p.12-13 (encoder, decoder, model families); class_materials/sample questions.jpg Q1-Q3. Not covered in slides: the Var(q·k) = d_k derivation, the softmax Jacobian and the rotation property of PE (standard forms used).",
  );

  const dv = collapsible(body, "Show derivation: variance, Jacobian, rotation");
  formula(dv, T`\operatorname{Var}(q_ik_i)=E[q_i^2]\,E[k_i^2]-(E[q_i]E[k_i])^2=1\cdot1-0=1`, "each product has mean 0 and variance 1, and independent variances add, so d_k terms give d_k.");
  formula(dv, T`a_i=\dfrac{e^{z_i}}{\sum_k e^{z_k}}\;\Rightarrow\;\dfrac{\partial a_i}{\partial z_j}=a_i(\delta_{ij}-a_j)`, "the slope of one weight with respect to one score is a_i(1 − a_i) on the diagonal and −a_i a_j off it; at most 1/4.");
  formula(dv, T`\begin{bmatrix}\sin\omega(p{+}k)\\\cos\omega(p{+}k)\end{bmatrix}=\begin{bmatrix}\cos\omega k&\sin\omega k\\-\sin\omega k&\cos\omega k\end{bmatrix}\begin{bmatrix}\sin\omega p\\\cos\omega p\end{bmatrix}`, "the angle-addition formulas say that shifting by k rotates each (sin, cos) pair by ωk, whatever p is.");

  const vn = collapsible(body, "Variant notes: other conventions in the course");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> <code>transformer.pdf</code> p.3 uses columns for tokens (X is D by N) and softmax over columns, folds 1/√D into the weights, and sums heads instead of using W_O. This module follows the slides: rows are tokens, softmax runs along each row." }),
    h("p", { html: "<strong>Variant note B.</strong> The exam writes W_Q, W_K, W_V and d for d_model; the slides write W_q, W_k, W_v and d_model. Same objects." }),
    h("p", { html: "<strong>Variant note C.</strong> Some code stores PE as all sines then all cosines. The slides and exam interleave: [sin, cos, sin, cos, ...]. Use the interleaved form." }),
    h("p", { html: "<strong>Variant note D.</strong> The slides' figure normalises after each sub-layer (post-LN). Many modern models normalise before it (pre-LN)." }),
  );
}

export function buildPitfalls(body) {
  const r3 = multiHeadScalar(3, [{ wq: 2, wk: 1, wv: 1 }, { wq: 1, wk: 2, wv: 3 }]);
  const exact = attention([2, 1], [[1, 0], [0, 1]], [[3, 2], [1, 4]]);
  const hand = attention([2, 1], [[1, 0], [0, 1]], [[3, 2], [1, 4]], { roundDigits: 4 });
  const wrong = scoresToWeights(exact.scores, 2, { scale: false, temperature: 2 }).weights; // divide by d_k = 2 instead of sqrt(d_k)
  const items = [
    `<strong>Radians, not degrees.</strong> sin 2 is ${fmt(positionalEncoding(2, 4)[0], 4)} in radians but ${fmt(sinDeg(2), 4)} in degrees.`,
    `<strong>Off-by-one in the PE exponent.</strong> For d_model = 4 the second pair divides by ${fmt(1 / peOmega(1, 4), 0)}, not 10000. Positions and pair indices start at 0.`,
    `<strong>Single token.</strong> Softmax over one score is exactly ${fmt(r3.heads[0].weight, 4)}, so scores of ${fmt(r3.heads[0].score, 0)} and ${fmt(r3.heads[1].score, 0)} do not matter. Output = value.`,
    `<strong>Hand rounding.</strong> Rounding weights to 4 decimals first gives ${fmtVec(hand.output, 4)}; exact is ${fmtVec(exact.output, 4)}. Both are within ±0.001.`,
    `<strong>√d_k, not d_k.</strong> Dividing by d_k instead gives weights ${fmtVec(wrong, 4)} rather than ${fmtVec(exact.weights, 4)}.`,
    "<strong>Mask with −∞, not 0.</strong> Adding 0 blocks nothing. Mask before softmax, never after, or rows stop adding up to 1.",
    `<strong>Fully masked row.</strong> Softmax over only −∞ gives ${String(softmax([-Infinity, -Infinity])[0])}. Keep at least one allowed key per row.`,
    "<strong>Row versus column.</strong> The slides use one row per token and softmax along each row. <code>transformer.pdf</code> uses columns.",
    "<strong>Add versus concatenate.</strong> Position codes are added to embeddings. Heads are concatenated, then mixed by W_O.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
