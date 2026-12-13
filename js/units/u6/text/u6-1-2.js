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
      formula: T`p(y\mid x)\;\longrightarrow\;p(y\mid \text{instructions},\ \text{examples},\ x)`,
      inWords: "adding instructions and examples to the input changes the probabilities of the output; nothing is learned and no weight moves.",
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
          answer: "Classify the customer email into exactly one category: Billing | Technical | Cancellation. Email: \"I was charged twice for the same subscription.\" Return only the category name. Marks: 1 for the task, 1 for the fixed label set, 1 for the output constraint (only the category name). Expected output: Billing.",
        },
        {
          ask: "Write the few-shot prompt with three examples.",
          marks: 3,
          answer: "Classify each email as Billing, Technical or Cancellation. Return only the category. Email: \"My invoice shows the wrong amount.\" Category: Billing. Email: \"The app crashes when I open settings.\" Category: Technical. Email: \"Please close my account from next month.\" Category: Cancellation. Email: \"I was charged twice for the same subscription.\" Category: (the model answers Billing). Marks: 1 for one example per label, 1 for identical format across examples, 1 for the open final line.",
        },
        {
          ask: "Say when each is the better choice.",
          marks: 2,
          answer: "Zero-shot is better when the labels are clear and familiar, as here: it is fastest to write, uses the fewest tokens and is easy to maintain. Few-shot is better when label boundaries are subtle or follow a house style, for example an email that asks to cancel because it was charged twice, where a rule such as cancellation requests win teaches the edge case that instructions alone leave unclear.",
        },
        {
          ask: "Name two failure modes and a fix for each.",
          marks: 2,
          answer: "Unbalanced or mismatched examples: for instance three Billing examples and one other, which biases the model; fix by one example per label in varied order and an identical output format. Ambiguous labels or no output constraint: the model rambles or picks the wrong class; fix by defining each label in one line and stating return only the category name. Prompting never changes the weights.",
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
          answer: "Zero-shot: 30 + 20 = 50 tokens. With 4 examples: 30 + 4 × 25 + 20 = 150 tokens.",
        },
        {
          ask: "By what factor does adding the 4 examples increase the prompt length, and why does it matter?",
          marks: 1,
          answer: "150 / 50 = 3, three times as long. Every example costs tokens and money on every call and uses context-window space.",
        },
        {
          ask: "What is the largest number of examples that fits?",
          marks: 2,
          answer: "Room for examples: 4,096 − 30 − 20 − 200 = 3,846 tokens. 3,846 / 25 = 153.84, so at most 153 examples fit. In practice 2 to 5 well-chosen examples work better than filling the window.",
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
          answer: "Missing: audience, task, scope, constraints and format. Rewrite: Role: you are a university academic-office assistant. Context: the student has an assessment result. Task: explain how to request a review of it. Constraints: 80 words or fewer, plain language. Format: three numbered steps. Marks: 1 for the diagnosis and 2 for the slots.",
        },
        {
          ask: "Name the problem in the second prompt and the fix.",
          marks: 2,
          answer: "Unbalanced examples: 3 of 4 are Positive, so the model leans towards Positive for the mixed review. Fix by covering every label, adding a Neutral and a mixed edge case, and varying the order of examples.",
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
        answer: "Classify the review as exactly one of Positive, Neutral or Negative. Review: \"The battery died after one hour.\" Return only the label. Marks: 1 for the task and fixed labels, 1 for the output constraint. Expected output: Negative.",
      },
      {
        name: "Few-shot prompt",
        marks: 3,
        answer: "Classify sentiment as Positive, Neutral or Negative. Review: \"The setup was effortless.\" Label: Positive. Review: \"It works, but nothing stands out.\" Label: Neutral. Review: \"The case arrived broken.\" Label: Negative. Review: \"The battery died after one hour.\" Label: (answer Negative). Marks: 1 for examples, 1 for covering all three labels in one consistent format, 1 for the open final line.",
      },
      {
        name: "When each helps",
        marks: 3,
        answer: "Zero-shot when the task is familiar, instructions are clear and the format is simple: fastest, cheapest, easy to maintain. Few-shot when labels are subtle, a house style or schema is needed, or the zero-shot output is in the wrong format: the examples show what each label means in practice. Rule of thumb: start simple, add examples only for a real failure. Marks: 1 each for zero-shot use, few-shot use and the rule of thumb.",
      },
      {
        name: "Failure modes",
        marks: 2,
        answer: "Ambiguous labels and no output constraint (rambling); unbalanced or inconsistent examples (majority-label bias, format mismatch); tokens cost money on every call. Fix by defining labels, balancing examples, using one format and 2 to 5 examples. Prompting changes only the input, never the weights. Marks: 1 for two failure modes, 1 for the fixes and the no-training point.",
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
