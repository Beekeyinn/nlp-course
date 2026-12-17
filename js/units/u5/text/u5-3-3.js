// 5.3.3 Scaling and emerging trends. Plain data, no DOM. Arithmetic only.
const T = String.raw;

export const subject = {
  id: "u5-3-3",
  title: "Scaling and emerging trends",
  theory: [
    {
      label: "Scaling",
      points: [
        "Foundation models improve smoothly as parameters, training data and compute grow.",
        "Test loss falls roughly as a power law in each (Kaplan et al. 2020).",
        "This predictability encouraged ever larger models, and abilities such as few-shot prompting, doing a task from a few examples in the prompt, were reported to appear only at larger scales (Wei et al. 2022).",
      ],
      pitfalls: [
        { lead: "Bigger is not automatically better.", text: "Gains follow a curve with a cost: more compute, energy and money. Data quality and the data-to-parameter balance can matter as much as size." },
      ],
      figure: "Log-log plot of loss against compute, a straight falling line; markers for small, medium, large models sit on it.",
    },
    {
      label: "Compute-optimal scaling",
      points: [
        "For a fixed budget, parameters and data should grow together.",
        "The Chinchilla result (Hoffmann et al. 2022) works out to about 20 training tokens per parameter.",
        "Training cost is roughly 6 × parameters × tokens.",
        "For 7 billion parameters and 140 billion tokens that is about 5.88 × $10^{21}$ floating-point operations.",
      ],
      formula: T`C\approx 6\,N\,D,\qquad D\approx 20\,N
r=\dfrac{D}{N}
\text{number}=m\times10^{k}`,
      inWords: "training compute is six operations per parameter per token; $r = D/N$ is about twenty; any number is $m \\times 10^{k}$.",
      symbols: [
        { sym: "$C$", means: "training compute, in floating-point operations" },
        { sym: "$N$", means: "number of parameters" },
        { sym: "$D$", means: "number of training tokens" },
        { sym: "$r$", means: "tokens per parameter, $D/N$: the ratio the rule of thumb fixes" },
        { sym: "$m$", means: "the number in front of a power of ten" },
        { sym: "$k$", means: "the power of ten, a whole number" },
      ],
      pitfalls: [
        { lead: "Rules of thumb are approximations.", text: "6ND is an approximate operation count and 20 tokens per parameter is a rule of thumb read off fitted runs. Say about, show the arithmetic, and do not quote them as laws." },
      ],
      figure: "A budget bar split into model size and data size; sliding it shows loss lowest where both are balanced.",
    },
    {
      label: "Mixture of experts",
      points: [
        "A sparse mixture of experts (MoE) replaces one feed-forward layer by several expert layers and a router.",
        "The router picks one or a few experts for each token.",
        "With 8 experts and the top 2 used, only 2/8 = 25% of the expert weights run per token.",
        "Capacity grows without matching compute.",
      ],
      formula: T`p_i=\dfrac{e^{s_i} }{\sum_{j}e^{s_j} },\qquad \text{share}=\dfrac{K}{E}
w_i=\dfrac{p_i}{\sum_{j\in\text{top} }p_j}`,
      inWords: "a softmax turns router scores into probabilities; the share of expert weights that run is experts used over all experts; $w_i$ renormalises the chosen ones.",
      symbols: [
        { sym: "$s_i, s_j$", means: "router score of expert i for this token, or of any expert j in the sum" },
        { sym: "$p_i, p_j$", means: "router probability of expert i, or of any chosen expert j in the sum" },
        { sym: "$w_i$", means: "weight of a chosen expert i: its probability divided by the chosen probabilities' sum" },
        { sym: "$e$", means: "Euler's number: $e^{s_i}$ turns a score into a positive number" },
        { sym: "$j$", means: "any expert in a sum" },
        { sym: "$E$", means: "number of experts" },
        { sym: "$K$", means: "number of experts that run for each token" },
      ],
      pitfalls: [
        { lead: "MoE does not shrink the model.", text: "All experts still sit in memory. What drops is the compute per token, because only the chosen experts run." },
      ],
      figure: "A token enters a router, three of eight expert boxes light up, outputs combine; the dim experts stay idle.",
    },
    {
      label: "Multimodal models",
      points: [
        "Multimodal models take more than one kind of input, such as text, images, audio and video.",
        "Each modality is often tokenized by its own front end, then a shared Transformer backbone processes all tokens.",
        "Gemini is an example of a multimodal model.",
        "Multimodality and mixture of experts solve different problems and can be used together.",
      ],
      pitfalls: [
        { lead: "Multimodal is not a mixture of experts.", text: "One handles more kinds of input, the other splits computation inside the network. They are independent ideas." },
      ],
      figure: "Four input strips (text, image, audio, video) each with its own tokenizer, merging into one shared backbone box with one output.",
    },
    {
      label: "Longer context and faster inference",
      points: [
        "Efficiency work lets models read longer inputs and answer faster.",
        "FlashAttention reorders the attention computation to use memory better.",
        "Grouped-query attention shares key and value heads to shrink the KV cache.",
        "Quantisation stores weights in fewer bits.",
      ],
      figure: "Four small cards (FlashAttention, grouped-query attention, KV cache, quantisation), each pointing at the cost it reduces: memory or latency.",
    },
    {
      label: "Beyond a single model",
      points: [
        "Practical systems wrap a model with retrieval, tools and agents.",
        "Open-weight models can give more control and privacy, because they can be run on your own hardware.",
        "Model names change quickly, so learn the families and ideas, not the list.",
        "Cost and energy limits return in Unit 9.",
      ],
      figure: "Model box surrounded by retrieval, tools, memory and an approval gate, drawn as a system rather than a single model.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u5-3-3.js.
  intuition: {
    text: T`At about {{tokensPerParam}} tokens per parameter, doubling the parameters doubles the tokens and makes the training operations {{dbl.ratio}} times as large, because the budget multiplies the two. A mixture of experts saves differently: the router picks the top {{topK}} of {{experts}} experts for each token, so {{s.sharePct}} percent of the expert weights run, yet all {{experts}} stay in memory. For {{c.N}} parameters the budget is $ {{s.Cmant}} \times {{base}}^{{{Cexp}}}$ operations.`,
    figure: "Two blocks. First: a slider on a log scale (with a number box) for the parameter count in billions; it prints the parameters, the tokens at about 20 per parameter, and the operations as a mantissa and an exponent. Second: sliders for the number of experts and for how many run per token, a row of expert squares (filled = runs, hollow dashed = idle) above a row that shows all experts held in memory, and the printed share. Every number is printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model has {{c.N}} parameters and is trained on about {{tokensPerParam}} tokens per parameter. With $C \approx {{opsPerToken}}\,N\,D$, find the training tokens $D$ and the training compute $C$. Write $N$, $D$ and $C$ as a number times a power of ten, and give $C$ in standard form: one digit before the point. Trap: add the exponents when you multiply powers of ten. Further parts follow.`,
    steps: [
      {
        label: "Tokens from the model size",
        formula: T`D=r\,N`,
        inWords: "the data size is the tokens per parameter times the number of parameters.",
        calc: T`$N$ = {{c.N}} parameters
$r$ = {{tokensPerParam}} tokens per parameter
$D$ = {{tokensPerParam}} × $N$ = {{tokensPerParam}} × {{c.N}} = {{c.D}} tokens`,
        why: "The rule of thumb gives the data size from the model size, so the two grow together. The example size is the round size class of LLaMA-7B, the model whose layers the T5 and LLaMA topic counted.",
      },
      {
        label: "Write both in scientific form",
        formula: T`\text{number}=m\times{{base}}^{k}`,
        inWords: "write each number as a front number times ten to a whole-number power.",
        calc: T`$N$ = $ {{s.Nmant}} \times {{base}}^{{{Nexp}}}$
$D$ = $ {{s.Dmant}} \times {{base}}^{{{Dexp}}}$`,
        why: "Counting powers of ten is easier and safer than counting zeros.",
      },
      {
        label: "Training compute: multiply the numbers, add the exponents",
        formula: T`C\approx {{opsPerToken}}\,N\,D
(m_1\times{{base}}^{k_1})(m_2\times{{base}}^{k_2})=m_1m_2\times{{base}}^{k_1+k_2}`,
        inWords: "multiply the front numbers and add the exponents.",
        calc: T`$C$ = {{opsPerToken}} × $N$ × $D$
{{opsPerToken}} × {{s.Nmant}} × {{s.Dmant}} = {{s.prodMant}}
{{Nexp}} + {{Dexp}} = {{expSum}}
$C$ = $ {{s.prodMant}} \times {{base}}^{{{expSum}}}$`,
        why: "Trap: the exponents add, they do not multiply: $ {{base}}^{a} \\times {{base}}^{b} = {{base}}^{a+b}$. Only the front numbers multiply.",
      },
      {
        label: "Put the result in standard form",
        formula: T`m\times{{base}}^{k}=(m/{{base}})\times{{base}}^{k+1}`,
        inWords: "divide the front number by ten and raise the exponent by one, until one digit is left before the point.",
        calc: T`$ {{s.prodMant}} \times {{base}}^{{{expSum}}}$ = $ {{s.Cmant}} \times {{base}}^{{{Cexp}}}$ operations`,
        why: "Standard form keeps one digit before the point, so {{s.prodMant}} becomes {{s.Cmant}} and the exponent goes up by one.",
      },
      {
        ask: T`Chinchilla trained {{c.chinParams}} parameters on {{c.chinTokens}} tokens. Find its tokens per parameter.`,
        label: "Where about {{tokensPerParam}} tokens per parameter comes from",
        formula: T`r=\dfrac{D}{N}`,
        inWords: "divide the number of training tokens by the number of parameters.",
        calc: T`{{c.chinTokens}} tokens ÷ {{c.chinParams}} parameters = {{chinRatio}} tokens per parameter`,
        why: "The ratio is read off the paper's own model, so treat it as about {{tokensPerParam}}, not as a law.",
      },
      {
        ask: T`A router scores {{experts}} experts for one token: {{s.scores}}. Find the softmax probabilities, to four decimals.`,
        label: "Mixture of experts: scores to probabilities",
        formula: T`p_i=\dfrac{e^{s_i} }{\sum_{j}e^{s_j} }`,
        inWords: "raise e to each score, then divide each result by the total of all of them.",
        calc: T`{{experts}} experts, top {{topK}}
scores for one token: {{s.scores}}
$e^{s_i}$: {{s.exps}}
sum = {{f.routerExpSum}}
softmax: {{s.probs}}`,
        why: "Softmax turns the scores into positive numbers that add to one. Each probability is its exponential divided by the sum; printed or unrounded exponentials give the same four decimals here.",
      },
      {
        ask: T`Keep the top {{topK}} experts and renormalise their probabilities so the weights add to one.`,
        label: "Keep the top experts and renormalise",
        formula: T`w_i=\dfrac{p_i}{\sum_{j\in\text{top} }p_j}`,
        inWords: "divide each chosen probability by the total of the chosen probabilities.",
        calc: T`top {{topK}}: expert {{chosenNo.0}} = {{f.chosenProbs.0}}, expert {{chosenNo.1}} = {{f.chosenProbs.1}}
sum = {{f.keptSum}}
weights = {{f.chosenProbs.0}} / {{f.keptSum}} = {{f.weights.0}}, {{f.chosenProbs.1}} / {{f.keptSum}} = {{f.weights.1}}`,
        why: "Experts are numbered from one here. The two kept probabilities are divided by their sum so the weights add to one.",
      },
      {
        ask: T`What share of the expert weights runs for one token, and how many experts stay in memory?`,
        label: "Share of the expert weights that run",
        formula: T`\text{share}=\dfrac{K}{E}`,
        inWords: "experts used divided by all experts; all of them still sit in memory.",
        calc: T`$K$ = {{topK}} experts run per token, $E$ = {{experts}} experts
share = $K$ / $E$ = {{topK}} / {{experts}} = {{f.share}} = {{s.sharePct}}%
experts held in memory: {{experts}} of {{experts}}`,
        why: "The work per token falls with the share, but every expert still sits in memory.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Take a model with {{c.N}} parameters, so N = {{c.N}}." },
      { caption: "Multiply by {{tokensPerParam}} tokens per parameter to get the data size: D = {{c.D}} tokens." },
      { caption: "Multiply {{opsPerToken}}, N and D to get the training operations: C = $ {{s.Cmant}} \\times {{base}}^{{{Cexp}}}$." },
      { caption: "The router gives each of the {{experts}} experts one score (illustrative numbers): {{s.scores}}." },
      { caption: "Softmax turns the scores into probabilities that add to one: {{s.probs}}." },
      { caption: "Keep the top {{topK}}: expert {{chosenNo.0}} with {{f.chosenProbs.0}} and expert {{chosenNo.1}} with {{f.chosenProbs.1}}." },
      { caption: "Divide each kept probability by their sum {{f.keptSum}} to get the weights {{f.weights.0}} and {{f.weights.1}}." },
      { caption: "Add the two chosen experts' outputs scaled by those weights: {{topK}} of {{experts}} experts ran, a share of {{f.share}}." },
    ],
  },
  check: [
    {
      q: "A mixture of experts layer has {{experts}} experts and uses the top {{topK}} for each token. What does that change?",
      options: [
        "Memory and compute both fall to the share that runs, because the other experts are removed.",
        "Compute per token stays the same, because the router still sends every token through all experts.",
        "Expert-layer work per token falls to the share that runs, but memory still holds all {{experts}} experts.",
        "Memory falls to the share that runs, but compute per token stays the same as in a dense layer.",
      ],
      answer: 2,
      why: [
        "Not correct: removing experts would shrink the model, but a mixture of experts keeps all {{experts}}. Only {{topK}} of them run for a given token.",
        "Not correct: the router picks only the top {{topK}} experts for each token, so the other {{expertsIdle}} do no work for that token.",
        "Correct: only {{topK}} of {{experts}} experts run, so the expert layers do {{s.sharePct}} percent of the work per token, yet all {{experts}} stay in memory.",
        "Not correct: all {{experts}} experts stay in memory, so memory does not fall. What falls is the work per token, to the {{topK}} chosen experts.",
      ],
    },
    {
      q: T`A model has {{c.chinN}} parameters and is trained with about {{tokensPerParam}} tokens per parameter. Using $C \approx {{opsPerToken}}\,N\,D$, how many operations does training take?`,
      options: [
        "$ {{s.chinMant.0}} \\times {{base}}^{{{chinExp.0}}}$ operations",
        "$ {{s.chinMant.1}} \\times {{base}}^{{{chinExp.1}}}$ operations",
        "$ {{s.chinMant.2}} \\times {{base}}^{{{chinExp.2}}}$ operations",
        "$ {{s.chinMant.3}} \\times {{base}}^{{{chinExp.3}}}$ operations",
      ],
      answer: 3,
      why: [
        "Not correct: $ {{s.chinMant.0}} \\times {{base}}^{{{chinExp.0}}}$ takes D as {{tokensPerParam}} tokens in all. D is {{tokensPerParam}} tokens for each parameter, {{c.chinD}} tokens here.",
        "Not correct: $ {{s.chinMant.1}} \\times {{base}}^{{{chinExp.1}}}$ uses as many tokens as parameters, D = N. D should be {{tokensPerParam}} × N = {{c.chinD}}.",
        "Not correct: $ {{s.chinMant.2}} \\times {{base}}^{{{chinExp.2}}}$ is N × D with the factor {{opsPerToken}} left out. The budget is {{opsPerToken}} × N × D.",
        "Correct: {{opsPerToken}} × {{c.chinN}} × {{c.chinD}} = $ {{s.chinMant.3}} \\times {{base}}^{{{chinExp.3}}}$ operations.",
      ],
    },
    {
      q: "A mixture of experts layer has {{input.experts}} experts and the router uses the top {{input.topK}} for each token. What share of the expert weights runs for one token?",
      compute: true,
      options: [
        "Use one expert instead of the top ones",
        "Divide the experts used by all the experts",
        "Divide the experts used by the experts left over",
        "Divide all the experts by the experts used",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.one}} counts one expert out of {{input.experts}}, but the router uses the top {{input.topK}}.",
        "Correct: {{input.topK}} / {{input.experts}} = {{f.alt.share}} of the expert weights run for one token.",
        "Not correct: {{f.alt.leftOver}} divides {{input.topK}} by the {{alt.idle}} experts that do not run. The share divides by all {{input.experts}}.",
        "Not correct: {{alt.inverted}} is {{input.experts}} / {{input.topK}}, the ratio turned upside down. A share of the weights cannot exceed one.",
      ],
    },
    {
      q: T`At about {{tokensPerParam}} tokens per parameter, a team doubles the number of parameters. What happens to the training operations $C \approx {{opsPerToken}}\,N\,D$?`,
      options: [
        "They rise four times, because the tokens double along with the parameters.",
        "They double, because the budget grows in proportion to the number of parameters.",
        "They stay the same, because the constant {{opsPerToken}} in the formula does not change.",
        "They rise {{tokensPerParam}} times, because there are {{tokensPerParam}} tokens for each parameter.",
      ],
      answer: 0,
      why: [
        "Correct: the tokens follow the parameters, so N and D both double. C = {{opsPerToken}} × N × D then grows by 2 × 2 = {{dbl.ratio}} times.",
        "Not correct: doubling only the parameters would double C. But D is {{tokensPerParam}} × N, so the tokens double too and C rises {{dbl.ratio}} times.",
        "Not correct: the constant {{opsPerToken}} stays, but N and D inside the formula both change, so C does not stay the same.",
        "Not correct: {{tokensPerParam}} is the ratio of tokens to parameters, not the growth of the budget. The ratio stays {{tokensPerParam}} after doubling; C rises {{dbl.ratio}} times.",
      ],
    },
    {
      q: "A model reads text, images and audio with one shared Transformer. Does that alone make it a mixture of experts?",
      options: [
        "Yes, each kind of input gets its own expert, so the two are one idea.",
        "Yes, a router picks the front end for each kind of input, so it is a mixture.",
        "No, the two are separate ideas, so a model can use either one or both.",
        "No, a model with several input kinds has no experts, so the two exclude each other.",
      ],
      answer: 2,
      why: [
        "Not correct: a mixture of experts splits a layer into experts and a router. It is not about input types; multimodal models handle several kinds of input.",
        "Not correct: each kind of input often has its own fixed front end, with no router. A router picks experts for each token inside the network.",
        "Correct: multimodal is about which kinds of input a model takes, a mixture of experts about how a layer does its work. A model can use either one or both.",
        "Not correct: nothing stops a multimodal model from using experts. The two ideas solve different problems and can be used together.",
      ],
    },
  ],
  data: {
    scaling: { N: 7e9, tokensPerParam: 20 },
    moe: { experts: 8, topK: 2 },
    // Router scores for one token over the 8 experts: illustrative numbers, nothing is trained. Expert numbers run from 1 on the page.
    examples: { router: [0.2, 1.4, -0.5, 0.3, 2.1, -0.2, 0.0, 0.6] },
    // Published constants, never joined to a counted value. cite is author metadata and is never rendered.
    facts: {
      tokensPerParam: { value: 20, unit: "tokens per parameter", cite: "Hoffmann et al. 2022, arXiv 2203.15556, Table 3 (derived: 8.0B tokens for 400M, 3.7T for 175B; no sentence states the ratio)" },
      opsPerParamToken: { value: 6, unit: "operations per parameter per token", cite: "Hoffmann et al. 2022, section 3.3 (FLOPs(N,D) about 6ND); Kaplan et al. 2020, arXiv 2001.08361, section 2.1" },
      chinchillaParams: { value: 70e9, unit: "parameters", cite: "Hoffmann et al. 2022, arXiv 2203.15556, section 1 (Chinchilla: 70B parameters)" },
      chinchillaTokens: { value: 1.4e12, unit: "tokens", cite: "Hoffmann et al. 2022, arXiv 2203.15556, section 1 (1.4 trillion tokens)" },
    },
    computed: {
      tokens: "20 * 7e9 = 1.4e11",
      flops: "6 * 7e9 * 1.4e11 = 5.88e21",
      activeShare: "2 / 8 = 0.25",
    },
  },
};
