// 7.2.2 bind. Raw numbers top level; strings in f (4 dp), n (trimmed), s (words). Numbers from js/core.
import { linearScore, retention, sideCounts, transferGap } from "../../../js/core/applications.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Trailing zeros trimmed.
const plain = (x) => String(+x.toFixed(4));
// Plain number, true minus.
const num = (x) => plain(x).replace("-", "−");

// Compute input: not the worked example.
const ALT = { source: 0.85, target: 0.68 };

const GRID = 100; // slider grid: hundredths

// Coefficient times a name: 1 drops, -1 is a minus.
const coef = (c, name) => (c === 1 ? name : c === -1 ? `−${name}` : `${num(c)}${name}`);
// Terms joined with true plus and minus signs.
const join = (terms) => terms.reduce((t, x, i) => (i === 0 ? x : x.startsWith("−") ? `${t} − ${x.slice(1)}` : `${t} + ${x}`));

const sideText = (c) => `${c.right} of ${c.total}`;

export function bind(subject) {
  const D = subject.data;
  const acc = D.accuracy;
  const src = acc.English;
  const langs = Object.keys(acc).filter((k) => k !== "English");
  const gap = Object.fromEntries(langs.map((k) => [k, transferGap(src, acc[k])]));
  const keep = Object.fromEntries(langs.map((k) => [k, retention(src, acc[k])]));

  // Slider grid: target accuracy from the floor to the source, hundredths.
  const lo = Math.round(D.slider.min * GRID);
  const hi = Math.round(src * GRID);
  const start = Math.round(acc.Nepali * GRID);
  if (!(lo >= 1 && lo < hi)) throw new Error("u7-2-2: slider floor must be above 0 and below the source accuracy");
  if (start < lo || start > hi || Math.abs(acc.Nepali * GRID - start) > 1e-9) throw new Error("u7-2-2: Nepali accuracy must sit on the slider grid");
  const targets = [];
  for (let k = lo; k <= hi; k++) {
    const accuracy = k / GRID;
    targets.push({ accuracy, gap: transferGap(src, accuracy), retention: retention(src, accuracy) });
  }
  const target = targets[start - lo];
  const targetSums = targets.map((t) => `gap ${fmt(src, 2)} − ${fmt(t.accuracy, 2)} = ${fmt(t.gap, 2)}; retention ${fmt(t.accuracy, 2)} / ${fmt(src, 2)} = ${fmt(t.retention)}`);

  // Toy vectors and the English-fitted line.
  const SC = D.scatter;
  const { w, b } = SC.line;
  const points = SC.points.map(([lang, positive, x, y]) => {
    if (!SC.langs.includes(lang)) throw new Error(`u7-2-2: point language ${lang} is not in scatter.langs`);
    return { lang, positive, x, y, score: linearScore([w[0] * x, w[1] * y], b).z, right: sideCounts([[lang, positive, x, y]], w, b).right === 1 };
  });
  const all = sideCounts(SC.points, w, b);
  for (const lang of SC.langs) if (!all.byLang[lang]) throw new Error(`u7-2-2: scatter needs at least one ${lang} point`);
  if (all.byLang.English.right !== all.byLang.English.total) throw new Error("u7-2-2: the line is fitted on English, so every English point must be on the right side");
  if (!(all.byLang.Nepali.right < all.byLang.Nepali.total)) throw new Error("u7-2-2: at least one Nepali point must be on the wrong side (transfer is uneven)");
  const miss = points.find((p) => p.lang === "Nepali" && !p.right);
  const mul = (c, v) => (c === 1 ? num(v) : `${num(c)} × ${num(v)}`);
  const missSum = `${join([mul(w[0], miss.x), mul(w[1], miss.y), ...(b === 0 ? [] : [num(b)])])} = ${num(miss.score)}`;

  // Every subset of languages shown (bit i = language i), for the checkboxes.
  const masks = Array.from({ length: 2 ** SC.langs.length }, (_, mask) => {
    const on = SC.langs.filter((_l, i) => (mask >> i) & 1);
    const c = sideCounts(SC.points.filter((p) => on.includes(p[0])), w, b);
    return { on, right: c.right, total: c.total };
  });
  const maskWords = masks.map((m) => (m.on.length ? m.on.join(", ") : "none"));

  // Compute key and slips.
  const keyed = {
    right: retention(ALT.source, ALT.target),
    gap: transferGap(ALT.source, ALT.target),
    inverted: ALT.source / ALT.target,
    lost: 1 - retention(ALT.source, ALT.target),
  };

  const raw = {
    src,
    acc,
    langs,
    gap,
    keep,
    slider: { lo: lo / GRID, hi: hi / GRID },
    targets,
    target,
    miss: { x: miss.x, y: miss.y, score: miss.score },
    scatter: { langs: SC.langs, w, b, view: SC.view, points, right: all.right, total: all.total, byLang: all.byLang, masks },
    alt: { ...ALT, ...keyed },
  };

  // Accuracy and gap at 2 dp, as in Theory.
  const acc2 = { src, acc, gap, target: { accuracy: target.accuracy, gap: target.gap }, targets: targets.map((t) => ({ accuracy: t.accuracy, gap: t.gap })) };

  const s = {
    hindiSide: sideText(all.byLang.Hindi),
    nepaliSide: sideText(all.byLang.Nepali),
    targetSums,
    maskWords,
    lineText: join([coef(w[0], "x"), coef(w[1], "y"), ...(b === 0 ? [] : [num(b)])]),
    fitText: `w = (${num(w[0])}, ${num(w[1])}), b = ${num(b)}`,
    missLine: `Nepali ${miss.positive ? "positive" : "negative"} vector (${num(miss.x)}, ${num(miss.y)}): ${missSum}; ${miss.score < 0 ? "below" : "not above"} zero, so it is called ${miss.score > 0 ? "positive" : "negative"}`,
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), a: fmtTree(acc2, { plainIntegers: false, format: (x) => fmt(x, 2) }), s },
    compute: {
      input: { source: ALT.source, target: ALT.target },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { source: "English accuracy", target: "Nepali accuracy" },
    },
  };
}
