// Topic 6.3 Check. answer = index into options.
export const check = {
  topic: "6.3",
  questions: [
    {
      q: "The handbook chunk says reviews may be requested within 10 working days, but the model answers 14 days. What kind of hallucination is this?",
      options: [
        "Extrinsic: it adds a claim the source does not mention.",
        "Intrinsic: it contradicts the source it was given.",
        "Not a hallucination, because the sentence is fluent.",
        "A retrieval failure only.",
      ],
      answer: 1,
      why: "An intrinsic hallucination contradicts the given source. An extrinsic one adds something the source neither supports nor contradicts.",
    },
    {
      q: "A three-sentence answer has support scores 1.0, 0.75 and 0 against the evidence, with a threshold of 0.6. What fraction of sentences is supported?",
      options: ["0.3333", "0.5000", "0.6667", "1.0000"],
      answer: 2,
      why: "Two of three sentences reach 0.6, so the fraction is 2/3 = 0.6667. The zero-score sentence is the unsupported claim.",
    },
    {
      q: "Why can a RAG system still hallucinate?",
      options: [
        "Because retrieval never changes the prompt.",
        "Because RAG retrains the model on wrong data.",
        "It cannot; RAG removes hallucination.",
        "Because retrieval can return a wrong or outdated chunk, or the model can add claims beyond the chunks.",
      ],
      answer: 3,
      why: "RAG reduces hallucination but is only as good as its retrieval and the generator's faithfulness; it cannot guarantee truth.",
    },
    {
      q: "Recall@5 is high but the answers are wrong. Where should you look first?",
      options: [
        "At prompt construction, context ordering, conflicting evidence and generation.",
        "At the chunk size only.",
        "At the vector index memory.",
        "Nowhere, since retrieval is already perfect.",
      ],
      answer: 0,
      why: "High recall means the evidence was retrieved, so inspect how the prompt is built and how the model uses it. Poor recall would point to retrieval.",
    },
    {
      q: "No retrieved chunk answers the question. What should a well-designed RAG assistant do?",
      options: [
        "Answer from its memory without saying so.",
        "Return the highest-scoring chunk as the answer.",
        "Say that the context is insufficient.",
        "Raise the temperature to get a fuller answer.",
      ],
      answer: 2,
      why: "Abstention is part of grounding: if no source supports the answer, the system should say so rather than guess.",
    },
    {
      q: "Lowering the temperature to 0 on a model that tends to give a wrong fact. What is the likely effect?",
      options: [
        "The wrong fact disappears.",
        "The model starts to cite sources.",
        "The model retrains on the correct fact.",
        "The wrong fact is repeated more consistently, because the most likely token is picked every time.",
      ],
      answer: 3,
      why: "Temperature changes how spread out the choice is, not what the model knows. A likely wrong answer becomes consistently wrong.",
    },
  ],
};
