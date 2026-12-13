// Live values of every focus question. Pure, no DOM; Node imports it. Real js/core calls; data.computed strings are never evaluated.
// computeQuestion(q) -> { name: value } for every key of q.data.expected. partSpec(q, i) -> { show: [name], checks: [{ label, expect(v, d), tol }] }.
import * as $attn from "../../core/attention.js";
import * as $bpe from "../../core/bpe.js";
import * as $emb from "../../core/embeddings.js";
import * as $ethics from "../../core/ethics.js";
import * as $evaluation from "../../core/evaluation.js";
import * as $heat from "../../core/heatmaps.js";
import * as $hmm from "../../core/hmm.js";
import * as $lstm from "../../core/lstm.js";
import * as $ngram from "../../core/ngram.js";
import * as $pre from "../../core/preprocessing.js";
import * as $rag from "../../core/rag.js";
import * as $tfidf from "../../core/tfidf.js";
import { occlusionAttribution } from "../../core/attribution.js";
import { majorityVoteProb, softmaxT } from "../../core/prompting.js";

const bpeWords = (corpus) => $bpe.initWords($bpe.parseCorpus(corpus), { endMarker: false }); // fresh each call: training may mutate
const bigramModel = (corpus) => $ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s)));
const toks = (s) => $evaluation.evalTokens(s);

