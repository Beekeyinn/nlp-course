// 8.3.2 Fairness and transparency. Focus topic: group metrics with two-group confusion tables. js/core/ethics.js holds the math.
const T = String.raw;

export const subject = {
  id: "u8-3-2",
  title: "Fairness and transparency",
  theory: [
    {
      label: "Fairness is a comparison between groups",
      points: [
        "A classifier makes yes-or-no decisions about people, for example who gets a scholarship interview.",
        "To test fairness, build one confusion table per group, A and B, and compare the numbers under a stated criterion.",
        "Which criterion to use is a value choice, not a technical fact.",
      ],
      pitfalls: [
        { lead: "Gaps are A minus B.", text: "Swapping the groups turns 0.24 into -0.24. Always state which group is first." },
      ],
      figure: "Two confusion tables side by side labelled group A and group B, each with TP, FP, FN and TN; a balance scale above them.",
    },
    {
      label: "Demographic parity",
      points: [
        "Selection rate is the share of a group getting a yes.",
        "Group A (TP 30, FP 10, FN 20, TN 40): 0.40. Group B (TP 12, FP 4, FN 18, TN 66): 0.16.",
        "The parity gap is 0.40 - 0.16 = 0.24.",
        "The ratio 0.16 / 0.40 = 0.40 is below the four-fifths rule of thumb, 0.8.",
      ],
      formula: T`\text{DP}=P(\hat Y{=}1\mid A)-P(\hat Y{=}1\mid B),\qquad \text{ratio}=\dfrac{\min(s_A,s_B)}{\max(s_A,s_B)}`,
      inWords: "compare how often each group gets the positive decision, ignoring whether those decisions were right.",
      pitfalls: [
        { lead: "Ratios and differences are not interchangeable numbers.", text: "0.24 is a difference; 0.40 is a ratio. Do not compare a difference with the 0.8 four-fifths threshold." },
        { lead: "Difference or ratio.", text: "This site reports a difference of selection rates, group A minus group B. Another common report gives the ratio, called disparate impact. A difference of 0 and a ratio of 1 mean the same thing." },
      ],
      figure: "Two bars for selection rates 0.40 and 0.16 with the gap 0.24 bracketed, and a threshold line at 0.8 of the taller bar.",
    },
    {
      label: "Equal opportunity and equalised odds",
      points: [
        "Equal opportunity compares true positive rates: among people who truly qualify, are both groups found equally often?",
        "A: 30/50 = 0.60; B: 12/30 = 0.40; the gap is 0.20.",
        "Equalised odds also compares false positive rates: A: 10/50 = 0.20; B: 4/70 = 0.0571; the gap is 0.1429.",
        "The larger gap, 0.20, sets the equalised-odds gap.",
      ],
      formula: T`\text{EO}=\text{TPR}_A-\text{TPR}_B,\quad \text{TPR}=\dfrac{TP}{TP+FN},\quad \text{FPR}=\dfrac{FP}{FP+TN}`,
      inWords: "equal opportunity asks for equal hit rates among the truly positive; equalised odds adds equal false-alarm rates among the truly negative.",
      pitfalls: [
        { lead: "Equal opportunity wording.", text: "Hardt et al. (2016) define equal opportunity as equal true positive rate. Another common wording asks for equal false negative rate, which is the same condition because FNR = 1 - TPR." },
      ],
      figure: "For each group the positive column splits into found and missed (TPR) and the negative column into falsely flagged and correct (FPR), with gaps marked.",
    },
    {
      label: "Predictive parity",
      points: [
        "Predictive parity compares precision, the share of positive decisions that are right.",
        "A: 30/40 = 0.75; B: 12/16 = 0.75. The gap is 0.",
        "So here predictive parity holds exactly while demographic parity, equal opportunity and equalised odds all fail.",
        "Different criteria can disagree about the same model.",
      ],
      formula: T`\text{PPV}=\dfrac{TP}{TP+FP},\qquad \text{PP gap}=\text{PPV}_A-\text{PPV}_B`,
      inWords: "among the people the model says yes to, how often is the yes correct, in each group.",
      pitfalls: [
        { lead: "Equal precision is not equal errors.", text: "In the example the predictive parity gap is 0, yet the equal opportunity gap is 0.20 and the FPR gap 0.1429." },
      ],
      figure: "A results panel of four metric rows with green ticks or red crosses: predictive parity ticked, the other three crossed.",
    },
    {
      label: "Why the criteria conflict",
      points: [
        "Base rates p differ between groups.",
        "If TPR and PPV are equal across groups, the FPR is forced.",
        "With TPR = PPV = 0.8, a base rate of 0.3 forces FPR 0.0857 and 0.6 forces 0.30.",
        "Equal PPV, TPR and FPR cannot all hold unless the classifier is perfect or the base rates match.",
      ],
      formula: T`\text{FPR}=\dfrac{p}{1-p}\cdot\dfrac{1-\text{PPV}}{\text{PPV}}\cdot\text{TPR}`,
      inWords: "with a different share of true positives in each group, equal precision and equal hit rate force unequal false-alarm rates.",
      pitfalls: [
        { lead: "Not all fairness criteria can hold together.", text: "With different base rates an imperfect classifier cannot equalise TPR, FPR and PPV at once. Choosing one is choosing which error to accept." },
      ],
      figure: "Two groups with different base-rate bars; sliders for TPR and PPV are linked, and the FPR needle in each group is pushed apart as the base rates differ.",
    },
    {
      label: "A perfect model can still fail parity",
      points: [
        "Suppose a classifier makes no errors.",
        "If 50 of 100 people in group A are truly positive and 20 of 100 in group B, selection rates are 0.50 and 0.20.",
        "So demographic parity fails by 0.30 even though every decision is correct.",
        "The gap comes from the groups, not from model error.",
      ],
      pitfalls: [
        { lead: "A perfect classifier can fail demographic parity.", text: "With no errors at all the gap is still 0.30 when base rates are 0.50 and 0.20." },
      ],
      figure: "Two groups of 100 dots, perfectly classified; the positive-decision shares differ, and a note says the gap equals the difference in base rates.",
    },
    {
      label: "Transparency",
      points: [
        "Transparency lets others inspect and question a system.",
        "A model card states intended use, training data, metrics by group and known limits (Mitchell et al. 2019).",
        "A datasheet documents how a data set was collected (Gebru et al.).",
        "Disclose AI use, review outputs before publication, and keep accountability: whoever publishes AI output stays answerable for it.",
      ],
      figure: "A model card template with sections for use, data, group metrics and limits; beside it a datasheet and an accountability line.",
    },
    {
      label: "Choosing a criterion in practice",
      points: [
        "Pick the metric that matches the harm.",
        "If missing a qualified person is worse, watch equal opportunity; if false accusations are worse, watch false positive rates.",
        "Report every metric by group and keep a human reviewing decisions.",
        "Say what the metrics cannot see, such as biased labels, tiny groups and people in several groups at once.",
      ],
      figure: "A decision card: harm type on the left, recommended metric on the right, and a footer listing what no single number can show.",
    },
  ],
  exam: [
    {
      prompt: "Two groups of 100 people were screened. Group A: TP 30, FP 10, FN 20, TN 40. Group B: TP 12, FP 4, FN 18, TN 66. Use A minus B. (10 marks)",
      parts: [
        { ask: "Compute the selection rates and the demographic parity difference.", marks: 3, answer: "Selection A = (30 + 10) / 100 = 0.40. Selection B = (12 + 4) / 100 = 0.16. DP difference = 0.40 - 0.16 = 0.24." },
        { ask: "Compute the true positive rates and the equal opportunity gap.", marks: 3, answer: "TPR A = 30 / (30 + 20) = 0.60. TPR B = 12 / (12 + 18) = 0.40. Equal opportunity gap = 0.20." },
        { ask: "Compute the false positive rate gap and the predictive parity difference.", marks: 3, answer: "FPR A = 10 / (10 + 40) = 0.20. FPR B = 4 / (4 + 66) = 0.0571. FPR gap = 0.1429. PPV A = 30 / 40 = 0.75 and PPV B = 12 / 16 = 0.75, so the predictive parity difference is 0." },
        { ask: "Which criteria hold at a tolerance of 0.05?", marks: 1, answer: "Only predictive parity (gap 0). Demographic parity (0.24), equal opportunity (0.20) and equalised odds (0.20) fail." },
      ],
    },
    {
      prompt: "A second screening. Group A: TP 40, FP 20, FN 10, TN 30. Group B: TP 18, FP 6, FN 12, TN 64. Use A minus B. (10 marks)",
      parts: [
        { ask: "Compute the demographic parity difference and the equal opportunity gap.", marks: 4, answer: "Selection A = 60 / 100 = 0.60, selection B = 24 / 100 = 0.24, so DP = 0.36. TPR A = 40 / 50 = 0.80, TPR B = 18 / 30 = 0.60, so the equal opportunity gap = 0.20." },
        { ask: "Compute the predictive parity difference.", marks: 3, answer: "PPV A = 40 / 60 = 0.6667. PPV B = 18 / 24 = 0.75. Difference = -0.0833." },
        { ask: "Explain why demographic parity and equal opportunity can disagree.", marks: 3, answer: "Demographic parity ignores the true labels and compares only how often each group gets a yes. Equal opportunity looks only at truly positive people. The groups here have different base rates (0.50 and 0.30), so a gap in selection (0.36) can be larger than a gap in hit rate (0.20), and equalising one does not equalise the other." },
      ],
    },
    {
      prompt: "Impossibility of equal criteria. Group base rates are 0.3 and 0.6. Both groups are required to have TPR = 0.8 and PPV = 0.8. (5 marks)",
      parts: [
        { ask: "Compute the false positive rate each group is forced to have.", marks: 3, answer: "FPR = p / (1 - p) × (1 - PPV) / PPV × TPR. For p = 0.3: 0.4286 × 0.25 × 0.8 = 0.0857. For p = 0.6: 1.5 × 0.25 × 0.8 = 0.30." },
        { ask: "What does this show about fairness criteria?", marks: 2, answer: "The false positive rates differ (0.0857 against 0.30), so equalised odds cannot hold together with equal TPR and PPV when base rates differ. Only a perfect classifier or equal base rates avoids this, so a criterion must be chosen." },
      ],
    },
  ],
  trainer: {
    question: "Define demographic parity, equal opportunity and equalised odds, and explain why fairness criteria can conflict. Compute demographic parity and equal opportunity for group A (TP 30, FP 10, FN 20, TN 40) and group B (TP 12, FP 4, FN 18, TN 66). (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Group fairness compares how a classifier treats groups. Demographic parity asks for equal selection rates. Equal opportunity asks for equal true positive rates among the truly positive. Equalised odds asks for equal true positive and false positive rates.",
        earn: "1 mark for demographic parity. 1 mark for equal opportunity and equalised odds.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "DP = P(Yhat = 1 | A) - P(Yhat = 1 | B); EO = $\\mathrm{TPR}_A$ - $\\mathrm{TPR}_B$ with TPR = TP / (TP + FN); equalised odds needs equal TPR and equal FPR = FP / (FP + TN).",
        formula: T`\text{DP}=P(\hat Y{=}1\mid A)-P(\hat Y{=}1\mid B),\qquad \text{EO}=\dfrac{TP_A}{TP_A+FN_A}-\dfrac{TP_B}{TP_B+FN_B}`,
        inWords: "demographic parity compares how often each group gets a yes; equal opportunity compares how often truly positive people are found.",
        earn: "1 mark for the DP formula. 1 mark for TPR and the EO gap.",
      },
      {
        name: "Why they conflict, and transparency",
        marks: 3,
        answer: "Demographic parity ignores the true labels, so with different base rates it forces equal selection even when real need differs, and it can fail for a perfect classifier. Equal opportunity needs trustworthy labels, and labels may be biased. When base rates differ, an imperfect classifier cannot equalise TPR, FPR and PPV together, since FPR = p/(1 - p) × (1 - PPV)/PPV × TPR. Transparency tools such as model cards report these metrics by group and state limits, and people stay accountable for decisions.",
        earn: "1 mark for a limit of demographic parity or equal opportunity. 1 mark for the conflict under different base rates. 1 mark for a transparency tool and accountability.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "Selection A = 40/100 = 0.40, B = 16/100 = 0.16, so DP = 0.24. TPR A = 30/50 = 0.60, B = 12/30 = 0.40, so EO = 0.20. PPV is 0.75 for both, so predictive parity holds while the other two fail.",
        earn: "1 mark for DP. 1 mark for EO, with a comment on what the numbers mean.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Fairness has several definitions that can conflict. Choose the one that matches the harm, report it by group, keep human oversight and be open about what the metric cannot see.",
        earn: "1 mark for a conclusion naming choice of metric and oversight.",
      },
    ],
    mistakes: [
      "Giving only a metric name with no formula or numbers.",
      "Claiming that one metric proves a model is fair.",
      "Computing TPR with all group members in the denominator instead of only the truly positive.",
      "Forgetting that gaps depend on which group is first.",
      "Ignoring that labels and base rates may themselves reflect past discrimination.",
      "Leaving out transparency and accountability.",
    ],
  },
  data: {
    tables: {
      exam: { A: { tp: 30, fp: 10, fn: 20, tn: 40 }, B: { tp: 12, fp: 4, fn: 18, tn: 66 } },
      variant: { A: { tp: 40, fp: 20, fn: 10, tn: 30 }, B: { tp: 18, fp: 6, fn: 12, tn: 64 } },
      perfect: { A: { tp: 50, fp: 0, fn: 0, tn: 50 }, B: { tp: 20, fp: 0, fn: 0, tn: 80 } },
    },
    impossibility: { baseA: 0.3, baseB: 0.6, tpr: 0.8, ppv: 0.8 },
    tolerance: 0.05,
    flow: [
      { label: "Two confusion tables", packet: "TP, FP, FN, TN per group", caption: "Count the four outcomes separately for group A and group B." },
      { label: "Group rates", packet: "selection, TPR, FPR, PPV", caption: "Turn each table into the four rates." },
      { label: "Gaps A minus B", packet: "DP, EO, FPR gap, PP gap", caption: "Subtract group B's rate from group A's for each metric." },
      { label: "Check tolerance", packet: "pass or fail per criterion", caption: "Compare each gap with a tolerance, such as 0.05, and with the four-fifths ratio 0.8." },
    ],
    computed: {
      "exam.ratesA": "groupRates(A) = { selection 0.4, tpr 0.6, fpr 0.2, ppv 0.75, base 0.5 }",
      "exam.ratesB": "groupRates(B) = { selection 0.16, tpr 0.4, fpr 0.0571, ppv 0.75, base 0.3 }",
      "exam.gaps": "fairnessGaps(A, B) = { demographicParity 0.24, equalOpportunity 0.2, fprGap 0.1429, equalisedOdds 0.2, predictiveParity 0, disparateImpact 0.4 }",
      "exam.withinTolerance": "withinTolerance(gaps, 0.05) = { demographicParity false, equalOpportunity false, equalisedOdds false, predictiveParity true, fourFifths false }",
      "variant.gaps": "fairnessGaps(A, B) = { demographicParity 0.36, equalOpportunity 0.2, fprGap 0.3143, predictiveParity -0.0833 }",
      "variant.base": "groupRates(A).base = 0.5, groupRates(B).base = 0.3",
      "perfect.gap": "fairnessGaps(A, B).demographicParity = 0.3",
      "impossibility.fpr": "[impliedFpr(0.3, 0.8, 0.8), impliedFpr(0.6, 0.8, 0.8)] = [0.0857, 0.3]",
    },
  },
};
