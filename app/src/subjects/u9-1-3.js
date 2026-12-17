// 9.1.3 binding. Takes loaded text subject. Raw numbers top level; f = 4 dp strings, n = trimmed strings, t = word strings.
// Every number from js/core. Group views and the density curves are precomputed here so figures print, never compute.
import { mean } from "../../../js/core/ethics.js";
import { groupSizes, kAnonymity, laplaceDensity, laplaceScale } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { generalise, trim4 as plain } from "./u9-shared.js";

const XSTEP = 0.25; // x spacing of every drawn curve
const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const distinct = (a) => [...new Set(a)];
const one = (a, what) => {
  if (a.length !== 1) throw new Error(`u9-1-3: ${what} gives ${a.length} values, expected 1`);
  return a[0];
};

// One release: rows = [id, age band, postcode]. Sizes, k, per-record size and the printed group lines.
function view(rows) {
  const keys = rows.map(([, a, p]) => [a, p]);
  const sizes = groupSizes(keys);
  const k = kAnonymity(sizes);
  const groups = new Map();
  rows.forEach(([id], i) => {
    const key = keys[i].join("|");
    const g = groups.get(key) ?? { ids: [], key: keys[i] };
    g.ids.push(id);
    groups.set(key, g);
  });
  const list = [...groups.values()];
  if (!same(list.map((g) => g.ids.length), sizes)) throw new Error("u9-1-3: group listing disagrees with groupSizes");
  const size = rows.map((_, i) => groups.get(keys[i].join("|")).ids.length);
  if (Math.min(...size) !== k) throw new Error("u9-1-3: smallest record group disagrees with k");
  // All groups equal: no group is smaller than the rest, so none is called smallest.
  const tied = sizes.every((s) => s === k);
  return {
    rows: rows.map(([id, age, post], i) => {
      const smallest = size[i] === k && !tied;
      // Text of the size cell, printed as is by every figure.
      return { id, age, post, size: size[i], smallest, sizeText: smallest ? `${size[i]}, smallest` : tied ? `${size[i]}, equal` : String(size[i]) };
    }),
    tied,
    sizes,
    k,
    text: sizes.join(", "),
    smallest: rows.filter((_, i) => size[i] === k).map(([id]) => id),
    lines: list.map((g, i) => `group ${i + 1}: ${g.ids.join(", ")} (${g.key.join(", ")}) = ${g.ids.length} ${g.ids.length === 1 ? "record" : "records"}`),
  };
}

export function bind(subject) {
  const D = subject.data;
  const rows = D.records;
  const sens = D.dp.sensitivity;
  const [e0, e1] = D.dp.epsilons;

  // combos[age + 2 * postcode]: none, age only, postcode only, both widened.
  const made = [[false, false], [true, false], [false, true], [true, true]].map(([age, postcode]) => generalise(rows, { age, postcode }));
  const combos = made.map(view);
  const [none, ageOnly, postOnly, both] = combos;
  if (!same(none.sizes, D.groups) || !same(both.sizes, D.merged)) {
    throw new Error(`u9-1-3: sizes ${none.sizes} and ${both.sizes} disagree with data.groups ${D.groups} and data.merged ${D.merged}`);
  }
  if (ageOnly.k !== postOnly.k) throw new Error("u9-1-3: widening age alone and postcode alone give different k");

  // What the widening changed: the bands and postcodes that were replaced, and what replaced them.
  const aged = made[1].map((r, i) => (r[1] !== rows[i][1] ? i : -1)).filter((i) => i >= 0);
  const ageFrom = distinct(aged.map((i) => rows[i][1]));
  const wideAge = one(distinct(aged.map((i) => made[1][i][1])), "the widened age band");
  const wideCode = one(distinct(made[2].map((r) => r[2])), "the truncated postcode");
  const postFrom = distinct(rows.map((r) => r[2]));
  const ages = distinct(rows.map((r) => r[1]));

  const eps = [e0, e1];
  const scale = eps.map((e) => laplaceScale(sens, e));

  // Density curves for every slider stop: x from -range to range.
  const { min, max, step } = D.dp.slider;
  const stops = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  const stopOf = (v) => stops.findIndex((s) => Math.abs(s - v) < 1e-9);
  if (stopOf(e0) < 0 || stopOf(e1) < 0) throw new Error(`u9-1-3: epsilons ${eps} must sit on the slider stops ${stops}`);
  const R = D.dp.range;
  const xs = Array.from({ length: Math.round((2 * R) / XSTEP) + 1 }, (_, i) => -R + i * XSTEP);
  const curves = stops.map((e) => {
    const b = laplaceScale(sens, e);
    return { eps: e, scale: b, peak: laplaceDensity(0, b), points: xs.map((x) => [x, laplaceDensity(x, b)]), text: `${plain(sens)} / ${plain(e)} = ${plain(b)}` };
  });
  const curve = { x: { min: -R, max: R }, yMax: Math.max(...curves.map((c) => c.peak)), slider: D.dp.slider, start: stopOf(e0), ref: stopOf(e1), stops: curves };

  // Compute question: the alternative count query, and the mistake behind each wrong option.
  const A = D.altDp;
  const alt = { scale: laplaceScale(A.sensitivity, A.epsilon), product: A.sensitivity * A.epsilon, ignored: A.sensitivity, complement: 1 - A.epsilon };

  const raw = {
    count: rows.length,
    sizesBefore: none.sizes,
    sizesAfter: both.sizes,
    kBefore: none.k,
    kAfter: both.k,
    kOne: ageOnly.k,
    kMean: mean(none.sizes),
    kMax: Math.max(...none.sizes),
    ageN: ages.length,
    postN: postFrom.length,
    ageFrom,
    wideAge,
    postFrom,
    wideCode,
    sens,
    eps,
    scale,
    alt,
    exK: none.k,
    exScale: scale[0],
  };

  const t = {
    rec: rows.map(([id, a, p]) => `${id}: ${a}, ${p}`),
    before: none.lines,
    after: both.lines,
    sizesBefore: none.text,
    sizesAfter: both.text,
    smallestBefore: none.smallest.join(", "),
    ages: ages.join(", "),
    posts: postFrom.join(", "),
    postFrom: postFrom.join(" and "),
    countWord: WORD[rows.length] ?? String(rows.length), // "six"
  };

  return {
    values: { ...raw, combos, curve, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), t },
    compute: {
      input: { sensitivity: A.sensitivity, epsilon: A.epsilon },
      options: [alt.product, alt.ignored, alt.complement, alt.scale],
      optionKeys: ["product", "ignored", "complement", "scale"],
      labels: { sensitivity: "sensitivity of the count", epsilon: "privacy budget" },
    },
  };
}
