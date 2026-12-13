// Topic 9.2 Check: safety, hallucination and environment. Numbers hand-checked.
export const check = {
  topic: "9.2",
  questions: [
    {
      q: "A summary has 8 factual claims and 7 are supported by the source. What are its faithfulness and hallucination rate?",
      options: [
        "0.875 and 0.125",
        "0.875 and 0.875",
        "0.125 and 0.875",
        "0.700 and 0.300",
      ],
      answer: 0,
      why: "Faithfulness = 7/8 = 0.875 and hallucination rate = 1 - 0.875 = 0.125.",
    },
    {
      q: "An article says an event happened in 1958 and the summary says 1985. What type of hallucination is this?",
      options: [
        "Extrinsic, because it adds new content.",
        "Neither, because dates are not claims.",
        "Intrinsic, because it contradicts the source.",
        "Not a hallucination, because it is fluent.",
      ],
      answer: 2,
      why: "An intrinsic hallucination contradicts the source. An extrinsic one adds content that the source neither supports nor contradicts.",
    },
    {
      q: "A RAG system retrieves a correct passage 0.80 of the time and, given a correct passage, stays faithful 0.90 of the time. Assuming independence, how often is the answer correct and faithful?",
      options: [
        "0.85",
        "0.72",
        "0.90",
        "1.00",
      ],
      answer: 1,
      why: "The stage reliabilities multiply: 0.80 × 0.90 = 0.72. Poor retrieval limits the whole chain.",
    },
    {
      q: "Fine-tuning uses 8 GPUs at 500 W for 24 hours with PUE 1.5. How much energy is that?",
      options: [
        "96 kWh",
        "180 kWh",
        "288 kWh",
        "144 kWh",
      ],
      answer: 3,
      why: "E = 8 × 0.5 kW × 24 h × 1.5 = 144 kWh. The 96 kWh figure leaves out PUE.",
    },
    {
      q: "A model has 1 billion parameters and is trained on 20 billion tokens. By the 6ND rule, about how many FLOPs does training need?",
      options: [
        "$1.2 \\times 10^{20}$",
        "$2.0 \\times 10^{19}$",
        "$1.2 \\times 10^{19}$",
        "$6.0 \\times 10^{20}$",
      ],
      answer: 0,
      why: "$C = 6 \\times 10^{9} \\times 2 \\times 10^{10} = 1.2 \\times 10^{20}$ FLOPs.",
    },
    {
      q: "Which statement about retrieval-augmented generation is correct?",
      options: [
        "It guarantees that every answer is true.",
        "It reduces unsupported answers by grounding in retrieved text, but cannot guarantee truth if retrieval returns poor or incorrect sources.",
        "It removes the need for human review.",
        "It only helps with image generation.",
      ],
      answer: 1,
      why: "Grounding reduces one failure mode. The answer is only as reliable as the retrieved sources and the model's faithfulness to them.",
    },
  ],
};
