// 8.2.3 Feature attribution. Focus topic: conceptual LIME and SHAP, hand-sized Shapley. No js/core function: plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u8-2-3",
  title: "Feature attribution",
  theory: [
    {
      label: "Give each word a score",
      points: [
        "Feature attribution scores every input word for one prediction.",
        "A review not bad gets P(positive) = 0.70, while a blank input gets 0.50.",
        "Attribution splits that 0.20 shift between not and bad.",
        "Positive scores push toward the predicted class, negative scores push away.",
      ],
      pitfalls: [
        { lead: "A score is not a cause.", text: "Attribution describes the model, not the world. A high score on a word means the model used it, even if it should not have." },
      ],
      figure: "The two-word review above a prediction bar going from 0.50 to 0.70; two coloured chips over the words show their shares, positive in one hue and negative in another.",
    },
    {
      label: "Occlusion: delete one word",
      points: [
        "Remove a word, re-run the model and record the drop.",
        "For not bad: with not removed the score is 0.15, so not scores 0.70 - 0.15 = 0.55.",
        "With bad removed it is 0.40, so bad scores 0.30.",
        "It is simple and model-agnostic, but each word is tested alone, so interactions are missed.",
      ],
      formula: T`\phi_i^{\text{occl}}=f(x)-f(x\setminus i)`,
      inWords: "the attribution of word i is how much the prediction falls when only that word is removed.",
      figure: "The sentence with one word greyed out at a time and a bar showing the new prediction beside each case.",
    },
    {
      label: "Gradients: how sensitive is the output",
      points: [
        "Gradient times input multiplies a word's input by the slope of the output with respect to it.",
        "A linear score has weights 2.0, -1.5 and 0 for great, boring and plot, and bias 0.2.",
        "Its contributions are 2.0, -1.5 and 0, so z = 0.7.",
        "Integrated gradients average the slope along a path from a baseline.",
      ],
      formula: T`\phi_i^{\text{grad}\times\text{input}}=x_i\,\dfrac{\partial f}{\partial x_i}`,
      inWords: "multiply each input value by the slope of the output with respect to it.",
      figure: "Three word chips with slope arrows; for the linear model the arrow lengths equal the weights, and the contributions add to the logit 0.7 - 0.2 = 0.5.",
    },
    {
      label: "LIME: a local surrogate",
      points: [
        "LIME explains one prediction by dropping random words and asking the model about each variant.",
        "It weights each sample by closeness to the original and fits a simple weighted linear model whose coefficients are the explanation.",
        "The weight is a kernel such as exp(-d²/σ²): with σ = 0.5, distances 0.25, 0.5 and 1 give 0.7788, 0.3679 and 0.0183.",
      ],
      formula: T`\pi_x(z)=\exp\!\Big(-\dfrac{d(x,z)^2}{\sigma^2}\Big),\qquad g=\arg\min_{g}\ \sum_z \pi_x(z)\,\big(f(z)-g(z)\big)^2`,
      inWords: "samples close to the original count more, and the simple model g is fitted to copy f near the original only.",
      pitfalls: [
        { lead: "LIME is local and random.", text: "It explains one prediction near the input, and different random samples give slightly different coefficients. Report the number of samples." },
      ],
      figure: "A cloud of perturbed sentences around the original, big dots near it and tiny dots far away; a straight line fits the big dots and its slopes label the words.",
    },
    {
      label: "Shapley values: fair shares",
      points: [
        "A Shapley value shares the total shift among the words as fairly as possible.",
        "It averages a word's marginal contribution over all orders in which words could be added.",
        "With v(none) = 0.50, v(not) = 0.40, v(bad) = 0.15 and v(not bad) = 0.70, not gets 0.225 and bad gets -0.025.",
        "Together they add to 0.20.",
      ],
      formula: T`\phi_i=\sum_{S\subseteq N\setminus\{i\}}\dfrac{|S|!\,(n-|S|-1)!}{n!}\,\big[v(S\cup\{i\})-v(S)\big]`,
      inWords: "average the gain from adding word i over every subset S of the other words, weighting by how many orders produce that subset.",
      pitfalls: [
        { lead: "Shapley counts all orders.", text: "For two words average over 2 orders, for n words over n! orders. Taking only one order gives a different, order-dependent number." },
      ],
      figure: "Two orderings of not and bad drawn as paths from 0.50 to 0.70, each step labelled with its gain; the average gain per word is written under each word.",
    },
    {
      label: "Leave-one-out does not add up",
      points: [
        "Occlusion gave not 0.55 and bad 0.30, which sum to 0.85, yet the whole shift is only 0.20.",
        "Shapley values sum exactly to v(all) - v(none) = 0.20.",
        "This efficiency property, plus symmetry and zero for a word with no effect, is why Shapley scores are preferred when interactions exist.",
      ],
      pitfalls: [
        { lead: "Occlusion scores need not add up.", text: "0.55 + 0.30 = 0.85 although the prediction moved by only 0.20. Shapley values do add up to the shift." },
      ],
      figure: "Two stacked bars: occlusion shares totalling 0.85 overshooting a 0.20 target line, Shapley shares totalling exactly 0.20.",
    },
    {
      label: "SHAP in practice",
      points: [
        "Exact Shapley values need $2^n$ model calls: 20 words need 1,048,576.",
        "SHAP (Lundberg and Lee 2017) uses approximations, such as a weighted regression like LIME, and masks tokens to mean absent.",
        "It gives one consistent framework with local scores that can be summed into a global picture.",
      ],
      figure: "A growing count of subsets 2, 4, 8 ... for 1, 2, 3 ... words, alongside a smaller set of sampled subsets used by SHAP.",
    },
    {
      label: "Choosing and trusting a method",
      points: [
        "Results depend on the baseline, meaning what absent is: a blank, a mask token or a padding token.",
        "Correlated words share credit unpredictably, LIME changes between runs, and scores live on tokens, not words.",
        "Check an attribution with a deletion test from the previous subject.",
      ],
      pitfalls: [
        { lead: "A baseline is a choice.", text: "What counts as absent changes every score. State the baseline: blank text, a mask token or the average input." },
      ],
      figure: "A checklist of baseline, correlated features, randomness and tokens, with a deletion-test box at the end.",
    },
  ],
  exam: [
    {
      prompt: "A model gives P(positive) = 0.30 for an empty input. With only word a it gives 0.60, with only word b 0.50, and with both 0.90. (10 marks)",
      parts: [
        { ask: "Compute the occlusion (leave-one-out) attribution of each word for the full text.", marks: 3, answer: "Occlusion for a = 0.90 - 0.50 = 0.40 (b alone remains). Occlusion for b = 0.90 - 0.60 = 0.30. They sum to 0.70." },
        { ask: "Compute the Shapley value of each word.", marks: 5, answer: "For a: orders (a, b) gives 0.60 - 0.30 = 0.30; (b, a) gives 0.90 - 0.50 = 0.40; average 0.35. For b: (b, a) gives 0.50 - 0.30 = 0.20; (a, b) gives 0.90 - 0.60 = 0.30; average 0.25. So $\\phi_a$ = 0.35 and $\\phi_b$ = 0.25." },
        { ask: "Check the efficiency property and compare with occlusion.", marks: 2, answer: "$\\phi_a$ + $\\phi_b$ = 0.60 = v(all) - v(none) = 0.90 - 0.30, so efficiency holds. The occlusion scores sum to 0.70, not 0.60, because they ignore the interaction between a and b." },
      ],
    },
    {
      prompt: "A sentiment model is linear in its logit: z = 2.0 (great) - 1.5 (boring) + 0.0 (plot) + b, with b = 0.2, and P(positive) = 1 / (1 + $e^{-z}$). The review contains all three words. (10 marks)",
      parts: [
        { ask: "Compute z and P(positive).", marks: 3, answer: "z = 2.0 - 1.5 + 0.0 + 0.2 = 0.7. P(positive) = 1 / (1 + $e^{-0.7}$) = 0.6682." },
        { ask: "Give the gradient times input contribution of each word to the logit.", marks: 3, answer: "For a linear score the contribution is the weight times the input, 1 for a present word: great +2.0, boring -1.5, plot 0.0. With the bias 0.2 they sum to 0.7." },
        { ask: "Remove great and find the occlusion attribution in probability.", marks: 4, answer: "Without great z = -1.5 + 0.0 + 0.2 = -1.3 and P = 1 / (1 + $e^{1.3}$) = 0.2142. Occlusion = 0.6682 - 0.2142 = 0.4540. great is the main reason for the positive prediction." },
      ],
    },
    {
      prompt: "Explain how LIME produces an explanation, and compute its sample weights. (5 marks)",
      parts: [
        { ask: "Describe the steps of LIME for one text.", marks: 3, answer: "Perturb the text by dropping random words; get the model's prediction for each perturbed text; weight each sample by its closeness to the original; fit a simple weighted linear model on which words are present; read its coefficients as the explanation, valid only near the original." },
        { ask: "Use the kernel $\\exp(-d^2 / \\sigma^2)$ with sigma = 0.5 to weight samples at distances 0.25, 0.5 and 1.", marks: 2, answer: "d = 0.25: exp(-0.0625 / 0.25) = 0.7788. d = 0.5: exp(-0.25 / 0.25) = 0.3679. d = 1: exp(-1 / 0.25) = 0.0183. Close samples count far more." },
      ],
    },
  ],
  trainer: {
    question: "Explain feature attribution methods for NLP: occlusion, gradient times input, LIME and SHAP. A model gives 0.30 for an empty input, 0.60 with only word a, 0.50 with only word b and 0.90 with both. Compute the Shapley value of each word. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Feature attribution assigns each input word a score showing how much it contributed to one prediction. It is a local, post-hoc explanation: it describes the model's behaviour for a single input, relative to a baseline of absent words.",
        earn: "1 mark for a score per word for one prediction. 1 mark for local and post-hoc, or the baseline idea.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "Occlusion: $\\phi_i$ = f(x) - f(x without i). Gradient times input: $\\phi_i$ = $x_i$ times the derivative of f with respect to $x_i$. Shapley: $\\phi_i$ = sum over subsets S of the other words of |S|!(n-|S|-1)!/n! times [v(S plus i) - v(S)].",
        formula: T`\phi_i^{\text{occl}}=f(x)-f(x\setminus i),\qquad \phi_i=\sum_{S\subseteq N\setminus\{i\}}\dfrac{|S|!\,(n-|S|-1)!}{n!}\big[v(S\cup\{i\})-v(S)\big]`,
        inWords: "occlusion deletes one word; Shapley averages a word's marginal gain over all subsets of the other words.",
        earn: "1 mark for occlusion or gradient times input. 1 mark for the Shapley formula or its average-over-orders form.",
      },
      {
        name: "Why, and how the methods differ",
        marks: 3,
        answer: "Occlusion is simple but tests words one at a time and misses interactions, so its scores need not add up. Gradient times input is cheap but depends on the local slope. LIME fits a weighted linear surrogate on random perturbations around one input, so it is local and a little random. SHAP builds on Shapley values, which are fair shares that sum to the whole shift (efficiency), at the cost of many model calls that SHAP approximates. All depend on the baseline and should be checked with a deletion test.",
        earn: "1 mark for a limit of occlusion or gradients. 1 mark for LIME's perturb, weight and fit idea. 1 mark for Shapley efficiency and its cost.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "$\\phi_a$ = 1/2 [(0.60 - 0.30) + (0.90 - 0.50)] = 0.35. $\\phi_b$ = 1/2 [(0.50 - 0.30) + (0.90 - 0.60)] = 0.25. Sum 0.60 = 0.90 - 0.30.",
        earn: "1 mark for each value; deduct if the efficiency check is missing.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Attribution methods rank words by their effect on one prediction. Shapley scores are the principled choice when words interact, and every method should be validated, not trusted blindly.",
        earn: "1 mark for a conclusion that mentions validation.",
      },
    ],
    mistakes: [
      "Averaging over only one order of adding words.",
      "Adding occlusion scores and expecting them to equal the prediction shift.",
      "Forgetting to subtract the baseline prediction v(none) when computing the shift.",
      "Describing LIME as global. It explains one prediction near the input.",
      "Treating an attribution as proof of cause in the real world.",
      "Leaving the baseline unstated.",
    ],
  },
  data: {
    reviewNotBad: { baseline: 0.5, notAlone: 0.4, badAlone: 0.15, both: 0.7 },
    shapleyTwo: { baseline: 0.3, aAlone: 0.6, bAlone: 0.5, both: 0.9 },
    linearLogit: { words: ["great", "boring", "plot"], weights: [2.0, -1.5, 0.0], bias: 0.2 },
    lime: { sigma: 0.5, distances: [0.25, 0.5, 1] },
    subsetCount: { words: 20 },
    computed: {
      "notBad.occlusion": "[both - badAlone, both - notAlone] = [0.55, 0.30] sum 0.85 (arithmetic)",
      "notBad.shapley": "$\\phi_{\\text{not}}$ = 0.5 * ((0.40 - 0.50) + (0.70 - 0.15)) = 0.225; $\\phi_{\\text{bad}}$ = 0.5 * ((0.15 - 0.50) + (0.70 - 0.40)) = -0.025",
      "notBad.shift": "both - baseline = 0.20",
      "shapleyTwo.occlusion": "[0.90 - 0.50, 0.90 - 0.60] = [0.40, 0.30]",
      "shapleyTwo.shapley": "$\\phi_a$ = 0.35, $\\phi_b$ = 0.25, sum 0.60",
      "linear.z": "2.0 - 1.5 + 0.0 + 0.2 = 0.7",
      "linear.probability": "1 / (1 + exp(-0.7)) = 0.6682",
      "linear.withoutGreat": "z = -1.3, P = 0.2142, occlusion = 0.4540",
      "lime.weights": "exp(-$d^2$ / 0.25) for d = 0.25, 0.5, 1 = [0.7788, 0.3679, 0.0183]",
      "subsets.count": "2 ** 20 = 1048576",
    },
  },
};
