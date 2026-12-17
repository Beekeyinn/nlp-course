// 6.1.4 In-context learning. Plain data, no DOM. Theory, pitfalls and one exam item; budget arithmetic only.
const T = String.raw;

export const subject = {
  id: "u6-1-4",
  title: "In-context learning",
  theory: [
    {
      label: "What it is",
      points: [
        "In-context learning (ICL) is a model adapting its answers to instructions and examples placed in the prompt, with no change to its weights.",
        "Zero-shot, one-shot and few-shot prompting are all ICL.",
        "The learning lives in the context for one call and is gone when the call ends.",
      ],
      figure: "A prompt box with example cards feeding a frozen model; the output changes while a lock icon on the weights stays closed; when the prompt is cleared the model returns to its default.",
      pitfalls: [
        {
          lead: "ICL is not training",
          text: "No gradient step and no weight change happen. The same model gives a different answer because its input is different.",
        },
        {
          lead: "It is not permanent",
          text: "What the model picked up from the prompt is gone on the next call unless you send the examples again.",
        },
      ],
    },
    {
      label: "Evidence",
      points: [
        "Brown et al. (2020) evaluated GPT-3 in zero-shot, one-shot and few-shot settings.",
        "Performance often improved as examples were added and as the model grew; the trend is qualitative, not exact scores.",
        "Large causal models can often pick up a pattern from the prompt.",
      ],
      figure: "Line chart with three curves for small, medium and large models, accuracy rising with the number of examples, the largest model steepest.",
    },
    {
      label: "What the examples teach",
      points: [
        "Examples show the label set, the kind of inputs and the answer format.",
        "Min et al. (2022) found that format and label space mattered more than whether each example's label was correct.",
        "So examples often tell the model what the task looks like, not new facts.",
      ],
      figure: "Example cards with three highlighted parts (input style, label set, output format) while the label correctness badge is greyed out.",
    },
    {
      label: "In-context learning against fine-tuning",
      points: [
        "ICL changes no weights, needs only a few examples, costs little to set up and forgets after the call, but spends tokens on every request.",
        "Fine-tuning changes weights, needs more data and training, costs more up front and persists.",
        "A fine-tuned model then needs fewer prompt tokens per call.",
      ],
      formula: T`\text{extra per call}=k\,n_{\text{example}}\qquad\text{total}=c\,k\,n_{\text{example}}`,
      inWords: "the examples add the same tokens to every call, so the total grows with the number of examples and the number of calls.",
      symbols: [
        { sym: T`$k$`, means: "number of examples in the prompt" },
        { sym: T`$n_{\text{example}}$`, means: "tokens in one example" },
        { sym: T`$c$`, means: "number of calls that carry the same examples" },
      ],
      figure: "Two-column table: ICL and fine-tuning, rows: weights, data needed, set-up cost, per-call cost, persistence.",
    },
    {
      label: "Limits",
      points: [
        "ICL is bounded by the context window.",
        "With a 4096-token window, 30 instruction tokens, a 20-token query, 200 tokens reserved for the answer and 25-token examples, at most 153 examples fit.",
        "Results are also sensitive to which examples are chosen and in what order, and the effect does not persist.",
      ],
      figure: "Context-window bar filled by instructions, examples and query; the leftover gap marked as answer space; an order-swap button reshuffles examples and a result badge flickers.",
      pitfalls: [
        {
          lead: "More examples are limited by the window",
          text: "Each example costs tokens, and past a point they crowd out the query and answer. Choose a few good ones.",
        },
        {
          lead: "Examples are not a guarantee",
          text: "The result depends on example choice, wording and order, and varies between models. Test the prompt on held-out cases.",
        },
      ],
    },
    {
      label: "A simple way to see it",
      points: [
        "Prompting is conditioning: examples earlier in the text make the next-token distribution put more weight on answers that match the pattern.",
        "Attention lets the model copy the pattern it has just read.",
        "The model is not retrained; its probabilities are conditioned on a longer input.",
      ],
      figure: "Attention arrows from the query's last token back to the example outputs, thick on the matching label words, with the resulting probability bar shifting.",
    },
    {
      label: "How many examples fit",
      points: [
        "The window must hold the instructions, the examples and the query, and leave room for the answer.",
        "Take the window, remove the fixed parts and the reserve, divide by one example and round down.",
        "The largest count is a ceiling, not a target: a few varied examples usually work better than a full window.",
      ],
      formula: T`k_{\max}=\text{floor}\!\left(\dfrac{W-n_{\text{instr}}-n_{\text{query}}-n_{\text{reserve}}}{n_{\text{example}}}\right)`,
      inWords: "remove everything that is not an example from the window, then count how many whole examples fit in what is left.",
      symbols: [
        { sym: T`$k_{\max}$`, means: "largest number of examples that fits" },
        { sym: T`$W$`, means: "size of the context window in tokens" },
        { sym: T`$n_{\text{instr}}$`, means: "tokens in the instructions" },
        { sym: T`$n_{\text{query}}$`, means: "tokens in the new input to answer" },
        { sym: T`$n_{\text{reserve}}$`, means: "tokens kept free for the model's answer" },
        { sym: T`$n_{\text{example}}$`, means: "tokens in one example" },
        { sym: T`$\text{floor}$`, means: "round down to the whole number below" },
      ],
      figure: "A window bar with the instruction, query and reserve blocks fixed, and example blocks filling the space between until one more would overflow.",
      pitfalls: [
        {
          lead: "Round down, never up",
          text: "Room for part of an example is not room for an example. The count is always the whole number below the division.",
        },
      ],
    },
    {
      label: "Remember",
      points: [
        "In-context learning changes the input, never the weights.",
        "What the model picks up lasts for one call; send the examples again.",
        "Examples mostly show the task: label set, input style and answer format.",
        "Each example costs tokens on every call, and the window caps how many fit.",
        "Fine-tuning changes weights and persists; ICL is the cheap first try.",
      ],
      figure: "A short checklist card.",
    },
  ],
  exam: [
    {
      title: "In-context learning against fine-tuning",
      marks: 5,
      prompt: "A team must teach a model to tag support tickets. Compare in-context learning with fine-tuning for this job and recommend one.",
      parts: [
        {
          ask: "Define in-context learning and say what changes.",
          marks: 1,
          answer: "1 mark: the model uses instructions and examples in the prompt to do the task, and no weights change, only the input.",
        },
        {
          ask: "Give three differences from fine-tuning.",
          marks: 3,
          answer: "1 mark: weights. ICL updates none; fine-tuning updates them on a labelled set. 1 mark: data and cost. ICL needs a handful of examples and no training; fine-tuning needs more data and compute up front. 1 mark: persistence and tokens. ICL lasts one call and spends tokens on every call; the fine-tuned change persists and each call needs a shorter prompt.",
        },
        {
          ask: "Recommend one and say why.",
          marks: 1,
          answer: "1 mark: start with few-shot ICL because it is fastest and cheapest to test with a few labelled tickets, and move to fine-tuning if volume is high, labels are subtle and token cost or accuracy needs it.",
        },
      ],
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-1-4.js.
  intuition: {
    text: "The window holds {{window}} tokens. Instructions take {{instr}}, the query {{query}} and {{reserve}} stay free for the answer, so examples of {{example}} tokens each share the {{room}} tokens left: {{fit}} fit. Move the two sliders to see the count change. The weights never change: in the toy model, {{k}} examples lift Negative from {{f.p0.2}} to {{f.p4.2}}.",
    figure:
      "Two sliders: the number of examples and the window size. A prompt stack of the instruction, the examples and the query against the window, a line with the prompt tokens, the room and the largest number of examples that fits, and a table of the toy class probabilities.",
  },
  workItOut: {
    kind: "walk",
    question: T`A team puts examples in a prompt instead of fine-tuning. The window is $W$ = {{window}} tokens; instructions take $n_{\text{instr}}$ = {{instr}}, the query $n_{\text{query}}$ = {{query}}, each example $n_{\text{example}}$ = {{example}}, and {{reserve}} stay free for the answer. Say what examples change, how many whole examples fit (round down), what {{k}} examples cost over {{calls}} calls against a fine-tuned model that sends no examples, and what a toy model's given chances show.`,
    steps: [
      {
        label: "State what the examples change",
        formula: T`k\,n_{\text{example}}`,
        inWords: "multiply the number of examples by the tokens in one example to see how much longer the input gets.",
        calc: "The weights before the prompt: fixed.\nThe weights after the prompt: the same.\nWhat differs: the input now carries $k$ = {{k}} examples of $n_{\\text{example}}$ = {{example}} tokens, so it is {{k}} × {{example}} = {{extra}} tokens longer.",
        why: "In-context learning changes only the input. Nothing is trained and nothing is stored.",
      },
      {
        label: "List the budget",
        calc: "window $W$: {{window}} tokens\ninstructions $n_{\\text{instr}}$: {{instr}} tokens\nquery $n_{\\text{query}}$: {{query}} tokens\nkept for the answer $n_{\\text{reserve}}$: {{reserve}} tokens\none example $n_{\\text{example}}$: {{example}} tokens",
        why: "Every part of the prompt is counted in tokens, and the answer needs room too.",
      },
      {
        label: "Find the room for examples",
        formula: T`\text{room}=W-n_{\text{instr}}-n_{\text{query}}\qquad{}-n_{\text{reserve}}`,
        inWords: "start from the whole window and take away the instructions, the query and the tokens kept for the answer.",
        calc: "{{window}} − {{instr}} − {{query}} − {{reserve}} = {{room}} tokens",
        why: "What is left is the only space examples may use; anything more would push out the query or the answer.",
      },
      {
        label: "Count the examples that fit",
        formula: T`k_{\max}=\text{floor}\!\left(\dfrac{\text{room}}{n_{\text{example}}}\right)`,
        inWords: "divide the room by the tokens in one example and keep only the whole number.",
        calc: "{{room}} / {{example}} = {{s.fitExact}}\n$k_{\\max}$ = floor({{s.fitExact}}) = {{fit}} examples.",
        why: "Only whole examples can be sent, so the division is rounded down, never up.",
      },
      {
        label: "Check the fit",
        formula: T`\text{left}=\text{room}-k_{\max}\,n_{\text{example}}`,
        inWords: "multiply the examples that fit by their size, then take that from the room to see what is left.",
        calc: "{{fit}} × {{example}} = {{used}} tokens used by examples\n{{room}} − {{used}} = {{left}} tokens left over",
        why: "The leftover is smaller than one example, so one more would overflow the window.",
      },
      {
        label: "Weigh the examples against fine-tuning",
        formula: T`\text{extra per call}=k\,n_{\text{example}}\qquad\text{total}=c\,k\,n_{\text{example}}`,
        inWords: "the examples add the same tokens to every call, so the total is that extra times the number of calls.",
        calc: "with $k$ = {{k}} examples: {{instr}} + {{k}} × {{example}} + {{query}} = {{few}} tokens per call\nfine-tuned model, no examples: {{instr}} + {{query}} = {{zero}} tokens per call\nextra per call: {{k}} × {{example}} = {{extra}}, the same as {{few}} − {{zero}}\nover $c$ = {{calls}} calls: {{calls}} × {{extra}} = {{callsExtra}} tokens",
        why: "In-context learning pays for its examples on every call. Fine-tuning pays once, up front, and often needs a shorter prompt afterwards.",
      },
      {
        label: "Read the toy pattern",
        calc: "given, no examples: Negative {{f.p0.2}}, rambling {{f.p0.3}}\ngiven, {{k}} examples: Negative {{f.p4.2}}, rambling {{f.p4.3}}\nNegative goes {{s.negDir}} by {{f.shift.neg}}, rambling goes {{s.rambDir}} by {{f.shift.ramb}}",
        why: "The toy model is hand-made; read only the direction: the examples show the answer format and the label set.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Put {{k}} labelled examples in the prompt, {{example}} tokens each: {{exTotal}} tokens before the query." },
      { caption: "The examples show the label set, the input style and the one-word answer format. The labels given are {{s.demoLabels}}." },
      { caption: "Add the new query of {{query}} tokens. With the {{instr}} instruction tokens, the prompt is {{few}} tokens." },
      { caption: "The model reads all {{few}} tokens. It is the same model with the same weights: only the input is longer." },
      { caption: "The toy model now puts Negative at {{f.p4.2}} and rambling at {{f.p4.3}}; with no examples they were {{f.p0.2}} and {{f.p0.3}}." },
      { caption: "The next call has no examples, so Negative is back to {{f.p0.2}}. To keep the effect the examples must be sent again, at {{extra}} extra tokens per call." },
    ],
  },
  check: [
    {
      q: "A few-shot prompt carries {{k}} labelled examples and the model now answers in the right format. What changed inside the model?",
      options: [
        "A few of its weights were adjusted by the examples",
        "Nothing: its weights are the same; the input differs",
        "Its training data was extended with these examples",
        "A small adapter was trained and then attached to it",
      ],
      answer: 1,
      why: [
        "Not correct: no gradient step happens when a prompt is read, so no weight moves.",
        "Correct: the same weights give a different answer because the input is {{extra}} tokens longer. Nothing is trained.",
        "Not correct: the examples are context for one call, not training data.",
        "Not correct: attaching an adapter is fine-tuning. Reading a prompt trains nothing.",
      ],
    },
    {
      q: "A team gets good answers with {{k}} examples in the prompt. The next request is sent without them. What should they expect?",
      options: [
        "The model remembers the examples and answers as before",
        "The weights were updated, so the improvement is kept",
        "The request fails until the model has been fine-tuned",
        "Default behaviour returns; the examples must be sent again",
      ],
      answer: 3,
      why: [
        "Not correct: a model keeps nothing between calls. The examples were context for one call only.",
        "Not correct: no weights changed in the first call, so there is no improvement to keep.",
        "Not correct: the model answers any prompt. The answer is just back to its default.",
        "Correct: in the toy model, rambling returns from {{f.p4.3}} to {{f.p0.3}} without the examples. Sending them again costs {{extra}} tokens per call.",
      ],
    },
    {
      q: "Some examples in a prompt have a wrong label, yet the model still follows the pattern. What do examples often teach most?",
      options: [
        "Fresh facts that explain why each given label is correct",
        "A new set of weights tuned for this one task alone",
        "What the task looks like: its labels, inputs and format",
        "Which words the model should leave out of later answers",
      ],
      answer: 2,
      why: [
        "Not correct: the examples rarely add facts. The model's knowledge comes from training.",
        "Not correct: no weights are produced. The prompt only conditions the next-token probabilities.",
        "Correct: the examples often tell the model the shape of the task. In the toy model, the rambling class falls from {{f.p0.3}} to {{f.p4.3}} once the format is shown.",
        "Not correct: examples show what an answer looks like, not words to remove.",
      ],
    },
    {
      q: "A team fills the window with all {{fit}} examples that fit, yet the results change when the example order changes. What is the best conclusion?",
      options: [
        "Order and choice matter, so test a few good examples",
        "A full window guarantees stable results every time",
        "The model has memorised the order of the examples",
        "Fine-tuning has quietly started inside the model",
      ],
      answer: 0,
      why: [
        "Correct: results are sensitive to which examples are chosen and in what order. A few varied examples checked on held-out cases are safer than a full window.",
        "Not correct: more examples use more of the {{room}} tokens but guarantee nothing about stability.",
        "Not correct: nothing is memorised. The order simply conditions the next-token probabilities differently.",
        "Not correct: no weights move when a prompt is read.",
      ],
    },
    {
      q: "A window holds {{input.window}} tokens. Instructions take {{input.instructions}}, the query {{input.query}} and {{input.reserve}} stay free for the answer. One example takes {{input.example}} tokens. How many examples fit?",
      compute: true,
      options: [
        "Leave the reserve out of the sum, then divide and round down",
        "Divide the whole window by the size of one example",
        "Remove instructions, query and reserve, divide, then round down",
        "Remove instructions, query and reserve, divide, then round up",
      ],
      answer: 2,
      why: [
        "Not correct: {{alt.noReserve}} forgets the reserve. The answer needs room too, so it comes out of the window first.",
        "Not correct: {{alt.wholeWindow}} divides the whole window, but the instructions, query and reserve take space before any example.",
        "Correct: ({{input.window}} − {{input.instructions}} − {{input.query}} − {{input.reserve}}) / {{input.example}} = {{s.altExact}}, rounded down: {{alt.right}}.",
        "Not correct: {{alt.roundUp}} examples would use {{alt.roundUpUsed}} tokens with the reserve, over the {{input.window}} window. Round down.",
      ],
    },
  ],
  data: {
    budget: { window: 4096, instructions: 30, query: 20, reserve: 200, example: 25 },
    // Toy classifier (lm.js promptLogits): demos are class indices 0..2, shown in order.
    toy: { query: "The battery died after one hour.", demos: [0, 1, 0, 2] },
    // Window slider for the Intuition figure.
    windows: { min: 256, max: 8192, step: 256 },
    // Fine-tuning comparison: calls sent with the same prompt.
    calls: 1000,
    // Compute question input. It is not the worked example.
    examples: { compute: { window: 1024, instructions: 50, example: 40, query: 30, reserve: 200 } },
    computed: {
      maxExamples: "floor((4096 - 30 - 20 - 200) / 25) = 153",
    },
  },
};
