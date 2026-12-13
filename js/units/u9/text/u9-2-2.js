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
      formula: T`E=N_{\text{gpu}}\cdot\dfrac{P}{1000}\cdot t\cdot\text{PUE}\ \ [\text{kWh}],\qquad \text{CO}_2=E\cdot\dfrac{g}{1000}\ \ [\text{kg}]`,
      inWords: "multiply the number of GPUs by their power and the hours run, add the data centre overhead, then multiply by the grid's grams of CO₂ per kWh.",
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
      formula: T`C\approx 6ND,\qquad \text{GPU-hours}=\dfrac{C}{\text{peak}\times\text{MFU}\times 3600}`,
      inWords: "compute grows with the number of parameters times the number of tokens; divide by the speed actually achieved to get hours.",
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
  ],
  exam: [
    {
      prompt: "A fine-tuning job uses 16 GPUs at 400 W for 100 hours with PUE 1.2. (8 marks)",
      parts: [
        { ask: "Compute the energy in kWh.", marks: 3, answer: "E = 16 × 0.4 × 100 × 1.2 = 768 kWh." },
        { ask: "Compute the CO₂ on a 30 g/kWh grid and on an 800 g/kWh grid.", marks: 3, answer: "30 g/kWh: 768 × 30 / 1000 = 23.04 kg. 800 g/kWh: 768 × 800 / 1000 = 614.4 kg." },
        { ask: "What does the comparison show?", marks: 2, answer: "The same energy gives a footprint more than 26 times larger on the dirtier grid (614.4 / 23.04 = 26.7), so where and when you train matters." },
      ],
    },
    {
      prompt: "A 7-billion-parameter model is trained on 1 trillion tokens. (6 marks)",
      parts: [
        { ask: "Estimate the training compute with C = 6ND.", marks: 2, answer: "C = 6 × 7 × 10⁹ × 10¹² = 4.2 × 10²² FLOPs." },
        { ask: "Convert it into GPU-hours at 312 TFLOPS and 40 percent utilisation.", marks: 2, answer: "4.2 × 10²² / (312 × 10¹² × 0.4) = 3.365 × 10⁸ seconds, which is 93,483 GPU-hours." },
        { ask: "Name two ways to cut the impact.", marks: 2, answer: "Reuse or fine-tune an existing model, and distil or quantise it; also train on a low-carbon grid and report the energy used." },
      ],
    },
  ],
  data: {
    run: { gpus: 64, watts: 400, hours: 168, pue: 1.2 },
    grids: [{ name: "hydro-heavy", gramsPerKwh: 30 }, { name: "world average", gramsPerKwh: 450 }, { name: "coal-heavy", gramsPerKwh: 800 }],
    fineTune: { gpus: 16, watts: 400, hours: 100, pue: 1.2 },
    scale: { params: 7e9, tokens: 1e12, peakTflops: 312, mfu: 0.4 },
    computed: {
      "run.energy": "trainingEnergyKwh({ gpus: 64, watts: 400, hours: 168, pue: 1.2 }) = 5160.96",
      "run.co2": "co2Kg(5160.96, g) for g = 30, 450, 800 = [154.83, 2322.43, 4128.77]",
      "fineTune.energy": "trainingEnergyKwh({ gpus: 16, watts: 400, hours: 100, pue: 1.2 }) = 768",
      "fineTune.co2": "co2Kg(768, g) for g = 30, 800 = [23.04, 614.4]",
      "scale.flops": "trainingFlops(7e9, 1e12) = 4.2e22",
      "scale.gpuHours": "gpuHours(4.2e22, { peakTflops: 312, mfu: 0.4 }) = 93483",
      "scale.tokensPerParam": "tokensPerParam(7e9, 1e12) = 142.86",
    },
  },
};
