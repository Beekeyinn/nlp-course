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
      formula: T`W'=W_0+\Delta W,\qquad \Delta W=\dfrac{\alpha}{r}\,BA
h=W'x=W_0x+\dfrac{\alpha}{r}\,BAx`,
      inWords: "keep the old matrix, add a small low-rank correction, and scale the correction by alpha over r. The layer output is that matrix applied to the input x.",
      symbols: [
        { sym: "$W'$", means: "merged matrix: the frozen matrix plus the scaled update" },
        { sym: "$W_0$", means: "frozen pretrained matrix, d rows by k columns" },
        { sym: "$\\Delta W$", means: "the update added to the frozen matrix" },
        { sym: "$\\alpha$", means: "scale factor of the update" },
        { sym: "$r$", means: "rank: the inner width of the two thin matrices" },
        { sym: "$B$", means: "trainable thin matrix, d rows by r columns" },
        { sym: "$A$", means: "trainable thin matrix, r rows by k columns" },
        { sym: "$x$", means: "input column, k numbers" },
        { sym: "$h$", means: "output column of the layer, d numbers" },
      ],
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
      symbols: [
        { sym: "$d$", means: "rows of the frozen matrix" },
        { sym: "$k$", means: "columns of the frozen matrix" },
        { sym: "$r$", means: "rank: the inner width of the two thin matrices" },
      ],
      pitfalls: [
        { lead: "LoRA trains d·r + r·k, not d·k.", text: "For 4096 × 4096 and r = 8 that is 65,536 of 16,777,216 numbers, 0.39%. Writing r² or d·k loses the marks." },
      ],
      figure: "Two bars on a log scale: 16,777,216 for the matrix and 65,536 for LoRA, with the 0.39% ratio printed between them.",
    },
    {
      label: "Where it is inserted",
      points: [
        "LoRA is commonly inserted into the attention projections q_proj and v_proj.",
        "A 32-layer model with d = 4096, both projections adapted at r = 8, trains 32 × 2 × 65,536 = 4,194,304 numbers.",
        "Those matrices hold 1,073,741,824 numbers.",
      ],
      formula: T`\text{LoRA total}=L\,t\,(d\,r+r\,k)
\text{adapted}=L\,t\,d\,k`,
      inWords: "one adapted matrix costs d times r plus r times k numbers; multiply by the matrices per layer and the layers. The adapted matrices hold d times k each.",
      symbols: [
        { sym: "$L$", means: "number of layers" },
        { sym: "$t$", means: "adapted matrices in each layer" },
        { sym: "$d, k$", means: "rows and columns of each adapted matrix" },
        { sym: "$r$", means: "rank of the adapters" },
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
        "The rank r sets capacity and parameter count. Hu et al. 2021 compared ranks from 1 to 64 and report that a small r already worked well on the tasks they tested.",
        "Alpha scales the update; dropout regularises it.",
      ],
      formula: T`\operatorname{rank}(BA)\le r`,
      inWords: "the update can only live in an r-dimensional space, which is why a small r is enough when the change needed is simple.",
      pitfalls: [
        { lead: "Rank is not the matrix size.", text: "r is the inner width of the two thin matrices. A larger r gives more capacity and more parameters, but the rank of B A is at most the smallest of r, d and k." },
      ],
      figure: "Slider for r from 1 to 64 moving two readouts together: trainable parameters rising linearly, and capacity bar widening.",
    },
    {
      label: "Start, train, merge",
      points: [
        "B starts at zero and A at random values, so ΔW is zero and the model begins exactly as the base.",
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
        "LoRA is often close to full fine-tuning. While the adapter stays unmerged, the base weights are unchanged and dropping the adapter gives the base model back.",
        "QLoRA adds quantisation of the base.",
      ],
      pitfalls: [
        { lead: "LoRA is not guaranteed to match full fine-tuning.", text: "It is often close and much cheaper. Say often close, not equal." },
      ],
      figure: "Two-column comparison, full fine-tuning against LoRA, rows: memory, checkpoint size per task, adaptation strength, drift from base.",
    },
  ],
  // New site fields (old site ignores them). {{placeholders}} fill from app/src/subjects/u5-1-4.js.
  intuition: {
    text: T`LoRA freezes the big matrix and trains two thin ones beside it. At $d$ = {{single.d}} and $r$ = {{single.r}}, that is {{c.single.perMatrix}} numbers against the matrix's {{c.single.frozen}}, or {{f.single.pct}}%. Double $r$ and the count doubles. Double $d$ and the share halves, because the count grows with $d$ but the matrix grows with $d$ squared. The update $B A$ has rank at most $r$.`,
    figure: "Slider and number box for the rank r (1 to 16) and for the matrix side d. Two log-scale bars, the frozen matrix and the LoRA update, with their counts printed; the share and the rank of a small demo update are printed below.",
  },
  workItOut: {
    kind: "calc",
    question: T`A frozen layer has $W_0$ = {{s.W0}}. LoRA adds $B$ = {{s.B}} and $A$ = {{s.A}}, with $\alpha$ = {{lora.alpha}} and $r$ = {{lora.r}}. For the input $x$ = {{s.x}}, find $W_0x$, $Ax$, $B(Ax)$, the scaled update and $h$. Then form $W'$ and show that $W'x$ equals $h$. Trap: scale by $\alpha / r$ before adding. Further parts follow.`,
    steps: [
      {
        label: "Set up the small example",
        calc: T`$x$ = {{s.x}}
$W_0$ = {{s.W0}}
$B$ = {{s.B}}
$A$ = {{s.A}}
$\alpha$ = {{lora.alpha}}, $r$ = {{lora.r}}`,
        why: "$W_0$ is frozen; only $B$ and $A$ are the trainable matrices. Their numbers are set by hand so the arithmetic is easy to follow.",
      },
      {
        label: "Frozen lane",
        formula: T`W_0x`,
        inWords: "take each row of the frozen matrix against the input column: multiply entry by entry, then add.",
        calc: T`{{s.rows.base.0}}
{{s.rows.base.1}}
{{s.rows.base.2}}
$W_0 x$ = {{s.base}}`,
        why: "The pretrained matrix acts on the input exactly as it did before.",
      },
      {
        label: "Adapter lane, first factor",
        formula: T`Ax`,
        inWords: "take each row of A against the input column, entry by entry, then add.",
        calc: T`{{s.rows.ax.0}}
{{s.rows.ax.1}}
$A x$ = {{s.ax}}`,
        why: "$A$ squeezes the input down to a column of $r$ numbers.",
      },
      {
        label: "Adapter lane, second factor",
        formula: T`B\,(Ax)`,
        inWords: "take each row of B against the column from the last step.",
        calc: T`{{s.rows.bax.0}}
{{s.rows.bax.1}}
{{s.rows.bax.2}}
$B (A x)$ = {{s.bax}}`,
        why: "$B$ spreads those $r$ numbers back out to the output size.",
      },
      {
        label: "Scale the update",
        formula: T`\dfrac{\alpha}{r}\,B(Ax)`,
        inWords: "multiply every number of the adapter output by alpha over r.",
        calc: T`$\alpha / r$ = {{lora.alpha}} / {{lora.r}} = {{ex.scale}}
update = {{ex.scale}} · {{s.bax}} = {{s.update}}`,
        why: "The scale sets how strongly the update counts.",
      },
      {
        label: "Add the two lanes",
        formula: T`h=W_0x+\dfrac{\alpha}{r}\,B(Ax)`,
        inWords: "add the frozen result and the scaled adapter result, number by number.",
        calc: T`$h$ = {{s.base}} + {{s.update}} = {{s.h}}`,
        why: "The output is the frozen result plus the update.",
      },
      {
        label: "Merge into one matrix",
        formula: T`\Delta W=\dfrac{\alpha}{r}\,BA,\qquad W'=W_0+\Delta W
W'x=h,\qquad \operatorname{rank}(\Delta W)\le r`,
        inWords: "multiply B by A, scale, add to the frozen matrix: the merged matrix gives the same h, and the update has rank at most r.",
        calc: T`$B A$ = {{s.BA}}
$\Delta W$ = $\alpha / r$ · $B A$ = {{ex.scale}} · {{s.BA}} = {{s.delta}}
$W'$ = $W_0$ + $\Delta W$ = {{s.merged}}
$W' x$ = {{s.hMerged}}
rank of $\Delta W$ = {{ex.rank}}, in a {{ex.d}} by {{ex.k}} matrix`,
        why: "Inference then needs no extra step. Trap: add the scaled product, not $B A$ alone, or $W' x$ will not equal $h$.",
      },
      {
        ask: T`Count the numbers LoRA trains in a {{single.d}} by {{single.k}} matrix at rank {{single.r}}, and their share of the matrix.`,
        label: "Count one matrix",
        formula: T`d\,r+r\,k,\qquad \dfrac{d\,r+r\,k}{d\,k}`,
        inWords: "B holds d times r numbers and A holds r times k; the share divides by the d times k of the matrix.",
        calc: T`$d$ = {{single.d}}, $k$ = {{single.k}}, $r$ = {{single.r}}
$B$ holds {{single.d}}·{{single.r}} = {{c.single.dr}}
$A$ holds {{single.r}}·{{single.k}} = {{c.single.rk}}
LoRA trains {{c.single.dr}} + {{c.single.rk}} = {{c.single.perMatrix}}
$W_0$ holds {{single.d}}·{{single.k}} = {{c.single.frozen}}
share = {{c.single.perMatrix}} / {{c.single.frozen}} = {{f.single.pct}}%`,
        why: "Two thin factors cost far fewer numbers than the matrix they update.",
      },
      {
        ask: T`Count the LoRA numbers when {{whole.targets}} matrices in each of {{whole.layers}} layers are adapted, and the numbers those matrices hold.`,
        label: "Count the whole model",
        formula: T`L\,t\,(d\,r+r\,k)`,
        inWords: "one matrix's numbers, times the adapted matrices per layer, times the layers.",
        calc: T`$L$ = {{whole.layers}}, $t$ = {{whole.targets}}
{{whole.layers}} layers · {{whole.targets}} matrices · {{c.single.perMatrix}} = {{c.whole.total}}
the adapted matrices hold {{c.whole.adapted}}`,
        why: "Quote the total for the matrices you adapt, together with the layer count.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: T`Start with the input column $x$ = {{s.x}}.` },
      { caption: T`The frozen lane multiplies $W_0$ by $x$ and gives {{s.base}}.` },
      { caption: T`The adapter lane multiplies $A$ by $x$ and gives {{s.ax}}.` },
      { caption: T`Multiplying that column by $B$ gives {{s.bax}}.` },
      { caption: T`Scale by $\alpha / r$ = {{lora.alpha}} / {{lora.r}} = {{ex.scale}} to get the update {{s.update}}.` },
      { caption: T`Add the two lanes: {{s.base}} + {{s.update}} = {{s.h}}.` },
      { caption: T`Fold the update into $W_0$ to get $W'$; $W' x$ is {{s.hMerged}}, the same as $h$.` },
    ],
  },
  check: [
    {
      q: "During LoRA fine-tuning, which weights are updated?",
      options: [
        "Every weight in $W_0$, along with the two thin matrices",
        "Only $B$ and $A$, while the pretrained $W_0$ stays frozen",
        "Only the bias terms, while $B$ and $A$ stay fixed",
        "Only $W_0$, after $B$ and $A$ have been fixed first",
      ],
      answer: 1,
      why: [
        "Not correct: $W_0$ is frozen and gets no gradient. Training it as well would be full fine-tuning, which LoRA avoids.",
        "Correct: gradients reach only $B$ and $A$. Freezing $W_0$ is what keeps the trainable count small.",
        "Not correct: the trainable weights of LoRA are $B$ and $A$, not the biases.",
        "Not correct: $W_0$ never trains, and $B$ and $A$ are exactly the part that does.",
      ],
    },
    {
      q: T`Why does LoRA start with $B$ set to zero?`,
      options: [
        "So the product $B A$ has the full rank of $W_0$ from the start",
        "So training can change only $A$ and leave $B$ alone throughout",
        "So the scale $\\alpha / r$ can be skipped while the model trains",
        "So $\\Delta W$ is zero and the model begins as the base model",
      ],
      answer: 3,
      why: [
        "Not correct: with $B$ at zero the product is the zero matrix, whose rank is zero, not the rank of $W_0$.",
        "Not correct: both matrices get gradients. $B$ simply starts from zero and grows as training moves it.",
        "Not correct: the scale $\\alpha / r$ still multiplies $B A$ at every step. At the start it multiplies zero.",
        "Correct: with $B$ at zero, $\\Delta W$ is zero, so the first output equals $W_0 x$ and training starts from the base model.",
      ],
    },
    {
      q: T`In the worked example the merged matrix $W'$ = $W_0$ + $\Delta W$ is applied to $x$ = {{s.x}}. What does $W' x$ give?`,
      options: [
        "{{s.hMerged}}, the same vector the two lanes give",
        "{{s.base}}, the output of the frozen lane alone",
        "{{s.update}}, the output of the adapter lane alone",
        "{{s.twice}}, with the update counted twice",
      ],
      answer: 0,
      why: [
        "Correct: $W'$ is {{s.merged}}, and applying it to $x$ gives {{s.hMerged}}, the same as {{s.base}} + {{s.update}}.",
        "Not correct: {{s.base}} is $W_0 x$ only. The merged matrix also contains $\\Delta W$, so the update is included.",
        "Not correct: {{s.update}} is $\\Delta W x$ only. The merged matrix also contains $W_0$, so the frozen part is included.",
        "Not correct: {{s.twice}} adds the update twice. Merging adds $\\Delta W$ to $W_0$ once, which gives {{s.h}}.",
      ],
    },
    {
      q: T`LoRA with $r$ = {{e1.r}} is added to a {{e1.d}} by {{e1.k}} matrix. What is the largest rank the update $B A$ can have?`,
      options: [
        "{{e1.d}}, the full size of the matrix",
        "The rank $r$, the inner width",
        "{{e1.twoR}}, since $B$ and $A$ each add {{e1.r}}",
        "{{e1.perMatrix}}, the count of trained numbers",
      ],
      answer: 1,
      why: [
        "Not correct: {{e1.d}} is the size of the matrix. $B A$ passes through only {{e1.r}} numbers, so its rank cannot reach {{e1.d}}.",
        "Correct: every column of $B A$ is a mix of the {{e1.r}} columns of $B$, so the rank is at most {{e1.r}}, far below {{e1.d}}.",
        "Not correct: the two factors do not add their widths. They share the inner width {{e1.r}}, so the limit stays {{e1.r}}.",
        "Not correct: {{e1.perMatrix}} counts trained numbers, not a rank. Rank counts independent rows or columns.",
      ],
    },
    {
      q: T`A frozen matrix has {{input.d}} rows and {{input.k}} columns, and LoRA uses rank {{input.r}}. How many numbers does LoRA train for this one matrix?`,
      compute: true,
      options: [
        "Only the numbers in $B$, rows times rank",
        "Both factors, with the columns taken as the rows",
        "Both factors: rows times rank plus rank times columns",
        "Every number in the frozen matrix",
      ],
      answer: 2,
      why: [
        "Not correct: {{alt.dr}} counts $B$ only, {{input.d}}·{{input.r}}. $A$ adds {{input.r}}·{{input.k}} = {{alt.rk}} more.",
        "Not correct: {{alt.kAsD}} counts both factors with {{input.d}} columns. The matrix has {{input.k}} columns, so $A$ holds {{alt.rk}}, not {{alt.dr}}.",
        "Correct: $B$ holds {{input.d}}·{{input.r}} = {{alt.dr}} and $A$ holds {{input.r}}·{{input.k}} = {{alt.rk}}, so LoRA trains {{alt.right}}, about {{f.alt.pct}}% of the {{alt.whole}} numbers in the matrix.",
        "Not correct: {{alt.whole}} is every number in the matrix, {{input.d}}·{{input.k}}. LoRA freezes the matrix and trains only the thin factors.",
      ],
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
          check: { label: "Numbers in W0, then numbers LoRA trains (2 numbers)", expectedKey: "exam1Counts", steps: ["W0 is d × k.", "B and A together: d·r + r·k."] },
        },
        {
          ask: "What share of W0 is that?",
          marks: 1,
          answer: "8,192 / 1,048,576 = 0.0078125, which is 0.78125%.",
          check: { label: "Share of W0 trained, in percent (1 number)", expectedKey: "exam1SharePct", tol: 0.01, steps: ["Divide the trained count by the numbers in W0.", "Multiply by 100 for percent."] },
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
          check: { label: "Numbers trained in one matrix, then in one layer (2 numbers)", expectedKey: "exam2Matrix", steps: ["One matrix: d·r + r·k.", "A layer adapts two matrices (query and value)."] },
        },
        {
          ask: "Total trainable numbers, and the numbers in the matrices being adapted.",
          marks: 2,
          answer: "Trainable: 12 × 49,152 = 589,824. Adapted matrices: 12 × 2 × 768 × 768 = 14,155,776.",
          check: { label: "Total trainable numbers, then numbers in the adapted matrices (2 numbers)", expectedKey: "exam2Totals", steps: ["Trainable: one layer's count times the number of layers.", "Adapted: layers × 2 × d × k."] },
        },
        {
          ask: "Share of the adapted matrices that is trained, and the effect of halving r.",
          marks: 1,
          answer: "589,824 / 14,155,776 = 0.041667, about 4.17%. Halving r to 8 halves the trainable count to 294,912, about 2.08%.",
          check: {
            label: "Share of the adapted matrices trained in percent, then the trainable count when r is halved (2 numbers)",
            expectedKey: "exam2ShareHalf",
            tol: 0.01,
            steps: ["Trainable / adapted, times 100.", "The count is linear in r, so half r gives half the count."],
          },
        },
      ],
    },
  ],
  data: {
    matrixSlide: { d: 4096, k: 4096, r: 8 },
    wholeModelSlide: { d: 4096, k: 4096, r: 8, targets: 2, layers: 32 },
    exam1: { d: 1024, k: 1024, r: 4 },
    exam2: { d: 768, k: 768, r: 16, targets: 2, layers: 12 },
    // Worked 3 x 3 case for Work it out and See it: small integers, alpha / r = 2. x is a k x 1 column.
    examples: {
      lora: { x: [[1], [2], [1]], W0: [[1, 0, 2], [0, 1, 1], [2, 1, 0]], B: [[1, 0], [0, 1], [2, 1]], A: [[1, 2, 0], [0, 1, 1]], alpha: 4, r: 2 },
      demo: { size: 6, maxRank: 16 }, // rank readout of the Intuition figure
    },
    // Published constants (cite is author metadata, never rendered).
    facts: {
      rankRange: { value: [1, 64], unit: "adapter ranks compared", cite: "Hu et al. 2021, arXiv 2106.09685, Table 6" },
    },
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
