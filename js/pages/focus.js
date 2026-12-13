// Exam focus pages (overview, one per focus topic, three papers): one module, the manifest entry's `view` picks the builder.
import { mountOverview } from "../units/focus/overview.js";
import { mountPaper } from "../units/focus/paper.js";
import { mountTopic } from "../units/focus/topic-page.js";
import { watchMath } from "../ui/mathtext.js";

export const css = true; // js/app.js loads css/pages/focus.css (the manifest entry names it)

const VIEWS = { overview: mountOverview, topic: mountTopic, paper: mountPaper };

export function mount(root, ctx) {
  const build = VIEWS[ctx.page?.view];
  if (!build) throw new Error(`focus: no builder for view "${ctx.page?.view}"`);
  root.classList.add("focus");
  watchMath(root); // $tex$ in question text and prompts
  return build(root, ctx);
}
