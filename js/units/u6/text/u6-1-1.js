// 6.1.1 Fundamentals of generative AI. Plain data, no DOM. Numbers: softmax with temperature via js/core/attention.js softmax.
const T = String.raw;

export const subject = {
  id: "u6-1-1",
  title: "Fundamentals of generative AI",
  theory: [
    {
      label: "Predictive against generative",
      points: [
        "A predictive (discriminative) model chooses a label for an input: it learns P(y | x), as a spam classifier does.",
        "A generative model learns the data distribution, P(x) or P(x | context).",
        "It creates a new sequence consistent with that distribution, such as a reply to an email.",
      ],
      formula: T`\text{predictive: } P(y\mid x)\qquad\text{generative: } P(x)\ \text{or}\ P(x\mid\text{context})`,
      inWords: "a predictive model picks a label for what it is given; a generative model writes new content that looks like its training data.",
      figure: "Two lanes. Top: email text enters a classifier box and a single label Spam leaves. Bottom: a prompt enters a generator box and a new paragraph leaves.",
      pitfalls: [
        {
          lead: "Generative is not the same as predictive",
          text: "A predictive model outputs a label from P(y | x). A generative model produces new content from P(x) or P(x | context). Say what each outputs.",
        },
      ],
    },
    {
      label: "Training: predict the next token",
      points: [
        "A language model learns by predicting the next token from the tokens before it.",
        "For the context Generative AI can, the next-token distribution is create 62%, generate 20%, produce 11%, analyze 4%, other 3%.",
        "Cross-entropy compares this distribution with the true word, and gradient descent lowers the future error.",
      ],
      figure: "Four-step loop: mask the future, predict probabilities (five bars), compare with the true word, update weights; the bars sharpen on the true word each pass.",
    },
    {
      label: "From prompt to answer",
      points: [
        "At use time generation is an autoregressive loop: prompt, tokenizer (text to ids), embeddings (ids to vectors), Transformer (context), softmax (next-token probabilities), sampling (pick one token).",
        "The new token is appended to the prompt and the loop repeats, so each output becomes part of the next input.",
      ],
      figure: "Six boxes in a row with packet labels (text, ids, vectors, hidden states, probabilities, one token); a return arrow carries the token back to the prompt.",
      pitfalls: [
        {
          lead: "Generation is a loop",
          text: "The model produces one token, appends it and repeats. It does not write the whole answer in one pass, which is why long answers take time.",
        },
      ],
    },
    {
      label: "Temperature",
      points: [
        "Temperature T rescales the logits before softmax. Low T gives predictable text; high T gives varied text.",
        "Take logits [2.0, 1.0, 0.1]. At T = 1 the probabilities are 0.6590, 0.2424, 0.0986.",
        "At T = 0.5 they sharpen to 0.8638, 0.1169, 0.0193. At T = 2 they flatten to 0.5017, 0.3043, 0.1940.",
      ],
      formula: T`p_i=\dfrac{e^{z_i/T}}{\sum_j e^{z_j/T}}`,
      inWords: "divide every logit by T before softmax: a small T widens the gaps and makes the top token dominate, a large T narrows them.",
      figure: "Three bar charts of the same three tokens at T = 0.5, 1 and 2; a slider moves T and the bars morph between them.",
      pitfalls: [
        {
          lead: "Temperature changes the spread, not the knowledge",
          text: "A low temperature makes the likely token more likely; it does not make the model more correct. Wrong but likely stays wrong.",
        },
      ],
    },
    {
      label: "Choosing the next token",
      points: [
        "Greedy decoding always takes the most probable token: stable but repetitive.",
        "Sampling draws from the distribution, so answers vary.",
        "Top-k keeps only the k most likely tokens; top-p keeps the smallest set whose probabilities add to p.",
        "Both cut the unlikely tail, which is where odd words live.",
      ],
      figure: "Sorted probability bars with a cut line: top-k as a fixed count of bars kept, top-p as a cumulative-sum line stopping at p.",
    },
    {
      label: "Context window",
      points: [
        "The context window is how much text the model can consider at once.",
        "The prompt, retrieved text, earlier turns and the answer all share it.",
        "A longer prompt costs more to process, and text outside the window is invisible to the model.",
      ],
      figure: "A fixed-width bar divided into system prompt, examples, question and room for the answer; a second longer text spills over the right edge and greys out.",
    },
    {
      label: "Power and limit",
      points: [
        "Generative models write fluent text, code and summaries from a short instruction.",
        "But the objective rewards plausible next tokens, not true ones.",
        "A fluent answer can be wrong, which is hallucination; prompting, retrieval and grounding address exactly that.",
      ],
      figure: "A fluent sentence with a green fluency tick and a separate truth tick that can be red.",
      pitfalls: [
        {
          lead: "Fluent is not true",
          text: "A well-written answer can still be unsupported. Fluency measures how plausible the text sounds, not whether the facts are right.",
        },
      ],
    },
  ],
  exam: [
    {
      title: "Temperature on three logits",
      marks: 5,
      prompt: "A model produces logits z = [2.0, 1.0, 0.1] for three tokens. Compute the softmax probabilities at T = 1 and T = 0.5 and say what lowering T does.",
      parts: [
        {
          ask: "Probabilities at T = 1.",
          marks: 2,
          answer: "exp(2.0) = 7.3891, exp(1.0) = 2.7183, exp(0.1) = 1.1052; the sum is 11.2125. Probabilities: 0.6590, 0.2424, 0.0986.",
        },
        {
          ask: "Probabilities at T = 0.5.",
          marks: 2,
          answer: "Divide the logits by 0.5 to get [4.0, 2.0, 0.2]. exp(4.0) = 54.598, exp(2.0) = 7.389, exp(0.2) = 1.2214; the sum is 63.209. Probabilities: 0.8638, 0.1169, 0.0193.",
        },
        {
          ask: "What does lowering the temperature do?",
          marks: 1,
          answer: "It sharpens the distribution: the top token rose from 0.6590 to 0.8638, so output becomes more predictable and less varied. Raising T flattens it.",
        },
      ],
    },
  ],
  data: {
    logits: [2.0, 1.0, 0.1],
    temperatures: [0.5, 1, 2],
    nextToken: { context: "Generative AI can", probs: [["create", 0.62], ["generate", 0.2], ["produce", 0.11], ["analyze", 0.04], ["other", 0.03]] },
    computed: {
      pT1: "softmax([2.0, 1.0, 0.1]) = [0.6590, 0.2424, 0.0986]",
      pT05: "softmax([4.0, 2.0, 0.2]) = [0.8638, 0.1169, 0.0193]",
      pT2: "softmax([1.0, 0.5, 0.05]) = [0.5017, 0.3043, 0.1940]",
      expSums: "exp(2) + exp(1) + exp(0.1) = 11.2125",
    },
  },
};
