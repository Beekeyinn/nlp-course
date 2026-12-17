// 5.1.1 Pretraining and fine-tuning. Plain data, no DOM. Numbers come from js/core/lm.js modelParams at render time.
const T = String.raw;

export const subject = {
  id: "u5-1-1",
  title: "Pretraining and fine-tuning",
  theory: [
    {
      label: "Two stages",
      points: [
        "A foundation model is built in two stages: pretraining, then adaptation.",
        "Pretraining teaches general language from a huge unlabelled text collection; it runs once per base model, before any task work, at high cost.",
        "Adaptation specialises the result, by fine-tuning for one task or instruction tuning to follow requests; it runs per task and costs far less than pretraining.",
      ],
      figure: "Wide pretraining block (books, web text, code) feeding one model box θ0, then arrows fanning out to small task boxes (sentiment, NER, QA); pretraining block coloured as the expensive stage.",
    },
    {
      label: "Self-supervised: the text is its own label",
      points: [
        "Pretraining needs no human labels: hide a word and predict it, or predict the next word.",
        "In “The cat sat on the [MASK]” the answer “mat” is already in the text.",
        "So raw web text becomes a very large set of training examples.",
      ],
      formula: T`\mathcal{L}(\theta)=-\sum_{t}\ln p_\theta(x_t\mid\text{context})`,
      inWords: "the loss is the total surprise of the model at the true words, so training pushes the true word's probability up.",
      pitfalls: [
        { lead: "Pretraining labels are not human labels.", text: "The labels come from the text itself (the hidden or next word). That is why pretraining scales to web text and fine-tuning, which needs human labels, does not." },
      ],
      figure: "A sentence with one word hidden; the hidden word is read from the same sentence and flies into the prediction box as the target.",
    },
    {
      label: "Fine-tuning",
      points: [
        "Fine-tuning keeps training on a small labelled set, starting from the pretrained weights.",
        "Five steps: load the checkpoint, tokenize the data, attach a task head, train on the task loss, evaluate, save. Full fine-tuning trains every weight; LoRA, only small added matrices.",
        "It is gradient descent (BERT's paper used the Adam variant) with a small learning rate such as {{s.lr}}.",
      ],
      formula: T`\theta\leftarrow\theta-\eta\,g,\qquad g=\nabla_\theta\,\mathcal{L}_{\text{task}}(\theta)`,
      inWords: "each weight takes a small step downhill on the task loss, starting from the pretrained value instead of from random numbers.",
      symbols: [
        { sym: "$\\theta$", means: "one weight of the model; every weight is updated the same way" },
        { sym: "$\\leftarrow$", means: "is replaced by" },
        { sym: "$\\eta$", means: "learning rate: how far one step moves the weight" },
        { sym: "$g$", means: "gradient: the slope of the loss on the labelled task data at this weight" },
        { sym: "$\\nabla_\\theta$", means: "slope of the loss with respect to the weight" },
      ],
      pitfalls: [
        { lead: "A large learning rate erases pretraining.", text: "Big steps overwrite what the checkpoint knew, a loss called catastrophic forgetting. Use a small learning rate, few epochs, or freeze most weights." },
        { lead: "Keep the original tokenizer.", text: "The checkpoint's embeddings are tied to its vocabulary. Fine-tune with the same tokenizer that pretraining used, or the token ids mean the wrong things." },
      ],
      figure: "Stack of boxes: embeddings, blocks 1..N, task head. Forward arrow up, loss at the top, gradient arrows running back through every block, all boxes lit.",
    },
    {
      label: "Three ways to adapt",
      points: [
        "Feature extraction freezes the backbone and trains only a new head: cheap, good for small data.",
        "Full fine-tuning updates every weight: strongest adaptation, most memory.",
        "PEFT methods such as LoRA freeze most weights and train a few added ones: a middle path for large models.",
      ],
      formula: T`\text{head}=d\,C+C
\text{LoRA}=r\,m+r\,k
\text{LoRA total}=L\,t\,(r\,m+r\,k)
\text{share}=\dfrac{r\,m+r\,k}{m\,k}`,
      inWords: "a head has one weight per width and class plus one bias per class; LoRA trains two thin matrices per adapted matrix, and its share is that count over the matrix size.",
      symbols: [
        { sym: "$d$", means: "model width: the length of each token vector" },
        { sym: "$C$", means: "number of classes the head scores" },
        { sym: "$r$", means: "adapter rank: the inner width of the two thin matrices" },
        { sym: "$m$", means: "rows of the matrix being adapted" },
        { sym: "$k$", means: "columns of the matrix being adapted" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$t$", means: "adapted matrices in each layer" },
      ],
      figure: "Three bars of the same height. Frozen part grey, trained part coloured: a thin slice for the head, the whole bar for full fine-tuning, a few thin stripes for LoRA.",
    },
    {
      label: "Why it pays off",
      points: [
        "A pretrained model already knows spelling, grammar and many facts.",
        "A new task then often needs far fewer labelled examples than training from scratch would.",
        "Training from a checkpoint costs far less than starting from random weights, and one checkpoint serves many tasks.",
      ],
      figure: "Two bars labelled from scratch and from checkpoint, the second much shorter, titled labelled examples needed (qualitative, no numbers).",
    },
    {
      label: "How big is the model?",
      points: [
        "BERT-base has 12 layers of width d = 768 and feed-forward width 3072.",
        "One layer holds 4d² = 2,359,296 attention numbers and 2·768·3072 = 4,718,592 feed-forward numbers.",
        "Twelve layers give 84,934,656.",
        "A 30,522-token embedding table adds 23,440,896: about 108 million in total.",
      ],
      formula: T`P\approx L\,(4d^2+2d\,d_{ff})+V\,d`,
      inWords: "layers times (attention plus feed-forward numbers), plus one d-length vector for every word in the vocabulary; biases and norms are ignored.",
      symbols: [
        { sym: "$P$", means: "counted number of weights in the model" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$d$", means: "model width: the length of each token vector" },
        { sym: "$d_{ff}$", means: "feed-forward width: the size of the wide hidden layer" },
        { sym: "$V$", means: "vocabulary size: the number of tokens in the word list" },
      ],
      pitfalls: [
        { lead: "The count is approximate.", text: "It ignores biases, layer-norm weights and the position table, so it gives 108 million. The published BERT-base size is about 110 million. Use the formula in the exam and say it is approximate." },
      ],
      figure: "One layer drawn as two boxes sized by their counts (attention 2.4M, feed-forward 4.7M), repeated 12 times, with an embedding block of 23.4M beside the stack.",
    },
    {
      label: "Compare the stages",
      points: [
        "Pretraining: unlabelled text at web scale, days to months on many accelerators depending on the model, run once per base model, usually a larger learning rate than fine-tuning.",
        "Fine-tuning: a small labelled set, often minutes to hours, run per task, small learning rate.",
        "The small learning rate nudges the pretrained knowledge instead of erasing it.",
      ],
      figure: "Two-column table, pretraining against fine-tuning, rows: data, size, cost, how often, learning rate, goal; cells fade in one row at a time.",
    },
  ],
  // New-site fields; old site ignores. Numbers = {{placeholders}}, filled by app/src/subjects/u5-1-1.js.
  intuition: {
    text: T`A model's size is fixed before any training. Each layer adds attention and feed-forward numbers, and a vocabulary of {{c.vocab}} tokens adds an embedding table. At {{layers}} layers of width {{dModel}} the count is {{c.total}}: attention holds {{s.pAttn}}%, feed-forward {{s.pFf}}% and the embedding table {{s.pEmb}}%. Move the sliders and watch the shares change.`,
    figure: "Two sliders, layers and width, with the vocabulary fixed. A stacked bar splits the total into attention, feed-forward and embedding shares: plain, solid and hatched fills with a separator between them. A table under the bar prints each part's numbers and share, and the total.",
  },
  workItOut: {
    kind: "calc",
    question: T`An encoder has $L$ = {{layers}} layers, width $d$ = {{dModel}}, feed-forward width $d_{ff}$ = {{dff}} and a vocabulary of $V$ = {{c.vocab}} tokens. Count the attention and feed-forward numbers in one layer, then the embedding table and the total. Ignore biases and norms, and compare the count with the published size of {{s.bertPub}}. Further parts follow.`,
    steps: [
      {
        label: "Attention numbers in one layer",
        formula: T`4\,d^{2}`,
        inWords: "each of the four matrices holds d times d numbers, so the layer holds four times d squared.",
        calc: T`$d$ = {{dModel}}
4·$d^2$ = 4·{{dModel}}·{{dModel}} = {{c.attn}}`,
        why: "Four matrices of d by d: queries, keys, values and the output.",
      },
      {
        label: "Feed-forward numbers in one layer",
        formula: T`2\,d\,d_{ff}`,
        inWords: "each of the two matrices holds d times the feed-forward width numbers, so the block holds twice that.",
        calc: T`$d$ = {{dModel}}, $d_{ff}$ = {{dff}}
2·$d$·$d_{ff}$ = 2·{{dModel}}·{{dff}} = {{c.ff}}`,
        why: "Two matrices: one widens each token's vector and one narrows it back.",
      },
      {
        label: "One layer, then every layer",
        formula: T`L\,(4\,d^{2}+2\,d\,d_{ff})`,
        inWords: "add the attention and feed-forward numbers of one layer, then multiply by the layer count.",
        calc: T`one layer = {{c.attn}} + {{c.ff}} = {{c.perLayer}}
$L$ = {{layers}} layers: {{layers}}·{{c.perLayer}} = {{c.body}}`,
        why: "Every layer has the same shape, so the layer count multiplies one layer's numbers.",
      },
      {
        label: "The embedding table",
        formula: T`V\,d`,
        inWords: "vocabulary size times model width.",
        calc: T`$V$ = {{c.vocab}}, $d$ = {{dModel}}
{{c.vocab}}·{{dModel}} = {{c.emb}}`,
        why: "The table holds one vector of d numbers for every token in the vocabulary.",
      },
      {
        label: "The total, counted",
        formula: T`P\approx L\,(4\,d^{2}+2\,d\,d_{ff})+V\,d`,
        inWords: "the numbers of every layer plus the embedding numbers: attention and feed-forward per layer, then one vector per vocabulary token.",
        calc: T`{{c.body}} + {{c.emb}} = {{c.total}}`,
        why: "Biases, layer-norm weights and the position table are left out, so this counts the main matrices only.",
      },
      {
        label: "Counted next to published",
        calc: T`BERT-base, counted: {{c.total}}
BERT-base, published: about {{s.bertPub}}`,
        why: "The published size is rounded and the count leaves some weights out, so the two differ a little.",
      },
      {
        ask: T`Take one step: $\theta$ = {{s.w}}, $g$ = {{s.grad}}, $\eta$ = {{s.lr}}. Find the new weight and the change as a share of the weight.`,
        label: "One gradient step on one weight",
        formula: T`\theta\leftarrow\theta-\eta\,g`,
        inWords: "move the weight against the gradient by the learning rate times the gradient.",
        calc: T`weight $\theta$ = {{s.w}}, gradient $g$ = {{s.grad}} (a toy value), learning rate $\eta$ = {{s.lr}}
new $\theta$ = {{s.w}} - {{s.lr}}·{{s.grad}} = {{s.wNew}}`,
        why: "Trap: the sign. A positive gradient means the loss rises with the weight, so the step lowers the weight; a negative gradient raises it.",
      },
      {
        label: "How small the nudge is",
        formula: T`\text{change}=\eta\,g,\qquad \text{share}=\dfrac{\eta\,g}{\theta}`,
        inWords: "the change is the learning rate times the gradient; the share compares it with the weight.",
        calc: T`change = $\eta \cdot g$ = {{s.lr}}·{{s.grad}} = {{s.wChange}} (check: {{s.w}} - {{s.wNew}})
share = {{s.wChange}} / {{s.w}} = {{s.wShare}} = {{f.pctChange}}%`,
        why: "A small learning rate moves each weight by a tiny share, so pretrained values are nudged, not overwritten.",
      },
      {
        ask: T`Attach a task head for $C$ = {{classes}} classes to the width $d$ = {{dModel}}. Count its numbers and their share of the total.`,
        label: "The new head",
        formula: T`\text{head}=d\,C+C,\qquad \text{share}=\dfrac{d\,C+C}{P}`,
        inWords: "one weight per pair of width and class, plus one bias per class; the share divides by the model total.",
        calc: T`$d$ = {{dModel}}, $C$ = {{classes}} classes
head = {{dModel}}·{{classes}} + {{classes}} = {{headN}}
{{headN}} against {{c.total}} is {{f.headPct}}%`,
        why: "A linear head maps the d-length vector to one score per class and adds one bias per class.",
      },
      {
        ask: T`Count LoRA numbers for a {{lo.d}} by {{lo.k}} matrix at rank $r$ = {{lo.r}}, adapted in {{lo.targets}} matrices per layer over {{lo.layers}} layers, with the share.`,
        label: "LoRA counts on a large matrix",
        formula: T`\text{LoRA total}=L\,t\,(r\,m+r\,k),\qquad \text{share}=\dfrac{r\,m+r\,k}{m\,k}`,
        inWords: "two thin matrices cost r·m plus r·k numbers; multiply by layers and matrices per layer, and divide by the matrix size.",
        calc: T`$m$ = {{lo.d}}, $k$ = {{lo.k}}, $r$ = {{lo.r}}, $L$ = {{lo.layers}}, $t$ = {{lo.targets}}
one matrix: {{lo.r}}·{{lo.d}} + {{lo.r}}·{{lo.k}} = {{c.lo.perMatrix}}
{{lo.layers}} layers, {{lo.targets}} matrices each: {{lo.layers}}·{{lo.targets}}·{{c.lo.perMatrix}} = {{c.lo.total}}
the adapted matrices hold {{c.lo.adapted}}, so LoRA trains {{f.lo.totalPct}}%`,
        why: "LoRA freezes the matrix and trains two thin factors, which hold far fewer numbers.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Pretraining starts from unlabelled text, here the sentence “{{s.sentence}}” of {{nTok}} tokens." },
      { caption: "The tokenizer turns each token into an id from a word list and hides {{s.hidden}} behind [MASK]: {{s.maskedIds}}." },
      { caption: "One pretraining step: the toy bigram reads both neighbours of [MASK] and gives {{s.hidden}} probability {{f.pHidden}}, a loss of {{f.lossHidden}}; the loop repeats on the next batch." },
      { caption: "When the loop ends, the checkpoint stores the weights; for BERT-base the main matrices hold {{c.total}} numbers by the count, not from the toy." },
      { caption: "Fine-tuning loads the checkpoint, so every loaded weight starts at its pretrained value." },
      { caption: "The labelled example “{{s.fineText}}” is tokenized with the same word list into ids {{s.fineIds}}, with label {{s.fineLabel}}." },
      { caption: "A task head of {{dModel}} by {{classes}} weights plus {{classes}} biases is attached: {{headN}} new numbers." },
      { caption: "One training step moves a weight from {{s.w}} to {{s.wNew}}: learning rate {{s.lr}} times gradient {{s.grad}} is a change of {{s.wChange}}." },
      { caption: "The tuned model is scored on held-out labelled examples and saved with its {{headN}} head numbers beside the {{c.total}} backbone numbers." },
    ],
  },
  check: [
    {
      q: "Why can pretraining use raw web text without human labels?",
      options: [
        "A team of annotators labels every document before pretraining begins.",
        "The word to predict is in the text, so the text supplies its own target.",
        "The model guesses a label for each text first, then trains on its own guesses.",
        "Web pages carry topic tags, which the loss reads as class labels.",
      ],
      answer: 1,
      why: [
        "Not correct: pretraining uses no annotators. The target is read from the text itself, so nobody has to label a web-scale collection by hand.",
        "Correct: with a hidden word or the next word as the target, the answer is already in the text, so no human labelling is needed.",
        "Not correct: pretraining does not guess labels. The true word in the text is the target, so there are no guesses to train on.",
        "Not correct: topic tags are not what the loss reads. The loss compares the prediction with the hidden or next word of the text.",
      ],
    },
    {
      q: "Why does fine-tuning use a small learning rate?",
      options: [
        "Small steps make each epoch run faster, so tuning finishes sooner.",
        "A small rate keeps the vocabulary the same size as in pretraining.",
        "A small rate makes the model drop the checkpoint and learn the task.",
        "Big steps overwrite what pretraining stored in the checkpoint.",
      ],
      answer: 3,
      why: [
        "Not correct: the learning rate sets how far each update moves, not how long an epoch takes. Epoch time depends on the data and the model size.",
        "Not correct: the vocabulary is fixed by the tokenizer and the embedding table, not by the learning rate.",
        "Not correct: that is the reverse. A small rate keeps most of the checkpoint's values; a large rate is what makes the model forget them.",
        "Correct: each update moves a weight by the learning rate times the gradient, so big steps overwrite what pretraining stored. That loss is called catastrophic forgetting.",
      ],
    },
    {
      q: T`An encoder has {{input.layers}} layers, model width {{input.dModel}}, feed-forward width {{input.dff}} and a vocabulary of {{input.vocab}} tokens. How many numbers do its layers and embedding table hold? Ignore biases and norms.`,
      compute: true,
      options: [
        "Layers alone, with the embedding table left out",
        "Three attention matrices per layer, plus embeddings",
        "Four attention and two feed-forward matrices, plus embeddings",
        "Four attention and three feed-forward matrices, plus embeddings",
      ],
      answer: 2,
      why: [
        "Not correct: {{c.alt.body}} is {{input.layers}}·{{c.alt.perLayer}}, the layers alone. The embedding table, {{c.alt.vocab}}·{{input.dModel}} = {{c.alt.emb}}, is part of the model.",
        "Not correct: {{c.alt.threeAttn}} counts three attention matrices of {{input.dModel}} by {{input.dModel}} per layer. Attention has four: queries, keys, values and the output.",
        "Correct: one layer holds {{c.alt.attn}} + {{c.alt.ff}} = {{c.alt.perLayer}}, all layers hold {{c.alt.body}}, and the embedding table adds {{c.alt.emb}}, for {{c.alt.total}}.",
        "Not correct: {{c.alt.threeFf}} counts three feed-forward matrices per layer. This feed-forward block has two: one up to the wide layer and one back down.",
      ],
    },
    {
      q: "Why must fine-tuning use the same tokenizer that pretraining used?",
      options: [
        "Embedding rows follow pretraining ids, so other ids fetch the wrong vectors.",
        "A new tokenizer would delete the task head, which stores the vocabulary list.",
        "A tokenizer carries the learning rate, which fine-tuning has to read back.",
        "A different tokenizer would change the language that the model can read.",
      ],
      answer: 0,
      why: [
        "Correct: each row of the embedding table belongs to one id of the pretraining vocabulary. Ids from another tokenizer would look up the wrong vectors.",
        "Not correct: the task head holds no vocabulary list. It maps the final vector to class scores, so a new tokenizer would not delete it.",
        "Not correct: a tokenizer holds no learning rate. It only turns text into ids.",
        "Not correct: the language is not the problem. The ids would point at the wrong rows of the embedding table.",
      ],
    },
    {
      q: "In fine-tuning, which weights start at random values instead of pretrained ones?",
      options: [
        "The attention matrices in every layer, since they must change the most",
        "The new task head attached on top of the pretrained layers",
        "The embedding table, since the task brings words of its own",
        "The feed-forward matrices, which are rebuilt for each new task",
      ],
      answer: 1,
      why: [
        "Not correct: the attention matrices load from the checkpoint. Fine-tuning may change them, but they start at their pretrained values.",
        "Correct: the head is new, so it has no pretrained values. It starts at random values and holds {{headN}} numbers for {{classes}} classes on a {{dModel}}-wide model.",
        "Not correct: the embedding table loads with the checkpoint, and the same tokenizer keeps its rows meaningful.",
        "Not correct: the feed-forward matrices load from the checkpoint like the attention matrices; nothing is rebuilt.",
      ],
    },
  ],
  data: {
    preset: "bert",
    model: { kind: "encoder", layers: 12, dModel: 768, dff: 3072, vocab: 30522 },
    lr: 2e-5,
    // Inputs for the new site. sentence: a corpus sentence of the toy bigram, hidden = 0-based index of the word hidden behind [MASK]. labelled: one fine-tuning example, label indexes classes. step: one weight and a toy gradient. lora: LoRA sizes, the same case as 5.1.4.
    examples: {
      sentence: "the cat sat on the mat .",
      hidden: 5,
      labelled: { text: "the cat likes the fish .", classes: ["negative", "neutral", "positive"], label: 2 },
      step: { weight: 0.5, gradient: 0.8 },
      lora: { d: 4096, k: 4096, r: 8, targets: 2, layers: 32 },
    },
    // Published sizes and settings, never joined to the counted ones. cite is author metadata and is never rendered.
    facts: {
      bertBasePublished: { value: 110e6, unit: "parameters", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3 (Total Parameters 110M) and section 5.2" },
      fineTuneLr: { value: 2e-5, unit: "learning rate", cite: "Devlin et al. 2019, arXiv 1810.04805, appendix A.3 (search grid 5e-5, 3e-5, 2e-5); an example value, not a rule" },
    },
    steps: ["load checkpoint", "tokenize dataset", "attach task head", "train on task loss", "evaluate and save"],
    computed: {
      attnPerLayer: "modelParams(bert).attn = 4 * $768^2$ = 2,359,296",
      ffPerLayer: "modelParams(bert).ff = 2 * 768 * 3072 = 4,718,592",
      perLayer: "modelParams(bert).perLayer = 7,077,888",
      body: "modelParams(bert).body = 12 * perLayer = 84,934,656",
      embedding: "modelParams(bert).emb = 30522 * 768 = 23,440,896",
      total: "modelParams(bert).total = body + emb = 108,375,552",
    },
  },
};
