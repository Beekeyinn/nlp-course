// 4.2.2 Scaled dot-product attention. Plain data, no DOM. Numbers in text are listed in data.computed.
// Hand-rounded and exact outputs are both shown on purpose (DECISIONS.md D1).
const T = String.raw;

export const subject = {
  id: "u4-2-2",
  title: "Scaled dot-product attention",
  theory: [
    {
      label: "Five steps",
      points: [
        "Project, compare, scale, normalise, aggregate.",
        "Scores are dot products of every query with every key, divided by $\\sqrt{d_k}$.",
        "A row-wise softmax turns each row of scores into shares, and the shares blend the values.",
      ],
      formula: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})
=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V}`,
      inWords: "score every query against every key, shrink by $\\sqrt{d_k}$, block forbidden pairs with M, turn each row into shares that add up to 1, then blend the value rows with those shares.",
      symbols: [
        { sym: "$\\mathrm{Attention}$", means: "the whole attention operation, giving one output row per query" },
        { sym: "$\\q{Q}$", means: "queries, one row per token" },
        { sym: "$\\k{K}$", means: "keys, one row per token" },
        { sym: "$\\v{V}$", means: "values, one row per token" },
        { sym: "$\\mathrm{softmax}$", means: "turns each row of scores into shares that add up to 1" },
        { sym: "$^{\\top}$", means: "transpose: swap rows and columns" },
        { sym: "$d_k$", means: "width of each key vector" },
        { sym: "$\\sqrt{d_k}$", means: "scale factor that keeps scores from growing with width" },
        { sym: "$\\mask{M}$", means: "mask added to scores: 0 for allowed pairs, a huge negative number for blocked ones" },
      ],
      pitfalls: [
        {
          lead: "Another common notation",
          text: "Some texts put tokens in columns and fold $1/\\sqrt{D}$ into the weights. This site uses rows and an explicit $\\sqrt{d_k}$.",
        },
      ],
      figure: "Five labelled boxes in a row (Project, Compare, Scale+mask, Normalise, Aggregate) with a packet carrying the matrix shapes; Q blue, K orange, V green, weights purple.",
    },
    {
      label: "Worked example: scores and weights",
      points: [
        "Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]], $d_k$ = 2.",
        "Scores QKᵀ = [2,1]. Divide by √2 = 1.4142: [1.4142,0.7071].",
        "Softmax gives the weights [0.6698,0.3302].",
      ],
      formula: T`\attn{a}_1=\dfrac{e^{1.4142}}{e^{1.4142}+e^{0.7071}}=0.6698,\qquad \attn{a}_2=0.3302`,
      inWords: "the larger score takes the larger share, and the two shares add up to 1.",
      symbols: [
        { sym: "$\\attn{a}_1, \\attn{a}_2$", means: "attention weights on the first and second token" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$s_i, s_j$", means: "score of key i or key j: the query dotted with that key" },
        { sym: "$\\k{k}_j$", means: "key vector j, one row of $\\k{K}$" },
      ],
      pitfalls: [
        {
          lead: "The rows of K are the keys.",
          text: "Scores are QKᵀ. With K = [[1,0],[0,1]] the first key is [1,0]. Using K without the transpose mixes up the keys when K is not symmetric.",
        },
        {
          lead: "Softmax runs over keys.",
          text: "Each query row of weights adds up to 1. Weights that add to something else mean softmax was taken down a column or skipped.",
        },
      ],
      figure: "The two scores as bars; after scaling the bars shrink; the softmax turns them into two purple shares 0.6698 and 0.3302 that fill one bar of length 1.",
    },
    {
      label: "Worked example: the output",
      points: [
        "Output = 0.6698·[3,2] + 0.3302·[1,4] = [2.3396,2.6604] when the weights are rounded to 4 decimals first, as a student does by hand.",
        "Exact arithmetic gives [2.3395,2.6605].",
        "Both are right to within 0.001.",
      ],
      formula: T`z=\attn{a}_1\,\v{v}_1+\attn{a}_2\,\v{v}_2`,
      inWords: "multiply each value row by its weight and add the rows.",
      symbols: [
        { sym: "$z$", means: "output vector of the attention step" },
        { sym: "$\\attn{a}_1, \\attn{a}_2$", means: "attention weights on the first and second token" },
        { sym: "$\\v{v}_1, \\v{v}_2$", means: "value vectors of the first and second token" },
        { sym: "$\\v{v}_j$", means: "value vector of token j, one row of $\\v{V}$" },
        { sym: "$\\sum_j$", means: "add up over the tokens j" },
      ],
      pitfalls: [
        {
          lead: "Round the weights to 4 decimals, not 2.",
          text: "Weights of 0.67 and 0.33 give an output of [2.34,2.66] instead of [2.3395,2.6605]: the last digits differ, and an answer asked to 4 decimals loses marks. An exam answer asked to 4 decimals should match them. Keep 4 decimals, then multiply by V.",
        },
        {
          lead: "Hand value and exact value differ in the last digit",
          text: "The hand value [2.3396,2.6604] comes from rounding the weights before multiplying by V; exact arithmetic gives [2.3395,2.6605]. Show your method and give the hand value; either is within 0.001.",
        },
      ],
      figure: "Two green value rows scaled by purple weights and summed; the hand-rounded result and the exact result shown side by side, differing in the last digit.",
    },
    {
      label: "Why divide by √dₖ",
      points: [
        "If the entries of q and k are independent with mean 0 and variance 1, then q·k has variance $d_k$.",
        "For $d_k$ = 64 the scores have a standard deviation of 8, so one score often towers over the others.",
        "Dividing by $\\sqrt{d_k}$ brings the variance back to 1.",
      ],
      formula: T`\operatorname{Var}(\q{q}\cdot\k{k})