// ---- values: one function per question, same keys as data.expected ----
const RUN = {
  "fq-tok-1": ({ words, lemmaIn }) => ({
    stems: words.map((w) => $pre.porterStem(w).stem),
    lemmas: lemmaIn.map(([w, pos]) => $pre.lemmatize(w, pos).lemma),
  }),
  "fq-tok-2": ({ corpus, merges, enc }) => {
    const trained = $bpe.bpeTrain(bpeWords(corpus), merges);
    return {
      startPairs: $bpe.pairCounts(bpeWords(corpus)).slice(0, 4).map((p) => [p.pair.join("+"), p.count]),
      mergeList: trained.merges.map((m) => [m.pair.join("+"), m.count]),
      encoded: enc.map((w) => $bpe.bpeEncode(w, trained.merges, { endMarker: false })),
    };
  },
  "fq-pos-1": ({ hmm, words }) => {
    const obs = $hmm.obsIndex(hmm, words);
    const v = $hmm.viterbi(hmm, obs);
    return { delta: v.delta, tags: v.tags, bestProb: v.bestProb, paths: $hmm.allPaths(hmm, obs).length };
  },
  "fq-pos-2": ({ correct, total }) => ({ accuracy: correct / total }),
  "fq-tfidf-1": ({ docs }) => {
    const t = $tfidf.tfidf(docs);
    return { idf: t.idf, catD1: t.tfidf[0][1], cheeseD3: t.tfidf[2][6], theD1: t.tfidf[0][0], cosineD1D2: $tfidf.cosine(t.tfidf[0], t.tfidf[1]) };
  },
  "fq-tfidf-2": ({ N, df }) => ({ plainIdf: $tfidf.idf(df, N), smoothedIdf: $tfidf.idf(df, N, { smooth: true }) }),
  "fq-w2v-1": ({ sentence, window, centreIdx, e, uPos, uNegs, lr }) => {
    const pairs = $emb.skipgramPairs([sentence.map((_, i) => i)], window);
    const s = $emb.sgnsUpdate(e, uPos, uNegs, lr);
    return {
      centrePairs: pairs.filter(([c]) => c === centreIdx).length,
      totalPairs: pairs.length,
      scores: s.scores,
      probs: s.probs,
      loss: s.loss,
      gradE: s.gE,
      newE: s.e,
    };
  },
  "fq-w2v-2": ({ V, d, k }) => {
    const c = $emb.sgnsCost(V, d, k);
    return { tableEntries: 2 * V * d, fullSoftmaxCost: c.fullSoftmax, negativeSamplingCost: c.sgns };
  },
  "fq-cos-1": ({ A, B, C }) => ({ cosAB: $emb.cosine(A, B), cosAC: $emb.cosine(A, C), angleAC: $emb.angleDeg(A, C), distAB: $emb.euclidean(A, B), distAC: $emb.euclidean(A, C) }),
  "fq-cos-2": ({ doctor, nurse, banana }) => ({ doctorNurse: $emb.cosine(doctor, nurse), doctorBanana: $emb.cosine(doctor, banana), nurseBanana: $emb.cosine(nurse, banana) }),
  "fq-ng-1": ({ corpus, test }) => {
    const m = bigramModel(corpus);
    const t = $ngram.sentenceTokens(test);
    const sp = $ngram.sentenceProb(m, t);
    const pp = $ngram.sentencePerplexity(m, t);
    return { factors: sp.factors.map((f) => f.p), sentenceProb: sp.prob, perplexity: pp.perplexity, bitsPerToken: pp.crossEntropyBits };
  },
  "fq-ng-2": ({ corpus, test, k }) => {
    const m = bigramModel(corpus);
    const t = $ngram.sentenceTokens(test);
    const sp = $ngram.sentenceProb(m, t, k);
    return { vocabSize: m.V, factors: sp.factors.map((f) => f.p), sentenceProb: sp.prob, perplexity: $ngram.sentencePerplexity(m, t, k).perplexity, unseenMassAfterLike: $ngram.unseenMass(m, "like", k) };
  },
  "fq-ng-3": ({ probs, uniform, V }) => ({
    perplexity: $ngram.perplexity(probs),
    uniformPerplexity: $ngram.perplexity(uniform),
    bitsPerToken: $ngram.crossEntropy(probs),
    possibleBigrams: $ngram.possibleNgrams(V, 2),
    possibleTrigrams: $ngram.possibleNgrams(V, 3),
  }),
  "fq-lstm-1": ({ nh, nx }) => ({ rnnParams: $lstm.rnnParams(nh, nx), lstmParams: $lstm.lstmParams(nh, nx), gruParams: $lstm.gruParams(nh, nx) }),
  "fq-lstm-2": ({ p, x, h0, c0 }) => {
    const r = $lstm.lstmScalarRun(p, [x], h0, c0)[0];
    return { preF: r.pre.f, preI: r.pre.i, preC: r.pre.C, preO: r.pre.o, f: r.f, i: r.i, cand: r.cand, o: r.o, fc: r.fc, ic: r.ic, c: r.c, tanhC: r.tanhC, h: r.h };
  },
  "fq-lstm-3": ({ fs, w, slope }) => ({
    lstmFactor: $lstm.cellPath(fs, 0, fs.length),
    rnnFactor: $lstm.cumProd(fs.map(() => w * slope)).at(-1),
    stepsToFall: $lstm.stepsToFall(w * slope),
  }),
  "fq-qkv-1": ({ q, K, V }) => {
    const a = $attn.attention(q, K, V);
    const u = $attn.attention(q, K, V, { scale: false });
    return { scores: a.scores, scaled: a.scaled, weights: a.weights, output: a.output, weightsUnscaled: u.weights, gradNormScaled: $attn.softmaxGradNorm(a.weights), gradNormUnscaled: $attn.softmaxGradNorm(u.weights) };
  },
  "fq-qkv-2": ({ X, Wq, Wk, Wv }) => {
    const [Q, K, V] = [Wq, Wk, Wv].map((W) => $attn.matmul(X, W));
    const a = $attn.attention(Q, K, V);
    return { Q, K, V, scoresToken2: a.scores[1], weightsToken2: a.weights[1], outputToken2: a.output[1] };
  },
  "fq-qkv-3": ({ n, dModel, heads, layers }) => {
    const c = $attn.attentionCost(n, { dModel, heads, layers });
    return { pairs: n * n, scoreMatrixBytes: c.scoreMatrixBytes, attnFlops: c.attnFlops, kvCacheBytes: c.kvCacheBytes };
  },
  "fq-mha-1": ({ xs, qi, heads, Wo }) => {
    const m = $attn.multiHeadScalarSeq(xs, qi, heads);
    return { head1Weights: m.heads[0].weights, head1Output: m.heads[0].output, head2Weights: m.heads[1].weights, head2Output: m.heads[1].output, concat: m.concat, combined: $attn.dot(m.concat, Wo) };
  },
  "fq-mha-2": ({ X, heads, Wo, dModel, h }) => {
    const m = $attn.multiHead(X, heads, { Wo });
    return {
      head1Weights: m.heads[0].weights[1],
      head1Output: m.heads[0].output[1][0], // d_v = 1: one-element row
      head2Weights: m.heads[1].weights[1],
      head2Output: m.heads[1].output[1][0],
      concat: m.concat[1],
      layerOutput: m.output[1],
      layerWeights: 3 * h * dModel * (dModel / h) + h * (dModel / h) * dModel,
    };
  },
  "fq-mha-3": ({ dModel, h }) => ({ headDim: dModel / h, perHeadProjectionWeights: 3 * dModel * (dModel / h), woWeights: dModel * dModel, layerWeights: 4 * dModel * dModel }),
  "fq-pe-1": ({ pos, dModel }) => ({ pe: $attn.positionalEncoding(pos, dModel) }),
  "fq-pe-2": ({ dModel, pairA, pairB, pos, k }) => {
    const pe = (p) => $attn.positionalEncoding(p, dModel);
    return {
      dotA: $attn.dot(pe(pairA[0]), pe(pairA[1])),
      dotB: $attn.dot(pe(pairB[0]), pe(pairB[1])),
      rotatedPair: $attn.peRotate(pe(pos).slice(0, 2), 1, k),
      directPair: pe(pos + k).slice(0, 2),
    };
  },
  "fq-pe-3": ({ dModel, maxLen, dLearned }) => ({
    wavelengthPair0: $attn.peWavelength(0, dModel),
    wavelengthPair1: $attn.peWavelength(1, dModel),
    wavelengthsD8: [0, 1, 2, 3].map((i) => $attn.peWavelength(i, 8)),
    learnedTableSize: $attn.learnedPeParams(maxLen, dLearned),
  }),
  "fq-mask-1": ({ q, K, V, mask }) => {
    const masked = $attn.attention(q, K, V, { mask });
    const open = $attn.attention(q, K, V);
    return {
      scores: open.scores,
      weightsMasked: masked.weights,
      outputMasked: masked.output,
      weightsOpen: open.weights,
      outputOpen: open.output,
      weightsZeroScore: $attn.softmax([...open.scaled.slice(0, 2), 0]), // pad score 0 instead of -infinity
    };
  },
  "fq-mask-2": ({ S, mask }) => ({
    maskedWeights: $attn.scoresToWeights(S, 1, { mask }).weights,
    zeroScoreWeights: $attn.softmax(S.map((s, i) => (mask[i] === 0 ? s : 0))), // blocked scores set to 0, not -infinity
    openWeights: $attn.softmax(S),
  }),
  "fq-cross-1": ({ H, Wk, Wv, q }) => {
    const [K, V] = [Wk, Wv].map((W) => $attn.matmul(H, W));
    const a = $attn.attention(q, K, V);
    return { K, V, scores: a.scores, scaled: a.scaled, weights: a.weights, context: a.output };
  },
  "fq-cross-2": ({ nDec, nEnc }) => ({ crossScores: nDec * nEnc, selfScores: nDec * nDec, causalVisible: $attn.visiblePairs(nDec, "causal") }),
  "fq-causal-1": ({ X }) => {
    const a = $attn.attention(X, X, X, { mask: $attn.causalMask(X.length) });
    return { visibleCausal: $attn.visiblePairs(X.length, "causal"), visibleFull: $attn.visiblePairs(X.length, "full"), weightsToken2: a.weights[1], weightsToken3: a.weights[2], outputToken3: a.output[2] };
  },
  "fq-causal-2": ({ t, dk }) => {
    const c = $attn.kvCache(t, dk);
    return { dotsWithCache: c.withCache, dotsWithoutCache: c.withoutCache, cachedFloats: c.cachedFloats };
  },
  "fq-prompt-1": ({ k, demoTokens, queryTokens, instrTokens }) => ({ promptTokens: instrTokens + k * demoTokens + queryTokens }),
  "fq-prompt-2": ({ logits, T1, T2, p }) => ({ probsT1: softmaxT(logits, T1), probsT2: softmaxT(logits, T2), majorityOfThree: majorityVoteProb(p, 3) }),
  "fq-rag-1": ({ len, size, overlap, q, C }) => {
    const r = $rag.denseRetrieval(q, C, 2);
    return { chunks: $rag.chunkCount(len, size, overlap), cosines: r.cosines, topChunks: r.top.map((i) => i + 1) };
  },
  "fq-rag-2": ({ relsA, totalA, ranks }) => ({
    precisionAt3: $rag.precisionAtK(relsA, 3),
    recallAt3: $rag.recallAtK(relsA, 3, totalA),
    mrr: $rag.mrr(ranks),
    dcgAt4: $rag.dcgAt(relsA, 4),
    idcgAt4: $rag.idcgAt(relsA, 4),
    ndcgAt4: $rag.ndcgAt(relsA, 4),
  }),
  "fq-rag-3": ({ n, dim, pqBytes }) => {
    const m = $rag.indexMemory({ n, dim, pqBytes });
    return { flatBytes: m.flat, pqTotalBytes: m.pq, compressionRatio: m.ratio };
  },
  "fq-hall-1": ({ p, n }) => ({ allClaimsCorrect: p ** n }),
  "fq-hall-2": ({ tp, fp, fn, supported, claims }) => {
    const r = $evaluation.prf(tp, fp, fn);
    return { precision: r.precision, recall: r.recall, f1: r.f, groundedness: supported / claims };
  },
  "fq-bleu-1": ({ cand, ref }) => {
    const b = $evaluation.bleu(toks(cand), [toks(ref)], { maxN: 2 });
    return { p1: b.orders[0].p, p2: b.orders[1].p, bp: b.bp, geometricMean: b.geoMean, bleu2: b.bleu };
  },
  "fq-bleu-2": ({ ref, s2, s3 }) => {
    const r1 = (s, n) => $evaluation.rougeN(toks(s), toks(ref), n);
    const rl = (s) => $evaluation.rougeL(toks(s), toks(ref));
    return {
      s2Rouge1Recall: r1(s2, 1).recall,
      s2Rouge1Precision: r1(s2, 1).precision,
      s2Rouge1F1: r1(s2, 1).f,
      s2Rouge2Recall: r1(s2, 2).recall,
      s3Rouge1Recall: r1(s3, 1).recall,
      s2RougeLRecall: rl(s2).recall,
      s3RougeLRecall: rl(s3).recall,
    };
  },
  "fq-bleu-3": ({ r, cs, cand, ref }) => ({
    naivePrecision: $evaluation.naivePrecision(toks(cand), [toks(ref)], 1),
    clippedPrecision: $evaluation.modifiedPrecision(toks(cand), [toks(ref)], 1),
    brevityPenalties: cs.map((c) => $evaluation.brevityPenalty(c, r)),
  }),
  "fq-maps-1": ({ C }) => {
    const s = $heat.confusionStats(C);
    return { rowNormalised: $heat.rowNormalise(C), accuracy: s.accuracy, recall: s.recall };
  },
  "fq-maps-2": ({ X }) => {
    const m = $heat.selfAttentionMap(X);
    return { scores: m.scores, weights: m.weights, argmaxPerRow: $heat.argmaxRows(m.weights).map((i) => i + 1), strongestAboveDiagonal: $heat.strongestPair(m.weights).value };
  },
  "fq-expl-1": () => ({}),
  "fq-expl-2": ({ words, wt, bias }) => {
    const logit = (ws) => ws.reduce((t, w) => t + wt[w], bias);
    const o = occlusionAttribution(words, (ws) => $lstm.sigmoid(logit(ws)));
    return { logit: logit(words), probability: o.full, probabilityWithout: o.without, occlusion: o.attribution };
  },
  "fq-bias-1": ({ A, B }) => {
    const [a, b, g] = [$ethics.groupRates(A), $ethics.groupRates(B), $ethics.fairnessGaps(A, B)];
    return {
      selectionA: a.selection,
      selectionB: b.selection,
      demographicParityGap: g.demographicParity,
      disparateImpact: g.disparateImpact,
      tprA: a.tpr,
      tprB: b.tpr,
      equalOpportunityGap: g.equalOpportunity,
      predictiveParityGap: g.predictiveParity,
    };
  },
  "fq-bias-2": ({ he, she, v }) => {
    const dir = $ethics.genderDirection([he], [she]);
    const fixed = $ethics.projectOut(v, dir);
    return { cosHe: $ethics.cosine(v, he), cosShe: $ethics.cosine(v, she), association: $ethics.association(v, [he], [she]), genderDirection: dir, debiased: fixed, associationAfter: $ethics.association(fixed, [he], [she]) };
  },
};

