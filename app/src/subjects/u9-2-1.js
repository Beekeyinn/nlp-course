// 9.2.1 binding. Takes loaded text subject. Raw numbers top level; f = 4 dp strings, n = trimmed strings, t / s = word strings.
// Every number from js/core. Stage grid and claim combos precomputed here so figures print, never compute.
import { mean } from "../../../js/core/ethics.js";
import { claimSupport } from "../../../js/core/grounding.js";
import { chain, faithfulness, hallucinationRate, rate } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { trim4 as plain } from "./u9-shared.js";

const words = (s) => s.trim().split(/\s+/).length;
const LOW = 0.5;
const STEP = 0.05;
const COUNT = 11; // stops 0.5 to 1 in 0.05
const ROUND = 100; // stop values to 2 dp
const stops = Array.from({ length: COUNT }, (_, k) => Math.round((LOW + k * STEP) * ROUND) / ROUND);

// Verdict words and border styles of the claim tally, shared by Intuition and See.
const VERDICTS = { yes: { word: "Supported", style: "solid" }, no: { word: "Not supported", style: "dashed" } };

// One claim set: counts, faithfulness, rate, all through core.
function judge(flags) {
  const { supported, total } = claimSupport(flags);
  const faith = faithfulness(supported, total);
  return { supported, total, faith, rate: hallucinationRate(faith) };
}

export function bind(subject) {
  const D = subject.data;
  const S = D.summary;
  const flags = S.claims.map((c) => c.supported);
  const now = judge(flags);
  if (now.total !== D.claims.total || now.supported !== D.claims.supported) {
    throw new Error(`u9-2-1: summary claims give ${now.supported} of ${now.total}, data.claims says ${D.claims.supported} of ${D.claims.total}`);
  }

  const { retrieval, faithfulGivenRetrieval: gen } = D.rag;
  const stopOf = (v) => stops.findIndex((s) => Math.abs(s - v) < 1e-9);
  if (stopOf(retrieval) < 0 || stopOf(gen) < 0) throw new Error(`u9-2-1: rag ${retrieval} and ${gen} must sit on the slider stops ${stops.join(", ")}`);
  const pipe = chain(retrieval, gen);

  // Every claim set of the Intuition checkboxes: bit i set = claim i supported.
  const combos = Array.from({ length: 2 ** flags.length }, (_, m) => judge(flags.map((_, i) => Boolean((m >> i) & 1))));
  const mask = flags.reduce((m, ok, i) => m | (ok ? 1 << i : 0), 0);

  // Bars of every stage pair, weaker stage marked: stage[i][j] = { weaker: 0 | 1 | -1, bars }.
  const stage = stops.map((r) =>
    stops.map((g) => {
      const weaker = r < g ? 0 : g < r ? 1 : -1;
      return {
        weaker,
        bars: [
          { label: "Retrieval right", value: r, text: plain(r), mark: weaker === 0 ? "weaker" : undefined },
          { label: "Faithful given a good passage", value: g, text: plain(g), mark: weaker === 1 ? "weaker" : undefined },
          { label: "Faithful answer", value: chain(r, g), text: plain(chain(r, g)) },
        ],
      };
    }),
  );

  const sc = D.selfConsistency;
  const agreement = rate(sc.agree, sc.samples);

  // Compute question: the alternative stage reliabilities, and the mistake behind each wrong option.
  const A = D.altRag;
  const alt = { retrieval: A.retrieval, faithful: A.faithful, chain: chain(A.retrieval, A.faithful), mean: mean([A.retrieval, A.faithful]), weakest: Math.min(A.retrieval, A.faithful) };
  alt.fail = hallucinationRate(alt.chain);

  const passageText = S.passage.join(" ");
  const prompt = `Answer only from the passage and cite it. Passage: ${passageText} Question: ${S.question}`;
  const answer = S.claims.map((c) => c.text).join(" ");

  const raw = {
    topic: S.topic,
    question: S.question,
    passage: S.passage,
    sentences: S.passage.length,
    prompt,
    promptWords: words(prompt),
    answer,
    answerWords: words(answer),
    claims: S.claims.map((c) => c.text),
    kinds: S.claims.map((c) => c.kind ?? ""),
    flags,
    mask,
    total: now.total,
    supported: now.supported,
    missing: now.total - now.supported,
    badNo: flags.indexOf(false) + 1,
    faith: now.faith,
    rate: now.rate,
    rag: { retrieval, gen, chain: pipe },
    samples: sc.samples,
    agree: sc.agree,
    agreement,
    combos,
    // Slider stops and the product of every pair: chain[i][j] = stops[i] x stops[j].
    grid: { stops, step: STEP, chain: stops.map((r) => stops.map((g) => chain(r, g))), start: [stopOf(retrieval), stopOf(gen)] },
    alt,
    exFaith: [now.faith, now.rate],
    exChain: pipe,
    exAgree: agreement,
  };

  const t = { verdict: flags.map((ok) => (ok ? "supported" : "not supported")) };
  const s = { pct: String(+(pipe * ROUND).toFixed(1)) };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), t, s, stage, verdicts: VERDICTS },
    compute: {
      input: { retrieval: A.retrieval, faithful: A.faithful },
      options: [alt.chain, alt.mean, alt.weakest, alt.fail],
      optionKeys: ["chain", "mean", "weakest", "fail"],
      labels: { retrieval: "retrieval success", faithful: "faithful given retrieval" },
    },
  };
}
