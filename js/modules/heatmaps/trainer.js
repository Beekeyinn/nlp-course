// 10-mark answer trainer for exam Q6 (theory). Marks 2 / 2 / 3 / 2 / 1; numbers from js/core via q6.js.
import { q6Answer } from "./q6.js";

export function buildTrainer(body, env) {
  const t = env.ctx.sections.answerTrainer(body, { ...q6Answer(), minutes: 18 });
  env.track(() => t.destroy());
}
