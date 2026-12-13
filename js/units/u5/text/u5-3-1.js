// 5.3.1 Instruction tuning. Plain data, no DOM. Theory and pitfalls only.
export const subject = {
  id: "u5-3-1",
  title: "Instruction tuning",
  theory: [
    {
      label: "Base models continue, they do not obey",
      points: [
        "A base model trained only to predict the next word continues the text it is given.",
        "Asked to write a poem about rain, it may reply with another instruction, because lists of instructions look natural in web text.",
        "Instruction tuning teaches it to treat the prompt as a request.",
      ],
      pitfalls: [
        { lead: "Instruction tuning is not pretraining.", text: "It uses far less data and starts from a pretrained checkpoint. It changes how the model responds, not most of what it knows." },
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
        { lead: "Bad or narrow data harms.", text: "Wrong, rude or one-task examples teach the model those habits. Quality and variety of examples matter more than raw count." },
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
      figure: "Token strip: instruction tokens greyed out, response tokens coloured, loss bars drawn only above the coloured ones.",
    },
    {
      label: "What generalises",
      points: [
        "Models tuned on many tasks follow instructions they never saw, a result shown by the FLAN line of work.",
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
        { lead: "Tuned does not mean truthful or safe.", text: "A model that follows instructions can follow harmful ones and can still hallucinate. Alignment and retrieval address those, as the next topics show." },
      ],
      figure: "Two meters, behaviour and knowledge: the first rises with tuning, the second barely moves.",
    },
  ],
  data: {
    pair: {
      instruction: "Summarise in one sentence.",
      input: "Students may request a review of an assessment decision within 10 working days of the result being released.",
      response: "A review can be requested within 10 working days of the result.",
    },
    computed: {},
  },
};
