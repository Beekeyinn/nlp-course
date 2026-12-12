// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { confusionStats, normalise, rowNormalise } from "../../core/heatmaps.js";
import { T, dfn, h } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { texMat } from "../../ui/katex.js";

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  choice(body, {
    q: `<strong>1. Concept.</strong> Which ${dfn("diverging scale", "colour scale")} fits a ${dfn("correlation matrix")} with values from −1 to +1?`,
    options: [
      { text: "One light-to-dark hue, with −1 lightest and +1 darkest." },
      { text: "Two hues that meet at a blank middle at 0, so strong negative and strong positive both stand out.", ok: true },
      { text: "A rainbow, because more colours give more detail." },
    ],
    why: "0 is a meaningful middle for correlation. A diverging scale keeps it blank and shows the sign by hue and the size by strength.",
  });

  const C = [[8, 2], [4, 6]];
  const w = () => rowNormalise(C).flat();
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> A classifier's counts are rows true, columns predicted: [[${C.map((r) => r.join(", ")).join("], [")}]]. Divide each row by its total. Give the four numbers row by row.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Row-normalised matrix (4 numbers)",
    expected: w,
    steps: [
      { text: `Row totals: ${fmtVec(C.map((r) => r[0] + r[1]), 0)}.` },
      { text: "Divide each cell by the total of its row.", tex: T`R=${texMat(rowNormalise(C), 4)}` },
      { text: `Check: the diagonal is the recall of each class, ${fmtVec(confusionStats(C).recall, 4)}.` },
    ],
  });

  const skew = [200, 10, 3, 0];
  choice(body, {
    q: `<strong>3. What breaks if…</strong> you draw the raw counts [200, 10, 3, 0] with a single ${dfn("min-max scaling", "min-max")} scale?`,
    options: [
      { text: "Nothing: the 10 and the 3 are drawn with their own full colour." },
      { text: `Only the 200 looks bright. The 10 gets about ${fmt(normalise([skew], "minmax")[0][1], 2)} of the colour and the 3 about ${fmt(normalise([skew], "minmax")[0][2], 2)}, so they look blank. A ${dfn("logarithm", "log")} first keeps them visible.`, ok: true },
      { text: "The scale turns diverging, because one value is far from the rest." },
    ],
    why: "Min-max scaling uses one range for everything, so one huge value flattens the rest. Log or row-share scaling restores the contrast.",
  });
}
