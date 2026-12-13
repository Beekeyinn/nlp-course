// 9.3.x figures: multimodal tokens and experts, the agent loop and its reliability, assistants. Numbers from compute.js.
import { fmt } from "../../../ui/format.js";
import { s } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { activeFraction, deadline, patchCount, rate, stepSuccess } from "../compute.js";
import { subject as multi } from "../text/u9-3-1.js";
import { subject as agent } from "../text/u9-3-2.js";
import { subject as asst } from "../text/u9-3-3.js";
import { T } from "../../../ui/dom.js";
import { B, c, E, flowPart, M, pk } from "./flow.js";

const ids = (chips, p) => chips.map((x, i) => ({ ...x, id: `${p}${i}` }));
const bar = (label, v, max = 1, d = 2) => ({ label, value: v, max, text: fmt(v, d), fmt: (x) => fmt(x, d) });

// ---- 9.3.1 ----

export function multiFacts() {
  const { height, width, patch, images } = multi.data.patches;
  const { experts, topK } = multi.data.moe;
  const per = patchCount(height, width, patch);
  return { height, width, patch, side: height / patch, per, images, total: images * per, experts, topK, active: activeFraction(topK, experts) };
}

// grid of patches over the image; cells appear row by row
function gridEl(ctx, info, f) {
  const U = 12;
  const cells = [];
  for (let r = 0; r < f.side; r++) for (let q = 0; q < f.side; q++) cells.push(s("rect", { class: "u9-cell", x: q * U, y: r * U, width: U - 1, height: U - 1 }));
  const svg = s("svg", { viewBox: `0 0 ${f.side * U} ${f.side * U}`, class: "u1-svg u9-grid", role: "img", "aria-label": `A ${f.height} by ${f.width} image cut into a ${f.side} by ${f.side} grid of ${f.patch} by ${f.patch} patches: ${f.per} patches` }, ...cells);
  svg.style.setProperty("--w", f.side * U);
  info.later(() => cells.forEach((el, i) => ctx.motion.animate(el, [{ opacity: 0 }], { dur: 200, ease: "--ease-out", delay: ctx.motion.stagger(i, 900) })));
  return svg;
}

export function multiStates() {
  const f = multiFacts();
  return [
    {
      rows: [
        { label: "Inputs", chips: ids([c("Text"), c("Image"), c("Audio"), c("Video")], "i") },
        { label: "Each becomes tokens", chips: ids([c("Text tokens"), c("Image patch tokens"), c("Audio tokens"), c("Video tokens")], "t") },
        { label: "Then", chips: [c("One shared Transformer", "", "is-win")] },
      ],
    },
    {
      rows: [
        { label: `${f.height} × ${f.width} image, ${f.patch} × ${f.patch} patches`, el: (ctx, info) => gridEl(ctx, info, f) },
        { chips: [c(`${f.side} × ${f.side}`, "patches per side"), c(`${fmt(f.per, 0)}`, "patch tokens per image", "is-win"), c(`${fmt(f.total, 0)}`, `tokens for ${fmt(f.images, 0)} images`, "is-new")] },
      ],
    },
    {
      rows: [
        { label: "Token reaches the router", chips: [c("Router")] },
        { label: `Experts: top ${fmt(f.topK, 0)} of ${fmt(f.experts, 0)} run`, chips: Array.from({ length: f.experts }, (_, i) => ({ id: `x${i}`, t: `Expert ${i + 1}`, sub: i < f.topK ? "runs" : "idle", cls: i < f.topK ? "is-win" : "is-off" })) },
        { bars: [bar("Share of experts that run", f.active)] },
      ],
    },
    {
      rows: [{ label: "Typical pipeline", chips: ids([c("Curate data"), c("Tokenise"), c("Pretrain"), c("Adapt and align"), c("Evaluate and deploy")], "p") }, { label: "Hanging off the last two", chips: [c("Safety testing", "", "is-new")] }],
    },
    {
      rows: [
        { label: "Visual hallucination", chips: [c("Image"), c("Caption names an object that is not there", "", "is-miss")] },
        { label: "Fake media", chips: [c("Real clip"), c("Synthetic clip", "provenance label attached", "is-new")] },
      ],
    },
  ];
}

export const multiFigure = rowsFigure(() => multiStates());

// ---- 9.3.2 ----

export function agentFacts() {
  const { perStep, steps } = agent.data.reliability;
  return { p: perStep, steps, loop: agent.data.loop, at: (p, n) => stepSuccess(p, n) };
}

