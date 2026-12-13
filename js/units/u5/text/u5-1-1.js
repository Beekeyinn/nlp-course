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
        "Pretraining teaches general language from a huge unlabelled text collection; it runs once, at high cost.",
        "Adaptation specialises the result, by fine-tuning for one task or instruction tuning to follow requests; it runs per task and is cheap.",
      ],
      figure: "Wide pretraining block (books, web text, code) feeding one model box θ0, then arrows fanning out to small task boxes (sentiment, NER, QA); pretraining block coloured as the expensive stage.",
    },
    {
      label: "Self-supervised: the text is its own label",
      points: [
        "Pretraining needs no human labels: hide a word and predict it, or predict the next word.",
        "In “The cat sat on the [MASK]” the answer “mat” is already in the text.",
        "So raw web text becomes billions of training examples.",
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
        "Five steps: load the checkpoint, tokenize the dataset, attach a task head, train all weights, evaluate and save.",
        "It is ordinary gradient descent with a small learning rate such as 2e-5.",
      ],
      formula: T`\theta\leftarrow\theta-\eta\,\nabla_\theta\,\mathcal{L}_{\text{task}}(\theta)`,
      inWords: "each weight takes a small step downhill on the task loss, starting from the pretrained value instead of from random numbers.",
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
      figure: "Three bars of the same height. Frozen part grey, trained part coloured: a thin slice for the head, the whole bar for full fine-tuning, a few thin stripes for LoRA.",
    },
    {
      label: "Why it pays off",
      points: [
        "A pretrained model already knows spelling, grammar and many facts.",
        "A new task then needs thousands of labelled examples, not millions.",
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
        "A 30,522-word embedding table adds 23,440,896: about 108 million in total.",
      ],
      formula: T`P\approx L\,(4d^2+2d\,d_{ff})+V\,d`,
      inWords: "layers times (attention plus feed-forward numbers), plus one d-length vector for every word in the vocabulary; biases and norms are ignored.",
      pitfalls: [
        { lead: "The count is approximate.", text: "It ignores biases, layer-norm weights and the position table, so it gives 108 million. The published BERT-base size is about 110 million. Use the formula in the exam and say it is approximate." },
      ],
      figure: "One layer drawn as two boxes sized by their counts (attention 2.4M, feed-forward 4.7M), repeated 12 times, with an embedding block of 23.4M beside the stack.",
    },
    {
      label: "Compare the stages",
      points: [
        "Pretraining: unlabelled text at web scale, weeks on many accelerators, run once, high learning rate.",
        "Fine-tuning: a small labelled set, minutes to hours, run per task, small learning rate.",
        "The small learning rate nudges the pretrained knowledge instead of erasing it.",
      ],
      figure: "Two-column table, pretraining against fine-tuning, rows: data, size, cost, how often, learning rate, goal; cells fade in one row at a time.",
    },
  ],
  data: {
    preset: "bert",
    model: { kind: "encoder", layers: 12, dModel: 768, dff: 3072, vocab: 30522 },
    lr: 2e-5,
    steps: ["load checkpoint", "tokenize dataset", "attach task head", "train all weights", "evaluate and save"],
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
