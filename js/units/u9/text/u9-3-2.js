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
  ],
  data: {
    reliability: { perStep: [0.95, 0.99], steps: [5, 10, 20] },
    loop: ["Goal", "Decide", "Use tool", "Observe", "Update", "Stop?"],
    task: { start: 5, days: 10 },
    computed: {
      "reliability.5": "0.95 ** 5 = 0.7738",
      "reliability.10": "0.95 ** 10 = 0.5987",
      "reliability.20": "0.95 ** 20 = 0.3585",
      "reliability.99x10": "0.99 ** 10 = 0.9044",
    },
  },
};