=\sum_{i=1}^{d_k}\operatorname{Var}(q_ik_i)
=d_k
\Rightarrow\operatorname{Var}\!\left(\dfrac{\q{q}\cdot\k{k}}{\sqrt{d_k}}\right)=1`,
      inWords: "adding $d_k$ independent unit-variance terms gives variance $d_k$; dividing by $\\sqrt{d_k}$ gives variance 1 again.",
      symbols: [
        { sym: "$\\operatorname{Var}$", means: "variance: how spread out a quantity is" },
        { sym: "$\\q{q}, \\k{k}$", means: "query and key vectors" },
        { sym: "$\\cdot$", means: "dot product: multiply entry by entry, then add" },
        { sym: "$\\sum_{i=1}^{d_k}$", means: "add up over entries i from 1 to $d_k$" },
        { sym: "$q_i, k_i$", means: "entry i of the query and of the key" },
        { sym: "$d_k$", means: "width of each query and key vector" },
        { sym: "$\\Rightarrow$", means: "which leads to" },
        { sym: "$\\sqrt{d_k}$", means: "the scale factor we divide by" },
      ],
      figure: "Two histograms of scores for $d_k$ = 64 from the same random draws: wide (spread 8) before scaling, narrow (spread 1) after.",
    },
    {
      label: "What goes wrong without it",
      points: [
        "Large scores saturate softmax: scores [8,0] give weights [0.9997,0.0003].",
        "The slope of a weight is a(1-a), here 0.0003, so almost no gradient flows back and learning stalls.",
        "Scaling keeps softmax where it still responds.",
      ],
      formula: T`\dfrac{\partial a_i}{\partial z_j}=a_i(\delta_{ij}-a_j)`,
      inWords: "when one weight is near 1 or near 0, this slope is near 0, so no learning signal gets through.",
      symbols: [
        { sym: "$\\partial$", means: "partial derivative: how much one quantity changes when only another changes" },
        { sym: "$a_i$", means: "attention weight i" },
        { sym: "$z_j$", means: "score j, the softmax input" },
        { sym: "$\\delta_{ij}$", means: "1 when i equals j, otherwise 0" },
        { sym: "$a_j$", means: "attention weight j" },
      ],
      pitfalls: [
        {
          lead: "At $d_k$ = 2 scaling changes little.",
          text: "Without it this example gives weights [0.7311,0.2689], close to [0.6698,0.3302]. The effect grows with $d_k$; explain why in words; the number alone will not show it.",
        },
      ],
      figure: "Curve of the weight a against the score gap with its slope a(1-a) below it; the slope is large near gap 0 and almost flat at gap 8.",
    },
    {
      label: "Why √dₖ and not dₖ",
      points: [
        "Variance $d_k$ means a spread of $\\sqrt{d_k}$, so $\\sqrt{d_k}$ is the right divisor.",
        "Dividing by $d_k$ over-shrinks: here it gives weights [0.6225,0.3775], flatter than the correct [0.6698,0.3302].",
      ],
      pitfalls: [
        {
          lead: "Divide by $\\sqrt{d_k}$, not $d_k$.",
          text: "Here $d_k$ = 2, so the divisor is 1.4142, not 2. Dividing by $d_k$ gives weights [0.6225,0.3775] and a wrong answer.",
        },
      ],
      figure: "Three weight bars for the same scores: no scaling [0.7311,0.2689], divide by $\\sqrt{d_k}$ [0.6698,0.3302], divide by $d_k$ [0.6225,0.3775].",
    },
    {
      label: "Matrix form: two queries",
      points: [
        "With n queries, QKᵀ is a table with one row per query, and softmax runs along each row.",
        "Take Q = K = [[1,0],[0,1]] and V = [[2,0],[0,4]].",
        "Then A = [[0.6698,0.3302],[0.3302,0.6698]] and Z = [[1.3395,1.3210],[0.6605,2.6790]].",
      ],
      pitfalls: [
        {
          lead: "Another common print rounds earlier",
          text: "Rounding the weights to 3 decimals (0.670 and 0.330) prints the output as [1.340,1.320] and [0.660,2.680]. Exact values are [1.3395,1.3210] and [0.6605,2.6790].",
        },
      ],
      figure: "Two query rows, two key columns: a 2 by 2 weight grid in purple, then each output row built from the green value rows.",
    },
    {
      label: "Remember",
      points: [
        "Five steps: project, compare, scale, normalise, aggregate.",
        "Divide by $\\sqrt{d_k}$, not by $d_k$.",
        "Without the divisor, softmax saturates and its slope nears 0.",
        "Each row of weights adds up to 1; output = weights times V.",
        "Rounding weights first can change the last digit.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-2-2.js.
  intuition: {
    text: T`Picture two keys, where the raw score of one sits one standard deviation (about $\sqrt{d_k}$) above the other. A longer key vector makes the raw scores spread wider, so softmax piles nearly all the weight on one key. With $d_k$ = {{bigDk}} the raw gap is {{sdRaw}} and the weights are {{f.bigWeights.0}} and {{f.bigWeights.1}}. Dividing by $\sqrt{d_k}$ brings the gap back to one, and the weights stay near {{f.steady.0}} and {{f.steady.1}}.`,
    figure: "Slider for the key size d_k. Two rows of two purple bars (key 1, key 2): weights with no scaling, which saturate toward 1 and 0 as d_k grows, and weights after dividing by the square root of d_k, which stay put. Every weight is printed beside its bar.",
  },
  workItOut: {
    kind: "calc",
    question: T`One query meets two keys in one attention step. $\q{Q}$ = {{m.q1.Q}}, $\k{K}$ = {{m.q1.K}}, $\v{V}$ = {{m.q1.V}} and $d_k$ = {{dk}}. Find the scores, the scaled scores, the weights and the output. Give the weights and the output to four decimals. Round the weights first, then multiply by $\v{V}$, and say how that hand value differs from the exact one.`,
    steps: [
      {
        label: "Pick the query, keys and values",
        calc: T`$\q{q}$ = [{{q.0}}, {{q.1}}]
