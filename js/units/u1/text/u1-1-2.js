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
      formula: T`\text{text}\to\text{sentences}\to\text{tokens}
\to\text{normalised tokens}\to\text{tags}
\to\text{lemmas or stems}\to\text{task}`,
      inWords: "the output of each step is the input of the next, so an early error reaches every later step.",
      symbols: [
        { sym: "$\\text{tags}$", means: "part-of-speech labels such as noun or verb" },
        { sym: "$\\text{lemmas or stems}$", means: "base forms of words after removing endings" },
        { sym: "$\\text{task}$", means: "the final job, such as search or classification" },
      ],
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
      formula: T`n_{\text{tok}}=n_{\text{word}}+n_{\text{punct}}`,
      inWords: "the number of tokens is the number of words plus the number of punctuation marks counted as tokens.",
      symbols: [
        { sym: "$n_{\\text{tok}}$", means: "number of tokens" },
        { sym: "$n_{\\text{word}}$", means: "number of words" },
        { sym: "$n_{\\text{punct}}$", means: "number of punctuation marks counted as tokens, here the full stop" },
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
      formula: T`n_{\text{kept}}=n_{\text{word}}-n_{\text{stop}}`,
      inWords: "the words that stay are the words you started with, minus every occurrence of a stop word.",
      symbols: [
        { sym: "$n_{\\text{kept}}$", means: "number of words left after removal" },
        { sym: "$n_{\\text{word}}$", means: "number of words before removal" },
        { sym: "$n_{\\text{stop}}$", means: "number of stop-word occurrences removed, repeats counted" },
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u1-1-2.js.
  // Calc strings that start "${{" are plain quotes: a template literal would read "${" as interpolation.
  intuition: {
    text: "Think of a sorting line for text. The sentence enters as {{chars}} characters and is cut into {{tokens}} tokens, {{words}} of them words. Each step you switch on removes or merges something: the full stop goes, and stop words such as {{s.stopTypes}} go too, leaving {{kept}} words. Switch on the list that holds not, and {{s.negSentence}} shrinks to {{s.negKept}}. Try every step on a sentence of your own.",
    figure: "Text box with the practice sentence, two buttons that load the practice and the negation sentence, and four check boxes (lower-case, drop the full stop, remove stop words, treat not as a stop word). Each token is a chip; a removed chip is struck through and labelled with the step that removed it. Counts of tokens in, tokens left and distinct tokens left, plus the words that are left, update at once.",
  },
  workItOut: {
    kind: "calc",
    question:
      "Take the sentence {{s.sentence}} Tokenize it, lower-case it and drop the full stop, remove every occurrence of the stop words the, were, than and other, then stem the kept words, tag them (Penn tags) and lemmatize them. Give the token count before the full stop is dropped, the words left after each step, and the stems, tags and lemmas.",
    steps: [
      {
        label: "Start with the sentence",
        calc: "{{s.sentence}}\n{{chars}} characters",
        why: "Every later step is cut from this one string.",
      },
      {
        label: "Cut it into tokens",
        formula: T`n_{\text{tok}}=n_{\text{word}}+n_{\text{punct}}`,
        inWords: "count the words, add the full stop, and the total is the number of tokens.",
        calc: "{{words}} words + {{punct}} full stop = {{tokens}} tokens",
        why: "The full stop is a token of its own until a later step drops it.",
      },
      {
        label: "Lower-case and drop the full stop",
        formula: T`n_{\text{word}}=n_{\text{tok}}-n_{\text{punct}}`,
        inWords: "take the full stop away from the tokens and only the words are left.",
        calc: "${{tokens}} - {{punct}} = {{words}}$ tokens\nThe and the merge into one form: {{types}} distinct words",
        why: "Lower-casing merges forms that differ only in capitals, so the count of distinct words can only fall.",
      },
      {
        label: "Remove the stop words",
        formula: T`n_{\text{kept}}=n_{\text{word}}-n_{\text{stop}}`,
        inWords: "subtract the number of stop-word occurrences from the number of words.",
        calc: "stop words found: {{s.stopFound}}\n${{words}} - {{removed}} = {{kept}}$ words kept: {{s.kept}}",
        why: "Every occurrence goes, so the repeated the is removed twice.",
      },
      {
        label: "Cut each kept word to a stem",
        calc: "stems: {{s.stems}}",
        why: "A stem is cut by rule and needs no tag, so it may not be a real word.",
      },
      {
        label: "Tag, then look up the base form",
        calc: "tags: {{s.tagsKept}}\nlemmas: {{s.lemmas}}",
        why: "The tag tells the lookup how to read each word, so tagging comes before lemmatizing.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The sentence enters as one string of {{chars}} characters." },
      { caption: "Tokenize: it is cut into {{tokens}} tokens, {{words}} words and {{punct}} full stop. Copies go to the stemmer and to the tagger." },
      { caption: "Stem: endings are cut by rule and no tag is needed. The kept words give {{s.stems}}." },
      { caption: "Tag: every token gets a part of speech, for example cats is {{s.tagCats}} and running is {{s.tagRunning}}." },
      { caption: "Lemmatize: the tag tells the lookup how to read each word, so the kept words give {{s.lemmas}}." },
      { caption: "The next stage gets only content words: the full stop and {{removed}} stop words are dropped, leaving {{kept}} words: {{s.kept}}." },
    ],
  },
  check: [
    {
      q: "In a typical pipeline, which step needs the part of speech of each word to work correctly?",
      options: [
        "Stemming: cutting word endings by rule",
        "Sentence splitting: finding sentence ends",
        "Lemmatization: looking up the base form",
        "Lower-casing: changing capitals to small",
      ],
      answer: 2,
      why: [
        "Not correct: a stemmer cuts endings by fixed rules and never reads a tag, so it needs no part of speech.",
        "Not correct: sentence splitting looks at dots, capitals and abbreviations in the raw text, before any tag exists.",
        "Correct: a lemmatizer looks a word up together with its tag. Running becomes {{s.lemVerb}} as a verb but stays {{s.lemNoun}} as a noun.",
        "Not correct: lower-casing changes letters one by one and never reads a tag.",
      ],
    },
    {
      q: "{{s.sentence}} is tokenized, the full stop is dropped, then the stop words the, were, than and other are removed. How many tokens remain?",
      options: [
        "{{onceLeft}}: each stop word removed only once",
        "{{kept}}: every stop-word occurrence removed",
        "{{words}}: the full stop dropped, no stop word removed",
        "{{tokens}}: nothing dropped, the full stop counted",
      ],
      answer: 1,
      why: [
        "Not correct: {{onceLeft}} removes each stop word only the first time it appears, but the occurs twice, so one the is left behind.",
        "Correct: {{words}} words remain once the full stop is gone. The (twice), were, than and other make {{removed}} stop-word occurrences, so {{words}} minus {{removed}} leaves {{kept}}.",
        "Not correct: {{words}} is the count after the full stop goes, before any stop word is removed.",
        "Not correct: {{tokens}} counts every token including the full stop, which the question drops, and removes no stop word.",
      ],
    },
    {
      q: "A sentiment pipeline removes stop words with a list that contains not. What goes wrong with {{s.negSentence}}?",
      options: [
        "Nothing goes wrong, since not carries no meaning",
        "It becomes {{s.negKept}}, so the negation is lost",
        "The tokenizer cannot cut the word not as a token",
        "The lemmatizer turns not into its positive form",
      ],
      answer: 1,
      why: [
        "Not correct: not carries the whole meaning of the phrase. Without it the sentence reads as praise.",
        "Correct: only {{s.negKept}} is left, and that reads as positive, so the sentiment is flipped. Check what a stop-word list holds before using it.",
        "Not correct: not is an ordinary word and the tokenizer cuts it like any other. The loss comes from the stop-word list.",
        "Not correct: a lemmatizer never turns a word into its opposite. The meaning is lost earlier, when not is removed.",
      ],
    },
    {
      q: "A pipeline lower-cases every token before a named entity recogniser reads the text. What is the main risk?",
      options: [
        "Capitals that mark names, such as Apple, are lost",
        "The sentence is cut into a different number of tokens",
        "The stop-word list can no longer match any word",
        "The sentence splitter ends sentences in the wrong place",
      ],
      answer: 0,
      why: [
        "Correct: a capital separates the company Apple from the fruit apple, and it is a strong clue for a recogniser. Lower-casing first throws it away.",
        "Not correct: lower-casing changes letters, not where words are cut. The practice sentence has {{tokens}} tokens before and {{tokensLower}} after.",
        "Not correct: stop-word lists are written in lower case, so lower-casing helps them match, for example The with the.",
        "Not correct: sentence splitting runs first, on the original text, before any lower-casing happens.",
      ],
    },
    {
      q: "Tokenize {{input.sentence}} Then drop the full stop, lower-case it and remove the stop words the, were, than and other. How many tokens remain?",
      compute: true,
      options: [
        "Every stop-word occurrence removed",
        "Each stop word removed only once",
        "Distinct words counted, no stop word removed",
        "Every token counted, nothing removed",
      ],
      answer: 0,
      why: [
        "Correct: {{alt.words}} words remain once the full stop goes. The, were, the and other are {{alt.removed}} stop-word occurrences, so {{alt.words}} minus {{alt.removed}} leaves {{alt.right}}.",
        "Not correct: {{alt.once}} removes each stop word only the first time it appears. The occurs twice, so one the stays in.",
        "Not correct: {{alt.types}} counts distinct words, where The and the merge, and removes no stop word at all.",
        "Not correct: {{alt.tokens}} counts every token including the full stop and removes no stop word.",
      ],
    },
  ],
};
