// Shared BPE state: the tokenizer lab, the BPE lab, the data-flow and the research plot read one model. Numbers: js/core.
import { bpeTrain, initWords, pairCounts, parseCorpus } from "../../core/preprocessing.js";
import { store } from "../../ui/dom.js";

export const DEFAULT_CORPUS = "low*5 lower*2 newest*6 widest*3";
const MAX_MERGES = 500;

/** model = { st, view(state?) }. view() returns the full training run plus the first k merges. */
export function createBpeModel(segmenter) {
  const st = store({ corpus: DEFAULT_CORPUS, unit: "char", k: 10, word: "lowest", trace: 1 });
  let cacheKey = "";
  let cached = null;

  function train(s) {
    const key = `${s.unit}\u0000${s.corpus}`;
    if (key !== cacheKey) {
      const opts = { unit: s.unit, endMarker: true, segmenter };
      const corpus = parseCorpus(s.corpus);
      const words = initWords(corpus, opts);
      cacheKey = key;
      cached = { opts, corpus, words, full: bpeTrain(words, MAX_MERGES) };
    }
    return cached;
  }

  function view(s = st.get()) {
    const t = train(s);
    const total = t.full.merges.length;
    const k = Math.min(s.k, total);
    const n = total ? Math.max(1, Math.min(s.trace, total)) : 0;
    const current = k ? t.full.trace[k - 1].words : t.words;
    const sumSymbols = (ws) => ws.reduce((a, w) => a + w.count * w.symbols.length, 0);
    return {
      ...t,
      state: s,
      total,
      k,
      n,
      tr: n ? t.full.trace[n - 1] : null,
      merges: t.full.merges.slice(0, k),
      vocabSize: new Set([...t.full.base, ...t.full.merges.slice(0, k).map((m) => m.symbol)]).size,
      current,
      counts: pairCounts(current),
      symbolsBefore: sumSymbols(t.words),
      symbolsAfter: sumSymbols(current),
      wordTokens: t.words.reduce((a, w) => a + w.count, 0),
    };
  }

  return { st, view };
}