/** Live values of question q from its own inputs. Throws when the question has no entry (a new question must be added here). */
export function computeQuestion(q) {
  const run = RUN[q.id];
  if (!run) throw new Error(`focus: no live computation for question "${q.id}"`);
  return run(q.data);
}

// ---- parts: which values each part shows, and which numbers its checker wants ----
// check.expect(values, data) -> number | nested numbers, read in order. tol is absolute. Labels say how many numbers and in what order.
const part = (show, ...checks) => ({ show, checks });
const check = (label, expect, tol = 5e-4) => ({ label, expect, tol });
const whole = 0.5; // counts, byte sizes, parameter totals: exact integers

const PARTS = {
  "fq-tok-1": { 1: part(["stems", "lemmas"]) },
  "fq-tok-2": {
    1: part(["startPairs", "mergeList"], check("Counts of the three merged pairs, in merge order (3 numbers)", (v) => v.mergeList.map((m) => m[1]), whole)),
    2: part(["encoded"]),
  },
  "fq-pos-1": {
    1: part(["delta", "tags", "bestProb"], check("Probability of the best tag sequence for the cat runs (1 number)", (v) => v.bestProb)),
    2: part(["paths"], check("Number of tag sequences brute force would score (1 number)", (v) => v.paths, whole)),
  },
  "fq-pos-2": { 2: part(["accuracy"]) },
  "fq-tfidf-1": {
    1: part(["idf", "catD1", "cheeseD3", "theD1"], check("TF-IDF of cat in D1, cheese in D3, the in D1 (3 numbers, in that order)", (v) => [v.catD1, v.cheeseD3, v.theD1])),
    2: part(["cosineD1D2"], check("Cosine similarity of D1 and D2 (1 number)", (v) => v.cosineD1D2)),
  },
  "fq-tfidf-2": { 1: part(["plainIdf", "smoothedIdf"]) },
  "fq-w2v-1": {
    1: part(["centrePairs", "totalPairs"], check("Pairs for the centre word natural, then pairs for the whole sentence (2 numbers)", (v) => [v.centrePairs, v.totalPairs], whole)),
    2: part(["scores", "probs", "loss"], check("The 3 scores, the 3 sigmoids, then the loss (7 numbers)", (v) => [v.scores, v.probs, v.loss])),
    3: part(["gradE", "newE"], check("Updated centre vector (2 numbers)", (v) => v.newE)),
  },
  "fq-w2v-2": { 1: part(["tableEntries", "fullSoftmaxCost", "negativeSamplingCost"]) },
  "fq-cos-1": {
    1: part(["cosAB", "cosAC", "angleAC"], check("cos(A,B) and cos(A,C) (2 numbers)", (v) => [v.cosAB, v.cosAC]), check("Angle between A and C in degrees (1 number)", (v) => v.angleAC, 0.01)),
    2: part(["distAB", "distAC"], check("d(A,B) and d(A,C) (2 numbers)", (v) => [v.distAB, v.distAC])),
  },
  "fq-cos-2": { 2: part(["doctorNurse", "doctorBanana", "nurseBanana"], check("cos(doctor,nurse), cos(doctor,banana), cos(nurse,banana) (3 numbers)", (v) => [v.doctorNurse, v.doctorBanana, v.nurseBanana])) },
  "fq-ng-1": {
    1: part(["factors", "sentenceProb"], check("Probability of you like coffee (1 number)", (v) => v.sentenceProb)),
    2: part(["perplexity"], check("Perplexity (1 number)", (v) => v.perplexity)),
    3: part(["perplexity", "bitsPerToken"]),
  },
  "fq-ng-2": {
    1: part(["vocabSize", "factors"], check("The four smoothed bigram probabilities, left to right (4 numbers)", (v) => v.factors)),
    2: part(["sentenceProb", "perplexity"], check("Sentence probability (1 number)", (v) => v.sentenceProb, 5e-5), check("Smoothed perplexity (1 number)", (v) => v.perplexity)),
    3: part(["unseenMassAfterLike"], check("Probability mass after like on unseen words (1 number)", (v) => v.unseenMassAfterLike)),
  },
  "fq-ng-3": { 1: part(["possibleBigrams", "possibleTrigrams"]), 2: part(["perplexity", "uniformPerplexity", "bitsPerToken"]) },
  "fq-lstm-1": { 2: part(["rnnParams", "lstmParams", "gruParams"], check("RNN, LSTM and GRU parameter counts (3 numbers)", (v) => [v.rnnParams, v.lstmParams, v.gruParams], whole)) },
  "fq-lstm-2": {
    1: part(["preF", "preI", "preC", "preO", "f", "i", "cand", "o"], check("$f_t$, $i_t$, $\\tilde{C}_t$, $o_t$ (4 numbers)", (v) => [v.f, v.i, v.cand, v.o])),
    2: part(["fc", "ic", "c", "tanhC", "h"], check("$C_t$ and $h_t$ (2 numbers)", (v) => [v.c, v.h])),
  },
  "fq-lstm-3": {
    1: part(["lstmFactor", "rnnFactor"], check("LSTM factor dC5/dC0 (1 number)", (v) => v.lstmFactor), check("Plain RNN factor over five steps (1 number)", (v) => v.rnnFactor, 5e-5)),
    2: part(["stepsToFall"], check("Whole number of steps until the RNN factor is below 0.01 (1 number)", (v) => Math.ceil(v.stepsToFall), whole)),
  },
  "fq-qkv-1": {
    1: part(["scores", "scaled"], check("3 raw scores, then 3 scaled scores (6 numbers)", (v) => [v.scores, v.scaled])),
    2: part(["weights", "output"], check("3 weights, then the 2-number output (5 numbers)", (v) => [v.weights, v.output])),
    3: part(["weightsUnscaled", "gradNormScaled", "gradNormUnscaled"], check("Weights without scaling (3 numbers)", (v) => v.weightsUnscaled)),
  },
  "fq-qkv-2": {
    1: part(["Q", "K", "V"], check("Q, then K, then V, each row by row (12 numbers)", (v) => [v.Q, v.K, v.V])),
    2: part(["scoresToken2", "weightsToken2"], check("Weights of token 2 (2 numbers)", (v) => v.weightsToken2)),
    3: part(["outputToken2"], check("Output vector of token 2 (2 numbers)", (v) => v.outputToken2)),
  },
  "fq-qkv-3": { 3: part(["pairs", "scoreMatrixBytes", "attnFlops", "kvCacheBytes"]) },
  "fq-mha-1": {
    1: part(["head1Weights", "head1Output", "head2Weights", "head2Output"], check("Head 1 weights (2) and output (1), then head 2 weights (2) and output (1) (6 numbers)", (v) => [v.head1Weights, v.head1Output, v.head2Weights, v.head2Output])),
    2: part(["concat", "combined"], check("The 2 concatenated values, then the combined output (3 numbers)", (v) => [v.concat, v.combined])),
  },
  "fq-mha-2": {
    1: part(["head1Weights", "head1Output", "head2Weights", "head2Output"], check("Head 1 weights (2) and output (1), then head 2 weights (2) and output (1) (6 numbers)", (v) => [v.head1Weights, v.head1Output, v.head2Weights, v.head2Output])),
    2: part(["concat", "layerOutput"], check("The 2 concatenated values, then the 2-number layer output (4 numbers)", (v) => [v.concat, v.layerOutput])),
    3: part(["layerWeights"], check("Weights in the layer (1 number)", (v) => v.layerWeights, whole)),
  },
  "fq-mha-3": {
    1: part(["headDim"], check("Head dimension $d_k$ (1 number)", (v) => v.headDim, whole)),
    2: part(["perHeadProjectionWeights", "woWeights", "layerWeights"], check("Weights in the whole layer (1 number)", (v) => v.layerWeights, whole)),
  },
  "fq-pe-1": { 2: part(["pe"], check("PE(3) for d = 4 (4 numbers)", (v) => v.pe)) },
  "fq-pe-2": {
    1: part(["dotA", "dotB"], check("PE(1).PE(3) and PE(4).PE(6) (2 numbers)", (v) => [v.dotA, v.dotB])),
    2: part(["rotatedPair", "directPair"], check("Rotated first pair of PE(5) (2 numbers)", (v) => v.rotatedPair)),
  },
  "fq-pe-3": { 1: part(["learnedTableSize"]), 2: part(["wavelengthPair0", "wavelengthPair1", "wavelengthsD8"]) },
  "fq-mask-1": {
    1: part(["scores", "weightsMasked"], check("3 raw scores, 3 scaled scores, 3 masked weights (9 numbers)", (v, d) => [v.scores, v.scores.map((s) => s / Math.sqrt(d.q.length)), v.weightsMasked])),
    2: part(["outputMasked", "outputOpen", "weightsOpen", "weightsZeroScore"], check("Masked output, then unmasked output (4 numbers)", (v) => [v.outputMasked, v.outputOpen])),
  },
  "fq-mask-2": { 1: part(["maskedWeights", "zeroScoreWeights", "openWeights"], check("Weights of [1, 2, 3] when the first position sees only itself (3 numbers)", (v) => v.maskedWeights)) },
  "fq-cross-1": {
    1: part(["K", "V"], check("K, then V, each row by row (12 numbers)", (v) => [v.K, v.V])),
    2: part(["scores", "scaled", "weights"], check("3 scores, 3 scaled scores, 3 weights (9 numbers)", (v) => [v.scores, v.scaled, v.weights])),
    3: part(["context"], check("Context vector (2 numbers)", (v) => v.context)),
  },
  "fq-cross-2": { 1: part(["crossScores", "selfScores", "causalVisible"]) },
  "fq-causal-1": {
    1: part(["visibleCausal", "visibleFull"], check("Visible pairs with the mask, then without (2 numbers)", (v) => [v.visibleCausal, v.visibleFull], whole)),
    2: part(["weightsToken2", "weightsToken3"], check("Weights of token 2 (3), then token 3 (3) (6 numbers)", (v) => [v.weightsToken2, v.weightsToken3])),
    3: part(["outputToken3"], check("Output vector of token 3 (2 numbers)", (v) => v.outputToken3)),
  },
  "fq-causal-2": { 2: part(["dotsWithCache", "dotsWithoutCache", "cachedFloats"]) },
  "fq-prompt-1": { 0: part(["promptTokens"]) },
  "fq-prompt-2": {
    1: part(["probsT1"], check("Probabilities at T = 1 (3 numbers)", (v) => v.probsT1)),
    2: part(["probsT2"], check("Probabilities at T = 0.5 (3 numbers)", (v) => v.probsT2)),
    3: part(["majorityOfThree"], check("Probability the majority of three samples is correct (1 number)", (v) => v.majorityOfThree)),
  },
  "fq-rag-1": {
    1: part(["chunks"], check("Number of chunks (1 number)", (v) => v.chunks, whole)),
    2: part(["cosines", "topChunks"], check("3 cosines, then the 2 top chunk numbers (5 numbers)", (v) => [v.cosines, v.topChunks])),
  },
  "fq-rag-2": {
    1: part(["precisionAt3", "recallAt3"], check("precision@3 and recall@3 (2 numbers)", (v) => [v.precisionAt3, v.recallAt3])),
    2: part(["mrr"], check("MRR (1 number)", (v) => v.mrr)),
    3: part(["dcgAt4", "idcgAt4", "ndcgAt4"], check("DCG@4, ideal DCG@4, nDCG@4 (3 numbers)", (v) => [v.dcgAt4, v.idcgAt4, v.ndcgAt4])),
  },
  "fq-rag-3": { 1: part(["flatBytes", "pqTotalBytes", "compressionRatio"]) },
  "fq-hall-1": { 1: part(["allClaimsCorrect"]) },
  "fq-hall-2": {
    1: part(["precision", "recall", "f1"], check("Precision, recall, F1 (3 numbers)", (v) => [v.precision, v.recall, v.f1])),
    2: part(["groundedness"], check("Groundedness (1 number)", (v) => v.groundedness)),
  },
  "fq-bleu-1": {
    1: part(["p1", "p2"], check("P1 and P2 (2 numbers)", (v) => [v.p1, v.p2])),
    2: part(["bp"], check("Brevity penalty (1 number)", (v) => v.bp)),
    3: part(["geometricMean", "bleu2"], check("BLEU-2 (1 number)", (v) => v.bleu2)),
  },
  "fq-bleu-2": {
    1: part(["s2Rouge1Recall", "s2Rouge1Precision", "s2Rouge1F1", "s2Rouge2Recall"], check("ROUGE-1 recall, precision, F1, then ROUGE-2 recall of S2 (4 numbers)", (v) => [v.s2Rouge1Recall, v.s2Rouge1Precision, v.s2Rouge1F1, v.s2Rouge2Recall])),
    2: part(["s3Rouge1Recall", "s2RougeLRecall", "s3RougeLRecall"], check("ROUGE-1 recall of S3, ROUGE-L recall of S2, ROUGE-L recall of S3 (3 numbers)", (v) => [v.s3Rouge1Recall, v.s2RougeLRecall, v.s3RougeLRecall])),
  },
  "fq-bleu-3": { 1: part(["naivePrecision", "clippedPrecision", "brevityPenalties"]) },
  "fq-maps-1": { 2: part(["rowNormalised", "accuracy", "recall"]) },
  "fq-maps-2": {
    1: part(["scores", "weights"], check("The 3 x 3 weight matrix, row by row (9 numbers)", (v) => v.weights)),
    2: part(["argmaxPerRow", "strongestAboveDiagonal"], check("Most attended key per query (3 values), then the strongest cell above the diagonal (4 numbers)", (v) => [v.argmaxPerRow, v.strongestAboveDiagonal])),
  },
  "fq-expl-2": {
    1: part(["logit", "probability"], check("Logit and P(positive) (2 numbers)", (v) => [v.logit, v.probability])),
    2: part(["probabilityWithout", "occlusion"], check("Occlusion attribution of great, plot, boring (3 numbers)", (v) => v.occlusion)),
  },
  "fq-bias-1": {
    1: part(["selectionA", "selectionB", "demographicParityGap", "disparateImpact"], check("Selection rate A, selection rate B, parity gap, disparate-impact ratio (4 numbers)", (v) => [v.selectionA, v.selectionB, v.demographicParityGap, v.disparateImpact])),
    2: part(["tprA", "tprB", "equalOpportunityGap"], check("TPR A, TPR B, equal-opportunity gap (3 numbers)", (v) => [v.tprA, v.tprB, v.equalOpportunityGap])),
    3: part(["predictiveParityGap"]),
  },
  "fq-bias-2": { 1: part(["cosHe", "cosShe", "association"]), 2: part(["genderDirection", "debiased", "associationAfter"]) },
};

/** { show: [value names], checks: [{ label, expect, tol }] } of part i; empty when the part has no live values. */
export const partSpec = (q, i) => PARTS[q.id]?.[i] ?? { show: [], checks: [] };