$\k{k}_1$ = [{{K.0.0}}, {{K.0.1}}]   $\k{k}_2$ = [{{K.1.0}}, {{K.1.1}}]
$\v{v}_1$ = [{{V.0.0}}, {{V.0.1}}]   $\v{v}_2$ = [{{V.1.0}}, {{V.1.1}}]`,
        why: "The query asks, the keys are matched against it, and the values are what gets blended.",
      },
      {
        label: "Score each key",
        formula: T`s_j=\q{q}\cdot\k{k}_j`,
        inWords: "multiply the query by one key entry by entry, then add. Do it for each key.",
        calc: T`$\q{q}\cdot\k{k}_1$ = {{q.0}}·{{K.0.0}} + {{q.1}}·{{K.0.1}} = {{scores.0}}
$\q{q}\cdot\k{k}_2$ = {{q.0}}·{{K.1.0}} + {{q.1}}·{{K.1.1}} = {{scores.1}}`,
        why: "A bigger dot product means the key matches the query better.",
      },
      {
        label: "Scale the scores",
        formula: T`\dfrac{s_j}{\sqrt{d_k}}`,
        inWords: "divide every score by the square root of the key size.",
        calc: T`$d_k$ = {{dk}}, so $\sqrt{d_k}$ = {{f.sqrtDk}}
{{scores.0}} / {{f.sqrtDk}} = {{f.scaled.0}}
{{scores.1}} / {{f.sqrtDk}} = {{f.scaled.1}}`,
        why: "Dividing by the square root of the key size keeps scores from growing with it.",
      },
      {
        label: "Turn the scores into weights",
        formula: T`\attn{a}_j=\dfrac{e^{s_j/\sqrt{d_k}}}{\sum_i e^{s_i/\sqrt{d_k}}}`,
        inWords: "raise e to each scaled score, then divide by the total of those, so the weights add up to 1.",
        calc: T`$e^{{{f.scaled.0}}}$ = {{f.exps.0}}   $e^{{{f.scaled.1}}}$ = {{f.exps.1}}
