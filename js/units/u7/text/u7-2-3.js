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
      formula: T`\text{fertility}=\dfrac{\#\text{tokens}}{\#\text{words}},\qquad \text{bytes}=3\times\#\text{code points}\qquad s=w-1\qquad c=\sum_i c_i\qquad g=\sum_i g_i\qquad B=3\,c+s\qquad F=\dfrac{t}{w}`,
      inWords: "the average number of tokens per word; a language costs more when its text has a higher fertility. The lines after the first two use letters and add the spaces.",
      symbols: [
        { sym: "$\\text{fertility}$", means: "the average number of tokens the tokenizer spends on one word" },
        { sym: "$\\#\\text{tokens}$", means: "how many tokens the tokenizer produces for the whole text" },
        { sym: "$\\#\\text{words}$", means: "how many words the same text has, counted by splitting on spaces" },
        { sym: "$\\text{bytes}$", means: "the UTF-8 size of the Devanagari letters and signs only; spaces are extra, one byte each" },
        { sym: "$3$", means: "the bytes UTF-8 spends on one Devanagari code point" },
        { sym: "$\\#\\text{code points}$", means: "how many Devanagari letters and signs the text holds, spaces not counted" },
        { sym: "$w$", means: "the number of words in the sentence" },
        { sym: "$s$", means: "the number of spaces between the words: one fewer than the words" },
        { sym: "$c_i$", means: "the code points of word i, spaces not counted" },
        { sym: "$g_i$", means: "the grapheme clusters of word i" },
        { sym: "$\\sum_i$", means: "add the terms over every word i" },
        { sym: "$c$", means: "the code points of all the letters of the sentence, spaces not counted" },
        { sym: "$g$", means: "the grapheme clusters of all the letters of the sentence, spaces not counted" },
        { sym: "$B$", means: "the UTF-8 bytes of the whole sentence, spaces included" },
        { sym: "$t$", means: "the number of tokens the tokenizer produces for the sentence" },
        { sym: "$F$", means: "fertility: tokens per word" },
      ],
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
        "The sentence नेपाल सुन्दर देश हो has {{sent.words}} words and {{devCodePoints}} Devanagari code points, so {{devBytes}} bytes, spaces extra.",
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
      formula: T`V_{\mathrm{word}}=m\,(k+1)\qquad V_{\mathrm{sub}}=m+k`,
      inWords: "a word-level vocabulary holds every stem bare and with each suffix; a subword vocabulary holds each stem and each suffix once.",
      symbols: [
        { sym: "$V_{\\mathrm{word}}$", means: "entries a word-level vocabulary needs" },
        { sym: "$V_{\\mathrm{sub}}$", means: "entries a subword vocabulary needs" },
        { sym: "$m$", means: "the number of stems" },
        { sym: "$k$", means: "the number of suffixes; the plus one counts the bare stem" },
      ],
      figure: "A tree from the stem नेपाल to its suffixed forms नेपालको and नेपालमा; a vocabulary counter shows one entry per form for word-level and one stem plus suffixes for subword.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "A Devanagari letter is often several code points; a reader sees one cluster.",
        "Always say whether you count code points, clusters or bytes.",
        "UTF-8 spends several bytes on each Devanagari code point and one on a space.",
        "Normalise to NFC first, then split.",
        "A byte-level tokenizer that never saw the script falls back to bytes, so fertility climbs.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-2-3.js.
  intuition: {
    text: "A Devanagari word is counted three ways. {{w.0.text}} has {{w.0.codePoints}} code points, {{w.0.clusters}} clusters and {{w.0.bytes}} UTF-8 bytes. A byte-level tokenizer trained on English alone merges no Devanagari bytes, so a sentence of {{sent.words}} words costs {{tok.neEn}} tokens, fertility {{n.fert.neEn}}. Trained on both languages it needs {{tok.neBoth}} tokens, while the English sentence stays at {{tok.enEn}}.",
    figure: "Two controls. Five radio buttons for the word picker: the word as code-point cards grouped by grapheme cluster, each card with its code point, bytes and kind printed, and the three counts. A slider and number box for the merges from 0 to 60: two groups of bars, a tokenizer trained on English only and one trained on both languages, each with the Nepali and the English sentence, the token count and fertility printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`Take the sentence "{{s.sentence}}". Count its words, code points, grapheme clusters and UTF-8 bytes. A Devanagari code point takes {{bytesPer}} bytes, and a space is one code point, one cluster and one byte. Three further parts follow.`,
    steps: [
      {
        label: "Split the sentence into words",
        formula: T`s=w-1`,
        inWords: "words are separated by single spaces, so there is one space fewer than there are words.",
        calc: T`sentence: {{s.sentence}}
words: {{s.words}} = {{sent.words}} words
spaces = {{sent.words}} − 1 = {{spaces}}`,
        why: "A word is a run of letters between spaces, so the spaces do not add words.",
      },
      {
        label: "Count the code points",
        formula: T`c=\sum_i c_i\qquad c+s`,
        inWords: "add the code points of every word, then one more for each space.",
        calc: T`{{sw.0.text}} = {{sw.0.codePoints}}, {{sw.1.text}} = {{sw.1.codePoints}}, {{sw.2.text}} = {{sw.2.codePoints}}, {{sw.3.text}} = {{sw.3.codePoints}}
letters and signs: {{sw.0.codePoints}} + {{sw.1.codePoints}} + {{sw.2.codePoints}} + {{sw.3.codePoints}} = {{devCodePoints}}
plus {{spaces}} spaces = {{sent.codePoints}}`,
        why: "Every code point counts: consonants, vowel signs, the virama and the spaces.",
      },
      {
        label: "Count the grapheme clusters",
        formula: T`g=\sum_i g_i\qquad g+s`,
        inWords: "add the clusters of every word, then one more for each space.",
        calc: T`{{sw.0.clusters}} + {{sw.1.clusters}} + {{sw.2.clusters}} + {{sw.3.clusters}} = {{devClusters}}
plus {{spaces}} spaces = {{sent.clusters}}`,
        why: "A vowel sign stays with its consonant and the virama joins two consonants, so a cluster is a letter as a reader sees it.",
      },
      {
        label: "Count the UTF-8 bytes",
        formula: T`B=3\,c+s`,
        inWords: "three bytes for each Devanagari code point, plus one byte for each space.",
        calc: T`Devanagari: {{devCodePoints}} × {{bytesPer}} = {{devBytes}}
bytes = {{devBytes}} + {{spaces}} = {{sent.bytes}}`,
        why: "Each Devanagari code point takes {{bytesPer}} bytes in UTF-8, while a space is ASCII and takes one.",
      },
      {
        ask: T`Second part: with a byte-level tokenizer trained on English only, find the sentence's tokens and fertility; read the {{enWords}}-word English sentence's tokens from See it.`,
        label: "Tokenize with a tokenizer trained on English only",
        formula: T`t=B-s`,
        inWords: "with no Devanagari merge every byte is its own token; the spaces only mark word breaks and are not tokens.",
        calc: T`no learned merge joins Devanagari bytes
tokens = {{sent.bytes}} − {{spaces}} spaces = {{tok.neEn}}
English sentence: {{tok.enEn}} tokens`,
        why: "Each Devanagari code point costs {{bytesPer}} tokens here, so this script is expensive for a tokenizer that never saw it.",
      },
      {
        label: "Compute the fertility",
        formula: T`F=\dfrac{t}{w}`,
        inWords: "tokens divided by words: how many tokens one word costs on average.",
        calc: T`Nepali: {{tok.neEn}} / {{sent.words}} = {{n.fert.neEn}}
English: {{tok.enEn}} / {{enWords}} = {{n.fert.enEn}}`,
        why: "Fertility is tokens per word, so the same meaning costs a different number of tokens in each language.",
      },
      {
        ask: T`Third part: after {{merges.bothMerges}} merges on both languages, read the Nepali token count from See it and find its fertility.`,
        label: "Train on both languages and count again",
        formula: T`F=\dfrac{t}{w}`,
        inWords: "the same ratio, with the token count of the tokenizer that has learned Devanagari merges.",
        calc: T`{{merges.bothMerges}} merges: tokens = {{tok.neBoth}}
Nepali: {{tok.neBoth}} / {{sent.words}} = {{n.fert.neBoth}}`,
        why: "With Devanagari merges learned, whole words become single tokens, so the cost falls.",
      },
      {
        ask: T`Fourth part: with the stems {{s.stemList}} and the suffixes {{s.suffixList}}, count the entries of a word-level and of a subword vocabulary.`,
        label: "Count the vocabulary with suffixes",
        formula: T`V_{\mathrm{word}}=m\,(k+1)\qquad V_{\mathrm{sub}}=m+k`,
        inWords: "a word-level list holds each stem bare and with each suffix; a subword list holds each stem and each suffix once.",
        calc: T`word-level: {{vocab.stems}} stems × (1 bare + {{vocab.suffixes}} suffixes) = {{vocab.stems}} × {{vocabForms}} = {{vocab.word}}
subword: {{vocab.stems}} stems + {{vocab.suffixes}} suffixes = {{vocab.subword}}`,
        why: "A word-level vocabulary needs an entry for every form; a subword one shares the stems and the suffixes.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Split {{s.sentence}} on spaces: {{sent.words}} words." },
      { caption: "Count every code point: {{devCodePoints}} letters and signs plus {{spaces}} spaces is {{sent.codePoints}}." },
      { caption: "Group the code points into clusters: {{devClusters}} plus {{spaces}} spaces is {{sent.clusters}}." },
      { caption: "Each Devanagari code point takes {{bytesPer}} bytes and a space takes one: {{devBytes}} plus {{spaces}} is {{sent.bytes}} bytes." },
      { caption: "A tokenizer trained on English alone has no Devanagari merges: {{tok.neEn}} tokens, fertility {{n.fert.neEn}}." },
      { caption: "Trained on both languages, {{merges.bothMerges}} merges give {{tok.neBoth}} tokens, fertility {{n.fert.neBoth}}." },
    ],
  },
  check: [
    {
      q: "How is the word {{w.0.text}} counted, in code points, grapheme clusters and UTF-8 bytes?",
      options: [
        "{{w.0.clusters}} code points, {{w.0.codePoints}} clusters, {{w.0.bytes}} bytes",
        "{{w.0.codePoints}} code points, {{w.0.clusters}} clusters, {{w.0.bytes}} bytes",
        "{{w.0.codePoints}} code points, {{w.0.clusters}} clusters, {{w.0.codePoints}} bytes",
        "{{w.0.bytes}} code points, {{w.0.codePoints}} clusters, {{w.0.bytes}} bytes",
      ],
      answer: 1,
      why: [
        "Not correct: this swaps code points and clusters. There are more code points than clusters, because a vowel sign is its own code point but sits with its consonant.",
        "Correct: {{w.0.text}} is {{w.0.codePoints}} code points, but a reader sees {{w.0.clusters}} letters, and each code point takes {{bytesPer}} bytes in UTF-8, so {{w.0.bytes}} bytes.",
        "Not correct: this counts one byte per code point. A Devanagari code point takes {{bytesPer}} bytes, so the byte count is larger than the code-point count.",
        "Not correct: this reads the byte count as the number of code points. A code point is one character of the text; bytes are how UTF-8 stores it.",
      ],
    },
    {
      q: "Why should text be normalised to NFC before it is counted or a tokenizer is trained?",
      options: [
        "It maps the Devanagari digits to ASCII digits, so every number reads the same way.",
        "It deletes the danda, so that a sentence end cannot split a token in the middle.",
        "It reduces every word to its stem, so that a smaller vocabulary is enough.",
        "One letter can be stored in two ways, and the two spellings are different strings.",
      ],
      answer: 3,
      why: [
        "Not correct: NFC does not touch digits. Mapping Devanagari digits to ASCII is a separate step.",
        "Not correct: NFC leaves the danda alone. The danda ends a sentence and the splitter deals with it.",
        "Not correct: NFC changes how a letter is encoded and never removes endings. Stemming is another step.",
        "Correct: the precomposed letter {{s.nfc.pre}} ({{s.nfc.preHex}}) becomes {{s.nfc.hex.0}} then {{s.nfc.hex.1}} under NFC, so both spellings turn into one sequence before they are counted.",
      ],
    },
    {
      q: "The sentence {{input.text}} has {{alt.words}} words, with one space between neighbours. How many UTF-8 bytes does it take?",
      compute: true,
      options: [
        "Count every code point, spaces included, as one byte",
        "Give each Devanagari code point {{bytesPer}} bytes and leave out the spaces",
        "Give each Devanagari code point {{bytesPer}} bytes and each space one byte",
        "Give every code point {{bytesPer}} bytes, spaces included",
      ],
      answer: 2,
      why: [
        "Not correct: this counts code points, {{alt.codePoints}} with the {{alt.spaces}} spaces, not bytes. Each Devanagari code point takes {{bytesPer}} bytes.",
        "Not correct: {{alt.devCodePoints}} × {{bytesPer}} = {{alt.devBytes}} leaves out the {{alt.spaces}} spaces. A space is one byte and still counts.",
        "Correct: {{alt.devCodePoints}} Devanagari code points × {{bytesPer}} = {{alt.devBytes}}, plus {{alt.spaces}} spaces at one byte each = {{alt.bytes}}.",
        "Not correct: {{alt.codePoints}} × {{bytesPer}} = {{alt.allThree}} gives each space {{bytesPer}} bytes. A space is ASCII and takes one byte.",
      ],
    },
    {
      q: "A byte-level tokenizer trained on English alone splits the Nepali sentence into {{tok.neEn}} tokens, fertility {{n.fert.neEn}}. Why so many?",
      options: [
        "No merge it learned joins Devanagari bytes, so every byte stays its own token.",
        "Nepali has more words than the English sentence, so the token count follows the word count.",
        "It discards the vowel signs and then splits what is left into single letters.",
        "It cuts each space into several tokens, and a Nepali sentence has many spaces.",
      ],
      answer: 0,
      why: [
        "Correct: the merges came from English, so {{sent.bytes}} bytes less {{spaces}} spaces stay as {{tok.neEn}} single-byte tokens, {{n.fert.neEn}} per word.",
        "Not correct: the Nepali sentence has {{sent.words}} words and the English one {{enWords}}, so the word count does not explain it.",
        "Not correct: nothing is discarded. A vowel sign is a code point of {{bytesPer}} bytes and is kept.",
        "Not correct: a space is one byte and the text is cut into words at the spaces, so a space is not a token.",
      ],
    },
    {
      q: "A word-level vocabulary holds {{vocab.word}} forms of {{vocab.stems}} stems and {{vocab.suffixes}} suffixes. Why can a subword vocabulary of {{vocab.subword}} entries cover them?",
      options: [
        "It drops the suffixes, so that a stem stands for every form in the text.",
        "It stores each stem and each suffix once, and joins them to build every form.",
        "It keeps only the commonest forms and turns the rest into one unknown token.",
        "It cuts every word into single letters, so the entries are the letters of the script.",
      ],
      answer: 1,
      why: [
        "Not correct: dropping the suffixes loses the case marker, so {{s.forms.1}} would read as {{s.forms.0}}. Subwords keep the suffix as a piece.",
        "Correct: {{vocab.stems}} stems and {{vocab.suffixes}} suffixes are {{vocab.subword}} entries, while the whole forms are {{vocab.word}}. The pieces are shared across forms.",
        "Not correct: that keeps a short list but loses every rare form to an unknown token.",
        "Not correct: single letters would cut words into code points, which subword vocabularies usually try to avoid.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Why does a Nepali sentence need more tokens than the same English sentence in a byte-level tokenizer? Count for नेपाल सुन्दर देश हो. (10 marks)",
      parts: [
        {
          ask: "Give the number of words, code points (spaces included), grapheme clusters (spaces included) and UTF-8 bytes.",
          marks: 4,
          answer: "1 mark: splitting on spaces gives {{sent.words}} words. 1 mark: code points: {{sw.0.text}} {{sw.0.codePoints}} + {{sw.1.text}} {{sw.1.codePoints}} + {{sw.2.text}} {{sw.2.codePoints}} + {{sw.3.text}} {{sw.3.codePoints}} = {{devCodePoints}}, plus {{spaces}} spaces = {{sent.codePoints}}. 1 mark: clusters: {{sw.0.clusters}} + {{sw.1.clusters}} + {{sw.2.clusters}} + {{sw.3.clusters}} = {{devClusters}}, plus {{spaces}} spaces = {{sent.clusters}}. 1 mark: bytes: {{devCodePoints}} × {{bytesPer}} + {{spaces}} = {{sent.bytes}}.",
          check: {
            label: "Words, code points, clusters, UTF-8 bytes (4 numbers)",
            expectedKey: "exCount",
            steps: [
              "Split on spaces to count the words.",
              "Count the code points of each word, then add the {{spaces}} spaces. Count the clusters the same way.",
              "Each Devanagari code point is {{bytesPer}} bytes and each space is one byte.",
            ],
          },
        },
        {
          ask: "Explain why a byte-level tokenizer trained on English needs many more tokens.",
          marks: 3,
          answer: "1 mark: each Devanagari code point is {{bytesPer}} bytes, so the sentence is {{sent.bytes}} bytes. 1 mark: the merges learned from English never combine those bytes, so every byte stays a token: {{sent.bytes}} − {{spaces}} spaces = {{tok.neEn}} tokens, fertility {{n.fert.neEn}}. 1 mark: an English word is often one token (in the toy, fertility {{n.fert.enEn}}), because that vocabulary was trained on its own script.",
        },
        {
          ask: "How can the cost be reduced?",
          marks: 3,
          answer: "1 mark: train the tokenizer on Nepali as well; in the toy, {{merges.bothMerges}} merges on English and Nepali give {{tok.neBoth}} tokens for the sentence, fertility {{n.fert.neBoth}}. 1 mark: normalise to NFC first, so one letter has one spelling. 1 mark: use a script-aware vocabulary and split on grapheme clusters or subwords, not bytes.",
        },
      ],
    },
    {
      prompt: "Count the units of सुन्दर and नेपालको. (5 marks)",
      parts: [
        {
          ask: "Give the code points, grapheme clusters and UTF-8 bytes for each word.",
          marks: 3,
          answer: "1 mark: code points: {{w.1.text}} {{w.1.codePoints}} ({{s.sundarPoints}}) and {{w.2.text}} {{w.2.codePoints}}. 1 mark: clusters: {{w.1.text}} {{w.1.clusters}} ({{s.sundarClusters}}) and {{w.2.text}} {{w.2.clusters}} ({{s.nepalkoClusters}}). 1 mark: bytes, {{bytesPer}} per code point: {{w.1.text}} {{w.1.bytes}} and {{w.2.text}} {{w.2.bytes}}.",
          check: {
            label: "{{w.1.text}}: code points, clusters, bytes; then {{w.2.text}}: code points, clusters, bytes (6 numbers)",
            expectedKey: "exWords",
            steps: ["Count the code points, then group them into clusters, then multiply the code points by the bytes per code point."],
          },
        },
        {
          ask: "Why is न्द counted as one cluster?",
          marks: 2,
          answer: "1 mark: the virama joins न and द into a conjunct, a single visual unit. 1 mark: so a splitter must keep न, ्, द together and cut सुन्दर into सु, न्द and र, not at the virama.",
        },
      ],
    },
  ],
  data: {
    words: ["नेपाल", "सुन्दर", "देश", "हो"],
    sentence: "नेपाल सुन्दर देश हो",
    bytesPerCodePoint: 3,
    toyBpe: { englishOnlyMerges: 30, bothMerges: 60 },
    // Illustrative inputs (chosen by the author, not measured). Every count and token number is computed from them.
    picker: ["नेपाल", "सुन्दर", "नेपालको", "देश", "हो"],
    stems: ["नेपाल", "देश", "घर"],
    suffixes: ["को", "मा"],
    nfc: { precomposed: "\u0958" },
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
