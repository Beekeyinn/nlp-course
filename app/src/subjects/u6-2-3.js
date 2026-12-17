// 6.2.3 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level,
// display strings under values.f (4 dp) and values.u (units). Every number comes from js/core/rag.js.
import { dcgAt, dcgTerms, hitRateAtK, idcgAt, idealRels, mrr, ndcgAt, precisionAtK, recallAtK, relevantIn } from "../../../js/core/rag.js";
import { fmtTree } from "./fmt-tree.js";

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT_RANKS = [2, 3, 1];

const SEE_IDS = ["A", "B", "C", "D"];

const ranks = (rels) => rels.map((_, i) => i + 1);
const recips = (rs) => rs.map((r) => (r > 0 ? 1 / r : 0));
const round2 = (x) => Math.round(x * 100) / 100;

// One graded list: terms, DCG, ideal order, ideal terms, IDCG, nDCG. allRels = every relevant grade in the collection (IDCG variant).
function graded(rels, K, allRels = rels) {
  const ideal = idealRels(allRels);
  return {
    rels,
    K,
    terms: dcgTerms(rels, K),
    dcg: dcgAt(rels, K),
    ideal,
    idTerms: dcgTerms(ideal, K),
    idcg: idcgAt(rels, K, allRels),
    ndcg: ndcgAt(rels, K, allRels),
  };
}

export function bind(subject) {
  const D = subject.data;

  // Coverage and purity on the five-chunk list. "more" = the same list when more relevant chunks exist than the list holds.
  const R = D.recallExample;
  const moreTotal = D.list2.total;
  const rc = {
    rels: R.rels,
    chunkIds: R.chunkIds,
    K: R.K,
    total: R.total,
    moreTotal,
    found: relevantIn(R.rels, R.K),
    recall: recallAtK(R.rels, R.K, R.total),
    recallMore: recallAtK(R.rels, R.K, moreTotal),
    precision: precisionAtK(R.rels, R.K),
    hit: hitRateAtK(R.rels, R.K),
    firstRank: R.rels.findIndex((r) => r > 0) + 1,
  };
  const sweep = ranks(R.rels).map((K) => ({
    K,
    found: relevantIn(R.rels, K),
    recall: recallAtK(R.rels, K, R.total),
    recallMore: recallAtK(R.rels, K, moreTotal),
    precision: precisionAtK(R.rels, K),
    hit: hitRateAtK(R.rels, K),
  }));

  const M = D.mrrExample.ranks;
  const mr = { n: M.length, ranks: M, recips: recips(M), mrr: mrr(M) };

  const nd = graded(D.ndcgExample.rels, D.ndcgExample.K);
  nd.hand = { dcg: round2(nd.dcg), idcg: round2(nd.idcg), ndcg: round2(nd.dcg) / round2(nd.idcg) };
  nd.handNdcg = round2(nd.ndcg);

  const s5 = D.ndcgSlide5;
  const three = graded(s5.rels, s5.K);

  const L2 = D.list2;
  const l2 = {
    rels: L2.rels,
    K: L2.K,
    total: L2.total,
    found: relevantIn(L2.rels, L2.K),
    recall: recallAtK(L2.rels, L2.K, L2.total),
    precision: precisionAtK(L2.rels, L2.K),
    hit: hitRateAtK(L2.rels, L2.K),
    ranks: L2.ranks,
    recips: recips(L2.ranks),
    mrr: mrr(L2.ranks),
  };

  const l3 = graded(D.list3.rels, D.list3.K);

  const MC = D.missedChunk;
  const ms = graded(MC.rels, MC.K, MC.allRels);
  ms.allRels = MC.allRels;
  // Same ideal list built from the printed 4-dp discount and terms: the hand-rounded IDCG the text compares with the exact one.
  const r4 = (x) => Number(x.toFixed(4));
  const handTerm = r4(ms.idTerms[1].gain / r4(ms.idTerms[1].discount));
  const handIdcg = r4(ms.idTerms[0].term) + handTerm + r4(ms.idTerms[2].term) + r4(ms.idTerms[3].term);
  ms.hand = { term: handTerm, idcg: handIdcg, ndcg: r4(ms.dcg) / handIdcg };
  if (ms.hand.ndcg.toFixed(4) !== ms.ndcg.toFixed(4)) throw new Error("6.2.3: hand and exact nDCG of the missed-chunk variant differ at 4 dp");

  // Compute question: MRR of the alternative first-hit ranks and the mistakes behind each wrong option.
  const meanRank = ALT_RANKS.reduce((s, r) => s + r, 0) / ALT_RANKS.length;
  const keyed = {
    meanRank,
    reciprocalOfMean: 1 / meanRank,
    right: mrr(ALT_RANKS),
    productOfReciprocals: recips(ALT_RANKS).reduce((p, x) => p * x, 1),
  };
  const alt = { ranks: ALT_RANKS, recips: recips(ALT_RANKS), n: ALT_RANKS.length, meanRank, reciprocalOfMean: keyed.reciprocalOfMean, mrr: keyed.right, product: keyed.productOfReciprocals };

  // See-it rows for RankList: actual order, then the same chunks sorted best first (each keeps its own score).
  const chunks = nd.rels.map((rel, i) => ({ id: `Chunk ${SEE_IDS[i]}`, score: D.seeScores[i], rel }));
  const byGrade = chunks.map((c, i) => ({ c, i })).sort((a, b) => b.c.rel - a.c.rel || a.i - b.i).map((x) => x.c);
  const see = {
    K: nd.K,
    actual: chunks.map((c, i) => ({ ...c, ...nd.terms[i] })),
    ideal: byGrade.map((c, i) => ({ ...c, ...nd.idTerms[i] })),
  };

  const raw = {
    rc,
    sweep,
    mr,
    nd,
    three,
    l2,
    l3,
    ms,
    alt,
    see,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    exRecall: rc.recall,
    exPrecision: rc.precision,
    exL2: [l2.recall, l2.precision],
    exL2Mrr: l2.mrr,
    exNdDcg: nd.dcg,
    exNdIdcg: [nd.idcg, nd.ndcg],
    exL3Dcg: l3.dcg,
    exL3Ndcg: [l3.idcg, l3.ndcg],
  };

  const u = {
    wasted: `${Math.round((1 - rc.precision) * 100)}%`,
    recallPct: `${Math.round(rc.recall * 100)}%`,
    nd2: nd.handNdcg.toFixed(2), // nDCG at two decimals, the answer both divisions agree on
    idHand: (nd.idTerms[1].gain / Number(nd.idTerms[1].discount.toFixed(4))).toFixed(4), // second ideal term from the printed discount
  };

  // Whole numbers kept at four decimals (1.0000), for the values the Work it out question asks to four decimals.
  const g = fmtTree({ rc: { recall: rc.recall, precision: rc.precision }, mr: { recips: mr.recips } }, { plainIntegers: false });

  return {
    values: { ...raw, f: fmtTree(raw), g, u },
    compute: {
      input: { ranks: `[${ALT_RANKS.join(", ")}]` },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { ranks: "rank of the first relevant chunk for each of three queries" },
    },
  };
}
