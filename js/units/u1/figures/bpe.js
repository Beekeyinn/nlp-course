// 1.2.2 figure states, Step data and the numbers pitfalls quote. All from js/core (bpe.js).
import { bpeEncode, bpeTrain, initWords, pairCounts, parseCorpus, splitWord } from "../../../core/preprocessing.js";
import { fmt } from "../../../ui/format.js";
import { DEFAULT_CORPUS } from "../../../modules/preprocessing/bpe-model.js";
import { rowsFigure } from "./rows.js";

export const NEW_WORD = "lowest";
const SHOWN = 6; // merges drawn in the figure and the stepper
const int = (x) => fmt(x, 0);
const pair = (c) => `${c.pair[0]} + ${c.pair[1]}`;

const train = (k) => bpeTrain(initWords(parseCorpus(DEFAULT_CORPUS)), k);

/** Pitfall numbers: how many pairs tie for first and at what count; symbols of an unseen word with no merges. */
export function bpeFacts() {
  const counts = pairCounts(initWords(parseCorpus(DEFAULT_CORPUS)));
  const tied = counts.filter((c) => c.count === counts[0].count);
  return { top: counts[0].count, tied: tied.map((c) => `${c.pair[0]}+${c.pair[1]}`), xyz: splitWord("xyz").length };
}

// word chips keep their id across states, so a changed word pops in place; merged symbols are amber, the pair that fused in this state
// (fuse = the merge) is drawn as two halves that slide together.
const symsOf = (w, merged, fuse) => w.symbols.map((t) => ({ t, m: merged.has(t), f: fuse && t === fuse.symbol ? fuse.pair : undefined }));
const wordChips = (words, merged = new Set(), fuse = null, pre = "w") =>
  words.map((w, i) => ({ id: `${pre}${i}`, t: w.symbols.join(" "), sub: `×${w.count}`, cls: fuse && w.symbols.includes(fuse.symbol) ? "is-merged" : "is-on", sym: symsOf(w, merged, fuse) }));
const pairBars = (counts, n = 6) => counts.slice(0, n).map((c, i) => ({ id: pair(c), label: `${pair(c)}${i === 0 ? " (winner)" : ""}`, value: c.count, max: counts[0].count, text: int(c.count), fmt: int }));
const LEGEND = [{ t: "base symbol", hue: "base" }, { t: "merged symbol", hue: "merged" }];

export function bpeStates() {
  const full = train(SHOWN);
  const t = full.trace[0];
  const base = full.base.length;
  const start = initWords(parseCorpus(DEFAULT_CORPUS));
  const m1 = full.merges[0];
  return [
    {
      legend: LEGEND,
      rows: [
        { label: "Corpus before merging", chips: wordChips(start) },
        { label: "Pair counts before merge 1", bars: pairBars(t.counts) },
        { label: `After merge 1: ${pair(t.best)}`, chips: wordChips(t.words, new Set([m1.symbol]), m1, "a") },
      ],
      note: `${pair(t.best)} occurs ${int(t.best.count)} times and becomes ${t.best.pair[0] + t.best.pair[1]}. The vocabulary grows from ${int(base)} to ${int(base + 1)} symbols.`,
    },
    {
      legend: LEGEND,
      rows: Array.from({ length: full.merges.length + 1 }, (_, j) => ({
        label: j ? `After merge ${j}: ${pair(full.merges[j - 1])}` : `${NEW_WORD}, no merges yet`,
        chips: bpeEncode(NEW_WORD, full.merges.slice(0, j)).map((s, i) => ({ id: `e${j}-${i}`, t: s, cls: j && s.length > 1 ? "is-merged" : "is-on" })),
      })),
      note: `${NEW_WORD} becomes ${int(bpeEncode(NEW_WORD, full.merges).length)} tokens after ${int(full.merges.length)} merges, replayed in learned order.`,
    },
  ];
}

export const bpeFigure = rowsFigure(() => bpeStates());

/** Stepper steps: split, then each merge, then encode a new word. */
export function bpeSteps() {
  const full = train(SHOWN);
  const start = initWords(parseCorpus(DEFAULT_CORPUS));
  const len = (ws) => ws.reduce((a, w) => a + w.count * w.symbols.length, 0);
  const vocab = (k) => new Set([...full.base, ...full.merges.slice(0, k).map((m) => m.symbol)]).size;
  const steps = [
    {
      label: "Split into symbols",
      caption: `Every word becomes its letters plus the end marker: ${int(len(start))} symbols in all.`,
      latex: String.raw`C=\{(w_i,\,n_i)\}`,
      values: { "corpus length": int(len(start)), "vocabulary size": int(vocab(0)) },
      highlight: "corpus length",
      legend: LEGEND,
      rows: [{ label: "Words as symbols", chips: wordChips(start) }],
    },
  ];
  full.trace.forEach((t, i) => {
    const m = full.merges[i];
    steps.push({
      label: `Merge ${i + 1}`,
      caption: `${pair(m)} occurs ${int(m.count)} times, the most of any pair, so it becomes ${m.symbol}.`,
      latex: String.raw`\mathrm{count}(a^{*},b^{*})=${m.count}`,
      values: { "pair merged": pair(m), count: int(m.count), "vocabulary size": int(vocab(i + 1)), "corpus length": int(len(t.words)) },
      highlight: "pair merged",
      legend: LEGEND,
      rows: [
        { label: "Pair counts before the merge", bars: pairBars(t.counts, 5) },
        { label: "Corpus after the merge", chips: wordChips(t.words, new Set(full.merges.slice(0, i + 1).map((x) => x.symbol)), m) },
      ],
    });
  });
  const enc = bpeEncode(NEW_WORD, full.merges);
  steps.push({
    label: "Encode a new word",
    caption: `${NEW_WORD} is cut into letters, then the merges are replayed in order: ${int(enc.length)} tokens.`,
    latex: String.raw`\mathrm{encode}(w)=\text{replay merges }1,\dots,k`,
    values: { word: NEW_WORD, tokens: enc.join(" "), "token count": int(enc.length) },
    highlight: "tokens",
    rows: [{ label: `${NEW_WORD} after ${int(full.merges.length)} merges`, chips: enc.map((s) => ({ t: s, cls: "is-sub" })) }],
  });
  return steps;
}
