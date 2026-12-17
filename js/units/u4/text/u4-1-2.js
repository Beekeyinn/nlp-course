// 4.1.2 The attention mechanism. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-1-2",
  title: "The attention mechanism",
  theory: [
    {
      label: "A soft lookup",
      points: [
        "A dictionary lookup returns the one value whose key matches.",
        "Attention is a soft lookup: it compares the query with every key.",
        "It returns a blend of all the values, taking most from the best matches.",
      ],
      pitfalls: [
        {
          lead: "Soft is not hard.",
          text: "Softmax never gives exactly 0 or 1 unless a score is masked. A hard lookup would be one weight exactly 1.",
        },
      ],
      figure: "Two panels: a hard lookup with a single arrow to one value; a soft lookup with arrows of different thickness (purple) to every value.",
    },
    {
      label: "Score, normalise, blend",
      points: [
        "Score each key against the query.",
        "Turn the scores into shares with softmax.",
        "Take the share-weighted average of the values.",
      ],
      formula: T`a_j=\dfrac{e^{s_j}}{\sum_{k}e^{s_k}},\qquad \text{output}=\sum_{j}\attn{a}_j\,\v{v}_j`,
      inWords: "bigger score, bigger share; the shares add up to 1; the answer is the shares times the values, added up.",
      symbols: [
        { sym: "$a_j$", means: "attention weight (share) given to item j" },
        { sym: "$e$", means: "Euler's number; $e^{s}$ turns a score into a positive number" },
        { sym: "$s_j, s_k$", means: "score of item j, or of any item k in the sum" },
        { sym: "$\\sum_{j}, \\sum_{k}$", means: "add up over every item" },
        { sym: "$\\text{output}$", means: "the blended result" },
        { sym: "$\\attn{a}_j$", means: "weight of item j" },
        { sym: "$\\v{v}_j$", means: "value vector of item j" },
      ],
      pitfalls: [
        {
          lead: "Softmax works on one query at a time.",
          text: "Each query row is normalised on its own, so each row adds up to 1. Scores from different queries are never normalised together.",
        },
      ],
      figure: "Three value bars (green) with purple arrows of different width into a single output bar; the shares shown as a pie that sums to 1.",
    },
    {
      label: "The weights are shares",
      points: [
        "The weights are positive and add up to 1.",
        "So the output is an average of the values and always lies between the smallest and the largest.",
        "Scores [2, 0] give weights [0.8808, 0.1192]; for values 10 and 20 the output is 11.1920.",
      ],
      pitfalls: [
        {
          lead: "A weight is a share, not a probability of being right.",
          text: "It says how much of the output comes from that value. A large weight does not make the matched value correct.",
        },
        {
          lead: "The output cannot leave the range of the values.",
          text: "It is an average with positive weights. If your answer lies outside the values, check the arithmetic.",
        },
      ],
      figure: "A number line with values 10 and 20; the output marker sits at 11.1920, near 10 because the weight on 10 is 0.8808.",
    },
    {
      label: "How the score is computed",
      points: [
        "A score says how well a query and a key match.",
        "Early attention fed both through a small network.",
        "The Transformer uses the dot product: one matrix multiplication scores every pair at once.",
        "It is large when two vectors point the same way.",
      ],
      formula: T`s=\q{q}\cdot\k{k}=\sum_{i}q_i\,k_i`,
      inWords: "multiply the two vectors entry by entry and add up; vectors that line up give a big number.",
      symbols: [
        { sym: "$s$", means: "score: how well the query matches the key" },
        { sym: "$\\q{q}$", means: "query vector" },
        { sym: "$\\k{k}$", means: "key vector" },
        { sym: "$\\cdot$", means: "dot product: multiply entry by entry, then add" },
        { sym: "$\\sum_{i}$", means: "add up over every entry i" },
        { sym: "$q_i, k_i$", means: "entry i of the query and of the key" },
      ],
      figure: "Two arrows (blue query, orange key) with the angle between them; the score shown as the overlap, large when the angle is small.",
    },
    {
      label: "Attention in a sequence-to-sequence model",
      points: [
        "The encoder keeps one state $h_j$ for every source token.",
        "At output step t the decoder scores its state $s_{t-1}$ against every $h_j$: these are the alignment scores $e_{tj}$.",
        "Softmax over j gives the weights $\\alpha_{tj}$.",
        "The context vector $c_t$ is the weighted sum of the $h_j$, and the decoder reads it to choose the next word.",
      ],
      formula: T`e_{tj}=\mathrm{score}(\q{s}_{t-1},\k{h}_j),\qquad \attn{\alpha}_{tj}=\dfrac{e^{e_{tj}}}{\sum_{k}e^{e_{tk}}},\qquad \v{c}_t=\sum_{j}\attn{\alpha}_{tj}\,\v{h}_j`,
      inWords: "score the decoder state against every source state, turn the scores into shares, and add up the source states in those shares.",
      symbols: [
        { sym: "$e_{tj}$", means: "score of source position j for decoder step t" },
        { sym: "$\\mathrm{score}$", means: "any function that rates how well two vectors match" },
        { sym: "$\\q{s}_{t-1}$", means: "decoder state before step t, acting as the query" },
        { sym: "$\\k{h}_j$", means: "encoder state at source position j, acting as the key" },
        { sym: "$\\attn{\\alpha}_{tj}$", means: "attention weight (share) on source position j at step t" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$\\sum_{k}$", means: "add up over every source position k" },
        { sym: "$\\v{c}_t$", means: "context vector: the weighted blend of source states at step t" },
        { sym: "$\\v{h}_j$", means: "encoder state at source position j, acting as the value" },
      ],
      pitfalls: [
        {
          lead: "One set of weights per output step.",
          text: "The weights add up to 1 over the source positions j, for one fixed t. Every output step has its own weights and its own context vector.",
        },
        {
          tag: "Note",
          lead: "Keys and values are the same here.",
          text: "The encoder states $h_j$ serve as keys and as values. Bahdanau scores with the previous decoder state $s_{t-1}$ and Luong with the current one; the steps after the score are the same. Self-attention later makes keys and values with separate matrices.",
        },
      ],
      figure: "Three encoder states h1, h2, h3 (green) under a decoder state s (blue); a purple arrow from each state with its weight, merging into the context vector c.",
    },
    {
      label: "Additive and dot-product scores",
      points: [
        "Additive (Bahdanau): a one-layer network scores each pair, with its own parameters $W_s$, $W_h$ and $\\mathbf{v}$.",
        "Dot product (Luong): multiply matching entries and add. It has no parameters, and the two vectors must have the same size.",
        "Only the score changes. Softmax and the weighted sum are the same for both.",
      ],
      formula: T`e^{\text{add}}_{tj}=\mathbf{v}^{\top}\tanh\!\left(W_s\,\q{s}_{t-1}+W_h\,\k{h}_j\right),\qquad e^{\text{dot}}_{tj}=\q{s}_{t-1}\cdot\k{h}_j`,
      inWords: "the additive score passes the pair through a small network; the dot-product score just multiplies and adds.",
      symbols: [
        { sym: "$e^{\\text{add} }_{tj}$", means: "additive score for source position j at decoder step t" },
        { sym: "$\\mathbf{v}$", means: "learned vector that reduces the hidden layer to one number" },
        { sym: "$^{\\top}$", means: "transpose: turn a column vector into a row" },
        { sym: "$\\tanh$", means: "squashing function that keeps each value between -1 and 1" },
        { sym: "$W_s, W_h$", means: "learned matrices that project the decoder and encoder states" },
        { sym: "$\\q{s}_{t-1}$", means: "decoder state before step t, the query" },
        { sym: "$\\k{h}_j$", means: "encoder state at source position j, the key" },
        { sym: "$e^{\\text{dot} }_{tj}$", means: "dot-product score for the same pair" },
        { sym: "$\\cdot$", means: "dot product: multiply entry by entry, then add" },
      ],
      pitfalls: [
        {
          lead: "tanh keeps additive scores small.",
          text: "tanh stays between -1 and 1, so an additive score cannot grow without limit. Dot-product scores can, which is why the Transformer scales them.",
        },
      ],
      figure: "Two small diagrams: s and h_j fed through a box labelled tanh network to one score; and s and h_j joined by a dot to one score.",
    },
    {
      label: "Why the Transformer uses the dot product",
      points: [
        "All dot-product scores come from one matrix product, which a GPU runs fast.",
        "It needs no scoring network, so there are no extra parameters and less memory.",
        "Vaswani et al. report that additive attention does better than plain dot-product attention at a large key size.",
        "They fix this by dividing the dot product by $\\sqrt{d_k}$ (the scaled dot-product subject).",
      ],
      pitfalls: [
        {
          lead: "Do not say additive attention is wrong.",
          text: "It works. The dot product wins on speed and memory, and scaling removes its weakness at a large key size.",
        },
      ],
      figure: "Bar pair for the same three states: additive scores squashed into a narrow band, dot-product scores spread wide.",
    },
    {
      label: "From helper to whole model",
      points: [
        "Attention first helped an encoder-decoder network look back at its source while decoding (Bahdanau et al., 2014).",
        "Vaswani et al. (2017) dropped the recurrence and built the whole model from attention.",
        "The next subjects show how Q, K and V are made.",
      ],
      figure: "Timeline with two points: 2014, attention attached to an RNN; 2017, a stack of attention blocks with no recurrence.",
    },
    {
      label: "Remember",
      points: [
        "Attention is a soft lookup: score, softmax, weighted sum.",
        "In a sequence-to-sequence model the query is the decoder state; keys and values are encoder states.",
        "Weights add up to 1 over the source tokens.",
        "Additive and dot-product attention differ only in the score.",
        "The Transformer uses scaled dot product: fast, parameter-free.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-1-2.js.
  intuition: {
    text: "A soft lookup does not pick one value. It scores every key against the query, then takes a share of every value. Here the scores {{scores.0}} and {{scores.1}} give the shares {{f.weights.0}} and {{f.weights.1}}, so the output {{f.output}} sits close to {{vals.0}}. A bigger score gap pushes the output nearer to one value, but never all the way there.",
    figure: "Slider for the score gap between key 1 and key 2, plus a number box for the same value. Two purple bars show the weight on each key, and a number line between the two green values shows where the blended output lands. Every weight and the output are printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A query is scored against two keys and gets $s_1$ = {{scores.0}} and $s_2$ = {{scores.1}}. The keys hold the values $\v{v}_1$ = {{vals.0}} and $\v{v}_2$ = {{vals.1}}. Find the two softmax weights and the blended output. Give four decimals, and show that the output lies between the two values.`,
    steps: [
      {
        label: "Start from the scores and the values",
        calc: T`$s_1$ = {{scores.0}}   $s_2$ = {{scores.1}}
$\v{v}_1$ = {{vals.0}}   $\v{v}_2$ = {{vals.1}}`,
        why: "Each key has a score for the query, and each key carries a value.",
      },
      {
        label: "Raise e to each score",
        formula: T`e^{s_j}`,
        inWords: "raise e to the power of each score. The total of these values is the divisor in the next step.",
        calc: T`$e^{{{scores.0}}}$ = {{f.exps.0}}   $e^{{{scores.1}}}$ = {{f.exps.1}}
sum = {{f.expSum}}`,
        why: "The exponential makes every score positive and keeps the bigger score bigger.",
      },
      {
        label: "Turn the scores into weights",
        formula: T`a_j=\dfrac{e^{s_j}}{\sum_{k}e^{s_k}}`,
        inWords: "divide each exponential by the total of all of them, so the weights are positive and add up to 1.",
        calc: T`$\attn{a}_1$ = {{f.exps.0}} / {{f.expSum}} = {{f.weights.0}}
$\attn{a}_2$ = {{f.exps.1}} / {{f.expSum}} = {{f.weights.1}}`,
        why: "Dividing by the sum makes the weights add up to one.",
      },
      {
        label: "Blend the values",
        formula: T`\text{output}=\sum_{j}\attn{a}_j\,\v{v}_j`,
        inWords: "multiply each value by its weight and add the results.",
        calc: T`{{f.weights.0}}·{{vals.0}} + {{f.weights.1}}·{{vals.1}} = {{f.output}}`,
        why: "Each value is counted in proportion to its weight.",
      },
      {
        label: "Check the output is plausible",
        formula: T`\min_j \v{v}_j\le\text{output}\le\max_j \v{v}_j`,
        inWords: "weights that are positive and add up to 1 cannot push the output below the smallest value or above the largest.",
        calc: "{{vals.0}} < {{f.output}} < {{vals.1}}",
        why: "The output is an average with positive weights, so it lies between the two values.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Score each key against the query: the scores are {{scores.0}} and {{scores.1}}." },
      { caption: "Raise e to each score: {{f.exps.0}} and {{f.exps.1}}, which add up to {{f.expSum}}." },
      { caption: "Divide each by the sum to get the weights {{f.weights.0}} and {{f.weights.1}}." },
      { caption: "Blend the values {{vals.0}} and {{vals.1}} with those weights: the output is {{f.output}}." },
    ],
  },
  check: [
    {
      q: "A query has the scores {{scores.0}} and {{scores.1}} against two keys. What are the attention weights?",
      options: [
        "[{{f.even.0}}, {{f.even.1}}]: both keys get the same share",
        "[{{f.unitGap.0}}, {{f.unitGap.1}}]: the weights for a score gap of one",
        "[{{f.weights.0}}, {{f.weights.1}}]: softmax of the scores as given",
        "[{{f.hard.0}}, {{f.hard.1}}]: all the weight on the best key",
      ],
      answer: 2,
      why: [
        "Not correct: equal shares need equal scores, but {{scores.0}} is larger than {{scores.1}}, so the first key gets more.",
        "Not correct: this is softmax of [1, 0], the weights for a score gap of one. The gap here is {{gap}}, so the first weight must be larger.",
        T`Correct: $e^{{{scores.0}}}$ = {{f.exps.0}} and $e^{{{scores.1}}}$ = {{f.exps.1}}, so the weights are {{f.exps.0}} / {{f.expSum}} = {{f.weights.0}} and {{f.weights.1}}.`,
        "Not correct: all the weight on one key is a hard lookup. For these scores, dividing each score by the total also gives [{{f.hard.0}}, {{f.hard.1}}], but that is not softmax: softmax gives every key a positive share.",
      ],
    },
    {
      q: "The weights over the values {{vals.0}} and {{vals.1}} are positive and add up to one. Which output is impossible?",
      options: [
        "{{f.output}}",
        "{{f.mid}}",
        "{{f.nearHigh}}",
        "{{f.beyond}}",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.output}} is the output for the scores {{scores.0}} and {{scores.1}}, so it is possible.",
        "Not correct: {{f.mid}} is what equal weights give, so it is possible.",
        "Not correct: {{f.nearHigh}} lies between {{vals.0}} and {{vals.1}}, and a large weight on the second value reaches it.",
        "Correct: {{f.beyond}} is above the larger value {{vals.1}}. An average with positive shares cannot leave the range of the values.",
      ],
    },
    {
      q: "How does a soft lookup differ from a dictionary lookup?",
      options: [
        "It returns the one value whose key is closest and ignores all the others.",
        "It returns a blend of all the values, weighted most on the best-matching keys.",
        "It returns the plain average of all the values, whatever the query is.",
        "It returns the key with the highest score instead of returning a value.",
      ],
      answer: 1,
      why: [
        "Not correct: taking only the closest value is the hard lookup a dictionary does. A soft lookup keeps a share of every value.",
        "Correct: softmax gives every key a positive share, and the output is the share-weighted blend of the values.",
        "Not correct: a plain average would ignore the query. The shares depend on how well each key matches.",
        "Not correct: attention returns a blend of values, not a key. The scores only decide the shares.",
      ],
    },
    {
      q: "The scores {{scores.0}} and {{scores.1}} give the output {{f.output}} for the values {{vals.0}} and {{vals.1}}. Now the first score grows while the second stays at {{scores.1}}. What happens to the output?",
      options: [
        "It moves toward {{vals.0}} but never reaches it, because the first weight stays below one.",
        "It passes {{vals.0}} and keeps going, because a bigger score adds more than the whole value.",
        "It stays at {{f.output}}, because the weights always add up to one.",
        "It moves toward {{vals.1}}, because a bigger score pushes weight onto the other key.",
      ],
      answer: 0,
      why: [
        "Correct: the first weight rises toward one but stays below it, so the output closes in on {{vals.0}} without reaching it.",
        "Not correct: the weights stay positive and add up to one, so the output cannot leave the range from {{vals.0}} to {{vals.1}}.",
        "Not correct: the weights add up to one, but how they split changes with the scores, so the output changes.",
        "Not correct: a bigger score raises the weight on its own key and lowers the weight on the other key.",
      ],
    },
    {
      q: "A query scores {{input.score1}} against the first key and {{input.score2}} against the second. The first value is {{input.value1}} and the second is {{input.value2}}. What is the attention output?",
      compute: true,
      options: [
        "Only the value of the best-matching key",
        "The blend of the values with the softmax weights",
        "The blend with each score divided by the total of the scores as its weight",
        "The plain average of the two values",
      ],
      answer: 1,
      why: [
        "Not correct: this is a hard lookup, {{f.alt.hard}}. Softmax keeps a share of the second value too, so the output is not just the best value.",
        "Correct: softmax of the scores gives the weights {{f.alt.weights.0}} and {{f.alt.weights.1}}, and blending the two values with the exact weights gives {{f.alt.out}}. Rounding the weights to four decimals first gives {{f.alt.outRounded}}, so keep the unrounded weights when you pick an option.",
        "Not correct: dividing each score by the total gives {{f.alt.share.0}} and {{f.alt.share.1}}, which is not softmax. Softmax raises e to each score first.",
        "Not correct: the plain average {{f.alt.mean}} gives both values the same share, but the first key scores higher, so it must get more.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Attention over a source sentence. (10 marks)",
      parts: [
        {
          ask: "For one output step of a sequence-to-sequence model, say what the alignment score, the attention weights and the context vector are.",
          marks: 3,
          answer:
            "1 mark: the alignment score $e_{tj}$ = score($s_{t-1}$, $h_j$) says how well the decoder state matches source state j. 1 mark: the weights $\\alpha_{tj}$ are softmax of the scores over j, so they are positive and add up to 1. 1 mark: the context vector $c_t$ = $\\sum_j \\alpha_{tj} h_j$ is the weighted sum of the encoder states, and the decoder reads it to choose the next word.",
        },
        {
          ask: "The decoder state is $s$ = {{m.s}} and the encoder states are the rows of H = {{m.H}}. Compute the dot-product alignment scores $e_j$ = $s \\cdot h_j$.",
          marks: 2,
          answer: "1 mark: multiply s by each row of H entry by entry and add. 1 mark: the scores are {{m.dotScores}}.",
          check: {
            label: "Dot-product scores (3 numbers)",
            expectedKey: "s2sScores",
            steps: ["Take one row of H at a time: multiply it with s entry by entry, then add."],
          },
        },
        {
          ask: "Compute the attention weights.",
          marks: 3,
          answer: "1 mark: raise e to each score. 1 mark: divide each by the sum. 1 mark: the weights are {{m.dotWeights}}, and they add up to 1.",
          check: {
            label: "Attention weights (3 numbers)",
            expectedKey: "s2sWeights",
            steps: ["Raise e to each score {{m.dotScores}}, add the three results, and divide each result by that sum."],
          },
        },
        {
          ask: "Compute the context vector $c$.",
          marks: 2,
          answer: "1 mark: multiply each encoder state by its weight and add the rows. 1 mark: $c$ = {{m.dotContext}}.",
          check: {
            label: "Context vector (2 numbers)",
            expectedKey: "s2sContext",
            steps: ["Weight each row of H by its weight, then add the three weighted rows."],
          },
        },
      ],
    },
    {
      prompt: "Additive and dot-product attention. (10 marks)",
      parts: [
        {
          ask: "Compare additive and dot-product attention, and say why the Transformer uses the dot product.",
          marks: 4,
          answer:
            "1 mark: additive attention scores a pair with a small network, $e = \\mathbf{v}^{\\top}\\tanh(W_s s + W_h h)$, so it has extra parameters. 1 mark: dot-product attention scores with $e = s \\cdot h$, so it has no parameters and needs equal sizes. 1 mark: the dot product for all pairs is one matrix multiplication, which is fast on a GPU and uses less memory. 1 mark: at a large key size the raw dot products grow, so the Transformer divides them by $\\sqrt{d_k}$.",
        },
        {
          ask: "Use the same s and H, with $W_s$ = $W_h$ = {{m.I}} and $\\mathbf{v}$ = {{m.v}}. Given tanh 1 = {{f.tanh.0}}, tanh 2 = {{f.tanh.1}} and tanh 3 = {{f.tanh.2}}, compute the three additive scores.",
          marks: 3,
          answer:
            "1 mark: with the identity matrices, $e_j$ is the sum over the two entries of tanh(entry of s + entry of $h_j$). 1 mark: $e_1$ = tanh 2 + tanh 0, $e_2$ = tanh 1 + tanh 1 and $e_3$ = tanh 3 + tanh 1. 1 mark: the scores are {{m.addScores}}.",
          check: {
            label: "Additive scores (3 numbers)",
            expectedKey: "s2sAddScores",
            steps: ["For each row of H add it to s entry by entry, apply tanh to both sums, then add the two results."],
          },
        },
        {
          ask: "Compute the additive attention weights.",
          marks: 3,
          answer:
            "1 mark: softmax of the three scores. 1 mark: the weights are {{m.addWeights}}. 1 mark: the largest additive weight is {{f.s2s.add.weights.2}}, lower than the dot-product weight {{f.s2s.dot.weights.2}} for the same state, because tanh keeps the additive scores close together.",
          check: {
            label: "Additive attention weights (3 numbers)",
            expectedKey: "s2sAddWeights",
            steps: ["Raise e to each additive score, add the three results, and divide each result by that sum."],
          },
        },
      ],
    },
  ],
  data: {
    examples: {
      lookup: { scores: [2, 0], values: [10, 20] },
      // Decoder state, encoder states (rows) and the additive weights for the sequence-to-sequence example.
      seq2seq: { s: [1, 0], H: [[1, 0], [0, 1], [2, 1]], add: { Ws: [[1, 0], [0, 1]], Wh: [[1, 0], [0, 1]], v: [1, 1] } },
    },
    computed: {
      lookupWeights: "softmax(lookup.scores)",
      lookupOutput: "softmax(lookup.scores)[0] * lookup.values[0] + softmax(lookup.scores)[1] * lookup.values[1]",
    },
  },
};
