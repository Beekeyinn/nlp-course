// 1.1.2 NLP pipeline. Folds sentence splitting, normalisation, stop words. Plain data, no DOM.
const T = String.raw;

export const subject = {
  id: "u1-1-2",
  title: "The NLP pipeline",
  theory: [
    {
      label: "A chain of steps",
      points: [
        "An NLP pipeline is a chain: raw text goes in, and each step's output feeds the next.",
        "Picture sorting post: split the pile, trim each address, label each item.",
        "Every step makes some mistakes and the next step inherits them.",
      ],
      formula: T`\text{text}\to\text{sentences}\to\text{tokens}\to\text{normalised tokens}\to\text{tags}\to\text{lemmas or stems}\to\text{task}`,
      inWords: "the output of each step is the input of the next, so an early error reaches every later step.",
      pitfalls: [
        {
          lead: "Errors travel.",
          text: "One wrong sentence split or token boundary changes every count after it. That is why each step is tested alone.",
        },
        {
          lead: "Order changes the result.",
          text: "Lower-casing before named entity recognition removes capitals such as Apple versus apple, which are strong clues. Stemming before tagging leaves non-words such as studi that a tagger cannot read.",
        },
      ],
      figure: "Row of six labelled boxes with the example sentence as a packet that moves through them, one step per beat.",
    },
    {
      label: "Split into sentences",
      points: [
        "Sentence splitting (also called sentence tokenization) cuts a text into sentences first.",
        "Splitting at every full stop is a start but fails.",
        "Dr. Rao paid 3.5 rupees contains dots that end nothing.",
        "Real splitters use rules or a trained model.",
      ],
      figure: "Paragraph with every dot highlighted; dots after Dr. and inside 3.5 turn grey, the final dot stays as the true boundary.",
    },
    {
      label: "Cut into tokens",
      points: [
        "Tokenization cuts each sentence into tokens.",
        "The cats were running faster than the other animals. gives 9 words and a full stop, so 10 tokens if the dot counts.",
        "This is the practice sentence used throughout the unit.",
        "The next subject covers tokenization in detail.",
      ],
      figure: "Practice sentence breaks into 10 boxes; the final dot box is outlined and labelled optional.",
    },
    {
      label: "Normalise",
      points: [
        "Normalisation makes forms comparable.",
        "Lower-casing turns The into the, and punctuation and special characters are often dropped.",
        "Lowercasing and punctuation removal are optional, so choose them by task.",
        "Lower-casing also merges US with us.",
      ],
      figure: "Tokens re-draw in lower case, the dot box disappears, 9 tokens remain; US and us side by side merge into one box with a warning.",
    },
    {
      label: "Remove stop words",
      points: [
        "Stop words are very common function words such as the, were, than and other.",
        "Removing them shrinks the text: the example keeps cats, running, faster and animals, 4 of 9 words.",
        "Common lists also contain not.",
      ],
      pitfalls: [
        {
          lead: "Stop-word lists are not neutral.",
          text: "Lists often hold not and no. Drop them and The movie is not good reads as positive. Check the list before you apply it.",
        },
        {
          lead: "Optional means optional.",
          text: "Lowercasing, punctuation removal and stop-word removal are all optional. In an exam, say which steps you chose and why.",
        },
      ],
      figure: "Nine tokens; the four stop words fade out leaving cats, running, faster, animals. A second row shows movie good after not is dropped.",
    },
    {
      label: "Reduce to a base form",
      points: [
        "Stemming cuts endings by rule: cats becomes cat, running becomes run and animals becomes anim.",
        "Lemmatization looks each word up and returns a real word, such as animal.",
        "A lemmatizer needs the part of speech, so a tagger often runs first.",
        "Details are in 1.2.3.",
      ],
      figure: "Four surviving tokens each split into two outputs: stem on top (cat, run, faster, anim), lemma below (cat, run, fast, animal).",
    },
    {
      label: "Tag and build on top",
      points: [
        "Part-of-speech tagging labels each word.",
        "Later tasks sit on those tags: named entity recognition, parsing and word sense disambiguation.",
        "Stemming needs no tags, but lemmatization does, so tagging usually comes before it.",
        "Errors in tags flow into everything above.",
      ],
      figure: "Tag chips appear above each token; arrows from the tag row lead up to three boxes labelled NER, parsing, WSD.",
    },
    {
      label: "Choose steps by task",
      points: [
        "No single pipeline fits every task.",
        "Search and classification often stem and drop stop words.",
        "Sentiment keeps not.",
        "Neural and large language models keep almost everything and use a subword tokenizer, letting the model learn what matters.",
      ],
      figure: "Three pipeline strips, one per task, with the skipped steps greyed out.",
    },
  ],
};
