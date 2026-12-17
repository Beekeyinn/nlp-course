// 9.3.3 AI assistants. Theory and pitfalls depth. Numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u9-3-3",
  title: "AI assistants",
  theory: [
    {
      label: "What an assistant is",
      points: [
        "An AI assistant is a language model packaged to help a person with everyday tasks through conversation: answering, drafting, searching, summarising and scheduling.",
        "Siri, Alexa and ChatGPT are common examples.",
        "Behind the chat window sit instructions, retrieval, tools and memory around the model.",
      ],
      figure: "A chat window with a model behind it, and four labelled add-ons: instructions, retrieval, tools, memory.",
    },
    {
      label: "Assistant, chatbot and agent",
      points: [
        "A chatbot answers within a conversation.",
        "An assistant also uses tools and your context, but waits for your request.",
        "An agent pursues a goal across several steps and chooses actions itself.",
        "The line is not sharp; the more it acts without asking, the stronger the controls must be.",
      ],
      figure: "A scale from chatbot through assistant to agent, labelled with how much it acts on its own and how much control it needs.",
    },
    {
      label: "Helpful, honest, harmless",
      points: [
        "Common goals for assistants are to be helpful, honest and harmless.",
        "Helpful means doing what the user actually needs; honest means not claiming what it does not know; harmless means refusing dangerous requests.",
        "They can conflict, as when a helpful answer would be harmful.",
        "Assistants are tuned with human feedback to balance them.",
      ],
      figure: "Three overlapping circles for helpful, honest and harmless with example requests placed in each overlap.",
      pitfalls: [
        { lead: "A friendly tone is not accuracy.", text: "An assistant can sound sure and be wrong. Verify facts that matter." },
      ],
    },
    {
      label: "Use them safely",
      points: [
        "Use organisation-approved enterprise tools for confidential data and public tools only for non-sensitive tasks.",
        "Check facts, because fluent answers can be wrong.",
        "Do not paste personal or proprietary data; keep a person accountable for what is sent.",
        "Check what the assistant remembers and who can see it.",
      ],
      figure: "A traffic-light chart of data types: public text green, internal documents amber, personal or confidential data red for public tools.",
      pitfalls: [
        { lead: "Public assistants are not private.", text: "What you type may be stored or used. Use an approved enterprise platform for confidential work." },
        { lead: "Memory is personal data.", text: "A remembering assistant keeps details about you. Know what it keeps and how to delete it." },
      ],
    },
    {
      label: "Measuring an assistant",
      points: [
        "Measure outcomes, not only fluency: task success, correctness against sources, refusal when it should refuse, and user ratings.",
        "If 84 of 100 rated answers are helpful, the helpful rate is 0.84.",
        "Break results down by task type, since an average can hide failures on rare or sensitive requests.",
      ],
      formula: T`r_i=\dfrac{h_i}{N_i}\qquad
N=\sum_i N_i\qquad
h=\sum_i h_i\qquad
R=\dfrac{h}{N}\qquad
\bar r=\dfrac{1}{m}\sum_i r_i`,
      inWords: "a type's helpful rate is its helpful answers over its rated answers; pooling adds the counts first, while the mean of the rates gives every type equal weight.",
      symbols: [
        { sym: "$i$", means: "one task type, such as routine or sensitive" },
        { sym: "$N_i$", means: "the number of rated answers of task type i" },
        { sym: "$h_i$", means: "how many of those answers were rated helpful" },
        { sym: "$r_i$", means: "the helpful rate of task type i: helpful answers over rated answers" },
        { sym: "$N$", means: "the number of rated answers over all task types" },
        { sym: "$h$", means: "the number of helpful answers over all task types" },
        { sym: "$R$", means: "the overall helpful rate from the pooled counts" },
        { sym: "$m$", means: "the number of task types" },
        { sym: "$\\bar r$", means: "the mean of the rates of the task types, each type counting equally" },
        { sym: "$\\sum$", means: "add up over the task types i" },
      ],
      figure: "A scoreboard of task success, factuality, refusal and user rating, with a breakdown by task type.",
      pitfalls: [
        { lead: "An average rating hides weak spots.", text: "0.84 helpful overall may hide 0.40 on one sensitive task type. Report by task type." },
      ],
    },
    {
      label: "Data type against tool",
      reactOnly: true,
      points: [
        "Match the tool to the data before you paste anything. The table sets three kinds of data against two kinds of tool.",
        "Treat it as a guide: your organisation's own policy decides what is allowed.",
      ],
      table: {
        caption: "Which data goes into which kind of tool",
        cols: ["Data type", "Public assistant", "Approved enterprise tool"],
        rows: [
          ["Public text, such as a published article", "Fine to paste, for example to summarise it", "Fine; the organisation sets the rules for its use"],
          ["Internal documents", "Do not paste: what you type may be stored or reused", "Allowed when the organisation approves the tool for that use"],
          ["Personal or confidential data", "Never paste it", "Only if policy allows it and the task needs it; a person stays accountable"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "An assistant is a language model with instructions, tools and memory that helps one person.",
        "Helpful, honest and harmless can conflict; tuning balances them.",
        "Keep confidential data out of public tools; use approved ones.",
        "A fluent answer is not a checked answer.",
        "An overall rate can hide a weak task type, so report by type.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u9-3-3.js.
  intuition: {
    text: "One overall rate can hide a weak spot. Here {{byType.0.helpful}} of {{byType.0.total}} routine answers are helpful, a rate of {{n.byType.0.rate}}, but only {{byType.1.helpful}} of {{byType.1.total}} sensitive ones, a rate of {{n.byType.1.rate}}. Pooled over all {{total}} answers the rate is {{n.overall}}, close to the routine rate because routine answers are most of them. Move the helpful counts: the sensitive rate can fall a long way while the overall rate hardly moves.",
    figure: "Two sliders: helpful routine answers and helpful sensitive answers, each with its fixed total printed. Beneath them four bars on one scale from 0 to 1: the routine rate, the sensitive rate, the overall rate marked by the word overall, and the mean of the two rates, each with its value printed. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`Rated answers fall into two task types. Of {{byType.0.total}} routine answers, {{byType.0.helpful}} are helpful; of {{byType.1.total}} sensitive answers, {{byType.1.helpful}} are helpful. Find the helpful rate of each type, the overall rate from the pooled counts and the mean of the two rates, to four decimals. Then say which two rates to report together, and why.`,
    steps: [
      {
        label: "Split the rated answers by task type",
        formula: T`N=\sum_i N_i`,
        inWords: "add the answers rated in each task type to get all the rated answers.",
        calc: T`routine: $N_i$ = {{byType.0.total}} answers
sensitive: $N_i$ = {{byType.1.total}} answers
$N$ = {{byType.0.total}} + {{byType.1.total}} = {{total}} rated answers`,
        why: "A rate is only meaningful within a group of comparable requests, so the answers are sorted by type first.",
      },
      {
        label: "Count the helpful answers in each type",
        formula: T`h=\sum_i h_i`,
        inWords: "add the helpful answers of each task type to get the helpful answers in all.",
        calc: T`routine: $h_i$ = {{byType.0.helpful}} helpful
sensitive: $h_i$ = {{byType.1.helpful}} helpful
$h$ = {{byType.0.helpful}} + {{byType.1.helpful}} = {{helpful}} helpful in all`,
        why: "A rater marks each answer helpful or not. The counts per type add up to the count for the whole set.",
      },
      {
        label: "Find the helpful rate of each type",
        formula: T`r_i=\dfrac{h_i}{N_i}`,
        inWords: "divide the helpful answers of one type by the answers rated in that type.",
        calc: T`routine: $r_i$ = {{byType.0.helpful}} / {{byType.0.total}} = {{n.byType.0.rate}}
sensitive: $r_i$ = {{byType.1.helpful}} / {{byType.1.total}} = {{n.byType.1.rate}}`,
        why: "Each rate uses only its own type's counts, so the small sensitive group is not drowned out here.",
      },
      {
        label: "Pool the counts for the overall rate",
        formula: T`R=\dfrac{h}{N}`,
        inWords: "divide all the helpful answers by all the rated answers, whatever their type.",
        calc: T`$h$ = {{helpful}}, $N$ = {{total}}
$R$ = {{helpful}} / {{total}} = {{n.overall}}`,
        why: "Pooling counts every rated answer once. The type with more answers therefore has more say in the overall rate.",
      },
      {
        label: "Compare with the mean of the two rates",
        formula: T`\bar r=\dfrac{1}{m}\sum_i r_i`,
        inWords: "add the rates of the types and divide by how many types there are.",
        calc: T`$m$ = {{typeCount}} task types
$\bar r$ = ({{n.byType.0.rate}} + {{n.byType.1.rate}}) / {{typeCount}} = {{n.meanOfRates}}`,
        why: "The mean of the rates gives each type the same weight, whatever its size. It answers a different question from the pooled rate, so do not mix them up.",
      },
      {
        label: "Report both",
        calc: T`overall: {{n.overall}}
sensitive: {{n.byType.1.rate}}`,
        why: "The overall rate alone hides the weak type. Quote it together with the rate of each task type, especially a sensitive one.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Collect the rated answers: {{total}} in all." },
      { caption: "Split them by task type: {{byType.0.total}} routine and {{byType.1.total}} sensitive." },
      { caption: "Count the helpful answers: {{byType.0.helpful}} routine and {{byType.1.helpful}} sensitive." },
      { caption: "Work out each type's rate: {{n.byType.0.rate}} for routine and {{n.byType.1.rate}} for sensitive." },
      { caption: "Pool the counts: {{helpful}} / {{total}} = {{n.overall}}, so most of the weight is routine." },
      { caption: "Report both: overall {{n.overall}}, and {{n.byType.1.rate}} for the sensitive type on its own." },
    ],
  },
  check: [
    {
      q: "A colleague wants to paste a customer's name and account details into a public chat assistant to draft a reply. What is the right step?",
      options: [
        "Paste it, because an assistant that is helpful can be trusted to keep what it reads private.",
        "Paste it and delete the chat afterwards, because deleting removes every copy that was stored.",
        "Use the organisation's approved tool, or leave the personal details out of what is pasted.",
        "Paste only the account number, because a number on its own can never identify a customer.",
      ],
      answer: 2,
      why: [
        "Not correct: helpfulness says nothing about privacy. What you type into a public assistant may be stored or reused, so it is not private.",
        "Not correct: deleting a chat does not promise that every stored copy is gone. Keep the data out of the public tool in the first place.",
        "Correct: personal or confidential data belongs only in an approved enterprise tool, and a public tool is for non-sensitive text. Without the details, the draft is safe to ask for.",
        "Not correct: an account number points to one customer, so it is personal data too. Leaving out the name does not make it anonymous.",
      ],
    },
    {
      q: "An assistant's answers are {{n.overall}} helpful overall, yet the {{byType.1.total}} sensitive requests among {{total}} rated answers are only {{n.byType.1.rate}} helpful. Why does the overall rate look so good?",
      options: [
        "The sensitive answers are all counted as helpful, which lifts the overall rate.",
        "The routine answers are most of the sample, so they dominate the overall rate.",
        "The overall rate leaves out the sensitive requests, because it counts routine answers only.",
        "The overall rate is the mean of the two rates, so each task type counts the same.",
      ],
      answer: 1,
      why: [
        "Not correct: the sensitive answers are not all helpful; their own rate is only {{n.byType.1.rate}}. Their small number is why that weak rate barely moves the total.",
        "Correct: {{byType.0.total}} of the {{total}} answers are routine, so the pooled rate {{helpful}} / {{total}} = {{n.overall}} is close to the routine rate {{n.byType.0.rate}}.",
        "Not correct: the sensitive answers are in the total. Without them the rate would be {{n.byType.0.rate}}, the routine rate alone.",
        "Not correct: the mean of the two rates would be {{n.meanOfRates}}. The overall rate pools the counts instead, so the bigger type weighs more.",
      ],
    },
    {
      q: "In another sample, {{input.routineHelpful}} of {{input.routineTotal}} routine answers and {{input.sensitiveHelpful}} of {{input.sensitiveTotal}} sensitive answers were rated helpful. What is the overall helpful rate?",
      compute: true,
      options: [
        "Divide all the helpful answers by all the rated answers",
        "Average the two rates, giving each task type equal weight",
        "Take the rate of the sensitive answers on their own",
        "Take the rate of the routine answers on their own",
      ],
      answer: 0,
      why: [
        "Correct: ({{alt.byType.0.helpful}} + {{alt.byType.1.helpful}}) / ({{alt.byType.0.total}} + {{alt.byType.1.total}}) = {{alt.helpful}} / {{alt.total}} = {{f.alt.overall}}.",
        "Not correct: {{f.alt.meanOfRates}} is the mean of the rates {{n.alt.byType.0.rate}} and {{n.alt.byType.1.rate}}. It treats the small sensitive group as if it were as big as the routine one.",
        "Not correct: {{f.alt.byType.1.rate}} is the rate of the sensitive answers only. The overall rate must count every rated answer.",
        "Not correct: {{f.alt.byType.0.rate}} is the rate of the routine answers only. The overall rate must include the sensitive ones.",
      ],
    },
    {
      q: "An assistant is asked for step-by-step instructions to do something dangerous, and it refuses. Which statement describes this?",
      options: [
        "It failed to be helpful, so the refusal is a fault in the model and should be removed.",
        "It became dishonest, because withholding an answer is the same as claiming not to know.",
        "It broke no goal, because helpful, honest and harmless can never pull against each other.",
        "It put harmless first; the goals can conflict, so assistants are tuned to balance them.",
      ],
      answer: 3,
      why: [
        "Not correct: refusing a dangerous request is the intended behaviour. Doing what the user asked would have made the answer harmful.",
        "Not correct: a refusal can say plainly that it will not help. Honest means not claiming what it does not know, which is a different matter.",
        "Not correct: the goals do pull against each other. A helpful answer can be a harmful one, and that is the conflict here.",
        "Correct: here harmless wins over helpful. Because the goals can conflict, assistants are tuned with human feedback to balance them.",
      ],
    },
    {
      q: "A public assistant has a memory feature switched on. What should a user assume about what it remembers?",
      options: [
        "Nothing is kept, because an assistant forgets each chat as soon as the window closes.",
        "It is kept for the model alone, so no person or company can ever see it.",
        "It is kept only when an answer was wrong, so correct answers leave nothing stored.",
        "It is personal data: find out what is kept, who can see it and how to delete it.",
      ],
      answer: 3,
      why: [
        "Not correct: a memory feature exists to keep details across chats, so the assistant does not forget when the window closes.",
        "Not correct: stored details may be visible to the provider or to others who can reach the account. Do not assume that nobody can see them.",
        "Not correct: memory is not tied to whether an answer was right. It keeps details about you either way.",
        "Correct: what a remembering assistant keeps about you is personal data. Check what it holds, who can see it and how to remove it.",
      ],
    },
  ],
  data: {
    ratings: { helpful: 84, total: 100 },
    // Illustrative split of the 100 rated answers by task type, authored (the old page used rate(2, 5) for the sensitive type).
    byType: [
      { name: "routine", helpful: 82, total: 95 },
      { name: "sensitive", helpful: 2, total: 5 },
    ],
    // Illustrative sample for the Check compute question, authored (not the worked 100 answers).
    altByType: [
      { name: "routine", helpful: 45, total: 50 },
      { name: "sensitive", helpful: 3, total: 10 },
    ],
    computed: {
      "helpfulRate": "84 / 100 = 0.84",
      "byType.rates": "82 / 95 = 0.8632 (routine), 2 / 5 = 0.4 (sensitive)",
      "byType.pooled": "(82 + 2) / (95 + 5) = 0.84; mean of the two rates = 0.6316",
      "altByType.pooled": "(45 + 3) / (50 + 10) = 48 / 60 = 0.8",
    },
  },
};
