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
      symbols: [
        { sym: "$\\text{DP}$", means: "demographic parity difference: the selection rate of group A minus that of group B" },
        { sym: "$\\hat Y$", means: "the model's decision for one person: 1 for a yes, 0 for a no" },
        { sym: "$P(\\hat Y{=}1\\mid A)$", means: "the share of group A that the model says yes to, its selection rate $s_A$" },
        { sym: "$A$", means: "the first group; every gap on this page is group A minus group B" },
        { sym: "$B$", means: "the second group" },
        { sym: "$\\text{ratio}$", means: "the four-fifths ratio: the lower selection rate divided by the higher one" },
        { sym: "$s_A$", means: "selection rate of group A" },
        { sym: "$s_B$", means: "selection rate of group B" },
        { sym: "$\\min(s_A,s_B)$", means: "the smaller of the two selection rates" },
        { sym: "$\\max(s_A,s_B)$", means: "the larger of the two selection rates" },
      ],
      pitfalls: [
        { lead: "Ratios and differences are not interchangeable numbers.", text: "0.24 is a difference; 0.40 is a ratio. Do not compare a difference with the 0.8 four-fifths threshold." },
        { lead: "Difference or ratio.", text: "This site reports a difference of selection rates, group A minus group B. Another common report gives the ratio, called disparate impact. A difference of 0 and a ratio of 1 mean the same thing." },
      ],
      figure: "Two bars for selection rates 0.40 and 0.16 with the gap 0.24 bracketed, and a threshold line at 0.8 of the taller bar.",
    },
    {
      label: "Equal opportunity and equalised odds",
      points: [
        "Equal opportunity compares true positive rates (TPR is recall): among people who truly qualify, are both groups found equally often?",
        "A: 30/50 = 0.60; B: 12/30 = 0.40; the gap is 0.20.",
        "Equalised odds also compares false positive rates: A: 10/50 = 0.20; B: 4/70 = 0.0571; the gap is 0.1429.",
        "The larger gap, 0.20, sets the equalised-odds gap.",
      ],
      formula: T`\text{EO}=\text{TPR}_A-\text{TPR}_B,\qquad \text{TPR}=\dfrac{TP}{TP+FN},\qquad \text{FPR}=\dfrac{FP}{FP+TN}`,
      inWords: "equal opportunity asks for equal hit rates among the truly positive; equalised odds adds equal false-alarm rates among the truly negative.",
      symbols: [
        { sym: "$\\text{EO}$", means: "equal opportunity gap: the true positive rate of group A minus that of group B" },
        { sym: "$\\text{TPR}_A$", means: "true positive rate of group A" },
        { sym: "$\\text{TPR}_B$", means: "true positive rate of group B" },
        { sym: "$\\text{TPR}$", means: "true positive rate, the same as recall: the share of truly positive people that the model says yes to" },
        { sym: "$\\text{FPR}$", means: "false positive rate: the share of truly negative people that the model wrongly says yes to" },
        { sym: "$TP$", means: "true positives: truly positive people the model says yes to" },
        { sym: "$FN$", means: "false negatives: truly positive people the model says no to" },
        { sym: "$FP$", means: "false positives: truly negative people the model says yes to" },
        { sym: "$TN$", means: "true negatives: truly negative people the model says no to" },
      ],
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
      symbols: [
        { sym: "$\\text{PPV}$", means: "positive predictive value, also called precision: the share of yes decisions that are correct" },
        { sym: "$\\text{PP gap}$", means: "predictive parity gap: the precision of group A minus that of group B" },
        { sym: "$\\text{PPV}_A$", means: "precision within group A" },
        { sym: "$\\text{PPV}_B$", means: "precision within group B" },
        { sym: "$TP$", means: "true positives of the group: yes decisions that are correct" },
        { sym: "$FP$", means: "false positives of the group: yes decisions that are wrong" },
      ],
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
      formula: T`\text{FPR}=\dfrac{p}{1-p}\cdot\text{TPR}
\cdot\dfrac{1-\text{PPV}}{\text{PPV}}`,
      inWords: "with a different share of true positives in each group, equal precision and equal hit rate force unequal false-alarm rates.",
      symbols: [
        { sym: "$\\text{FPR}$", means: "the false positive rate the group is forced to have" },
        { sym: "$p$", means: "the base rate of the group: the share of its people who are truly positive" },
        { sym: "$\\text{TPR}$", means: "the true positive rate, held equal in both groups" },
        { sym: "$\\text{PPV}$", means: "the precision, held equal in both groups" },
      ],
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
    {
      label: "Fairness criteria side by side",
      reactOnly: true,
      points: [
        "The same two tables give a different gap under each criterion.",
        "The last column reads the gap from the worked tables, group A minus group B.",
      ],
      table: {
        caption: "Fairness criteria on the worked tables",
        cols: ["Criterion", "Rate compared", "Uses the true labels", "Gap on the worked tables"],
        rows: [
          ["Demographic parity", "Selection rate", "No", "{{n.exam.gaps.demographicParity}}"],
          ["Equal opportunity", "True positive rate", "Yes", "{{n.exam.gaps.equalOpportunity}}"],
          ["Equalised odds", "True positive rate and false positive rate", "Yes", "{{n.exam.gaps.equalisedOdds}}, the larger of the two gaps"],
          ["Predictive parity", "Precision", "Yes", "{{n.exam.gaps.predictiveParity}}"],
          ["Four-fifths rule", "Lower selection rate divided by the higher", "No", "ratio {{n.exam.gaps.disparateImpact}}, against {{n.rule.fourFifths}}"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Fairness compares groups: one table each, and name the first group.",
        "A gap is a difference of rates, A minus B.",
        "Equal opportunity compares hit rates; equalised odds adds false-alarm rates.",
        "Predictive parity compares precision and can hold alone.",
        "Different base rates stop an imperfect classifier meeting every criterion.",
        "Choose the criterion from the harm; report it by group.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "Two groups of 100 people were screened. Group A: TP 30, FP 10, FN 20, TN 40. Group B: TP 12, FP 4, FN 18, TN 66. Use A minus B. (10 marks)",
      parts: [
        {
          ask: "Compute the selection rates and the demographic parity difference.",
          marks: 3,
          answer: "1 mark: selection A = (TP + FP) / n = ({{exam.A.tp}} + {{exam.A.fp}}) / {{exam.rA.n}} = {{n.exam.rA.selection}}. 1 mark: selection B = ({{exam.B.tp}} + {{exam.B.fp}}) / {{exam.rB.n}} = {{n.exam.rB.selection}}. 1 mark: DP difference = {{n.exam.rA.selection}} - {{n.exam.rB.selection}} = {{n.exam.gaps.demographicParity}}.",
          check: {
            label: "Selection rate A, selection rate B, DP difference (3 numbers)",
            expectedKey: "exSelect",
            tol: 0.005,
            steps: ["Selection rate = (TP + FP) / group size.", "Subtract B from A."],
          },
        },
        {
          ask: "Compute the true positive rates and the equal opportunity gap.",
          marks: 3,
          answer: "1 mark: TPR A = TP / (TP + FN) = {{exam.A.tp}} / ({{exam.A.tp}} + {{exam.A.fn}}) = {{n.exam.rA.tpr}}. 1 mark: TPR B = {{exam.B.tp}} / ({{exam.B.tp}} + {{exam.B.fn}}) = {{n.exam.rB.tpr}}. 1 mark: equal opportunity gap = {{n.exam.rA.tpr}} - {{n.exam.rB.tpr}} = {{n.exam.gaps.equalOpportunity}}.",
          check: {
            label: "TPR A, TPR B, equal opportunity gap (3 numbers)",
            expectedKey: "exTpr",
            tol: 0.005,
            steps: ["TPR = TP / (TP + FN): only the truly positive count."],
          },
        },
        {
          ask: "Compute the false positive rate gap and the predictive parity difference.",
          marks: 3,
          answer: "1 mark: FPR A = FP / (FP + TN) = {{exam.A.fp}} / ({{exam.A.fp}} + {{exam.A.tn}}) = {{n.exam.rA.fpr}} and FPR B = {{exam.B.fp}} / ({{exam.B.fp}} + {{exam.B.tn}}) = {{f.exam.rB.fpr}}. 1 mark: FPR gap = {{n.exam.rA.fpr}} - {{f.exam.rB.fpr}} = {{f.exam.gaps.fprGap}}. 1 mark: PPV A = {{exam.A.tp}} / {{exam.rA.yes}} = {{n.exam.rA.ppv}} and PPV B = {{exam.B.tp}} / {{exam.rB.yes}} = {{n.exam.rB.ppv}}, so the predictive parity difference is {{n.exam.gaps.predictiveParity}}.",
          check: {
            label: "FPR gap and predictive parity difference (2 numbers)",
            expectedKey: "exFpr",
            tol: 0.005,
            steps: ["FPR = FP / (FP + TN): only the truly negative count.", "PPV = TP / (TP + FP)."],
          },
        },
        {
          ask: "Which criteria hold at a tolerance of 0.05?",
          marks: 1,
          answer: "1 mark: only {{t.exam.passes}} holds (gap {{n.exam.gaps.predictiveParity}}); demographic parity ({{n.exam.gaps.demographicParity}}), equal opportunity ({{n.exam.gaps.equalOpportunity}}) and equalised odds ({{n.exam.gaps.equalisedOdds}}) fail at a tolerance of {{n.tol}}.",
        },
      ],
    },
    {
      prompt: "A second screening. Group A: TP 40, FP 20, FN 10, TN 30. Group B: TP 18, FP 6, FN 12, TN 64. Use A minus B. (10 marks)",
      parts: [
        {
          ask: "Compute the demographic parity difference and the equal opportunity gap.",
          marks: 4,
          answer: "1 mark: selection A = ({{variant.A.tp}} + {{variant.A.fp}}) / {{variant.rA.n}} = {{n.variant.rA.selection}}. 1 mark: selection B = ({{variant.B.tp}} + {{variant.B.fp}}) / {{variant.rB.n}} = {{n.variant.rB.selection}}, so DP = {{n.variant.gaps.demographicParity}}. 1 mark: TPR A = {{variant.A.tp}} / {{variant.rA.pos}} = {{n.variant.rA.tpr}} and TPR B = {{variant.B.tp}} / {{variant.rB.pos}} = {{n.variant.rB.tpr}}. 1 mark: the equal opportunity gap = {{n.variant.rA.tpr}} - {{n.variant.rB.tpr}} = {{n.variant.gaps.equalOpportunity}}.",
          check: {
            label: "DP difference and equal opportunity gap (2 numbers)",
            expectedKey: "exVariantDpEo",
            tol: 0.005,
            steps: ["Selection = (TP + FP) / n for each group.", "TPR = TP / (TP + FN) for each group."],
          },
        },
        {
          ask: "Compute the predictive parity difference.",
          marks: 3,
          answer: "1 mark: PPV A = TP / (TP + FP) = {{variant.A.tp}} / {{variant.rA.yes}} = {{f.variant.rA.ppv}}. 1 mark: PPV B = {{variant.B.tp}} / {{variant.rB.yes}} = {{n.variant.rB.ppv}}. 1 mark: difference = {{f.variant.rA.ppv}} - {{n.variant.rB.ppv}} = {{f.variant.gaps.predictiveParity}}.",
          check: {
            label: "Predictive parity difference",
            expectedKey: "exVariantPp",
            tol: 0.005,
          },
        },
        {
          ask: "Explain why demographic parity and equal opportunity can disagree.",
          marks: 3,
          answer: "1 mark: demographic parity ignores the true labels and compares only how often each group gets a yes. 1 mark: equal opportunity looks only at the truly positive people. 1 mark: the groups here have different base rates ({{n.variant.rA.base}} and {{n.variant.rB.base}}), so a gap in selection ({{n.variant.gaps.demographicParity}}) can be larger than a gap in hit rate ({{n.variant.gaps.equalOpportunity}}), and equalising one does not equalise the other.",
        },
      ],
    },
    {
      prompt: "Impossibility of equal criteria. Group base rates are 0.3 and 0.6. Both groups are required to have TPR = 0.8 and PPV = 0.8. (5 marks)",
      parts: [
        {
          ask: "Compute the false positive rate each group is forced to have.",
          marks: 3,
          answer: "1 mark: FPR = p / (1 - p) × (1 - PPV) / PPV × TPR. 1 mark: for p = {{n.imp.baseA}}: {{f.imp.oddsA}} × {{n.imp.pOdds}} × {{n.imp.tpr}} = {{f.imp.fprA}}. 1 mark: for p = {{n.imp.baseB}}: {{n.imp.oddsB}} × {{n.imp.pOdds}} × {{n.imp.tpr}} = {{n.imp.fprB}}.",
          check: {
            label: "Forced FPR for each group (2 numbers)",
            expectedKey: "exForced",
            tol: 0.002,
            steps: ["FPR = p / (1 - p) × (1 - PPV) / PPV × TPR."],
          },
        },
        {
          ask: "What does this show about fairness criteria?",
          marks: 2,
          answer: "1 mark: the false positive rates differ ({{f.imp.fprA}} against {{n.imp.fprB}}), so equalised odds cannot hold together with equal TPR and PPV when the base rates differ. 1 mark: only a perfect classifier or equal base rates avoids this, so a criterion must be chosen.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "A loan screening, four criteria",
      prompt: "A bank screens loan applicants from two groups of {{loan.rA.n}} people. Group A: {{t.loan.A}}. Group B: {{t.loan.B}}. Use A minus B. Compute the demographic parity difference, the equal opportunity gap, the predictive parity difference and the four-fifths ratio, and say which criteria hold at a tolerance of {{n.tol}}. (10 marks)",
      parts: [
        {
          ask: "Compute the selection rates and the demographic parity difference.",
          marks: 3,
          answer: "1 mark: selection A = ({{loan.A.tp}} + {{loan.A.fp}}) / {{loan.rA.n}} = {{n.loan.rA.selection}}. 1 mark: selection B = ({{loan.B.tp}} + {{loan.B.fp}}) / {{loan.rB.n}} = {{n.loan.rB.selection}}. 1 mark: DP difference = {{n.loan.rA.selection}} - {{n.loan.rB.selection}} = {{n.loan.gaps.demographicParity}}.",
          check: {
            label: "Selection rate A, selection rate B, DP difference (3 numbers)",
            expectedKey: "exLoanSelect",
            tol: 0.005,
            steps: ["Selection rate = (TP + FP) / group size."],
          },
        },
        {
          ask: "Compute the true positive rates and the equal opportunity gap.",
          marks: 3,
          answer: "1 mark: TPR A = {{loan.A.tp}} / ({{loan.A.tp}} + {{loan.A.fn}}) = {{n.loan.rA.tpr}}. 1 mark: TPR B = {{loan.B.tp}} / ({{loan.B.tp}} + {{loan.B.fn}}) = {{n.loan.rB.tpr}}. 1 mark: equal opportunity gap = {{n.loan.rA.tpr}} - {{n.loan.rB.tpr}} = {{n.loan.gaps.equalOpportunity}}.",
          check: {
            label: "TPR A, TPR B, equal opportunity gap (3 numbers)",
            expectedKey: "exLoanTpr",
            tol: 0.005,
            steps: ["TPR = TP / (TP + FN): only the truly positive count."],
          },
        },
        {
          ask: "Compute the predictive parity difference and the four-fifths ratio.",
          marks: 2,
          answer: "1 mark: PPV A = {{loan.A.tp}} / {{loan.rA.yes}} = {{n.loan.rA.ppv}} and PPV B = {{loan.B.tp}} / {{loan.rB.yes}} = {{n.loan.rB.ppv}}, so the predictive parity difference is {{n.loan.gaps.predictiveParity}}. 1 mark: the ratio is the lower selection rate over the higher: {{n.loan.rB.selection}} / {{n.loan.rA.selection}} = {{f.loan.gaps.disparateImpact}}.",
          check: {
            label: "Predictive parity difference and four-fifths ratio (2 numbers)",
            expectedKey: "exLoanPpRatio",
            tol: 0.005,
            steps: ["PPV = TP / (TP + FP) for each group.", "The ratio is the lower selection rate divided by the higher."],
          },
        },
        {
          ask: "Which criteria hold, and what does the false positive rate gap add?",
          marks: 2,
          answer: "1 mark: demographic parity ({{n.loan.gaps.demographicParity}}), equal opportunity ({{n.loan.gaps.equalOpportunity}}), equalised odds ({{n.loan.gaps.equalisedOdds}}) and predictive parity ({{n.loan.gaps.predictiveParity}}) all exceed {{n.tol}}, and the ratio {{f.loan.gaps.disparateImpact}} is below {{n.rule.fourFifths}}, so none holds. 1 mark: the false positive rate gap is only {{f.loan.gaps.fprGap}}, so the model looks fair on false alarms yet finds fewer qualified people in group B; the criteria disagree, so the report must say which harm matters.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "Transparency and choosing a criterion",
      prompt: "A university uses a language model to rank scholarship applications. Discuss transparency and fairness for this system. Explain what a model card and a datasheet record, why fairness criteria conflict, and how the university should choose and report a criterion. (10 marks)",
      parts: [
        {
          ask: "Explain what transparency requires and name two documentation tools.",
          marks: 3,
          answer: "1 mark: transparency lets others inspect and question the system, so the university should disclose that a model helps to rank applications. 1 mark: a model card states the intended use, the training data, the metrics by group and the known limits. 1 mark: a datasheet documents how the data set was collected, and a named person stays accountable for each decision.",
        },
        {
          ask: "Explain why fairness criteria conflict.",
          marks: 3,
          answer: "1 mark: the groups can have different base rates, for example {{n.imp.baseA}} and {{n.imp.baseB}}. 1 mark: if TPR and PPV are equal in both groups, the false positive rate is forced to differ, here {{f.imp.fprA}} against {{n.imp.fprB}}. 1 mark: so an imperfect classifier cannot satisfy equal TPR, equal FPR and equal PPV together, and a perfect classifier can still fail demographic parity.",
        },
        {
          ask: "Describe how to choose a criterion from the harm.",
          marks: 2,
          answer: "1 mark: if missing a qualified applicant is the worse harm, watch equal opportunity. 1 mark: if wrongly flagging an applicant is the worse harm, watch the false positive rate; state the choice and the reason in the model card.",
        },
        {
          ask: "State what the metrics cannot see and how to guard against it.",
          marks: 2,
          answer: "1 mark: metrics cannot see biased labels, very small groups or people who belong to several groups at once. 1 mark: report every metric by group, keep a human reviewing decisions and publish the limits.",
        },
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u8-3-2.js.
  intuition: {
    text: "Move the threshold and each group gets its own confusion table. Every rate is computed inside one table, so one threshold can treat two groups differently: at {{n.thr.start.cut}} the selection rates are {{n.thr.start.rA.selection}} and {{n.thr.start.rB.selection}}, a parity gap of {{n.thr.start.gaps.demographicParity}}. Raising it lowers both rates but need not close the gap. The second slider moves group B's base rate: with equal TPR and PPV, the forced false positive rate follows it.",
    figure: "Illustrative scores and labels for ten people in each of two groups. A threshold slider drives two outcome tables side by side (shading scaled within each table), four pairs of group rate bars with the gap between them and a printed within or outside the tolerance, plus the equalised-odds gap and the four-fifths ratio. A base-rate slider for group B drives two bars: the false positive rate forced on each group when TPR and PPV are equal. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A classifier picks who gets a scholarship interview. Group A: {{t.exam.A}}. Group B: {{t.exam.B}}. Find the demographic parity, equal opportunity, equalised odds and predictive parity gaps (A minus B) and the four-fifths ratio, to four decimals. Check each gap against the tolerance {{n.tol}} and the ratio against {{n.rule.fourFifths}}. Further part follows: forced false positive rates.`,
    steps: [
      {
        label: "Write one confusion table per group",
        calc: T`interview decisions, one table per group
group A: TP {{exam.A.tp}}, FP {{exam.A.fp}}, FN {{exam.A.fn}}, TN {{exam.A.tn}}
group B: TP {{exam.B.tp}}, FP {{exam.B.fp}}, FN {{exam.B.fn}}, TN {{exam.B.tn}}`,
        why: "Every rate below is computed inside one group, and fairness is a comparison of the two groups, so each group needs its own table.",
      },
      {
        label: "Selection rates and the demographic parity gap",
        formula: T`s_A=\dfrac{TP+FP}{TP+FP+FN+TN}\qquad\text{DP}=s_A-s_B`,
        inWords: "a group's selection rate is the share of its people who get a yes; the gap is group A's rate minus group B's.",
        calc: T`selection A = ({{exam.A.tp}} + {{exam.A.fp}}) / {{exam.rA.n}} = {{n.exam.rA.selection}}
selection B = ({{exam.B.tp}} + {{exam.B.fp}}) / {{exam.rB.n}} = {{n.exam.rB.selection}}
DP = {{n.exam.rA.selection}} - {{n.exam.rB.selection}} = {{n.exam.gaps.demographicParity}}`,
        why: "The selection counts every yes, right or wrong. A positive gap means A is selected more often.",
      },
      {
        label: "The four-fifths ratio",
        formula: T`\text{ratio}=\dfrac{\min(s_A,s_B)}{\max(s_A,s_B)}`,
        inWords: "the lower selection rate divided by the higher one.",
        calc: T`ratio = {{n.exam.rB.selection}} / {{n.exam.rA.selection}} = {{n.exam.gaps.disparateImpact}}
pass if the ratio is at least {{n.rule.fourFifths}}`,
        why: "It is a ratio and not a difference, so it is compared with the rule of thumb, not with the tolerance.",
      },
      {
        label: "True positive rates and the equal opportunity gap",
        formula: T`\text{TPR}=\dfrac{TP}{TP+FN}\qquad\text{EO}=\text{TPR}_A-\text{TPR}_B`,
        inWords: "among the people who truly qualify, the share the model says yes to; the gap is A's rate minus B's.",
        calc: T`TPR A = {{exam.A.tp}} / ({{exam.A.tp}} + {{exam.A.fn}}) = {{n.exam.rA.tpr}}
TPR B = {{exam.B.tp}} / ({{exam.B.tp}} + {{exam.B.fn}}) = {{n.exam.rB.tpr}}
EO = {{n.exam.rA.tpr}} - {{n.exam.rB.tpr}} = {{n.exam.gaps.equalOpportunity}}`,
        why: "Only the truly positive people count here, so a false yes cannot raise it.",
      },
      {
        label: "False positive rates and equalised odds",
        formula: T`\text{FPR}=\dfrac{FP}{FP+TN}
\text{equalised odds gap}=
\max\big(|\text{EO}|,\ |\text{FPR gap}|\big)`,
        inWords: "among the people who truly do not qualify, the share wrongly told yes; equalised odds takes the larger of the two gaps in size.",
        calc: T`FPR A = {{exam.A.fp}} / ({{exam.A.fp}} + {{exam.A.tn}}) = {{n.exam.rA.fpr}}
FPR B = {{exam.B.fp}} / ({{exam.B.fp}} + {{exam.B.tn}}) = {{f.exam.rB.fpr}}
FPR gap = {{n.exam.rA.fpr}} - {{f.exam.rB.fpr}} = {{f.exam.gaps.fprGap}}
equalised odds = larger in size of {{n.exam.gaps.equalOpportunity}} and {{f.exam.gaps.fprGap}} = {{n.exam.gaps.equalisedOdds}}`,
        why: "Equalised odds asks for equal hit rates and equal false-alarm rates, so one large gap is enough to fail it.",
      },
      {
        label: "Predictive parity",
        formula: T`\text{PPV}=\dfrac{TP}{TP+FP}\qquad\text{PP gap}=\text{PPV}_A-\text{PPV}_B`,
        inWords: "among the people who got a yes, the share of yes decisions that were right; the gap is A's value minus B's.",
        calc: T`PPV A = {{exam.A.tp}} / {{exam.rA.yes}} = {{n.exam.rA.ppv}}
PPV B = {{exam.B.tp}} / {{exam.rB.yes}} = {{n.exam.rB.ppv}}
PP gap = {{n.exam.rA.ppv}} - {{n.exam.rB.ppv}} = {{n.exam.gaps.predictiveParity}}`,
        why: "Precision can match while the other criteria fail, as it does here.",
      },
      {
        label: "Check each gap against the tolerance",
        calc: T`tolerance = {{n.tol}}
demographic parity {{n.exam.gaps.demographicParity}}: {{t.exam.v.dp}}
equal opportunity {{n.exam.gaps.equalOpportunity}}: {{t.exam.v.eo}}
equalised odds {{n.exam.gaps.equalisedOdds}}: {{t.exam.v.eodds}}
predictive parity {{n.exam.gaps.predictiveParity}}: {{t.exam.v.pp}}
four-fifths ratio {{n.exam.gaps.disparateImpact}}: {{t.exam.v.ff}}`,
        why: "A gap passes when its size is within the tolerance. The tolerance is a choice that people make, not a fact of the data.",
      },
      {
        ask: T`Part 2: both groups have TPR {{n.imp.tpr}} and PPV {{n.imp.ppv}}; base rates {{n.imp.baseA}} and {{n.imp.baseB}}. Find each group's forced false positive rate.`,
        label: "Equal precision and hit rate force the false positive rate",
        formula: T`\text{FPR}=\dfrac{p}{1-p}\cdot\text{TPR}\cdot\dfrac{1-\text{PPV} }{\text{PPV} }`,
        inWords: "the odds of a truly positive person, times the hit rate, times the odds that a yes is wrong.",
        calc: T`FPR = p / (1 - p) × (1 - PPV) / PPV × TPR
(1 - PPV) / PPV = {{n.imp.pOdds}}
$p$ = {{n.imp.baseA}}: {{f.imp.oddsA}} × {{n.imp.pOdds}} × {{n.imp.tpr}} = {{f.imp.fprA}}
$p$ = {{n.imp.baseB}}: {{n.imp.oddsB}} × {{n.imp.pOdds}} × {{n.imp.tpr}} = {{n.imp.fprB}}`,
        why: "With the same TPR and PPV in both groups, a different base rate p gives a different false positive rate, so not every criterion can hold.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Count the four outcomes for each group: group A has {{t.exam.A}} and group B has {{t.exam.B}}." },
      { caption: "Turn each table into rates. Selection is {{n.exam.rA.selection}} for A and {{n.exam.rB.selection}} for B, TPR {{n.exam.rA.tpr}} and {{n.exam.rB.tpr}}, FPR {{n.exam.rA.fpr}} and {{f.exam.rB.fpr}}, PPV {{n.exam.rA.ppv}} and {{n.exam.rB.ppv}}." },
      { caption: "Subtract B from A for each rate: demographic parity {{n.exam.gaps.demographicParity}}, equal opportunity {{n.exam.gaps.equalOpportunity}}, false positive rate {{f.exam.gaps.fprGap}}, predictive parity {{n.exam.gaps.predictiveParity}}." },
      { caption: "Compare each gap with the tolerance {{n.tol}} and the ratio {{n.exam.gaps.disparateImpact}} with {{n.rule.fourFifths}}: passing, {{t.exam.passes}}; failing, {{t.exam.fails}}." },
    ],
  },
  check: [
    {
      q: "Group A has selection rate {{n.ratio.rA.selection}} and group B has {{n.ratio.rB.selection}}. Does the four-fifths rule pass?",
      options: [
        "No: the lower rate over the higher is {{n.ratio.rB.selection}} / {{n.ratio.rA.selection}} = {{n.ratio.gaps.disparateImpact}}, below the {{n.rule.fourFifths}} needed.",
        "Yes: the two rates differ by only {{n.ratio.gaps.demographicParity}}, and a gap that small is always acceptable here.",
        "Yes: the ratio {{n.ratio.rB.selection}} / {{n.ratio.rA.selection}} = {{n.ratio.gaps.disparateImpact}} is above one half, so the groups are close enough.",
        "No: the ratio is {{n.ratio.rA.selection}} / {{n.ratio.rB.selection}} = {{n.ratio.flip}}, and a ratio above one always fails the rule.",
      ],
      answer: 0,
      why: [
        "Correct: the rule compares the lower selection rate with the higher one: {{n.ratio.rB.selection}} / {{n.ratio.rA.selection}} = {{n.ratio.gaps.disparateImpact}}, which is below {{n.rule.fourFifths}}, so the rule fails.",
        "Not correct: the rule is about a ratio, not a difference. A gap of {{n.ratio.gaps.demographicParity}} looks small, but the ratio is only {{n.ratio.gaps.disparateImpact}}.",
        "Not correct: the threshold is {{n.rule.fourFifths}}, not one half. A ratio of {{n.ratio.gaps.disparateImpact}} falls short of it.",
        "Not correct: the ratio always puts the lower rate on top, so it never exceeds one. Dividing the other way gives {{n.ratio.flip}}, which is not the number the rule uses.",
      ],
    },
    {
      q: "Group A has {{input.groupA}} and group B has {{input.groupB}}. What is the equal opportunity gap, group A minus group B?",
      compute: true,
      options: [
        "The difference between the two selection rates",
        "The difference between the two true positive rates, A minus B",
        "The difference between the two shares of true positives in the whole group",
        "The difference between the two true positive rates, B minus A",
      ],
      answer: 1,
      why: [
        "Not correct: this is the demographic parity gap, {{n.alt.rA.selection}} - {{n.alt.rB.selection}} = {{f.alt.gaps.demographicParity}}. Equal opportunity uses only the truly positive people.",
        "Correct: TPR A = {{alt.A.tp}} / {{alt.rA.pos}} = {{f.alt.rA.tpr}} and TPR B = {{alt.B.tp}} / {{alt.rB.pos}} = {{n.alt.rB.tpr}}, so the gap is {{f.alt.gaps.equalOpportunity}}.",
        "Not correct: this divides the true positives by the whole group, {{alt.A.tp}} / {{alt.rA.n}} - {{alt.B.tp}} / {{alt.rB.n}} = {{f.alt.whole}}. A true positive rate divides by the truly positive people only.",
        "Not correct: this is B minus A, {{f.alt.flip}}. The gap is always group A minus group B, so here it is positive.",
      ],
    },
    {
      q: "Group A has base rate {{n.imp.baseA}} and group B has {{n.imp.baseB}}. The classifier is imperfect, with TPR {{n.imp.tpr}} and PPV {{n.imp.ppv}} in both groups. What follows?",
      options: [
        "Both groups can still get equal false positive rates if the model is trained with enough care and data.",
        "Demographic parity then holds by itself, because equal precision means equal selection rates.",
        "Only equal opportunity can ever be reached, so the other criteria are not worth reporting.",
        "The false positive rates are forced apart, {{f.imp.fprA}} against {{n.imp.fprB}}, so a choice is needed.",
      ],
      answer: 3,
      why: [
        "Not correct: with equal TPR and PPV the false positive rate follows from the base rate, {{f.imp.fprA}} for group A and {{n.imp.fprB}} for group B. Training does not change that.",
        "Not correct: precision and selection rate are different quantities. Equal precision says nothing about how often each group gets a yes.",
        "Not correct: equal opportunity is one criterion among several. The result only says that they cannot all hold together.",
        "Correct: FPR = p / (1 - p) × (1 - PPV) / PPV × TPR, so a different base rate p forces a different FPR. Choosing a criterion means choosing which error to accept.",
      ],
    },
    {
      q: "Which content belongs on a model card?",
      options: [
        "The private training records, so that anyone can rebuild the model exactly.",
        "Only the training loss curve and the name of the team that built the model.",
        "The intended use, the training data, the metrics by group and the known limits.",
        "One overall accuracy figure, because separate group figures only confuse readers.",
      ],
      answer: 2,
      why: [
        "Not correct: a card describes the data, it does not publish it. Private records may not be shared at all.",
        "Not correct: a loss curve says little about fitness for use. Readers need to know where the model works and for whom.",
        "Correct: a model card documents use, data, metrics reported by group and limits, so readers can judge fitness and fairness. A datasheet does the same job for a data set.",
        "Not correct: one overall figure hides group differences, which is exactly what a fairness check needs to show.",
      ],
    },
    {
      q: "A classifier makes no errors. In group A, {{perfect.A.tp}} of {{perfect.rA.n}} people are truly positive and in group B, {{perfect.B.tp}} of {{perfect.rB.n}}. What does demographic parity show?",
      options: [
        "A gap of {{n.perfect.gaps.demographicParity}}: every decision is right, but the groups' base rates differ.",
        "No gap, because a classifier with no errors must treat the two groups in the same way.",
        "A gap of {{n.perfect.gaps.demographicParity}}, which proves that the classifier is biased against group B in its decisions.",
        "No gap once the threshold is moved, because moving it can always equalise two selection rates.",
      ],
      answer: 0,
      why: [
        "Correct: the selection rates are {{n.perfect.rA.selection}} and {{n.perfect.rB.selection}} because the base rates differ, so the gap is {{n.perfect.gaps.demographicParity}} with no model error at all.",
        "Not correct: with no errors each group's selection rate equals its base rate, {{n.perfect.rA.base}} and {{n.perfect.rB.base}}, so the groups differ.",
        "Not correct: the gap is real, but it comes from the groups' base rates. The model makes no mistakes, so it cannot be the source.",
        "Not correct: a perfect classifier selects exactly the truly positive people, so equal selection rates would need mistakes.",
      ],
    },
  ],
  data: {
    tables: {
      exam: { A: { tp: 30, fp: 10, fn: 20, tn: 40 }, B: { tp: 12, fp: 4, fn: 18, tn: 66 } },
      variant: { A: { tp: 40, fp: 20, fn: 10, tn: 30 }, B: { tp: 18, fp: 6, fn: 12, tn: 64 } },
      perfect: { A: { tp: 50, fp: 0, fn: 0, tn: 50 }, B: { tp: 20, fp: 0, fn: 0, tn: 80 } },
    },
    impossibility: { baseA: 0.3, baseB: 0.6, tpr: 0.8, ppv: 0.8 },
    tolerance: 0.05,
    // Four-fifths rule of thumb, as used in the old prose. The binding checks it against core withinTolerance.
    fourFifths: 0.8,
    // Illustrative inputs, authored (not computed): ten people per group, a model score and the true label (1 = qualified).
    // No score sits on a slider step, so a threshold never ties with a score.
    scored: {
      A: { scores: [0.96, 0.91, 0.87, 0.82, 0.73, 0.64, 0.57, 0.46, 0.31, 0.14], labels: [1, 1, 0, 1, 1, 0, 1, 1, 0, 0] },
      B: { scores: [0.93, 0.77, 0.68, 0.59, 0.49, 0.41, 0.36, 0.23, 0.17, 0.08], labels: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0] },
    },
    // Illustrative slider ranges: threshold (and its start) for the scored people, base rate of group B for the forced FPR.
    slider: {
      thr: { min: 0.1, max: 0.9, step: 0.05, start: 0.5 },
      base: { min: 0.1, max: 0.8, step: 0.05 },
    },
    // Illustrative tables for the Check, authored (not the worked tables): four-fifths question, compute question.
    ratioPair: { A: { tp: 20, fp: 10, fn: 10, tn: 60 }, B: { tp: 8, fp: 10, fn: 12, tn: 70 } },
    alt: { A: { tp: 20, fp: 10, fn: 10, tn: 60 }, B: { tp: 8, fp: 2, fn: 12, tn: 78 } },
    // Illustrative tables for the new exam problem, authored.
    exam2: { loan: { A: { tp: 24, fp: 6, fn: 6, tn: 64 }, B: { tp: 12, fp: 8, fn: 8, tn: 72 } } },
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
      "scored.start": "tableAtThreshold at 0.5: A TP 5, FP 2, FN 1, TN 2; B TP 2, FP 2, FN 2, TN 4; selection 0.7 and 0.4, DP 0.3",
      "ratioPair.gaps": "groupRates selection 0.3 and 0.18; fairnessGaps(A, B).disparateImpact = 0.6; withinTolerance fourFifths false",
      "alt.gaps": "fairnessGaps(A, B) = { demographicParity 0.2, equalOpportunity 0.2667 }; fairnessGaps(B, A).equalOpportunity = -0.2667",
      "exam2.loan": "fairnessGaps(A, B) = { demographicParity 0.1, equalOpportunity 0.2, fprGap -0.0143, predictiveParity 0.2, disparateImpact 0.6667 }",
    },
  },
};
