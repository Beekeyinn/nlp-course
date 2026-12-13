// 7.2.1 and 7.2.2 figures: shared multilingual model, language sampling slider, cross-lingual transfer. Numbers from compute.js.
// Language counts and model facts from the papers, unverified.
import { s, h } from "../../../ui/dom.js";
import { scrollRegion, rangeField } from "../../../ui/forms.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { plain } from "../../u1/kit.js";
import { languageShares, retention, sum, transferGap } from "../compute.js";
import { subject as mu } from "../text/u7-2-1.js";
import { subject as xl } from "../text/u7-2-2.js";

const c = (t, sub, cls = "is-on") => ({ t, sub, cls });
const int = (x) => fmt(x, 0);

// ---- 7.2.1 multilingual transformers ----

const SIZE_NAMES = ["large language", "medium language", "small language"]; // illustrative labels for the sizes in the text

export function multiFacts() {
  const { sizes, alphas } = mu.data.sampling;
  const [a0, a1] = alphas;
  return { sizes, a0, a1, raw: languageShares(sizes, a0), flat: languageShares(sizes, a1), ...mu.data.languages };
}

const barRow = (label, value, text) =>
  h("div", { class: "u1-bar" }, h("span", { class: "u1-bl" }, label), h("span", { class: "u1-bt", "aria-hidden": "true" }, h("span", { class: "u1-bf", style: `inline-size:${(Math.max(0, Math.min(1, value)) * 100).toFixed(1)}%` })), h("span", { class: "u1-bv" }, text));

// two bar groups, raw share and flattened share; the slider moves the exponent
function samplingEl() {
  const f = multiFacts();
  const host = h("div", { class: "u7-sample" });
  const out = h("div", { class: "u1-bars" });
  const paint = (alpha) => {
    const flat = languageShares(f.sizes, alpha);
    out.replaceChildren(
      h("p", { class: "u1-rl" }, `Raw shares (α = ${plain(f.a0, 2)})`),
      ...f.raw.map((q, i) => barRow(`${SIZE_NAMES[i]} (${int(f.sizes[i])})`, q, fmt(q, 3))),
      h("p", { class: "u1-rl" }, `Flattened shares (α = ${fmt(alpha, 1)})`),
      ...flat.map((q, i) => barRow(`${SIZE_NAMES[i]} (${int(f.sizes[i])})`, q, fmt(q, 3))),
    );
  };
  const field = rangeField("Sampling exponent α", { min: 0.1, max: 1, step: 0.1, value: f.a1, show: (v) => fmt(v, 1) }, paint);
  paint(f.a1);
  host.append(h("div", { class: "ctl-row" }, field.el), out);
  return host;
}

export function multiStates() {
  const f = multiFacts();
  return [
    {
      rows: [
        { label: "Same meaning, three languages", chips: [c("नेपाल सुन्दर देश हो", "Nepali, Devanagari"), c("Nepal is a beautiful country", "English, Latin"), c("नेपाल एक सुंदर देश है", "Hindi, Devanagari")] },
        { label: "One shared transformer, one vocabulary", chips: [c("same weights for every language"), c("vectors land close together", "same meaning, any script", "is-win")] },
        { label: "Languages covered", bars: [{ label: "mBERT", value: f.mBERT, max: f.mBERT, text: `${int(f.mBERT)} languages` }, { label: "XLM-R", value: f.XLMR, max: f.mBERT, text: `${int(f.XLMR)} languages` }] },
      ],
    },
    {
      legend: [{ t: "piece shared across languages", cls: "is-win" }, { t: "script with little training text", cls: "is-miss" }],
      rows: [
        { label: "One subword tokeniser for all text (WordPiece in mBERT, SentencePiece in XLM-R)", chips: [c("digits", "2082", "is-win"), c("names", "Nepal", "is-win"), c("Latin roots", "", "is-win")] },
        { label: "Pieces per word", chips: [c("English word", "few pieces", "is-on"), c("Nepali word", "many small pieces", "is-miss")] },
      ],
      note: "Pieces per word for an English and a Nepali word.",
    },
    {
      rows: [{ el: () => samplingEl() }],
      note: `Sizes ${f.sizes.map(int).join(", ")}. Move α to see the flattened shares change.`,
    },
    {
      rows: [
        { label: "Add languages to a fixed-size model", chips: [c("few languages"), c("more languages", "", "is-win"), c("too many", "", "is-miss")] },
        { label: "Push the limit back", chips: [c("larger model"), c("larger vocabulary", "XLM-R: 250,000 pieces", "is-win")] },
      ],
    },
    (() => {
      const acc = Object.entries(xl.data.accuracy);
      const avg = sum(acc.map(([, v]) => v)) / acc.length;
      const worst = acc.reduce((a, b) => (b[1] < a[1] ? b : a));
      return {
        legend: [{ t: "weakest language", cls: "is-miss" }],
        rows: [
          { label: "Accuracy per language (illustrative, as in the next subject)", bars: acc.map(([n, v]) => ({ label: n, value: v, max: 1, text: fmt(v, 2) })) },
          { label: "Average", bars: [{ label: "average", value: avg, max: 1, text: fmt(avg, 4) }] },
          { label: "Weakest row", chips: [c(worst[0], fmt(worst[1], 2), "is-miss")] },
        ],
        note: "The average and the weakest language of the three.",
      };
    })(),
  ];
}

