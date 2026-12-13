// 8.1.1 figures: outcome grid, accuracy against recall, precision and recall, the harmonic mean, micro and macro, metric by task.
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { D, prfFacts } from "../facts/prf.js";
import { bar, chip, stageFigure } from "./stage.js";

const f4 = (x) => fmt(x, 4);
const LEGEND = [
  { t: "correct", cls: "is-match" },
  { t: "error", cls: "is-miss" },
];

function states() {
  const f = prfFacts();
  const { ent, imb, harm, conf, M } = f;
  const names = D.confusion.classes;
  const found = f.tp + f.fp;
  const real = f.tp + f.fn;
  return [
    {
      legend: LEGEND,
      rows: [
        {
          grid: {
            id: "outcomes",
            caption: "Outcomes for the tagger: real class down, predicted class across",
            head: ["", "Returned (predicted yes)", "Not returned (predicted no)"],
            rows: [
              ["Real entity", { t: f.tp, sub: "TP: found", cls: "is-match" }, { t: f.fn, sub: "FN: missed", cls: "is-miss" }],
              ["Not an entity", { t: f.fp, sub: "FP: false alarm", cls: "is-miss" }, { t: "n/a", sub: "TN: not counted for a tagger" }],
            ],
          },
        },
      ],
    },
    {
      rows: [{ bars: [bar("Accuracy", imb.accuracy, { d: 2 }), bar("Recall for spam", imb.recall, { d: 2 }), bar("Precision for spam (0/0 shown as 0)", imb.precision, { d: 2 })] }],
      note: `${int(imb.positives)} of ${int(imb.n)} messages are spam. A filter that says not-spam every time is right ${int(imb.tn)} times (TN) and misses all ${int(imb.positives)} spam messages (FN).`,
    },
    {
      legend: LEGEND,
      rows: [
        { label: `Returned: ${int(found)} entities`, chips: [...Array.from({ length: f.tp }, (_, i) => chip("right", "is-match", "TP", `ret-ok${i}`)), ...Array.from({ length: f.fp }, (_, i) => chip("wrong", "is-miss", "FP", `ret-bad${i}`))] },
        { label: `Real entities: ${int(real)}`, chips: [...Array.from({ length: f.tp }, (_, i) => chip("found", "is-match", "TP", `real-ok${i}`)), ...Array.from({ length: f.fn }, (_, i) => chip("missed", "is-miss", "FN", `real-bad${i}`))] },
        { bars: [bar("Precision", ent.precision, { text: `${int(f.tp)}/${int(found)} = ${plain(ent.precision)}` }), bar("Recall", ent.recall, { text: `${int(f.tp)}/${int(real)} = ${plain(ent.recall)}` })] },
      ],
    },
    {
      rows: [
        { label: `The tagger: P = ${plain(ent.precision)}, R = ${plain(ent.recall)}`, bars: [bar("P", ent.precision, { d: 2 }), bar("R", ent.recall, { d: 2 }), bar("F1", ent.f, { cls: "is-out", ticks: [{ at: (ent.precision + ent.recall) / 2, label: "plain mean" }] })] },
        { label: `A lopsided pair: P = ${plain(harm.p)}, R = ${plain(harm.r)}`, bars: [bar("P ", harm.p, { d: 2 }), bar("R ", harm.r, { d: 2 }), bar("F1 ", harm.f, { cls: "is-out", ticks: [{ at: harm.mean, label: "plain mean" }] })] },
      ],
      note: `Tick = plain mean (P + R) / 2. Lopsided pair: plain mean ${plain(harm.mean)}, F1 ${f4(harm.f)}.`,
    },
    {
      legend: LEGEND,
      rows: [
        {
          grid: {
            id: "confusion",
            caption: "Confusion matrix: true class down, predicted class across",
            head: ["true \\ predicted", ...names],
            rows: M.map((row, i) => [names[i], ...row.map((v, j) => ({ t: v, cls: i === j ? "is-match" : "" }))]),
          },
        },
        { bars: [...conf.classes.map((c, i) => bar(`F1, class ${names[i]}`, c.f, { d: 4 })), bar("Macro F1: mean of the classes", conf.macro.f, { cls: "is-out" }), bar("Micro F1 = accuracy: pooled counts", conf.micro.f, { cls: "is-out" })] },
      ],
      note: `Macro F1 = ${f4(conf.macro.f)} (mean of the class F1 scores); micro F1 = ${f4(conf.micro.f)} (pooled counts).`,
    },
    {
      rows: [
        {
          grid: {
            id: "tasks",
            caption: "Which metric for which task",
            head: ["Task", "Metric"],
            rows: [
              ["Classification, tagging", "precision, recall, F1"],
              ["Language model", "perplexity (Unit 2, subject 2.2.4)"],
              ["Machine translation", "BLEU (next subject)"],
              ["Summarisation", "ROUGE (the subject after)"],
              ["Retrieval", "Recall@K, Precision@K"],
            ],
          },
        },
      ],
    },
  ];
}

export const prfFigure = stageFigure(states);
