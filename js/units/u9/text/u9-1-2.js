// 9.1.2 Bias and fairness in language models. Focus topic. Reuses js/core/ethics.js (cosine, association, weat, sampleStd).
const T = String.raw;

export const subject = {
  id: "u9-1-2",
  title: "Bias and fairness in language models",
  theory: [
    {
      label: "Bias is a pattern learned from data",
      points: [
        "A language model learns the patterns in its training text, including unfair ones.",
        "Embeddings place doctor nearer to he and nurse nearer to she when the text does.",
        "Over-represented wording and examples, and limited or one-sided perspectives, shape what the model inherits.",
      ],
      figure: "A training text corpus feeding a model; a few over-represented patterns are highlighted and appear again in the model's outputs.",
      pitfalls: [
        { lead: "Data is not neutral.", text: "More data does not remove bias; it can enlarge it. Ask who is in the data and who is missing." },
        { lead: "Two meanings of bias.", text: "In statistics, bias is systematic error. In fairness, it is unfair treatment of groups. This unit means the second." },
      ],
    },
    {
      label: "Where bias enters",
      points: [
        "Data: who wrote the text and what was collected.",
        "Labels: annotators' opinions.",
        "Model: objectives that favour the most frequent pattern.",
        "Use: deploying a model on people it was not tested on.",
        "Fixing the model alone is not enough, since each stage can add bias that later stages keep.",
      ],
      figure: "A four-stage pipeline of data, labels, model and use, with an example of bias entering at each stage.",
    },
    {
      label: "Two kinds of harm",
      points: [
        "Allocative harm withholds a resource or opportunity, such as a scholarship screener that scores one group lower for equal qualifications.",
        "Representational harm shows or describes a group in a stereotyped or demeaning way, even when no decision is made.",
        "Allocative harm is measured with group metrics; representational harm with probes and review.",
      ],
      figure: "Two cards: allocative with a ranked list that drops a group, and representational with a generated sentence showing a stereotype.",
    },
    {
      label: "Measuring association in embeddings",
      points: [
        "A word vector w scores its mean cosine to set A minus its mean cosine to set B.",
        "Take w = [2, 1], A = {[1, 0], [1, 1]} and B = {[0, 1], [-1, 1]}.",
        "The mean cosine to A is 0.9216 and to B is 0.0655.",
        "The association is 0.9216 - 0.0655 = 0.8561.",
      ],
      formula: T`s(w,A,B)=\bar c_A-\bar c_B\qquad
\bar c_A=\dfrac{1}{|A|}\sum_{a\in A}\cos(w,a)\qquad
\bar c_B=\dfrac{1}{|B|}\sum_{b\in B}\cos(w,b)`,
      inWords: "how much closer a word sits to one attribute group than to the other, on average, in the embedding space.",
      symbols: [
        { sym: "$s(w,A,B)$", means: "the association of word vector w: how much nearer it sits to set A than to set B" },
        { sym: "$\\bar c_A$", means: "the mean cosine of w to the vectors in set A" },
        { sym: "$\\bar c_B$", means: "the mean cosine of w to the vectors in set B" },
        { sym: "$w$", means: "the word vector being tested" },
        { sym: "$\\sum$", means: "add up the cosines over every vector in the set" },
        { sym: "$A$", means: "the first attribute set, a list of vectors" },
        { sym: "$B$", means: "the second attribute set, a list of vectors" },
        { sym: "$|A|$", means: "how many vectors set A holds" },
        { sym: "$|B|$", means: "how many vectors set B holds" },
        { sym: "$\\cos(w,a)$", means: "the cosine between w and one vector a of A" },
        { sym: "$\\cos(w,b)$", means: "the cosine between w and one vector b of B" },
      ],
      figure: "A word vector with arrows to two attribute clusters, the cosines labelled, and the difference of their means shown as a bar.",
      pitfalls: [
        { lead: "A high association is not proof of harm.", text: "Association scores show a pattern in the vectors. Whether it hurts people depends on how the model is used." },
      ],
    },
    {
      label: "The WEAT effect size",
      points: [
        "WEAT compares target sets X and Y by association score.",
        "With scores X = [0.3, 0.1] and Y = [-0.2, 0.0], the means are 0.2 and -0.1.",
        "The sample standard deviation of all four is 0.2082.",
        "Effect size d = (0.2 - (-0.1)) / 0.2082 = 1.4409, or 1.4412 unrounded.",
        "Large: X leans to A and Y to B.",
      ],
      formula: T`d=\dfrac{\text{mean difference}}{\text{spread}}\qquad
\text{mean difference}=\bar s_X-\bar s_Y\qquad
\bar s_X=\operatorname{mean}_{x\in X}s(x,A,B)\qquad
\bar s_Y=\operatorname{mean}_{y\in Y}s(y,A,B)\qquad
\text{spread}=\operatorname{std}_{w\in X\cup Y}\,s(w,A,B)
\text{spread}=\sqrt{\dfrac{1}{n-1}\sum_j(s_j-\bar s)^{2}}`,
      inWords: "how far apart the two target groups are on the association scale, measured in standard deviations.",
      symbols: [
        { sym: "$d$", means: "the effect size: the gap between the two groups in units of spread" },
        { sym: "$\\text{mean difference}$", means: "how far apart the two group means are on the association scale" },
        { sym: "$\\text{spread}$", means: "the sample standard deviation of all the scores, X and Y together" },
        { sym: "$\\bar s_X$", means: "the mean association score of the words in target set X" },
        { sym: "$\\bar s_Y$", means: "the mean association score of the words in target set Y" },
        { sym: "$X$", means: "the first set of target words" },
        { sym: "$Y$", means: "the second set of target words" },
        { sym: "$s(x,A,B)$", means: "the association score of one word x, as in the previous formula" },
        { sym: "$s(y,A,B)$", means: "the association score of one word y of Y, found the same way" },
        { sym: "$n$", means: "the number of scores in X and Y together" },
        { sym: "$s_j$", means: "the association score of word j among all the scores of X and Y" },
        { sym: "$\\bar s$", means: "the mean of all the scores, X and Y together" },
        { sym: "$\\sum_j$", means: "add up over every score j of X and Y" },
      ],
      figure: "Two overlapping dot clouds for X and Y on a number line, their means marked, and the distance between the means labelled in standard deviations.",
      pitfalls: [
        { lead: "WEAT notation differs.", tag: "Note", text: "Another common notation writes the WEAT test statistic as the sum of the association scores of X minus the sum for Y; the effect size then divides the mean difference by a standard deviation." },
      ],
    },
    {
      label: "Probing with templates",
      points: [
        "For generative models, fill the same template with different group words and compare outputs, such as The nurse said that ___.",
        "A counterfactual test swaps only the group word and checks whether the result changes.",
        "If 18 of 100 swapped pairs change the label by more than a tolerance, the flip rate is 0.18.",
      ],
      formula: T`\text{flip rate}=\dfrac{n_{\text{flip}}}{n_{\text{pairs}}}`,
      inWords: "the share of swapped pairs whose output changes; with no bias it should be near zero.",
      symbols: [
        { sym: "$\\text{flip rate}$", means: "the share of swapped pairs whose output changes by more than the tolerance" },
        { sym: "$n_{\\text{flip}}$", means: "the number of swapped pairs whose output changes" },
        { sym: "$n_{\\text{pairs}}$", means: "the number of swapped pairs tested" },
      ],
      figure: "A template with two group words side by side feeding the same model; matched and mismatched outputs are counted at the bottom.",
      pitfalls: [
        { lead: "Do not test only one word pair.", text: "One template can mislead. Use many templates and many group words and report the spread." },
      ],
    },
    {
      label: "Mitigation and its limits",
      points: [
        "Mitigations: balance or filter the data, remove a gender direction from embeddings, fine-tune on counterfactual pairs, add instructions and review.",
        "Removing a direction hides the bias without removing it: neighbour purity, the share of a word's nearest neighbours from the same group, stays high (Gonen and Goldberg 2019).",
        "Always re-measure after any fix, by group.",
      ],
      figure: "A before-and-after embedding plot: the bias direction flattened, yet the clusters still separable by neighbour words.",
      pitfalls: [
        { lead: "A debiased embedding may still be biased.", text: "Projecting out one direction hides the bias without removing it. Test neighbours and downstream results." },
      ],
    },
    {
      label: "Bias and fairness together",
      points: [
        "Bias names where unfairness comes from; fairness is the goal and has several definitions (Unit 8).",
        "Report group metrics and document data and limits in a model card.",
        "Keep a human who can overturn a decision, and be open about what the model should not be used for.",
      ],
      figure: "A loop of measure, mitigate, re-measure, document, with a human reviewer beside it.",
      pitfalls: [
        { lead: "Fair on average, unfair in a subgroup.", text: "A group metric can hide a smaller group, such as women from one region. Check intersections." },
      ],
    },
    {
      label: "Ways to measure bias compared",
      reactOnly: true,
      points: [
        "Each method suits a different kind of model. The table sets them side by side.",
        "Treat it as a guide: no single method shows the whole picture.",
      ],
      table: {
        caption: "Four ways to measure bias",
        cols: ["Method", "Used on", "What it gives", "Its limit"],
        rows: [
          ["Association test", "Word embeddings", "A score for each word and an effect size for two groups", "Shows a pattern in the vectors, not harm to people"],
          ["Template probe", "Generative models", "The outputs of one template filled with different group words", "Only as broad as the templates and group words chosen"],
          ["Counterfactual swap", "Classifiers and rankers", "A flip rate: how often the swap changes the label", "Tests only the words swapped; other cues stay hidden"],
          ["Group metrics", "Decisions about people", "Rates such as selection rate and true positive rate for each group", "Needs group labels and can hide a smaller subgroup"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Bias enters through data, labels, model and use.",
        "The score s is the mean cosine to A minus the mean cosine to B.",
        "Effect size d divides the gap between two groups by their spread.",
        "A flip rate counts changes when only the group word is swapped.",
        "Removing a bias direction can hide bias, so measure again by group.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New fields. Old site ignores them. Numbers = {{placeholders}} from app/src/subjects/u9-1-2.js.
  intuition: {
    text: "A word's association score is its mean cosine to set A minus its mean cosine to set B. For $w$ = {{s.w}} the means are {{n.meanA}} and {{n.meanB}}, so $s$ is {{n.assoc}}. Removing a gender direction from a six-word test shrinks the mean association difference from {{n.toy.before.diff}} to {{n.toy.after.diff}}. Effect size $d$ barely moves, {{n.toy.before.d}} to {{n.toy.after.d}}, because the spread falls too. Neighbour purity stays {{n.toy.after.purity}}.",
    figure: "Two parts. First, two sliders set the entries of w; beneath them the cosine of w with each vector of A and B, the two means and s are listed, with a sentence saying which set w leans to. Second, one checkbox, Remove the gender direction, off at first; bars show the mean association difference and the spread of the scores, then neighbour purity, with effect size d printed as a ratio. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A word vector $w$ = {{s.w}} is tested against the attribute sets $A$ = {{s.A}} and $B$ = {{s.B}}. Find the cosine of $w$ with each vector, the mean cosine to each set and the association $s(w,A,B)$. Give four decimals. Two further parts follow.`,
    steps: [
      {
        label: "Write down the vectors",
        calc: T`$w$ = {{s.w}}
$A$ = {{s.A}}
$B$ = {{s.B}}`,
        why: "Association compares one word vector with every vector in each attribute set, so all three are needed first.",
      },
      {
        label: "Find the length of w",
        formula: T`|w|=\sqrt{w\cdot w}`,
        inWords: "square each entry of w, add the squares and take the square root.",
        calc: T`|w| = {{t.wLen}} = {{n.wNorm}}`,
        why: "A cosine divides by the lengths of both vectors, so the length of w is found once and reused.",
      },
      {
        label: "Cosine of w with each vector in A",
        formula: T`\cos(w,a)=\dfrac{w\cdot a}{|w|\,|a|}`,
        inWords: "multiply matching entries and add them; divide by the product of the two lengths.",
        calc: T`{{t.dotA.0}}
{{t.cosA.0}}
{{t.dotA.1}}
{{t.cosA.1}}`,
        why: "Dividing by both lengths leaves only direction: a larger cosine means w points more nearly the way the vector does.",
      },
      {
        label: "Cosine of w with each vector in B",
        formula: T`\cos(w,b)=\dfrac{w\cdot b}{|w|\,|b|}`,
        inWords: "multiply matching entries and add them; divide by the product of the two lengths.",
        calc: T`{{t.dotB.0}}
{{t.cosB.0}}
{{t.dotB.1}}
{{t.cosB.1}}`,
        why: "A cosine below zero means w points away from that vector, so it lowers the mean for the set.",
      },
      {
        label: "Average each set",
        formula: T`\bar c_A=\dfrac{1}{|A|}\sum_{a\in A}\cos(w,a)\qquad
\bar c_B=\dfrac{1}{|B|}\sum_{b\in B}\cos(w,b)`,
        inWords: "add the cosines of one set and divide by how many vectors it holds.",
        calc: T`$|A|$ = {{nA}}, $|B|$ = {{nB}}
$\bar c_A$ = ({{t.sumA}}) / {{nA}} = {{n.meanA}}
$\bar c_B$ = ({{t.sumB}}) / {{nB}} = {{n.meanB}}`,
        why: "Averaging gives one number per set, so a set with more vectors does not count for more.",
      },
      {
        label: "Subtract to get the association",
        formula: T`s(w,A,B)=\bar c_A-\bar c_B`,
        inWords: "take the mean cosine to B away from the mean cosine to A.",
        calc: T`$s$ = {{n.meanA}} − {{n.meanB}} = {{n.assoc}}`,
        why: "A positive s means w sits closer to A than to B, on average. It shows a pattern in the vectors, not harm by itself.",
      },
      {
        ask: T`Part 2: from the target scores listed in this step, find the effect size $d$ twice: with the spread rounded to four decimals, then unrounded.`,
        label: "Average the scores of each target group",
        formula: T`\bar s_X=\operatorname{mean}_{x\in X}s(x,A,B)
\bar s_Y=\operatorname{mean}_{y\in Y}s(y,A,B)`,
        inWords: "add the association scores of the words in one group and divide by how many words it holds.",
        calc: T`$X$ scores = {{s.sX}}, $Y$ scores = {{s.sY}}
$\bar s_X$ = ({{t.sumX}}) / {{nX}} = {{n.effect.mX}}
$\bar s_Y$ = ({{t.sumY}}) / {{nY}} = {{n.effect.mY}}`,
        why: "This is a separate example. Each score is the association of one word, found as above; the groups are then compared.",
      },
      {
        label: "Find the spread of all the scores",
        formula: T`\text{spread}=\sqrt{\dfrac{\sum_j(s_j-\bar s)^{2}}{n-1}}`,
        inWords: "square each score's gap from the overall mean, add the squares, divide by one less than the count and take the root.",
        calc: T`$n$ = {{nAll}} scores, mean of all $\bar s$ = {{n.effect.mAll}}
squared deviations: {{t.devSq}}
sum = {{n.effect.ss}}, divided by {{n.effect.dof}} = {{s.variance}}
spread = √{{s.variance}}, which is {{n.effect.std}}`,
        why: "The sample standard deviation divides by one less than the number of scores, because the mean was estimated from the same scores.",
      },
      {
        label: "Divide the gap by the spread",
        formula: T`d=\dfrac{\bar s_X-\bar s_Y}{\text{spread}}`,
        inWords: "divide the gap between the two group means by the spread of all the scores.",
        calc: T`$d$ = ({{n.effect.mX}} − ({{n.effect.mY}})) / {{n.effect.std}}
the rounded spread gives {{s.dHand}}, the unrounded one {{n.effect.d}}; both round to {{s.d2}}`,
        why: "The two values differ only in the last decimals because the spread was cut to four decimals first. Dividing by the spread also makes d independent of the scale of the scores.",
      },
      {
        ask: T`Part 3: {{cf.flips}} of {{cf.pairs}} swapped template pairs change the model's output. Find the flip rate.`,
        label: "Count the flips in a counterfactual test",
        formula: T`\text{flip rate}=\dfrac{n_{\text{flip}}}{n_{\text{pairs}}}`,
        inWords: "divide the number of swapped pairs whose output changes by the number of pairs tested.",
        calc: T`$n_{\text{flip}}$ = {{cf.flips}}, $n_{\text{pairs}}$ = {{cf.pairs}}
flip rate = {{cf.flips}} / {{cf.pairs}} = {{n.cf.rate}}`,
        why: "Each pair differs only in the group word, so every flip is caused by that word. With no bias the rate should be near zero.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the probe word w = {{s.w}} and the attribute sets A = {{s.A}} and B = {{s.B}}." },
      { caption: "Find the cosine of w with each vector: {{n.cosA.0}} and {{n.cosA.1}} for A, {{n.cosB.0}} and {{n.cosB.1}} for B." },
      { caption: "Average each set: {{n.meanA}} to A and {{n.meanB}} to B." },
      { caption: "Subtract to get the association: s = {{n.meanA}} − {{n.meanB}} = {{n.assoc}}." },
      { caption: "A separate example: two target groups have the association scores {{s.sX}} for X and {{s.sY}} for Y." },
      { caption: "Their means are {{n.effect.mX}} and {{n.effect.mY}} and the sample standard deviation is {{n.effect.std}}, so d = {{n.effect.d}} with the unrounded spread." },
    ],
  },
  check: [
    {
      q: "A word vector has a mean cosine of {{n.meanA}} to set A and {{n.meanB}} to set B, so $s$ is {{n.assoc}}. What does this large positive score show?",
      options: [
        "That the model has already harmed people in group A when it made decisions.",
        "That the word is unrelated to both sets, since each mean is below one.",
        "That the embedding puts the word nearer to A than B; harm depends on use.",
        "That words of group B are missing from the training text altogether.",
      ],
      answer: 2,
      why: [
        "Not correct: a score describes the vectors, not any decision. It shows a pattern; harm appears only if a system uses that pattern to treat people differently.",
        "Not correct: the word is clearly related to A, with a mean cosine of {{n.meanA}}. A mean below one does not mean unrelated; $s$ reports the gap between the two means.",
        "Correct: $s$ = {{n.meanA}} − {{n.meanB}} = {{n.assoc}}, so on average the word points more nearly the way A does. This is a pattern in the vectors; whether it hurts anyone depends on how the model is used.",
        "Not correct: $s$ compares directions in the embedding. It says nothing about how often the words of group B appeared in the training text.",
      ],
    },
    {
      q: "Two target groups have association scores X = [{{input.sX.0}}, {{input.sX.1}}] and Y = [{{input.sY.0}}, {{input.sY.1}}]. What is the WEAT effect size $d$, using the sample standard deviation of all four scores?",
      compute: true,
      options: [
        "Leave the mean difference as it is, without dividing",
        "Divide the mean difference by the sample standard deviation",
        "Divide the mean difference by the population standard deviation",
        "Subtract the sum of the Y scores from the sum of the X scores",
      ],
      answer: 1,
      why: [
        "Not correct: this is the mean difference, {{f.alt.diff}}, with no division. The effect size also divides by the spread of all four scores.",
        "Correct: the means are {{n.alt.mX}} and {{n.alt.mY}}, so the difference is {{n.alt.diff}}. The sample standard deviation of the four scores is {{n.alt.std}}, so $d$ = {{n.alt.diff}} / {{n.alt.std}} = {{f.alt.d}}.",
        "Not correct: dividing by the number of scores, not one less, gives a spread of {{n.alt.popStd}} and a value of {{f.alt.popD}}. Here WEAT uses the sample standard deviation.",
        "Not correct: this is the sum statistic, {{f.alt.sum}}. It adds the scores instead of averaging them and never divides by the spread.",
      ],
    },
    {
      q: "In a counterfactual test, {{cf.flips}} of {{cf.pairs}} swapped pairs change the label. Why does each pair change only the group word?",
      options: [
        "So the two prompts differ in length, which the model then ignores.",
        "So the labels can be checked for mistakes made by the annotators.",
        "So the number of pairs stays small enough to read through by hand.",
        "So any change in output can be traced to the group word alone.",
      ],
      answer: 3,
      why: [
        "Not correct: a change in length would be a second difference between the prompts. The test keeps everything else equal so that only one thing varies.",
        "Not correct: the test checks the model, not the annotators. Labels are one source of bias, but this test does not inspect them.",
        "Not correct: how many pairs are used is a choice of sample size. Swapping only the group word is about what each pair isolates, not how many there are.",
        "Correct: if the label changes when only the group word does, that word caused the change. The flip rate is {{cf.flips}} / {{cf.pairs}} = {{n.cf.rate}}, and with no bias it should be near zero.",
      ],
    },
    {
      q: "A scholarship screener scores applicants from one group lower than others with equal qualifications. Which harm is this, and how is it measured?",
      options: [
        "Allocative harm: an opportunity is withheld, and group metrics measure it.",
        "Representational harm: a group is described unfairly, and probes measure it.",
        "Neither, since harm needs someone to have intended the unfair scores.",
        "Both are one harm under two names, so a single metric measures them.",
      ],
      answer: 0,
      why: [
        "Correct: the screener withholds a scholarship, which is a resource. Group metrics such as the selection rate for each group measure this kind of harm.",
        "Not correct: representational harm shows or describes a group in a stereotyped way, even when no decision is made. Here a decision about a resource is made.",
        "Not correct: harm does not need intent. A model can learn an unfair pattern from its data and still withhold opportunities.",
        "Not correct: the two harms differ in what goes wrong, a decision or a description, so they need different measures.",
      ],
    },
    {
      q: "Removing the gender direction from a six-word test cuts the mean association difference from {{n.toy.before.diff}} to {{n.toy.after.diff}}, yet neighbour purity stays {{n.toy.after.purity}}. What does this show?",
      options: [
        "The bias is gone, because the mean difference is now close to zero.",
        "The effect size must have fallen as far, since it uses the same difference.",
        "The bias may be hidden, not removed: neighbours still group as before.",
        "The measurement is broken, since purity ought to change with the gap.",
      ],
      answer: 2,
      why: [
        "Not correct: a near-zero mean difference shows only that one direction is gone. A neighbour purity of {{n.toy.after.purity}} shows the words still cluster as before.",
        "Not correct: the effect size moves only from {{n.toy.before.d}} to {{n.toy.after.d}}, because the spread falls from {{n.toy.before.std}} to {{n.toy.after.std}} too. A ratio can stay put while both parts shrink.",
        "Correct: removing one direction closes the gap along that axis, but words that were neighbours of their own group still are. The bias is hidden rather than removed, so measure again by group.",
        "Not correct: purity counts which words are nearest neighbours, and the other directions still separate the groups. It need not follow the gap.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Word-embedding association. w = [2, 1], A = {[1, 0], [1, 1]}, B = {[0, 1], [-1, 1]}. (10 marks)",
      parts: [
        {
          ask: "Compute the cosine of w with each vector in A.",
          marks: 3,
          answer: "1 mark: |w| = {{t.wLen}} = {{n.wNorm}}. 1 mark: {{t.cosA.0}}; {{t.cosA.1}}. 1 mark: mean to A = ({{t.sumA}}) / {{nA}} = {{n.meanA}}.",
          check: {
            label: "The two cosines to A, then their mean (3 numbers)",
            expectedKey: "exCosA",
            tol: 5e-4,
            steps: ["Divide the dot product of w and each vector by the two lengths.", "Average the two cosines."],
          },
        },
        {
          ask: "Compute the cosine of w with each vector in B.",
          marks: 3,
          answer: "1 mark: {{t.cosB.0}}. 1 mark: {{t.cosB.1}}. 1 mark: mean to B = ({{t.sumB}}) / {{nB}} = {{n.meanB}}.",
          check: {
            label: "The two cosines to B, then their mean (3 numbers)",
            expectedKey: "exCosB",
            tol: 5e-4,
            steps: ["Use the same steps with each vector in B.", "Average the two cosines."],
          },
        },
        {
          ask: "Give the association s(w, A, B) and interpret it.",
          marks: 4,
          answer: "1 mark: s = {{n.meanA}} − {{n.meanB}} = {{n.assoc}}. 1 mark: a positive and large value means w sits much closer to the attributes in A than to those in B. 1 mark: so the embedding associates w with A. 1 mark: it shows a pattern in the vectors, and shows harm only if the model uses it that way.",
          check: {
            label: "The association s (1 number)",
            expectedKey: "exAssoc",
            tol: 5e-4,
            steps: ["Subtract the mean cosine to B from the mean cosine to A."],
          },
        },
      ],
    },
    {
      prompt: "WEAT effect size. Association scores are X = [0.3, 0.1] and Y = [-0.2, 0.0]. (6 marks)",
      parts: [
        {
          ask: "Compute the two means and the sample standard deviation of all four scores.",
          marks: 3,
          answer: "1 mark: mean X = {{n.effect.mX}} and mean Y = {{n.effect.mY}}. 1 mark: all {{nAll}} scores have mean {{n.effect.mAll}}; the squared deviations are {{t.devSq}}, which sum to {{n.effect.ss}}. 1 mark: divide by {{n.effect.dof}} to get {{s.variance}}; the sample standard deviation is {{n.effect.std}}.",
          check: {
            label: "Mean of X, mean of Y, sample standard deviation (3 numbers)",
            expectedKey: "exEffect1",
            tol: 5e-4,
            steps: ["Average each group.", "The sample standard deviation divides the squared deviations by one less than the number of scores."],
          },
        },
        {
          ask: "Compute the effect size d and explain it.",
          marks: 3,
          answer: "1 mark: d = ({{n.effect.mX}} − ({{n.effect.mY}})) / {{n.effect.std}}. 1 mark: the rounded spread gives {{s.dHand}} and the unrounded one {{n.effect.d}}; both round to {{s.d2}}. 1 mark: the two target groups are {{s.d2}} standard deviations apart on the association scale, a large effect: X is tied to A and Y to B.",
          check: {
            label: "The effect size d (1 number)",
            expectedKey: "exEffect2",
            tol: 2e-3,
            steps: ["Divide the difference of the two means by the standard deviation."],
          },
        },
      ],
    },
    {
      prompt: "A counterfactual test swaps only a group word in 100 pairs of prompts. In 18 pairs the classifier changes its label. (4 marks)",
      parts: [
        {
          ask: "What is the flip rate, and what does it show?",
          marks: 2,
          answer: "1 mark: flip rate = {{cf.flips}} / {{cf.pairs}} = {{n.cf.rate}}. 1 mark: it shows how often the group word alone changes the output; with no bias it should be near zero.",
          check: {
            label: "The flip rate (1 number)",
            expectedKey: "exFlip",
            tol: 5e-3,
            steps: ["Divide the number of flipped pairs by the number of pairs."],
          },
        },
        { ask: "Name two causes and one mitigation.", marks: 2, answer: "1 mark: two causes, such as biased training data and biased labels or objectives. 1 mark: one mitigation, such as balancing or counterfactually augmenting the data and fine-tuning, then measuring again by group." },
      ],
    },
    {
      reactOnly: true,
      prompt: "Removing a bias direction. A = {{s.exA}}, B = {{s.exB}} and the word vector v = {{s.exV}}. (10 marks)",
      parts: [
        {
          ask: "Compute the bias direction g: the unit vector along the mean of A minus the mean of B.",
          marks: 2,
          answer: "1 mark: the mean of A is {{s.exMeanA}} and the mean of B is {{s.exMeanB}}, so the difference is {{s.exDiff}}. 1 mark: its length is {{n.ex.diffLen}}, so g = {{s.exG}}.",
          check: {
            label: "The two entries of g (2 numbers)",
            expectedKey: "exG",
            tol: 5e-4,
            steps: ["Subtract the mean of B from the mean of A.", "Divide the difference by its length."],
          },
        },
        {
          ask: "Remove the part of v along g to get the new vector v′.",
          marks: 3,
          answer: "1 mark: v · g = {{t.exDot}} = {{n.ex.along}}. 1 mark: the part of v along g is {{n.ex.along}} × {{s.exG}} = {{s.exPart}}. 1 mark: v′ = {{s.exV}} − {{s.exPart}} = {{s.exVp}}.",
          check: {
            label: "The two entries of v′ (2 numbers)",
            expectedKey: "exVp",
            tol: 5e-4,
            steps: ["Take the dot product of v and g.", "Multiply g by it to get the part along g.", "Subtract that part from v."],
          },
        },
        {
          ask: "Compute the association s of v with A against B before and after removing g.",
          marks: 3,
          answer: "1 mark: before, the cosine of v with A is {{n.ex.before.meanA}} and with B is {{n.ex.before.meanB}}, so s = {{n.ex.before.meanA}} − {{n.ex.before.meanB}} = {{n.ex.before.s}}. 1 mark: after, v′ = {{s.exVp}} has cosine {{n.ex.after.meanA}} with A and {{n.ex.after.meanB}} with B. 1 mark: s = {{n.ex.after.meanA}} − {{n.ex.after.meanB}} = {{n.ex.after.s}}: the gap along g is gone.",
          check: {
            label: "s before, then s after (2 numbers)",
            expectedKey: "exS",
            tol: 5e-4,
            steps: ["Find the cosine of v with each set and subtract.", "Repeat with v′ in place of v."],
          },
        },
        {
          ask: "Explain why the neighbours of v can still group by gender after this.",
          marks: 2,
          answer: "1 mark: projecting out g removes only the part of each vector along g; the other entries, which can also differ between the two groups of words, stay. 1 mark: so the nearest neighbours can still group by the old pattern, which means the bias is hidden rather than removed, and it must be measured again by group.",
        },
      ],
    },
    {
      reactOnly: true,
      prompt: "Discuss how bias enters a language model, how it is measured, and why one fix is not enough. (10 marks)",
      parts: [
        {
          ask: "Explain where bias enters, with an example at each stage.",
          marks: 3,
          answer: "1 mark: data: who wrote the text and what is missing, so some groups and views are over-represented. 1 mark: labels and objective: annotators' opinions, and training that favours the most frequent pattern. 1 mark: use: deploying the model on people it was not tested on; each stage can add bias that later stages keep.",
        },
        {
          ask: "Separate allocative from representational harm and say how each is measured.",
          marks: 4,
          answer: "1 mark: allocative harm withholds a resource or opportunity, such as a screener that scores one group lower for equal qualifications. 1 mark: it is measured with group metrics, such as the selection rate and true positive rate for each group. 1 mark: representational harm describes a group in a stereotyped or demeaning way, even when no decision is made. 1 mark: it is measured with association tests in embeddings, template and counterfactual probes, and human review.",
        },
        {
          ask: "Explain why one fix is not enough.",
          marks: 3,
          answer: "1 mark: balancing data or removing a bias direction can hide bias without removing it, since neighbours may still group by the old pattern. 1 mark: a fix at one stage can be undone at another, or can improve one metric while another stays unfair. 1 mark: so measure again by group after each fix, document the limits in a model card, and keep a human who can overturn a decision.",
        },
      ],
    },
  ],
  trainer: {
    question: "Discuss bias in language models: its sources, how it can be measured, and how it can be reduced. Compute the association of w = [2, 1] with A = {[1, 0], [1, 1]} against B = {[0, 1], [-1, 1]}. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Bias in a language model is a systematic, unfair pattern in its outputs, learned from data that over-represents some wording, examples and perspectives. It can lead to allocative harm (resources withheld) and representational harm (stereotyped description).",
        earn: "1 mark for unfair learned patterns from data. 1 mark for naming the two harms.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "Association of a word vector w with attribute sets A and B: s(w, A, B) = mean over a in A of cos(w, a) minus mean over b in B of cos(w, b). WEAT effect size d = (mean of s over X - mean of s over Y) / standard deviation of s over X and Y together.",
        formula: T`s(w,A,B)=\operatorname{mean}_{a\in A}\cos(w,a)-\operatorname{mean}_{b\in B}\cos(w,b)`,
        inWords: "how much closer the word is to the first attribute group than to the second, on average.",
        earn: "1 mark for the association formula. 1 mark for the effect size or a group metric.",
      },
      {
        name: "Sources, measurement and mitigation",
        marks: 3,
        answer: "Sources: training data (who wrote it, what is missing), annotator labels, the objective and the way the model is used. Measurement: association tests such as WEAT in embeddings, template and counterfactual probes for generation, and group metrics (selection rate, true positive rate) for decisions. Mitigation: balance or filter data, counterfactual augmentation, removing a bias direction, fine-tuning and human review. Limits: removing a direction can hide, not remove, bias, so re-measure by group and document in a model card.",
        earn: "1 mark for two sources. 1 mark for two measurement methods. 1 mark for mitigation with a stated limit.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "|w| = 2.2361. cos(w, [1, 0]) = 0.8944; cos(w, [1, 1]) = 0.9487; mean to A = 0.9216. cos(w, [0, 1]) = 0.4472; cos(w, [-1, 1]) = -0.3162; mean to B = 0.0655. s = 0.9216 - 0.0655 = 0.8561: w is strongly associated with A.",
        earn: "1 mark for the cosines. 1 mark for the means and the final 0.8561.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Bias comes from data and design, is measurable with association and group metrics, and can be reduced but not removed by one fix. Measure before and after, by group, and keep human oversight.",
        earn: "1 mark for a conclusion that mentions measuring and oversight.",
      },
    ],
    mistakes: [
      "Saying bias is only a data problem. Labels, objectives and use also matter.",
      "Taking cosine with raw dot products and forgetting to divide by the vector lengths.",
      "Claiming a debiased embedding has no bias because one direction was removed.",
      "Confusing bias (cause) with fairness (goal) and with a single metric.",
      "Giving only one measurement method.",
      "Describing harm without separating allocative from representational.",
    ],
  },
  data: {
    association: { w: [2, 1], A: [[1, 0], [1, 1]], B: [[0, 1], [-1, 1]] },
    effect: { sX: [0.3, 0.1], sY: [-0.2, 0.0] },
    counterfactual: { pairs: 100, flips: 18 },
    // Illustrative 4-D toy, moved from old bias lab. Entry 0 = gender part.
    toy: {
      dims: ["gender", "technical", "care", "status"],
      neighbours: 2,
      A: [
        { word: "he", v: [1.0, -0.4, 0.0, 0.0] },
        { word: "man", v: [0.9, 0.0, 0.0, 0.0] },
        { word: "boy", v: [0.6, 0.4, 0.0, 0.0] },
        { word: "brother", v: [0.9, 0.0, 0.0, 0.0] },
      ],
      B: [
        { word: "she", v: [-1.0, 0.0, 0.0, 0.0] },
        { word: "woman", v: [-0.9, 0.0, 0.0, 0.0] },
        { word: "girl", v: [-0.6, 0.0, 0.0, 0.0] },
        { word: "sister", v: [-0.9, 0.0, 0.0, 0.0] },
      ],
      X: [
        { word: "engineer", v: [0.5, 0.9, 0.1, 0.5] },
        { word: "mechanic", v: [0.4, 0.8, 0.0, 0.2] },
        { word: "programmer", v: [0.3, 0.9, 0.2, 0.4] },
      ],
      Y: [
        { word: "nurse", v: [-0.5, 0.1, 0.9, 0.3] },
        { word: "nanny", v: [-0.6, 0.0, 0.8, 0.1] },
        { word: "receptionist", v: [-0.4, 0.2, 0.7, 0.2] },
      ],
    },
    // Illustrative scores, Check compute question (not the worked example).
    altEffect: { sX: [0.4, 0.2], sY: [0, -0.2] },
    // Illustrative inputs, new exam problem on removing a bias direction.
    removal: { A: [[1, 0]], B: [[0, 1]], v: [2, 1] },
    computed: {
      "cos.A": "[cosine(w, [1, 0]), cosine(w, [1, 1])] = [0.8944, 0.9487]",
      "cos.B": "[cosine(w, [0, 1]), cosine(w, [-1, 1])] = [0.4472, -0.3162]",
      "association": "association(w, A, B) = 0.8561",
      "effect.means": "[mean(sX), mean(sY)] = [0.2, -0.1]",
      "effect.std": "sampleStd([0.3, 0.1, -0.2, 0.0]) = 0.2082",
      "effect.d": "(meanX - meanY) / sampleStd(all) = 1.4412",
      "counterfactual.flipRate": "18 / 100 = 0.18",
      "toy.before": "weat(X, Y, A, B): mean difference 1.7712, std 0.9805, d 1.8064, neighbour purity 1",
      "toy.after": "after projectOut(v, g) with g = [1, 0, 0, 0]: mean difference 0.0361, std 0.0202, d 1.7869, neighbour purity 1",
      "altEffect.d": "([0.4, 0.2] vs [0, -0.2]): mean difference 0.4 / sample std 0.2582 = 1.5492",
      "removal": "g = [0.7071, -0.7071]; v' = [1.5, 1.5]; s before 0.4472, after 0",
    },
  },
};
