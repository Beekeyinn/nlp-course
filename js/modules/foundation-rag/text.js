// Prose sections: idea (the shell page nav replaces the old jump bar), core theory (formulas, variant notes, sources), pitfalls. Numbers in pitfalls come from js/core.
import { loraSummary } from "../../core/lm.js";
import { chunkCount, dcgAt, hitRateAtK, idcgAt, ndcgAt, recallAtK, precisionAtK } from "../../core/rag.js";
import { cosine } from "../../core/tfidf.js";
import { T, dfn, h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { pct } from "./kit.js";

export function buildIdea(body, env) {
  const { intuition, prose } = env.ctx.sections;
  intuition(
    body,
    `Picture a student with a huge general education (${dfn("pretraining")}). ${dfn("fine-tuning")} gives her one job. A prompt hands her a note for today. ${dfn("retrieval-augmented generation", "RAG")} hands her the exact handbook pages to quote, so she does not guess. An agent is that student with a to-do list, who asks you before sending anything.`,
  );
  prose(body, "Start with the first lab: hide a word and see what each model may read. Every number below follows your edits.");
}

export function buildTheory(body, env) {
  const { ctx } = env;
  const { prose, source, collapsible } = ctx.sections;
  const { formula } = ctx.katex;

  prose(body, `A foundation model is ${dfn("pretraining", "pretrained")} on raw text, then adapted: ${dfn("fine-tuning")} for a task, ${dfn("instruction tuning")} to follow requests, ${dfn("alignment")} to match human preferences. ${dfn("lora", "LoRA")} adapts it by training two thin matrices next to a frozen one.`);
  formula(body, T`W'=W_0+\Delta W,\quad \Delta W=\dfrac{\alpha}{r}\,BA,\quad \#\text{trained}=d\,r+r\,k\ \ll\ d\,k`, "keep W₀ frozen, learn a low-rank change B A, and scale it by α/r; B is d × r and A is r × k, so far fewer numbers are trained.");

  prose(body, `A ${dfn("masked language model")} (BERT) reads both sides to fill a blank. An ${dfn("autoregressive")} model (GPT) reads only the left to predict the next word. The difference is the attention ${dfn("mask")}.`);
  formula(body, T`\mathcal{L}_{\text{MLM}}=-\sum_{t\in\mathcal{M}}\ln p(x_t\mid x_{\setminus\mathcal{M}}),\qquad \mathcal{L}_{\text{AR}}=-\sum_{t}\ln p(x_t\mid x_{<t})`, "MLM adds up the surprise at each hidden word given all visible words; autoregressive adds it up at every word given the words before it.");

  prose(body, `${dfn("few-shot prompting", "Prompting")} changes what the model conditions on, not its weights. Examples and step-by-step instructions shift the next-word probabilities.`);
  formula(body, T`p(y\mid x)\;\longrightarrow\;p(y\mid \text{instructions},\ \text{examples},\ x)`, "adding instructions and examples to the input changes the probabilities of the output, with no learning.");

  prose(body, `${dfn("retrieval-augmented generation", "RAG")} cuts documents into overlapping ${dfn("chunk", "chunks")}, scores each against the question by ${dfn("cosine similarity")}, and writes an answer that cites the best ones.`);
  formula(body, T`\cos(\q{q},c)=\dfrac{\q{q}\cdot c}{\lVert \q{q}\rVert\,\lVert c\rVert},\qquad n_{\text{chunks}}=1+\left\lceil\dfrac{L-s}{s-o}\right\rceil`, "cosine is 1 when two vectors point the same way and 0 when they share nothing; a document of L words cut into chunks of s words that overlap by o words gives that many chunks.");

  prose(body, `${dfn("recall@k")} asks whether we found everything, ${dfn("precision@k")} how pure the top k is, ${dfn("mrr")} how early the first hit comes, and ${dfn("ndcg")} whether the best chunks come first.`);
  formula(body, T`\mathrm{Recall@}K=\dfrac{\text{found in top }K}{\text{relevant that exist}},\qquad \mathrm{Precision@}K=\dfrac{\text{found in top }K}{K}`, "recall divides by everything that should be found; precision divides by how many results we looked at.");
  formula(body, T`\mathrm{MRR}=\dfrac1Q\sum_{j=1}^{Q}\dfrac{1}{\mathrm{rank}_j},\qquad \mathrm{nDCG@}K=\dfrac{\mathrm{DCG@}K}{\mathrm{IDCG@}K},\quad \mathrm{DCG@}K=\sum_{i=1}^{K}\dfrac{2^{rel_i}-1}{\log_2(i+1)}`, "MRR averages 1/rank of the first hit; nDCG gives big gain to highly relevant chunks, discounts low positions, and divides by the best possible score.");

  source(
    body,
    "class_materials/RAG_Vector_Databases_Semantic_Search_Tutorial.pptx slides 4-5, 7, 10-15; class_materials/RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx slides 1-5; class_materials/HuggingFace_TransferLearning_FineTuning_LoRA_Tutorial.pptx slides 3-13; class_materials/BERT_Overview_Presentation.pptx slides 1-8; class_materials/Generative_AI_Prompt_Engineering_Tutorial.pptx slides 4-13; class_materials/Transformer_GPT_Gemini_Lecture_Presentation.pptx slides 6-12; class_materials/Agentic_AI_Lecture_Presentation.pptx slides 3-8, 13; class_materials/agentic_AI.jpg. Not covered in slides: instruction tuning, alignment, RoBERTa, mBERT and XLM-R, LLaMA internals (RMSNorm, RoPE, SwiGLU), IVF search (standard forms used).",
  );

  const dv = collapsible(body, "Show derivation: LLaMA pieces, low rank, IVF recall");
  formula(dv, T`\mathrm{RMSNorm}(x)=\dfrac{x}{\sqrt{\tfrac1d\sum_i x_i^2+\epsilon}},\qquad \mathrm{SwiGLU}(x)=\bigl(\mathrm{SiLU}(xW_g)\odot xW_u\bigr)W_d`, "RMSNorm rescales a vector by its root-mean-square without subtracting the mean; SwiGLU lets one branch gate the other.");
  formula(dv, T`\mathrm{RoPE}(x,p)_{(2i,2i+1)}=\begin{bmatrix}\cos p\theta_i&-\sin p\theta_i\\ \sin p\theta_i&\cos p\theta_i\end{bmatrix}\begin{bmatrix}x_{2i}\\x_{2i+1}\end{bmatrix},\quad \mathrm{RoPE}(q,m)\cdot\mathrm{RoPE}(k,n)\ \text{depends only on}\ m-n`, "position is a rotation of each pair of numbers; rotating the query by m and the key by n leaves only the angle (m − n) between them in the dot product.");
  formula(dv, T`\operatorname{rank}(BA)\le r\quad\Rightarrow\quad \Delta W\ \text{lives in an}\ r\text{-dimensional subspace}`, "a product through r numbers cannot have rank above r, so LoRA assumes the useful change is low rank.");
  formula(dv, T`\mathrm{recall@}k=\dfrac{|\text{index top-}k\cap\text{exact top-}k|}{k}`, "the share of the true nearest neighbours that the approximate index also returned.");

  const vn = collapsible(body, "Variant and Erratum notes");
  vn.append(
    h("p", { class: "note", html: "<strong>Variant note A (Recall@k).</strong> The metrics deck defines Recall@K = found ÷ relevant that exist (coverage). The RAG deck (slide 14) calls “at least one relevant chunk in the top k” Recall@k; this module calls that the hit rate. Use the metrics deck form unless a question says otherwise." }),
    h("p", { class: "note", html: "<strong>Variant note B (IDCG).</strong> The lecturer's ideal list is the same returned results sorted best first. The standard definition uses every relevant chunk in the collection, so if the retriever missed a relevant chunk, retrieved-only IDCG is too small and nDCG is overstated. The retrieval-metrics lab shows both: add a missed chunk to see the textbook value." }),
    h("p", { class: "note", html: "<strong>Variant note C (IDF).</strong> The lecturer's TF-IDF uses log₁₀(N ÷ df) with no smoothing. scikit-learn smooths it. The RAG lab lets you switch." }),
    h("p", { class: "note", html: "<strong>Erratum note.</strong> The RAG deck prints the score of chunk C31 as 0.67 on slide 7 and 0.66 on slide 10. The order of the chunks is the same either way; this module uses 0.66." }),
  );
}

export function buildPitfalls(body) {
  const rels = [1, 0, 1, 0, 0];
  const g = [3, 0, 2, 1];
  const l = loraSummary({ d: 4096, k: 4096, r: 8 });
  const items = [
    `<strong>Two Recall@k.</strong> For relevance ${JSON.stringify(rels)} with 2 relevant chunks in total, coverage recall is ${fmt(recallAtK(rels, 5, 2), 4)} and hit rate is ${fmt(hitRateAtK(rels, 5), 0)}. They differ when something relevant is missed: with 4 relevant chunks existing, recall is ${fmt(recallAtK(rels, 5, 4), 4)} but the hit rate is still 1.`,
    `<strong>Recall divides by what exists, precision by K.</strong> Same list: Recall@5 = 2 ÷ 2 = ${fmt(recallAtK(rels, 5, 2), 4)}, Precision@5 = 2 ÷ 5 = ${fmt(precisionAtK(rels, 5), 4)}.`,
    `<strong>Gain is 2^rel − 1.</strong> Grade 3 is worth ${2 ** 3 - 1}, not 3. For grades ${JSON.stringify(g)}, DCG@4 = ${fmt(dcgAt(g, 4), 4)}, IDCG@4 = ${fmt(idcgAt(g, 4), 4)}, nDCG@4 = ${fmt(ndcgAt(g, 4), 4)}.`,
    `<strong>Stride, not size.</strong> A 1,000-word document with chunks of 200 and overlap 50 moves 150 words each time and gives ${chunkCount(1000, 200, 50)} chunks, not ${Math.ceil(1000 / 200)}.`,
    `<strong>LoRA trains d·r + r·k, not d·k.</strong> For 4096 × 4096 and r = 8 that is ${Math.round(l.perMatrix).toLocaleString("en-US")} of ${Math.round(l.frozen).toLocaleString("en-US")} numbers, ${pct(l.fraction)}.`,
    `<strong>Cosine ignores length.</strong> cos([1, 1], [2, 2]) = ${fmt(cosine([1, 1], [2, 2]), 4)} even though the dot product is 4 and the vectors differ in length.`,
    "<strong>RAG reduces hallucination; it does not remove it.</strong> If retrieval returns the wrong chunk, the model can still answer confidently from it.",
    "<strong>Prompting does not train.</strong> Few-shot examples change the input, so the weights are exactly the same before and after.",
    "<strong>BERT does not generate text naturally.</strong> It sees both sides and fills blanks; GPT predicts left to right, which is what generation needs.",
    "<strong>One score, two prints.</strong> C31 is 0.66 on one slide and 0.67 on another. Quote one and say it is an erratum.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
