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
      formula: T`\phi_i^{\text{occl}}=f(x)-f(x\ \text{without}\ i)`,
      inWords: "the attribution of word i is how much the prediction falls when only that word is removed.",
      symbols: [
        { sym: T`$\phi_i^{\text{occl}}$`, means: "the occlusion score of word i: the fall in the prediction when that word alone is removed" },
        { sym: T`$f(x)$`, means: "the model's score for the full text" },
        { sym: T`$x\ \text{without}\ i$`, means: "the text with word i removed" },
        { sym: T`$i$`, means: "one word of the text" },
      ],
      figure: "The sentence with one word greyed out at a time and a bar showing the new prediction beside each case.",
    },
    {
      label: "Gradients: how sensitive is the output",
      points: [
        "Gradient times input multiplies a word's input by the output's slope for it.",
        "A linear score has weights 2.0, -1.5 and 0 for great, boring and plot, and bias 0.2.",
        "Its contributions are 2.0, -1.5 and 0, so z = 2.0 - 1.5 + 0 + 0.2 = 0.7.",
        "Integrated gradients average the slope along a path from a baseline.",
      ],
      formula: T`\phi_i^{\text{grad}\times\text{input}}\\
=x_i\,\dfrac{\partial f}{\partial x_i}\\
f(x)=\sum_i w_i\,x_i+b\\
P=\dfrac{1}{1+e^{-f(x)}}`,
      inWords: "multiply each input value by the slope of the output with respect to it; for a linear score that slope is the word's weight, and a sigmoid turns the score into a probability.",
      symbols: [
        { sym: T`$\phi_i^{\text{grad}\times\text{input}}$`, means: "the gradient times input score of word i" },
        { sym: T`$x_i$`, means: "the input value of word i: 1 when the word is present, 0 when it is absent" },
        { sym: T`$f$`, means: "the model's output score" },
        { sym: T`$\dfrac{\partial f}{\partial x_i}$`, means: "the slope of the output with respect to input i: how fast the output moves as that input changes" },
        { sym: T`$w_i$`, means: "the weight of word i in a linear score: the slope of the score for that word" },
        { sym: T`$b$`, means: "the bias of the linear score: what it gives before any word is counted" },
        { sym: T`$P$`, means: "the probability of the positive class: the sigmoid of the score" },
        { sym: T`$e$`, means: "Euler's number, the base of the natural exponential" },
      ],
      figure: "Three word chips with slope arrows; for the linear model the arrow lengths equal the weights, and the contributions add to the logit 0.7 - 0.2 = 0.5.",
    },
    {
      label: "LIME: a local surrogate",
      points: [
        "LIME explains one prediction by dropping random words and asking the model about each variant.",
        "It weights each sample by closeness to the original and fits a simple weighted linear model whose coefficients are the explanation.",
        "The weight is a kernel such as exp(-d²/σ²): with σ = 0.5, distances 0.25, 0.5 and 1 give 0.7788, 0.3679 and 0.0183.",
      ],
      formula: T`\pi_x(z)=\exp\!\Big(-\dfrac{d(x,z)^2}{\sigma^2}\Big)\qquad
g=\arg\min_{g}\ \sum_z \pi_x(z)\,\big(f(z)-g(z)\big)^2`,
      inWords: "samples close to the original count more, and the simple model g is fitted to copy f near the original only.",
      symbols: [
        { sym: T`$\pi_x(z)$`, means: "the weight of sample z: large when z is close to the original text" },
        { sym: T`$x$`, means: "the original text being explained" },
        { sym: T`$z$`, means: "a perturbed copy of the text, with some words dropped" },
        { sym: T`$d(x,z)$`, means: "the distance between the original text and the perturbed copy" },
        { sym: T`$\sigma$`, means: "the kernel width: how quickly the weight falls as the distance grows" },
        { sym: T`$f(z)$`, means: "the model's score on sample z" },
        { sym: T`$g$`, means: "the simple surrogate model whose coefficients are the explanation" },
        { sym: T`$\exp$`, means: "the exponential function: e raised to the power shown in the brackets" },
        { sym: T`$\sum_z$`, means: "add up over every perturbed sample z" },
        { sym: T`$\arg\min$`, means: "the choice of g that makes the weighted squared error smallest" },
      ],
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
      formula: T`\phi_i=\sum_{S\subseteq N\ \text{without}\ i}\\
\dfrac{|S|!\,(n-|S|-1)!}{n!}\,\big[v(S\cup\{i\})-v(S)\big]`,
      inWords: "average the gain from adding word i over every subset S of the other words, weighting by how many orders produce that subset.",
      symbols: [
        { sym: T`$\phi_i$`, means: "the Shapley value of word i: its average gain over all orders of arrival" },
        { sym: T`$N$`, means: "the set of all n words of the text" },
        { sym: T`$n$`, means: "the number of words in the text" },
        { sym: T`$S$`, means: "a subset of the other words: the ones already present when word i arrives" },
        { sym: T`$\sum_{S\subseteq N\ \text{without}\ i}$`, means: "add up over every subset S of the other words, that is every subset not containing word i" },
        { sym: T`$v(S)$`, means: "the model's score when only the words in S are present" },
        { sym: T`$v(S\cup\{i\})$`, means: "the score once word i is added to S" },
        { sym: T`$\dfrac{|S|!\,(n-|S|-1)!}{n!}$`, means: "the share of orders in which exactly the words of S arrive before word i" },
      ],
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
    {
      label: "Attribution methods compared",
      reactOnly: true,
      points: [
        "Each method asks which words mattered, and each pays a different price to answer.",
        "Treat the table as a guide: the exact cost depends on the model and the text.",
      ],
      table: {
        caption: "Attribution methods compared",
        cols: ["Method", "Model calls", "Adds up to the shift", "Random", "Handles interaction"],
        rows: [
          ["Occlusion", "One run per word", "No: the scores can overshoot", "No", "No: each word is removed alone"],
          ["Gradient times input", "One forward and one backward pass", "Not in general", "No", "Only through the local slope"],
          ["LIME", "Many: one per random variant", "No: it fits a surrogate near one input", "Yes: variants differ between runs", "Only as far as the surrogate can express it"],
          ["Shapley", "Exact: one per subset of words; SHAP approximates", "Yes: this is efficiency", "No when exact; sampled versions vary", "Yes: credit for a pair is shared between its words"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Attribution scores each word for one prediction, against a baseline.",
        "Occlusion removes one word; its scores need not add up.",
        "Gradient times input uses the local slope.",
        "LIME fits a weighted surrogate on random variants near one input.",
        "Shapley averages over all orders and adds up to the shift.",
        "State the baseline, and check a method with a deletion test.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "A model gives P(positive) = 0.30 for an empty input. With only word a it gives 0.60, with only word b 0.50, and with both 0.90. (10 marks)",
      parts: [
        {
          ask: "Compute the occlusion (leave-one-out) attribution of each word for the full text.",
          marks: 3,
          answer: "1 mark: occlusion subtracts the score with one word removed from the score of the full text. 1 mark: for a, only b remains: {{n.two.both}} - {{n.two.solo.1}} = {{n.two.occ.0}}. 1 mark: for b, only a remains: {{n.two.both}} - {{n.two.solo.0}} = {{n.two.occ.1}}.",
          check: {
            label: "Occlusion of a and of b (2 numbers)",
            expectedKey: "exOcc",
            steps: ["Occlusion = the full-text value minus the value with that word removed.", "Removing a leaves b alone, and the other way round."],
          },
        },
        {
          ask: "Compute the Shapley value of each word.",
          marks: 5,
          answer: "1 mark: Shapley averages a word's gain over both orders of arrival. 1 mark: for a, order (a, b) gives {{n.two.solo.0}} - {{n.two.baseline}} = {{n.two.orders.0.steps.0.gain}}. 1 mark: for a, order (b, a) gives {{n.two.both}} - {{n.two.solo.1}} = {{n.two.orders.1.steps.1.gain}}, so the average is {{n.two.shap.0}}. 1 mark: for b, order (b, a) gives {{n.two.solo.1}} - {{n.two.baseline}} = {{n.two.orders.1.steps.0.gain}}, and order (a, b) gives {{n.two.both}} - {{n.two.solo.0}} = {{n.two.orders.0.steps.1.gain}}, so the average is {{n.two.shap.1}}. 1 mark: so $\\phi_a$ = {{n.two.shap.0}} and $\\phi_b$ = {{n.two.shap.1}}.",
          check: {
            label: "Shapley values of a and b (2 numbers)",
            expectedKey: "exShap",
            steps: ["List both orders of arrival; each word's gain is the value after it arrives minus the value before.", "Average each word's two gains."],
          },
        },
        {
          ask: "Check the efficiency property and compare with occlusion.",
          marks: 2,
          answer: "1 mark: $\\phi_a$ + $\\phi_b$ = {{n.two.phiSum}} = v(all) - v(none) = {{n.two.both}} - {{n.two.baseline}}, so efficiency holds. 1 mark: the occlusion scores sum to {{n.two.occSum}}, not {{n.two.phiSum}}, because they ignore the interaction between a and b.",
          check: {
            label: "Sum of the Shapley values, then sum of the occlusion scores (2 numbers)",
            expectedKey: "exSums",
          },
        },
      ],
    },
    {
      prompt: "A sentiment model is linear in its logit: z = 2.0 (great) - 1.5 (boring) + 0.0 (plot) + b, with b = 0.2, and P(positive) = 1 / (1 + $e^{-z}$). The review contains all three words. (10 marks)",
      parts: [
        {
          ask: "Compute z and P(positive).",
          marks: 3,
          answer: "1 mark: z adds the weights of the present words and the bias. 1 mark: z = {{t.lin.sum}} = {{n.lin.z}}. 1 mark: P(positive) = 1 / (1 + $e^{-z}$) = {{n.lin.p}}.",
          check: {
            label: "z and P(positive) (2 numbers)",
            expectedKey: "exLin",
            steps: ["Add the weights of the present words and the bias.", "Apply the sigmoid."],
          },
        },
        {
          ask: "Give the gradient times input contribution of each word to the logit.",
          marks: 3,
          answer: "1 mark: for a linear score the contribution is the weight times the input. 1 mark: a present word has input 1, so {{lin.words.0}} contributes {{n.lin.weights.0}}, {{lin.words.1}} contributes {{n.lin.weights.1}} and {{lin.words.2}} contributes {{n.lin.weights.2}}. 1 mark: with the bias {{n.lin.bias}} they sum to {{n.lin.z}}.",
        },
        {
          ask: "Remove great and find the occlusion attribution in probability.",
          marks: 4,
          answer: "1 mark: without {{lin.words.0}}, z = {{t.lin.without}} = {{n.lin.zWithout}}. 1 mark: P = 1 / (1 + $e^{-z}$) = {{n.lin.pWithout}}. 1 mark: occlusion = {{n.lin.p}} - {{n.lin.pWithout}} = {{n.lin.occl}}. 1 mark: {{lin.words.0}} has the largest weight and removing it moves the prediction most, so it is the main reason for the positive prediction.",
          check: {
            label: "P without great, then the occlusion attribution (2 numbers)",
            expectedKey: "exWithout",
            steps: ["Drop the weight of great from z and apply the sigmoid.", "Subtract the new probability from the full-text probability."],
          },
        },
      ],
    },
    {
      prompt: "Explain how LIME produces an explanation, and compute its sample weights. (5 marks)",
      parts: [
        {
          ask: "Describe the steps of LIME for one text.",
          marks: 3,
          answer: "1 mark: perturb the text by dropping random words, and get the model's prediction for each perturbed text. 1 mark: weight each sample by its closeness to the original, and fit a simple weighted linear model on which words are present. 1 mark: read its coefficients as the explanation, valid only near the original.",
        },
        {
          ask: "Use the kernel $\\exp(-d^2 / \\sigma^2)$ with sigma = 0.5 to weight samples at distances 0.25, 0.5 and 1.",
          marks: 2,
          answer: "1 mark: with $\\sigma^2$ = {{n.lime.sigma2}}, d = {{n.lime.distances.0}} gives exp(-{{n.lime.sq.0}} / {{n.lime.sigma2}}) = {{n.lime.weights.0}}, d = {{n.lime.distances.1}} gives exp(-{{n.lime.sq.1}} / {{n.lime.sigma2}}) = {{n.lime.weights.1}}, and d = {{n.lime.distances.2}} gives exp(-{{n.lime.sq.2}} / {{n.lime.sigma2}}) = {{n.lime.weights.2}}. 1 mark: close samples count far more.",
          check: {
            label: "The three sample weights (3 numbers)",
            expectedKey: "exLime",
            steps: ["Square the distance, divide by sigma squared, negate and exponentiate."],
          },
        },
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
        formula: T`\phi_i^{\text{occl}}=f(x)-f(x\ \text{without}\ i),\qquad \phi_i=\sum_{S\subseteq N\ \text{without}\ \{i\}}\dfrac{|S|!\,(n-|S|-1)!}{n!}\big[v(S\cup\{i\})-v(S)\big]`,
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
  // new fields, old site ignores. {{numbers}} filled by app/src/subjects/u8-2-3.js.
  intuition: {
    text: "Everything starts from four model scores. Move the score for {{words.0}} alone, for {{words.1}} alone and for both words, then compare two ways to share the shift of {{n.nb.shift}}. Occlusion removes one word at a time, and its two scores add up to {{n.nb.occSum}}. Shapley averages over both orders of arrival, and its two scores add up to {{n.nb.phiSum}}, the shift, whatever scores you pick.",
    figure: "Three sliders for the score with only the first word, only the second word and both words; the score with neither word is fixed and printed. Beneath them two bar groups, occlusion and Shapley, each with one bar per word, a sum bar and a shift bar joined by a bracket labelled gap. Signs are printed with plus and minus, and a negative score carries the word negative. A printed note says the scores are illustrative. A polite live line repeats the three scores and both sums.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model scores the review “{{words.0}} {{words.1}}” as positive with v = {{n.nb.baseline}} when neither word is present, {{n.nb.solo.0}} with only “{{words.0}}”, {{n.nb.solo.1}} with only “{{words.1}}” and {{n.nb.both}} with both. Find the shift, the occlusion scores and the two Shapley values, and say which method adds up to the shift. Further parts follow: gradient times input, and LIME weights.`,
    steps: [
      {
        label: "Score the four inputs",
        calc: T`review: {{words.0}} {{words.1}}
neither word: v = {{n.nb.baseline}}
only {{words.0}}: v = {{n.nb.solo.0}}
only {{words.1}}: v = {{n.nb.solo.1}}
both words: v = {{n.nb.both}}`,
        why: "The model is run once for each input. For two words these four scores are all that attribution needs.",
      },
      {
        label: "Find the shift to share",
        formula: T`\text{shift}=v(N)-v(\varnothing)`,
        inWords: "the score with every word present minus the score with none: the change that attribution must share out.",
        calc: T`shift = {{n.nb.both}} - {{n.nb.baseline}} = {{n.nb.shift}}`,
        why: "Whatever method is used, the credit handed to the words should account for this change.",
      },
      {
        label: "Occlusion: remove one word at a time",
        formula: T`\phi_i^{\text{occl} }=f(x)-f(x\ \text{without}\ i)`,
        inWords: "the score with both words, $f(x)=v(N)$, minus the score once word $i$ is taken out.",
        calc: T`{{words.0}}: {{n.nb.both}} - {{n.nb.solo.1}} = {{n.nb.occ.0}}
{{words.1}}: {{n.nb.both}} - {{n.nb.solo.0}} = {{n.nb.occ.1}}`,
        why: "Taking out {{words.0}} leaves {{words.1}} alone, with score {{n.nb.solo.1}}. Each word is tested once, with the other word already present.",
      },
      {
        label: "Do the occlusion scores add up to the shift?",
        formula: T`\sum_i\phi_i^{\text{occl} }\ \text{against}\ v(N)-v(\varnothing)`,
        inWords: "add the occlusion scores of all the words and compare the total with the shift.",
        calc: T`{{t.nb.occAdd}} = {{n.nb.occSum}}
shift = {{n.nb.shift}}`,
        why: "They overshoot. Occlusion tests each word alone, so it misses how the two words interact.",
      },
      {
        label: "Shapley: add the words in the first order",
        formula: T`v(S\cup\{i\})-v(S)`,
        inWords: "a word's gain is the score after it joins the words already present minus the score before; the first word joins none.",
        calc: T`{{words.0}} arrives: {{n.nb.orders.0.steps.0.after}} - {{n.nb.orders.0.steps.0.before}} = {{n.nb.orders.0.steps.0.gain}}
{{words.1}} arrives: {{n.nb.orders.0.steps.1.after}} - {{n.nb.orders.0.steps.1.before}} = {{n.nb.orders.0.steps.1.gain}}`,
        why: "The first word starts from the score with neither word; the second starts from the score with the first alone.",
      },
      {
        label: "Shapley: add the words in the second order",
        formula: T`v(S\cup\{i\})-v(S)`,
        inWords: "the same gain again, now with the other word arriving first.",
        calc: T`{{words.1}} arrives: {{n.nb.orders.1.steps.0.after}} - {{n.nb.orders.1.steps.0.before}} = {{n.nb.orders.1.steps.0.gain}}
{{words.0}} arrives: {{n.nb.orders.1.steps.1.after}} - {{n.nb.orders.1.steps.1.before}} = {{n.nb.orders.1.steps.1.gain}}`,
        why: "The same word can gain a different amount when it arrives first than when it arrives second.",
      },
      {
        label: "Average each word's gains over the orders",
        formula: T`\phi_i=\dfrac{1}{2}\sum_{\text{orders} }\big[v(S\cup\{i\})-v(S)\big]`,
        inWords: "add the gains of word i over the two orders and divide by the number of orders.",
        calc: T`{{words.0}}: ({{t.nb.gain.0}}) / {{nb.orderCount}} = {{n.nb.shap.0}}
{{words.1}}: ({{t.nb.gain.1}}) / {{nb.orderCount}} = {{n.nb.shap.1}}`,
        why: "The average over every order is the Shapley value. A negative value means the word pushes against the prediction on average.",
      },
      {
        label: "Check that the Shapley values add up",
        formula: T`\sum_i\phi_i=v(N)-v(\varnothing)`,
        inWords: "the Shapley values of all the words add up to the shift.",
        calc: T`{{t.nb.phiAdd}} = {{n.nb.phiSum}}
shift = {{n.nb.shift}}`,
        why: "The sum matches the shift exactly. This is the efficiency property that occlusion lacks.",
      },
      {
        ask: T`Part 2: {{t.lin.names}} have weights {{t.lin.ws}}, bias {{n.lin.bias}}, all present. Find the contributions, the score and P(positive).`,
        label: "Gradient times input on a linear score",
        formula: T`\phi_i^{\text{grad}\times\text{input} }=x_i\,w_i\qquad f(x)=\sum_i w_i\,x_i+b\qquad P=\dfrac{1}{1+e^{-f(x)} }`,
        inWords: "a word's contribution is its weight times its input; the score adds the contributions and the bias, and a sigmoid turns it into a probability.",
        calc: T`each word is present, so $x_i$ = 1
contributions: {{lin.words.0}} {{n.lin.weights.0}}, {{lin.words.1}} {{n.lin.weights.1}}, {{lin.words.2}} {{n.lin.weights.2}}
$f(x)$ = {{t.lin.sum}} = {{n.lin.z}}
$e^{-f(x)}$ = {{f.lin.expNeg}}
$P$ = 1 / (1 + {{f.lin.expNeg}}) = 1 / {{f.lin.denom}} = {{n.lin.p}}`,
        why: "For a linear score the slope with respect to a word is its weight, so a word with weight 0 contributes nothing.",
      },
      {
        ask: T`Part 3: with kernel width $\sigma$ = {{lime.sigma}}, find the LIME weight of samples at distances {{t.lime.d}} from the original text.`,
        label: "LIME: weight each sample by its distance",
        formula: T`\pi_x(z)=\exp\!\Big(-\dfrac{d(x,z)^2}{\sigma^2}\Big)`,
        inWords: "the weight falls with the squared distance from the original text, scaled by the squared kernel width.",
        calc: T`$\sigma$ = {{n.lime.sigma}}, so $\sigma^2$ = {{n.lime.sigma2}}
$d$ = {{n.lime.distances.0}}: exp(-{{n.lime.sq.0}} / {{n.lime.sigma2}}) = {{n.lime.weights.0}}
$d$ = {{n.lime.distances.1}}: exp(-{{n.lime.sq.1}} / {{n.lime.sigma2}}) = {{n.lime.weights.1}}
$d$ = {{n.lime.distances.2}}: exp(-{{n.lime.sq.2}} / {{n.lime.sigma2}}) = {{n.lime.weights.2}}`,
        why: "Samples close to the original text count far more than distant ones when the simple model is fitted.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The model scores four inputs: {{n.nb.baseline}} with neither word, {{n.nb.solo.0}} with only {{words.0}}, {{n.nb.solo.1}} with only {{words.1}} and {{n.nb.both}} with both." },
      { caption: "Add {{words.0}} first and then {{words.1}}: the gains are {{n.nb.orders.0.steps.0.gain}} and {{n.nb.orders.0.steps.1.gain}}." },
      { caption: "Add {{words.1}} first and then {{words.0}}: the gains are {{n.nb.orders.1.steps.0.gain}} and {{n.nb.orders.1.steps.1.gain}}." },
      { caption: "Add each word's gains from the two orders: {{words.0}} gets {{n.nb.gainSum.0}} and {{words.1}} gets {{n.nb.gainSum.1}}." },
      { caption: "Divide by the {{nb.orderCount}} orders: the Shapley values are {{n.nb.shap.0}} for {{words.0}} and {{n.nb.shap.1}} for {{words.1}}." },
      { caption: "The Shapley values add up to {{n.nb.phiSum}}, which is exactly the shift {{n.nb.both}} - {{n.nb.baseline}} = {{n.nb.shift}}." },
      { caption: "Occlusion on the same review gives {{n.nb.occ.0}} and {{n.nb.occ.1}}, which add up to {{n.nb.occSum}} and miss the shift of {{n.nb.shift}}." },
    ],
  },
  check: [
    {
      q: "Occlusion gives {{words.0}} a score of {{n.nb.occ.0}} and {{words.1}} a score of {{n.nb.occ.1}}, which add up to {{n.nb.occSum}}, yet the prediction moved by only {{n.nb.shift}}. What does that show?",
      options: [
        "The model has made an error, because attribution scores must always add up to the shift.",
        "Every score has been counted twice, so each one should be halved before it is used.",
        "The shift has been measured wrongly, since it should equal the sum of the occlusion scores.",
        "Nothing is wrong: occlusion tests each word alone, so the scores can overshoot.",
      ],
      answer: 3,
      why: [
        "Not correct: no rule makes occlusion scores add up. Shapley values do add up to the shift, {{n.nb.phiSum}}, but occlusion makes no such promise.",
        "Not correct: no word is counted twice; each score comes from its own run with one word removed. The overshoot, {{n.nb.occSum}} against {{n.nb.shift}}, comes from interaction.",
        "Not correct: two model runs fix the shift, {{n.nb.both}} with both words and {{n.nb.baseline}} with neither, so it is {{n.nb.shift}} whichever method shares it.",
        "Correct: removing {{words.0}} leaves {{n.nb.solo.1}} and removing {{words.1}} leaves {{n.nb.solo.0}}, so the scores are {{n.nb.occ.0}} and {{n.nb.occ.1}}. Their sum, {{n.nb.occSum}}, overshoots the shift of {{n.nb.shift}}.",
      ],
    },
    {
      q: "A model scores a text of two words, a and b. The scores of the four inputs are listed below. What is the Shapley value of word a?",
      compute: true,
      options: [
        "Average a's gain over both orders in which the words can arrive",
        "Remove a from the full text and take the drop, which leaves b alone",
        "Take a's gain when a arrives first, and ignore the other order",
        "Give a the whole shift between no words and both words",
      ],
      answer: 0,
      why: [
        "Correct: a gains {{n.alt.orders.0.steps.0.gain}} when it arrives first and {{n.alt.orders.1.steps.1.gain}} when it arrives second. The average, ({{n.alt.orders.0.steps.0.gain}} + {{n.alt.orders.1.steps.1.gain}}) / 2, is {{f.alt.phiA}}.",
        "Not correct: {{f.alt.occA}} is the occlusion of a, {{n.alt.both}} - {{n.alt.bAlone}}. It tests a once, with b already present, and does not average over orders.",
        "Not correct: {{f.alt.oneOrder}} is a's gain in one order only, {{n.alt.aAlone}} - {{n.alt.baseline}}. The other order gives a different gain, so both must be averaged.",
        "Not correct: {{f.alt.shift}} is the whole shift, {{n.alt.both}} - {{n.alt.baseline}}. It must be shared between a and b, and b earns {{f.alt.phiB}} of it.",
      ],
    },
    {
      q: "How does LIME explain one prediction?",
      options: [
        "It trains one linear model on the whole training set and reads that model's weights.",
        "It tries every subset of words and averages each word's gain over all of them.",
        "It fits a simple weighted model to random variants, valid only near the input.",
        "It deletes the single word with the largest weight and reports the drop in the score.",
      ],
      answer: 2,
      why: [
        "Not correct: LIME is local. A model trained on all the data describes the whole task, not why one text got its score.",
        "Not correct: averaging over every subset is Shapley, which is exact but needs many model calls. LIME samples variants instead.",
        "Correct: LIME weights each variant by its closeness to the original. A variant at distance {{n.lime.distances.0}} gets weight {{n.lime.weights.0}}, and one at distance {{n.lime.distances.2}} only {{n.lime.weights.2}}.",
        "Not correct: deleting one word and reading the drop is occlusion. LIME fits a surrogate over many random variants.",
      ],
    },
    {
      q: "Two teams explain the same review. One treats a blank input as absent, the other a mask token, and their attribution scores differ. What is the most likely reason?",
      options: [
        "Attribution scores are random draws, so any two runs differ and the difference carries no meaning.",
        "What counts as absent is a choice, and the scores are measured against that choice.",
        "One of the two methods must be wrong, so the larger scores are the ones to keep.",
        "The review changed between the two runs, because attribution edits the input text.",
      ],
      answer: 1,
      why: [
        "Not correct: the difference is not noise. With one baseline, occlusion and Shapley give the same numbers on every run, such as {{n.nb.shap.0}} for {{words.0}}; only a sampling method such as LIME varies.",
        "Correct: scores are shares of the shift from the baseline. Here that is {{n.nb.both}} - {{n.nb.baseline}} = {{n.nb.shift}}, and a different absent input changes it. State the baseline.",
        "Not correct: neither need be wrong; each answers a different question about what absent means. Keeping the larger scores has no justification.",
        "Not correct: attribution reads the input and never edits it. The text is the same in both runs; only the baseline differs.",
      ],
    },
    {
      q: "In the review {{words.0}} {{words.1}}, the Shapley value of {{words.1}} is {{n.nb.shap.1}}. What does the negative sign mean?",
      options: [
        "The word is left out of the sum, so only the positive values add up to the shift.",
        "The score is invalid, because an attribution value can never be below zero.",
        "The word has no effect, because a negative value is the same as a zero value.",
        "On average, adding the word lowers the score: it pushes against the prediction.",
      ],
      answer: 3,
      why: [
        "Not correct: every value is kept. {{t.nb.phiAdd}} = {{n.nb.phiSum}}, the shift; dropping the negative value would break the sum.",
        "Not correct: attribution values can be negative, and the sign says which way the word pushes. {{words.1}} pushes against the predicted class.",
        "Not correct: a word with no effect scores exactly zero. {{n.nb.shap.1}} is small but it is not zero, and it carries a direction.",
        "Correct: {{words.1}} adds {{n.nb.orders.0.steps.1.gain}} after {{words.0}} but {{n.nb.orders.1.steps.0.gain}} when it comes first, so its average over both orders is {{n.nb.shap.1}}.",
      ],
    },
  ],
  data: {
    // illustrative scores for the worked review and the exam pair. words names the two players.
    reviewNotBad: { words: ["not", "bad"], baseline: 0.5, notAlone: 0.4, badAlone: 0.15, both: 0.7 },
    shapleyTwo: { words: ["a", "b"], baseline: 0.3, aAlone: 0.6, bAlone: 0.5, both: 0.9 },
    linearLogit: { words: ["great", "boring", "plot"], weights: [2.0, -1.5, 0.0], bias: 0.2 },
    lime: { sigma: 0.5, distances: [0.25, 0.5, 1] },
    subsetCount: { words: 20 },
    // illustrative Check compute input. Authored, not a worked example.
    alt: { baseline: 0.2, aAlone: 0.5, bAlone: 0.4, both: 0.9 },
    // illustrative slider range for the Intuition scores
    sliders: { min: 0, max: 1, step: 0.05 },
    // year quoted in prose. Pinned by guard test.
    cites: { lundbergLee: 2017 },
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
      "alt.shapley": "$\\phi_a$ = 0.5 * ((0.50 - 0.20) + (0.90 - 0.40)) = 0.40; occlusion 0.90 - 0.40 = 0.50; one order 0.30; whole shift 0.70",
    },
  },
};
