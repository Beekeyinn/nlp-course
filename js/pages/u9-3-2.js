// 9.3.2 Agentic AI: workflow against agent, the loop, components, tool calls, approval gates, compounding errors; the loop as a data flow.
import { fmt } from "../ui/format.js";
import { agentFacts, agentFigure, agentFlowPart } from "../units/u9/figures/future.js";
import { mountSubject, theoryPart } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-3-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = agentFacts();
  const [lo, hi] = f.p;
  const [, mid, long] = f.steps;
  const points = {
    5: () => [
      `If each step succeeds with probability ${fmt(lo, 2)} and the steps are independent, a ${fmt(mid, 0)}-step task succeeds with $${fmt(lo, 2)}^{${fmt(mid, 0)}} = ${fmt(f.at(lo, mid), 4)}$.`,
      `A ${fmt(long, 0)}-step task succeeds with $${fmt(lo, 2)}^{${fmt(long, 0)}} = ${fmt(f.at(lo, long), 4)}$; at ${fmt(hi, 2)} per step, ${fmt(mid, 0)} steps give $${fmt(hi, 2)}^{${fmt(mid, 0)}} = ${fmt(f.at(hi, mid), 4)}$.`,
      "Long chains need very reliable steps, checks between steps, or fewer steps.",
    ],
  };
  const pitfalls = { 5: { 0: () => `${fmt(lo, 2)} per step is only $${fmt(lo, 2)}^{${fmt(mid, 0)}} = ${fmt(f.at(lo, mid), 4)}$ over ${fmt(mid, 0)} steps. Test whole tasks, not single steps.` } };
  mountSubject(root, ctx, subject, "An agent is a model inside a loop that chooses its next action and uses tools. Give it least-privilege tools and approval gates, and expect small step errors to multiply.", [
    theoryPart(oldTheory(subject), agentFigure, { points, pitfalls }),
    agentFlowPart(),
  ]);
}
