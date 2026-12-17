// 6.2.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level,
// display strings under values.f (4 dp), values.g (digit groups) and values.u (units). Every number comes from js/core.
import { cosine } from "../../../js/core/tfidf.js";
import { denseRetrieval, exactSearch, indexMemory, ivfSearch, kmeans, makePoints, probeCurve, rankOf, recallOf } from "../../../js/core/rag.js";
import { ivfWork } from "../../../js/core/retrieval.js";
import { hybridScore, rrfFuse } from "../../../js/core/grounding.js";
import { fmt, fmtVec } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Plain number: trailing zeros trimmed, so 1 and 0 print as typed and 0.7 as 0.7.
const plain = (x) => String(+x.toFixed(4));

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const norm = (a) => Math.sqrt(dot(a, a));
const group = (n) => Math.round(n).toLocaleString("en-US");
const GIB = 2 ** 30;
const MIB = 2 ** 20;

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { q: [1, 2], c: [2, 1] };

// One whole vector as text: whole numbers plain, otherwise 4 dp.
function text(v) {
  const num = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
  const go = (a) => (Array.isArray(a) ? `[${a.map(go).join(", ")}]` : num(a));
  return go(v);
}

// One IVF probe level of the toy index: scanned count, true neighbours found, recall.
function level(points, index, exact, q, k, nprobe) {
  const r = ivfSearch(points, index, q, k, nprobe);
  const found = r.top.filter((t) => exact.some((e) => e.i === t.i)).length;
  return { nprobe, scanned: r.scanned, found, recall: recallOf(r.top, exact), share: r.scanned / points.length };
}

export function bind(subject) {
  const D = subject.data;
  const { q, C, k } = D.dense;
  const dn = denseRetrieval(q, C, k);
  const { a, b, c } = D.slideVectors;
  const ab = { dot: dot(a, b), cos: cosine(a, b) };
  const ac = { dot: dot(a, c), cos: cosine(a, c) };
  const parallel = { dot: dot([1, 1], [2, 2]), cos: cosine([1, 1], [2, 2]) };

  // Toy IVF index: 60 points, six cells; probeCurve gives recall and scan count for every nprobe.
  const T = D.toyIndex;
  const points = makePoints(T.points, { clusters: T.clusters, seed: T.seed, spread: T.spread });
  const index = kmeans(points, T.cells);
  const exact = exactSearch(points, T.query, T.k);
  const levels = probeCurve(points, index, T.query, T.k).map((r) => level(points, index, exact, T.query, T.k, r.nprobe));
  const curve = levels;
  const toy = { n: points.length, cells: T.cells, k: T.k, one: levels[0], two: levels[1], curve };

  const sc = D.scale;
  const work = ivfWork(sc);
  const scale = { ...sc, cellSize: sc.n / sc.cells, work, speedup: Math.round(sc.n / work), exactCost: sc.n * sc.dim, ratio: sc.n / work };
  const big = indexMemory(D.memory);
  const ES = D.examScale;
  const exWork = ivfWork(ES);
  const exMemory = indexMemory(ES);
  const exs = { ...ES, cellSize: ES.n / ES.cells, work: exWork, speedup: Math.round(ES.n / exWork), exactCost: ES.n * ES.dim, ...exMemory };
  const memory = { ...D.memory, flat: big.flat, pq: big.pq, ratio: big.ratio };

  // Fusion: the semantic list is the cosine ranking above; the keyword list is the rank of the authored keyword scores.
  const H = D.hybrid;
  const ids = C.map((_, i) => `c${i + 1}`);
  const order = (scores) => scores.map((_, i) => i).sort((x, y) => scores[y] - scores[x] || x - y);
  const semList = dn.order.map((i) => ids[i]);
  const kwList = order(H.sparse).map((i) => ids[i]);
  const fused = rrfFuse([semList, kwList], H.k);
  const rrfById = Object.fromEntries(fused.map((r) => [r.id, r.score]));
  const blend = hybridScore(dn.cosines, H.sparse, H.alpha);
  const hyb = {
    ...H,
    ids,
    dense: dn.cosines,
    semList,
    kwList,
    semRanks: rankOf(dn.cosines),
    kwRanks: rankOf(H.sparse),
    rrf: ids.map((id) => rrfById[id]),
    firstRrf: fused[0].id,
    blend,
    beta: 1 - H.alpha,
    firstBlend: ids[order(blend)[0]],
  };

  // Compute question: cosine of the alternative pair and the mistakes that give each wrong option.
  const altDot = dot(ALT.q, ALT.c);
  const altLen = [norm(ALT.q), norm(ALT.c)];
  const keyed = {
    dotOnly: altDot,
    right: cosine(ALT.q, ALT.c),
    distance: Math.hypot(ALT.q[0] - ALT.c[0], ALT.q[1] - ALT.c[1]),
    overSquares: altDot / (altLen[0] ** 2 + altLen[1] ** 2),
  };
  const alt = { dot: altDot, lenQ: altLen[0], lenC: altLen[1], cos: keyed.right, distance: keyed.distance };

  const raw = {
    q,
    C,
    k,
    dots: dn.dots,
    norms: dn.norms,
    qNorm: dn.qNorm,
    cosines: dn.cosines,
    denoms: dn.norms.map((n) => dn.qNorm * n),
    order: dn.order,
    top: dn.top,
    topIds: dn.top.map((i) => i + 1),
    a,
    b,
    c,
    ab,
    ac,
    abTerms: a.map((x, i) => x * b[i]),
    acTerms: a.map((x, i) => x * c[i]),
    norms4: [a, b, c].map(norm),
    parallel,
    toy,
    scale,
    memory,
    exs,
    hyb,
    alt,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    exDots: dn.dots,
    exCosines: dn.cosines,
    exAbDots: [ab.dot, ac.dot],
    exAbCos: [ab.cos, ac.cos],
    exWork,
    exMem: [exMemory.flat, exMemory.pq, exMemory.ratio],
    exRrf: hyb.rrf,
    exBlend: blend,
  };

  const g = {
    scale: { n: group(sc.n), cellSize: group(scale.cellSize), work: group(work), exactCost: group(scale.exactCost) },
    exs: { n: group(ES.n), cellSize: group(exs.cellSize), work: group(exWork), exactCost: group(exs.exactCost), flat: group(exMemory.flat), pq: group(exMemory.pq) },
    memory: { n: group(memory.n), flat: group(memory.flat), pq: group(memory.pq) },
  };
  const u = {
    flatGiB: (big.flat / GIB).toFixed(1),
    pqMiB: (big.pq / MIB).toFixed(0),
    oneShare: `${Math.round(toy.one.share * 100)}%`,
    twoShare: `${Math.round(toy.two.share * 100)}%`,
  };

  const m = {
    q: text(q),
    C: C.map(text),
    cosines: text(dn.cosines),
    cosines4: fmtVec(dn.cosines), // all four decimals, so a zero prints 0.0000
    hybDense: text(dn.cosines),
    hybSparse: text(H.sparse),
  };

  return {
    values: { ...raw, f: fmtTree(raw), h: fmtTree({ qNorm: dn.qNorm, norms: dn.norms, denoms: raw.denoms, cosines: dn.cosines }, { plainIntegers: false }), n: fmtTree(raw, { format: plain }), g, u, m },
    compute: {
      input: { q: text(ALT.q), c: text(ALT.c) },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { q: "query vector", c: "chunk vector" },
    },
  };
}
