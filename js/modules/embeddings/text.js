// Prose sections: idea, core theory (formulas, derivation, variant notes, sources), pitfalls.
import { cosine, dot, oneHotMatrix, scaleVec, unigramProbs } from "../../core/embeddings.js";
import { h } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn } from "../../ui/dom.js";

export function buildIdea(body, env) {
  const { ctx } = env;
  const { intuition, prose } = ctx.sections;
  intuition(
    body,
    `Picture a map of a city of words. Every word gets a spot, and words used in the same sentences end up on the same street. An ${dfn("embedding")} is that spot, written as a short list of numbers. ${dfn("cosine similarity")} asks whether two arrows point the same way. A ${dfn("one-hot")} code is a map where every word is its own island.`,
  );
  prose(body, "Start with the first lab. Drag two vectors and watch three measures move, then train Word2Vec yourself.");
}

export function buildTheory(body, env) {
  const { ctx } = env;
  const { prose, source, collapsible } = ctx.sections;
  const { formula } = ctx.katex;

  prose(body, `An ${dfn("embedding")} maps each word to a ${dfn("dense vector")} of d real numbers, so that words used in similar contexts get nearby vectors. The ${dfn("distributional hypothesis")} is the reason: a word is known by the company it keeps. A ${dfn("one-hot")} vector has V entries and makes every pair of words equally far apart.`);
  formula(body, T`\cos(\emb{A},\emb{B})=\dfrac{\emb{A}\cdot\emb{B}}{\|\emb{A}\|\,\|\emb{B}\|}\in[-1,1]`, "multiply matching entries and add, then divide by both lengths. 1 means the same direction, 0 unrelated, −1 opposite.");

  prose(body, `The ${dfn("dot product")} grows with length. The ${dfn("euclidean distance")} mixes angle and length. Cosine looks at direction only, so a long vector and a short one pointing the same way score 1.`);
  formula(body, T`\emb{A}\cdot\emb{B}=\|\emb{A}\|\,\|\emb{B}\|\cos\theta,\qquad d(\emb{A},\emb{B})=\sqrt{\textstyle\sum_i (A_i-B_i)^2}`, "the dot product is the two lengths times the cosine of the angle between them; the distance is the length of the difference.");

  prose(body, `${dfn("skip-gram")} with ${dfn("negative sampling")} learns two tables, E and U. For each real (word, context) pair it pulls e and u together, and pushes e away from k random words. The random words are drawn with probability proportional to count^0.75, which lifts rare words and tames very frequent ones.`);
  formula(body, T`J=-\ln\sigma(\emb{u_c}\cdot\emb{e})-\sum_{j=1}^{k}\ln\sigma(-\emb{u_{n_j}}\cdot\emb{e}),\qquad P_n(w)=\dfrac{U(w)^{3/4}}{\sum_v U(v)^{3/4}}`, "make the true context word score high and each random word score low; Pₙ is how likely each word is to be picked as a random word.");

  prose(body, `${dfn("glove")} fits vectors to the logarithm of how often word pairs ${dfn("co-occurrence matrix", "co-occur")} in the whole corpus. ${dfn("fasttext")} adds the vectors of a word's character ${dfn("n-gram", "n-grams")}, so even a ${dfn("out-of-vocabulary", "word it never saw")} gets a vector.`);
  formula(body, T`J_{\text{GloVe}}=\sum_{i,j}f(X_{ij})\bigl(\emb{w_i}\cdot\emb{\tilde w_j}+b_i+\tilde b_j-\ln X_{ij}\bigr)^2,\qquad \emb{v_w}=\sum_{g\in G_w}\emb{z_g}`, "GloVe makes the dot product of two vectors match ln of their count; FastText builds a word from the vectors z of its pieces g.");

  prose(body, `Limits: a ${dfn("static embedding")} has one vector per word, so ${dfn("polysemy")} blurs senses. Meaning is not the blend of the parts, so ${dfn("idiom", "idioms")} break ${dfn("compositionality")}. Vectors also copy the biases of their text. ${dfn("contextual embedding", "Contextual embeddings")} are the remedy.`);

  source(
    body,
    "class_materials/2_Statistical NLP Fundamentals.pdf p.11-17; class_materials/2.1_word_embedding.pptx slides 2-33; class_materials/Complete_SGNS_Lecture_Slides.pptx slides 1-10; class_materials/WordtoVec.pptx slides 1-3; class_materials/Professional_Word_Embeddings_Lecture.pptx slides 1-8; class_materials/Word EmbeddingTutorial_carlemelon.pdf p.1-11; class_materials/Limitation_of_distributional_semantics.pdf p.1-3; class_materials/Compositionality_Distributional_Semantics.pptx slides 1-7; class_materials/sample questions.jpg Q5. Not covered in slides: the SGNS loss and the 3/4 power, the GloVe objective, FastText boundary markers (standard forms used).",
  );

  const dv = collapsible(body, "Show derivation: the gradient is simply p − y");
  formula(dv, T`J_t=-y_t\ln\sigma(s_t)-(1-y_t)\ln\bigl(1-\sigma(s_t)\bigr)\;\Rightarrow\;\dfrac{\partial J_t}{\partial s_t}=\sigma(s_t)-y_t`, "for one score s the loss slope is the probability minus the label: zero when the model is right, ±1 when it is confidently wrong.");
  formula(dv, T`s_t=\emb{e}\cdot\emb{u_t}\;\Rightarrow\;\dfrac{\partial J}{\partial \emb{e}}=\sum_t g_t\,\emb{u_t},\quad \dfrac{\partial J}{\partial \emb{u_t}}=g_t\,\emb{e},\quad g_t=\sigma(s_t)-y_t`, "the centre vector moves by a blend of the context vectors; each context vector moves along e. Both steps go against the gradient, scaled by the learning rate.");
  formula(dv, T`1-\sigma(x)=\sigma(-x)\;\Rightarrow\;-\ln\bigl(1-\sigma(s)\bigr)=-\ln\sigma(-s)`, "this is why the negative terms in J are written with a minus sign inside the sigmoid.");

  const lim = collapsible(body, "Six limitations of distributional vectors");
  lim.append(
    h("ul", { class: "plain" }, ...[
      "<strong>Polysemy.</strong> One vector for bank (river) and bank (money).",
      "<strong>Homonymy.</strong> Different words with the same spelling share one vector.",
      "<strong>No world knowledge.</strong> Vectors know text, not facts about the world.",
      "<strong>No reasoning.</strong> Closeness is not logic: 'hot' and 'cold' are close because they share contexts.",
      "<strong>Bias.</strong> The vectors copy stereotypes present in the text.",
      "<strong>Context independence.</strong> A static vector ignores the sentence it sits in.",
    ].map((t) => h("li", { html: t }))),
  );

  const vn = collapsible(body, "Variant and erratum notes");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> The lecturer writes e (centre vector, table E) and u (context vector, table U). Mikolov's papers write v and v′ for the same two tables." }),
    h("p", { html: "<strong>Variant note B.</strong> The CMU-based slides centre the vectors (subtract the mean) before taking angles. Plain cosine does not. The nearest-words lab has a switch for both." }),
    h("p", { html: "<strong>Variant note C.</strong> The slides' FastText example, playing → pla, lay, ayi, yin, ing, uses 3-grams without markers. The standard form wraps the word in &lt; and &gt; and uses n = 3 to 6. Both are in the lab." }),
    h("p", { html: "<strong>Variant note D.</strong> The number of negatives k is 5 to 10 in the CMU deck and 5 to 20 in the SGNS deck. The lab lets you pick k from 1 to 8." }),
    h("p", { html: "<strong>Erratum note.</strong> <code>Word EmbeddingTutorial_carlemelon.pdf</code> p.3 computes king − man + woman with man = [1, 7, 0] and woman = [9, 7, 0], but its own table gives Royalty 1 to both. The result [9, 8, 8] is the same either way. The analogy lab has a switch." }),
    h("p", { html: "<strong>Erratum note.</strong> <code>Complete_SGNS_Lecture_Slides.pptx</code> slide 3 says window 2 for the word sat but lists only cat and on as context. A window of 2 gives four context words: the, cat, on, the." }),
  );
}

