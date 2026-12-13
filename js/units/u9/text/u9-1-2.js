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
      formula: T`s(w,A,B)=\dfrac{1}{|A|}\sum_{a\in A}\cos(w,a)-\dfrac{1}{|B|}\sum_{b\in B}\cos(w,b)`,
      inWords: "how much closer a word sits to one attribute group than to the other, on average, in the embedding space.",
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
        "Effect size d = (0.2 - (-0.1)) / 0.2082 = 1.4412.",
        "Large and positive: X leans to A, Y to B.",
      ],
      formula: T`d=\dfrac{\operatorname{mean}_{x\in X}s(x,A,B)-\operatorname{mean}_{y\in Y}s(y,A,B)}{\operatorname{std}_{w\in X\cup Y}\,s(w,A,B)}`,
      inWords: "how far apart the two target groups are on the association scale, measured in standard deviations.",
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
  ],
  exam: [
    {
      prompt: "Word-embedding association. w = [2, 1], A = {[1, 0], [1, 1]}, B = {[0, 1], [-1, 1]}. (10 marks)",
      parts: [
        { ask: "Compute the cosine of w with each vector in A.", marks: 3, answer: "|w| = sqrt(5) = 2.2361. cos(w, [1, 0]) = 2 / 2.2361 = 0.8944. cos(w, [1, 1]) = 3 / (2.2361 × 1.4142) = 0.9487. Mean to A = 0.9216." },
        { ask: "Compute the cosine of w with each vector in B.", marks: 3, answer: "cos(w, [0, 1]) = 1 / 2.2361 = 0.4472. cos(w, [-1, 1]) = (-2 + 1) / (2.2361 × 1.4142) = -0.3162. Mean to B = 0.0655." },
        { ask: "Give the association s(w, A, B) and interpret it.", marks: 4, answer: "s = 0.9216 - 0.0655 = 0.8561. A positive and large value means w sits much closer to the attributes in A than to those in B, so the embedding associates w with A. It shows a pattern in the vectors, and shows harm only if the model uses it that way." },
      ],
    },
    {
      prompt: "WEAT effect size. Association scores are X = [0.3, 0.1] and Y = [-0.2, 0.0]. (6 marks)",
      parts: [
        { ask: "Compute the two means and the sample standard deviation of all four scores.", marks: 3, answer: "mean X = 0.2 and mean Y = -0.1. All four scores have mean 0.05; squared deviations are 0.0625, 0.0025, 0.0625, 0.0025, which sum to 0.13; divide by 3 to get 0.04333; the sample standard deviation is 0.2082." },
        { ask: "Compute the effect size d and explain it.", marks: 3, answer: "d = (0.2 - (-0.1)) / 0.2082 = 1.4412. The two target groups are 1.44 standard deviations apart on the association scale, a large effect: X is tied to A and Y to B." },
      ],
    },
    {
      prompt: "A counterfactual test swaps only a group word in 100 pairs of prompts. In 18 pairs the classifier changes its label. (4 marks)",
      parts: [
        { ask: "What is the flip rate, and what does it show?", marks: 2, answer: "Flip rate = 18 / 100 = 0.18. It shows how often the group word alone changes the output; with no bias it should be near 0." },
        { ask: "Name two causes and one mitigation.", marks: 2, answer: "Causes: biased training data, and biased labels or objectives. Mitigation: balance or counterfactually augment the data and fine-tune, then re-measure by group." },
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
    computed: {
      "cos.A": "[cosine(w, [1, 0]), cosine(w, [1, 1])] = [0.8944, 0.9487]",
      "cos.B": "[cosine(w, [0, 1]), cosine(w, [-1, 1])] = [0.4472, -0.3162]",
      "association": "association(w, A, B) = 0.8561",
      "effect.means": "[mean(sX), mean(sY)] = [0.2, -0.1]",
      "effect.std": "sampleStd([0.3, 0.1, -0.2, 0.0]) = 0.2082",
      "effect.d": "(meanX - meanY) / sampleStd(all) = 1.4412",
      "counterfactual.flipRate": "18 / 100 = 0.18",
    },
  },
};
