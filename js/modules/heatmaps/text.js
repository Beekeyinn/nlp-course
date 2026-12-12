// Prose sections: idea, core theory (formulas, derivation, variant notes, sources), pitfalls.
import { confusionAnswer, Q6_GIVEN } from "./q6.js";
import { correlationMatrix, cosine, normalise, valueToT } from "../../core/heatmaps.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";

export function buildIdea(body, env) {
  const { ctx } = env;
  const { intuition, prose } = ctx.sections;
  intuition(
    body,
    `Think of a spreadsheet with conditional formatting, or a weather map. Instead of reading a hundred numbers, you glance at a picture: strong colour where values are big, pale where they are small. A ${dfn("heatmap")} is that picture for any ${dfn("matrix")}: word counts, similarities, classifier errors, attention weights. The ${dfn("legend")} turns colour back into numbers.`,
  );
  prose(body, "Start with the lab: change a number and watch its cell change colour.");
}

export function buildTheory(body, env) {
  const { prose, source, collapsible } = env.ctx.sections;
  const { formula } = env.ctx.katex;

  prose(body, `A heatmap maps each cell of a matrix to a colour. The value is first rescaled to a strength t between 0 and 1; t then blends a low colour and a high colour. The ${dfn("legend")} shows that mapping.`);
  formula(
    body,
    T`t_{ij}=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}_{ij}=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}`,
    "find how far the value sits between the smallest and the largest, then go that share of the way from the low colour to the high colour.",
  );

  prose(body, `Use a ${dfn("sequential scale")} for amounts, a ${dfn("diverging scale")} for values around a middle such as 0, and a ${dfn("categorical scale")} only for labels. Do not rely on red against green: many readers are ${dfn("colour-blind")}. Print the numbers too.`);
  formula(body, T`t_{ij}=\dfrac{|v_{ij}|}{\max_{kl}|v_{kl}|},\quad \text{hue}=\begin{cases}\text{negative hue}&v_{ij}<0\\\text{positive hue}&v_{ij}\ge 0\end{cases}`, "a diverging scale keeps zero blank; the sign picks the hue and the size picks the strength.");

  prose(body, `${dfn("normalisation")} decides what the picture says. ${dfn("min-max scaling", "Min-max")} uses one range for everything. ${dfn("softmax")} makes each row a set of shares. The ${dfn("logarithm", "log")} lets small counts show beside huge ones.`);
  formula(body, T`p_{ij}=\dfrac{e^{v_{ij}/\tau}}{\sum_{k}e^{v_{ik}/\tau}},\qquad v'_{ij}=\ln\!\left(1+v_{ij}\right)`, "softmax turns each row into shares that add up to 1, with τ setting how sharp they are; the log shrinks big counts the most.");

  prose(body, `A ${dfn("confusion matrix")} counts true class against predicted class; dividing each row by its total puts ${dfn("recall")} on the diagonal. A ${dfn("correlation matrix")} and a ${dfn("cosine similarity")} matrix are symmetric with 1 on the diagonal. An ${dfn("attention map")} has one row per ${dfn("query")} word, and each row sums to 1.`);
  formula(body, T`R_{ab}=\dfrac{C_{ab}}{\sum_{b}C_{ab}},\qquad r_{ij}=\dfrac{\sum_n(x_{ni}-\bar x_i)(x_{nj}-\bar x_j)}{\sqrt{\sum_n(x_{ni}-\bar x_i)^2}\sqrt{\sum_n(x_{nj}-\bar x_j)^2}}`, "a row-normalised cell is the share of a true class that landed in each predicted class; the correlation is the covariance divided by both spreads.");
  formula(body, T`\cos(\emb{u},\emb{v})=\dfrac{\emb{u}\cdot\emb{v}}{\lVert\emb{u}\rVert\,\lVert\emb{v}\rVert},\qquad \attn{A}=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)`, "cosine is the dot product after dividing out both lengths; an attention map is the softmax of scaled query-key scores.");

  prose(body, `Attention is not explanation. Different weights can give the same output, so a bright cell shows where weight went, not why the model chose its answer.`);

  source(
    body,
    "class_materials/sample questions.jpg Q6; class_materials/2.1_word_embedding.pptx slide 17 (embedding heatmap, diverging bar); class_materials/Trasnformer_visual_intution.png panel D (attention map); class_materials/Transformer_Lecture_20_Slides.pptx slide 19 (visibility grid). Not covered in slides: colour scales, normalisation, confusion and correlation matrices, and attention is not explanation (Jain and Wallace 2019; Wiegreffe and Pinter 2019). Standard forms used.",
  );

  const dv = collapsible(body, "Show derivation: why different weights can give the same output");
  formula(dv, T`\attn{A}'=\attn{A}+t\,n,\qquad n^{\top}\v{V}=0,\quad \textstyle\sum_j n_j=0\;\Rightarrow\;\attn{A}'\v{V}=\attn{A}\v{V}+t\,n^{\top}\v{V}=\attn{A}\v{V}`, "add any multiple of a direction n that cancels the value rows and sums to zero: the weights still sum to 1 and the blend of values does not change. Keep every weight at 0 or above to stay a valid softmax-like row.");
  formula(dv, T`r_{ij}=\cos\!\left(x_i-\bar x_i,\;x_j-\bar x_j\right)`, "Pearson correlation is the cosine similarity of the two columns after subtracting each column's mean.");

  const vn = collapsible(body, "Variant notes: other conventions in the course");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> This module puts the true class on the rows and the predicted class on the columns, as scikit-learn does. Some textbooks transpose it. Always read the axis labels." }),
    h("p", { html: "<strong>Variant note B.</strong> The embedding heatmap in <code>2.1_word_embedding.pptx</code> slide 17 has words on rows, embedding dimensions on columns and a diverging bar from −0.2 to +0.2. The attention heatmap in <code>Trasnformer_visual_intution.png</code> panel D has decoder tokens on rows, source tokens on columns and a 0 to 1 sequential bar." }),
    h("p", { html: "<strong>Erratum note.</strong> <code>2_exercises.pdf</code> p.2 (Exercise 3) lists on-mat and mat-on as 1 in the co-occurrence matrix. The words never sit side by side in that sentence, so the correct entries are 0 (see the exam problems)." }),
  );
}

