// 5.1.4 PEFT and LoRA (proposed new subject, id u5-1-4). Plain data, no DOM. Numbers: js/core/lm.js loraParams, loraSummary.
const T = String.raw;

export const subject = {
  id: "u5-1-4",
  title: "Parameter-efficient fine-tuning and LoRA",
  theory: [
    {
      label: "Why PEFT",
      points: [
        "Full fine-tuning trains every weight, so each task needs optimizer state in memory and a full-size checkpoint on disk.",
        "Parameter-efficient fine-tuning (PEFT) freezes the base model and trains a small set of added weights.",
        "The base stays reusable; each task is a light adapter.",
      ],
      figure: "Left: one huge model copy per task, stacked. Right: one shared frozen model with several thin adapter strips attached, one per task.",
    },
    {
      label: "LoRA: learn the update, not the matrix",
      points: [
        "Keep the pretrained matrix W0 (d × k) frozen.",
        "Learn a change ΔW as a product of two thin matrices: B (d × r) and A (r × k).",
        "The inner width r is much smaller than d and k.",
        "The output uses W0 plus the scaled product.",
      ],
      formula: T`W'=W_0+\Delta W,\qquad \Delta W=\dfrac{\alpha}{r}\,BA`,
      inWords: "keep the old matrix, add a small low-rank correction, and scale the correction by alpha over r.",
      pitfalls: [
        { lead: "The base weights stay frozen.", text: "Only B and A are updated. Saying LoRA fine-tunes the whole model, or that it adds layers at inference, is wrong: the product can be merged into W0." },
      ],
      figure: "Large frozen square W0 (grey) plus a tall thin B times a wide short A (coloured), the product drawn as a full-size square added to W0.",
    },
    {
      label: "Count the numbers",
      points: [
        "A 4096 × 4096 matrix holds 16,777,216 numbers.",
        "With r = 8, B has 4096 × 8 and A has 8 × 4096, so LoRA trains 65,536 numbers.",
        "That is 0.3906% of the matrix, about 0.39%.",
      ],
      formula: T`\#\text{LoRA}=d\,r+r\,k,\qquad \text{share}=\dfrac{d\,r+r\,k}{d\,k}`,
      inWords: "two thin matrices cost d times r plus r times k numbers, far fewer than the d times k of the matrix they update.",
      pitfalls: [
        { lead: "LoRA trains d·r + r·k, not d·k.", text: "For 4096 × 4096 and r = 8 that is 65,536 of 16,777,216 numbers, 0.39%. Writing r² or d·k loses the marks." },
      ],
      figure: "Two bars on a log scale: 16,777,216 for the matrix and 65,536 for LoRA, with the 0.39% ratio printed between them.",
    },
    {
      label: "Where it is inserted",
      points: [
        "LoRA is commonly inserted into the attention projections $\\texttt{q\\_proj}$ and $\\texttt{v\\_proj}$.",
        "A 32-layer model with d = 4096, both projections adapted at r = 8, trains 32 × 2 × 65,536 = 4,194,304 numbers.",
        "Those matrices hold 1,073,741,824 numbers.",
      ],
      pitfalls: [
        { lead: "Count every adapted matrix.", text: "A model has many matrices, so state which ones you adapt and how many layers when you quote a total. The percentage for one matrix does not change with the number of layers." },
      ],
      figure: "Attention block with q_proj, k_proj, v_proj, o_proj; thin LoRA paths lit on q_proj and v_proj only, the others grey.",
    },
    {
      label: "Rank and scale",
      points: [
        "A product through r numbers has rank at most r, so LoRA assumes the useful change is low rank.",
        "The rank r sets capacity and parameter count: start at 8 to 16 and raise it if the model underfits.",
        "Alpha scales the update; dropout regularises it.",
      ],
      formula: T`\operatorname{rank}(BA)\le r`,
      inWords: "the update can only live in an r-dimensional space, which is why a small r is enough when the change needed is simple.",
      pitfalls: [
        { lead: "Rank is not the matrix size.", text: "r is the inner width of the two thin matrices. A larger r gives more capacity and more parameters; it never exceeds min(d, k) in a useful way." },
      ],
      figure: "Slider for r from 1 to 64 moving two readouts together: trainable parameters rising linearly, and capacity bar widening.",
    },
    {
      label: "Start, train, merge",
      points: [
        "B starts at zero and A at small random values, so ΔW is zero and the model begins exactly as the base.",
        "Only B and A get gradients.",
        "After training, add ΔW into W0 for no extra inference cost, or keep the adapter separate and swap it per task.",
      ],
      figure: "Timeline: step 0 shows B as a zero block and the output equal to the base; later steps fill B in; a final merge arrow folds BA into W0.",
    },
    {
      label: "Full fine-tuning or LoRA?",
      points: [
        "Start with LoRA for large models.",
        "Move to full fine-tuning only when you have a clear quality reason and the resources.",
        "LoRA is often close to full fine-tuning and tends to preserve base behaviour better.",
        "QLoRA adds quantisation of the base.",
      ],
      pitfalls: [
        { lead: "LoRA is not guaranteed to match full fine-tuning.", text: "It is often close and much cheaper. Say often close, not equal." },
      ],
      figure: "Two-column comparison, full fine-tuning against LoRA, rows: memory, checkpoint size per task, adaptation strength, drift from base.",
    },
  ],
  exam: [
    {
      title: "LoRA on a 1024 × 1024 matrix",
      marks: 5,
      prompt: "LoRA freezes W0 (d × k) and trains B (d × r) and A (r × k). Describe LoRA and why it needs fewer trainable parameters. Then compute for d = k = 1024 and r = 4.",
      parts: [
        {
          ask: "Describe LoRA in two sentences.",
          marks: 2,
          answer: "LoRA freezes the pretrained matrix W0 and learns the update as a low-rank product, W' = W0 + (alpha/r) B A. Because B is d × r and A is r × k with r small, far fewer numbers are trained than in W0.",
        },
        {
          ask: "How many numbers are in W0, and how many does LoRA train?",
          marks: 2,
          answer: "W0: 1024 × 1024 = 1,048,576. LoRA: d·r + r·k = 1024·4 + 4·1024 = 4,096 + 4,096 = 8,192.",
        },
        {
          ask: "What share of W0 is that?",
          marks: 1,
          answer: "8,192 / 1,048,576 = 0.0078125, which is 0.78125%.",
        },
      ],
    },
    {
      title: "LoRA on the query and value projections of a small model",
      marks: 5,
      prompt: "A model has 12 layers with d = k = 768. LoRA with r = 16 is added to the query and value projections of every layer.",
      parts: [
        {
          ask: "Trainable numbers for one matrix and for one layer.",
          marks: 2,
          answer: "One matrix: 768·16 + 16·768 = 12,288 + 12,288 = 24,576. One layer has two adapted matrices: 2 × 24,576 = 49,152.",
        },
        {
          ask: "Total trainable numbers, and the numbers in the matrices being adapted.",
          marks: 2,
          answer: "Trainable: 12 × 49,152 = 589,824. Adapted matrices: 12 × 2 × 768 × 768 = 14,155,776.",
        },
        {
          ask: "Share of the adapted matrices that is trained, and the effect of halving r.",
          marks: 1,
          answer: "589,824 / 14,155,776 = 0.041667, about 4.17%. Halving r to 8 halves the trainable count to 294,912, about 2.08%.",
        },
      ],
    },
  ],
  data: {
    matrixSlide: { d: 4096, k: 4096, r: 8 },
    wholeModelSlide: { d: 4096, k: 4096, r: 8, targets: 2, layers: 32 },
    exam1: { d: 1024, k: 1024, r: 4 },
    exam2: { d: 768, k: 768, r: 16, targets: 2, layers: 12 },
    computed: {
      frozen4096: "loraSummary({d:4096,k:4096,r:8}).frozen = 16,777,216",
      lora4096: "loraParams(4096, 4096, 8) = 65,536",
      share4096: "lora4096 / frozen4096 = 0.390625%",
      wholeTrainable: "loraSummary({d:4096,k:4096,r:8,targets:2,layers:32}).total = 4,194,304",
      wholeAdapted: "loraSummary(...).adapted = 1,073,741,824",
      lora1024: "loraParams(1024, 1024, 4) = 8,192",
      share1024: "8192 / 1048576 = 0.78125%",
      lora768: "loraParams(768, 768, 16) = 24,576",
      exam2Trainable: "loraSummary({d:768,k:768,r:16,targets:2,layers:12}).total = 589,824",
      exam2Adapted: "loraSummary(...).adapted = 14,155,776",
      exam2Share: "589824 / 14155776 = 0.041667",
    },
  },
};
