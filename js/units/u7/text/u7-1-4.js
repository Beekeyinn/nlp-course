// 7.1.4 Text summarization. Theory and pitfalls depth. Frequency-scoring numbers verified by hand script.
const T = String.raw;

export const subject = {
  id: "u7-1-4",
  title: "Text summarization",
  theory: [
    {
      label: "Short text, same meaning",
      points: [
        "Summarization shortens a document while keeping its main points.",
        "Extractive summaries select sentences from the original.",
        "Abstractive summaries write new sentences, as a person would.",
        "Extractive output is faithful to the text but may read badly; abstractive output reads well but can add facts.",
      ],
      figure: "A long document, with three highlighted sentences copied into a summary on the left and a rewritten summary on the right.",
    },
    {
      label: "Scoring sentences by word frequency",
      points: [
        "Count how often each content word occurs, ignoring stop words.",
        "Score a sentence by the average count of its content words and keep the top ones.",
        "In a 3-sentence text about Nepal the words nepal, many and mountains occur 2 times each and every other word 1.",
        "The sentence scores are 1.75, 1.4286 and 1.0.",
      ],
      formula: T`\text{score}(s)=\dfrac{1}{|C(s)|}\sum_{w\in C(s)}\text{count}(w)`,
      inWords: "a sentence scores the average frequency of its content words, so sentences about the most repeated words rank first.",
      figure: "Three sentences with each content word labelled by its count and a bar showing each sentence's average; the tallest bar is selected.",
      pitfalls: [
        { lead: "Stop words inflate scores.", text: "Counting the, is and of makes long sentences look important. Remove stop words first." },
        { lead: "Averaging favours short sentences.", text: "A very short sentence of frequent words can outscore a long informative one. Add a length cut-off or position cue." },
      ],
    },
    {
      label: "Abstractive models",
      points: [
        "An encoder-decoder or a large language model reads the document and generates a summary word by word, as in translation.",
        "It can compress and rephrase, but it may state something the document does not say.",
        "Instructing the model to use only the supplied text reduces, but does not remove, that risk.",
      ],
      figure: "The document entering an encoder, a decoder writing the summary, and a check beside it comparing each summary claim to the source.",
      pitfalls: [
        { lead: "Fluent is not faithful.", text: "An abstractive summary can sound perfect and still add a claim. Check it against the source (see hallucination in Unit 9)." },
      ],
    },
    {
      label: "Evaluating summaries",
      points: [
        "ROUGE compares the summary with human summaries by n-gram and subsequence overlap, with recall emphasised (Unit 8).",
        "It misses meaning and faithfulness.",
        "Also check that each statement is supported by the source, no key point is missing and the length target is met.",
      ],
      figure: "A summary and a reference with overlapping words highlighted for ROUGE, and a separate claim-by-claim support checklist.",
      pitfalls: [
        { lead: "High ROUGE is not high quality.", text: "ROUGE rewards matching words, not correctness. Pair it with a faithfulness check." },
      ],
    },
  ],
  data: {
    document: [
      "Nepal has many tall mountains.",
      "Many people in Nepal visit the mountains for trekking and climbing.",
      "Kathmandu is the capital.",
    ],
    stopWords: ["a", "an", "the", "is", "are", "was", "were", "has", "have", "for", "of", "in", "to", "and", "by", "it", "its", "with", "on", "as"],
    computed: {
      "counts": "content-word counts = { nepal: 2, many: 2, mountains: 2, tall: 1, people: 1, visit: 1, trekking: 1, climbing: 1, kathmandu: 1, capital: 1 }",
      "scores.s1": "(2 + 2 + 1 + 2) / 4 = 1.75",
      "scores.s2": "(2 + 1 + 2 + 1 + 2 + 1 + 1) / 7 = 1.4286",
      "scores.s3": "(1 + 1) / 2 = 1.0",
      "summary.top1": "sentence 1, score 1.75",
    },
  },
};