export function buildPitfalls(body) {
  const spam = confusionAnswer(Q6_GIVEN);
  const sat = normalise([[200, 10, 3, 0]], "rowsoftmax", { tau: 1 })[0];
  const constant = correlationMatrix([[1, 2], [1, 3], [1, 4]])[0][1];
  const bad = valueToT(0.5 - 0.5, [-0.5, 0.5], { diverging: true }); // value minus the invented middle
  const items = [
    "<strong>No legend.</strong> The same colour can mean 0.8 on one map and 80 on another. Always show the scale, and say whether it is fitted to the data or fixed.",
    `<strong>Raw counts across class sizes.</strong> The spam example has ${spam.C[0][0] + spam.C[0][1]} spam and ${spam.C[1][0] + spam.C[1][1]} not-spam items. Compare row-normalised values (${fmtVec(spam.R[0], 4)} and ${fmtVec(spam.R[1], 4)}), not raw counts.`,
    "<strong>Rows against columns.</strong> In a confusion matrix rows are the true class; in an attention map rows are the query words. Read the axis labels first.",
    `<strong>Softmax on big numbers.</strong> Row-softmax of the counts [200, 10, 3, 0] at τ = 1 gives ${fmtVec(sat, 4)}: all weight on one cell. Raise τ or use log or row share.`,
    `<strong>A diverging scale needs a real middle.</strong> Attention weights run from 0 to 1 and have none. Centring a diverging scale on 0.5 would paint a weight of 0.5 at strength ${fmt(bad.t, 2)}, blank, as if it meant nothing. Use a sequential scale.`,
    `<strong>No correlation value.</strong> A feature that never changes has no correlation with anything; the value is ${fmt(constant, 4)} (not defined), not 0.`,
    `<strong>Cosine ignores length.</strong> cos([1, 2], [2, 4]) = ${fmt(cosine([1, 2], [2, 4]), 4)} although the second vector is twice as long.`,
    "<strong>Red against green.</strong> Many readers cannot tell them apart. Use blue against orange, vary lightness as well as hue, and print the numbers.",
    "<strong>Reading attention as a reason.</strong> The map shows where weight went. It does not prove which words caused the answer.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
