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
      symbols: [
        { sym: T`$P$`, means: "probability under the model" },
        { sym: T`$y$`, means: "the label a predictive model chooses, such as spam or not spam" },
        { sym: T`$x$`, means: "the input, or the new text a generative model writes" },
        { sym: T`$\text{context}$`, means: "the text the generative model has already seen" },
      ],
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
      symbols: [
        { sym: T`$p_i$`, means: "probability of token i after softmax" },
        { sym: T`$z_i$`, means: "logit, the raw score the model gives token i" },
        { sym: T`$T$`, means: "temperature, a positive number that rescales the logits" },
        { sym: T`$e$`, means: "Euler's number, the base of the exponential function" },
        { sym: T`$z_j$`, means: "logit of token j, the running token inside the sum" },
        { sym: T`$\sum_j$`, means: "sum over every token j in the vocabulary" },
      ],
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
        "Greedy decoding always takes the most probable token: often stable but repetitive.",
        "Sampling draws from the distribution, so answers vary.",
        "Top-k keeps only the k most likely tokens; top-p keeps the smallest set whose probabilities add up to at least p.",
        "Both cut the unlikely tail, which is where odd words often live.",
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
    {
      label: "Cut the tail on the worked example",
      points: [
        "At T = {{s.t1.T}} the probabilities are {{s.t1.probs}}.",
        "Top-k with k = {{k}} keeps {{s.kKeepNames}}, holding {{f.kMass}} of the mass.",
        "They are renormalised to {{s.kProbs}}, so the dropped token can never be chosen.",
        "Top-p with p = {{s.p}} keeps the smallest set reaching that mass: {{pCount}} tokens, {{s.pKeepNames}}.",
      ],
      formula: T`p'_i=\dfrac{p_i}{\sum_{j\in S}p_j}\qquad(i\in S)`,
      inWords: "keep only the chosen tokens, then divide each kept probability by the kept total so they add to one again.",
      symbols: [
        { sym: T`$p'_i$`, means: "probability of token i after the cut and renormalising" },
        { sym: T`$p_i$`, means: "probability of token i before the cut" },
        { sym: T`$S$`, means: "the set of tokens that top-k or top-p keeps" },
        { sym: T`$p_j$`, means: "probability of kept token j before the cut" },
        { sym: T`$\sum_{j\in S}$`, means: "sum over the kept tokens only" },
      ],
      pitfalls: [
        {
          lead: "Cutting is not choosing",
          text: "Top-k and top-p only remove tokens. The model still samples from what is left, so two runs can differ.",
        },
      ],
      figure: "The three bars at T = 1 with a cut line: the dropped bar greys out and the kept bars grow to sum to one.",
    },
    {
      label: "Entropy and token loss",
      points: [
        "Entropy measures how spread out the next-token distribution is.",
        "At T = {{s.t05.T}}, {{s.t1.T}} and {{s.t2.T}} it is {{f.t05.entropy}}, {{f.t1.entropy}} and {{f.t2.entropy}} nats.",
        "Token loss is minus the natural log of the probability given to the right token.",
        "For {{s.trueWord}} at {{f.next.trueProb}} it is {{f.next.trueLoss}}.",
      ],
      formula: T`H=-\sum_i p_i\ln p_i\qquad L=-\ln p_{\text{right}}`,
      inWords: "entropy is the average surprise of the whole distribution; loss is the surprise at the token that actually came.",
      symbols: [
        { sym: T`$H$`, means: "entropy of the next-token distribution, in nats" },
        { sym: T`$\sum_i$`, means: "sum over every token i of the distribution" },
        { sym: T`$p_i$`, means: "probability of token i" },
        { sym: T`$\ln$`, means: "natural logarithm" },
        { sym: T`$L$`, means: "token loss at one position" },
        { sym: T`$p_{\text{right}}$`, means: "probability the model gave the token that really came next" },
      ],
      figure: "Three distributions from sharp to flat with their entropy printed under each, and one bar marked as the right token with its loss.",
    },
    {
      label: "Remember",
      points: [
        "A predictive model picks a label; a generative model writes new content.",
        "Training predicts the next token; generation repeats that step in a loop.",
        "Temperature divides the logits: a low T sharpens and a high T flattens.",
        "Top-k and top-p cut the tail, then the kept probabilities are renormalised.",
        "Fluent is not the same as true.",
      ],
      figure: "A short checklist card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-1-1.js.
  intuition: {
    text: "The logits {{s.z}} become probabilities after dividing by the temperature. The top token gets {{f.t05.top}} at T = {{s.t05.T}}, {{f.t1.top}} at {{s.t1.T}} and {{f.t2.top}} at {{s.t2.T}}, while entropy rises from {{f.t05.entropy}} to {{f.t2.entropy}} nats. Drag the temperature, then choose top-k or top-p: cut tokens drop out and the rest are renormalised.",
    figure:
      "A temperature slider and a choice of no cut, top-k or top-p. A table of the three tokens with their probabilities and a kept, cut or chosen word, and a line with the entropy and the loss of the top token.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model gives tokens A, B and C the logits $z$ = {{s.z}}. Find the softmax probabilities at $T$ = {{s.t1.T}}, {{s.t05.T}} and {{s.t2.T}}, three lists of three, to four decimals. Divide the logits by $T$ before the exponential, not after. Keep full precision between steps: adding the four-decimal exponentials by hand can differ from the exact sum in the last digit. Further parts follow.`,
    steps: [
      {
        label: "Write the logits and the temperature",
        calc: T`logits $z$ = {{s.z}}
temperature $T$ = {{s.t1.T}}`,
        why: "Logits are raw scores; softmax turns them into probabilities, and T rescales them first.",
      },
      {
        label: "Divide the logits by T",
        formula: T`\dfrac{z_i}{T}`,
        inWords: "divide each logit by the temperature, one token at a time.",
        calc: T`$z_i / T$ = {{s.t1.scaled}}`,
        why: "At this temperature the logits do not change, so this run is plain softmax.",
      },
      {
        label: "Exponentiate and add up",
        formula: T`e^{z_i/T}\qquad\sum_j e^{z_j/T}`,
        inWords: "raise e to each scaled logit, then add the results of all the tokens into one total.",
        calc: T`$e^{z_i/T}$ = {{s.t1.exps}}
sum of the three exact values = {{f.t1.sum}}`,
        why: "The sum makes the probabilities add to one. Adding the printed exponentials gives {{f.t1.handSum}}, against the exact {{f.t1.sum}}; the probabilities agree to four decimals.",
      },
      {
        label: "Divide each by the sum",
        formula: T`p_i=\dfrac{e^{z_i/T}}{\sum_j e^{z_j/T}}`,
        inWords: "divide each exponential by the total, so every probability is positive and they add to one.",
        calc: T`$p_1$ = {{f.t1.exps.0}} / {{f.t1.sum}} = {{f.t1.probs.0}}
$p_2$ = {{f.t1.exps.1}} / {{f.t1.sum}} = {{f.t1.probs.1}}
$p_3$ = {{f.t1.exps.2}} / {{f.t1.sum}} = {{f.t1.probs.2}}`,
        why: "The largest logit keeps the largest share, here {{f.t1.top}}; softmax never reorders the tokens.",
      },
      {
        label: "Repeat at a lower temperature",
        formula: T`\dfrac{z_i}{T}\qquad e^{z_i/T}\qquad\sum_j e^{z_j/T}`,
        inWords: "the same three moves with the smaller temperature: divide, exponentiate, add.",
        calc: T`$T$ = {{s.t05.T}}: $z_i / T$ = {{s.t05.scaled}}
$e^{z_i/T}$ = {{s.t05.exps}}
sum of the three exact values = {{f.t05.sum}}`,
        why: "Dividing by a smaller T doubles every gap between logits before the exponential. Adding the printed exponentials gives {{f.t05.handSum}}, against the exact {{f.t05.sum}}; the probabilities agree to four decimals.",
      },
      {
        label: "Read the sharper distribution",
        formula: T`p_i=\dfrac{e^{z_i/T}}{\sum_j e^{z_j/T}}`,
        inWords: "divide each new exponential by the new total; the three probabilities again add to one.",
        calc: T`$p_1$ = {{f.t05.exps.0}} / {{f.t05.sum}} = {{f.t05.probs.0}}
$p_2$ = {{f.t05.exps.1}} / {{f.t05.sum}} = {{f.t05.probs.1}}
$p_3$ = {{f.t05.exps.2}} / {{f.t05.sum}} = {{f.t05.probs.2}}
top token: {{f.t1.top}} → {{f.t05.top}}`,
        why: "The top token gains probability, so output becomes more predictable and less varied.",
      },
      {
        label: "Raise the temperature",
        formula: T`p_i=\dfrac{e^{z_i/T}}{\sum_j e^{z_j/T}}`,
        inWords: "the same softmax with a larger temperature, which shrinks the gaps between the scaled logits.",
        calc: T`$T$ = {{s.t2.T}}: $z_i / T$ = {{s.t2.scaled}}
$e^{z_i/T}$ = {{s.t2.exps}}, sum = {{f.t2.sum}}
$p_i$ = {{s.t2.probs}}`,
        why: "A larger T narrows the gaps, so the distribution flattens and the top token loses probability.",
      },
      {
        ask: T`Part 2: at $T$ = {{s.t1.T}}, keep the top $k$ = {{k}} tokens and renormalise their probabilities.`,
        label: "Cut the tail with top-k",
        formula: T`p'_i=\dfrac{p_i}{\sum_{j\in S}p_j}\qquad(i\in S)`,
        inWords: "keep only the chosen tokens, then divide each kept probability by the kept total so they add to one again.",
        calc: T`keep {{s.kKeepNames}} and drop {{s.kDropNames}}
mass = {{f.t1.probs.0}} + {{f.t1.probs.1}} = {{f.kMass}}
$p'_i$ = {{f.t1.probs.0}} / {{f.kMass}}, {{f.t1.probs.1}} / {{f.kMass}} = {{s.kProbs}}`,
        why: "A dropped token can never be sampled, so a rare odd word cannot appear.",
      },
      {
        ask: T`Part 3: give the entropy at each temperature in nats, and the loss when the first token is right, at temperatures {{s.t1.T}} and {{s.t05.T}}.`,
        label: "Measure the spread and the loss",
        formula: T`H=-\sum_i p_i\ln p_i\qquad L=-\ln p_{\text{right}}`,
        inWords: "entropy is the average surprise over the whole distribution; loss is the surprise at the one token that was right.",
        calc: T`$-p_i\ln p_i$ at $T$ = {{s.t1.T}}: {{f.t1.entTerms.0}} + {{f.t1.entTerms.1}} + {{f.t1.entTerms.2}} = {{f.t1.entropy}}
$H$ at $T$ = {{s.t05.T}}, {{s.t1.T}} and {{s.t2.T}}: {{f.t05.entropy}}, {{f.t1.entropy}}, {{f.t2.entropy}} nats
$L$ at $T$ = {{s.t1.T}}: −ln({{f.t1.top}}) = {{f.t1.loss}}
$L$ at $T$ = {{s.t05.T}}: −ln({{f.t05.top}}) = {{f.t05.loss}}`,
        why: "A sharper distribution has lower entropy, and a likelier right token costs less loss. Adding four-decimal terms can differ from the exact entropy in the last digit.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "A made-up prompt is {{s.ctx}}, and the model must choose the next token." },
      { caption: "The tokenizer splits it into {{s.ctxCount}} tokens: {{s.ctxTokens}}." },
      { caption: "The Transformer gives each of {{n}} candidate tokens a logit: {{s.z}}." },
      { caption: "Dividing by T = {{s.t1.T}} leaves {{s.t1.scaled}}; at T = {{s.t05.T}} it gives {{s.t05.scaled}}." },
      { caption: "Softmax at T = {{s.t1.T}} gives {{s.t1.probs}}; at T = {{s.t05.T}} it sharpens to {{s.t05.probs}}." },
      { caption: "Top-k with k = {{k}} keeps {{s.kKeepNames}} ({{f.kMass}} of the mass) and renormalises them to {{s.kProbs}}." },
      { caption: "Greedy picks the most probable kept token, {{s.topName}}, with probability {{f.kTopProb}}." },
      { caption: "The chosen token joins the prompt and the loop starts again with a longer context." },
    ],
  },
  check: [
    {
      q: "The logits {{s.z}} give the top token {{f.t1.top}} at T = {{s.t1.T}}. What happens to that probability when T falls to {{s.t05.T}}?",
      options: [
        "It stays at {{f.t1.top}}, because temperature never changes the probabilities",
        "It falls to {{f.t2.top}}, because a smaller T flattens the distribution",
        "It rises to {{f.t05.top}}, because dividing by a smaller T widens the gaps",
        "It becomes equal to the other tokens, because a lower T evens them out",
      ],
      answer: 2,
      why: [
        "Not correct: T rescales the logits before softmax, so the probabilities do change; only the order of the tokens stays.",
        "Not correct: {{f.t2.top}} is the value at T = {{s.t2.T}}. A smaller T sharpens the distribution; a larger T flattens it.",
        "Correct: the logits become {{s.t05.scaled}} and softmax gives {{s.t05.probs}}, so the top token rises from {{f.t1.top}} to {{f.t05.top}}.",
        "Not correct: equal probabilities need a very high T. A low T widens the gaps instead.",
      ],
    },
    {
      q: "A spam filter labels an email Spam, and a writing assistant drafts a reply to the same email. Which statement is right?",
      options: [
        "The filter predicts a label; the assistant generates new text",
        "Both are predictive models, since each one takes an email as its input",
        "The filter is generative, since it creates the label Spam from the email",
        "Both are generative models, since both are built from neural networks",
      ],
      answer: 0,
      why: [
        "Correct: a predictive model learns the label given the input, and a generative model learns to produce new content given its context.",
        "Not correct: the assistant does not choose a label for the email; it writes a new sequence.",
        "Not correct: producing a label from a fixed set is prediction. A generative model produces new content.",
        "Not correct: the architecture does not decide the type. What the model outputs does: a label or new content.",
      ],
    },
    {
      q: "A model has produced one token of its reply. What does it do next?",
      options: [
        "It stops, because each prompt gets exactly one token in reply",
        "It rewrites the whole prompt after updating all the weights",
        "It keeps the probabilities and throws the chosen token away",
        "It appends the token to the prompt and predicts the next",
      ],
      answer: 3,
      why: [
        "Not correct: a reply usually takes many tokens, and each one needs its own pass through the model.",
        "Not correct: the weights do not change during generation; only the text the model reads grows.",
        "Not correct: the chosen token is kept; it becomes part of the context for the next step.",
        "Correct: generation is a loop, so every new token joins the prompt and the next one is predicted from the longer context.",
      ],
    },
    {
      q: "Top-k with k = {{k}} is applied to the probabilities {{s.t1.probs}}. What does it do?",
      options: [
        "It keeps all {{n}} tokens but lowers the smallest one",
        "It drops {{s.kDropNames}} and renormalises the kept two to {{s.kProbs}}",
        "It drops {{s.kDropNames}} and leaves the kept probabilities unchanged, so they sum to {{f.kMass}}",
        "It keeps only the top token and gives it probability one",
      ],
      answer: 1,
      why: [
        "Not correct: top-k removes tokens outright; it does not adjust the smallest one.",
        "Correct: the kept mass is {{f.kMass}}, and dividing each kept probability by it gives {{s.kProbs}}.",
        "Not correct: unchanged probabilities would sum to {{f.kMass}}, not to one. They are renormalised.",
        "Not correct: with k = {{k}} two tokens stay; keeping only one would need k = 1.",
      ],
    },
    {
      q: "The logits {{input.z1}}, {{input.z2}} and {{input.z3}} are divided by a temperature of {{input.T}} before softmax. What probability does the first token get?",
      compute: true,
      options: [
        "Multiply the logits by the temperature, then apply softmax",
        "Divide the logits by the temperature, then apply softmax",
        "Take the first logit over the sum of the logits, with no softmax",
        "Apply softmax to the logits and ignore the temperature",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.mult}} comes from multiplying by T, which sharpens the distribution instead of flattening it.",
        "Correct: the logits become {{s.altScaled}}, and softmax gives {{f.alt.right}} for the first token.",
        "Not correct: {{f.alt.raw}} is a plain share of the raw logits. Softmax uses exponentials, not the logits themselves.",
        "Not correct: {{f.alt.noT}} is the value at T = {{s.t1.T}}. Ignoring the temperature leaves the logits unscaled.",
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
          answer: "1 mark: exp(2.0) = 7.3891, exp(1.0) = 2.7183, exp(0.1) = 1.1052; the sum is 11.2125. 1 mark: divide each by the sum: 0.6590, 0.2424, 0.0986.",
          check: {
            label: "Probability of the top token at temperature 1",
            expectedKey: "top1",
            steps: ["Exponentiate each logit and add the three values.", "Divide the top token's exponential by that sum."],
          },
        },
        {
          ask: "Probabilities at T = 0.5.",
          marks: 2,
          answer: "1 mark: divide the logits by 0.5 to get [4.0, 2.0, 0.2]; exp(4.0) = 54.598, exp(2.0) = 7.389, exp(0.2) = 1.2214; the sum is 63.2084. 1 mark: probabilities 0.8638, 0.1169, 0.0193.",
          check: {
            label: "Probability of the top token at temperature 0.5",
            expectedKey: "top05",
            steps: ["Divide each logit by the temperature.", "Exponentiate, add, and divide the top token's exponential by the sum."],
          },
        },
        {
          ask: "What does lowering the temperature do?",
          marks: 1,
          answer: "1 mark: lowering T sharpens the distribution: the top token rose from 0.6590 to 0.8638, so output becomes more predictable and less varied; raising T flattens it.",
        },
      ],
    },
  ],
  data: {
    logits: [2.0, 1.0, 0.1],
    temperatures: [0.5, 1, 2],
    tokenNames: ["token A", "token B", "token C"],
    // Cut settings of the worked example (top-k keeps k tokens; top-p keeps the smallest set reaching p).
    decode: { k: 2, p: 0.9 },
    // Compute-question input: not the worked example.
    examples: { compute: { z1: 3, z2: 1, z3: 0, T: 2 } },
    nextToken: { context: "The model reads", probs: [["create", 0.62], ["generate", 0.2], ["produce", 0.11], ["analyze", 0.04], ["other", 0.03]] },
    computed: {
      pT1: "softmax([2.0, 1.0, 0.1]) = [0.6590, 0.2424, 0.0986]",
      pT05: "softmax([4.0, 2.0, 0.2]) = [0.8638, 0.1169, 0.0193]",
      pT2: "softmax([1.0, 0.5, 0.05]) = [0.5017, 0.3043, 0.1940]",
      expSums: "exp(2) + exp(1) + exp(0.1) = 11.2125",
    },
  },
};
