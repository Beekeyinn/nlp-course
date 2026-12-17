import { StageFlow } from "../StageFlow.jsx";

// op = what the box does (until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  { id: "user", label: "User words", col: 0, row: 0, width: 190, height: 84, op: "one utterance", out: "{{dialog.utterance}}", lines: ["{{dialog.utterance}}"] },
  {
    id: "nlu",
    label: "NLU",
    col: 1,
    row: 0,
    width: 190, height: 84,
    op: "words to intent and slots",
    out: "{{dialog.intent}}",
    lines: ["intent = {{dialog.intent}}", "{{dialog.slots.0.name}} = {{dialog.slots.0.value}}", "{{dialog.slots.1.name}} = {{dialog.slots.1.value}}", "{{dialog.slots.2.name}} = {{dialog.slots.2.value}}"],
  },
  {
    id: "state",
    label: "State tracker",
    col: 2,
    row: 0,
    width: 190, height: 84,
    op: "keep the slots so far",
    out: "{{m.slotPairs}}",
    lines: ["Slots so far: {{m.slotPairs}}."],
  },
  { id: "policy", label: "Policy", col: 3, row: 0, width: 190, height: 84, op: "choose the next action", out: "{{dialog.action}}", lines: ["Next action: {{dialog.action}}."] },
  { id: "nlg", label: "NLG", col: 4, row: 0, width: 190, height: 84, op: "write the reply", out: "{{dialog.reply}}", lines: ["{{dialog.reply}}"] },
  {
    id: "score",
    label: "Evaluation",
    col: 2,
    row: 1,
    width: 190,
    op: "compare with the true slots",
    out: "slot {{n.slot}}, joint {{n.joint}}",
    lines: [
      "Right slots: {{correct.0}} + {{correct.1}} + {{correct.2}} + {{correct.3}} = {{right}} of {{cells}}.",
      "Slot accuracy = {{right}} / {{cells}} = {{n.slot}}.",
      "Turns with every slot right: {{full}} of {{turns}}.",
      "Joint goal accuracy = {{full}} / {{turns}} = {{n.joint}}.",
    ],
  },
];

// Packet on each arrow = the live value handed to the next box.
const EDGES = [
  { id: "e0", source: "user", target: "nlu", packet: "words" },
  { id: "e1", source: "nlu", target: "state", packet: "intent, {{slots}} slot values" },
  { id: "e2", source: "state", target: "policy", packet: "slots so far" },
  { id: "e3", source: "policy", target: "nlg", packet: "action" },
  { id: "e4", source: "state", target: "score", packet: "tracked slots, each of {{turns}} turns" },
];

// Box i and the arrow into it light at step i.
const ACTIVE = [["user"], ["e0", "nlu"], ["e1", "state"], ["e2", "policy"], ["e3", "nlg"], ["e4", "score"]];

/** See-it figure for 7.1.5: one utterance through the task-oriented pipeline, then the tracked slots scored over the turns. */
export default function See715({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} edges={EDGES} active={ACTIVE} step={step} values={values} animate={animate} wrap={false} label="A dialogue turn through the pipeline, then scored, six stages" />;
}
