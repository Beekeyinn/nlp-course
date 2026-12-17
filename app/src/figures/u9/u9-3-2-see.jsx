import { useMemo } from "react";
import { StageFlow } from "../StageFlow.jsx";
import Rows from "./rows.jsx";
import "./u9-3-2-intuition.css";

const LAST = 8;

// Boxes of the loop. at = step where the box first acts (the gate waits for the last step).
const BOXES = [
  { id: "goal", label: "Goal", op: "take the goal", at: 0 },
  { id: "decide", label: "Decide", op: "pick the next action", at: 1 },
  { id: "tool", label: "Tool", op: "run the action", at: 2 },
  { id: "observe", label: "Observe", op: "update the state", at: 3 },
  { id: "gate", label: "Approval gate", op: "hold risky actions", at: LAST },
];

// Static wording on the arrows; the values ride in the boxes and the panel.
const EDGES = [
  { id: "e0", source: "goal", target: "decide", packet: "goal" },
  { id: "e1", source: "decide", target: "tool", packet: "action" },
  { id: "e2", source: "tool", target: "observe", packet: "result" },
  { id: "back", source: "observe", target: "decide", route: "loop", fromSide: "bottom", toSide: "bottom", packet: "state" },
  { id: "send", source: "decide", target: "gate", route: "skip", packet: "side effect" },
];

// Ids lit at each step: the box that acts and the arrow that brought it its input.
const ACTIVE = [["goal"], ["e0", "decide"], ["e1", "tool"], ["e2", "observe"], ["back", "decide"], ["e1", "tool"], ["e2", "observe"], ["back", "decide"], ["send", "gate"]];

// Dialog lines of one box up to step `at`: only what has happened, never a rule.
const dialog = (at, v) => {
  const { t, task, trace } = v;
  const by = {
    goal: [[0, `Goal: ${t.goal}`], [0, `Work submitted on day ${task.start}`]],
    decide: [[1, `1: ${t.lookup}`], [4, `2: ${t.call}`], [7, `3: ${t.send}`]],
    tool: [[2, `1: returns ${t.reply}`], [5, `2: returns day ${task.deadline}`]],
    observe: [[3, `1: ${t.stateDays}`], [6, `2: ${t.stateBoth}`]],
    gate: [[LAST, `Held: ${t.send}`], [LAST, `Steps so far: ${trace.count}`]],
  };
  return Object.fromEntries(Object.entries(by).map(([id, rows]) => {
    const seen = rows.filter(([from]) => from <= at).map(([, text]) => text);
    return [id, seen.length ? seen : ["Not reached yet."]];
  }));
};

/** See-it for 9.3.2: the deadline task through the agent loop, with the state and the running p^k of every step beneath the flow. */
export default function See932({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const now = v.trace.steps[at];
  const lines = useMemo(() => dialog(at, v), [at, v]);
  const stages = useMemo(
    () =>
      BOXES.map((b) => ({
        id: b.id,
        label: b.label,
        op: b.op,
        out: now.boxOut[b.id],
        at: b.at,
        title: b.label,
        lines: lines[b.id],
      })),
    [now, lines],
  );

  return (
    <div className="u932-see">
      <StageFlow stages={stages} edges={EDGES} step={at} values={values} active={ACTIVE} animate={animate} label="One agent run on the deadline task: goal, decide, tool, observe, then an approval gate" />
      <p className="u932-hint">The success rate of each step is illustrative.</p>
      {/* Sizer: every step's panel sits in one cell, so the height never changes. */}
      <div className="u932-panels">
        {v.trace.steps.map((s) => (
          <div key={s.k} className="u932-panel" data-on={s.k === at ? "" : undefined} aria-hidden={s.k === at ? undefined : "true"}>
            <Rows
              label={`Run after ${s.k} ${s.k === 1 ? "step" : "steps"}`}
              items={[
                { id: "This step", words: s.what },
                { id: "State", words: s.state },
                { id: "Success so far", words: `${s.power} = ${v.n.trace.steps[s.k].success}` },
              ]}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
