// 5.2.1 BERT and RoBERTa. Plain data, no DOM. Theory and pitfalls; size numbers from js/core/lm.js modelParams.
const T = String.raw;

export const subject = {
  id: "u5-2-1",
  title: "BERT and RoBERTa",
  theory: [
    {
      label: "Encoder-only",
      points: [
        "BERT stands for Bidirectional Encoder Representations from Transformers.",
        "It stacks only encoder blocks, so every token attends to every other token.",
        "The output is one contextual vector per token, which suits understanding tasks such as classification, tagging and retrieval, not generation.",
      ],
      formula: T`\text{reads}=n\times n
a_{ij}=\mathrm{softmax}_j\!\Big(\dfrac{x_i\cdot x_j}{\sqrt{d_{\mathrm{model} } }}\Big),\qquad h_i=\sum_j a_{ij}\,x_j`,
      inWords: "every token reads every token, n by n reads in all; each output vector blends the input vectors, weighted by how well the two tokens match.",
      symbols: [
        { sym: "$n$", means: "number of tokens in the input" },
        { sym: "$i, j$", means: "positions of two tokens: i is the one reading, j the one read" },
        { sym: "$x_i, x_j$", means: "input vectors of tokens i and j" },
        { sym: "$a_{ij}$", means: "attention weight: the share of its reading that token i gives to token j" },
        { sym: "$d_{\\mathrm{model} }$", means: "model width: the length of each token vector" },
        { sym: "$h_i$", means: "output vector of token i, the blend of the input vectors" },
      ],
      pitfalls: [
        { lead: "BERT is not a generator.", text: "It predicts hidden words from both sides. Use a decoder-only model such as GPT to write text." },
      ],
      figure: "Row of tokens above a stack of encoder blocks with full all-to-all arrows (blue), one output vector per token coming out the top.",
    },
    {
      label: "Input format",
      points: [
        "BERT reads [CLS] sentence A [SEP] sentence B [SEP].",
        "Each token's input is the sum of three vectors: token embedding, segment embedding (A or B) and position embedding.",
        "The final vector at [CLS] summarises the pair and feeds a classifier.",
      ],
      formula: T`x_i=E_{\mathrm{token} }(w_i)+E_{\mathrm{segment} }(s_i)+E_{\mathrm{position} }(i)`,
      inWords: "three lookup tables are added, so each input vector carries what the word is, which sentence it is in and where it sits.",
      symbols: [
        { sym: "$x_i$", means: "input vector of token i" },
        { sym: "$E_{\\mathrm{token} }(w_i)$", means: "row of the token table for the word $w_i$ at position i" },
        { sym: "$E_{\\mathrm{segment} }(s_i)$", means: "row of the segment table: A or B, the sentence token i is in" },
        { sym: "$E_{\\mathrm{position} }(i)$", means: "row of the position table for position i" },
      ],
      figure: "Three stacked rows of small vectors (token, segment, position) adding down into one input row; the [CLS] slot at the left highlighted.",
    },
    {
      label: "Two pretraining tasks",
      points: [
        "Masked language modelling hides about 15% of tokens and predicts them: “The cat sat on the [MASK]” has the answer “mat”.",
        "Next-sentence prediction (NSP) asks whether sentence B follows sentence A.",
        "Together they teach word-level and sentence-pair relations.",
      ],
      formula: T`z_c=h_i\cdot e_c,\qquad p=\mathrm{softmax}(z)`,
      inWords: "score each candidate word by matching its vector against the output at the [MASK]; softmax turns the scores into probabilities.",
      symbols: [
        { sym: "$h_i$", means: "output vector at the [MASK] position i" },
        { sym: "$c$", means: "a candidate word from the word list" },
        { sym: "$e_c$", means: "vector of the candidate word c" },
        { sym: "$z_c$", means: "score of the candidate word c" },
        { sym: "$z$", means: "all the scores, one per candidate word" },
        { sym: "$p$", means: "probabilities of the candidate words, adding up to 1" },
      ],
      figure: "Left: sentence with [MASK] and mat arriving as the prediction. Right: two sentences with a yes/no badge for whether B follows A.",
    },
    {
      label: "Fine-tuning",
      points: [
        "Fine-tuning adds a small head on the pretrained encoder and trains briefly on labelled data.",
        "Classification reads the [CLS] vector; tagging, such as NER, reads each token vector.",
        "Question answering predicts the start and end of the answer span.",
        "The BERT paper searched a small range of learning rates and 2 to 4 epochs.",
      ],
      figure: "One encoder drawn three times, each with a different head: [CLS] to class label, every token to a tag, two pointers marking an answer span.",
    },
    {
      label: "Size",
      points: [
        "BERT-base has 12 layers, width 768 and 12 attention heads, so each head has width 64.",
        "Counting attention, feed-forward and word embeddings gives 108,375,552 numbers.",
        "That count leaves out biases, norm weights, the position and segment tables and the pooler. The published size is about 110 million.",
        "BERT-large has 24 layers, width 1024 and 16 heads, about 340 million.",
      ],
      formula: T`d_{\mathrm{head} }=\dfrac{d_{\mathrm{model} } }{H}=\dfrac{768}{12}=64
P\approx L\,(4\,d_{\mathrm{model} }^{2}+2\,d_{\mathrm{model} }\,d_{\mathrm{ff} })
{}+V\,d_{\mathrm{model} }`,
      inWords: "the model width is split evenly across the heads, so each head works on a 64-number slice; the count adds attention, feed-forward and embedding numbers.",
      symbols: [
        { sym: "$d_{\\mathrm{head} }$", means: "width of one attention head" },
        { sym: "$d_{\\mathrm{model} }$", means: "model width: the length of each token vector" },
        { sym: "$H$", means: "number of attention heads" },
        { sym: "$P$", means: "counted number of weights in the model" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$d_{\\mathrm{ff} }$", means: "feed-forward width: the size of the wide hidden layer" },
        { sym: "$V$", means: "vocabulary size: the number of tokens in the word list" },
      ],
      pitfalls: [
        { lead: "Base versus large.", text: "Base is 12 layers, 768 wide, 12 heads, about 110 million. Large is 24, 1024, 16, about 340 million. Do not swap them." },
      ],
      figure: "Two stacks drawn to scale, base 12 layers and large 24 layers, parameter counts printed beside them.",
    },
    {
      label: "Limits",
      points: [
        "Input is at most 512 tokens.",
        "It is not built to generate text, since it fills blanks rather than writing left to right.",
        "[MASK] appears in pretraining but never in later tasks.",
        "Pretraining is costly, and only the masked tokens teach the model in each pass.",
      ],
      pitfalls: [
        { lead: "The 512-token limit is real.", text: "A long document has to be cut into pieces or summarised before BERT reads it. Say this when asked about long-text tasks." },
      ],
      figure: "Four warning chips (512-token cap, no generation, [MASK] mismatch, 15% signal), each lighting an arrow back to the cause in the design.",
    },
    {
      label: "RoBERTa and other variants",
      points: [
        "RoBERTa keeps BERT's architecture but trains it better: more data, longer, larger batches, dynamic masking, no next-sentence task.",
        "Dynamic masking draws a fresh random mask each time.",
        "In its paper, it scores higher on the same benchmarks.",
        "DistilBERT is a smaller, faster model distilled from BERT; multilingual BERT is covered in Unit 7.",
      ],
      pitfalls: [
        { lead: "RoBERTa is not a new architecture.", text: "It is the same encoder with a better training recipe. Name the changes: more data, longer training, dynamic masking, no NSP." },
      ],
      figure: "BERT box and RoBERTa box with the same shape; a list of changed training settings between them, ticked or struck out.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u5-2-1.js.
  intuition: {
    text: "BERT hides a word and fills it from both sides. In the full grid of {{n}} tokens the [MASK] row reads {{n}} of them, and the grid holds {{pairs}} reads in all. A layer shares its width {{dModel}} among the heads: {{heads}} heads leave {{headWidth}} numbers each, and the learned numbers in the attention block stay {{c.attn}} for any head count.",
    figure: "A slider for the number of heads (only counts that divide the width) and a radio group for the hidden word. A bar of the model width cut into one slice per head, printed head width, the count of learned numbers in the attention block and score numbers. A full mask grid for the sentence with the hidden word's row framed and the left, itself and right counts printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`One BERT token has the toy rows token {{s.token}}, segment {{s.segment}} and position {{s.position}}. Add the three rows entry by entry to get the input vector $x_i$, as whole numbers. Further parts follow.`,
    steps: [
      {
        label: "Look up the three rows",
        calc: T`token row: {{s.token}}
segment row: {{s.segment}}
position row: {{s.position}}`,
        why: "Each lookup table gives one toy row for the token: what it is, which sentence it is in and where it sits.",
      },
      {
        label: "Add the rows",
        formula: T`x_i=E_{\mathrm{token} }(w_i)+E_{\mathrm{segment} }(s_i)+E_{\mathrm{position} }(i)`,
        inWords: "add the three rows entry by entry; the sum keeps the length of its rows.",
        calc: T`{{input.token.0}} + {{input.segment.0}} + {{input.position.0}} = {{x.0}}
{{input.token.1}} + {{input.segment.1}} + {{input.position.1}} = {{x.1}}
{{input.token.2}} + {{input.segment.2}} + {{input.position.2}} = {{x.2}}
{{input.token.3}} + {{input.segment.3}} + {{input.position.3}} = {{x.3}}
input vector $x_i$ = {{s.x}}`,
        why: "Trap: do not join the rows end to end. That would make a vector three times as long; adding keeps the width fixed.",
      },
      {
        ask: T`Run the toy encoder on “{{s.sentence}}”: score one token, then note the [MASK] weights, output row and best word.`,
        label: "Hide a word and read both sides",
        formula: T`\text{reads}=n\times n`,
        inWords: "every token reads every token, so the grid has n rows of n reads.",
        calc: T`The last word is replaced by [MASK]: {{s.sentence}}
$n$ = {{n}} tokens
toy input rows $x_j$ = word row + position encoding, with no segment row
Full grid: {{n}} × {{n}} = {{pairs}} reads, so no cell is blocked.`,
        why: "BERT reads every position, so the hidden word can use the tokens around it.",
      },
      {
        label: "Read the [MASK] row",
        formula: T`a_{ij}=\mathrm{softmax}_j\!\Big(\dfrac{x_i\cdot x_j}{\sqrt{d_{\mathrm{model} } }}\Big)
h_i=\sum_j a_{ij}\,x_j`,
        inWords: "match token i against every token, scale, and turn the scores into weights; the output is the weighted blend of the vectors.",
        calc: T`$i$ = {{n}}, the [MASK] token; toy vector width {{toyWidth}} (BERT-base has $d_{\mathrm{model} }$ = {{dModel}})
$x_1$ = {{s.rows.0}}
$x_2$ = {{s.rows.1}}
$x_3$ = {{s.rows.2}}
$x_4$ = {{s.rows.3}}
$x_5$ = {{s.rows.4}}
$x_6$ = {{s.rows.5}}, the [MASK] row
score for token 1: $x_6 \cdot x_1$ / √{{toyWidth}} = {{s.dot1}} / {{s.rootW}} = {{s.score1}}
values from the toy run: attention weights of token {{n}} = {{s.maskWeights}}
values from the toy run: output row $h_i$ = {{s.hidden}}`,
        why: "The other five scores are found the same way, then softmax makes the weights. Only the [MASK] row is used to guess the hidden word.",
      },
      {
        label: "Score every word",
        formula: T`z_c=h_i\cdot e_c`,
        inWords: "multiply the output row by a candidate's vector entry by entry, then add.",
        calc: T`$h_i \cdot e_c$ for each of the {{famVocab}} toy word vectors
largest score: {{fam.best}} = {{f.bestLogit}}`,
        why: "The dot product is large when two vectors have large entries in the same places.",
      },
      {
        label: "Turn the scores into probabilities",
        formula: T`p=\mathrm{softmax}(z)`,
        inWords: "raise e to each score and divide by the total, so the probabilities add up to 1.",
        calc: T`softmax over the {{famVocab}} scores
{{fam.best}}: {{f.pBest}}`,
        why: "The toy vectors are hand-set, so this shows the steps and not what BERT has learned.",
      },
      {
        ask: T`Split the width {{dModel}} among {{heads}} heads, then count BERT-base: {{layers}} layers, feed-forward width {{dff}}, {{c.vocab}} vocabulary tokens.`,
        label: "Split the width among the heads",
        formula: T`d_{\mathrm{head} }=\dfrac{d_{\mathrm{model} } }{H}`,
        inWords: "divide the model width by the number of heads.",
        calc: T`$d_{\mathrm{model} }$ = {{dModel}}, $H$ = {{heads}} heads
$d_{\mathrm{head} }$ = {{dModel}} / {{heads}} = {{headWidth}}`,
        why: "Each head works on an equal slice of the width.",
      },
      {
        label: "Count the numbers in one layer",
        formula: T`4\,d_{\mathrm{model} }^{2}+2\,d_{\mathrm{model} }\,d_{\mathrm{ff} }`,
        inWords: "four square attention matrices plus two feed-forward matrices, each counted as rows times columns.",
        calc: T`$d_{\mathrm{model} }$ = {{dModel}}, $d_{\mathrm{ff} }$ = {{dff}}
attention: 4·{{dModel}}·{{dModel}} = {{c.attn}}
feed-forward: 2·{{dModel}}·{{dff}} = {{c.ff}}
one layer: {{c.attn}} + {{c.ff}} = {{c.perLayer}}`,
        why: "Trap: this is one layer only, so the whole-model count multiplies it by the number of layers. Biases and norm weights are left out.",
      },
      {
        ask: T`Compare the count with the published size of BERT-base, about {{publishedMillions.base}} million.`,
        label: "Count the whole model",
        formula: T`P\approx L\,(4\,d_{\mathrm{model} }^{2}+2\,d_{\mathrm{model} }\,d_{\mathrm{ff} })
{}+V\,d_{\mathrm{model} }`,
        inWords: "layers times one layer's numbers, plus one vector of model width for every vocabulary token.",
        calc: T`$L$ = {{layers}}, $V$ = {{c.vocab}}
{{layers}} layers: {{layers}}·{{c.perLayer}} = {{c.body}}
word embeddings: {{c.vocab}}·{{dModel}} = {{c.emb}}
counted total: {{c.body}} + {{c.emb}} = {{c.total}}
published size, about {{publishedMillions.base}} million`,
        why: "The count covers only the large matrices (attention, feed-forward and word embeddings), so it sits a little below the published size.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Each of the {{n}} tokens becomes a row of {{toyWidth}} numbers, and the last token is swapped for the [MASK] row." },
      { caption: "Add the position row to each token row; the shape stays {{n}} by {{toyWidth}}." },
      { caption: "Every token reads every token, giving a {{n}} by {{n}} grid of weights; the [MASK] row weights are {{s.maskWeights}}." },
      { caption: "Take the [MASK] row of the attention output: h = {{s.hidden}}." },
      { caption: "Dot h with each of the {{famVocab}} word vectors; the largest score is {{fam.best}} at {{f.bestLogit}}." },
      { caption: "Softmax turns the scores into probabilities; in this toy the highest is {{fam.best}} at {{f.pBest}}." },
    ],
  },
  check: [
    {
      q: "In BERT, the input vector of one token is the sum of three lookup rows. Which three?",
      options: [
        "The word row, the [CLS] row and the [SEP] row",
        "The word row, the mask row and the position row",
        "The word row, the segment row and the position row",
        "The word row, the position row and the layer index row",
      ],
      answer: 2,
      why: [
        "Not correct: [CLS] and [SEP] are special tokens placed in the input, and each is looked up like any word. They are not rows added to every token.",
        "Not correct: there is no mask row added to every token. [MASK] is a token with its own word row that replaces a hidden word.",
        "Correct: the word says what the token is, the segment says which sentence it is in and the position says where it sits, as in the worked sum {{s.token}} + {{s.segment}} + {{s.position}} = {{s.x}}.",
        "Not correct: nothing about the layer is added at the input. The same input vector enters the first layer, and each layer then refines it.",
      ],
    },
    {
      q: "A team fine-tunes BERT to label every word in a sentence, for example as part of a name or not. Which outputs feed the label head?",
      options: [
        "The [CLS] vector, which summarises the whole pair",
        "The vector at the [MASK] position",
        "The start and end pointers over the text",
        "The vector of every token, one label per word",
      ],
      answer: 3,
      why: [
        "Not correct: the [CLS] vector gives one label for the whole input, as in classification. Tagging needs one label per word.",
        "Not correct: [MASK] appears in pretraining but never in later tasks, so no vector there is read.",
        "Not correct: start and end pointers are the head for question answering, which marks one span and not a label for each word.",
        "Correct: tagging reads each token's own vector and gives it a label, so there is one label for every word.",
      ],
    },
    {
      q: "A model has width {{input.width}} and {{input.heads}} attention heads. What width does each head work on?",
      compute: true,
      options: [
        "The count of heads in the layer",
        "The width divided by the heads",
        "The full width of the model",
        "The width times the heads",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.heads}} is how many heads there are, not a width. The width {{alt.width}} is shared among them.",
        "Correct: the width is split evenly across the heads, {{alt.width}} / {{alt.heads}} = {{alt.headWidth}}.",
        "Not correct: {{alt.width}} is the whole model width. Each head gets only its share, not the full width.",
        "Not correct: {{alt.product}} multiplies instead of dividing. More heads make each slice thinner, not wider.",
      ],
    },
    {
      q: "A student wants BERT to write the next sentence of a story one word at a time. Why is BERT a poor fit?",
      options: [
        "It was trained to fill blanks, not to continue a text",
        "Its attention is causal, so it cannot see later words",
        "It outputs class labels, so it cannot score single words",
        "Its limit of {{maxTokens}} tokens is shorter than one sentence",
      ],
      answer: 0,
      why: [
        "Correct: BERT is trained to fill hidden words using both sides, and it is never trained to continue a text left to right. A decoder-only model such as GPT is built for that.",
        "Not correct: BERT attends in both directions. The left-only mask belongs to decoder-only models such as GPT.",
        "Not correct: in pretraining BERT scores every word of its vocabulary for the hidden position. Class labels only come from a head added at fine-tuning.",
        "Not correct: the limit is {{maxTokens}} tokens, far more than one sentence. The problem is how BERT is trained, not how long its input can be.",
      ],
    },
    {
      q: "Which statement about RoBERTa is correct?",
      options: [
        "It is a decoder-only model built to generate text",
        "It swaps BERT's attention for recurrence on long inputs",
        "It keeps BERT's encoder and changes the training recipe",
        "It adds a second pretraining task on sentence pairs",
      ],
      answer: 2,
      why: [
        "Not correct: RoBERTa is an encoder like BERT, so it fills hidden words and does not generate text.",
        "Not correct: RoBERTa uses the same self-attention encoder. The change is in the training, not in the layers.",
        "Correct: in its paper the same encoder is trained on more data, for longer, with larger batches and dynamic masking, and without the next-sentence task.",
        "Not correct: RoBERTa drops the next-sentence task, the sentence-pair task BERT used, instead of adding one.",
      ],
    },
  ],
  data: {
    preset: "bert",
    base: { layers: 12, dModel: 768, heads: 12, dff: 3072, vocab: 30522 },
    large: { layers: 24, dModel: 1024, heads: 16 },
    maskedExample: { text: "The cat sat on the [MASK].", answer: "mat" },
    maxTokens: 512,
    examples: {
      // One token's input vector. Toy integer rows of width 4; real BERT rows are 768 wide and learned.
      input: { token: [2, 0, 1, 3], segment: [1, 1, 0, 0], position: [0, 2, 1, 1] },
      // famForward("bert") swaps the LAST token for [MASK] whatever it is; every word must be in FAM_WORDS.
      tokens: ["the", "cat", "sat", "on", "the", "mat"],
    },
    // Published constants, author metadata. cite is never rendered.
    facts: {
      bertBasePublished: { value: 110e6, unit: "parameters", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3 (BERT-base)" },
      bertLargePublished: { value: 340e6, unit: "parameters", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3 (BERT-large)" },
      maskShare: { value: 0.15, unit: "share of WordPiece tokens", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3.1 Task 1" },
      maxTokens: { value: 512, unit: "tokens", cite: "Devlin et al. 2019, arXiv 1810.04805, appendix A.2" },
      learningRateSearch: { value: [2e-5, 5e-5], unit: "Adam learning rate", cite: "Devlin et al. 2019, arXiv 1810.04805, appendix A.3" },
      epochsSearch: { value: [2, 4], unit: "epochs", cite: "Devlin et al. 2019, arXiv 1810.04805, appendix A.3" },
    },
    computed: {
      total: "modelParams(MODEL_PRESETS.bert).total = 108,375,552",
      headWidth: "768 / 12 = 64",
    },
  },
};
