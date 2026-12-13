// 7.1.5 Dialogue systems. Theory and pitfalls depth. Numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u7-1-5",
  title: "Dialogue systems",
  theory: [
    {
      label: "Two kinds of dialogue system",
      points: [
        "A task-oriented system helps a user finish a goal, such as booking a table, within a fixed domain.",
        "An open-domain system chats about anything.",
        "ELIZA (1966) matched keyword patterns and reflected the user's words back.",
        "Modern assistants use large language models, with tools and checks for tasks.",
      ],
      figure: "Two columns, task-oriented with a narrow goal box and open-domain with a wide cloud; ELIZA sits at the start of a timeline.",
      pitfalls: [
        { lead: "ELIZA does not understand.", text: "It matches patterns and reflects words. Fluent replies do not show that a system understands the user." },
      ],
    },
    {
      label: "The task-oriented pipeline",
      points: [
        "Natural language understanding turns the user's words into an intent and slot values.",
        "Find a cheap Nepali restaurant in the north gives intent find-restaurant, price cheap, food Nepali, area north.",
        "Dialogue state tracking keeps the slots so far.",
        "A policy chooses the next action, and natural language generation writes the reply.",
      ],
      figure: "Four boxes in a row, NLU, state tracker, policy, NLG, with example packets: words, slot values, an action, a reply.",
    },
    {
      label: "Measuring slot tracking",
      points: [
        "Slot accuracy is the fraction of slot values predicted correctly.",
        "Joint goal accuracy is the fraction of turns where every slot is correct.",
        "With 3 slots and 4 turns, if 3, 3, 2 and 1 slots are correct, slot accuracy = 9/12 = 0.75.",
        "Joint goal accuracy = 2/4 = 0.5.",
      ],
      formula: T`\text{slot acc}=\dfrac{\#\text{correct slots}}{\#\text{slots}},\qquad \text{JGA}=\dfrac{\#\text{turns with all slots correct}}{\#\text{turns}}`,
      inWords: "slot accuracy counts each slot separately; joint goal accuracy counts a turn only when nothing is wrong.",
      figure: "A 4-by-3 grid of ticks and crosses for the turns and slots, the row ticks counted for joint goal and the cell ticks counted for slot accuracy.",
      pitfalls: [
        { lead: "Joint goal accuracy is harsher.", text: "One wrong slot ruins the whole turn, so it is always at most the slot accuracy: 0.5 against 0.75 here." },
      ],
    },
    {
      label: "Open-domain and LLM assistants",
      points: [
        "An LLM chat assistant keeps the conversation in its context window, so earlier turns can be used.",
        "It can sound fluent while stating false facts or ignoring a policy.",
        "Systems add retrieval for facts, tools for actions and guardrails, with human handover for risky requests.",
      ],
      figure: "A chat window with a context bar, plus retrieval, tool and guardrail boxes connected to the model.",
      pitfalls: [
        { lead: "The context window is finite.", text: "A long chat can push early turns out of the window, so facts are forgotten. Keep a dialogue state or summary." },
        { lead: "Users reveal private data.", text: "A chatbot may store what users type. Say what is stored and avoid asking for sensitive details." },
      ],
    },
  ],
  data: {
    turns: { slots: 3, correctPerTurn: [3, 3, 2, 1] },
    computed: {
      "slotAccuracy": "(3 + 3 + 2 + 1) / (4 * 3) = 0.75",
      "jointGoalAccuracy": "turns with 3 of 3 correct = 2; 2 / 4 = 0.5",
    },
  },
};