export function agentStates() {
  const f = agentFacts();
  const [lo, hi] = f.p;
  return [
    { rows: [{ label: "Four setups, in order", chips: ids([c("LLM"), c("Chatbot"), c("Workflow"), c("Agent", "", "is-win")], "l") }] },
    {
      rows: [
        { label: "The loop", chips: ids(f.loop.map((t, i) => c(t, "", i === f.loop.length - 1 ? "is-new" : "is-on")), "o") },
        { label: "Find the review policy", chips: ids([c("Retrieve the handbook"), c("Observe", "10 days"), c("Calculate the deadline"), c("Draft an email"), c("Ask approval", "before sending", "is-win")], "w") },
      ],
    },
    {
      rows: [
        { label: "Around the model", chips: ids(["Instructions", "Tools", "State", "Memory", "Orchestration", "Guardrails", "Observability"].map((t) => c(t)), "k") },
        { label: "Context comes from", chips: [c("State", "days_allowed = 10"), c("Memory", "reply in English"), c("RAG", "handbook passage"), c("One context box", "", "is-win")] },
      ],
    },
    {
      rows: [{ label: "One tool call", chips: ids([c("User goal"), c("Model proposes", "calculate_deadline(date, 10)"), c("Runtime runs the function", "", "is-new"), c("Observation returned"), c("Model answers or picks the next tool", "", "is-win")], "c") }],
    },
    {
      rows: [
        { label: "Actions in this run", chips: ids([c("Read the handbook", "ran"), c("Compute the deadline", "ran"), c("Draft the email", "previewed", "is-new"), c("Send the email", "held for approval", "is-miss")], "a") },
        { label: "Rails beside it", chips: [c("Permissions"), c("Turn and cost budget"), c("Stop conditions")] },
      ],
    },
    {
      rows: [
        { label: `Success of all steps at ${fmt(lo, 2)} per step`, bars: f.steps.map((n) => bar(`${fmt(n, 0)} steps`, f.at(lo, n), 1, 4)) },
        { label: `At ${fmt(hi, 2)} per step`, bars: [bar("10 steps", f.at(hi, 10), 1, 4)] },
      ],
    },
    {
      rows: [
        { label: "Trace of one run", chips: ids([c("Route", "correct", "is-win"), c("Choose tool", "correct", "is-win"), c("Arguments", "wrong date", "is-miss"), c("Final answer", "looks fine", "is-on")], "r") },
        { label: "Judge each step on", chips: [c("Task success"), c("Grounding"), c("Tool choice"), c("Argument validity"), c("Efficiency"), c("Safety")] },
      ],
    },
  ];
}

export const agentFigure = rowsFigure(() => agentStates());

// ---- 9.3.3 ----

export function asstFacts() {
  const { helpful, total } = asst.data.ratings;
  return { helpful, total, rate: rate(helpful, total) };
}

export function asstStates() {
  const f = asstFacts();
  return [
    { rows: [{ label: "What sits behind the chat window", chips: ids([c("Model"), c("Instructions"), c("Retrieval"), c("Tools"), c("Memory")], "m") }] },
    { rows: [{ label: "Same request: book the meeting", chips: ids([c("Chatbot", "suggests times"), c("Assistant", "drafts the invite, waits for you"), c("Agent", "books it and tells you", "is-new")], "s") }] },
    { rows: [{ label: "Reply to: summarise this contract", chips: ids([c("Summary given", "helpful", "is-win"), c("Clause 4 flagged as unclear", "honest", "is-win"), c("Names left out", "harmless", "is-win")], "h") }] },
    { rows: [{ label: "Summarise an internal memo", chips: ids([c("Memo is internal"), c("Public tool", "not used", "is-miss"), c("Approved platform", "used", "is-win")], "d") }] },
    {
      rows: [
        { label: "What to measure", chips: ids([c("Task success"), c("Correctness against sources"), c("Refusal when it should refuse"), c("User rating")], "q") },
        { bars: [bar(`Helpful answers: ${fmt(f.helpful, 0)} of ${fmt(f.total, 0)}`, f.rate)] },
      ],
    },
  ];
}

export const asstFigure = rowsFigure(() => asstStates());

// ---- data flow of 9.3.2: one agent run, goal to approval gate, state and action packets ----

const AGENT_LABELS = ["Goal", "Decide: look up the policy", "Run the tool", "Observe and update state", "Decide: compute the deadline", "Run the tool", "Observe and update state", "Decide: send the email", "Approval gate"];