sum = {{f.expSum}}
$\attn{a}_1$ = {{f.exps.0}} / {{f.expSum}} = {{f.weights.0}}
$\attn{a}_2$ = {{f.exps.1}} / {{f.expSum}} = {{f.weights.1}}`,
        why: "Softmax makes every weight positive and the weights add up to one.",
      },
      {
        label: "Blend the values",
        formula: T`z=\sum_j \attn{a}_j\,\v{v}_j`,
        inWords: "multiply each value row by its weight and add the rows.",
        calc: T`{{f.weights.0}}·[{{V.0.0}}, {{V.0.1}}] + {{f.weights.1}}·[{{V.1.0}}, {{V.1.1}}]
entry 1: {{f.weights.0}}·{{V.0.0}} + {{f.weights.1}}·{{V.1.0}} = {{f.outRounded.0}}
entry 2: {{f.weights.0}}·{{V.0.1}} + {{f.weights.1}}·{{V.1.1}} = {{f.outRounded.1}}
by hand: [{{f.outRounded.0}}, {{f.outRounded.1}}]
exact: [{{f.out.0}}, {{f.out.1}}]`,
        why: "The hand value multiplies by weights rounded to four decimals, so it can differ from the exact value in the last digit.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start from the query [{{q.0}}, {{q.1}}], the two key rows and the two value rows." },
      { caption: "Dot the query with each key: the scores are {{scores.0}} and {{scores.1}}." },
      { caption: "Divide each score by {{f.sqrtDk}}: {{scores.0}} becomes {{f.scaled.0}} and {{scores.1}} becomes {{f.scaled.1}}." },
      { caption: "Softmax turns the scaled scores into the weights {{f.weights.0}} and {{f.weights.1}}." },
      { caption: "Blend the value rows with those weights: [{{f.outRounded.0}}, {{f.outRounded.1}}] by hand, [{{f.out.0}}, {{f.out.1}}] exact." },
    ],
  },
  check: [
    {
      q: T`A query scores {{scores.0}} and {{scores.1}} against two keys, and $d_k$ = {{dk}}. Which weights does it give the keys?`,
      options: [
        T`[{{f.unscaled.0}}, {{f.unscaled.1}}]: softmax of the raw scores`,
        T`[{{f.dividedByDk.0}}, {{f.dividedByDk.1}}]: scores divided by $d_k$, then softmax`,
        T`[{{f.weights.0}}, {{f.weights.1}}]: scores divided by $\sqrt{d_k}$, then softmax`,
        "[{{f.even.0}}, {{f.even.1}}]: both keys get the same share",
      ],
      answer: 2,
      why: [
        T`Not correct: this skips the division, so softmax sees the full gap and gives the first key too much.`,
        T`Not correct: dividing by $d_k$ = {{dk}} instead of $\sqrt{d_k}$ = {{f.sqrtDk}} shrinks the gap too far and flattens the weights.`,
        T`Correct: dividing by $\sqrt{d_k}$ = {{f.sqrtDk}} gives {{f.scaled.0}} and {{f.scaled.1}}, and softmax of those adds up to one.`,
        "Not correct: equal shares would mean the scores are equal, but the first score is larger, so the first key must get more.",
      ],
    },
    {
      q: "The entries of q and k are independent, with mean 0 and variance 1, and $d_k$ = {{bigDk}}. What is the standard deviation of q·k before scaling?",
      options: [
        "{{bigDk}}",
        "{{sdRaw}}",
        "{{sdScaled}}",
        "{{sdInverse}}",
      ],
      answer: 1,
      why: [
        T`Not correct: {{bigDk}} is the variance of q·k. The standard deviation is its square root.`,
        T`Correct: the variance of q·k is $d_k$ = {{bigDk}}, so the standard deviation is $\sqrt{d_k}$ = {{sdRaw}}.`,
        T`Not correct: {{sdScaled}} is the spread after dividing by $\sqrt{d_k}$, not before.`,
        "Not correct: this would make the scores shrink. Adding {{bigDk}} unit-variance terms makes them spread out.",
      ],
    },
    {
      q: "A model's key size grows from {{dk}} to {{bigDk}} and the scaling is switched off. What happens to the softmax weights for a typical query?",
      options: [
        "They spread out evenly, so every key gets almost the same share.",
        "They stay the same, because softmax ignores how large the scores are.",
        "Some weights turn negative for the keys below the average.",
        "Nearly all the weight lands on one key and learning stalls.",
      ],
      answer: 3,
      why: [
        "Not correct: larger scores make the gaps bigger, and softmax turns bigger gaps into sharper weights, not flatter ones.",
        "Not correct: softmax compares score gaps, so scores that spread wider give a different, sharper result.",
        "Not correct: softmax weights are always positive; a score far below the others gives a weight near zero, not a negative one.",
        "Correct: the wide spread saturates softmax, so the weights sit near one and zero and their slope is almost flat.",
      ],
    },
    {
      q: "By hand you round the weights to four decimals before multiplying by V and get [{{f.outRounded.0}}, {{f.outRounded.1}}]. A calculator that keeps every digit gives [{{f.out.0}}, {{f.out.1}}]. Which do you write?",
      options: [
        "The hand value: it is within 0.001 of the exact one, and the method earns marks.",
        "Only the calculator value, because rounded weights give a wrong answer.",
        "Neither: rounding the weights is never allowed anywhere in an exam answer.",
        "The average of the two, so the rounding error is split between them.",
      ],
      answer: 0,
      why: [
        "Correct: rounding the weights to four decimals moves the output by less than 0.001, so the hand value is accepted and the method earns the marks.",
        "Not correct: the hand value is not wrong; a small rounding step inside the working is part of the method.",
        "Not correct: rounding along the way is normal in hand work, as long as enough decimals are kept.",
        "Not correct: averaging gives a value that neither method produces and hides which working you used.",
      ],
    },
    {
      q: T`A query scores {{input.score1}} against the first key and {{input.score2}} against the second, and $d_k$ = {{input.dk}}. After scaling and softmax, what weight does the first key get?`,
      compute: true,
      options: [
        "The second key's weight",
        T`Softmax of the scores divided by $d_k$`,
        T`Softmax of the scores divided by $\sqrt{d_k}$`,
        "Softmax of the raw scores",
      ],
      answer: 2,
      why: [
        "Not correct: this is the second key's weight, {{f.alt.weights.1}}. The first key has the larger score, so it gets the larger weight.",
        T`Not correct: this divides by $d_k$ = {{input.dk}} instead of $\sqrt{d_k}$ = {{alt.sqrtDk}}, which shrinks the gap too far and flattens the weights.`,
        T`Correct: dividing by $\sqrt{d_k}$ = {{alt.sqrtDk}} gives {{f.alt.scaled.0}} and {{f.alt.scaled.1}}, and softmax of those gives {{f.alt.weights.0}} and {{f.alt.weights.1}}.`,
        "Not correct: this skips the scaling, so softmax sees the full gap and gives the first key too much weight.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Worked example: attention with two keys. (10 marks)",
      parts: [
        {
          ask: "Explain why transformers use scaled dot-product attention instead of simple dot-product attention, and the role of the scaling factor $\\sqrt{d_k}$.",
          marks: 4,
          answer:
            "1 mark: if the entries of q and k have mean 0 and variance 1, q·k has variance $d_k$, so scores grow like $\\sqrt{d_k}$. 1 mark: large scores push softmax into saturation: one weight near 1, the others near 0. 1 mark: dividing by $\\sqrt{d_k}$ restores variance 1. 1 mark: so softmax stays sensitive to differences between keys.",
        },
        {
          ask: "Explain the effect of the scaling factor on gradient stability.",
          marks: 2,
          answer:
            "1 mark: the softmax slope is $a_i$(δ_ij − $a_j$); in saturation it is near 0, so the gradient vanishes and learning stalls. 1 mark: scaling keeps the weights away from 0 and 1, so gradients stay usable.",
        },
        {
          ask: "Given Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]], $d_k$ = 2, compute the scores, the scaled scores and the attention weights.",
          marks: 2,
          answer: "1 mark: scores [2,1], scaled by √2: [1.4142,0.7071]. 1 mark: softmax gives the weights [0.6698,0.3302].",
          check: {
            label: "Scores, scaled scores, then weights (6 numbers)",
            expectedKey: "q1Chain",
            steps: [
              "Dot the query with each key: the scores are {{scores.0}} and {{scores.1}}.",
              "Divide each score by $\\sqrt{d_k}$ = {{f.sqrtDk}}: {{f.scaled.0}} and {{f.scaled.1}}.",
            ],
          },
        },
        {
          ask: "Compute the attention output.",
          marks: 2,
          answer: "1 mark: round the weights to 4 decimals: 0.6698 and 0.3302. 1 mark: output = 0.6698·[3,2] + 0.3302·[1,4] = [2.3396,2.6604] (exact arithmetic gives [2.3395,2.6605]).",
          check: {
            label: "Attention output (2 numbers)",
            expectedKey: "outRounded",
            steps: ["Round the weights to {{f.weights.0}} and {{f.weights.1}}, then multiply each value row by its weight and add the rows."],
          },
        },
      ],
    },
    {
      prompt: "Scaled attention with other numbers. (10 marks)",
      parts: [
        {
          ask: "What goes wrong if the scores are not scaled when $d_k$ is large? Give two effects.",
          marks: 4,
          answer: "1 mark: scores become large. 1 mark: softmax saturates: one weight near 1 and the rest near 0. 1 mark: the slope a(1−a) is then near 0, so gradients vanish. 1 mark: attention becomes nearly a hard choice of one token, which is hard to train.",
        },
        {
          ask: "Given Q = [1,3], K = [[1,0],[0,1]], V = [[2,1],[4,3]], $d_k$ = 2, compute the scores and the scaled scores.",
          marks: 2,
          answer: "1 mark: scores QKᵀ = [1,3]. 1 mark: scaled by √2: [0.7071,2.1213].",
          check: { label: "Scores, then scaled scores (4 numbers)", expectedKey: "var1ScoresScaled" },
        },
        {
          ask: "Compute the weights and the output.",
          marks: 4,
          answer: "1 mark: softmax of the scaled scores. 1 mark: weights [0.1956,0.8044]. 1 mark: output = 0.1956·[2,1] + 0.8044·[4,3]. 1 mark: [3.6088,2.6088] with weights rounded first (exact arithmetic gives [3.6089,2.6089]).",
          check: { label: "Weights, then output (4 numbers)", expectedKey: "var1Result" },
        },
      ],
    },
    {
      prompt: "Two queries at once: Alice and smiles. (10 marks)",
      parts: [
        {
          ask: "Given Q = K = [[1,0],[0,1]], V = [[2,0],[0,4]] and $d_k$ = 2, compute the score matrix QKᵀ and the scaled scores.",
          marks: 3,
          answer: "1 mark: each query scores 1 with its own key and 0 with the other, so QKᵀ = [[1,0],[0,1]]. 1 mark: divide every entry by √2. 1 mark: scaled scores [[0.7071,0],[0,0.7071]].",
          check: { label: "QKᵀ, then scaled scores (8 numbers)", expectedKey: "aliceScoresScaled" },
        },
        {
          ask: "Compute the weight matrix A.",
          marks: 3,
          answer: "1 mark: row 1: softmax([0.7071,0]) = [0.6698,0.3302]. 1 mark: row 2 is symmetric: [0.3302,0.6698]. 1 mark: each row adds up to 1.",
          check: { label: "Weight matrix (4 numbers)", expectedKey: "aliceWeights" },
        },
        {
          ask: "Compute Z = AV.",
          marks: 4,
          answer: "1 mark: z₁ = 0.6698·[2,0] + 0.3302·[0,4]. 1 mark: z₁ = [1.3395,1.3210]. 1 mark: z₂ = 0.3302·[2,0] + 0.6698·[0,4] = [0.6605,2.6790]. 1 mark: rounding the weights to 3 decimals prints [1.340,1.320] and [0.660,2.680].",
          check: { label: "Output Z (4 numbers)", expectedKey: "aliceOut" },
        },
      ],
    },
    {
      prompt: "Four-dimensional vectors. (10 marks)",
      parts: [
        {
          ask: "Given Q = {{m.var4.Q}}, K = {{m.var4.K}}, V = {{m.var4.V}} and $d_k$ = {{var4.dk}}, compute the scores and the scaled scores.",
          marks: 3,
          answer: "1 mark: scores QKᵀ = {{m.var4.scores}}. 1 mark: $\\sqrt{d_k}$ = {{var4.sqrtDk}}. 1 mark: scaled scores {{m.var4.scaled}}.",
          check: { label: "Scores, then scaled scores (4 numbers)", expectedKey: "var4ScoresScaled", steps: ["Dot the query with each row of K, then divide by $\\sqrt{d_k}$ = {{var4.sqrtDk}}."] },
        },
        {
          ask: "Compute the attention weights.",
          marks: 3,
          answer: "1 mark: softmax of the scaled scores. 1 mark: the first key leads by {{f.var4.gap}} in the scaled scores. 1 mark: weights {{m.var4.weights}}.",
          check: { label: "Attention weights (2 numbers)", expectedKey: "var4Weights", steps: ["Raise e to each scaled score, add the two results, and divide each by the sum."] },
        },
        {
          ask: "Compute the output, rounding the weights to 4 decimals before multiplying by V.",
          marks: 4,
          answer: "1 mark: round the weights to {{m.var4.weights}}. 1 mark: multiply each value row by its weight. 1 mark: add the rows. 1 mark: output {{m.var4.outRounded}} (exact arithmetic gives {{m.var4.out}}).",
          check: { label: "Attention output (2 numbers)", expectedKey: "var4OutRounded", steps: ["Weight the first value row by the first weight and the second by the second, then add."] },
        },
      ],
    },
    {
      prompt: "Why the scale matters at $d_k$ = 16. (10 marks)",
      parts: [
        {
          ask: "The entries of q and k are independent with mean 0 and variance 1, and $d_k$ = {{wide.dk}}. What is the standard deviation of q·k before scaling?",
          marks: 2,
          answer: "1 mark: the variance of q·k is $d_k$ = {{wide.dk}}. 1 mark: the standard deviation is $\\sqrt{d_k}$ = {{wide.sd}}.",
          check: { label: "Standard deviation (1 number)", expectedKey: "wideSd", steps: ["The variance is $d_k$; take its square root."] },
        },
        {
          ask: "A query scores {{wide.scores.0}} and {{wide.scores.1}} against two keys. Give the attention weights without scaling.",
          marks: 3,
          answer: "1 mark: softmax of the raw scores. 1 mark: raise e to {{wide.scores.0}} and {{wide.scores.1}}. 1 mark: weights {{m.wide.raw}}, almost all on the first key.",
          check: { label: "Weights without scaling (2 numbers)", expectedKey: "wideRaw", steps: ["The gap between the scores is {{wide.rawGap}}."] },
        },
        {
          ask: "Give the attention weights after dividing the scores by $\\sqrt{d_k}$.",
          marks: 3,
          answer: "1 mark: scaled scores {{m.wide.scaledScores}}. 1 mark: softmax of those. 1 mark: weights {{m.wide.scaled}}, much less peaked.",
          check: { label: "Weights with scaling (2 numbers)", expectedKey: "wideScaled", steps: ["Divide each score by $\\sqrt{d_k}$ = {{wide.sd}}, then softmax."] },
        },
        {
          ask: "Give the slope a(1−a) of the first weight in each case.",
          marks: 2,
          answer: "1 mark: without scaling the slope is {{f.wide.slope.0}}, almost flat. 1 mark: with scaling it is {{f.wide.slope.1}}, so gradients flow.",
          check: { label: "Slope without scaling, then with scaling (2 numbers)", expectedKey: "wideSlope", steps: ["Multiply the first weight by one minus the first weight."] },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain why transformers use scaled dot-product attention instead of simple dot-product attention. Discuss the role of the scaling factor $\\sqrt{d_k}$ and its effect on gradient stability. Compute the attention output, given Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]], $d_k$ = 2.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Attention gives each token a weighted blend of value vectors, with weights set by how well its query matches each key. In scaled dot-product attention the match score is the dot product q·k divided by $\\sqrt{d_k}$.",
        earn: "1 mark for the weighted-blend idea. 1 mark for dot-product scores divided by $\\sqrt{d_k}$.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})
=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)\v{V}`,
        inWords: "score, scale by $\\sqrt{d_k}$, softmax each row, blend the values.",
        answer: "Attention(Q,K,V) = softmax(QKᵀ/$\\sqrt{d_k}$) V.",
        earn: "1 mark for softmax of the scaled scores. 1 mark for multiplying by V and naming $d_k$.",
      },
      {
        name: "Why $\\sqrt{d_k}$",
        marks: 3,
        answer:
          "If the entries of q and k are independent with mean 0 and variance 1, then Var(q·k) = $d_k$, so scores grow like $\\sqrt{d_k}$. Large scores push softmax into saturation: one weight near 1, the rest near 0. The softmax slope $a_i$(δ_ij − $a_j$) is then near 0, so the gradient vanishes and learning stalls. Dividing by $\\sqrt{d_k}$ brings the variance back to 1, keeps softmax sensitive and gradients usable.",
        earn: "1 mark for Var(q·k) = $d_k$. 1 mark for saturation and the vanishing gradient. 1 mark for $\\sqrt{d_k}$ restoring unit variance and stable gradients.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "$d_k$ = 2. Scores QKᵀ = [2,1]. Scaled by √2 = 1.4142: [1.4142,0.7071]. Softmax: [0.6698,0.3302]. Output = weights·V = [2.3396,2.6604] (exact value [2.3395,2.6605]).",
        earn: "1 mark for the weights. 1 mark for the output within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Scaling by $\\sqrt{d_k}$ keeps scores at unit scale, so softmax stays out of saturation and training gradients stay stable.",
        earn: "1 mark for linking $\\sqrt{d_k}$ to gradient stability.",
      },
    ],
    mistakes: [
      "Dividing by $d_k$ instead of $\\sqrt{d_k}$.",
      "Writing the formula but not saying why: 'for stability' alone earns nothing without the variance argument.",
      "Forgetting that the rows of K are the keys, so the scores are QKᵀ.",
      "Leaving softmax out, or not normalising so the weights add up to 1.",
      "Quoting weights rounded to 2 decimals, so the output reads [2.34,2.66] instead of the 4-decimal [2.3395,2.6605].",
    ],
  },
  data: {
    examples: {
      q1: { Q: [2, 1], K: [[1, 0], [0, 1]], V: [[3, 2], [1, 4]] },
      var1: { Q: [1, 3], K: [[1, 0], [0, 1]], V: [[2, 1], [4, 3]] },
      alice: { Q: [[1, 0], [0, 1]], K: [[1, 0], [0, 1]], V: [[2, 0], [0, 4]] },
      scale: { dk: 64, big: [8, 0] },
      // Two more hand-sized inputs for the extra exam problems.
      var4: { Q: [2, 1, 1, 0], K: [[1, 1, 1, 0], [0, 1, 0, 0]], V: [[1, 3], [5, 1]] },
      wide: { dk: 16, scores: [8, 4] },
    },
    computed: {
      q1Scores: "attention(q1.Q, q1.K, q1.V).scores",
      q1Scaled: "attention(q1.Q, q1.K, q1.V).scaled",
      q1Weights: "attention(q1.Q, q1.K, q1.V).weights",
      q1OutputExact: "attention(q1.Q, q1.K, q1.V).output",
      q1OutputHand: "attention(q1.Q, q1.K, q1.V, { roundDigits: 4 }).output",
      q1Unscaled: "attention(q1.Q, q1.K, q1.V, { scale: false }).weights",
      q1DividedByDk: "scoresToWeights([2, 1], 2, { scale: false, temperature: 2 }).weights",
      sqrtDk64: "Math.sqrt(scale.dk)",
      bigWeights: "softmax(scale.big)",
      bigSlope: "softmaxJacobian(softmax(scale.big))[0][0]",
      var1Scores: "attention(var1.Q, var1.K, var1.V).scores",
      var1Scaled: "attention(var1.Q, var1.K, var1.V).scaled",
      var1Weights: "attention(var1.Q, var1.K, var1.V).weights",
      var1OutputExact: "attention(var1.Q, var1.K, var1.V).output",
      var1OutputHand: "attention(var1.Q, var1.K, var1.V, { roundDigits: 4 }).output",
      aliceScaled: "attention(alice.Q, alice.K, alice.V).scaled",
      aliceWeights: "attention(alice.Q, alice.K, alice.V).weights",
      aliceOutputExact: "attention(alice.Q, alice.K, alice.V).output",
      aliceOutput3dp: "attention(alice.Q, alice.K, alice.V, { roundDigits: 3 }).output",
      hand2dp: "attention(q1.Q, q1.K, q1.V, { roundDigits: 2 }).output",
    },
    steps: [
      { label: "Compare", caption: "Dot the query with each key: scores [2, 1].", latex: T`S=\q{Q}\k{K}^{\top}`, values: ["q1Scores"], highlight: "score bars" },
      { label: "Scale", caption: "Divide by the square root of $d_k$ = 2, which is 1.4142.", latex: T`S/\sqrt{d_k}`, values: ["q1Scaled"], highlight: "score bars" },
      { label: "Normalise", caption: "Softmax turns the scaled scores into weights that add up to 1.", latex: T`\attn{A}=\mathrm{softmax}(S/\sqrt{d_k})`, values: ["q1Weights"], highlight: "weight bar" },
      { label: "Blend (hand method)", caption: "Round the weights to 4 decimals, then multiply by V, as on paper.", latex: T`z=0.6698\,\v{v}_1+0.3302\,\v{v}_2`, values: ["q1OutputHand"], highlight: "output" },
      { label: "Blend (exact)", caption: "Unrounded weights give the exact output, one digit different.", latex: T`z=\attn{A}\v{V}`, values: ["q1OutputExact"], highlight: "output" },
    ],
  },
};
