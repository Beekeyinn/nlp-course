// Exam Q6 model answer (theory, 10 marks: Definition 2, Formula 2, Why and applications 3, Worked numeric 2, Conclusion 1). Numbers from js/core.
import { confusionMatrix, rowNormalise, strongestPair } from "../../core/heatmaps.js";
import { fmt } from "../../ui/format.js";
import { T, dfn } from "../../ui/dom.js";

/** Worked example for Q6: ten emails, S = spam, N = not spam. */
export const Q6_GIVEN = { classes: ["S", "N"], truth: "S S S S N N N N N N", pred: "S S N S N N S N N N" };

export const labels = (s) => s.trim().split(/\s+/);

/** { C, R, best } for a { classes, truth, pred } example. */
export function confusionAnswer(g) {
  const C = confusionMatrix(labels(g.truth), labels(g.pred), g.classes);
  const R = rowNormalise(C);
  const flatMax = Math.max(...R.flat());
  const k = R.flat().indexOf(flatMax);
  return { C, R, value: flatMax, row: g.classes[Math.floor(k / g.classes.length)], col: g.classes[k % g.classes.length], pair: strongestPair(R) };
}

export function q6Answer() {
  const g = Q6_GIVEN;
  const { C, R, value, row, col } = confusionAnswer(g);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `A ${dfn("heatmap")} draws a matrix as a grid of coloured cells. The number in each cell is turned into a colour, so a bigger value looks stronger. Rows and columns are labelled, and a ${dfn("legend")} (colour bar) tells the reader which colour means which value.`,
        earn: "1 mark for a matrix drawn as coloured cells, with value mapped to colour. 1 mark for labelled axes and a colour legend.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "Each value is first rescaled to 0..1, then used to blend two colours:",
        tex: T`t_{ij}=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}_{ij}=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}`,
        inWords: "find where the value sits between the smallest and the largest, then take that share of the way from the low colour to the high colour. A diverging scale uses t = |v| / max|v| and two hues either side of zero.",
        earn: "1 mark for the min-max rescaling to t. 1 mark for the colour as a blend of low and high (or two hues for a diverging scale).",
      },
      {
        part: "Why and applications",
        marks: 3,
        text: `The eye compares colours much faster than dozens of numbers, so patterns, clusters and outliers show at once. For ${dfn("data intensity")}: word counts per document, where brightness is frequency. For relationships between items: a ${dfn("correlation matrix")} (diverging, −1 to +1), a cosine-similarity matrix of ${dfn("embedding", "embeddings")}, a ${dfn("confusion matrix")} (true class against predicted class) and an ${dfn("attention map")} (query word against key word, each row sums to 1). The colour scale must suit the data (sequential for amounts, diverging around zero), and ${dfn("normalisation")} changes what the picture says.`,
        earn: "1 mark for an intensity example. 1 mark for at least two relationship examples. 1 mark for why it helps (fast pattern spotting) with the scale or normalisation caveat.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `True labels ${g.truth}; predicted ${g.pred}. Counts (rows true S, N; columns predicted S, N) = [${C.map((r) => `[${r.join(", ")}]`).join(", ")}]. Dividing each row by its total gives [${R.map((r) => `[${r.map((x) => fmt(x, 4)).join(", ")}]`).join(", ")}]. The darkest cell is true ${row}, predicted ${col}, at ${fmt(value, 4)}.`,
        earn: "1 mark for the correct counts. 1 mark for the correct row-normalised values.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "A heatmap turns a table of numbers into a picture: brightness shows how much, and the matrix layout shows which items relate. It is only as honest as its colour scale, legend and normalisation.",
        earn: "1 mark for a one-line conclusion that mentions both uses and the scale caveat.",
      },
    ],
    mistakes: [
      "Describing only maps of temperature or geography. The question is about any matrix of numbers.",
      "Leaving out the colour legend: without it the colours mean nothing.",
      "Naming applications but not what a cell means in each (for example, row = query word, column = key word).",
      "Using a rainbow scale for ordered data, or a sequential scale for values that can be negative.",
      "Calling an attention map an explanation. It shows where weight went, not why the model decided.",
      "Comparing raw counts of classes of very different sizes instead of row-normalised values.",
    ],
  };
}
