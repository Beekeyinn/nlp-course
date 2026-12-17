// 5.3.1 Instruction tuning. Plain data, no DOM. Numbers: js/core/foundation.js maskedNll, nll.
const T = String.raw;

export const subject = {
  id: "u5-3-1",
  title: "Instruction tuning",
  theory: [
    {
      label: "Base models continue, they do not obey",
      points: [
        "A base model trained only to predict the next word continues the text it is given.",
        "Asked to write a poem about rain, it may reply with another instruction, because a likely continuation often looks like more text of the same kind.",
        "Instruction tuning teaches it to treat the prompt as a request.",
      ],
      pitfalls: [
        { lead: "Instruction tuning is not pretraining.", text: "It uses far less data and starts from a pretrained checkpoint. It mostly changes how the model responds; most of what it knows comes from pretraining." },
      ],
      figure: "Two chat bubbles for the same prompt: a base model's reply continues the prompt with another question; the tuned model's reply is a poem.",
    },
    {
      label: "The data: instruction and response pairs",
      points: [
        "Each training example is an instruction, an optional input and a good response.",
        "Example: instruction “Summarise in one sentence”, input “a short paragraph”, response “one sentence”.",
        "Collections cover many task types, so the model learns the pattern of following a request, not one task.",
      ],
      pitfalls: [
        { lead: "It is supervised, not self-supervised.", text: "Each example has a human-written or curated response. Say supervised fine-tuning on instruction and response pairs." },
        { lead: "Bad or narrow data harms.", text: "Wrong, rude or one-task examples teach the model those habits. Quality and variety of examples often matter more than raw count." },
      ],
      figure: "Three example cards from different tasks (summarise, translate, classify) each split into three labelled fields: instruction, input, response.",
    },
    {
      label: "Training: the same loss, new data",
      points: [
        "Instruction tuning is supervised fine-tuning with the usual next-token loss.",
        "A common choice is to compute the loss only on the response tokens.",
        "So the model learns what to answer, not to repeat the instruction.",
        "The weights change; the architecture does not.",
      ],
      formula: T`c_t=-\ln p_t
n=\sum_{t=1}^{T}m_t
\mathcal{L}=\dfrac{\sum_{t=1}^{T}m_t\,c_t}{n}
\mathcal{L}_{\mathrm{all} }=\dfrac1T\sum_{t=1}^{T}c_t`,
      inWords: "add up the losses of the tokens the mask keeps and divide by how many were kept; keeping every token divides by T.",
      symbols: [
        { sym: "$c_t$", means: "loss of token t, minus the log of the probability it got" },
        { sym: "$p_t$", means: "probability the model gave token t, given the tokens before it" },
        { sym: "$m_t$", means: "mask: 1 if token t is in the loss, 0 if it is left out" },
        { sym: "$t$", means: "position of a token in the pair" },
        { sym: "$T$", means: "number of tokens in the pair, role tokens included" },
        { sym: "$\\mathcal{L}$", means: "mean loss over the tokens the mask keeps" },
        { sym: "$n$", means: "number of tokens kept, the sum of the mask" },
        { sym: "$\\mathcal{L}_{\\mathrm{all} }$", means: "mean loss when every token counts" },
        { sym: "$\\ln$", means: "natural logarithm" },
      ],
      figure: "Token strip: instruction tokens greyed out, response tokens coloured, loss bars drawn only above the coloured ones.",
    },
    {
      label: "What generalises",
      points: [
        "Models tuned on many tasks often follow instructions they never saw, as reported for the FLAN line of work (Wei et al. 2022).",
        "The model is not learning each task from scratch.",
        "It learns to read a request and call on skills it already has from pretraining.",
      ],
      figure: "Seen task cards on the left feeding the model; on the right a new unseen task card that the model also handles, arrow labelled generalises.",
    },
    {
      label: "Chat format",
      points: [
        "Chat models add roles such as system, user and assistant, each marked by special tokens.",
        "Tuning on conversations in this format lets the model keep a persona, follow a system rule and answer in turn.",
        "The same template must be used at inference.",
      ],
      figure: "Conversation rendered as three coloured role blocks with special-token chips between them.",
    },
    {
      label: "What it does not do",
      points: [
        "Instruction tuning mostly teaches behaviour and format; knowledge comes from pretraining.",
        "It does not make the model more truthful by itself; a tuned model can still hallucinate.",
        "It is far cheaper than pretraining, and often done with LoRA.",
      ],
      pitfalls: [
        { lead: "Tuned does not mean truthful or safe.", text: "A model that follows instructions can follow harmful ones and can still hallucinate. Alignment, the next topic, and retrieval, covered in Unit 6, address those." },
      ],
      figure: "Two meters, behaviour and knowledge: the first rises with tuning, the second barely moves.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u5-3-1.js.
  intuition: {
    text: T`Instruction tuning uses the usual next-token loss, but a common choice is to average it over the response tokens only. The instruction tokens still go in as context; their losses are left out. In this toy pair the {{nResp}} response tokens give a mean loss of {{f.meanResp}}; scoring all {{nAll}} tokens gives {{f.meanAll}} instead. Tick and untick tokens to watch the mean change. The probabilities are illustrative.`,
    figure: "Two groups of checkbox chips, instruction tokens and response tokens. Each chip prints the token, its toy probability and its loss. Two buttons set the usual choice (response only) or all tokens. Below, the number of tokens in the loss, the sum of their losses and the mean are printed, with a plain message when no token is ticked.",
  },
  workItOut: {
    kind: "calc",
    question: T`A chat template gives {{nAll}} tokens, the first {{nPrompt}} on the instruction side. Toy probabilities: instruction side {{s.promptProbs}}; response side {{s.respProbs}}. Put only the response tokens in the loss: find $-\ln p$ of each, then their mean, to four decimals. Trap: divide by the tokens kept, not by {{nAll}}.`,
    steps: [
      {
        label: "Write the pair with role tokens",
        calc: T`instruction: {{s.instruction}}
response: {{s.response}}
tokens ({{nAll}}): {{s.template}}`,
        why: "The chat template wraps the pair in role tokens, so the model sees where the request ends and the answer begins. These role tokens are toy markers, not the tokens of any real model.",
      },
      {
        label: "Give each token its probability",
        calc: T`instruction side: {{s.promptProbs}}
response side: {{s.respProbs}}`,
        why: "Each number is the toy model's probability for that token, given the tokens before it. The numbers are illustrative.",
      },
      {
        label: "Mark the tokens that are in the loss",
        formula: T`n=\sum_{t=1}^{T}m_t`,
        inWords: "add the mask entries: the total is the number of tokens whose loss is kept.",
        calc: T`mask $m_t$: {{s.maskPairs}}
$n$ = {{s.maskSum}} = {{nResp}}
tokens in the loss = {{nResp}} of {{nAll}}`,
        why: "A 1 means the token's loss is counted and a 0 means it is left out. Giving the instruction side 0 and the response side 1 is a common choice, not the only one.",
      },
      {
        label: "Loss of each response token",
        formula: T`c_t=-\ln p_t`,
        inWords: "the loss of a token is minus the natural log of the probability it got.",
        calc: T`{{resp.0.word}}: $-\ln$ {{f.resp.0.p}} = {{f.resp.0.loss}}
{{resp.1.word}}: $-\ln$ {{f.resp.1.p}} = {{f.resp.1.loss}}
{{resp.2.word}}: $-\ln$ {{f.resp.2.p}} = {{f.resp.2.loss}}
{{resp.3.word}}: $-\ln$ {{f.resp.3.p}} = {{f.resp.3.loss}}`,
        why: "A token that got a small probability costs more. The instruction tokens are not scored, so their losses do not appear here.",
      },
      {
        label: "Average over the tokens in the loss",
        formula: T`\mathcal{L}=\dfrac{\sum_{t=1}^{T}m_t\,c_t}{n}`,
        inWords: "add the losses of the kept tokens, since the mask zeroes the rest, and divide by n.",
        calc: T`sum = {{f.sumResp}}
mean = {{f.sumResp}} / {{nResp}} = {{f.meanResp}}`,
        why: "The sum and the divisor both count only the response tokens, so the instruction tokens add nothing to either. The four printed losses add to {{f.sumRespHand}}, the same as the exact sum.",
      },
      {
        ask: T`Now score all {{nAll}} tokens, instruction side included, and compare this mean with the response-only mean.`,
        label: "Compare with scoring every token",
        formula: T`\mathcal{L}_{\mathrm{all} }=\dfrac1T\sum_{t=1}^{T}c_t`,
        inWords: "give every token a 1: add all the losses and divide by the number of tokens.",
        calc: T`instruction side losses: {{s.promptLosses}}
instruction sum = {{f.sumPrompt}}
all {{nAll}} tokens: sum = {{f.sumAll}}
mean = {{f.sumAll}} / {{nAll}} = {{f.meanAll}}
response only: mean = {{f.meanResp}}`,
        why: "Scoring the instruction side adds its {{f.sumPrompt}} to the sum and {{nPrompt}} to the divisor, so the mean moves from {{f.meanResp}} to {{f.meanAll}}. The five printed instruction losses add to {{f.sumPromptHand}}, one digit off the exact {{f.sumPrompt}}. Adding all {{nAll}} printed losses by hand gives {{f.sumAllHand}}, also one digit off the exact {{f.sumAll}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Take one training pair: the instruction {{s.instruction}} and the response {{s.response}}." },
      { caption: "The chat template adds role tokens, giving {{nAll}} tokens: {{s.template}}." },
      { caption: "The loss mask gives each instruction-side token a 0 and each response-side token a 1: {{s.maskRow}}." },
      { caption: "Each token with a 1 gets minus ln p; the {{nResp}} response losses sum to {{f.sumResp}} and average to {{f.meanResp}}." },
      { caption: "The mean loss {{f.meanResp}} drives the weight update, and the next training pair is scored the same way." },
    ],
  },
  check: [
    {
      q: "In instruction tuning, the loss is commonly computed on which tokens?",
      options: [
        "Only the instruction tokens, so the model learns to read requests",
        "Only the [MASK] tokens, as in the BERT pretraining objective",
        "Only the response tokens, the part the model should write",
        "No tokens, because the weights stay fixed during tuning",
      ],
      answer: 2,
      why: [
        "Not correct: the instruction is the request. Scoring only it would train the model to write requests, not answers, so it is the part usually left out.",
        "Not correct: [MASK] tokens belong to BERT's masked objective. Instruction tuning keeps the next-token loss, so there are no [MASK] tokens to score.",
        "Correct: scoring the response teaches what to answer, not to repeat the instruction. In the toy pair, {{nResp}} of {{nAll}} tokens carry a 1 in the mask.",
        "Not correct: tuning does change the weights, all of them or only adapter weights with LoRA, and that update needs a loss computed on some tokens.",
      ],
    },
    {
      q: "A base model, straight after pretraining, is asked to write a poem about rain. What does instruction tuning mostly change?",
      options: [
        "How it responds, so the prompt is treated as a request",
        "The architecture, which gains layers that read requests",
        "Most of what it knows, relearned from the tuning examples",
        "The loss, which becomes a reward score instead of next-token loss",
      ],
      answer: 0,
      why: [
        "Correct: tuning on instruction and response pairs mostly changes behaviour and format. Most of the knowledge comes from pretraining.",
        "Not correct: the architecture stays the same and only the weights change.",
        "Not correct: the tuning set is far smaller than the pretraining text, so it mostly changes how the model answers, not what it knows.",
        "Not correct: instruction tuning keeps the next-token loss. A reward score belongs to RLHF, an alignment step that comes later.",
      ],
    },
    {
      q: "Which of these is a training example for instruction tuning?",
      options: [
        "A long article taken whole, scored on every token",
        "A prompt with two answers and a note on which is better",
        "A sentence with one word hidden, scored on that word",
        "An instruction, an optional input and a good response",
      ],
      answer: 3,
      why: [
        "Not correct: whole articles with a loss on every token are pretraining data. They hold no request and no response.",
        "Not correct: two answers and a note on which is better are preference data, which a reward model learns from in alignment, not instruction tuning.",
        "Not correct: hiding one word and scoring it is masked modelling, the BERT objective.",
        "Correct: each example is supervised, a request with a curated response, such as the toy pair {{s.instruction}} and {{s.response}}.",
      ],
    },
    {
      q: T`The response tokens have probabilities {{input.responseProbs.0}}, {{input.responseProbs.1}} and {{input.responseProbs.2}}. Two instruction tokens, with probabilities {{input.promptProbs.0}} and {{input.promptProbs.1}}, are masked out. What is the mean loss that training uses?`,
      compute: true,
      options: [
        "The mean of the three response probabilities themselves",
        "The mean of minus ln p over the three response tokens",
        "The mean of minus ln p over all five tokens, masked ones included",
        "The sum of minus ln p over the three response tokens",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.meanP}} is the mean of the probabilities, ({{input.responseProbs.0}} + {{input.responseProbs.1}} + {{input.responseProbs.2}}) / {{alt.count}}. The loss averages minus ln p of each token, not the probabilities.",
        "Correct: the response losses are {{f.alt.l.0}}, {{f.alt.l.1}} and {{f.alt.l.2}}. They sum to {{f.alt.sumResp}}, and the mean over {{alt.count}} tokens is {{f.alt.mean}}.",
        "Not correct: {{f.alt.meanAll}} also averages the two masked instruction tokens, whose losses are {{f.alt.pl.0}} and {{f.alt.pl.1}}. Masked tokens leave both the sum and the count, so the divisor is {{alt.count}}, not {{alt.countAll}}.",
        "Not correct: {{f.alt.sumResp}} is the sum of the {{alt.count}} losses. The mean divides that sum by {{alt.count}}.",
      ],
    },
    {
      q: "An instruction-tuned model was tuned on many different tasks. What should you expect from it?",
      options: [
        "It checks answers against a source, so it rarely states false things",
        "It learned safety rules, so it usually refuses harmful requests",
        "It follows requests better, but it can still state false things",
        "It saw many tasks, so it mostly handles tasks from its examples",
      ],
      answer: 2,
      why: [
        "Not correct: instruction tuning has no step that checks answers against a source. Retrieval and tools do that, and a tuned model can still hallucinate, so false statements are not rare.",
        "Not correct: tuning adds no safety rules, and a model that follows instructions can follow harmful ones too. Making it safer is the job of alignment, which comes later.",
        "Correct: behaviour and format improve, but tuning alone does not make the model truthful or safe.",
        "Not correct: models tuned on many tasks have been reported to follow instructions for tasks they never saw, as in the FLAN line of work, so they do not stay with the tuning tasks.",
      ],
    },
  ],
  data: {
    pair: {
      instruction: "Summarise in one sentence.",
      input: "Students may request a review of an assessment decision within 10 working days of the result being released.",
      response: "A review can be requested within 10 working days of the result.",
    },
    // Toy inputs for app/src/subjects/u5-3-1.js: probability of each token given the tokens before it (illustrative, not model output). special = role tokens added by the chat template; they are not words.
    examples: {
      prompt: { tokens: ["<user>", "Name", "a", "fruit", "<assistant>"], probs: [0.45, 0.05, 0.35, 0.1, 0.15] },
      response: { tokens: ["A", "red", "apple", "<end>"], probs: [0.4, 0.2, 0.3, 0.5] },
      special: ["<user>", "<assistant>", "<end>"],
    },
    computed: {},
  },
};
