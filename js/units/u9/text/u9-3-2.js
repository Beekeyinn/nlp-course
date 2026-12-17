// 9.3.2 Agentic AI. Theory and pitfalls depth. Reliability numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u9-3-2",
  title: "Agentic AI",
  theory: [
    {
      label: "From a language model to an agent",
      points: [
        "A plain LLM generates a response; a chatbot adds conversation state.",
        "A workflow runs predefined steps; an agent chooses its next action dynamically.",
        "The difference is not more intelligence but the surrounding execution loop and control.",
        "Agentic does not mean unlimited autonomy.",
      ],
      figure: "Four steps on a ladder, LLM, chatbot, workflow, agent, with execution flexibility increasing upward.",
      pitfalls: [
        { lead: "An agent is not a smarter model.", text: "The gain comes from the loop, tools and control around the model. A weak harness makes a strong model unreliable." },
        { lead: "More agents is not better.", text: "Each added agent adds prompts, state, permissions, latency, cost and failure modes. Start with one and add more only if outcomes improve." },
      ],
    },
    {
      label: "The core loop",
      points: [
        "An agent repeats: take the goal, decide the next action, use a tool, observe the result, update its state, and check whether to stop.",
        T`Example, the task "find the review policy": retrieve the handbook, observe "10 days", call $\texttt{calculate\_deadline}$, draft an email, and ask for approval before sending.`,
      ],
      figure: "A circle of goal, decide, use tool, observe, update, stop-check, with a dotted path out when done.",
      pitfalls: [
        { lead: "Loop names differ.", tag: "Note", text: "Another common description draws the loop as goal, plan and reason, use tools, execute, review and adapt. It is the same cycle as goal, decide, use tool, observe, update, stop." },
      ],
    },
    {
      label: "Eight components",
      points: [
        "An agent is an LLM inside a harness: the model, instructions, tools, state, memory, orchestration, guardrails and observability.",
        "The model is only one component; reliability mostly comes from how the surrounding system is designed.",
        "State is what is true in this run; memory persists across sessions; RAG fetches external evidence on demand.",
      ],
      figure: "A model in the centre with seven components arranged around it, and three labelled context sources, state, memory and RAG, feeding one context box.",
    },
    {
      label: "Tool calling",
      points: [
        T`The model proposes a structured call, for example $\texttt{calculate\_deadline}$ with the start date and the 10 allowed days.`,
        "The runtime executes a trusted function and returns the result as an observation.",
        "Then the model answers or chooses the next tool.",
        "Good tools have clear names, typed arguments, least-privilege permissions and explicit error behaviour.",
      ],
      formula: T`d=s+a`,
      inWords: "the deadline day is the start day plus the number of days allowed.",
      symbols: [
        { sym: "$d$", means: "the deadline day the tool returns" },
        { sym: "$s$", means: "the start day, the first argument of the call" },
        { sym: "$a$", means: "the number of days allowed, the second argument of the call" },
      ],
      figure: "A sequence from user goal to model to runtime to observation and back, with a tool schema card beside it.",
    },
    {
      label: "Control and approval",
      points: [
        "The more consequential the action, the stronger the check.",
        "Reading and computing run automatically with validation; drafting is previewed.",
        "Sending, deleting or purchasing needs explicit human approval.",
        "Other rails: permissions, budgets on turns and cost, validation, recovery and stop conditions.",
      ],
      figure: "An action ladder from read to send, with an approval gate in front of the highest rung and a budget meter beside the loop.",
      pitfalls: [
        { lead: "Do not give broad permissions.", text: "Use least-privilege tools and put approval gates before actions with side effects such as sending, deleting or paying." },
      ],
    },
    {
      label: "Errors compound",
      points: [
        T`If each step succeeds with probability 0.95 and the steps are independent, a 10-step task succeeds with $0.95^{10} = 0.5987$.`,
        T`A 20-step task succeeds with $0.95^{20} = 0.3585$; at 0.99 per step, 10 steps give $0.99^{10} = 0.9044$.`,
        "Long chains need very reliable steps, checks between steps, or fewer steps.",
      ],
      formula: T`P(\text{all steps succeed})=p^{\,n}`,
      inWords: "multiply the per-step success rate by itself once for every step; small losses add up quickly.",
      symbols: [
        { sym: "$P(\\text{all steps succeed})$", means: "the chance that every step of the task succeeds" },
        { sym: "$p$", means: "the chance that one step succeeds, taken as the same for every step" },
        { sym: "$n$", means: "the number of steps in the task" },
      ],
      figure: "A curve of overall success against the number of steps for p = 0.95 and 0.99, with the points 10 steps and 20 steps marked.",
      pitfalls: [
        { lead: "Errors multiply.", text: T`0.95 per step is only $0.95^{10} = 0.5987$ over 10 steps. Test whole tasks, not single steps.` },
      ],
    },
    {
      label: "Evaluate the process",
      points: [
        "Agent failures often happen in routing, tool choice, arguments or stopping, before the final answer.",
        "Keep a trace of each run.",
        "Measure task success, grounding, tool choice, argument validity, efficiency and safety.",
        "The guiding rule is autonomy with control.",
      ],
      figure: "A trace of one run as a list of steps, each tagged pass or fail, and six evaluation dials beside it.",
      pitfalls: [
        { lead: "Do not judge only the final answer.", text: "A correct-looking answer can follow a wrong tool call. Inspect the trace." },
      ],
    },
    {
      label: "LLM, chatbot, workflow and agent compared",
      reactOnly: true,
      points: [
        "The four systems differ in who chooses the next step, and so in the control each one needs.",
        "Treat the table as a guide: real products often mix these patterns.",
      ],
      table: {
        caption: "Four ways to use a language model",
        cols: ["System", "What it does", "Who picks the next step", "Control it needs"],
        rows: [
          ["LLM", "Generates one response to one prompt", "Nobody: it answers once", "Check the output before it is used"],
          ["Chatbot", "Holds a conversation and keeps its state", "The user, with each message", "Content limits and a clear way to reach a person"],
          ["Workflow", "Runs fixed steps, with a model inside some of them", "The designer, in advance", "Test each step; the path stays predictable"],
          ["Agent", "Loops: decides, calls tools, observes, updates its state", "The model, at run time", "Least-privilege tools, budgets and approval before side effects"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "An agent is a model in a loop that chooses actions and calls tools.",
        "The loop: decide, use a tool, observe, update state, stop?",
        "Sending, deleting or paying needs human approval.",
        "Success over n independent steps is p to the power n.",
        "Judge the whole trace, not only the final answer.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u9-3-2.js.
  intuition: {
    text: "An agent's steps multiply. If each step succeeds with probability {{n.start.p}}, a run of {{n.start.n}} independent steps succeeds with {{n.start.p}} to the power {{n.start.n}}, which is {{n.start.value}}. At {{n.ref.p}} per step the same run succeeds with {{n.ref.value}}. Move the success rate and the number of steps: the chance keeps shrinking as steps pile up, so a small loss per step becomes a large loss over the run.",
    figure: "Two sliders: success per step and number of steps. Beneath them the chance that every step succeeds, then a plot of that chance against the number of steps, solid for the chosen rate and dashed for a higher one, with the chosen step count marked in print. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`An agent task succeeds only if every one of its steps succeeds, and the steps are independent. Each step succeeds with probability $p$ = {{n.p.lo}}. Find the chance that all steps succeed for $n$ = {{n.runs.0.n}}, {{n.runs.1.n}} and {{n.runs.2.n}} steps. Then raise $p$ to {{n.p.hi}} and find the chance for {{n.runs.3.n}} steps, and compare the two rates over {{n.runs.3.n}} steps. Give four decimals. A second part follows.`,
    steps: [
      {
        label: "Write the rule for independent steps",
        formula: T`P(\text{all steps succeed})=p^{\,n}`,
        inWords: "every step must succeed, so multiply the chance of one step by itself once for each step.",
        calc: T`$p$ = {{n.p.lo}} for one step, {{n.p.hi}} for the raised rate
$n$ = {{n.runs.0.n}}, {{n.runs.1.n}} or {{n.runs.2.n}} steps
$P(\text{all steps succeed})$ = $p^{n}$`,
        why: "Independence is what lets the chances multiply. If one failure made the next step likelier to fail, the rule would not hold.",
      },
      {
        label: "Take five steps at the first success rate",
        formula: T`P=p^{\,n}`,
        inWords: "raise the chance of one step to the power of the number of steps.",
        calc: "$p$ = {{n.runs.0.p}}, $n$ = {{n.runs.0.n}}\n$P$ = ${{n.runs.0.p}}^{{{n.runs.0.n}}}$ = {{n.runs.0.value}}",
        why: "Five steps already lose a good share of the runs, although each step is reliable on its own.",
      },
      {
        label: "Take ten steps at the same rate",
        formula: T`P=p^{\,n}`,
        inWords: "the same rule with twice as many steps, so the chance falls much faster than the step count rises.",
        calc: "$p$ = {{n.runs.1.p}}, $n$ = {{n.runs.1.n}}\n$P$ = ${{n.runs.1.p}}^{{{n.runs.1.n}}}$ = {{n.runs.1.value}}",
        why: "Doubling the steps does not double the loss, it squares the chance: the success of ten steps is the success of five, multiplied by itself.",
      },
      {
        label: "Take twenty steps at the same rate",
        formula: T`P=p^{\,n}`,
        inWords: "the same rule once more, with the steps doubled again.",
        calc: "$p$ = {{n.runs.2.p}}, $n$ = {{n.runs.2.n}}\n$P$ = ${{n.runs.2.p}}^{{{n.runs.2.n}}}$ = {{n.runs.2.value}}",
        why: "A long run at this rate fails more often than it succeeds.",
      },
      {
        label: "Raise the success rate of each step",
        formula: T`P=p^{\,n}`,
        inWords: "the same rule with a larger p and the ten steps of before.",
        calc: "$p$ = {{n.runs.3.p}}, $n$ = {{n.runs.3.n}}\n$P$ = ${{n.runs.3.p}}^{{{n.runs.3.n}}}$ = {{n.runs.3.value}}",
        why: "A slightly more reliable step changes the whole run: the same ten steps now succeed far more often.",
      },
      {
        label: "Compare the two rates over the same steps",
        calc: T`{{n.runs.1.n}} steps: {{n.runs.1.value}} at $p$ = {{n.runs.1.p}}, {{n.runs.3.value}} at $p$ = {{n.runs.3.p}}`,
        why: "Long chains need very reliable steps, checks between steps, or fewer steps.",
      },
      {
        ask: T`Part 2: find the deadline, day {{task.start}} plus {{task.days}} days, then the success chance of the {{trace.count}}-step run shown in See it at $p$ = {{n.p.lo}}.`,
        label: "Find the deadline with the tool",
        formula: T`d=s+a`,
        inWords: "the deadline day is the start day plus the number of days allowed.",
        calc: T`$s$ = {{task.start}}, $a$ = {{task.days}}
$d$ = {{task.start}} + {{task.days}} = {{task.deadline}}`,
        why: "The model proposes calling the deadline tool with these two numbers. The runtime adds them and returns the day as an observation.",
      },
      {
        label: "Count the steps of that run and apply the rule",
        formula: T`P(\text{all steps succeed})=p^{\,n}`,
        inWords: "raise the chance of one step to the power of the number of steps the run has.",
        calc: "$n$ = {{trace.count}}, $p$ = {{n.p.lo}}\n$P$ = ${{n.p.lo}}^{{{trace.count}}}$ = {{n.trace.last.success}}",
        why: "Each stage after the goal is one step that can go wrong: three decisions, two tool calls, two state updates and the hold at the gate. The run looks short, yet roughly one run in three would meet an error.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The goal enters the loop: {{t.goal}}; no step has run, so the success so far is {{n.trace.steps.0.success}}." },
      { caption: "Decide: with only the goal in the state, the model picks {{t.lookup}}; success so far {{n.trace.steps.1.success}}." },
      { caption: "Tool: the runtime runs it and returns {{t.reply}}; success so far {{n.trace.steps.2.success}}." },
      { caption: "Observe: the result joins the state, {{t.stateDays}}, and the loop repeats; success so far {{n.trace.steps.3.success}}." },
      { caption: "Decide: the state holds the allowed days, so the model picks {{t.call}}; success so far {{n.trace.steps.4.success}}." },
      { caption: "Tool: the runtime adds {{task.start}} + {{task.days}} and returns day {{task.deadline}}; success so far {{n.trace.steps.5.success}}." },
      { caption: "Observe: the state now holds {{t.stateBoth}}; success so far {{n.trace.steps.6.success}}." },
      { caption: "Decide: the model drafts the email and proposes {{t.send}}; success so far {{n.trace.steps.7.success}}." },
      { caption: "Approval gate: sending has a side effect, so the send waits for a person; after {{trace.count}} steps the success so far is {{n.trace.steps.8.success}}." },
    ],
  },
  check: [
    {
      q: "What separates an agent from a plain language model answering a prompt?",
      options: [
        "It is a larger model, so its single answer is more accurate.",
        "It follows a fixed list of steps that the designer wrote in advance.",
        "It runs a loop in which it chooses its next action and calls tools.",
        "It keeps every earlier answer, so a repeated question gets the same reply.",
      ],
      answer: 2,
      why: [
        "Not correct: size is not the difference. A larger model still answers once; the gain of an agent comes from the loop, the tools and the control around it.",
        "Not correct: that describes a workflow, where the designer picks the steps. An agent chooses its next action at run time.",
        "Correct: it decides, uses a tool, observes the result, updates its state and checks whether to stop. The loop and the control around it make the agent, not a smarter model.",
        "Not correct: keeping earlier answers is memory, which a chatbot can have too. It does not make the system choose its own actions.",
      ],
    },
    {
      q: "During one run the agent stores {{t.stateDays}}. How does that state differ from memory?",
      options: [
        "State is what is true in this run; memory persists across sessions.",
        "State persists across sessions; memory lasts only for the current run.",
        "They are one store, since both hold whatever the agent has already seen.",
        "State is fetched from outside documents, while memory is the model's weights.",
      ],
      answer: 0,
      why: [
        "Correct: {{t.stateDays}} is true only for this run and disappears when it ends. Memory keeps facts, such as a user's preference, for later sessions.",
        "Not correct: this swaps the two. State is the working record of one run; memory is what survives after it.",
        "Not correct: they have different lifetimes. Mixing them up leaks one run's details into another or loses facts that should last.",
        "Not correct: fetching outside documents on demand is retrieval, not state. The model's weights stay fixed during a run.",
      ],
    },
    {
      q: "Each step of an agent succeeds with probability {{input.p}}, and the steps are independent. A task takes {{input.steps}} steps. What is the chance that every step succeeds?",
      compute: true,
      options: [
        "Take away the failure chance once for each step",
        "Use the success chance of a single step",
        "Find the chance that at least one step fails",
        "Multiply the success chance by itself once for each step",
      ],
      answer: 3,
      why: [
        "Not correct: taking away the failure chance once per step gives {{f.alt.linear}}. Chances multiply across steps; they do not subtract.",
        "Not correct: {{f.alt.one}} is the chance for one step. The task needs all {{input.steps}} steps to succeed, so the single-step chance is multiplied by itself that many times.",
        "Not correct: {{f.alt.fail}} is the chance that at least one step fails, the opposite of what is asked. Taking it from one gives the answer.",
        "Correct: {{input.p}} multiplied by itself {{input.steps}} times is {{f.alt.all}}, the chance that every step succeeds.",
      ],
    },
    {
      q: "The agent has drafted \"{{t.message}}\" and is ready to send it. Which control fits that action?",
      options: [
        "Send it at once, since drafting and sending carry the same risk.",
        "Hold the send for human approval, because sending has a side effect.",
        "Skip the check, since every earlier step already succeeded here.",
        "Give broad permissions so the agent never needs to stop and ask.",
      ],
      answer: 1,
      why: [
        "Not correct: drafting only produces text, while a sent email cannot be taken back. The more consequential the action, the stronger the check.",
        "Correct: reading and computing can run with validation, and a draft is previewed, but sending, deleting or paying needs explicit approval first.",
        "Not correct: earlier success does not make this step safe. At {{n.p.lo}} per step the chance that all {{trace.steps.7.k}} steps before the send went well is only {{n.trace.steps.7.success}}.",
        "Not correct: broad permissions widen what a wrong step can do. Use least-privilege tools and put gates before actions with side effects.",
      ],
    },
    {
      q: "The final answer looks correct, but the agent called the wrong tool on the way. Why inspect the whole trace?",
      options: [
        "Failures often start in routing, tool choice or arguments, before the answer.",
        "The final answer is the only part that can be wrong, so the trace adds nothing.",
        "A correct-looking answer shows that every earlier step was right.",
        "The trace replaces the answer, so the answer itself need not be checked.",
      ],
      answer: 0,
      why: [
        "Correct: a run is a chain of steps and each can fail, so keep a trace and judge the process as well as the result.",
        "Not correct: errors in routing, tool choice, arguments or stopping can sit behind a good-looking answer, and only the trace shows them.",
        "Not correct: a right-looking answer can follow a wrong tool call by luck, and the next run may not be so lucky.",
        "Not correct: the trace and the answer are checked together. Neither stands in for the other.",
      ],
    },
  ],
  data: {
    reliability: { perStep: [0.95, 0.99], steps: [5, 10, 20] },
    loop: ["Goal", "Decide", "Use tool", "Observe", "Update", "Stop?"],
    task: { start: 5, days: 10 },
    // Illustrative: slider ranges, the Check compute input (not the worked 0.95) and the wording of the traced run.
    ranges: { p: { min: 0.8, max: 0.99, step: 0.01 }, steps: { min: 1, max: 20, step: 1 } },
    altCheck: { p: 0.9, steps: 4 },
    trace: {
      goal: "find the review policy and email the deadline",
      topic: "review policy",
      empty: "goal only",
      lookup: "retrieve_handbook",
      compute: "calculate_deadline",
      send: "send_email",
      message: "Reviews close on day",
      daysKey: "days_allowed",
      deadlineKey: "deadline",
      words: { lookup: "look up policy", compute: "compute deadline", send: "send email", hold: "send held" },
    },
    computed: {
      "reliability.5": "0.95 ** 5 = 0.7738",
      "reliability.10": "0.95 ** 10 = 0.5987",
      "reliability.20": "0.95 ** 20 = 0.3585",
      "reliability.99x10": "0.99 ** 10 = 0.9044",
    },
  },
};
