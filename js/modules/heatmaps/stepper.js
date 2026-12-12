// Step-through: predictions -> counts -> row totals -> row-normalise -> colour -> read. Follows the confusion lab.
import { confusionMatrix, confusionStats, rowNormalise, valueToT } from "../../core/heatmaps.js";
import { fmt } from "../../ui/format.js";
import { T, h } from "../../ui/dom.js";
import { texMat, texRow } from "../../ui/katex.js";
import { CLASSES } from "./confusion.js";

function stepsFor({ truth, pred }) {
  const C = confusionMatrix(truth, pred, CLASSES);
  const R = rowNormalise(C);
  const stats = confusionStats(C);
  const totals = C.map((r) => r.reduce((a, b) => a + b, 0));
  const hi = R.flat().indexOf(Math.max(...R.flat()));
  const [i, j] = [Math.floor(hi / CLASSES.length), hi % CLASSES.length];
  const { t } = valueToT(R[i][j], [0, 1]);
  const names = CLASSES.join(", ");
  return [
    {
      label: "1. The predictions",
      caption: `${truth.length} items, each with a true class and a predicted class from {${names}}. We tally them into a table.`,
      latex: T`\text{item }n:\ (y_n,\ \hat y_n)`,
      values: { items: String(truth.length) },
    },
    {
      label: "2. Count",
      caption: "Cell (a, b) counts the items whose true class is a and predicted class is b. Rows are truth, columns are predictions.",
      latex: T`C=${texMat(C, 0)}`,
      values: { "diagonal (correct)": C.map((r, k) => r[k]), "all items": String(stats.total) },
      highlight: "diagonal (correct)",
    },
    {
      label: "3. Row totals",
      caption: "Add each row. A row total is how many items truly belong to that class.",
      latex: T`\sum_b C_{ab}=${texRow(totals, 0)}`,
      values: { "row totals": totals },
      highlight: "row totals",
    },
    {
      label: "4. Row-normalise",
      caption: "Divide every cell by its row total. Each row now adds up to 1, so classes of different sizes can be compared.",
      latex: T`R_{ab}=\dfrac{C_{ab}}{\sum_b C_{ab}}=${texMat(R, 4)}`,
      values: { "row-normalised": R },
      highlight: "row-normalised",
    },
    {
      label: "5. Value to colour",
      caption: `The largest cell is true ${CLASSES[i]}, predicted ${CLASSES[j]}, value ${fmt(R[i][j], 4)}. On a 0 to 1 scale its strength is t = ${fmt(t, 4)}, so it gets ${fmt(100 * t, 1)}% of the full colour.`,
      latex: T`t=\dfrac{v-v_{\min}}{v_{\max}-v_{\min}}=\dfrac{${fmt(R[i][j], 4)}-0}{1-0}=${fmt(t, 4)}`,
      values: { t },
      highlight: "t",
    },
    {
      label: "6. Read it",
      caption: "The diagonal of the row-normalised map is each class's recall: the share of its true items that were found. A pale diagonal cell is a class the model misses.",
      latex: T`\text{recall}_a=R_{aa}=${texRow(stats.recall, 4)}`,
      values: { "recall per class": stats.recall, accuracy: stats.accuracy },
      highlight: "recall per class",
    },
  ];
}

/** conf = { state }. Steps rebuild when the confusion lab changes. */
export function buildStepper(body, env, conf) {
  const fig = env.visual(body, "stepper-confusion", { title: "From predictions to a colour, step by step", caption: "Uses the twelve predictions from the confusion lab above. Change them there." });
  const root = h("div");
  fig.append(root);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(conf.state.get()));
  conf.state.on((s) => stepper.setSteps(stepsFor(s), { keepIndex: true }));
  env.track(() => stepper.destroy());
}
