// Prose sections: idea, core theory (formulas, derivations, variant notes, source), pitfalls.
import { arithmeticMean, brevityPenalty, clipTable, confusionStats, evalTokens, geometricMean, modifiedPrecision, naivePrecision, prf, rougeL, rougeN } from "../../core/evaluation.js";
import { h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { CLIP, CONF, DOCX_LOT, ENTITY, ROUGE_PAIR, SLIDE5, refTokens, runBleu } from "./data.js";
import { T, dfn } from "../../ui/dom.js";

export function buildIdea(body, env) {
  const { intuition, prose } = env.ctx.sections;
  intuition(
    body,
    `A translation or summary has no single right answer, so we score it against a trusted ${dfn("reference")}, like a marker with a model answer. ${dfn("precision", "Precision")} asks how much of what the system said was right. ${dfn("recall", "Recall")} asks how much of what it should have said it covered. ${dfn("bleu", "BLEU")} leans on precision, so it punishes repeats and short outputs. ${dfn("rouge", "ROUGE")} leans on recall. ${dfn("perplexity", "Perplexity")} needs no reference at all.`,
  );
  prose(body, "Start with the labs: they hold the lecturer's own sentences. Change any word or count and every number below follows.");
}

export function buildTheory(body, env) {
  const { prose, source, collapsible } = env.ctx.sections;
  const { formula } = env.ctx.katex;
  const e = prf(ENTITY.correct, ENTITY.found - ENTITY.correct, ENTITY.missed);
  const ct = clipTable(evalTokens(CLIP.cand), refTokens(CLIP.refs), 1).rows[0];
  const lotP = runBleu(DOCX_LOT).orders.map((o) => o.p);

  prose(body, `${dfn("precision", "Precision")} is the share of returned items that are right. ${dfn("recall", "Recall")} is the share of true items found. ${dfn("f-beta", "F-beta")} joins them; F1 is the ${dfn("harmonic mean", "harmonic mean")}. ${dfn("micro-average", "Micro")} averaging pools the counts, ${dfn("macro-average", "macro")} averaging takes the plain mean over classes.`);
  formula(
    body,
    T`P=\dfrac{TP}{TP+FP},\quad R=\dfrac{TP}{TP+FN},\quad F_\beta=\dfrac{(1+\beta^2)\,PR}{\beta^2P+R},\quad F_1=\dfrac{2PR}{P+R}`,
    `a tagger that returns ${ENTITY.found} entities with ${ENTITY.correct} right and misses ${ENTITY.missed} has P = ${fmt(e.precision, 4)}, R = ${fmt(e.recall, 4)} and F1 = ${fmt(e.f, 4)}; β above 1 leans toward recall, below 1 toward precision.`,
  );

  prose(body, `${dfn("bleu", "BLEU")} compares a ${dfn("candidate")} with ${dfn("reference", "references")} using ${dfn("clipping", "clipped")} ${dfn("n-gram", "n-gram")} precisions. A ${dfn("brevity penalty")} punishes short candidates, and the ${dfn("geometric mean")} makes one zero precision zero the score.`);
  formula(
    body,
    T`P_n=\dfrac{\sum_{g}\min\big(\htmlClass{c-cand}{\mathrm{Count}_{cand}(g)},\ \htmlClass{c-ref}{\mathrm{Count}_{ref}(g)}\big)}{\sum_{g}\htmlClass{c-cand}{\mathrm{Count}_{cand}(g)}}`,
    `for "${CLIP.cand}" against "${CLIP.refs[0]}", the word "${ct.gram}" is counted min(${ct.cand}, ${ct.maxRef}) = ${ct.clip} times out of ${ct.cand}, so P_1 = ${fmt(modifiedPrecision(evalTokens(CLIP.cand), refTokens(CLIP.refs), 1), 4)}, not ${fmt(naivePrecision(evalTokens(CLIP.cand), refTokens(CLIP.refs), 1), 4)}.`,
  );
  formula(
    body,
    T`\mathrm{BP}=\begin{cases}1&c\ge r\\e^{1-r/c}&c<r\end{cases},\qquad \mathrm{BLEU}=\mathrm{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big),\quad w_n=\tfrac1N`,
    `with r = 4, a candidate of c = 3 words gets BP = ${fmt(brevityPenalty(3, 4), 4)}, and c = 2 gets ${fmt(brevityPenalty(2, 4), 4)}. BLEU-4 uses w_n = 1/4 for n = 1 to 4.`,
  );

  prose(body, `${dfn("rouge", "ROUGE")} is recall-oriented: it divides by the reference. ROUGE-N counts shared n-grams. ${dfn("rouge-l", "ROUGE-L")} uses the ${dfn("lcs", "longest common subsequence")}, which keeps word order but allows gaps.`);
  const cand = evalTokens(ROUGE_PAIR.cand);
  const ref = evalTokens(ROUGE_PAIR.ref);
  formula(
    body,
    T`\mathrm{ROUGE\text{-}N}=\dfrac{\sum_{g}\min(\mathrm{Count}_{cand}(g),\mathrm{Count}_{ref}(g))}{\sum_{g}\mathrm{Count}_{ref}(g)},\qquad R_{lcs}=\dfrac{\mathrm{LCS}}{m},\ P_{lcs}=\dfrac{\mathrm{LCS}}{n},\ F_{lcs}=\dfrac{2R_{lcs}P_{lcs}}{R_{lcs}+P_{lcs}}`,
    `the same six words in another order give ROUGE-1 recall ${fmt(rougeN(cand, ref, 1).recall, 4)} but ROUGE-2 recall ${fmt(rougeN(cand, ref, 2).recall, 4)} and R_lcs ${fmt(rougeL(cand, ref).recall, 4)}. Here m is the reference length and n the candidate length.`,
  );

  prose(body, `${dfn("perplexity", "Perplexity")} scores a language model by how surprised it is by held-out text. Lower is better. It is built in the <a href="#/tfidf-ngrams">TF-IDF, n-grams, perplexity</a> module.`);
  formula(body, T`\mathrm{PP}(W)=P(w_1,\dots,w_N)^{-1/N}=2^{H},\quad H=-\tfrac1N\sum_{i=1}^{N}\log_2P(w_i\mid w_{<i})`, "the inverse probability of the text, per word: a model that is as unsure as a fair 4-sided die has perplexity 4.");

  source(
    body,
    "class_materials/BLEU_Complete_Tutorial.pptx p.3-9 (n-grams, clipping, geometric mean, brevity penalty, BLEU-N); class_materials/BLEU_Score_Detailed_Tutorial.docx sections 2-10, 15. Not covered in slides: precision, recall, F1 and micro/macro averaging, ROUGE-N and ROUGE-L, perplexity, BLEU smoothing (standard forms used). Recall@K, MRR and nDCG belong to the foundation-rag module.",
  );

  const dv = collapsible(body, "Show derivation: harmonic mean, micro averaging, geometric mean");
  formula(dv, T`\dfrac1{F_\beta}=\dfrac1{1+\beta^2}\cdot\dfrac1P+\dfrac{\beta^2}{1+\beta^2}\cdot\dfrac1R`, "F-beta is a weighted harmonic mean: the average of the reciprocals, flipped back. With β = 1 the weights are equal, and the smaller of P and R dominates.");
  const cs = confusionStats(CONF);
  const pooled = (k) => cs.classes.reduce((a, c) => a + c[k], 0);
  formula(dv, T`\sum_kFP_k=\sum_kFN_k\ \Rightarrow\ P_{micro}=R_{micro}=\dfrac{\sum_kTP_k}{N}=\text{accuracy}`, `with one label per item, every error is a false positive for one class and a false negative for another. In the lab matrix both sums are ${pooled("fp")} and ${pooled("fn")}, so micro P = R = F1 = accuracy = ${fmt(cs.accuracy, 4)}.`);
  formula(dv, T`\dfrac{P_1+P_2}{2}\ \ge\ \sqrt{P_1P_2}`, `for the slide's P_1 = 0.8 and P_2 = 0.5 the arithmetic mean is ${fmt(arithmeticMean([0.8, 0.5]), 4)} and the geometric mean ${fmt(geometricMean([0.8, 0.5]), 4)}. For the docx example with P_4 = 0 the geometric mean is ${fmt(geometricMean(lotP), 4)} while the arithmetic mean stays ${fmt(arithmeticMean(lotP), 4)}.`);

  const vn = collapsible(body, "Variant notes: other conventions");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> The slides define BLEU for one sentence with natural logs and no smoothing. Corpus BLEU (sacreBLEU, NLTK) sums clipped counts over all sentences first. The slides' multiple-reference rule is to take the best matching count, which is what clipping against the largest reference count does." }),
    h("p", { html: "<strong>Variant note B.</strong> The brevity penalty needs a reference length r. With several references, r is the reference length closest to c (ties to the shorter). The docx calls it the effective reference length." }),
    h("p", { html: "<strong>Variant note C.</strong> Macro-F1 is the mean of the per-class F1 scores here. Some texts instead compute F1 from the macro precision and macro recall. The two differ slightly." }),
    h("p", { html: "<strong>Variant note D.</strong> The original ROUGE-L paper weights recall heavily (a large β). This module uses β = 1, so F is the plain harmonic mean. ROUGE-L here is sentence-level." }),
    h("p", { html: `<strong>Rounding note.</strong> The slide prints BLEU-2 = 0.632 for P_1 = 0.8 and P_2 = 0.5. The exact value is ${fmt(runBleu(SLIDE5).bleu, 4)}; the slide truncates.` }),
  );
}

