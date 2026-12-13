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
      figure: "A scoreboard of task success, factuality, refusal and user rating, with a breakdown by task type.",
      pitfalls: [
        { lead: "An average rating hides weak spots.", text: "0.84 helpful overall may hide 0.40 on one sensitive task type. Report by task type." },
      ],
    },
  ],
  data: {
    ratings: { helpful: 84, total: 100 },
    computed: {
      "helpfulRate": "84 / 100 = 0.84",
    },
  },
};
