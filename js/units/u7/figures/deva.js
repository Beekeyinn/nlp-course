// 7.2.3 figures: Devanagari words as code points, grapheme clusters and bytes; toy byte-level BPE cost; a counting stepper.
// Counts: js/core/unicode.js (rule clusters, not Intl.Segmenter, so a page and the exam agree). Tokens: the preprocessing toy tokenizer.
import { codePoints, fertility, graphemeFallback, textUnits, utf8Bytes } from "../../../core/preprocessing.js";
import { T, h } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { DEFAULT_EN } from "../../../modules/preprocessing/data.js";
import { toyTokens } from "../../../modules/preprocessing/toy.js";
import { rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { vocabSizes } from "../compute.js";
import { subject as deva } from "../text/u7-2-3.js";

const c = (t, sub, cls = "is-on") => ({ t, sub, cls });
const int = (x) => fmt(x, 0);
const STEMS = ["नेपाल", "देश", "घर"];
const SUFFIXES = ["को", "मा"];

const hexBytes = (ch) => utf8Bytes(ch).map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");

const units = (text) => {
  const u = textUnits(text);
  return { text, codePoints: u.codePoints, clusters: u.graphemesRules, bytes: u.bytes };
};

/** Every number the beats, steps, exam and pitfalls quote. */
export function devaFacts() {
  const D = deva.data;
  const [nepal, sundar, desh, ho] = D.words;
  const sentence = textUnits(D.sentence);
  const spaces = sentence.words - 1; // one space between words
  const t = D.toyBpe;
  const tok = { neEn: toyTokens(D.sentence, "en", t.englishOnlyMerges), neBoth: toyTokens(D.sentence, "both", t.bothMerges), enEn: toyTokens(DEFAULT_EN, "en", t.englishOnlyMerges), enBoth: toyTokens(DEFAULT_EN, "both", t.bothMerges) };
  const enWords = DEFAULT_EN.split(/\s+/).length;
  const words = [nepal, sundar, desh, ho].map(units);
  return {
    D,
    nepal: units(nepal),
    sundar: units(sundar),
    nepalko: units(`${nepal}को`),
    desh: units(desh),
    ho: units(ho),
    words,
    sentence: { text: D.sentence, words: sentence.words, codePoints: sentence.codePoints, clusters: sentence.graphemesRules, bytes: sentence.bytes },
    spaces,
    devCodePoints: sentence.codePoints - spaces,
    devClusters: words.reduce((a, w) => a + w.clusters, 0),
    tok,
    enWords,
    fert: { neEn: fertility(tok.neEn, sentence.words), neBoth: fertility(tok.neBoth, sentence.words), enEn: fertility(tok.enEn, enWords) },
    merges: t,
    bytesPer: D.bytesPerCodePoint,
  };
}

// code-point cards, grouped by grapheme cluster; they land left to right
function wordEl(ctx, info, text) {
  const clusters = graphemeFallback(text);
  const n = codePoints(text).length;
  const strip = h(
    "div",
    { class: "gc-strip", lang: "ne", role: "group", "aria-label": `${text}: ${n} code points in ${clusters.length} grapheme clusters` },
    ...clusters.map((g) =>
      h("span", { class: "gc" }, ...codePoints(g).map((cp) => h("span", { class: `cp cp-${cp.kind}` }, h("span", { class: "cp-ch" }, cp.char), h("span", { class: "cp-hex" }, cp.hex), h("span", { class: "cp-bytes" }, hexBytes(cp.char)), h("span", { class: "cp-kind" }, cp.kind)))),
    ),
  );
  info.later(() => strip.querySelectorAll(".cp").forEach((el, i) => ctx.motion.animate(el, [{ opacity: 0, transform: "translateY(0.5rem)" }], { dur: 260, ease: "--ease-out", delay: ctx.motion.stagger(i, 600) })));
  return strip;
}

// n token boxes, one per token; they appear one after another
function stripEl(ctx, info, n, wide) {
  const strip = h("span", { class: `u7-strip${wide ? " is-wide" : ""}`, role: "img", "aria-label": `${n} tokens` }, ...Array.from({ length: n }, () => h("span", { class: "u7-tok" })));
  info.later(() => [...strip.children].forEach((t, i) => ctx.motion.animate(t, [{ opacity: 0, transform: "scaleY(0.2)" }], { dur: 200, ease: "--ease-out", delay: ctx.motion.stagger(i, 700) })));
  return h("div", { class: "u7-stripwrap" }, strip, h("span", { class: "u7-n" }, `${n} token${n === 1 ? "" : "s"}`));
}

export function devaStates() {
  const f = devaFacts();
  const max = Math.max(...[f.nepal, f.sundar, f.nepalko].map((u) => u.bytes));
  const bars = (u) => [
    { label: "code points", value: u.codePoints, max, text: int(u.codePoints), fmt: int },
    { label: "grapheme clusters", value: u.clusters, max, text: int(u.clusters), fmt: int },
    { label: "UTF-8 bytes", value: u.bytes, max, text: int(u.bytes), fmt: int },
  ];
  const digit = (d) => String.fromCodePoint(0x966 + d);
  const year = "२०८२";
  const nfc = "क़".normalize("NFC");
  const forms = STEMS.flatMap((st) => [st, ...SUFFIXES.map((x) => st + x)]);
  const v = vocabSizes(STEMS.length, SUFFIXES.length);
  return [
    { rows: [{ label: `${f.nepal.text}: one card per code point, one box per grapheme cluster`, el: (ctx, info) => wordEl(ctx, info, f.nepal.text) }, { bars: bars(f.nepal) }], note: "The same word counted as code points, clusters and bytes." },
    { rows: [f.nepal, f.sundar, f.nepalko].map((u) => ({ label: u.text, bars: bars(u) })), note: "Three words, each counted in three units." },
    { rows: [{ label: `${f.sundar.text}: the virama joins न and द`, el: (ctx, info) => wordEl(ctx, info, f.sundar.text) }, { bars: bars(f.sundar) }], note: "The code points of the word grouped into clusters." },
    {
      legend: [{ t: "precomposed spelling", cls: "is-miss" }, { t: "after NFC", cls: "is-win" }],
      rows: [
        { label: "One letter, stored two ways", chips: [c("क़", "U+0958, one code point", "is-miss"), c(nfc, `NFC: ${codePoints(nfc).map((p) => p.hex).join(" ")}`, "is-win")] },
        { label: "Sentence end and digits", chips: [c("।", "danda U+0964"), c(year, `digits at U+0966 to U+096F: ${[...year].map((ch) => ch.codePointAt(0) - 0x966).join("")}`)] },
        { label: "Devanagari digits 0 to 9", chips: Array.from({ length: 10 }, (_, d) => c(digit(d), `→ ${d}`)) },
      ],
      note: "NFC maps the precomposed spelling to its two code points.",
    },
    {
      legend: [{ t: "one token", cls: "is-on" }],
      rows: [
        { label: `Nepali sentence, tokenizer trained on English only (${int(f.merges.englishOnlyMerges)} merges)`, el: (ctx, info) => stripEl(ctx, info, f.tok.neEn, false) },
        { label: `Nepali sentence, trained on English and Nepali (${int(f.merges.bothMerges)} merges)`, el: (ctx, info) => stripEl(ctx, info, f.tok.neBoth, true) },
        { label: "English sentence of the same meaning", el: (ctx, info) => stripEl(ctx, info, f.tok.enEn, true) },
        {
          label: "Tokens per word (fertility)",
          bars: [
            { label: "Nepali, English-only", value: f.fert.neEn, max: f.fert.neEn, text: fmt(f.fert.neEn, 2), fmt: (x) => fmt(x, 2) },
            { label: "Nepali, trained on both", value: f.fert.neBoth, max: f.fert.neEn, text: fmt(f.fert.neBoth, 2), fmt: (x) => fmt(x, 2) },
            { label: "English", value: f.fert.enEn, max: f.fert.neEn, text: fmt(f.fert.enEn, 2), fmt: (x) => fmt(x, 2) },
          ],
        },
      ],
    },
    {
      legend: [{ t: "suffix piece", cls: "is-sub" }, { t: "whole word form", cls: "is-on" }],
      rows: [
        { label: `Word-level vocabulary: ${int(v.word)} entries`, chips: forms.map((t) => c(t, "", "is-on")) },
        { label: `Subword vocabulary: ${int(v.subword)} entries`, chips: [...STEMS.map((t) => c(t, "stem", "is-win")), ...SUFFIXES.map((t) => c(t, "suffix", "is-sub"))] },
      ],
      note: `${STEMS[0]} + ${SUFFIXES[0]} = ${STEMS[0]}${SUFFIXES[0]}: one stem and one suffix piece.`,
    },
  ];
}

export const devaFigure = rowsFigure(() => devaStates());

/** Steps for the Step part: count the sentence in four units, then tokens under two tokenizers. */
export function devaSteps() {
  const f = devaFacts();
  const s = f.sentence;
  const words = s.text.split(" ");
  const sub = (key, label) => ({ label: s.text, chips: [...f.words.map((u) => c(u.text, `${int(u[key])} ${label}`)), c("spaces", int(f.spaces), "is-sub")] });
  const maxBytes = s.bytes;
  const tokBars = (both) => ({
    label: "Tokens for the Nepali sentence",
    bars: [
      { label: "UTF-8 bytes", value: s.bytes, max: maxBytes, text: int(s.bytes), fmt: int },
      { label: "English-only tokenizer", value: f.tok.neEn, max: maxBytes, text: int(f.tok.neEn), fmt: int },
      ...(both ? [{ label: "trained on both", value: f.tok.neBoth, max: maxBytes, text: int(f.tok.neBoth), fmt: int }] : []),
    ],
  });
  return [
    { label: "Words", caption: `${s.text} has ${int(s.words)} words.`, latex: T`\#\text{words}=${s.words}`, values: { words: int(s.words) }, highlight: "words", rows: [{ label: s.text, chips: words.map((t) => c(t)) }] },
    { label: "Code points", caption: `Count every code point, spaces included: ${int(s.codePoints)}.`, latex: T`${f.devCodePoints}+${f.spaces}=${s.codePoints}`, values: { words: int(s.words), "code points": int(s.codePoints) }, highlight: "code points", rows: [sub("codePoints", "code points")] },
    { label: "Grapheme clusters", caption: `Group them into letters as a reader sees them: ${int(s.clusters)}.`, latex: T`${f.devClusters}+${f.spaces}=${s.clusters}`, values: { "code points": int(s.codePoints), "grapheme clusters": int(s.clusters) }, highlight: "grapheme clusters", rows: [sub("clusters", "clusters")] },
    { label: "UTF-8 bytes", caption: `Each Devanagari code point takes ${int(f.bytesPer)} bytes and a space takes 1: ${int(s.bytes)}.`, latex: T`${f.bytesPer}\times${f.devCodePoints}+${f.spaces}=${s.bytes}`, values: { "code points": int(s.codePoints), "UTF-8 bytes": int(s.bytes) }, highlight: "UTF-8 bytes", rows: [sub("bytes", "bytes")] },
    { label: "Tokens, trained on English only", caption: `Count the tokens from the English-only tokenizer: ${int(f.tok.neEn)} tokens for ${int(s.words)} words.`, latex: T`\text{fertility}=\dfrac{${f.tok.neEn}}{${s.words}}=${fmt(f.fert.neEn, 2)}`, values: { tokens: int(f.tok.neEn), "tokens per word": fmt(f.fert.neEn, 2) }, highlight: "tokens per word", rows: [tokBars(false)] },
    { label: "Tokens, trained on both", caption: `With ${int(f.merges.bothMerges)} merges on English and Nepali, it needs ${int(f.tok.neBoth)} tokens.`, latex: T`\text{fertility}=\dfrac{${f.tok.neBoth}}{${s.words}}=${fmt(f.fert.neBoth, 2)}`, values: { tokens: int(f.tok.neBoth), "tokens per word": fmt(f.fert.neBoth, 2) }, highlight: "tokens per word", rows: [tokBars(true)] },
  ];
}

export const devaStepFigure = steppedFigure(devaSteps);