export function buildPitfalls(body) {
  const clipCand = evalTokens(CLIP.cand);
  const clipRefs = refTokens(CLIP.refs);
  const lot = runBleu(DOCX_LOT);
  const cs = confusionStats(CONF);
  const cand = evalTokens(ROUGE_PAIR.cand);
  const ref = evalTokens(ROUGE_PAIR.ref);
  const items = [
    `<strong>Forgetting to clip.</strong> "${CLIP.cand}" has naive P<sub>1</sub> = ${fmt(naivePrecision(clipCand, clipRefs, 1), 4)} but clipped P<sub>1</sub> = ${fmt(modifiedPrecision(clipCand, clipRefs, 1), 4)}.`,
    `<strong>One zero kills BLEU.</strong> "${DOCX_LOT.cand}" has P<sub>4</sub> = ${fmt(lot.orders[3].p, 4)}, so unsmoothed BLEU-4 = ${fmt(lot.bleu, 4)} even though P<sub>1</sub> = ${fmt(lot.orders[0].p, 4)}.`,
    `<strong>BP direction.</strong> BP = e<sup>1 − r/c</sup> only when c &lt; r. A longer candidate gets BP = ${fmt(brevityPenalty(6, 4), 4)}, never more than 1.`,
    `<strong>Precision versus recall denominators.</strong> BLEU divides by the candidate's n-grams, ROUGE-N by the reference's. Swapping them turns one metric into the other.`,
    `<strong>Micro versus macro.</strong> With one label per item, micro P = R = F1 = accuracy = ${fmt(cs.accuracy, 4)}. Macro F1 is ${fmt(cs.macro.f, 4)} here, because the small classes count equally.`,
    `<strong>Zero division.</strong> If a class is never predicted, P = 0/0. This site reports 0 (the sklearn default); say so in an exam answer.`,
    `<strong>ROUGE-1 ignores order.</strong> The same six words reordered still score ROUGE-1 recall ${fmt(rougeN(cand, ref, 1).recall, 4)}, while R<sub>lcs</sub> is ${fmt(rougeL(cand, ref).recall, 4)}.`,
    `<strong>Tokenisation and case.</strong> This site lowercases and drops punctuation, so "Nepal." matches "Nepal". Other tools may not, and then the numbers differ.`,
    `<strong>Overlap is not meaning.</strong> A correct paraphrase can score near 0, and a fluent wrong sentence can score high.`,
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
