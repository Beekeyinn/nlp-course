// 4.4.2 Encoder-only, decoder-only and encoder-decoder. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-4-2",
  title: "Encoder-only, decoder-only and encoder-decoder",
  theory: [
    {
      label: "Same blocks, different pieces",
      points: [
        "Model families choose which parts of the original encoder-decoder Transformer to keep.",
        "Encoder-only keeps the encoder (BERT).",
        "Decoder-only keeps the decoder without cross-attention (GPT, Llama).",
        "Encoder-decoder keeps both (T5, translation).",
      ],
      pitfalls: [
        {
          lead: "A family is not one architecture.",
          text: "Modern models add mixture of experts, grouped-query attention, rotary positions and other changes. Do not claim every model in a family is identical.",
        },
      ],
      figure: "The original two-tower diagram with the encoder part highlighted in one panel, the decoder part (cross-attention dimmed) in a second, and both in a third; model names under each.",
    },
    {
      label: "Encoder-only",
      points: [
        "Every token attends to every other token, left and right, with no causal mask.",
        "The output is one contextual vector per token, used for classification, tagging and retrieval.",
      ],
      pitfalls: [
        {
          lead: "BERT is not a text generator.",
          text: "Its attention is bidirectional and its training hides words rather than predicting the next one. It is used for understanding tasks, not for writing text left to right.",
        },
        {
          lead: "Do not mix the two meanings of mask.",
          text: "BERT's masked language modelling hides input words; the causal mask hides future positions in the score table.",
        },
      ],
      figure: "A full 4 by 4 visibility grid (all cells open) with a sentence above it; a [MASK] chip in the sentence, and a classification head reading the first token.",
    },
    {
      label: "Decoder-only",
      points: [
        "Causal self-attention only: each token sees itself and earlier tokens.",
        "It generates text one token at a time.",
        "GPT and Llama work this way, and most chat assistants are decoder-style.",
        "The prompt sits in the same sequence as the answer.",
      ],
      pitfalls: [
        {
          lead: "Decoder-only has no cross-attention.",
          text: "There is no encoder to read, so the prompt is simply part of the sequence the causal self-attention reads.",
        },
      ],
      figure: "A lower-triangular visibility grid; a prompt followed by a generated continuation, each new token appended and re-fed.",
    },
    {
      label: "Encoder-decoder",
      points: [
        "An encoder reads the whole source.",
        "A decoder writes the target with causal self-attention and cross-attention to the encoder.",
        "This suits tasks that turn one text into another: translation and summarisation.",
        "T5 casts every task as text in, text out.",
      ],
      pitfalls: [
        {
          lead: "Causal is about direction, not about the decoder label.",
          text: "A decoder in an encoder-decoder model uses both a causal mask and cross-attention. A decoder-only model uses the causal mask only.",
        },
      ],
      figure: "Two towers: source sentence enters the encoder (open grid), the decoder (triangular grid) reads it through a rectangular cross-attention grid; output text emerges.",
    },
    {
      label: "Encoder-only objective: masked language modelling",
      points: [
        "BERT chooses {{mlmPct}}% of the input tokens: {{mlmSplit.0}}% become [MASK], {{mlmSplit.1}}% a random word and {{mlmSplit.2}}% stay as they are.",
        "The model recovers the chosen tokens from the words on both sides.",
        "For {{mlmN}} tokens that is {{mlmChosen}} chosen: {{mlmMask}}, {{mlmRandom}} and {{mlmKeep}}.",
        "Next-sentence prediction (does B follow A?) was dropped by later models such as RoBERTa.",
      ],
      formula: T`\mathcal{L}_{\mathrm{MLM}}=-\sum_{i\in M}\log p\big(x_i\mid\tilde{x}\big)`,
      inWords: "add up the surprise at each hidden word, read from the corrupted text.",
      symbols: [
        { sym: "$\\mathcal{L}_{\\mathrm{MLM}}$", means: "masked-language-model loss: the training penalty to minimise" },
        { sym: "$\\sum_{i\\in M}$", means: "add up the terms over every hidden position i" },
        { sym: "$M$", means: "the set of positions that were hidden" },
        { sym: "$\\log$", means: "natural logarithm, which turns a probability into a surprise score" },
        { sym: "$p(\\cdot)$", means: "probability the model gives to the word in brackets" },
        { sym: "$x_i$", means: "the original word at position i" },
        { sym: "$\\mid$", means: "read as given: the condition that follows is already known" },
        { sym: "$\\tilde{x}$", means: "the corrupted text, with the hidden words replaced by a mask symbol" },
      ],
      pitfalls: [
        {
          lead: "Few tokens are scored.",
          text: "Only the chosen positions give a training signal, so one pass teaches less per token than next-token prediction, where every position is scored.",
        },
      ],
      figure: "A sentence with two words replaced by [MASK] chips and the two answers under them.",
    },
    {
      label: "Decoder-only objective: causal language modelling",
      points: [
        "Predict each token from the tokens before it, behind the causal mask.",
        "Every position is a training example, so a text of n tokens gives n − 1 predictions.",
        "Generation repeats the same step: pick the next token, append it, go again.",
      ],
      formula: T`\mathcal{L}_{\mathrm{CLM}}=-\sum_{t}\log p\big(x_t\mid x_{<t}\big)`,
      inWords: "add up the surprise at each next token, given all the tokens before it.",
      symbols: [
        { sym: "$\\mathcal{L}_{\\mathrm{CLM}}$", means: "causal-language-model loss: the training penalty to minimise" },
        { sym: "$\\sum_{t}$", means: "add up the terms over every position t" },
        { sym: "$\\log$", means: "natural logarithm, which turns a probability into a surprise score" },
        { sym: "$p(\\cdot)$", means: "probability the model gives to the token in brackets" },
        { sym: "$x_t$", means: "the token at position t" },
        { sym: "$\\mid$", means: "read as given: the condition that follows is already known" },
        { sym: "$x_{<t}$", means: "all tokens before position t" },
      ],
      figure: "A sentence read left to right, each token predicting the next.",
    },
    {
      label: "Encoder-decoder objective: span corruption",
      points: [
        "Chosen spans of the input are replaced by one sentinel token each: <X>, <Y>.",
        "The encoder reads the corrupted text. The decoder writes each sentinel followed by the tokens it replaced, then a last sentinel.",
        "Example: {{f.spanInput}} gives the target {{f.spanTarget}}.",
        "With {{spanTokens}} tokens and spans of {{spanLens.0}} and {{spanLens.1}}, the encoder reads {{spanInputLen}} tokens and the decoder writes {{spanTargetLen}}.",
      ],
      figure: "The corrupted sentence going into the encoder and the target spans coming out of the decoder.",
    },
    {
      label: "Who can see whom",
      points: [
        "Counting the query-key pairs that may interact shows the difference.",
        "With 4 tokens, bidirectional attention allows 16 pairs and causal attention 10.",
        "An encoder-decoder with 4 source and 4 target tokens uses 16 (encoder) + 10 (decoder) + 16 (cross).",
      ],
      formula: T`\text{bidirectional: }n^{2},\qquad \text{causal: }\dfrac{n(n+1)}{2},\qquad \text{cross: }n_q\,n_k`,
      inWords: "a full grid has n by n cells; a causal grid keeps the triangle on and below the diagonal; a cross grid is the decoder length times the source length.",
      symbols: [
        { sym: "$n$", means: "number of tokens in the sequence" },
        { sym: "$n_q$", means: "number of query tokens, the decoder length" },
        { sym: "$n_k$", means: "number of key tokens, the source length" },
        { sym: "$i$", means: "position of the query token; row i of a causal grid shows i pairs" },
      ],
      figure: "Three grids side by side with their visible-pair counts: 16, 10, and a 4 by 4 rectangle 16.",
    },
    {
      label: "Choosing a family",
      points: [
        "Classify a sentence or tag its words: encoder-only.",
        "Continue or write free text, answer in chat, follow instructions: decoder-only.",
        "Turn a source text into a target text: encoder-decoder.",
        "In practice decoder-only models now handle most tasks by prompting.",
      ],
      figure: "A three-row task table: classification, tagging, retrieval to encoder-only; open-ended generation to decoder-only; translation, summarisation to encoder-decoder.",
    },
    {
      label: "Remember",
      points: [
        "Encoder-only: bidirectional attention, masked words, understanding tasks.",
        "Decoder-only: causal attention, next-token prediction, generation and chat.",
        "Encoder-decoder: bidirectional encoder, causal decoder with cross-attention, span corruption, text in and text out.",
        "Pairs for n tokens: $n^{2}$ full, $n(n+1)/2$ causal, $n_q n_k$ cross.",
        "Mask means hidden words in BERT and hidden future positions in attention.",
      ],
      figure: "A short checklist.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-4-2.js.
  intuition: {
    text: T`Who may read whom among {{n}} tokens? Encoder-only lets every token read all {{n}}: {{fullPairs}} pairs. Decoder-only hides the future, so each token reads only itself and the tokens before it, and {{causalPairs}} of the {{fullPairs}} pairs remain. Encoder-decoder adds a cross grid of {{nTgt}} by {{nSrc}}, {{crossPairs}} pairs, so one layer of each uses {{allPairs}}.`,
    figure: "Two radio groups: model family (encoder-only, decoder-only, encoder-decoder) and query token. A real table shows each query row against its key columns, every cell saying sees or blocked, the chosen token's own cell marked. A live line names the tokens the chosen token reads and the pair totals for the family. Below it: a table comparing the three families (attention, visible pairs, pretraining objective on one example sentence, typical tasks).",
  },
  workItOut: {
    kind: "calc",
    question: T`A model reads {{n}} tokens. An encoder-decoder layer has {{nSrc}} source and {{nTgt}} target tokens. Count the query-key pairs of a full grid, a causal grid and the cross grid, the blocked causal pairs, and the total pairs in one encoder layer plus one decoder layer with its cross-attention. Further parts follow.`,
    steps: [
      {
        label: "Count the full grid",
        formula: T`n^{2}`,
        inWords: "every one of the n query tokens pairs with every one of the n key tokens.",
        calc: T`$n$ = {{n}} tokens, and every token may read every token
$n^{2}$ = {{n}}·{{n}} = {{fullPairs}}`,
        why: "A full grid has one cell for every query and key pair.",
      },
      {
        label: "Count the causal rows",
        formula: T`\sum_{i=1}^{n} i`,
        inWords: "row i of a causal grid shows i pairs; add the rows.",
        calc: T`Visible per row: {{causalRows.0}}, {{causalRows.1}}, {{causalRows.2}}, {{causalRows.3}}
{{causalRows.0}} + {{causalRows.1}} + {{causalRows.2}} + {{causalRows.3}} = {{causalPairs}}`,
        why: "Each row keeps the token itself and the tokens before it.",
      },
      {
        label: "Check with the formula",
        formula: T`\dfrac{n(n+1)}{2}`,
        inWords: "the triangle formula gives the same sum without listing the rows.",
        calc: T`$\frac{n(n+1)}{2}$ = {{n}}·{{nPlus1}} / 2 = {{causalPairs}}`,
        why: "The triangle formula gives the same count without listing the rows.",
      },
      {
        label: "Count the blocked pairs",
        formula: T`n^{2}-\dfrac{n(n+1)}{2}`,
        inWords: "the blocked pairs are the full grid minus the causal grid.",
        calc: T`{{fullPairs}} − {{causalPairs}} = {{blockedPairs}}`,
        why: "The blocked cells are the full grid minus the visible ones.",
      },
      {
        label: "Count the cross grid",
        formula: T`n_q\,n_k`,
        inWords: "every decoder token reads every source token.",
        calc: T`$n_q\,n_k$ = {{nTgt}}·{{nSrc}} = {{crossPairs}}`,
        why: "Each target token reads every source token, so the grid is target by source.",
      },
      {
        label: "Add one layer of each",
        formula: T`\text{layer pairs}=\text{encoder}+\text{decoder}+\text{cross}`,
        inWords: "the three grids are separate, so their visible pairs add.",
        calc: T`encoder {{encPairs}} + decoder {{decPairs}} + cross {{crossPairs}} = {{allPairs}}`,
        why: "The three grids are separate, so their visible pairs simply add.",
      },
      {
        ask: T`Find the masking recipe for {{mlmN}} tokens: {{mlmPct}}% chosen, split {{mlmSplit.0}}%, {{mlmSplit.1}}% and {{mlmSplit.2}}% into [MASK], random word and unchanged.`,
        label: "Masked language modelling: the recipe",
        formula: T`\text{chosen}=\text{share}\times n,\qquad \text{part}=\text{percent}\times\text{chosen}`,
        inWords: "choose a share of the tokens, then take each percentage of the chosen ones.",
        calc: T`{{mlmPct}}% of {{mlmN}} tokens: {{mlmShare}} · {{mlmN}} = {{mlmChosen}} chosen
[MASK]: {{mlmSplit.0}}% of {{mlmChosen}} = {{mlmMask}}
random word: {{mlmSplit.1}}% of {{mlmChosen}} = {{mlmRandom}}
unchanged: {{mlmSplit.2}}% of {{mlmChosen}} = {{mlmKeep}}`,
        why: "Only the chosen tokens are hidden or changed; the model is scored on all of them.",
      },
      {
        ask: T`Find the encoder input and decoder target lengths for a {{spanTokens}}-token sentence with spans of {{spanLens.0}} and {{spanLens.1}} tokens, each replaced by one sentinel.`,
        label: "Span corruption: the sizes",
        formula: T`\text{input}=n-\text{removed}+\text{sentinels},\qquad \text{target}=\text{removed}+\text{sentinels}+1`,
        inWords: "each span shrinks to one sentinel in the input; the target holds the spans, their sentinels and a last sentinel.",
        calc: T`{{spanTokens}} tokens, spans of {{spanLens.0}} and {{spanLens.1}}: {{spanCut}} removed, {{spanCount}} sentinels
encoder input: {{spanTokens}} − {{spanCut}} + {{spanCount}} = {{spanInputLen}} tokens
decoder target: {{spanCut}} + {{spanCount}} + 1 = {{spanTargetLen}} tokens`,
        why: "Each span shrinks to one sentinel in the input, and the target holds each sentinel with its span plus a last sentinel.",
      },
      {
        ask: T`Find the total loss and mean loss when the right next tokens have probabilities {{f.nextProbs.0}}, {{f.nextProbs.1}} and {{f.nextProbs.2}}.`,
        label: "Causal language modelling: the loss",
        formula: T`\text{loss}=-\dfrac{1}{\text{count}}\sum_t\log p\big(x_t\mid x_{<t}\big)`,
        inWords: "average the surprise of each right next token.",
        calc: T`probabilities of the right next tokens: {{f.nextProbs.0}}, {{f.nextProbs.1}}, {{f.nextProbs.2}}
−ln p = {{f.nextNll.0}}, {{f.nextNll.1}}, {{f.nextNll.2}}
sum = {{f.clmSum}} (exact; the rounded terms add to {{f.clmRoundedSum}}); mean = {{f.clmSum}} / {{clmCount}} = {{f.clmMean}}`,
        why: "A likely token costs little and an unlikely token costs a lot; the mean is the loss per position.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "In an encoder-only stack every token may read every token, so the full grid on {{n}} tokens has {{n}}·{{n}} = {{fullPairs}} visible pairs." },
      { caption: "A decoder-only stack uses a causal grid, which keeps the cells on and below the diagonal: {{causalRows.0}}, {{causalRows.1}}, {{causalRows.2}} and {{causalRows.3}} per row, {{causalPairs}} in all." },
      { caption: "The cells above the diagonal are blocked: {{fullPairs}} − {{causalPairs}} = {{blockedPairs}}." },
      { caption: "In an encoder-decoder model, cross-attention lets each of the {{nTgt}} target tokens read all {{nSrc}} source tokens from the encoder output: {{nTgt}}·{{nSrc}} = {{crossPairs}} pairs." },
      { caption: "One encoder layer, one decoder layer and its cross-attention grid add up: {{encPairs}} + {{decPairs}} + {{crossPairs}} = {{allPairs}}." },
    ],
  },
  check: [
    {
      q: "Which model family fits free-text generation, and which fits sentence classification?",
      options: [
        "Encoder-only for generation, decoder-only for classification.",
        "Decoder-only for generation, encoder-only for classification.",
        "Encoder-decoder for both, because it contains both towers.",
        "Decoder-only for both, because only it has attention.",
      ],
      answer: 1,
      why: [
        "Not correct: this swaps the families. An encoder-only model such as BERT is trained to recover hidden words, not to continue a text, so it does not write.",
        "Correct: a decoder-only model is trained to predict the next token, so it continues text. An encoder-only model gives every token a vector that sees both sides, which suits classification.",
        "Not correct: encoder-decoder is built to turn a source text into a target text. Writing from a prompt and classifying a sentence do not need the second tower.",
        "Not correct: every family uses attention. A decoder-only model sees only earlier tokens, while a classifier usually wants both sides of each word.",
      ],
    },
    {
      q: "Why does a decoder-only model use a causal mask?",
      options: [
        "So every token can also read the tokens that come after it.",
        "So the blocked cells can skip the softmax and save time.",
        "So the prompt and the answer use two separate attention layers.",
        "So a token cannot read later tokens it is supposed to predict.",
      ],
      answer: 3,
      why: [
        "Not correct: the mask does the opposite. It hides the tokens after the current one, so a token reads only itself and the tokens before it.",
        "Not correct: the blocked cells are set to −∞ before the softmax and still pass through it, ending with weight 0. The mask protects training, not speed.",
        "Not correct: the prompt and the answer sit in one sequence and go through the same causal self-attention layers.",
        "Correct: in training the next token is in the input. Without the mask the model would copy it instead of predicting it. For {{n}} tokens the mask hides {{blockedPairs}} of the {{fullPairs}} pairs.",
      ],
    },
    {
      q: "How does the decoder of an encoder-decoder model differ from a decoder-only model?",
      options: [
        "It adds a cross-attention step that reads the encoder's output.",
        "It drops the causal mask because the source is fully known.",
        "It uses bidirectional self-attention over the target text.",
        "It has no self-attention, only cross-attention to the source.",
      ],
      answer: 0,
      why: [
        "Correct: besides its causal self-attention it has a cross-attention step, with queries from the target and keys and values from the encoder. For {{nTgt}} target and {{nSrc}} source tokens that step adds {{crossPairs}} pairs.",
        "Not correct: the source is known but the target is not, so the target side keeps its causal mask. Only the cross-attention sees every source token.",
        "Not correct: the target is written one token at a time, so its self-attention stays causal. Bidirectional attention belongs to the encoder.",
        "Not correct: the decoder keeps its causal self-attention and adds cross-attention beside it. Without self-attention the target tokens could not read each other.",
      ],
    },
    {
      q: "Which pairing of model family and pretraining objective is correct?",
      options: [
        "Encoder-only predicts the next token; decoder-only recovers masked words; encoder-decoder fills removed spans.",
        "Encoder-only recovers masked words; decoder-only fills removed spans; encoder-decoder predicts the next token.",
        "Encoder-only recovers masked words; decoder-only predicts the next token; encoder-decoder fills removed spans.",
        "Encoder-only fills removed spans; decoder-only predicts the next token; encoder-decoder recovers masked words.",
      ],
      answer: 2,
      why: [
        "Not correct: this swaps the first two. BERT recovers masked words, and a decoder-only model such as GPT predicts the next token.",
        "Not correct: the last two are swapped. A decoder-only model predicts the next token, while T5 fills removed spans.",
        "Correct: BERT recovers {{mlmPct}}% of the tokens ({{mlmChosen}} of {{mlmN}}), a GPT-style model predicts every next token, and T5 writes the {{spanCut}} removed tokens of {{spanTokens}} after sentinels.",
        "Not correct: this gives the encoder-only and encoder-decoder families each other's objective. Masked words go with the encoder, removed spans with the encoder-decoder.",
      ],
    },
    {
      q: "An encoder-decoder reads {{input.nSrc}} source tokens and writes {{input.nTgt}} target tokens. How many query-key pairs can interact in one layer of each: encoder self-attention, decoder causal self-attention and cross-attention?",
      compute: true,
      options: [
        "The sum with the cross-attention step left out",
        "The decoder triangle counted without its diagonal",
        "Encoder, causal decoder and cross-attention added",
        "The sum with the decoder counted as a full grid",
      ],
      answer: 2,
      why: [
        "Not correct: {{alt.noCross}} counts only the encoder, {{alt.enc}}, and the decoder, {{alt.dec}}. The cross-attention, {{alt.cross}}, is a third grid and must be added.",
        "Not correct: the causal triangle includes the diagonal, because a token reads itself. That makes {{alt.dec}} for the decoder, not {{alt.decNoDiag}}.",
        "Correct: the encoder is {{input.nSrc}}·{{input.nSrc}} = {{alt.enc}}, the causal decoder keeps {{alt.dec}}, and the cross grid is {{input.nTgt}}·{{input.nSrc}} = {{alt.cross}}. The total is {{alt.total}}.",
        "Not correct: a full decoder grid has {{alt.decFull}} cells, but the causal mask blocks the future, so only {{alt.dec}} are visible.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Three families. (10 marks)",
      parts: [
        {
          ask: "Name the three transformer configurations and one model of each.",
          marks: 2,
          answer: "1 mark: encoder-only, decoder-only and encoder-decoder. 1 mark: one model each: BERT, GPT or Llama, T5 (or the original translation model).",
        },
        {
          ask: "For each family, state the attention used, the pretraining objective and a typical task.",
          marks: 5,
          answer:
            "1 mark: encoder-only uses bidirectional self-attention, for classification, tagging and retrieval. 1 mark: its objective is masked language modelling (plus next-sentence prediction in BERT). 1 mark: decoder-only uses causal self-attention, for text generation. 1 mark: its objective is next-token prediction. 1 mark: encoder-decoder has a bidirectional encoder and a causal decoder with cross-attention, for translation and summarisation, trained by span corruption (T5).",
        },
        {
          ask: "Why can a decoder-only model generate text while an encoder-only model normally does not?",
          marks: 3,
          answer:
            "1 mark: a decoder-only model is trained to predict the next token from the previous ones. 1 mark: its causal mask lets it extend a text step by step. 1 mark: an encoder-only model attends in both directions and is trained to recover masked words, not to continue a sequence.",
        },
      ],
    },
    {
      prompt: "Counting attention pairs. (10 marks)",
      parts: [
        {
          ask: "A sentence has 4 tokens. How many query-key pairs can interact in an encoder self-attention layer?",
          marks: 2,
          answer: "1 mark: every token may read every token. 1 mark: 4 · 4 = 16.",
          check: {
            label: "Pairs in the encoder self-attention layer",
            expectedKey: "fullPairs",
            steps: ["Every token may read every token, so multiply the number of tokens by itself."],
          },
        },
        {
          ask: "How many can interact in a causal self-attention layer, and how many are blocked?",
          marks: 3,
          answer: "1 mark: visible cells are those on and below the diagonal, n(n+1)/2 = 10. 2 marks: blocked cells are those above it, 16 − 10 = 6.",
          check: {
            label: "Causal pairs visible, then blocked (2 numbers)",
            expectedKey: "causalVisibleBlocked",
            steps: ["Count the cells on and below the diagonal, then subtract that from the full grid."],
          },
        },
        {
          ask: "An encoder-decoder reads 4 source tokens and writes 4 target tokens. Count the pairs in the encoder self-attention, the decoder causal self-attention and the cross-attention.",
          marks: 5,
          answer: "1 mark: encoder 4 · 4 = 16. 1 mark: decoder 4 · 5 / 2 = 10. 2 marks: cross-attention 4 · 4 = 16, since each target token reads every source token. 1 mark: total 42 pairs in one layer of each.",
          check: {
            label: "Encoder, decoder, cross, then total (4 numbers)",
            expectedKey: "layerPairs",
            steps: ["Count each grid on its own, then add the three counts."],
          },
        },
      ],
    },
    {
      prompt: "Pretraining objectives by hand. (10 marks)",
      parts: [
        {
          ask: "A BERT-style recipe chooses 15% of {{mlmN}} tokens; of the chosen ones, 80% become [MASK], 10% a random word and 10% stay unchanged. How many tokens are chosen, and how many go to each of the three groups?",
          marks: 3,
          answer: "1 mark: chosen = 0.15 · {{mlmN}} = {{mlmChosen}}. 2 marks: [MASK] 80% of {{mlmChosen}} = {{mlmMask}}, random word {{mlmRandom}}, unchanged {{mlmKeep}}.",
          check: {
            label: "Chosen, [MASK], random, unchanged (4 numbers)",
            expectedKey: "mlmRecipe",
            steps: ["Chosen tokens are 15% of the total.", "Take 80%, 10% and 10% of the chosen tokens."],
          },
        },
        {
          ask: "T5 span corruption on a sentence of {{spanTokens}} tokens removes one span of {{spanLens.0}} tokens and one span of {{spanLens.1}} token, each replaced by a sentinel. The target lists each sentinel with its span and ends with a last sentinel. How many tokens does the encoder read, and how many does the decoder write?",
          marks: 4,
          answer: "2 marks: encoder input = {{spanTokens}} − {{spanCut}} + {{spanCount}} = {{spanInputLen}}. 2 marks: decoder target = {{spanCut}} + {{spanCount}} + 1 = {{spanTargetLen}}.",
          check: {
            label: "Encoder input length, then decoder target length (2 numbers)",
            expectedKey: "spanSizes",
            steps: ["The encoder input loses the removed tokens and gains one sentinel per span.", "The target holds the removed tokens, one sentinel per span and one last sentinel."],
          },
        },
        {
          ask: "A decoder-only model gives the right next token the probabilities 0.5, 0.25 and 0.8 at three positions. Compute the total loss (the sum of −ln p) and the mean loss per position.",
          marks: 3,
          answer: "1 mark: −ln 0.5 = {{f.nextNll.0}}, −ln 0.25 = {{f.nextNll.1}}, −ln 0.8 = {{f.nextNll.2}}. 1 mark: sum = {{f.clmSum}}. 1 mark: mean = {{f.clmSum}} / {{clmCount}} = {{f.clmMean}}.",
          check: {
            label: "Total loss, then mean loss (2 numbers)",
            expectedKey: "clmLoss",
            steps: ["Take the negative natural log of each probability and add them.", "Divide the sum by the number of positions."],
          },
        },
      ],
    },
  ],
  data: {
    examples: {
      pairs: { n: 4, nSrc: 4, nTgt: 4 },
      // Pretraining objectives: a 10-token sentence for the span and masking figures, the BERT recipe on 200 tokens, and three next-token probabilities.
      objectives: {
        words: ["Thank", "you", "for", "inviting", "me", "to", "your", "party", "last", "week"],
        maskedAt: [3, 8],
        spans: [[2, 4], [8, 9]],
        recipeTokens: 200,
        share: 0.15,
        split: [0.8, 0.1, 0.1],
        nextProbs: [0.5, 0.25, 0.8],
      },
    },
    computed: {
      fullPairs: "visiblePairs(pairs.n, 'full')",
      causalPairs: "visiblePairs(pairs.n, 'causal')",
      blockedPairs: "pairs.n * pairs.n - visiblePairs(pairs.n, 'causal')",
      crossPairs: "pairs.nSrc * pairs.nTgt",
      allPairs: "visiblePairs(pairs.nSrc, 'full') + visiblePairs(pairs.nTgt, 'causal') + pairs.nSrc * pairs.nTgt",
      fullGrid: "visibilityGrid(pairs.n, 'full')",
      causalGrid: "visibilityGrid(pairs.n, 'causal')",
    },
  },
};
