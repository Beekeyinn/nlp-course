// 5.1.3 Transfer learning in NLP. Plain data, no DOM. Numbers: js/core/foundation.js headParams; js/core/lm.js modelParams, loraSummary.
const T = String.raw;

export const subject = {
  id: "u5-1-3",
  title: "Transfer learning",
  theory: [
    {
      label: "The idea",
      points: [
        "Transfer learning reuses what a model learned on one task or dataset as the starting point for another.",
        "Transfer learning is the idea, fine-tuning is one adaptation strategy, and LoRA is a parameter-efficient way to fine-tune.",
      ],
      pitfalls: [
        { lead: "Transfer is the idea, fine-tuning is a method.", text: "Do not use them as synonyms. Feature extraction and LoRA are also transfer learning without full fine-tuning." },
      ],
      figure: "Three nested rounded boxes: transfer learning around fine-tuning around LoRA, each labelled with its one-line meaning.",
    },
    {
      label: "A short history of what is reused",
      points: [
        "First only word vectors were reused: Word2Vec embeddings fed a separate task model.",
        "Contextual models then moved the whole pretrained network over, and in Transformers that includes the attention layers.",
        "The reusable part grew from one table of vectors to the full model.",
      ],
      figure: "Timeline with two bars: a small embedding-table block labelled word vectors, then a tall block of stacked layers labelled whole network, both flowing into a task head.",
    },
    {
      label: "Choosing a route",
      points: [
        "Need the most adaptation and have the resources: full fine-tuning.",
        "Memory tight or many task variants: LoRA is often chosen, with one small adapter per task.",
        "A fast baseline, or little labelled data: often freeze the backbone and train only a head.",
      ],
      formula: T`\text{head}=d\,C+C
\text{adapter pair}=r\,d+d\,r
\text{LoRA}=L\,t\,(r\,d+d\,r)
\text{share}=\dfrac{\text{trained}}{P}`,
      inWords: "a head has one weight per width and class plus one bias per class; LoRA adds two thin matrices to each adapted square matrix; a share divides what a route trains by the whole model.",
      symbols: [
        { sym: "$d$", means: "model width: the length of each token vector" },
        { sym: "$C$", means: "number of classes the head scores" },
        { sym: "$r$", means: "adapter rank: the inner width of the two thin matrices" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$t$", means: "adapted matrices in each layer" },
        { sym: "$P$", means: "counted parameters of the whole checkpoint" },
      ],
      figure: "Decision tree: three yes-or-no questions (data size, GPU memory, number of tasks) ending at feature extraction, LoRA or full fine-tuning.",
    },
    {
      label: "When the source and target differ",
      points: [
        "A model pretrained on news may stumble on clinical notes, legal text or Nepali.",
        "Continuing pretraining on text from the target domain, before task fine-tuning, narrows the gap.",
        "If the two domains are too far apart, transfer can even hurt.",
      ],
      pitfalls: [
        { lead: "Domain shift is real.", text: "A strong general checkpoint can be weak on specialised or low-resource text. Test on your own data before trusting a benchmark." },
        { lead: "Compare against a baseline.", text: "Claim a benefit only after beating a simple model trained on the same labelled data. Transfer can be neutral or negative." },
      ],
      figure: "Two overlapping circles, source domain and target domain; a wide overlap is marked helpful, a thin one is marked risky.",
    },
    {
      label: "Forgetting",
      points: [
        "Training on a narrow task can overwrite general skills, called catastrophic forgetting.",
        "Guards: a small learning rate, few epochs, frozen layers, or mixing in some general data.",
        "LoRA often forgets less, because the base weights stay frozen and only small adapters change.",
      ],
      pitfalls: [
        { lead: "More fine-tuning is not better.", text: "Too many epochs on a small set overfit the task and forget general language. Watch the validation metric and stop early." },
      ],
      figure: "Two skill bars, general language and the new task. As fine-tuning proceeds the task bar rises while the general bar drops, then stays high when LoRA is switched on.",
    },
  ],
  // New site fields (old site ignores). {{placeholders}} filled by app/src/subjects/u5-1-3.js.
  intuition: {
    text: "Transfer learning reuses a checkpoint, so the question is how much of it to train. Feature extraction trains only a new head, {{c.head.params}} parameters for {{classes}} classes. LoRA trains small adapters, {{c.lora.total}} parameters. Full fine-tuning trains every weight, {{c.total}} counted. Pick a route and a number of classes, and the bars compare what each route trains.",
    figure: "Radio buttons pick a route (feature extraction, LoRA, full fine-tuning) and a slider sets the number of classes. Three bars on one log scale show the parameters each route trains, the picked route is outlined and named, and a list prints its count, its share of the checkpoint, its frozen count and the head for the chosen number of classes.",
  },
  workItOut: {
    kind: "calc",
    question: T`BERT-base has $L$ = {{layers}} layers, width $d$ = {{dModel}} and $P$ = {{c.total}} counted parameters. For a task with $C$ = {{classes}} classes, count what each route trains: a new head; LoRA of rank $r$ = {{r}} on {{targets}} matrices of size $d$ by $d$ per layer; full fine-tuning. Give each as a percent of the total, to four decimals. Count the head only for the first route.`,
    steps: [
      {
        label: "The checkpoint to adapt",
        calc: `BERT-base: {{layers}} layers of width {{dModel}}
counted parameters = {{c.total}}
published, about {{s.pubTotal}}`,
        why: "The count comes from the formula. It leaves out the biases, the norm weights, the position table, the pooler and a few small layers. The published figure is rounded, so the two differ a little.",
      },
      {
        label: "Route 1, feature extraction: count the head",
        formula: T`\text{head}=d\,C+C`,
        inWords: "one weight for each pair of width and class, plus one bias for each class.",
        calc: `$d$ = {{dModel}}, $C$ = {{classes}} classes
weights = {{dModel}} · {{classes}} = {{c.head.weights}}
biases = {{classes}}
head = {{c.head.weights}} + {{classes}} = {{c.head.params}}`,
        why: "Trap: leaving out the biases undercounts the head. The checkpoint stays frozen, so only the head numbers are trained.",
      },
      {
        label: "Route 1: share trained",
        formula: T`\text{share}=\dfrac{\text{trained}}{P}`,
        inWords: "divide what the route trains by the whole checkpoint, then write the result as a percent.",
        calc: "$P$ = {{c.total}}\n{{c.head.params}} of {{c.total}} = {{f.head.pct}}%",
        why: "Trap: the denominator is the whole checkpoint, not the head; dividing the head by itself would give a full share.",
      },
      {
        label: "Route 2, LoRA: one adapter pair",
        formula: T`r\,d+d\,r`,
        inWords: "matrix A holds r rows of width d and matrix B holds d rows of width r.",
        calc: `$r$ = {{r}}, $d$ = {{dModel}}
matrix A: {{r}} · {{dModel}} = {{c.lora.a}}
matrix B: {{dModel}} · {{r}} = {{c.lora.b}}
one pair = {{c.lora.a}} + {{c.lora.b}} = {{c.lora.perMatrix}}`,
        why: "Trap: count both matrices, since A alone is half the pair. The pair holds far fewer numbers than the width-by-width matrix it adapts.",
      },
      {
        label: "Route 2: every adapted matrix",
        formula: T`L\,t\,(r\,d+d\,r)`,
        inWords: "one pair's numbers, times the adapted matrices in a layer, times the layers.",
        calc: `$t$ = {{targets}} matrices per layer, $L$ = {{layers}} layers
per layer: {{targets}} · {{c.lora.perMatrix}} = {{c.lora.perLayer}}
{{layers}} layers: {{layers}} · {{c.lora.perLayer}} = {{c.lora.total}}`,
        why: "Here the query and value matrices of each layer get one adapter pair each, so a layer holds two pairs.",
      },
      {
        label: "Route 2: share trained",
        formula: T`\text{share}=\dfrac{\text{trained}}{P}`,
        inWords: "divide the adapter numbers by the whole checkpoint.",
        calc: "{{c.lora.total}} of {{c.total}} = {{f.lora.pct}}%",
        why: "The adapters are a small part of the checkpoint, and the frozen original weights are not counted as trained.",
      },
      {
        label: "Route 3, full fine-tuning",
        formula: T`\text{trained}=P`,
        inWords: "every parameter gets updated, so the trained count is the whole checkpoint.",
        calc: `trained = every parameter = {{c.total}}
{{c.total}} of {{c.total}} = {{f.full.pct}}%`,
        why: "Full fine-tuning also keeps a gradient and optimiser state for every weight, so it needs far more memory and time than the other two routes.",
      },
      {
        label: "Compare the three routes",
        calc: `feature extraction: {{c.head.params}} ({{f.head.pct}}%)
LoRA: {{c.lora.total}} ({{f.lora.pct}}%)
full fine-tuning: {{c.total}} ({{f.full.pct}}%)`,
        why: "Each route trains many times more parameters than the one before. The LoRA and full counts leave out the new head, which a real run also trains.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The BERT-base checkpoint has {{c.total}} counted parameters in {{layers}} layers of width {{dModel}}, and all three routes start from it." },
      { caption: "Feature extraction trains only a new head of {{c.head.params}}, which is {{dModel}} × {{classes}} weights plus {{classes}} biases, while the {{c.total}} counted parameters of the model are present but frozen." },
      { caption: "LoRA trains {{c.lora.total}}: rank {{r}} adapters on the query and value matrices of each of {{layers}} layers, while the {{c.total}} counted parameters of the model are present but frozen." },
      { caption: "Full fine-tuning freezes nothing, so every weight is trained, including the {{c.total}} counted parameters." },
      { caption: "Dividing each trained count by the {{c.total}} counted parameters gives {{f.head.pct}} percent, {{f.lora.pct}} percent and {{f.full.pct}} percent." },
      { caption: "The scenario has resources {{s.resources}}, memory {{s.memory}} and task variants {{s.tasks}}." },
      { caption: "Question 1 asks whether the most adaptation is wanted and affordable, and the answer is {{s.q1}}." },
      { caption: "Question 2 asks whether memory is tight or task variants are many, and the answer is {{s.q2}}." },
      { caption: "The walk ends at {{s.pick}}, which trains {{c.pick.count}} parameters, {{f.pick.pct}} percent of the {{c.total}} counted." },
    ],
  },
  check: [
    {
      q: "A small labelled set, little compute and a need for a quick baseline: which route is the usual first try?",
      options: [
        "Full fine-tuning of every weight on the small set.",
        "Pretraining a new model from scratch on the small set.",
        "Freezing the backbone and training only a new head.",
        "Stacking several new layers on top and training them.",
      ],
      answer: 2,
      why: [
        "Not correct: full fine-tuning updates every weight of BERT-base, {{c.total}} counted here, which needs far more memory and compute than a head and can overfit a small set.",
        "Not correct: pretraining from scratch needs a very large corpus, so a small labelled set cannot support it, and it costs far more compute than any adaptation route.",
        "Correct: only the new head trains, {{c.head.params}} parameters here, so one run is cheap and gives a baseline to beat.",
        "Not correct: new layers start from random weights and need more data and compute than a single linear head. The cheap baseline is the head alone.",
      ],
    },
    {
      q: "How do transfer learning, fine-tuning and LoRA relate to each other?",
      options: [
        "Transfer learning is the idea; fine-tuning and LoRA are methods.",
        "Fine-tuning is the idea; transfer learning and LoRA are two methods.",
        "The three are synonyms, since each reuses a pretrained checkpoint.",
        "LoRA is the idea; fine-tuning and transfer learning are its variants.",
      ],
      answer: 0,
      why: [
        "Correct: transfer learning reuses what a model learned on one task as the start for another. Feature extraction, full fine-tuning and LoRA are ways to adapt it.",
        "Not correct: fine-tuning is one method of transfer, not the umbrella idea. Feature extraction and LoRA also transfer without full fine-tuning.",
        "Not correct: they differ in scope. Transfer is the idea and the other two are methods, so using them as synonyms hides what is trained.",
        "Not correct: LoRA is a parameter-efficient way to fine-tune. It is one method of transfer, not the idea that contains the others.",
      ],
    },
    {
      q: "A new classification head sits on an encoder of width {{input.width}} with {{input.classes}} classes. It is one linear layer with one bias per class. How many parameters does the head hold?",
      compute: true,
      options: [
        "Add the width and the number of classes",
        "Width times one fewer class, plus a bias for each",
        "Width times the number of classes, with no bias",
        "Width times the number of classes, plus one bias per class",
      ],
      answer: 3,
      why: [
        "Not correct: {{alt.added}} adds the width {{input.width}} and the classes {{input.classes}}. A linear layer multiplies them: one weight for every pair of width and class.",
        "Not correct: {{alt.minusOne}} is {{input.width}} × {{alt.fewer}} + {{alt.fewer}}, the head for one class too few. A softmax head keeps one output for each of the {{input.classes}} classes.",
        "Not correct: {{alt.noBias}} is {{input.width}} × {{input.classes}} and leaves out the bias, one extra parameter for each class.",
        "Correct: {{input.width}} × {{input.classes}} + {{input.classes}} = {{alt.right}}.",
      ],
    },
    {
      q: "You fine-tune on a narrow task and the model starts to lose general skills. Which change most directly guards against that?",
      options: [
        "Raise the learning rate so the task is learned in fewer steps.",
        "Lower the learning rate, stop early, mix in general data.",
        "Unfreeze every layer so the task can reshape the whole network.",
        "Fine-tune for many more epochs until the training loss is flat.",
      ],
      answer: 1,
      why: [
        "Not correct: a larger learning rate makes bigger steps, which overwrite the pretrained weights faster. The guard is a small rate.",
        "Correct: small steps and early stopping keep the weights near the checkpoint, and general data keeps general skills in the training signal.",
        "Not correct: freezing layers is itself a guard, so unfreezing removes it and lets the narrow task change more of the network.",
        "Not correct: more epochs on a small set overfit the task and forget general language. The validation metric should say when to stop.",
      ],
    },
    {
      q: "A BERT checkpoint fine-tuned on clinical notes scores well on its test set. What must you still do before claiming that transfer helped?",
      options: [
        "Nothing, since a high test score already shows that it helped.",
        "Check that the checkpoint was pretrained on news text only.",
        "Compare with a simple model trained on the same labelled data.",
        "Repeat fine-tuning with more epochs until the score stops rising.",
      ],
      answer: 2,
      why: [
        "Not correct: a high score alone does not show a benefit. A simple model trained on the same labelled data might score as well, and transfer can be neutral or negative.",
        "Not correct: knowing the source domain helps explain a gap, but it cannot show a benefit. Only a comparison on the same labelled data can.",
        "Correct: a baseline on the same labelled data shows what the checkpoint adds. If the gain is small or negative, transfer did not help.",
        "Not correct: more epochs risk overfitting and forgetting, and they say nothing about whether the checkpoint helped.",
      ],
    },
  ],
  data: {
    strategies: [
      { name: "Feature extraction", trains: "new head only", bestWhen: "small data, fast baseline, limited compute" },
      { name: "Full fine-tuning", trains: "all weights", bestWhen: "enough data and compute, maximum adaptation" },
      { name: "PEFT / LoRA", trains: "small added weights", bestWhen: "large models, many tasks, tight memory" },
    ],
    // Inputs for the new site. task.classes: the worked 3-class task. lora: rank and matrices per layer (query and value). scenario: words the decision walk reads.
    examples: {
      task: { classes: 3 },
      lora: { r: 8, targets: 2 },
      scenario: { resources: "limited", memory: "tight", tasks: "many" },
    },
    // Published size, never joined to the counted one. cite is author metadata and is never rendered.
    facts: {
      bertBasePublished: { value: 110e6, unit: "parameters", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3 (BERT_BASE, 110M)" },
    },
    computed: {},
  },
};