export const multiFigure = rowsFigure(() => multiStates());

// ---- 7.2.2 cross-lingual transfer ----

// Illustrative sentence vectors: [language, positive?, x, y]. A classifier fitted on English only splits the plane at x + y = 0.
const POINTS = [
  ["English", true, 2.2, 1.6], ["English", false, -2, -1.4],
  ["Hindi", true, 1.5, 2.1], ["Hindi", false, -1.6, -2],
  ["Nepali", true, 1.9, 0.8], ["Nepali", false, -1.2, -1.7],
];

export function transferFacts() {
  const acc = xl.data.accuracy;
  const src = acc.English;
  const langs = Object.keys(acc).filter((k) => k !== "English");
  return { acc, src, langs, gap: Object.fromEntries(langs.map((k) => [k, transferGap(src, acc[k])])), keep: Object.fromEntries(langs.map((k) => [k, retention(src, acc[k])])), right: POINTS.filter(([, pos, x, y]) => (x + y > 0) === pos).length, n: POINTS.length };
}

function mark(lang, cls, x, y) {
  if (lang === "English") return s("circle", { class: cls, cx: x, cy: y, r: 6 });
  if (lang === "Hindi") return s("rect", { class: cls, x: x - 6, y: y - 6, width: 12, height: 12 });
  return s("polygon", { class: cls, points: `${x},${y - 7} ${x + 7},${y + 6} ${x - 7},${y + 6}` });
}

// scatter of sentence vectors with the English-trained line; points pop in one after another
function scatterEl(ctx, info, f) {
  const [W, H, P] = [300, 240, 20];
  const X = (v) => P + ((v + 3) / 6) * (W - 2 * P);
  const Y = (v) => H - P - ((v + 3) / 6) * (H - 2 * P);
  const marks = POINTS.map(([lang, pos, x, y]) => {
    const m = mark(lang, `u7-mk${pos ? " is-fill" : ""}`, X(x), Y(y));
    m.append(s("title", {}, `${lang}, ${pos ? "positive" : "negative"} sentence`));
    return m;
  });
  const svg = s(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, class: "u1-svg u7-svg", role: "img", "aria-label": `Sentence vectors in English, Hindi and Nepali. A line fitted on English separates positive from negative; ${f.right} of ${f.n} points are on the right side.` },
    s("line", { class: "u7-axis", x1: X(-3), x2: X(3), y1: Y(0), y2: Y(0) }),
    s("line", { class: "u7-axis", x1: X(0), x2: X(0), y1: Y(-3), y2: Y(3) }),
    s("line", { class: "u7-split", x1: X(-3), y1: Y(3), x2: X(3), y2: Y(-3) }),
    ...marks,
    s("text", { class: "u7-lab", x: X(0.1), y: Y(2.7) }, "negative side · positive side"),
  );
  svg.style.setProperty("--w", W);
  info.later(() => marks.forEach((m, i) => ctx.motion.animate(m, [{ opacity: 0, transform: "scale(0)" }], { dur: 280, ease: "--ease-out", delay: ctx.motion.stagger(i, 500) })));
  return scrollRegion("Sentence vectors and the classifier line", svg);
}

export function transferStates() {
  const f = transferFacts();
  return [
    {
      rows: [
        { label: "Train on English labels", chips: [c("English sentences", "with labels"), c("fine-tuned model", "", "is-win")] },
        { label: "Apply to Nepali", chips: [c("Nepali sentences", "no labels: zero-shot", "is-new"), c("predicted label", "", "is-win")] },
      ],
    },
    {
      rows: [{ el: (ctx, info) => scatterEl(ctx, info, f) }],
      note: `Circle English, square Hindi, triangle Nepali; filled is positive, open is negative. Right of the line: ${int(f.right)} of ${int(f.n)}.`,
    },
    {
      legend: [{ t: "source language", cls: "is-win" }],
      rows: [
        {
          label: "Accuracy after English fine-tuning (illustrative)",
          bars: Object.entries(f.acc).map(([n, v]) => ({ label: n, value: v, max: 1, text: n === "English" ? `${fmt(v, 2)} (source)` : `${fmt(v, 2)} · gap ${plain(f.gap[n], 2)} · retention ${fmt(f.keep[n], 4)}` })),
        },
      ],
      note: "Gap and retention are computed against the English score.",
    },
    {
      rows: [
        { label: "Translate-train", chips: [c("English training data"), c("machine-translate it", "into Nepali"), c("fine-tune on it", "", "is-win")] },
        { label: "Translate-test", chips: [c("Nepali test text"), c("translate to English", "at run time"), c("English model", "", "is-win")] },
        { label: "Few-shot fine-tune", chips: [c("a few hundred Nepali examples", "labelled by hand"), c("fine-tune on them", "", "is-win")] },
      ],
      note: "Three routes from English labels to Nepali predictions.",
    },
  ];
}

export const transferFigure = rowsFigure(() => transferStates());
