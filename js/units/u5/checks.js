// Check questions for Unit 5: text-file choices -> ctx.check specs; the computed-numeric ones become live checkers (answers from js/core).
import { visiblePairs } from "../../core/attention.js";
import { klObjective, nll, preferenceProb } from "../../core/foundation.js";
import { MODEL_PRESETS, loraParams, modelParams, rmsNorm } from "../../core/lm.js";
import { subject as bert } from "./text/u5-2-1.js";
import { n } from "./kit.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });

// topic -> { question index: () => checker spec }. Each replaces a multiple-choice item whose answer is a computed number.
const LIVE = {
  "5.1": {
    1: () => ({
      type: "checker",
      label: "A 6-word sentence is processed with a causal mask. How many position pairs can read each other? (1 number; full attention gives 36)",
      expected: visiblePairs(6, "causal"),
      steps: [`Full attention: 6 × 6 = ${n(visiblePairs(6, "full"))}.`, "A causal mask keeps the lower triangle: n(n+1)/2 = 6 × 7 / 2."],
    }),
    2: () => ({
      type: "checker",
      label: "In a toy model the true hidden word gets probability 0.25. What is the loss −ln p? (1 number)",
      expected: nll(0.25),
      steps: ["Loss = −ln p, the negative log of the true word's probability.", "−ln 0.25 = ln 4. A smaller probability gives a larger loss."],
    }),
    3: () => ({
      type: "checker",
      label: "LoRA with r = 4 is added to one 1024 × 1024 matrix. How many numbers does it train? (1 number)",
      expected: loraParams(1024, 1024, 4),
      steps: ["B is d × r and A is r × k.", `d·r + r·k = 1024·4 + 4·1024 = ${n(loraParams(1024, 1024, 4))}.`],
    }),
  },
  "5.2": {
    0: () => ({
      type: "checker",
      label: `BERT-base has width ${n(bert.data.base.dModel)} and ${n(bert.data.base.heads)} attention heads. What is the width of each head? (1 number)`,
      expected: bert.data.base.dModel / bert.data.base.heads,
      steps: ["The model width is split evenly across the heads.", `${n(bert.data.base.dModel)} / ${n(bert.data.base.heads)}.`],
    }),
    2: () => ({
      type: "checker",
      label: "A GPT-style model gives the true next word probability 0.04. What is the loss −ln p? (1 number)",
      expected: nll(0.04),
      steps: ["Loss = −ln p of the true word.", "After Generative AI can, analyze has probability 4%."],
    }),
    3: () => ({
      type: "checker",
      label: "RMSNorm is applied to x = [3, 4]. What does it return? (2 numbers)",
      expected: rmsNorm([3, 4]),
      steps: ["Root-mean-square: sqrt((9 + 16) / 2) = 3.5355.", "Divide each entry by it. LayerNorm would subtract the mean first and give [−1, 1]."],
    }),
    5: () => {
      const m = modelParams(MODEL_PRESETS.llama7b);
      return {
        type: "checker",
        label: "A LLaMA-style feed-forward block uses 3 matrices of size $d \\times d_{ff}$. For $d = 4096$ and $d_{ff} = 11008$, how many numbers is that per layer? (1 number)",
        expected: m.ff,
        steps: ["Three matrices: $3 \\times d \\times d_{ff}$.", `3 × 4096 × 11008 = ${n(m.ff)}. Attention adds $4 \\times 4096^{2}$ = ${n(m.attn)}.`],
      };
    },
  },
  "5.3": {
    1: () => ({
      type: "checker",
      label: "A reward model scores answer a at 2.0 and answer b at 0.5. Using the Bradley-Terry form σ of the score gap, what is P(a preferred)? (1 number)",
      expected: preferenceProb(2.0, 0.5),
      steps: ["The gap is 2.0 − 0.5 = 1.5.", "σ(1.5) = 1 / (1 + e to the power −1.5)."],
    }),
    2: () => ({
      type: "checker",
      label: "In RLHF, a response has reward 2.0, the KL penalty weight is β = 0.1 and the KL value is 3. What is the penalised objective? (1 number)",
      expected: klObjective({ reward: 2.0, beta: 0.1, kl: 3 }),
      steps: ["Objective = reward − β × KL.", "2.0 − 0.1 × 3."],
    }),
    3: () => ({
      type: "checker",
      label: "A mixture-of-experts layer has 8 experts and the router uses the top 2 for each token. What percentage of the expert weights runs per token? (1 number)",
      expected: (100 * 2) / 8,
      steps: ["2 of the 8 experts run.", "All eight still sit in memory: only compute drops."],
    }),
  },
};

/** Questions of a topic's Check: the text file's choices, with the computed-numeric ones swapped for live checkers. */
export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.() ?? choice(q));
