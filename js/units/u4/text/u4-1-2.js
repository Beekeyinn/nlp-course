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
      figure: "Two arrows (blue query, orange key) with the angle between them; the score shown as the overlap, large when the angle is small.",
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
  ],
  data: {
    examples: {
      lookup: { scores: [2, 0], values: [10, 20] },
    },
    computed: {
      lookupWeights: "softmax(lookup.scores)",
      lookupOutput: "softmax(lookup.scores)[0] * lookup.values[0] + softmax(lookup.scores)[1] * lookup.values[1]",
    },
  },
};
