// 7.2.3 Nepali and Indic NLP: Devanagari tokenisation. Carries over the `devanagari` beat and pitfall from u1-2-1.js. Reuses js/core/unicode.js and js/core/bpe.js.
const T = String.raw;

export const subject = {
  id: "u7-2-3",
  title: "Nepali and Indic NLP: Devanagari tokenisation",
  theory: [
    {
      label: "Letters are several code points",
      points: [
        "A Devanagari letter is often several code points: a consonant, a vowel sign, a virama.",
        "One grapheme cluster is what a reader sees as one letter.",
        "In UTF-8 each Devanagari code point costs 3 bytes and a space 1; this is a property of UTF-8, not of the language.",
        "A byte-level tokenizer must first merge those bytes back.",
      ],
      formula: T`\text{fertility}=\dfrac{\#\text{tokens}}{\#\text{words}},\qquad \text{bytes}=3\times\#\text{Devanagari code points}`,
      inWords: "the average number of tokens per word; a language costs more when its text has a higher fertility.",
      figure: "Nepali word नेपाल split into code-point cards grouped by grapheme cluster, each card showing its UTF-8 bytes.",
    },
    {
      label: "Three ways to count one word",
      points: [
        "नेपाल is न, े, प, ा, ल: 5 code points, but the reader sees 3 letters, ने, पा, ल.",
        "In UTF-8 it takes 15 bytes.",
        "सुन्दर gives 6 code points, 3 clusters and 18 bytes; नेपालको gives 7, 4 and 21.",
        "Always say whether you count code points, clusters or bytes.",
      ],
      figure: "Three rows for नेपाल, सुन्दर and नेपालको, each with three bars for code points, grapheme clusters and bytes.",
      pitfalls: [
        { lead: "Code points, clusters and bytes differ.", text: "The Nepali word नेपाल has 5 code points, 3 grapheme clusters and 15 UTF-8 bytes. Say which one you count." },
      ],
    },
    {
      label: "Vowel signs and conjuncts",
      points: [
        "A vowel sign such as े or ा is its own code point but attaches to the consonant before it.",
        "The virama ् (U+094D) joins two consonants into a conjunct: न + ् + द gives न्द in सुन्दर.",
        "A grapheme-aware splitter keeps both together, so सुन्दर is 3 clusters: सु, न्द, र.",
      ],
      figure: "सुन्दर with the six code points highlighted; brackets group them into सु, न्द and र, with the virama drawn as a link between न and द.",
      pitfalls: [
        { lead: "Do not split on code points.", text: "Cutting between a consonant and its vowel sign makes a symbol that is not a letter. Split on clusters or train subwords on text." },
        { lead: "Segmenters can differ.", text: "This site counts clusters by simple rules: a vowel sign stays with its consonant and a conjunct stays whole. A full Unicode segmenter can differ on rare sequences, so state which rule you use." },
      ],
    },
    {
      label: "Normalise before you tokenise",
      points: [
        "The same letter can be stored in more than one way.",
        "Unicode NFC turns the precomposed letter U+0958 into U+0915 followed by the nukta U+093C.",
        "The danda । (U+0964) ends a sentence, and Devanagari digits ० to ९ sit at U+0966 to U+096F, so digits such as २०८२ need mapping.",
        "Apply NFC first, then split.",
      ],
      figure: "Two spellings of the same letter side by side, a normalise arrow, and one clean sequence; a digit row maps Devanagari digits to ASCII.",
      pitfalls: [
        { lead: "Normalise first.", text: "Different spellings of one letter are different strings to a tokeniser. Apply NFC before counting or training." },
      ],
    },
    {
      label: "Why byte-level tokenisers cost more",
      points: [
        "The sentence नेपाल सुन्दर देश हो has 4 words and 16 Devanagari code points, so 48 bytes.",
        "A byte-level BPE trained on English alone has no Devanagari merges, so it returns 48 tokens: fertility 12 per word.",
        "A 5-word English sentence has fertility 1 per word.",
        "Trained on both languages (60 merges) the Nepali sentence needs 4 tokens.",
      ],
      figure: "Two token strips for the Nepali sentence: the first with 48 single-byte tokens, the second with 4 word-sized tokens; an English strip of 5 tokens sits below.",
      pitfalls: [
        { lead: "Fertility needs a fixed word count.", text: "Compare fertility only on sentences of the same meaning, and say how you counted words. Nepali compounds and suffixes make counts differ." },
        { lead: "A tokeniser must see the script.", text: "A vocabulary trained only on English splits Nepali into bytes. Include Nepali in the training text." },
      ],
    },
    {
      label: "Suffixes and case markers",
      points: [
        "Nepali attaches case markers and postpositions to the noun: नेपाल, नेपालको (of Nepal), नेपालमा (in Nepal).",
        "Splitting on spaces gives separate word types for each form, so a word-level vocabulary grows and many forms are rare.",
        "Subword or morphological splitting keeps नेपाल plus a suffix, sharing statistics across the forms.",
      ],
      figure: "A tree from the stem नेपाल to its suffixed forms नेपालको and नेपालमा; a vocabulary counter shows one entry per form for word-level and one stem plus suffixes for subword.",
    },
  ],
  exam: [
    {
      prompt: "Why does a Nepali sentence need more tokens than the same English sentence in a byte-level tokenizer? Count for नेपाल सुन्दर देश हो. (10 marks)",
      parts: [
        { ask: "Give the number of words, code points (spaces included), grapheme clusters (spaces included) and UTF-8 bytes.", marks: 4, answer: "Words 4. Code points: नेपाल 5 + सुन्दर 6 + देश 3 + हो 2 = 16, plus 3 spaces = 19. Clusters: 3 + 3 + 2 + 1 = 9, plus 3 spaces = 12. Bytes: 16 × 3 + 3 = 51." },
        { ask: "Explain why a byte-level tokenizer trained on English needs many more tokens.", marks: 3, answer: "Each Devanagari code point is 3 bytes, and the merges learned from English never combine those bytes, so the sentence stays at 48 bytes, about 12 tokens per word, while an English word is often 1 token. The vocabulary was trained on a different script." },
        { ask: "How can the cost be reduced?", marks: 3, answer: "Train the tokenizer on Nepali as well (in the toy, 60 merges on English and Nepali give 4 tokens for the sentence), use a script-aware vocabulary, normalise to NFC, and split on grapheme clusters or subwords, not bytes." },
      ],
    },
    {
      prompt: "Count the units of सुन्दर and नेपालको. (5 marks)",
      parts: [
        { ask: "Give the code points, grapheme clusters and UTF-8 bytes for each word.", marks: 3, answer: "सुन्दर: 6 code points (स, ु, न, ्, द, र), 3 clusters (सु, न्द, र), 18 bytes. नेपालको: 7 code points, 4 clusters (ने, पा, ल, को), 21 bytes." },
        { ask: "Why is न्द counted as one cluster?", marks: 2, answer: "The virama joins न and द into a conjunct, a single visual unit, so a splitter must keep न, ्, द together." },
      ],
    },
  ],
  data: {
    words: ["नेपाल", "सुन्दर", "देश", "हो"],
    sentence: "नेपाल सुन्दर देश हो",
    bytesPerCodePoint: 3,
    toyBpe: { englishOnlyMerges: 30, bothMerges: 60 },
    computed: {
      "word.नेपाल": "textUnits('नेपाल') = { codePoints: 5, graphemes: 3, bytes: 15 }",
      "word.सुन्दर": "textUnits('सुन्दर') = { codePoints: 6, graphemes: 3, bytes: 18 }",
      "word.नेपालको": "textUnits('नेपालको') = { codePoints: 7, graphemes: 4, bytes: 21 }",
      "word.देश": "textUnits('देश') = { codePoints: 3, graphemes: 2, bytes: 9 }",
      "word.हो": "textUnits('हो') = { codePoints: 2, graphemes: 1, bytes: 6 }",
      "sentence.units": "textUnits('नेपाल सुन्दर देश हो') = { words: 4, codePoints: 19, graphemesRules: 12, bytes: 51 }",
      "nfc.U+0958": "'\\u0958'.normalize('NFC') = U+0915 U+093C",
      "toy.englishOnly": "byte-level BPE trained on English, 30 merges: Nepali sentence 48 tokens (12 per word); English sentence 5 tokens (1 per word)",
      "toy.both": "byte-level BPE trained on English and Nepali, 60 merges: Nepali sentence 4 tokens; English sentence 5 tokens",
    },
  },
};
