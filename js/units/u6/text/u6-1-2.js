// 6.1.2 Zero-shot and few-shot prompting (focus topic). Plain data, no DOM.
// Toy numbers: js/core/lm.js promptLogits and buildPrompt (hand-made distribution, not a measured model). Token budget: arithmetic.
const T = String.raw;

export const subject = {
  id: "u6-1-2",
  title: "Zero-shot and few-shot prompting",
  theory: [
    {
      label: "A prompt is conditioning",
      points: [
        "A prompt changes what the model conditions on, not its weights.",
        "Instructions and examples shift the next-token probabilities, so the same model gives a different answer.",
        "Prompting costs no training, which is why it is the first thing to try.",
      ],
      formula: T`p(y\mid x)\;\to\;p(y\mid \text{instructions},\ \text{examples},\ x)`,
      inWords: "adding instructions and examples to the input changes the probabilities of the output; nothing is learned and no weight moves.",
      symbols: [
        { sym: T`$p$`, means: "probability the model gives to an output" },
        { sym: T`$y$`, means: "the output, for example a label or an answer" },
        { sym: T`$x$`, means: "the input text, such as the email or the review" },
        { sym: T`$\text{instructions}$`, means: "the task description written into the prompt" },
        { sym: T`$\text{examples}$`, means: "worked input and output pairs written into the prompt" },
      ],
      figure: "A bar chart of next-token probabilities that reshapes each time a block (instruction, example, example) is dropped into the prompt box; a lock icon on the weights stays closed.",
      pitfalls: [
        {
          lead: "Prompting does not train",
          text: "Few-shot examples change the input, so the weights are exactly the same before and after. Never say few-shot retrains the model.",
        },
      ],
    },
    {
      label: "Prompt anatomy",
      points: [
        "A strong prompt names a role, the context, the task, the constraints and the output format.",
        "The weak prompt “Explain overfitting.” lacks audience, depth, length and structure.",
        "Strong version: “You are a technical writing tutor. Explain overfitting to first-year engineering students in 120 words or fewer: definition, analogy, one ML example. No equations.”",
      ],
      figure: "Five stacked labelled slots (role, context, task, constraints, format) filling in one by one, turning a one-line weak prompt into the full strong prompt.",
    },
    {
      label: "Zero-shot: instruction only",
      points: [
        "Zero-shot gives the task and constraints but no worked examples.",
        "Prompt: “Classify the customer email into exactly one category: Billing | Technical | Cancellation. Email: I was charged twice for the same subscription. Return only the category name.”",
        "Output: “Billing”.",
        "Use it when the task is familiar and the format simple.",
      ],
      figure: "Prompt card with three lines (task, email, format rule) on the left, a single word Billing on the right, no example cards in between.",
      pitfalls: [
        {
          lead: "Zero-shot is the first try, not a weak one",
          text: "For clear familiar tasks it is fastest to write and cheapest to run. Add examples only when a real failure shows you need them.",
        },
      ],
    },
    {
      label: "Few-shot: instruction plus demonstrations",
      points: [
        "Few-shot shows a few input and output examples so the model copies the pattern.",
        "Prompt: “Classify sentiment as Positive, Neutral or Negative. Review: The setup was effortless. Label: Positive. Review: It works, but nothing stands out. Label: Neutral.”",
        "Then “Review: The battery died after one hour. Label:” and the model answers “Negative”.",
      ],
      figure: "Prompt card with an instruction, two example cards (input to label, coloured by label) and an open query slot; an arrow from the examples to the output word Negative.",
      pitfalls: [
        {
          lead: "Examples must match the output format",
          text: "If examples end with a one-word label and the query asks for an explanation, the model will not know which to follow. Keep format identical.",
        },
        {
          lead: "Keep the label mix balanced",
          text: "Three Positive examples and one Negative push the model towards Positive. Cover every label and vary their order.",
        },
      ],
    },
    {
      label: "Choose the lightest technique",
      points: [
        "Start simple, then add what the failure needs.",
        "Ladder: state the task, add audience, add constraints, specify format, add examples, add checks.",
        "Use zero-shot for clear familiar tasks, few-shot for label meanings, house style or schemas, and chain-of-thought for multi-step problems.",
      ],
      figure: "Six-step ladder, bottom to top, with a stop sign that can be placed on any rung once the output is good enough.",
    },
    {
      label: "What examples cost",
      points: [
        "Every example uses context tokens and money on every call.",
        "With instructions 30 tokens, each example 25 and the query 20, zero-shot uses 30 + 20 = 50 tokens.",
        "Four examples use 30 + 4 × 25 + 20 = 150 tokens, three times as many.",
        "Pick 2 to 5 good, varied examples.",
      ],
      formula: T`n_{\text{prompt}}=n_{\text{instr}}+k\,n_{\text{example}}+n_{\text{query}}`,
      inWords: "prompt length grows by one example's tokens for every example you add.",
      symbols: [
        { sym: T`$n_{\text{prompt}}$`, means: "total tokens in the prompt" },
        { sym: T`$n_{\text{instr}}$`, means: "tokens in the instructions" },
        { sym: T`$k$`, means: "number of examples in the prompt" },
        { sym: T`$n_{\text{example}}$`, means: "tokens in one example" },
        { sym: T`$n_{\text{query}}$`, means: "tokens in the new input to answer" },
      ],
      figure: "Stacked token bar: instructions block, k example blocks, query block; a slider for k stretches the bar against a fixed context-window line.",
      pitfalls: [
        {
          lead: "More examples are not always better",
          text: "Two to five high-quality examples is a good range; repetitive ones teach little and use tokens. Choose varied examples, including an edge case.",
        },
      ],
    },
    {
      label: "Failure modes",
      points: [
        "Ambiguous labels leave the model guessing; define each in one line.",
        "Examples in another format make it ramble; match the query's format.",
        "Unbalanced labels bias it, as can order; balance labels and vary the order.",
        "Conflicting constraints, no format or no check also fail; resolve them, state a format, add a check.",
        "Diagnose the prompt before making it longer.",
      ],
      figure: "Six failure chips (ambiguous labels, format mismatch, unbalanced examples, order effects, conflicting constraints, no check), each marked as a failure.",
    },
    {
      label: "Toy view: examples fix the format",
      points: [
        "In this toy model for the review The battery died after one hour., zero-shot gives Negative 0.4617 but rambling text 0.3420.",
        "With 2 examples, Negative is 0.5552 and rambling drops to 0.0557; with 4 it is 0.6516 and 0.0341.",
        "The examples mainly teach the answer format.",
        "The distribution is hand-made, not measured: read only the direction of change.",
      ],
      figure: "Four bars (Positive, Neutral, Negative, rambling) updating as the number of examples moves 0, 2, 4; the rambling bar shrinks fastest.",
    },
    {
      label: "The four techniques side by side",
      points: [
        "Each row adds something to the prompt; none of them changes the weights.",
        "Choose the lightest row that fixes the failure you actually see.",
      ],
      table: {
        caption: "Zero-shot, few-shot, chain-of-thought and in-context learning compared",
        cols: ["Technique", "What the prompt carries", "Cost", "Use it when", "Typical failure"],
        rows: [
          ["Zero-shot", "Instructions, constraints and a format, no examples", "Usually the fewest tokens", "The task is familiar and the format simple", "Wrong or rambling output format"],
          ["Few-shot", "Instructions plus a few worked input and output examples", "Extra tokens on every call", "Labels are subtle or a house style is needed", "Unbalanced or mismatched examples"],
          ["Chain-of-thought", "An instruction to show the steps, often with worked steps", "Longer prompts and longer answers", "The problem has several steps", "Fluent steps that are wrong"],
          ["In-context learning", "The umbrella idea: the task is picked up from the prompt alone", "The window space the demonstrations use", "You cannot or do not want to train", "Demonstrations that do not fit or do not match the task"],
        ],
      },
      figure: "A four-row table, one row per technique, with columns for what the prompt carries, cost, when to use and the typical failure.",
    },
    {
      label: "How many examples fit",
      points: [
        "The window must hold the whole prompt and leave room for the answer.",
        "Take the window, remove the fixed parts and the reserve, divide by one example and round down.",
        "A model usually does well with a few varied examples, so a full window is rarely the goal.",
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
      pitfalls: [
        {
          lead: "Round down, never up",
          text: "Room for part of an example is not room for an example. The count is always the whole number below the division.",
        },
      ],
      figure: "A window bar with the instruction, query and reserve blocks fixed, and example blocks filling the space between until one more would overflow.",
    },
    {
      label: "Remember",
      points: [
        "A prompt conditions the model; it never changes the weights.",
        "Start zero-shot and add examples only after a real failure.",
        "Examples share one format and cover every label.",
        "Each example costs tokens on every call.",
        "Prompt tokens are instructions plus examples plus query.",
      ],
      figure: "A short checklist card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-1-2.js.
  intuition: {
    text: "A prompt is an instruction of {{instr}} tokens, examples of {{example}} tokens each and a query of {{query}} tokens. With {{k}} examples it uses {{few}} tokens against {{zero}} for zero-shot, and at most {{fit}} examples fit the window. In the toy model, examples move the chance of rambling from {{f.p0.3}} to {{f.p4.3}} and of Negative from {{f.p0.2}} to {{f.p4.2}}. Drag the slider to add examples and watch the stack and the bars follow.",
    figure:
      "A slider for the number of examples. A prompt stack of the instruction, the examples and the query with running token totals against the window, a table of the toy class probabilities, and a line with the growth factor and the largest number of examples that fits.",
  },
  workItOut: {
    kind: "calc",
    question: T`A prompt has instructions of $n_{\text{instr}}$ = {{instr}} tokens, a query of $n_{\text{query}}$ = {{query}} tokens and examples of $n_{\text{example}}$ = {{example}} tokens each. Find its length with no examples and with $k$ = {{k}} examples, the ratio of the two lengths and the extra tokens sent on every call. Further parts follow.`,
    steps: [
      {
        label: "List the parts of the prompt",
        calc: T`instructions: {{instr}} tokens
each example: {{example}} tokens
query: {{query}} tokens
number of examples: {{k}}`,
        why: "Every part of the prompt is counted in tokens, and the examples are the part that grows with k.",
      },
      {
        label: "Count the zero-shot prompt",
        formula: T`n_{\text{instr}}+n_{\text{query}}`,
        inWords: "add the instruction tokens and the query tokens; with no examples there is no third term.",
        calc: T`$n_{\text{instr}} + n_{\text{query}}$ = {{instr}} + {{query}} = {{zero}}`,
        why: "This is the baseline: the shortest prompt that still carries the task and the question.",
      },
      {
        label: "Add the examples",
        formula: T`n_{\text{prompt}}=n_{\text{instr}}+k\,n_{\text{example}}\qquad{}+n_{\text{query}}`,
        inWords: "each example adds its tokens once, so the prompt grows by the same step for every example.",
        calc: T`$n_{\text{prompt}}$ = {{instr}} + {{k}} × {{example}} + {{query}} = {{few}}`,
        why: "The growth is a straight line in k, so doubling the examples doubles the extra part only.",
      },
      {
        label: "Compare the two prompts",
        formula: T`\text{ratio}=\dfrac{n_{\text{prompt}}}{n_{\text{instr}}+n_{\text{query}}}\qquad\text{extra}=k\,n_{\text{example}}`,
        inWords: "the ratio divides the long prompt by the short one; the extra tokens are the examples alone.",
        calc: T`ratio: {{few}} / {{zero}} = {{ratio}}
extra per call: {{k}} × {{example}} = {{extra}}, the same as {{few}} − {{zero}}`,
        why: "The extra tokens are sent again on every call, so they cost money each time.",
      },
      {
        ask: T`Part 2: the window is {{window}} tokens, with {{reserve}} kept for the answer. How many whole examples fit? Round down and check the fit.`,
        label: "Find the room for examples",
        formula: T`\text{room}=W-n_{\text{instr}}-n_{\text{query}}\qquad{}-n_{\text{reserve}}`,
        inWords: "start from the whole window and take away the instructions, the query and the tokens kept for the answer.",
        calc: T`$W$ = {{window}}, $n_{\text{reserve}}$ = {{reserve}}
{{window}} − {{instr}} − {{query}} − {{reserve}} = {{room}}`,
        why: "What is left is the only space examples may use; anything more would push out the query or the answer.",
      },
      {
        label: "Count the examples that fit",
        formula: T`k_{\max}=\text{floor}\!\left(\dfrac{\text{room}}{n_{\text{example}}}\right)`,
        inWords: "divide the room by the tokens in one example and keep only the whole number.",
        calc: T`{{room}} / {{example}} = {{s.fitExact}}
$k_{\max}$ = floor({{s.fitExact}}) = {{fit}} examples`,
        why: "Only whole examples can be sent, so the division is rounded down, never up.",
      },
      {
        label: "Check the fit",
        formula: T`n_{\text{instr}}+k_{\max}\,n_{\text{example}}+n_{\text{query}}\qquad{}+n_{\text{reserve}}\le W`,
        inWords: "add every part of the prompt and the tokens kept for the answer; the total must not pass the window.",
        calc: T`{{fit}} examples: {{instr}} + {{fit}} × {{example}} + {{query}} + {{reserve}} = {{usedFull}}, within {{window}}
{{fitMore}} examples: {{instr}} + {{fitMore}} × {{example}} + {{query}} + {{reserve}} = {{overFull}}, over {{window}}`,
        why: "One example more would overflow the window, so the count is the largest that fits.",
      },
      {
        ask: T`Part 3: a toy model reads “{{s.query}}” Zero-shot: Negative {{f.p0.2}}, rambling {{f.p0.3}}; {{k}} examples: Negative {{f.p4.2}}, rambling {{f.p4.3}}. What changes?`,
        label: "Read the toy distribution",
        calc: T`zero-shot: Negative {{f.p0.2}}, rambling {{f.p0.3}}
{{k}} examples: Negative {{f.p4.2}}, rambling {{f.p4.3}}
Negative goes {{s.negDir}} by {{f.shift.neg}}, rambling goes {{s.rambDir}} by {{f.shift.ramb}}`,
        why: "The toy model is hand-made; read only the direction: examples mainly teach the answer format.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start the prompt with its instruction: {{instr}} tokens, so the running total is {{instr}}." },
      { caption: "Add {{k}} examples of {{example}} tokens each: the running total rises to {{afterExamples}}." },
      { caption: "Add the query of {{query}} tokens: the prompt uses {{few}} tokens, against {{zero}} without examples, {{ratio}} times as many." },
      { caption: "The window holds {{window}} tokens and {{reserve}} are kept for the answer, so the prompt may use {{budget}}; {{few}} sits well inside it." },
      { caption: "The toy model reads the prompt: with no examples Negative gets {{f.p0.2}} and rambling {{f.p0.3}}; with {{k}} examples they become {{f.p4.2}} and {{f.p4.3}}." },
      { caption: "How many examples fit: {{room}} tokens of room, divided by {{example}}, is {{s.fitExact}}, so {{fit}} examples." },
    ],
  },
  check: [
    {
      q: "Instructions take {{instr}} tokens, each example {{example}} and the query {{query}}. The prompt with {{k}} examples uses {{few}} tokens, against {{zero}} with none. What does the extra cost mean?",
      options: [
        "It is paid once, when the examples are first written",
        "It is paid again on every call that carries the examples",
        "It is paid only while the model is being trained",
        "It disappears once the model has seen the examples",
      ],
      answer: 1,
      why: [
        "Not correct: the examples are part of the input, so they are sent and counted again with each call, not once.",
        "Correct: the extra {{extra}} tokens ride along on every call, so each call carries {{ratio}} times the tokens of the zero-shot prompt.",
        "Not correct: prompting involves no training. The weights stay the same, and the cost is paid when the prompt is run.",
        "Not correct: a model usually keeps nothing between calls, so the examples must be sent again each time.",
      ],
    },
    {
      q: "A team must label product reviews as Positive, Neutral or Negative. The task is familiar and the format is simple. What is the best first attempt?",
      options: [
        "Few-shot with as many examples as the window allows",
        "Fine-tuning the model on a labelled set of reviews",
        "Zero-shot with a clear instruction and a fixed label set",
        "Chain-of-thought with a long written reasoning for each review",
      ],
      answer: 2,
      why: [
        "Not correct: filling the window costs tokens on every call. Add examples only after a real failure shows they are needed.",
        "Not correct: fine-tuning needs data and training, which is far more work than a task this familiar asks for.",
        "Correct: zero-shot is the fastest to write and the cheapest to run, and it is the first thing to try on a familiar task.",
        "Not correct: step-by-step reasoning suits multi-step problems, and a one-word label does not need it.",
      ],
    },
    {
      q: "A few-shot prompt gives examples that each end with a one-word label, but the query asks for a full explanation. What is the likely result?",
      options: [
        "The model briefly retrains on the examples to match the query",
        "The examples are skipped because the query comes last",
        "The answer is always right, since examples fix label meaning",
        "The output format is unclear, so the answer may ramble or drift",
      ],
      answer: 3,
      why: [
        "Not correct: nothing is retrained. The weights are the same before and after, and only the input changes.",
        "Not correct: the model reads the whole prompt. The position of the query does not make it skip the examples.",
        "Not correct: examples help with format and label meaning, but a mismatch with the query gives no such guarantee.",
        "Correct: the pattern is unclear. In the toy model, matching examples cut the rambling class from {{f.p0.3}} to {{f.p4.3}}, and a mismatch removes that help.",
      ],
    },
    {
      q: "A few-shot sentiment prompt shows {{bal.pos}} Positive examples and {{bal.neg}} Negative one. A mixed review arrives. What is the main risk?",
      options: [
        "The model leans towards Positive, the majority label",
        "Each Positive example costs more tokens than the Negative one",
        "The model refuses to answer any review that mixes two labels",
        "The Negative example is dropped from the prompt before reading",
      ],
      answer: 0,
      why: [
        "Correct: the majority label pulls the answer towards it. Cover every label evenly and vary the order of the examples.",
        "Not correct: tokens depend on length, not on the label. Each example here costs {{example}} tokens.",
        "Not correct: a prompt does not stop the model from answering. The risk is a biased answer, not a refusal.",
        "Not correct: every example in the prompt is read. The Negative one stays, it is just outnumbered.",
      ],
    },
    {
      q: "A prompt has {{input.instructions}} instruction tokens, {{input.count}} examples of {{input.example}} tokens each and a query of {{input.query}} tokens. How many tokens does it use?",
      compute: true,
      options: [
        "The instructions and one example and the query",
        "The examples and the query, with the instructions left out",
        "The instructions and the examples, with the query left out",
        "The instructions, every example and the query together",
      ],
      answer: 3,
      why: [
        "Not correct: {{alt.oneExample}} counts only one example. The prompt carries all {{input.count}} of them.",
        "Not correct: {{alt.noInstr}} leaves the instructions out. They are sent on every call and count as tokens.",
        "Not correct: {{alt.noQuery}} leaves the query out. The model needs the new input, so it is part of the prompt.",
        "Correct: {{input.instructions}} + {{input.count}} × {{input.example}} + {{input.query}} = {{alt.right}} tokens.",
      ],
    },
  ],
  exam: [
    {
      title: "Write and justify prompts for support-email triage",
      marks: 10,
      prompt: "A company wants each support email sorted into Billing, Technical or Cancellation. Write a zero-shot prompt and a few-shot prompt for the email I was charged twice for the same subscription. Justify when each is the better choice and name two failure modes.",
      parts: [
        {
          ask: "Write the zero-shot prompt.",
          marks: 3,
          answer: "1 mark: states the task, classify the email. 1 mark: fixes the label set, Billing | Technical | Cancellation. 1 mark: adds the output constraint, return only the category name. Model prompt: Classify the customer email into exactly one category: Billing | Technical | Cancellation. Email: \"I was charged twice for the same subscription.\" Return only the category name. Expected output: Billing.",
        },
        {
          ask: "Write the few-shot prompt with three examples.",
          marks: 3,
          answer: "1 mark: one example for each label. 1 mark: identical format across the examples and the query. 1 mark: an open final line for the model to complete. Model prompt: Classify each email as Billing, Technical or Cancellation. Return only the category. Email: \"My invoice shows the wrong amount.\" Category: Billing. Email: \"The app crashes when I open settings.\" Category: Technical. Email: \"Please close my account from next month.\" Category: Cancellation. Email: \"I was charged twice for the same subscription.\" Category: (the model answers Billing).",
        },
        {
          ask: "Say when each is the better choice.",
          marks: 2,
          answer: "1 mark: zero-shot is better when the labels are clear and familiar, as here: it is fastest to write, uses the fewest tokens and is easy to maintain. 1 mark: few-shot is better when label boundaries are subtle or follow a house style, for example an email that asks to cancel because it was charged twice, where a rule such as cancellation requests win teaches the edge case that instructions alone leave unclear.",
        },
        {
          ask: "Name two failure modes and a fix for each.",
          marks: 2,
          answer: "1 mark: unbalanced or mismatched examples, for instance three Billing examples and one other, which biases the model; fix by one example per label in varied order and an identical output format. 1 mark: ambiguous labels or no output constraint, so the model rambles or picks the wrong class; fix by defining each label in one line and stating return only the category name. Prompting never changes the weights.",
        },
      ],
    },
    {
      title: "Few-shot token budget",
      marks: 5,
      prompt: "Instructions take 30 tokens, each example 25 tokens and the query 20 tokens. The context window is 4,096 tokens and 200 tokens must stay free for the answer.",
      parts: [
        {
          ask: "How many tokens does the zero-shot prompt use, and the prompt with 4 examples?",
          marks: 2,
          answer: "1 mark: zero-shot uses 30 + 20 = 50 tokens. 1 mark: with 4 examples it uses 30 + 4 × 25 + 20 = 150 tokens.",
          check: {
            label: "Tokens in the zero-shot prompt, then in the prompt with the examples",
            expectedKey: "tokenPair",
            steps: ["Zero-shot: instructions plus query.", "Few-shot: instructions plus the examples, each at its own size, plus the query."],
          },
        },
        {
          ask: "By what factor does adding the 4 examples increase the prompt length, and why does it matter?",
          marks: 1,
          answer: "1 mark: 150 / 50 = 3, so the prompt is three times as long, and every example costs tokens and money on every call and uses context-window space.",
          check: {
            label: "Factor by which the prompt grows",
            expectedKey: "ratio",
            steps: ["Divide the few-shot prompt tokens by the zero-shot prompt tokens."],
          },
        },
        {
          ask: "What is the largest number of examples that fits?",
          marks: 2,
          answer: "1 mark: room for examples is 4,096 − 30 − 20 − 200 = 3,846 tokens. 1 mark: 3,846 / 25 = 153.84, so at most 153 examples fit. In practice 2 to 5 well-chosen examples usually work better than filling the window.",
          check: {
            label: "Largest number of examples that fits in the window",
            expectedKey: "fit",
            steps: ["Room = window minus instructions, query and the tokens kept for the answer.", "Divide the room by one example and round down."],
          },
        },
      ],
    },
    {
      title: "Diagnose and repair a prompt",
      marks: 5,
      prompt: "A user sends the prompt Tell me about the review. Another few-shot sentiment prompt shows three examples labelled Positive and one labelled Negative and then asks about a mixed review.",
      parts: [
        {
          ask: "Name what is missing from the first prompt and rewrite it with the five slots of prompt anatomy.",
          marks: 3,
          answer: "1 mark: names what is missing: audience, task, scope, constraints and format. 1 mark: rewrites with role, context and task, for example Role: you are a university academic-office assistant. Context: the student has an assessment result. Task: explain how to request a review of it. 1 mark: adds constraints and format, for example Constraints: 80 words or fewer, plain language. Format: three numbered steps.",
        },
        {
          ask: "Name the problem in the second prompt and the fix.",
          marks: 2,
          answer: "1 mark: unbalanced examples, since 3 of 4 are Positive, so the model leans towards Positive for the mixed review. 1 mark: fix by covering every label, adding a Neutral and a mixed edge case, and varying the order of examples.",
        },
      ],
    },
    {
      title: "Design a few-shot prompt and budget its tokens",
      marks: 10,
      prompt: "A help desk sorts tickets into {{s.dzLabels.0}}, {{s.dzLabels.1}} or {{s.dzLabels.2}}. The instructions take {{dz.instr}} tokens, each example {{dz.example}} tokens and the ticket to classify {{dz.query}} tokens. The context window is {{dz.window}} tokens and {{dz.reserve}} tokens must stay free for the answer.",
      parts: [
        {
          ask: "Design the few-shot prompt with {{dz.count}} examples: what does it contain and how are the examples chosen?",
          marks: 3,
          answer: "1 mark: an instruction that names the task, the three labels and the output constraint, return only the label. 1 mark: {{dz.count}} examples that cover every label, balanced and in varied order. 1 mark: one identical format for every example and for the final open ticket, which ends at the label line.",
        },
        {
          ask: "How many tokens does the zero-shot prompt use, and the prompt with {{dz.count}} examples?",
          marks: 2,
          answer: "1 mark: zero-shot is {{dz.instr}} + {{dz.query}} = {{dz.zero}} tokens. 1 mark: with {{dz.count}} examples it is {{dz.instr}} + {{dz.count}} × {{dz.example}} + {{dz.query}} = {{dz.few}} tokens.",
          check: {
            label: "Tokens in the zero-shot prompt, then in the prompt with the examples",
            expectedKey: "dzTokenPair",
            steps: ["Zero-shot: instructions plus the ticket.", "Few-shot: instructions plus the examples, each at its own size, plus the ticket."],
          },
        },
        {
          ask: "By what factor does the prompt grow?",
          marks: 1,
          answer: "1 mark: {{dz.few}} / {{dz.zero}} = {{dz.ratio}}, so every call carries {{dz.ratio}} times as many tokens.",
          check: {
            label: "Factor by which the prompt grows",
            expectedKey: "dzRatio",
            steps: ["Divide the few-shot prompt tokens by the zero-shot prompt tokens."],
          },
        },
        {
          ask: "What is the largest number of examples that fits in the window?",
          marks: 2,
          answer: "1 mark: the room is {{dz.window}} − {{dz.instr}} − {{dz.query}} − {{dz.reserve}} = {{dz.room}} tokens. 1 mark: {{dz.room}} / {{dz.example}} = {{s.dzFitExact}}, rounded down to {{dz.fit}} examples.",
          check: {
            label: "Largest number of examples that fits in the window",
            expectedKey: "dzFit",
            steps: ["Room = window minus instructions, ticket and the tokens kept for the answer.", "Divide the room by one example and round down."],
          },
        },
        {
          ask: "Should the prompt use that many examples? Give two reasons.",
          marks: 2,
          answer: "1 mark: every example costs tokens and money on every call, so a full window is the most expensive prompt. 1 mark: a few varied, balanced examples usually teach the format about as well as a full window, so more examples often add little.",
        },
      ],
    },
    {
      title: "Zero-shot versus few-shot prompting",
      marks: 10,
      prompt: "Discuss zero-shot and few-shot prompting. Cover what each gives the model, when to choose each, what examples cost and how few-shot prompts fail.",
      parts: [
        {
          ask: "Define zero-shot and few-shot prompting and say what they change.",
          marks: 2,
          answer: "1 mark: zero-shot gives an instruction, constraints and a format with no worked examples; few-shot adds a few input and output examples. 1 mark: both change only the input, so the model conditions on more text while its weights stay the same.",
        },
        {
          ask: "Say when each is the better choice.",
          marks: 3,
          answer: "1 mark: zero-shot for a familiar task with clear labels and a simple format, because it is fastest to write and cheapest to run. 1 mark: few-shot when labels are subtle, a house style or schema is needed, or zero-shot gives the wrong format. 1 mark: the rule of thumb, start with zero-shot and add examples only after a real failure.",
        },
        {
          ask: "In a toy model, with no examples the probability of rambling is {{f.p0.3}} and of Negative is {{f.p0.2}}; with {{k}} examples they are {{f.p4.3}} and {{f.p4.2}}. Explain what examples cost and what they buy.",
          marks: 3,
          answer: "1 mark: examples cost tokens on every call; with {{k}} examples the prompt uses {{few}} tokens against {{zero}}, which is {{ratio}} times as many. 1 mark: in the toy model they move rambling from {{f.p0.3}} to {{f.p4.3}} and Negative from {{f.p0.2}} to {{f.p4.2}}, so they mainly teach the answer format. 1 mark: the toy distribution is hand-made, so only the direction of change counts.",
        },
        {
          ask: "Name two failure modes of few-shot prompts and a fix for each.",
          marks: 2,
          answer: "1 mark: unbalanced or mismatched examples bias the answer or confuse the format; fix by covering every label, varying the order and keeping one format. 1 mark: ambiguous labels or no output constraint make the model ramble; fix by defining each label in one line and stating the output format.",
        },
      ],
    },
  ],
  trainer: {
    question: "Write a zero-shot and a few-shot prompt for classifying product reviews as Positive, Neutral or Negative, and explain when each is the better choice. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Zero-shot prompt",
        marks: 2,
        answer: "Classify the review as exactly one of Positive, Neutral or Negative. Review: \"The battery died after one hour.\" Return only the label. Expected output: Negative.",
        earn: "1 mark for the task and the fixed labels. 1 mark for the output constraint.",
      },
      {
        name: "Few-shot prompt",
        marks: 3,
        answer: "Classify sentiment as Positive, Neutral or Negative. Review: \"The setup was effortless.\" Label: Positive. Review: \"It works, but nothing stands out.\" Label: Neutral. Review: \"The case arrived broken.\" Label: Negative. Review: \"The battery died after one hour.\" Label: (answer Negative).",
        earn: "1 mark for the examples. 1 mark for covering all three labels in one consistent format. 1 mark for the open final line.",
      },
      {
        name: "When each helps",
        marks: 3,
        answer: "Zero-shot when the task is familiar, instructions are clear and the format is simple: fastest, cheapest, easy to maintain. Few-shot when labels are subtle, a house style or schema is needed, or the zero-shot output is in the wrong format: the examples show what each label means in practice. Rule of thumb: start simple, add examples only for a real failure.",
        earn: "1 mark each for when zero-shot helps, when few-shot helps and the rule of thumb.",
      },
      {
        name: "Failure modes",
        marks: 2,
        answer: "Ambiguous labels and no output constraint (rambling); unbalanced or inconsistent examples (majority-label bias, format mismatch); tokens cost money on every call. Fix by defining labels, balancing examples, using one format and 2 to 5 examples. Prompting changes only the input, never the weights.",
        earn: "1 mark for two failure modes. 1 mark for the fixes and the no-training point.",
      },
    ],
    mistakes: [
      "Saying few-shot prompting retrains or fine-tunes the model.",
      "Giving examples in a different format from the query.",
      "Using examples that all show one label.",
      "Omitting the output constraint, so the answer is a sentence instead of a label.",
      "Not saying when zero-shot is enough, which loses the justification marks.",
    ],
  },
  data: {
    zeroShotPrompt: {
      task: "Classify the customer email into exactly one category: Billing | Technical | Cancellation.",
      email: "I was charged twice for the same subscription.",
      format: "Return only the category name.",
      output: "Billing",
    },
    fewShotPrompt: {
      instruction: "Classify sentiment as Positive, Neutral, or Negative.",
      examples: [
        { review: "The setup was effortless.", label: "Positive" },
        { review: "It works, but nothing stands out.", label: "Neutral" },
      ],
      query: "The battery died after one hour.",
      output: "Negative",
    },
    anatomy: ["role", "context", "task", "constraints", "format"],
    ladder: ["state the task", "add audience", "add constraints", "specify format", "add examples", "add reasoning or checks"],
    toy: { query: "The battery died after one hour.", variants: [{ demos: [], label: "zero-shot" }, { demos: [0, 1], label: "2 examples" }, { demos: [0, 1, 0, 2], label: "4 examples" }] },
    tokens: { instructions: 30, example: 25, query: 20, window: 4096, reserve: 200, k: 4 },
    // Label mix of the unbalanced-examples question.
    balance: { pos: 3, neg: 1 },
    // Inputs for the compute question and the extra exam problem. The compute input is not the worked example.
    examples: {
      compute: { instructions: 40, example: 30, query: 15, count: 3 },
      design: { labels: ["Urgent", "Normal", "Low"], instructions: 45, example: 35, query: 25, window: 2048, reserve: 300, count: 5 },
    },
    computed: {
      zeroShotTokens: "30 + 20 = 50",
      fewShotTokens: "30 + 4 * 25 + 20 = 150",
      ratio: "150 / 50 = 3",
      maxExamples: "floor((4096 - 30 - 20 - 200) / 25) = 153",
      toyZero: "promptLogits(query, {demos: []}).probs = [0.0932, 0.1030, 0.4617, 0.3420]",
      toyTwo: "promptLogits(query, {demos: [0, 1]}).probs = [0.1848, 0.2043, 0.5552, 0.0557]",
      toyFour: "promptLogits(query, {demos: [0, 1, 0, 2]}).probs = [0.1689, 0.1454, 0.6516, 0.0341]",
    },
  },
};
