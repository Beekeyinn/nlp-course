// 9.2.2 Environmental impact of training. Moderate depth. Reuses js/core/ethics.js (trainingEnergyKwh, co2Kg, trainingFlops, gpuHours).
const T = String.raw;

export const subject = {
  id: "u9-2-2",
  title: "Environmental impact of training",
  theory: [
    {
      label: "Energy first, carbon second",
      points: [
        "Training uses GPUs for days.",
        "Energy in kWh = GPUs × watts per GPU / 1000 × hours × PUE, where PUE is the data centre's overhead factor.",
        "Carbon is energy times how dirty the electricity is.",
        "The same run can emit very different carbon on different grids.",
      ],
      formula: T`E=G\dfrac{\text{watts}}{1000}\,t\,\text{PUE}\qquad
\text{CO}_2=E\cdot\dfrac{\text{grid}}{1000}`,
      inWords: "multiply the number of GPUs by their power and the hours run, add the data centre overhead, then multiply by the grid's grams of CO₂ per kWh.",
      symbols: [
        { sym: "$E$", means: "the energy the run uses, in kilowatt-hours (kWh)" },
        { sym: "$G$", means: "the number of GPUs" },
        { sym: "$\\text{watts}$", means: "the power one GPU draws, in watts" },
        { sym: "$1000$", means: "watts in a kilowatt, so power is counted in kilowatts" },
        { sym: "$t$", means: "the hours the run lasts" },
        { sym: "$\\text{PUE}$", means: "the data centre's overhead factor: all its energy over the energy of the computers alone" },
        { sym: "$\\text{CO}_2$", means: "the carbon the run emits, in kilograms (kg)" },
        { sym: "$\\text{grid}$", means: "the grams of CO₂ released per kWh of the grid's electricity" },
      ],
      figure: "A pipeline from GPUs and hours into kWh, then a grid dial selecting g per kWh, ending in kilograms of CO₂.",
      pitfalls: [
        { lead: "Energy and carbon are different.", text: "kWh does not change with the grid; kg CO₂ does. Quote both and name the grid." },
        { lead: "Do not forget PUE.", text: "Omitting the data centre overhead understates energy. With PUE 1.2 the figure is 20 percent higher." },
      ],
    },
    {
      label: "A worked run",
      points: [
        "64 GPUs at 400 W for 168 hours with PUE 1.2: 64 × 0.4 × 168 × 1.2 = 5,160.96 kWh.",
        "Hydro-heavy grid (30 g/kWh): 154.83 kg of CO₂.",
        "World average (450): 2,322.43 kg.",
        "Coal-heavy grid (800): 4,128.77 kg, a factor of 27 above the hydro-heavy grid.",
      ],
      figure: "One energy bar of 5,160.96 kWh and three carbon bars for the three grids, labelled 154.83, 2322.43 and 4128.77 kg.",
    },
    {
      label: "How much compute",
      points: [
        "For a dense transformer, training needs about 6 × N × D floating-point operations for N parameters and D tokens.",
        T`A 7-billion-parameter model on 1 trillion tokens needs $6 \times 7 \times 10^{9} \times 10^{12} = 4.2 \times 10^{22}$ FLOPs.`,
        "At 312 TFLOPS peak and 40 percent utilisation, that is about 93,483 GPU-hours.",
      ],
      formula: T`C\approx 6ND\qquad
S=\text{peak}\times\text{MFU}\qquad
\text{GPU-hours}=\dfrac{C}{S\cdot 3600}`,
      inWords: "compute grows with the number of parameters times the number of tokens; divide by the speed actually achieved to get hours.",
      symbols: [
        { sym: "$C$", means: "the total training compute, in floating-point operations (FLOPs)" },
        { sym: "$\\approx$", means: "approximately equal: the rule gives an estimate, not a measurement" },
        { sym: "$6$", means: "about six operations per parameter per token, counting the forward and backward passes" },
        { sym: "$N$", means: "the number of model parameters" },
        { sym: "$D$", means: "the number of training tokens" },
        { sym: "$S$", means: "the speed the GPU actually reaches, in FLOPs per second" },
        { sym: "$\\text{peak}$", means: "the GPU's peak speed, in FLOPs per second" },
        { sym: "$\\text{MFU}$", means: "model FLOPs utilisation: the fraction of peak speed actually reached" },
        { sym: "$3600$", means: "seconds in one hour" },
        { sym: "$\\text{GPU-hours}$", means: "the time on one GPU that the run needs, in hours" },
      ],
      figure: "Two sliders for N and D multiplying into a FLOPs bar, which divides by the GPU speed into a GPU-hours figure.",
      pitfalls: [
        { lead: "6ND is a rule of thumb.", text: "It fits dense transformers and ignores some costs. Call it an estimate, not a measurement." },
      ],
    },
    {
      label: "Reducing the footprint",
      points: [
        "Train less: reuse and fine-tune an existing model, not train from scratch.",
        "Make it smaller: distillation, quantisation, efficient architectures.",
        "Choose cleaner hardware and a low-carbon grid and time.",
        "Report energy and carbon with the results, so cost is part of the comparison.",
      ],
      figure: "A four-lever panel: reuse, shrink, clean grid, report, each moving a footprint bar down.",
      pitfalls: [
        { lead: "Training is not the whole bill.", text: "Serving a popular model for months can use more energy than training it. Include inference when you compare." },
      ],
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Energy is power times hours times PUE; carbon is energy times the grid's grams per kWh.",
        "One run emits different carbon on different grids: quote kWh, kg and the grid.",
        "Compute is about 6ND operations, an estimate for dense models.",
        "Divide compute by the speed reached to get GPU-hours.",
        "Cut the footprint: reuse, shrink, clean grid, report.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "A fine-tuning job uses 16 GPUs at 400 W for 100 hours with PUE 1.2. (8 marks)",
      parts: [
        {
          ask: "Compute the energy in kWh.",
          marks: 3,
          answer: "1 mark: energy is GPUs × kW per GPU × hours × PUE, and {{n.fine.watts}} W is {{n.fine.kwPerGpu}} kW. 1 mark: {{n.fine.gpus}} × {{n.fine.kwPerGpu}} × {{n.fine.hours}} × {{n.fine.pue}}. 1 mark: = {{n.fine.kwh}} kWh.",
          check: { label: "Energy in kWh (1 number)", expectedKey: "exEnergy", steps: ["GPUs × kW per GPU × hours × PUE."] },
        },
        {
          ask: "Compute the CO₂ on a 30 g/kWh grid and on an 800 g/kWh grid.",
          marks: 3,
          answer: "1 mark: carbon = kWh × g per kWh / 1000. 1 mark: {{n.fine.g.0}} g/kWh: {{n.fine.kwh}} × {{n.fine.g.0}} / {{n.unit.kilo}} = {{n.fine.co2.0}} kg. 1 mark: {{n.fine.g.1}} g/kWh: {{n.fine.kwh}} × {{n.fine.g.1}} / {{n.unit.kilo}} = {{n.fine.co2.1}} kg.",
          check: { label: "kg of CO₂ on the clean grid, then on the coal-heavy grid (2 numbers)", expectedKey: "exCo2", tol: 0.01, steps: ["kWh × g per kWh / 1000."] },
        },
        {
          ask: "What does the comparison show?",
          marks: 2,
          answer: "1 mark: the same energy gives a footprint more than {{n.fine.floorRatio}} times larger on the dirtier grid ({{n.fine.co2.1}} / {{n.fine.co2.0}} = {{n.fine.ratio}}). 1 mark: so where and when you train matters.",
        },
      ],
    },
    {
      prompt: "A 7-billion-parameter model is trained on 1 trillion tokens. (6 marks)",
      parts: [
        {
          ask: "Estimate the training compute with C = 6ND.",
          marks: 2,
          answer: "1 mark: N = {{big.params}} parameters and D = {{big.tokens}} tokens. 1 mark: C = 6 × {{big.params}} × {{big.tokens}} = {{big.flops}} FLOPs.",
        },
        {
          ask: "Convert it into GPU-hours at 312 TFLOPS and 40 percent utilisation.",
          marks: 2,
          answer: "1 mark: the peak {{n.scale.peakTflops}} TFLOPS is {{big.peak}} FLOPs per second, so the speed reached is {{big.peak}} × {{n.scale.mfu}} = {{big.speed}} FLOPs per second, and the run takes {{big.flops}} / ({{big.speed}}) = {{big.seconds}} seconds. 1 mark: divide by {{n.unit.hour}} seconds per hour: about {{n.scale.hoursWhole}} GPU-hours.",
          check: { label: "GPU-hours (1 number)", expectedKey: "exHours", tol: 1, steps: ["Speed reached = peak × utilisation.", "Seconds = FLOPs / speed; divide by 3600."] },
        },
        { ask: "Name two ways to cut the impact.", marks: 2, answer: "1 mark: reuse or fine-tune an existing model, and distil or quantise it. 1 mark: train on a low-carbon grid, and report the energy used." },
      ],
    },
  ],
  intuition: {
    text: "Energy comes first, carbon second. Here {{n.run.gpus}} GPUs at {{n.run.watts}} W for {{n.run.hours}} hours with PUE {{n.run.pue}} use {{n.run.kwh}} kWh. The same energy gives {{n.grids.0.co2}} kg of CO₂ on a {{grids.0.name}} grid and {{n.grids.2.co2}} kg on a {{grids.2.name}} grid, about {{n.ratioWhole}} times as much. Change the GPUs, power, hours or PUE: the energy moves all three bars together, and the grid sets how tall each stands.",
    figure: "Four sliders: GPUs, watts per GPU, hours and PUE. Beneath them the energy in kWh, then three bars on one scale, the carbon in kg on a hydro-heavy, a world-average and a coal-heavy grid, each with its grams per kWh printed. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    steps: [
      {
        label: "Convert watts to kilowatts",
        calc: T`{{n.run.watts}} W / {{n.unit.kilo}} = {{n.run.kwPerGpu}} kW per GPU`,
        why: "Energy is counted in kilowatt-hours, so the power of one GPU is divided by a thousand first.",
      },
      {
        label: "Find the power of every GPU together",
        calc: T`{{n.run.gpus}} × {{n.run.kwPerGpu}} = {{n.run.clusterKw}} kW`,
        why: "Each GPU draws the same power, so the count multiplies it.",
      },
      {
        label: "Multiply by the hours",
        calc: T`{{n.run.clusterKw}} × {{n.run.hours}} = {{n.run.chipKwh}} kWh`,
        why: "Power held for some hours is energy: kilowatts times hours gives kilowatt-hours.",
      },
      {
        label: "Add the data centre overhead",
        calc: T`{{n.run.chipKwh}} × {{n.run.pue}} = {{n.run.kwh}} kWh`,
        why: "Cooling and power supply use energy too. PUE is that overhead as a factor, so the energy drawn is the chips' energy times PUE.",
      },
      {
        label: "Turn the energy into carbon on each grid",
        calc: T`{{grids.0.name}}: {{n.run.kwh}} × {{n.grids.0.g}} / {{n.unit.kilo}} = {{n.grids.0.co2}} kg
{{grids.1.name}}: {{n.run.kwh}} × {{n.grids.1.g}} / {{n.unit.kilo}} = {{n.grids.1.co2}} kg
{{grids.2.name}}: {{n.run.kwh}} × {{n.grids.2.g}} / {{n.unit.kilo}} = {{n.grids.2.co2}} kg`,
        why: "A grid's figure is grams of CO₂ per kWh. Multiply by the energy, then divide by a thousand to turn grams into kilograms.",
      },
      {
        label: "Compare the grids",
        calc: T`{{n.grids.2.co2}} / {{n.grids.0.co2}} = {{n.ratio}}`,
        why: "The energy is the same on every grid, so the carbon differs only by the grid figure. Name the grid whenever you quote a carbon number.",
      },
      {
        label: "Estimate the training compute",
        calc: T`6 × {{big.params}} × {{big.tokens}} = {{big.flops}} FLOPs`,
        why: "For a dense transformer, about six operations per parameter per token. It is an estimate, not a measurement.",
      },
      {
        label: "Find the speed the GPU actually reaches",
        calc: T`{{n.scale.peakTflops}} TFLOPS = {{big.peak}} FLOPs per second
{{big.peak}} × {{n.scale.mfu}} = {{big.speed}} FLOPs per second`,
        why: "No GPU holds its peak speed. Utilisation is the fraction it reaches, so the working speed is the peak times that fraction.",
      },
      {
        label: "Divide the compute by the speed",
        calc: T`{{big.flops}} / ({{big.speed}}) = {{big.seconds}} seconds`,
        why: "Compute divided by operations per second is the time one GPU would need.",
      },
      {
        label: "Divide by the seconds in an hour",
        calc: T`{{big.seconds}} / {{n.unit.hour}} ≈ {{n.scale.hoursWhole}} GPU-hours`,
        why: "GPU-hours count the time summed over all GPUs. On twice the GPUs a job takes about half the hours, so its GPU-hours stay near the same.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with {{n.run.gpus}} GPUs that each draw {{n.run.kwPerGpu}} kW: together {{n.run.clusterKw}} kW." },
      { caption: "Run them for {{n.run.hours}} hours: {{n.run.clusterKw}} × {{n.run.hours}} = {{n.run.chipKwh}} kWh." },
      { caption: "Add the data centre overhead, PUE {{n.run.pue}}: {{n.run.chipKwh}} × {{n.run.pue}} = {{n.run.kwh}} kWh." },
      { caption: "Multiply by each grid's grams per kWh: {{n.grids.0.co2}} kg, {{n.grids.1.co2}} kg and {{n.grids.2.co2}} kg." },
      { caption: "Turn to compute: {{big.params}} parameters on {{big.tokens}} tokens need 6ND = {{big.flops}} FLOPs." },
      { caption: "The GPU reaches {{big.peak}} × {{n.scale.mfu}} = {{big.speed}} FLOPs per second, not its peak." },
      { caption: "Divide the compute by that speed: {{big.seconds}} seconds." },
      { caption: "Divide by {{n.unit.hour}} seconds per hour: about {{n.scale.hoursWhole}} GPU-hours." },
    ],
  },
  check: [
    {
      q: "One training run uses {{n.run.kwh}} kWh. It is repeated on a coal-heavy grid instead of a hydro-heavy one. What changes?",
      options: [
        "The energy rises, because dirtier electricity delivers less power per kWh.",
        "Carbon rises but energy stays the same, because the grid figure differs.",
        "Nothing changes, because the same GPUs run for the same hours.",
        "The PUE rises, because a dirtier grid adds overhead to the data centre.",
      ],
      answer: 1,
      why: [
        "Not correct: a kWh is a unit of energy whatever the source. The GPUs draw the same power for the same hours, so the energy stays {{n.run.kwh}} kWh.",
        "Correct: the energy stays {{n.run.kwh}} kWh, but the carbon is {{n.grids.0.co2}} kg on the hydro-heavy grid and {{n.grids.2.co2}} kg on the coal-heavy one, because the grams per kWh differ.",
        "Not correct: the energy does stay the same, but the carbon does not. It is the energy times the grid's grams per kWh.",
        "Not correct: PUE describes the data centre's own overhead, not the grid that supplies it, so a different grid leaves it unchanged.",
      ],
    },
    {
      q: "A data centre has a PUE of {{n.run.pue}}. What does that mean for the energy of a training run?",
      options: [
        "The GPUs finish the job sooner, so the run needs fewer hours of energy.",
        "Only the GPUs count, so the factor can be ignored when counting kWh.",
        "The grid emits less carbon per kWh, so the whole footprint shrinks.",
        "The centre draws more than its GPUs, so their energy is multiplied by it.",
      ],
      answer: 3,
      why: [
        "Not correct: PUE does not change how fast the GPUs work. It scales the energy the centre draws for the hours the run takes.",
        "Not correct: cooling and power supply use energy too. Leaving PUE out understates the total, here {{n.run.chipKwh}} kWh against {{n.run.kwh}} kWh.",
        "Not correct: the grams per kWh belong to the grid, not the data centre. PUE changes the kWh, not the grams per kWh.",
        "Correct: for every kWh the GPUs use, the centre draws {{n.run.pue}} kWh in all, so {{n.run.chipKwh}} kWh becomes {{n.run.kwh}} kWh.",
      ],
    },
    {
      q: "A job uses {{input.gpus}} GPUs at {{input.watts}} W for {{input.hours}} hours with PUE {{input.pue}}, on a grid of {{input.gramsPerKwh}} g of CO₂ per kWh. How many kg of CO₂ does it emit?",
      compute: true,
      options: [
        "Stop at the energy in kWh, since carbon is the same number",
        "Leave out PUE, since only the GPUs use power",
        "Multiply the energy in kWh, overhead included, by the grid figure and convert grams to kilograms",
        "Use the watts as given, without converting them to kilowatts",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.kwh}} is the energy in kWh, not the carbon. The grid figure still has to multiply it.",
        "Not correct: dropping PUE gives {{f.alt.noPue}} kg. The centre's overhead is part of the energy drawn, so it must stay in.",
        "Correct: the energy is {{input.gpus}} × {{n.alt.kwPerGpu}} × {{input.hours}} × {{input.pue}} = {{n.alt.kwh}} kWh, and {{n.alt.kwh}} × {{input.gramsPerKwh}} / {{n.unit.kilo}} = {{f.alt.co2}} kg.",
        "Not correct: {{f.alt.unconverted}} kg is a thousand times too large, because the watts were never turned into kilowatts.",
      ],
    },
    {
      q: "A model has N parameters and is trained on D tokens. What does the product 6ND give?",
      options: [
        "A rough estimate of the compute to train a dense transformer",
        "The exact operation count, read off the training log",
        "The number of GPUs needed, so a bigger model needs more of them",
        "The training energy in kWh, so no power figure is needed",
      ],
      answer: 0,
      why: [
        "Correct: for {{big.params}} parameters on {{big.tokens}} tokens it gives {{big.flops}} FLOPs. It is an estimate for dense models, not a measurement.",
        "Not correct: 6ND is a rule of thumb. A real run may cost more or less, so the figure is called an estimate.",
        "Not correct: it counts operations, not machines. The GPU count follows only after the compute is divided by the speed each GPU reaches.",
        "Not correct: it counts operations, not energy. Power, hours and PUE are still needed to turn compute into kWh.",
      ],
    },
    {
      q: "A paper reports only the energy of one training run. Why is that an incomplete picture of the model's footprint?",
      options: [
        "Training is always the larger share, so any later use can be left out.",
        "Serving a model to many users for months can use more energy than training.",
        "Energy is not part of a footprint, since only the carbon number counts.",
        "The GPU count is the true cost, since energy cannot be measured.",
      ],
      answer: 1,
      why: [
        "Not correct: the share varies. A popular model can run for months, so serving may outweigh training.",
        "Correct: inference adds up over many users and many months, so a fair comparison counts it as well as training.",
        "Not correct: carbon is the energy times the grid figure, so energy is the first half of the footprint and both numbers are worth quoting.",
        "Not correct: energy can be measured or estimated, as in the run above. The GPU count is only one input to it.",
      ],
    },
  ],
  data: {
    run: { gpus: 64, watts: 400, hours: 168, pue: 1.2 },
    grids: [{ name: "hydro-heavy", gramsPerKwh: 30 }, { name: "world average", gramsPerKwh: 450 }, { name: "coal-heavy", gramsPerKwh: 800 }],
    fineTune: { gpus: 16, watts: 400, hours: 100, pue: 1.2 },
    scale: { params: 7e9, tokens: 1e12, peakTflops: 312, mfu: 0.4 },
    // Illustrative slider ranges and the alternative run of the Check compute question (not the worked 64 GPUs).
    ranges: { gpus: { min: 1, max: 256, step: 1 }, watts: { min: 100, max: 700, step: 50 }, hours: { min: 1, max: 720, step: 1 }, pue: { min: 1, max: 2, step: 0.1 } },
    altRun: { gpus: 3, watts: 300, hours: 50, pue: 1.5, gramsPerKwh: 455 },
    computed: {
      "run.energy": "trainingEnergyKwh({ gpus: 64, watts: 400, hours: 168, pue: 1.2 }) = 5160.96",
      "run.co2": "co2Kg(5160.96, g) for g = 30, 450, 800 = [154.83, 2322.43, 4128.77]",
      "fineTune.energy": "trainingEnergyKwh({ gpus: 16, watts: 400, hours: 100, pue: 1.2 }) = 768",
      "fineTune.co2": "co2Kg(768, g) for g = 30, 800 = [23.04, 614.4]",
      "scale.flops": "trainingFlops(7e9, 1e12) = 4.2e22",
      "scale.gpuHours": "gpuHours(4.2e22, { peakTflops: 312, mfu: 0.4 }) = 93483",
      "scale.tokensPerParam": "tokensPerParam(7e9, 1e12) = 142.86",
      "altRun.co2": "co2Kg(trainingEnergyKwh({ gpus: 3, watts: 300, hours: 50, pue: 1.5 }), 455) = co2Kg(67.5, 455) = 30.7125",
    },
  },
};
