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
      formula: T`\text{slot acc}=\dfrac{\text{right}}{\text{all slots}},\qquad \text{JGA}=\dfrac{\text{full turns}}{\text{turns}}\qquad r=\sum_t c_t\qquad A_{\mathrm{slot}}=\dfrac{r}{T\,S}\qquad A_{\mathrm{joint}}=\dfrac{J}{T}`,
      inWords: "slot accuracy counts each slot separately; joint goal accuracy counts a turn only when nothing is wrong. The last three lines say the same with letters.",
      symbols: [
        { sym: "$\\text{slot acc}$", means: "slot accuracy: the share of slot values the system predicted correctly" },
        { sym: "$\\text{right}$", means: "slot values predicted correctly, counted over every turn" },
        { sym: "$\\text{all slots}$", means: "every slot in every turn: the number of turns times the slots per turn" },
        { sym: "$\\text{JGA}$", means: "joint goal accuracy: the share of turns in which every slot is right" },
        { sym: "$\\text{full turns}$", means: "turns where every slot is right" },
        { sym: "$\\text{turns}$", means: "all the turns that are scored" },
        { sym: "$T$", means: "the number of turns that are scored" },
        { sym: "$S$", means: "the number of slots in each turn" },
        { sym: "$c_t$", means: "the number of slots right in turn t" },
        { sym: "$\\sum_t$", means: "add the terms over every turn t" },
        { sym: "$r$", means: "the right slots over all turns: the sum of the per-turn counts" },
        { sym: "$J$", means: "the number of full turns: turns in which every slot is right" },
        { sym: "$A_{\\mathrm{slot}}$", means: "slot accuracy: right slots over all slots, between zero and one" },
        { sym: "$A_{\\mathrm{joint}}$", means: "joint goal accuracy: full turns over all turns, between zero and one" },
      ],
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
    {
      label: "Task-oriented against open-domain dialogue",
      reactOnly: true,
      points: [
        "The two kinds differ in goal, scope, parts and the way they are scored.",
        "Treat the table as a guide: real systems often mix the two.",
      ],
      table: {
        caption: "Two kinds of dialogue system side by side",
        cols: ["Feature", "Task-oriented", "Open-domain"],
        rows: [
          ["Goal", "Finish a task such as booking a table", "Keep a conversation going on any topic"],
          ["Domain", "Narrow and fixed in advance", "Open, with no fixed list of topics"],
          ["Typical parts", "Understanding, state tracking, policy and generation", "Often one language model, with retrieval and guardrails"],
          ["Usual metric", "Slot accuracy and joint goal accuracy", "Human ratings, since no single reply is the right one"],
          ["Main risk", "One wrong slot books the wrong thing", "Fluent replies that state false facts or ignore a policy"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "A task-oriented system fills slots to reach a goal; an open-domain one chats freely.",
        "The pipeline runs understanding, state tracking, policy, then generation.",
        "Slot accuracy counts each slot; joint goal accuracy needs every slot in a turn right.",
        "Joint goal accuracy is never above slot accuracy.",
        "Earlier turns persist only in the window, a state or a summary.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-1-5.js.
  intuition: {
    text: "A dialogue system is scored on {{slots}} slots in each of {{turns}} turns. Slot accuracy counts every right slot on its own: {{right}} of {{cells}} gives {{n.slot}}. Joint goal accuracy counts a turn only when all {{slots}} slots are right: {{full}} of {{turns}} turns gives {{n.joint}}. Flip a slot to wrong: slot accuracy loses one cell, and joint goal accuracy drops only if that turn was fully right.",
    figure: "A grid of checkboxes, one row per turn and one column per slot, each cell printed right or wrong. Beside it, two bars with their values printed: slot accuracy as right cells over all cells, and joint goal accuracy as full turns over turns. A reset button restores the worked grid.",
  },
  workItOut: {
    kind: "calc",
    question: T`A dialogue system tracks {{slots}} slots in each of {{turns}} turns. In turn order it gets {{m.rights}} slots right. Find slot accuracy, then joint goal accuracy, where a turn counts only if every slot in it is right. Give both as decimals and say which is larger.`,
    steps: [
      {
        label: "Write the slots right in each turn",
        calc: T`turn 1: {{correct.0}} of {{slots}} right
turn 2: {{correct.1}} of {{slots}} right
turn 3: {{correct.2}} of {{slots}} right
turn 4: {{correct.3}} of {{slots}} right`,
        why: "A slot is right when the tracked value equals the true value. Each turn has the same slots.",
      },
      {
        label: "Count the right slots and all the slots",
        formula: T`r=\sum_t c_t\qquad T\,S`,
        inWords: "add the right slots of every turn; all slots is the number of turns times the slots in each turn.",
        calc: T`right = {{correct.0}} + {{correct.1}} + {{correct.2}} + {{correct.3}} = {{right}}
all slots = {{turns}} turns × {{slots}} slots = {{cells}}`,
        why: "Slot accuracy treats every cell of the grid as its own small test.",
      },
      {
        label: "Divide for slot accuracy",
        formula: T`A_{\mathrm{slot}}=\dfrac{r}{T\,S}`,
        inWords: "right slots divided by all slots.",
        calc: T`slot accuracy = {{right}} / {{cells}} = {{n.slot}}`,
        why: "Every slot counts once, so a turn with one wrong slot still earns credit for its other slots.",
      },
      {
        label: "Find the turns with every slot right",
        formula: T`J=\#\{t:\ c_t=S\}`,
        inWords: "count the turns in which the right slots equal the slots in a turn.",
        calc: T`turns with {{slots}} of {{slots}} right: {{m.fullTurns}}
full turns = {{full}}`,
        why: "A turn with even one wrong slot does not count here.",
      },
      {
        label: "Divide for joint goal accuracy",
        formula: T`A_{\mathrm{joint}}=\dfrac{J}{T}`,
        inWords: "full turns divided by all turns.",
        calc: T`JGA = {{full}} / {{turns}} = {{n.joint}}`,
        why: "A turn is all or nothing here, so one wrong slot costs the whole turn.",
      },
      {
        label: "Compare the two",
        calc: T`slot {{n.slot}} is above joint {{n.joint}}, so slot accuracy is larger`,
        why: "A turn counted by joint goal accuracy has all its slots right, so those slots also count in slot accuracy.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The user says: {{dialog.utterance}}." },
      { caption: "Natural language understanding finds the intent {{dialog.intent}} and the slot values {{m.slotPairs}}." },
      { caption: "The state tracker keeps the slots so far: {{m.slotPairs}}." },
      { caption: "The policy chooses the next action: {{dialog.action}}." },
      { caption: "Natural language generation writes the reply: {{dialog.reply}}" },
      { caption: "Scoring {{turns}} turns: {{right}} of {{cells}} slots right gives slot accuracy {{n.slot}}; {{full}} of {{turns}} turns fully right gives joint goal accuracy {{n.joint}}." },
    ],
  },
  check: [
    {
      q: "ELIZA, published in {{elizaYear}}, held conversations that felt convincing. What does that fluency show?",
      options: [
        "That it understood each user, since a fitting reply needs meaning behind it.",
        "That it had learned grammar from very large amounts of text beforehand.",
        "Very little: it matched keyword patterns and reflected the user's own words.",
        "That it tracked slots well, since it filled every slot in each turn.",
      ],
      answer: 2,
      why: [
        "Not correct: a reply can fit the topic through pattern matching alone. Fluent replies do not show that a system understands the user.",
        "Not correct: ELIZA worked from hand-written keyword rules. It did not learn from text.",
        "Correct: it matched patterns and reflected words back, so the fluency tells us little about understanding.",
        "Not correct: ELIZA had no slots and no state tracker. Slot tracking belongs to task-oriented systems.",
      ],
    },
    {
      q: "In the worked example slot accuracy is {{n.slot}}, yet joint goal accuracy is only {{n.joint}}. Why is the joint figure lower?",
      options: [
        "A turn counts only when every slot is right, so one wrong slot loses the whole turn.",
        "It counts each slot twice, so its errors weigh double against the right slots.",
        "It skips the first turn, which pulls the average down below slot accuracy.",
        "It is scored on a harder set of turns, so its slots are less often right.",
      ],
      answer: 0,
      why: [
        "Correct: only {{full}} of {{turns}} turns have every slot right, while {{right}} of {{cells}} slots are right, so the joint figure is the smaller one.",
        "Not correct: no slot is counted twice. Each turn is counted once, as full or not full.",
        "Not correct: every turn is scored. The figure is lower because of how a turn is judged, not because turns are skipped.",
        "Not correct: both metrics use the same turns and the same slots. Only the counting rule differs.",
      ],
    },
    {
      q: "A system tracks {{input.slots}} slots per turn. Over four turns, the numbers of slots right are {{input.correct}}. What is its slot accuracy?",
      compute: true,
      options: [
        "Count the turns with every slot right and divide by the turns",
        "Divide the right slots by the turns times the slots per turn",
        "Add up the right slots and divide by the number of turns",
        "Divide the wrong slots by the turns times the slots per turn",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.joint}} is joint goal accuracy, the share of turns with all {{input.slots}} slots right. Slot accuracy counts each slot.",
        "Correct: {{alt.right}} slots are right out of {{alt.turns}} × {{input.slots}} = {{alt.cells}}, so slot accuracy = {{alt.right}} / {{alt.cells}} = {{f.alt.slot}}.",
        "Not correct: {{f.alt.mean}} is the mean number of right slots per turn, {{alt.right}} / {{alt.turns}}. It is not divided by the {{input.slots}} slots, so it can exceed one.",
        "Not correct: {{f.alt.error}} is the share of slots that are wrong, {{alt.wrong}} / {{alt.cells}}. Slot accuracy is the share that is right.",
      ],
    },
    {
      q: "A user gives their name early in a very long chat. Much later the assistant asks for it again. What is the most likely cause?",
      options: [
        "The reply was too fluent, so the name was dropped to keep the answer short.",
        "The model's weights slowly forgot the name while the conversation went on.",
        "Names are private, so the system deletes them after a few turns on purpose.",
        "The early turns fell out of the finite context window, so nothing kept the name.",
      ],
      answer: 3,
      why: [
        "Not correct: fluency does not remove facts. A reply is built from whatever the model can still see.",
        "Not correct: the weights do not change during a chat. What the model sees is only the text inside the window.",
        "Not correct: nothing here says a deletion rule exists. The usual cause is that early turns leave the window.",
        "Correct: a long chat can push early turns out of the window. A dialogue state or a summary keeps the facts that still matter.",
      ],
    },
    {
      q: "A chatbot stores what its users type, and users may reveal private data. Which practice fits?",
      options: [
        "Keep every message for later analysis, since more stored data helps improve the replies.",
        "Ask for identity details early on, so that the replies can feel more personal.",
        "Say what is stored, and avoid asking users for sensitive details.",
        "Store messages quietly and mention it only if asked, to keep the chat smooth.",
      ],
      answer: 2,
      why: [
        "Not correct: more data can help, but keeping everything raises the harm if it leaks, and users should know it is kept.",
        "Not correct: asking for sensitive details invites users to share more than they should.",
        "Correct: telling users what is stored, and not asking for sensitive details, limits the risk.",
        "Not correct: users cannot judge what to type if they do not know it is stored, so the storage should be stated up front.",
      ],
    },
  ],
  data: {
    turns: { slots: 3, correctPerTurn: [3, 3, 2, 1] },
    // Illustrative inputs for the figures: made up for the picture. The slot grid below has the right slots first in each turn, as the old figure did.
    dialog: {
      note: "Illustrative utterance, intent and slot values; every score is computed.",
      utterance: "Find a cheap Nepali restaurant in the north",
      intent: "find-restaurant",
      slots: [
        { name: "price", value: "cheap" },
        { name: "food", value: "Nepali" },
        { name: "area", value: "north" },
      ],
      action: "offer-restaurant",
      reply: "There is a cheap Nepali restaurant in the north.",
    },
    // Fixed alternative for the compute question: not the worked example, so the answer cannot be recalled.
    alt: { slots: 3, correctPerTurn: [3, 2, 3, 3] },
    // Published fact, not computed.
    facts: { elizaYear: 1966 },
    computed: {
      "slotAccuracy": "(3 + 3 + 2 + 1) / (4 * 3) = 0.75",
      "jointGoalAccuracy": "turns with 3 of 3 correct = 2; 2 / 4 = 0.5",
    },
  },
};