export function buildPitfalls(body) {
  const a = [1, 2];
  const hot = oneHotMatrix(4);
  const near = unigramProbs([8, 1, 1]);
  const raw = unigramProbs([8, 1, 1], 1);
  const items = [
    `<strong>Cosine is not a distance.</strong> A bigger cosine means closer; a smaller Euclidean distance means closer. Do not mix the two when ranking.`,
    `<strong>Cosine ignores length, the dot product does not.</strong> Stretching a by 3 keeps cos(a, 3a) at ${fmt(cosine(a, scaleVec(a, 3)), 4)} but moves a·a from ${fmt(dot(a, a), 1)} to a·3a = ${fmt(dot(a, scaleVec(a, 3)), 1)}.`,
    `<strong>Zero vector.</strong> Its length is 0, so the cosine divides by zero and is not defined, not 0.`,
    `<strong>One-hot says nothing.</strong> The cosine of two different one-hot vectors is always ${fmt(cosine(hot[0], hot[1]), 1)}, however related the words are.`,
    `<strong>Keep E, drop U.</strong> Word2Vec learns two tables; the word vectors you use are the rows of E.`,
    `<strong>Negatives are label 0.</strong> A sampled negative must never be the true context word, so the sampler redraws when it hits it.`,
    `<strong>Raise counts to 0.75.</strong> Counts 8, 1, 1 give ${fmtVec(near, 4)}, not the raw shares ${fmtVec(raw, 1)}.`,
    `<strong>Analogy answers exclude the inputs.</strong> On real vectors the nearest word to b − a + c is often b itself, so a, b and c are left out of the answer.`,
    `<strong>Round late.</strong> Quote cosines to 4 decimals. At 2 decimals you can land outside ±0.001 of the key.`,
    `<strong>Toy scale.</strong> The labs use 2 or 3 numbers per word and hand-made or tiny data. Real embeddings have 50 to 300 numbers and are learned from billions of words.`,
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
