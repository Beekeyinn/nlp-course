// 8.2.3 figures: a score per word, occlusion, gradient times input, LIME weights, Shapley orders, leave-one-out against Shapley, subset count, the checks to run.
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { attribFacts } from "../facts/attrib.js";
import { bar, chip, stageFigure } from "./stage.js";

const d2 = (x) => fmt(x, 2);
const sgn = (x, d = 3) => `${x < 0 ? "-" : "+"}${fmt(Math.abs(x), d)}`;
const grp = (x) => x.toLocaleString("en-US");

function states() {
  const { nb, lin, lime, subsets } = attribFacts();
  const [n, b] = nb.words;
  const shift = nb.both - nb.baseline;
  const share = (i, id) => chip(nb.words[i], nb.sh.phi[i] >= 0 ? "is-match" : "is-miss", `${nb.sh.phi[i] >= 0 ? "pushes toward" : "pushes away"} ${sgn(nb.sh.phi[i])}`, id);
  const variant = (gone) => nb.words.map((w, i) => (i === gone ? chip(w, "is-miss", "removed", `v${gone}${i}`) : chip(w, "is-on", "kept", `v${gone}${i}`)));
  const [orderNB, orderBN] = [nb.sh.orders[0].steps, nb.sh.orders[1].steps];
  const gain = (x) => sgn(x, 2);
  const terms = lin.words.map((w, i) => chip(w, lin.weights[i] > 0 ? "is-match" : lin.weights[i] < 0 ? "is-miss" : "is-on", `weight ${fmt(lin.weights[i], 1)} × input 1 = ${sgn(lin.weights[i], 1)}`, `t${i}`));
  const sizes = [1, 2, 3, 10, subsets.words];
  return [
    {
      rows: [
        { label: `Review: ${n} ${b}`, chips: nb.words.map((_, i) => share(i, `s${i}`)) },
        { bars: [bar("Blank input", nb.baseline, { d: 2 }), bar(`P(positive) for ${n} ${b}`, nb.both, { d: 2 })] },
      ],
      note: `The ${d2(shift)} shift from ${d2(nb.baseline)} to ${d2(nb.both)} is split between the two words.`,
    },
    {
      rows: [
        { label: `Remove ${n}`, chips: variant(0) },
        { bars: [bar(`P(positive) without ${n}`, nb.badAlone, { d: 2 })] },
        { label: `Remove ${b}`, chips: variant(1) },
        { bars: [bar(`P(positive) without ${b}`, nb.notAlone, { d: 2 })] },
        { bars: [bar(`Occlusion of ${n}`, nb.occ[0], { d: 2, cls: "is-out" }), bar(`Occlusion of ${b}`, nb.occ[1], { d: 2, cls: "is-out" })] },
      ],
    },
    {
      rows: [
        { label: `Contribution to the logit, bias ${fmt(lin.bias, 1)}`, chips: terms },
        { bars: [bar(`P(positive) at z = ${fmt(lin.z, 1)}`, lin.p, { d: 4, cls: "is-out" })] },
      ],
      note: `z = ${lin.weights.map((w, i) => (i === 0 ? fmt(w, 1) : `${w < 0 ? "-" : "+"} ${fmt(Math.abs(w), 1)}`)).join(" ")} + ${fmt(lin.bias, 1)} = ${fmt(lin.z, 1)}.`,
    },
    {
      rows: [
        { label: `Samples by distance from the original, σ = ${fmt(lime.sigma, 1)}`, chips: lime.distances.map((d, i) => chip(`d = ${plain(d)}`, "is-cand", `weight ${fmt(lime.weights[i], 4)}`, `d${i}`)) },
        { bars: lime.distances.map((d, i) => bar(`Weight at d = ${plain(d)}`, lime.weights[i], { d: 4 })) },
      ],
    },
    {
      rows: [
        {
          grid: {
            id: "orders",
            caption: `Gain of each word, by the order it arrives (start ${d2(nb.baseline)})`,
            head: ["Order", `${n} gains`, `${b} gains`],
            rows: [
              [`${n}, then ${b}`, gain(orderNB.find((s) => s.player === n).gain), gain(orderNB.find((s) => s.player === b).gain)],
              [`${b}, then ${n}`, gain(orderBN.find((s) => s.player === n).gain), gain(orderBN.find((s) => s.player === b).gain)],
              ["Average", { t: sgn(nb.sh.phi[0]), cls: "is-out" }, { t: sgn(nb.sh.phi[1]), cls: "is-out" }],
            ],
          },
        },
      ],
      note: `Together the two averages add to ${d2(nb.sh.sum)}.`,
    },
    {
      rows: [
        { bars: [bar(`Occlusion: ${n} + ${b}`, nb.sum, { d: 2, cls: "is-miss", ticks: [{ at: shift, label: "actual shift" }] }), bar(`Shapley: ${n} + ${b}`, nb.sh.sum, { d: 2, cls: "is-match", ticks: [{ at: shift, label: "actual shift" }] }), bar("Actual shift", shift, { d: 2, cls: "is-out" })] },
      ],
      note: `Occlusion adds to ${d2(nb.sum)}; Shapley adds to ${d2(nb.sh.sum)}, the shift. The tick on each bar marks the actual shift.`,
    },
    {
      rows: [{ grid: { id: "subsets", caption: "Model calls needed for exact Shapley values", head: ["Words n", "Subsets 2^n"], rows: sizes.map((k) => [int(k), grp(2 ** k)]) } }],
    },
    {
      rows: [{ label: "Before trusting an attribution", chips: [chip("baseline", "is-match", "state what absent means", "c1"), chip("samples", "is-match", "report the number (LIME)", "c2"), chip("tokens", "is-match", "scores sit on tokens", "c3"), chip("deletion test", "is-new", "check it last", "c4")] }],
    },
  ];
}

export const attribFigure = stageFigure(states);