export function agentDef(state) {
  const { start, days } = state;
  const dl = deadline(start, days);
  const goal = "find the review policy and email the deadline";
  const call2 = `calculate_deadline(${start}, ${days})`;
  const boxes = [
    B("goal", "Goal", 0, 0, M(T`S_0=\{\text{goal}\}`, "the state starts with the goal and nothing else.", { goal, "work submitted on day": String(start) })),
    B("decide", "Decide", 1, 0, M(T`a_t=\text{model}(\text{goal},\,S_t)`, "the model reads the goal and the state and names the next action.", { "1st action": 'retrieve_handbook("review policy")', "2nd action": call2, "3rd action": `send_email("Reviews close on day ${dl}")` })),
    B("tool", "Tool", 2, 0, M(T`o_t=\text{tool}(a_t)`, "the runtime runs the named function with the given arguments.", { "retrieve_handbook": `"${days} days allowed"`, [call2]: `day ${dl}` })),
    B("observe", "Observe, update state", 2, 1, M(T`S_{t+1}=S_t\cup\{o_t\}`, "add the result to the state, then decide whether the goal is met.", { "state after 1st result": `{ days_allowed: ${days} }`, "state after 2nd result": `{ days_allowed: ${days}, deadline: day ${dl} }` })),
    B("gate", "Approval gate", 1, 1, M(T`\text{side effect}\ \Rightarrow\ \text{wait for approval}`, "the send is held until a person approves it.", { "held action": `send_email("Reviews close on day ${dl}")` })),
  ];
  const edges = [E("goal", "decide", "text"), E("decide", "tool", "tool + args"), E("tool", "observe", "text"), E("observe", "decide", "state"), E("decide", "gate", "side effect")];
  const steps = [
    { caption: `The goal enters the loop: ${goal}, for work submitted on day ${start}.`, body: `The user asks the agent to ${goal}; the work was submitted on day ${start}.`, active: ["goal"], packets: [pk("goal>decide", "goal")], values: { goal, state: "{ }" } },
    { caption: 'With an empty state the model picks retrieve_handbook("review policy").', body: 'The model reads the goal and picks retrieve_handbook("review policy").', active: ["decide"], packets: [pk("decide>tool", "action")], values: { action: 'retrieve_handbook("review policy")', state: "{ }" } },
    { caption: `The runtime runs retrieve_handbook and gets back "${days} days allowed".`, body: `The runtime runs the function and returns "${days} days allowed".`, active: ["tool"], packets: [pk("tool>observe", "result")], values: { result: `"${days} days allowed"` } },
    { caption: `The result joins the state: days_allowed = ${days}. The goal is not met, so the loop repeats.`, body: `Store days_allowed = ${days} in the state; the goal is not met, so decide again.`, active: ["observe"], packets: [pk("observe>decide", "state", "1 field")], values: { state: `{ days_allowed: ${days} }` } },
    { caption: `With days_allowed = ${days} in the state, the model picks ${call2}.`, body: `Use the state to pick ${call2}.`, active: ["decide"], packets: [pk("decide>tool", "action")], values: { action: call2, state: `{ days_allowed: ${days} }` } },
    { caption: `The runtime runs ${call2}: ${start} + ${days} = day ${dl}.`, body: `Add the days to the start: ${start} + ${days} = day ${dl}.`, active: ["tool"], packets: [pk("tool>observe", "result", `"day ${dl}"`)], values: { result: `day ${dl}` } },
    { caption: `The state now holds days_allowed = ${days} and deadline = day ${dl}.`, body: `Store deadline = day ${dl} next to days_allowed = ${days}.`, active: ["observe"], packets: [pk("observe>decide", "state", "2 fields")], values: { state: `{ days_allowed: ${days}, deadline: day ${dl} }` } },
    { caption: `The model drafts "Reviews close on day ${dl}" and proposes send_email.`, body: `Draft "Reviews close on day ${dl}" and propose sending it.`, active: ["decide"], packets: [pk("decide>gate", "send_email", "side effect")], values: { draft: `Reviews close on day ${dl}`, action: "send_email" } },
    { caption: "The send waits at the gate: a person approves it, then it goes out. Until then nothing leaves.", body: "Hold the send until a person approves it.", active: ["gate"], packets: [], values: { "held action": `send_email("Reviews close on day ${dl}")`, approved: "no" } },
  ].map((st, i) => ({ ...st, label: AGENT_LABELS[i] }));
  return { boxes, edges, steps };
}

/** Data-flow part of 9.3.2: the review-policy task with a typed start day and allowed days. */
export const agentFlowPart = () =>
  flowPart({
    init: { ...agent.data.task },
    fields: [
      { key: "start", label: "Work submitted on day", min: 1, max: 20, integer: true },
      { key: "days", label: "Review window, days", min: 1, max: 30, integer: true },
    ],
    def: agentDef,
  });
