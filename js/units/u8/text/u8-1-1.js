// 8.1.1 Accuracy, precision, recall, F1. Inputs in data; computed lists live values.
const T = String.raw;

export const subject = {
  id: "u8-1-1",
  title: "Accuracy, precision, recall and F1",
  theory: [
    {
      label: "Count four outcomes",
      points: [
        "For a yes-or-no task every item lands in one of four cells: true positive (TP), false positive (FP), false negative (FN) or true negative (TN).",
        "All the metrics below are arithmetic on these counts.",
        "A tagger that returns 8 entities, 6 of them right, and misses 4 real ones has TP = 6, FP = 2, FN = 4.",
      ],
      pitfalls: [
        { lead: "FP and FN are different mistakes.", text: "A missed entity is a false negative, not a false positive. The 6 correct entities are TP, not the 8 returned." },
      ],
      figure: "A 2 by 2 grid, true class down the side and predicted class across the top; the four cells fill with counts, correct cells in one hue and error cells in another.",
    },
    {
      label: "Accuracy",
      points: [
        "Accuracy is the share of all items judged correctly.",
        "It is simple but hides imbalance.",
        "If only 5 of 100 messages are spam and a filter says not-spam every time, its accuracy is 0.95 while it finds no spam at all.",
      ],
      formula: T`\text{accuracy}=\dfrac{TP+TN}{TP+FP+FN+TN}`,
      inWords: "the number of correct decisions divided by all decisions.",
      symbols: [
        { sym: "$\\text{accuracy}$", means: "the share of all items that the system judged correctly" },
        { sym: "$TP$", means: "true positives: positive items correctly called positive" },
        { sym: "$TN$", means: "true negatives: negative items correctly called negative" },
        { sym: "$FP$", means: "false positives: negative items wrongly called positive" },
        { sym: "$FN$", means: "false negatives: positive items wrongly called negative, that is, missed" },
      ],
      pitfalls: [
        { lead: "Accuracy on imbalanced data misleads.", text: "A filter that never flags spam scores 0.95 on a 5 percent spam set. Report precision and recall for the rare class." },
      ],
      figure: "A bar of 100 items, 95 grey and 5 red; the always-negative filter covers the 95 and an accuracy gauge reads 0.95 next to a recall gauge reading 0.",
    },
    {
      label: "Precision and recall",
      points: [
        "Precision asks how much of what the system returned is right; recall asks how much of what existed the system found.",
        "For the tagger, precision is 6 of 8 returned = 0.75 and recall is 6 of 10 real entities = 0.6.",
        "FP hurts precision; FN hurts recall.",
      ],
      formula: T`P=\dfrac{TP}{TP+FP},\qquad R=\dfrac{TP}{TP+FN}`,
      inWords: "precision divides by what the system returned; recall divides by what was there to find.",
      symbols: [
        { sym: "$P$", means: "precision: the share of returned items that are correct" },
        { sym: "$R$", means: "recall: the share of real positive items that the system found" },
        { sym: "$TP$", means: "true positives: returned items that are correct" },
        { sym: "$FP$", means: "false positives: returned items that are wrong; they lower precision" },
        { sym: "$FN$", means: "false negatives: real items the system missed; they lower recall" },
      ],
      pitfalls: [
        { lead: "A 0/0 needs a stated rule.", text: "If a class is never predicted, its precision is 0/0. This site reports 0, as scikit-learn does by default; say so in an exam answer." },
      ],
      figure: "Two overlapping circles, returned and relevant; the overlap is TP. Precision shades the returned circle, recall shades the relevant circle.",
    },
    {
      label: "F1: one honest number",
      points: [
        "F1 is the harmonic mean of precision and recall, 2 × 0.75 × 0.6 / 1.35 = 0.6667 here.",
        "The harmonic mean is pulled toward the smaller value: P = 1 with R = 0.01 gives F1 = 0.0198, not the plain mean 0.505.",
        "F-beta weights recall more when beta is above 1.",
      ],
      formula: T`F_1=\dfrac{2PR}{P+R}
=\dfrac{2\,TP}{2\,TP+FP+FN}
F_\beta=\dfrac{(1+\beta^2)\,PR}{\beta^2P+R}`,
      inWords: "F1 is high only when both are high; in counts, twice the true positives over twice the true positives plus all the errors.",
      symbols: [
        { sym: "$F_1$", means: "the harmonic mean of precision and recall" },
        { sym: "$F_\\beta$", means: "the weighted form: recall counts beta times as much as precision" },
        { sym: "$P$", means: "precision, between 0 and 1" },
        { sym: "$R$", means: "recall, between 0 and 1" },
        { sym: "$\\beta$", means: "the weight on recall: above 1 favours recall, below 1 favours precision" },
        { sym: "$TP$", means: "true positives: the returned items that are right" },
        { sym: "$FP$", means: "false positives: the returned items that are wrong" },
        { sym: "$FN$", means: "false negatives: the real items that were not returned" },
      ],
      pitfalls: [
        { lead: "Do not use the plain mean of P and R.", text: "The harmonic mean punishes lopsided pairs. P = 1 and R = 0.01 give F1 = 0.0198, not 0.505." },
      ],
      figure: "A see-saw with P on one side and R on the other; the F1 marker sits close to whichever is lower.",
    },
    {
      label: "Many classes: micro and macro",
      points: [
        "With several classes, compute precision and recall per class, treating that class as positive.",
        "Micro averaging pools the counts first; macro averaging takes the plain mean of the class scores, so rare classes count equally.",
        "With one label per item, micro precision = recall = F1 = accuracy.",
      ],
      formula: T`P_{\text{micro}}=\dfrac{\sum_k TP_k}{\sum_k (TP_k+FP_k)},\qquad P_{\text{macro}}=\dfrac1K\sum_{k=1}^{K}P_k,\qquad F_{\text{macro}}=\dfrac1K\sum_{k=1}^{K}F_k`,
      inWords: "micro adds all the counts and then divides; macro divides per class and then averages, for precision and for F1 alike.",
      symbols: [
        { sym: "$P_{\\text{micro}}$", means: "micro precision: precision on the counts pooled over all classes" },
        { sym: "$P_{\\text{macro}}$", means: "macro precision: the plain mean of the per-class precisions" },
        { sym: "$TP_k$", means: "true positives of class k, with k treated as the positive class" },
        { sym: "$FP_k$", means: "false positives of class k" },
        { sym: "$P_k$", means: "precision of class k alone" },
        { sym: "$F_{\\text{macro}}$", means: "macro F1: the plain mean of the per-class F1 scores" },
        { sym: "$F_k$", means: "F1 of class k alone" },
        { sym: "$K$", means: "the number of classes" },
        { sym: "$k$", means: "one class, from 1 to K" },
        { sym: "$\\sum_k$", means: "add up over every class k" },
      ],
      pitfalls: [
        { lead: "Micro and macro answer different questions.", text: "For single-label data micro F1 equals accuracy. Macro F1 is lower when small classes are handled badly, so say which one you report." },
      ],
      figure: "A 3 by 3 confusion matrix with the diagonal highlighted; one class at a time lights up as the positive class, and its precision and recall appear beside it.",
    },
    {
      label: "Which metric for which task",
      points: [
        "Classification and tagging use precision, recall and F1.",
        "A language model is judged by perplexity, which needs no reference (Unit 2, subject 2.2.4).",
        "Machine translation uses BLEU (next subject) and summarisation uses ROUGE (the one after).",
        "Retrieval uses Recall@K and Precision@K.",
        "Match the metric to the error you care about.",
      ],
      figure: "A table with one row per task and an arrow from each task to its metric, perplexity linked back to Unit 2.",
    },
    {
      label: "Moving the threshold",
      reactOnly: true,
      points: [
        "Many classifiers score each item and call it positive when the score reaches a threshold.",
        "Raising the threshold returns fewer items: recall never rises, and precision usually does.",
        "On ten illustrative messages, a threshold of {{n.thr.lo.t}} gives recall {{n.thr.lo.recall}} at precision {{n.thr.lo.precision}}; {{n.thr.hi.t}} gives precision {{n.thr.hi.precision}} at recall {{n.thr.hi.recall}}.",
        "F1 peaks between them: {{n.thr.best.f}} at {{n.thr.best.t}}.",
      ],
      pitfalls: [
        { lead: "Precision need not rise smoothly.", text: "A higher threshold can drop a correct item along with a wrong one, so precision can fall between two neighbouring thresholds. Recall only stays or falls." },
        { lead: "No threshold suits every task.", text: "A missed fraud and a blocked good message do not cost the same. Choose the threshold from the cost of each mistake." },
      ],
      figure: "A threshold line sliding down a column of scored messages; the two groups of outcomes and the three scores update as it moves.",
    },
    {
      label: "Metrics by task",
      reactOnly: true,
      points: [
        "Each task has a metric that suits what its output looks like, and each metric has a blind spot.",
        "The table sets the five side by side; the next two subjects work BLEU and ROUGE in full.",
      ],
      table: {
        caption: "Which metric fits which task",
        cols: ["Task", "Metric", "Needs a reference", "What it rewards", "Main blind spot"],
        rows: [
          ["Classification or tagging", "Precision, recall, F1", "Yes: the true label of each item", "Few false alarms and few misses", "One F1 hides which of the two errors dominates"],
          ["Language modelling", "Perplexity", "No: it scores the model's own probabilities on held-out text", "High probability for real text", "Says nothing about whether the text is true or useful"],
          ["Machine translation", "BLEU", "Yes: one or more human translations", "Clipped n-gram overlap, with a penalty for short output", "Overlap is not meaning"],
          ["Summarisation", "ROUGE", "Yes: human summaries", "Covering the words and word order of the reference", "Overlap is not meaning, and a long summary can inflate recall"],
          ["Retrieval", "Recall@K, Precision@K", "Yes: the set of relevant documents", "Finding the relevant documents in the top K", "Ignores the order of results inside the top K"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Accuracy, precision, recall and F1 are arithmetic on TP, FP, FN and TN.",
        "Precision divides by what was returned; recall by what existed.",
        "F1 is the harmonic mean: one low score drags it down.",
        "Accuracy hides imbalance: a filter flagging nothing can look accurate.",
        "Micro pools the counts; macro averages the class scores.",
        "Moving the threshold trades precision for recall.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "A named-entity tagger returns 8 entities. 6 of them are correct and it misses 4 true entities. (10 marks)",
      parts: [
        {
          ask: "Give TP, FP and FN.",
          marks: 3,
          answer: "1 mark: TP = {{ent.tp}}, the returned entities that are correct. 1 mark: FP = {{entity.found}} - {{ent.tp}} = {{ent.fp}}, returned but wrong. 1 mark: FN = {{ent.fn}}, the real entities the tagger missed.",
          check: { label: "TP, FP, FN (3 numbers)", expectedKey: "exEntityCounts", steps: ["TP is the correct returned entities; FP is the returned ones that are wrong; FN is the real ones that were missed."] },
        },
        {
          ask: "Compute precision and recall.",
          marks: 3,
          answer: "1 mark: precision divides TP by everything returned, TP + FP = {{ent.tp}} + {{ent.fp}} = {{ent.returned}}. 1 mark: precision = {{ent.tp}} / {{ent.returned}} = {{n.ent.precision}}. 1 mark: recall = {{ent.tp}} / ({{ent.tp}} + {{ent.fn}}) = {{ent.tp}} / {{ent.real}} = {{n.ent.recall}}.",
          check: { label: "Precision and recall (2 numbers)", expectedKey: "exEntityPR", steps: ["Precision is TP over TP + FP; recall is TP over TP + FN."] },
        },
        {
          ask: "Compute F1 and explain why the harmonic mean is used instead of the plain mean.",
          marks: 4,
          answer: "1 mark: F1 = 2PR / (P + R) = 2 × {{n.ent.precision}} × {{n.ent.recall}} / ({{n.ent.precision}} + {{n.ent.recall}}). 1 mark: F1 = {{n.ent.twoPR}} / {{n.ent.sumPR}} = {{f.ent.f}}. 1 mark: the harmonic mean is pulled toward the smaller of P and R, so a system cannot hide a very low recall behind a high precision. 1 mark: P = {{n.harmonic.p}} and R = {{n.harmonic.r}} give F1 = {{f.harmonic.f}}, while the plain mean would give {{n.harmonic.mean}}.",
          check: { label: "F1", expectedKey: "exEntityF1", steps: ["F1 = 2PR / (P + R) with the precision and recall of part 2."] },
        },
      ],
    },
    {
      prompt: "A classifier gives this confusion matrix (rows true class A, B, C; columns predicted): [[9, 1, 0], [3, 4, 1], [1, 3, 2]]. (10 marks)",
      parts: [
        {
          ask: "Compute the accuracy and the micro F1.",
          marks: 3,
          answer: "1 mark: the correct items sit on the diagonal: {{t.conf.diag}} = {{conf.trace}} of {{conf.total}}. 1 mark: accuracy = {{conf.trace}} / {{conf.total}} = {{n.conf.accuracy}}. 1 mark: with one label per item, micro precision = micro recall = micro F1 = accuracy = {{n.conf.micro.f}}.",
          check: { label: "Accuracy and micro F1 (2 numbers)", expectedKey: "exConfAccMicro", steps: ["Add the diagonal and divide by the total; for one label per item the micro F1 equals the accuracy."] },
        },
        {
          ask: "Compute the precision and recall of class A.",
          marks: 3,
          answer: "1 mark: TP = {{conf.cls.0.tp}}, the diagonal cell of class {{conf.cls.0.name}}. 1 mark: FP = {{t.conf.fpA}} = {{conf.cls.0.fp}} (column {{conf.cls.0.name}} minus the diagonal) and FN = {{t.conf.fnA}} = {{conf.cls.0.fn}} (row {{conf.cls.0.name}} minus the diagonal). 1 mark: precision = {{conf.cls.0.tp}}/{{conf.cls.0.predicted}} = {{f.conf.cls.0.precision}} and recall = {{conf.cls.0.tp}}/{{conf.cls.0.support}} = {{n.conf.cls.0.recall}}.",
          check: { label: "Precision and recall of class A (2 numbers)", expectedKey: "exConfClassA", steps: ["Treat A as the positive class: FP is the rest of its column, FN is the rest of its row."] },
        },
        {
          ask: "Compute the macro F1 and say why it is below the accuracy.",
          marks: 4,
          answer: "1 mark: the class F1 scores are {{t.conf.f1s}}. 1 mark: macro F1 = ({{t.conf.f1sum}}) / {{conf.k}}. 1 mark: macro F1 = {{f.conf.macro.f}}. 1 mark: it is below the accuracy {{n.conf.accuracy}} because class {{conf.weak}}, the weakest, counts as much as class {{conf.cls.0.name}} in the macro mean, while accuracy is dominated by the larger classes.",
          check: { label: "Macro F1", expectedKey: "exConfMacro", steps: ["Find the F1 of each class, then take their plain mean."] },
        },
      ],
    },
  ],
  trainer: {
    question: "Define precision, recall and F1-score, and explain why F1 uses the harmonic mean. A tagger finds 8 entities, 6 correct, and misses 4 true entities: compute the three values. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Precision is the share of returned items that are correct. Recall is the share of true items the system found. F1 joins the two into one number.",
        earn: "1 mark for precision. 1 mark for recall and F1 as their combination.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "P = TP / (TP + FP); R = TP / (TP + FN); F1 = 2PR / (P + R); F-beta = (1 + β²) P R / (β² P + R).",
        earn: "1 mark for P and R from TP, FP, FN. 1 mark for F1 or F-beta written correctly.",
      },
      {
        name: "Why these three",
        marks: 3,
        answer: "Accuracy hides imbalance: a system that never finds a rare class can still look accurate. Precision exposes false alarms and recall exposes misses. F1 uses the harmonic mean because it is pulled toward the smaller value: P = 1 with R = 0.01 gives 0.0198, not the plain mean 0.505. Beta moves weight to recall (above 1) or precision (below 1). With several classes, micro pools counts and macro averages class scores.",
        earn: "1 mark for the limit of accuracy and what FP and FN mean. 1 mark for the harmonic mean with its reason. 1 mark for micro versus macro or F-beta.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "TP = 6, FP = 2, FN = 4. P = 6/8 = 0.75, R = 6/10 = 0.6, F1 = 2 × 0.75 × 0.6 / (0.75 + 0.6) = 0.6667.",
        earn: "1 mark for TP, FP, FN and P. 1 mark for R and F1 within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Precision and recall measure the two kinds of error, and F1 gives one honest number that is high only when both are high.",
        earn: "1 mark for a conclusion that links the two errors to F1.",
      },
    ],
    mistakes: [
      "Taking FP as the entities that were missed. Missed entities are FN.",
      "Using the 8 returned entities as TP. TP is the 6 that are correct.",
      "Averaging P and R with the arithmetic mean instead of the harmonic mean.",
      "Dividing TP by all items. That is accuracy, not precision or recall.",
      "Mixing up micro and macro: micro pools counts first, macro averages the class scores.",
      "Writing 0/0 without saying what happens when a class is never predicted.",
    ],
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u8-1-1.js.
  intuition: {
    text: "A spam filter flags a message when its score reaches the threshold. Raise the threshold and fewer messages are flagged: recall falls and precision usually rises. At {{n.thr.lo.t}} recall is {{n.thr.lo.recall}} but precision only {{n.thr.lo.precision}}; at {{n.thr.hi.t}} precision is {{n.thr.hi.precision}} but recall only {{n.thr.hi.recall}}. F1 balances the two. Accuracy reads {{n.thr.lo.accuracy}} and {{n.thr.hi.accuracy}}, so it hides the trade.",
    figure: "A printed Illustrative note and one threshold slider over ten scored messages. Beneath it the 2 by 2 outcome counts (TP, FP, FN, TN) for that threshold, bars for precision, recall, F1 and accuracy, and a table of the ten messages with each outcome printed in words. A polite live line repeats the counts and scores.",
  },
  workItOut: {
    kind: "calc",
    question: T`A tagger returns {{entity.found}} entities, {{ent.tp}} of them correct, and misses {{entity.missed}} real entities. Find TP, FP and FN, then the precision, recall and F1 to four decimals. A missed entity is a false negative, not a false positive. Further parts follow: the plain mean against F1, a filter that flags nothing, and a {{conf.k}}-class matrix.`,
    steps: [
      {
        label: "Count the four outcomes",
        formula: T`TP=\text{correct},\qquad FP=\text{returned}-TP,\qquad FN=\text{missed}`,
        inWords: "right returned entities are TP, wrong returned ones are FP, and real entities the tagger missed are FN.",
        calc: T`returned: {{entity.found}}, correct: {{ent.tp}}, missed: {{entity.missed}}
TP = {{ent.tp}}
FP = {{entity.found}} - {{ent.tp}} = {{ent.fp}}
FN = {{ent.fn}}`,
        why: "A missed entity was never returned, so it is FN, not FP. TN is not counted for a tagger.",
      },
      {
        label: "Precision divides by what was returned",
        formula: T`P=\dfrac{TP}{TP+FP}`,
        inWords: "the right returned entities divided by every returned entity.",
        calc: T`P = TP / (TP + FP) = {{ent.tp}} / ({{ent.tp}} + {{ent.fp}}) = {{ent.tp}} / {{ent.returned}} = {{n.ent.precision}}`,
        why: "Missed entities are not in this divisor; they belong to recall.",
      },
      {
        label: "Recall divides by what was there to find",
        formula: T`R=\dfrac{TP}{TP+FN}`,
        inWords: "the right returned entities divided by every real entity.",
        calc: T`R = TP / (TP + FN) = {{ent.tp}} / ({{ent.tp}} + {{ent.fn}}) = {{ent.tp}} / {{ent.real}} = {{n.ent.recall}}`,
        why: "Recall asks how much of the real set was found, so the missed ones sit in its divisor.",
      },
      {
        label: "F1 is the harmonic mean of the two",
        formula: T`F_1=\dfrac{2PR}{P+R}`,
        inWords: "twice the product of precision and recall, divided by their sum.",
        calc: T`F1 = 2PR / (P + R) = 2 × {{n.ent.precision}} × {{n.ent.recall}} / ({{n.ent.precision}} + {{n.ent.recall}})
= {{n.ent.twoPR}} / {{n.ent.sumPR}} = {{f.ent.f}}`,
        why: "F1 sits between P and R but closer to the smaller one, so a system must do well on both to score high.",
      },
      {
        ask: T`Part 2: precision $P$ = {{n.harmonic.p}} and recall $R$ = {{n.harmonic.r}}. Find the plain mean and F1.`,
        label: "Why not the plain mean",
        formula: T`\dfrac{P+R}{2}\qquad F_1=\dfrac{2PR}{P+R}`,
        inWords: "the plain mean adds the two and halves; F1 is the harmonic mean, pulled toward the smaller value.",
        calc: T`P = {{n.harmonic.p}}, R = {{n.harmonic.r}}
plain mean = ({{n.harmonic.p}} + {{n.harmonic.r}}) / 2 = {{n.harmonic.mean}}
F1 = 2 × {{n.harmonic.p}} × {{n.harmonic.r}} / ({{n.harmonic.p}} + {{n.harmonic.r}}) = {{f.harmonic.f}}`,
        why: "A system with perfect precision and almost no recall is nearly useless. The plain mean calls it average; the harmonic mean calls it poor.",
      },
      {
        ask: T`Part 3: a filter flags none of {{imb.n}} messages, and {{imb.positives}} of them are spam. Find its accuracy and spam recall.`,
        label: "Accuracy under imbalance",
        formula: T`\text{accuracy}=\dfrac{TP+TN}{TP+FP+FN+TN}\qquad R=\dfrac{TP}{TP+FN}`,
        inWords: "accuracy counts every correct decision; recall counts only the spam that was found.",
        calc: T`{{imb.positives}} of {{imb.n}} messages are spam; the filter flags none
TP = 0, FP = 0, FN = {{imb.positives}}, TN = {{imb.tn}}
accuracy = (0 + {{imb.tn}}) / {{imb.n}} = {{n.imb.accuracy}}
spam recall = 0 / {{imb.positives}} = {{n.imb.recall}}`,
        why: "The filter is right about every non-spam message and finds no spam. The large class dominates accuracy, so recall on the rare class is the number to read.",
      },
      {
        ask: T`Part 4: in the {{conf.k}}-class matrix listed in this step, find precision, recall and F1 of class {{conf.cls.0.name}}.`,
        label: "Many classes: one class at a time",
        formula: T`P=\dfrac{TP}{TP+FP}\qquad R=\dfrac{TP}{TP+FN}\qquad F_1=\dfrac{2\,TP}{2\,TP+FP+FN}`,
        inWords: "treat one class as positive: its false positives are the rest of its column, its false negatives the rest of its row.",
        calc: T`classes: {{conf.cls.0.name}}, {{conf.cls.1.name}}, {{conf.cls.2.name}}; rows are true, columns predicted
matrix: {{t.conf.matrix}}
class {{conf.cls.0.name}}: TP = {{conf.cls.0.tp}}, FP = {{t.conf.fpA}} = {{conf.cls.0.fp}}, FN = {{t.conf.fnA}} = {{conf.cls.0.fn}}
P = {{conf.cls.0.tp}} / {{conf.cls.0.predicted}} = {{f.conf.cls.0.precision}}
R = {{conf.cls.0.tp}} / {{conf.cls.0.support}} = {{n.conf.cls.0.recall}}
F1 = 2·{{conf.cls.0.tp}} / (2·{{conf.cls.0.tp}} + {{conf.cls.0.fp}} + {{conf.cls.0.fn}}) = {{f.conf.cls.0.f}}`,
        why: "A cell off the diagonal is a miss for its row class and a false alarm for its column class. The count form of F1 is 2PR / (P + R) simplified.",
      },
      {
        ask: T`Part 5: find the macro F1 over the {{conf.k}} classes and the accuracy, and say why macro F1 is below accuracy.`,
        label: "Macro F1 against accuracy",
        formula: T`F_{\text{macro} }=\dfrac1K\sum_{k=1}^{K}F_k\qquad\text{accuracy}=\dfrac{\sum_k TP_k}{\text{all items} }`,
        inWords: "macro F1 is the plain mean of the class F1 scores; accuracy is the diagonal total over all items.",
        calc: T`class {{conf.cls.1.name}}: TP = {{conf.cls.1.tp}}, FP = {{t.conf.fps.1}} = {{conf.cls.1.fp}}, FN = {{t.conf.fns.1}} = {{conf.cls.1.fn}}
F1 = 2·{{conf.cls.1.tp}} / (2·{{conf.cls.1.tp}} + {{conf.cls.1.fp}} + {{conf.cls.1.fn}}) = {{n.conf.cls.1.f}}
class {{conf.cls.2.name}}: TP = {{conf.cls.2.tp}}, FP = {{t.conf.fps.2}} = {{conf.cls.2.fp}}, FN = {{t.conf.fns.2}} = {{conf.cls.2.fn}}
F1 = 2·{{conf.cls.2.tp}} / (2·{{conf.cls.2.tp}} + {{conf.cls.2.fp}} + {{conf.cls.2.fn}}) = {{f.conf.cls.2.f}}
F1 by class: {{t.conf.f1s}}
macro F1 = ({{t.conf.f1sum}}) / {{conf.k}} = {{f.conf.macro.f}}
accuracy = {{t.conf.diag}} = {{conf.trace}} of {{conf.total}} = {{n.conf.accuracy}}`,
        why: "Macro F1 gives each class the same weight, so the weak class pulls it down. Accuracy follows the larger classes and equals micro F1 when each item has one label.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The tagger returns {{entity.found}} entities and {{ent.tp}} are right, so TP = {{ent.tp}}, FP = {{ent.fp}} and FN = {{ent.fn}}; TN is not counted." },
      { caption: "Precision divides TP by what was returned: {{ent.tp}} / ({{ent.tp}} + {{ent.fp}}) = {{n.ent.precision}}." },
      { caption: "Recall divides TP by what was there to find: {{ent.tp}} / ({{ent.tp}} + {{ent.fn}}) = {{n.ent.recall}}." },
      { caption: "F1 joins the two: 2 × {{n.ent.precision}} × {{n.ent.recall}} / ({{n.ent.precision}} + {{n.ent.recall}}) = {{f.ent.f}}." },
      { caption: "In the {{conf.k}}-class matrix, class {{conf.cls.0.name}} has TP {{conf.cls.0.tp}}, FP {{conf.cls.0.fp}} and FN {{conf.cls.0.fn}}: precision {{f.conf.cls.0.precision}}, recall {{n.conf.cls.0.recall}}, F1 {{f.conf.cls.0.f}}." },
      { caption: "Class {{conf.cls.1.name}} has TP {{conf.cls.1.tp}}, FP {{conf.cls.1.fp}} and FN {{conf.cls.1.fn}}: precision {{n.conf.cls.1.precision}}, recall {{n.conf.cls.1.recall}}, F1 {{n.conf.cls.1.f}}." },
      { caption: "Class {{conf.cls.2.name}} has TP {{conf.cls.2.tp}}, FP {{conf.cls.2.fp}} and FN {{conf.cls.2.fn}}: precision {{f.conf.cls.2.precision}}, recall {{f.conf.cls.2.recall}}, F1 {{f.conf.cls.2.f}}." },
      { caption: "The mean of the class F1 scores is the macro F1, {{f.conf.macro.f}}, below the accuracy {{n.conf.accuracy}}." },
    ],
  },
  check: [
    {
      q: "The tagger returns {{entity.found}} entities and {{ent.tp}} are right; it misses {{entity.missed}} real ones. Which count is the number of false negatives?",
      options: [
        "{{ent.fp}}, the returned entities that turn out to be wrong",
        "{{entity.found}}, every entity the tagger returned in all",
        "{{ent.tp}}, the returned entities that turn out to be right",
        "{{ent.fn}}, the real entities the tagger did not return",
      ],
      answer: 3,
      why: [
        "Not correct: {{ent.fp}} is the false positives, {{entity.found}} returned minus {{ent.tp}} right. A wrong returned entity is a false alarm, not a miss.",
        "Not correct: {{entity.found}} is everything the tagger returned, which is TP + FP. A false negative is something it did not return.",
        "Not correct: {{ent.tp}} is the true positives. These are the entities that were returned and are correct.",
        "Correct: a false negative is a real entity that the system missed, so FN = {{ent.fn}}. Missed items lower recall, not precision.",
      ],
    },
    {
      q: "A spam filter flags nothing. Only {{imb.positives}} of {{imb.n}} messages are spam, so its accuracy is {{n.imb.accuracy}}. What does this show?",
      options: [
        "The filter is excellent, since an accuracy this high means it finds most of the spam.",
        "Accuracy hides imbalance: spam recall is {{n.imb.recall}}, so the rare class needs its own recall.",
        "Recall is {{n.imb.accuracy}} as well, because recall and accuracy always have the same value.",
        "The filter makes no false alarms, so it is perfect and needs no further check.",
      ],
      answer: 1,
      why: [
        "Not correct: the filter finds none of the {{imb.positives}} spam messages. The high accuracy comes from the {{imb.tn}} non-spam messages it leaves alone.",
        "Correct: it is right about all {{imb.tn}} non-spam messages and finds no spam, so accuracy is {{n.imb.accuracy}} while spam recall is {{n.imb.recall}}. Precision and recall for the rare class show what accuracy hides.",
        "Not correct: recall is TP / (TP + FN), which is 0 / {{imb.positives}} = {{n.imb.recall}} here. Accuracy counts the true negatives as well, so the two differ.",
        "Not correct: having no false alarms is only half the picture. Every spam message is missed, so the filter does not do its job.",
      ],
    },
    {
      q: "A tagger returns {{input.returned}} entities, {{input.correct}} of them correct, and misses {{input.missed}} real ones. What is its F1?",
      compute: true,
      options: [
        "The plain mean of precision and recall",
        "TP divided by the sum TP + FP + FN",
        "The harmonic mean of precision and recall",
        "The precision on its own, ignoring the misses",
      ],
      answer: 2,
      why: [
        "Not correct: the plain mean of P = {{n.alt.p}} and R = {{f.alt.r}} (rounded) is {{f.alt.mean}}. F1 is the harmonic mean, which sits closer to the smaller of the two.",
        "Not correct: this is {{alt.tp}} / ({{alt.tp}} + {{alt.fp}} + {{alt.fn}}) = {{f.alt.jaccard}}. It counts each hit once, while F1 counts it in both precision and recall.",
        "Correct: TP = {{alt.tp}}, FP = {{alt.fp}} and FN = {{alt.fn}}, so P = {{n.alt.p}} and R = {{n.alt.r}}. F1 = 2PR / (P + R) = {{f.alt.f}}.",
        "Not correct: this is precision alone, {{n.alt.p}}. It ignores the {{input.missed}} missed entities, which recall {{f.alt.r}} counts and F1 combines with precision.",
      ],
    },
    {
      q: "The class matrix {{t.conf.matrix}} has accuracy {{n.conf.accuracy}}, yet its macro F1 is {{f.conf.macro.f}}. Why is the macro F1 lower?",
      options: [
        "Each class counts equally, so the weak class {{conf.weak}} pulls it down, while accuracy follows the larger classes.",
        "It looks only at the diagonal cells, so it takes no account of the errors that sit outside the diagonal.",
        "It pools all the counts first, so it must come out below the accuracy on any data set whatever its classes.",
        "It averages precision and recall over the whole set, so it always falls below the accuracy on every data set.",
      ],
      answer: 0,
      why: [
        "Correct: class {{conf.weak}} has F1 {{f.conf.weakF}}, and in the macro mean it counts as much as class {{conf.cls.0.name}}, F1 {{f.conf.cls.0.f}}. Accuracy is led by the larger classes.",
        "Not correct: each class F1 uses its false positives and false negatives, which are the cells off the diagonal. Those errors are what lower it.",
        "Not correct: pooling the counts is the micro average, and with one label per item micro F1 equals the accuracy, {{n.conf.micro.f}}. Macro averages class scores instead.",
        "Not correct: macro F1 averages per-class scores, not whole-set ones, and it is not always lower than accuracy. It falls below it here because of one weak class.",
      ],
    },
    {
      q: "The spam filter threshold moves from {{n.thr.lo.t}} to {{n.thr.hi.t}}. Recall goes from {{n.thr.lo.recall}} to {{n.thr.hi.recall}} and precision from {{n.thr.lo.precision}} to {{n.thr.hi.precision}}. What does this show?",
      options: [
        "Both scores ought to rise together, so one of the two readings must contain some mistake.",
        "A higher threshold flags more messages, so it finds more of the spam and recall should rise.",
        "Fewer messages are flagged: fewer false alarms lift precision, more misses lower recall.",
        "The threshold only changes the accuracy and leaves precision and recall as they were before.",
      ],
      answer: 2,
      why: [
        "Not correct: the two scores often move in opposite directions. Nothing is wrong with these readings.",
        "Not correct: a higher threshold flags fewer messages, not more. At {{n.thr.hi.t}} only {{n.thr.hi.flagged}} are flagged, against {{n.thr.lo.flagged}} at {{n.thr.lo.t}}.",
        "Correct: flagging fewer messages removes false alarms, so precision rises to {{n.thr.hi.precision}}. It also leaves some spam unflagged, so recall falls to {{n.thr.hi.recall}}.",
        "Not correct: the counts of TP, FP and FN all change with the threshold, so precision and recall change with them.",
      ],
    },
  ],
  data: {
    entity: { found: 8, correct: 6, missed: 4 },
    imbalance: { n: 100, positives: 5, predictedPositive: 0 },
    harmonic: { p: 1, r: 0.01 },
    confusion: { classes: ["A", "B", "C"], matrix: [[9, 1, 0], [3, 4, 1], [1, 3, 2]] },
    // Illustrative inputs, authored (not computed): ten spam-filter scores for the Intuition threshold slider.
    // spam: 1 = the message is spam. start, lo, hi are thresholds the slider and the prose use.
    scored: {
      items: [
        { score: 0.92, spam: 1 },
        { score: 0.86, spam: 1 },
        { score: 0.78, spam: 0 },
        { score: 0.71, spam: 1 },
        { score: 0.64, spam: 1 },
        { score: 0.52, spam: 0 },
        { score: 0.43, spam: 0 },
        { score: 0.37, spam: 1 },
        { score: 0.24, spam: 0 },
        { score: 0.11, spam: 0 },
      ],
      min: 0,
      max: 1,
      step: 0.1,
      start: 0.5,
      lo: 0.3,
      hi: 0.8,
    },
    // Illustrative tagger for the Check compute question, authored (not the worked tagger).
    alt: { returned: 10, correct: 8, missed: 4 },
    computed: {
      "entity.tp": "correct = 6",
      "entity.fp": "found - correct = 2",
      "entity.fn": "missed = 4",
      "entity.precision": "prf(6, 2, 4).precision = 0.75",
      "entity.recall": "prf(6, 2, 4).recall = 0.6",
      "entity.f1": "prf(6, 2, 4).f = 0.6667",
      "imbalance.accuracy": "95 / 100 = 0.95 (always-negative filter)",
      "imbalance.recall": "prf(0, 0, 5).recall = 0",
      "harmonic.f1": "fBeta(1, 0.01) = 0.0198",
      "harmonic.plainMean": "arithmeticMean([1, 0.01]) = 0.505",
      "confusion.accuracy": "confusionStats(matrix).accuracy = 0.625",
      "confusion.A.precision": "confusionStats(matrix).classes[0].precision = 0.6923",
      "confusion.A.recall": "confusionStats(matrix).classes[0].recall = 0.9",
      "confusion.f1ByClass": "confusionStats(matrix).classes[i].f = [0.7826, 0.5, 0.4444]",
      "confusion.macro.precision": "confusionStats(matrix).macro.precision = 0.6197",
      "confusion.macro.recall": "confusionStats(matrix).macro.recall = 0.5778",
      "confusion.macro.f1": "confusionStats(matrix).macro.f = 0.5757",
      "scored.table": "tableAtThreshold(scores, labels, 0.5) = { tp: 4, fp: 2, fn: 1, tn: 3 }",
      "scored.rates": "prf(4, 2, 1) = precision 0.6667, recall 0.8, f 0.7273; accuracy 0.7",
      "alt.f1": "prf(8, 2, 4).f = 0.7273",
    },
  },
};
