// 2.4.5 FastText. Shorter page: not an exam focus topic.
const T = String.raw;

export const subject = {
  id: "u2-4-5",
  title: "FastText",
  theory: [
    {
      label: "A word is a bag of pieces",
      points: [
        "FastText, from Meta, represents a word as a collection of character n-grams.",
        "Without markers, playing is cut into pla, lay, ayi, yin, ing.",
        "A word vector is built from the vectors of those pieces, so words that share pieces get similar vectors.",
      ],
      pitfalls: [
        {
          lead: "n-grams of characters, not words.",
          text: "FastText n-grams are letter sequences inside a word. Word n-grams, used in language models, are a different thing.",
        },
      ],
      figure: "The word playing with a 3-letter window sliding across it; each stop lifts a trigram chip above the word, giving five chips.",
    },
    {
      label: "Boundary markers",
      points: [
        "The standard form wraps the word in < and > before cutting, so a prefix and a suffix are distinguishable from the same letters mid-word.",
        "With n = 3, “playing” gives 7 pieces: <pl, pla, lay, ayi, yin, ing, ng>.",
        "“where” gives 5: <wh, whe, her, ere, re>.",
      ],
      formula: T`\mathbf v_w=\sum_{g\in G_w}\mathbf z_g,\qquad |G_w|=\bigl(|w|+2\bigr)-n+1\ \ (\text{with }\langle\ \rangle\text{ markers, single }n)`,
      inWords: "the word's vector is the sum of the vectors of its character n-grams; the count is the marked length minus n plus 1.",
      symbols: [
        { sym: "$\\mathbf v_w$", means: "final vector of word w" },
        { sym: "$\\sum_{g\\in G_w}$", means: "add up over every character n-gram g of word w" },
        { sym: "$G_w$", means: "the set of character n-grams of word w" },
        { sym: "$g$", means: "one character n-gram" },
        { sym: "$\\mathbf z_g$", means: "vector learned for n-gram g" },
        { sym: "$|G_w|$", means: "number of character n-grams in word w" },
        { sym: "$|w|$", means: "number of characters in word w" },
        { sym: "$n$", means: "length of each character n-gram" },
        { sym: "$\\langle\\ \\rangle$", means: "boundary markers added to the start and end of the word" },
      ],
      pitfalls: [
        {
          lead: "Markers change the count.",
          text: "playing has 5 trigrams without markers and 7 with < and >. Some presentations use no markers; the standard form does. Say which.",
        },
        {
          lead: "The formula is simplified.",
          text: "Real fastText also adds one vector for the whole word and uses several n at once, from 3 to 6, while this page shows one n at a time.",
        },
      ],
      figure: "A word with markers cut into trigram chips; each chip carries a small vector and they add up into the word vector at the right.",
    },
    {
      label: "Shared pieces mean shared meaning",
      points: [
        "playing and played share <pl, pla and lay: 3 of 10 distinct pieces, a Jaccard overlap of 0.3.",
        "Their summed vectors therefore overlap.",
        "The same applies to Nepali word forms: the code points of नेपाल and नेपालमा share 4 of 8 trigrams, 0.5.",
      ],
      formula: T`J(w_1,w_2)=\dfrac{|G_{w_1}\cap G_{w_2}|}{|G_{w_1}\cup G_{w_2}|}`,
      inWords: "the pieces both words share, divided by all distinct pieces of the two words together: 0 means none shared, 1 means identical sets.",
      symbols: [
        { sym: "$J(w_1,w_2)$", means: "Jaccard overlap of the piece sets of two words" },
        { sym: "$w_1, w_2$", means: "the two words being compared" },
        { sym: "$G_{w_1}, G_{w_2}$", means: "the sets of character n-grams of the two words" },
        { sym: "$\\cap$", means: "intersection: the pieces that appear in both sets" },
        { sym: "$\\cup$", means: "union: every distinct piece that appears in either set" },
        { sym: "$|\\cdot|$", means: "number of pieces in the set" },
      ],
      pitfalls: [
        {
          lead: "Characters, not bytes or glyphs.",
          text: "A Devanagari word cuts differently by code point than by visible glyph, because vowel signs are separate code points. Fix the unit first.",
        },
        {
          lead: "Similar spelling is not similar meaning.",
          text: "Shared pieces help related forms, but unrelated words can also share pieces. The model still learns from context.",
        },
      ],
      figure: "Two words in two rows with their n-gram chips; shared chips are linked by lines and highlighted, the overlap fraction displayed.",
    },
    {
      label: "Unseen words get a vector",
      points: [
        "A word never seen in training still has character n-grams, most of which were seen inside other words.",
        "Its vector is the sum of those pieces.",
        "So FastText handles rare words, misspellings and new word forms, which Word2Vec and GloVe cannot.",
      ],
      figure: "A new word typed into a box; its pieces light up in a table of learned pieces and its vector is assembled live.",
    },
    {
      label: "Why morphology matters",
      points: [
        "Languages with rich morphology, such as Nepali and Turkish, make many surface forms from one stem.",
        "Subword pieces link those forms.",
        "The price is a larger model, since every n-gram needs a vector, and slightly slower training than Word2Vec.",
      ],
      figure: "A stem with several inflected forms fanning out, each sharing the stem's n-gram chips; a model-size bar is longer than Word2Vec's.",
    },
  ],
  intuition: {
    text: "A word is a bag of small pieces. Take {{s.word}}, with {{len}} letters. Wrap it in < and > and move a window of {{n}} characters along it: the window stops {{count}} times and cuts {{count}} pieces, {{s.pieces}}. Without the markers there are only {{plainCount}}. Type another word or change the window size and watch the pieces and counts follow. Try a Nepali word too.",
    figure: "Text box with the practice word and two buttons (practice word, Nepali word), a group of radio buttons for the window size n from 2 to 6, and two rows of chips: pieces without markers and pieces with the markers < and >. Chips that carry a marker have an accent border. Counts of letters, pieces without markers, pieces with markers and distinct pieces update at once, with the sum written out.",
  },
  workItOut: {
    kind: "calc",
    question: T`FastText cuts a word into character n-grams of length $n$ = {{n}}, after wrapping it in the markers < and >. For the word {{s.word}}, list its n-grams and count them, then count them again without the markers. Cut the word {{s.word2}} with the markers, name the n-grams the two words share, and give their Jaccard overlap, shared over all distinct n-grams, to four decimals.`,
    steps: [
      {
        label: "Read the word, the window and the markers",
        calc: "word: {{s.word}}, {{len}} letters\nwindow size $n$ = {{n}} characters\nmarkers: < before the word and > after it",
        why: "The window size and the markers fix how every piece is cut, so they are read before anything is counted.",
      },
      {
        label: "Add the markers",
        formula: T`\bigl|\langle w\rangle\bigr|=|w|+2`,
        inWords: "one marker at each end makes the marked word two characters longer than the word.",
        calc: "{{s.marked}}\n${{len}} + 2 = {{markedLen}}$ characters",
        why: "A marker is a real character to the window, so a piece such as {{s.first}} contains one.",
      },
      {
        label: "Count the pieces",
        formula: T`|G_w|=\bigl(|w|+2\bigr)-n+1`,
        inWords: "the number of pieces is the marked length, minus the window size, plus one.",
        calc: "marked length {{markedLen}}, window size $n$ = {{n}}\n${{markedLen}} - {{n}} + 1 = {{count}}$ pieces",
        why: "The first window ends at character n and each stop moves one place on, so there are length minus n plus 1 stops.",
      },
      {
        label: "List the pieces",
        calc: "windows of {{n}} characters along {{s.marked}}:\n{{s.pieces}}",
        why: "Read the windows from left to right; the first and last pieces carry a marker.",
      },
      {
        ask: "Part 2: count the n-grams of {{s.word}} again, without the markers.",
        label: "Drop the markers to compare",
        formula: T`|w|-n+1\ \ (\text{no markers})`,
        inWords: "without markers only the word's own letters are cut, so the count is its length, minus the window size, plus one.",
        calc: "word length {{len}}, window size $n$ = {{n}}\n${{len}} - {{n}} + 1 = {{plainCount}}$ pieces: {{s.plain}}",
        why: "The markers add two pieces, one at each edge: {{count}} against {{plainCount}}.",
      },
      {
        ask: "Part 3: cut {{s.word2}} the same way and name the pieces it shares with {{s.word}}.",
        label: "Cut a second word the same way",
        formula: T`G_{w_1}\cap G_{w_2}`,
        inWords: "the pieces that appear in the lists of both words, with the same markers and the same window size.",
        calc: "<{{s.word2}}> with window size $n$ = {{n}}:\n{{s.pieces2}}\nshared with {{s.word}}: {{s.shared}}",
        why: "Pieces that two words share make their vectors partly the same.",
      },
      {
        ask: "Part 4: give the Jaccard overlap of {{s.word}} and {{s.word2}}: shared n-grams over all distinct n-grams.",
        label: "Measure the overlap",
        formula: T`J(w_1,w_2)=\dfrac{|G_{w_1}\cap G_{w_2}|}{|G_{w_1}\cup G_{w_2}|}`,
        inWords: "divide the number of shared pieces by the number of distinct pieces in both lists together.",
        calc: "{{s.word}} has {{en.a}} pieces, {{s.word2}} has {{en.b}}, shared {{en.shared}}\ndistinct in both: ${{en.a}} + {{en.b}} - {{en.shared}} = {{en.union}}$\n${{en.shared}} \\div {{en.union}} = {{f.en.jaccard}}$",
        why: "0 means no shared pieces and 1 means identical sets, so a larger overlap means more similar spellings.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start from the word {{s.word}}, which has {{len}} letters." },
      { caption: "Wrap it in < and >: {{s.marked}} has {{markedLen}} characters." },
      { caption: "Move a window of {{n}} characters along it. It stops {{count}} times and cuts {{count}} pieces: {{s.pieces}}." },
      { caption: "Look up a vector for each piece: {{count}} pieces give {{count}} vectors of {{ft.dim}} numbers." },
      { caption: "Add the {{count}} piece vectors: the word vector of {{s.word}} is [{{f.ft.vec.0}}, {{f.ft.vec.1}}]." },
      { caption: "Cut {{s.word2}} the same way and compare: {{en.shared}} shared pieces out of {{en.union}} distinct ones, an overlap of {{f.en.jaccard}}." },
      { caption: "Cut a new word, {{s.fresh}}: {{fresh.known}} of its {{fresh.count}} pieces are already seen in the three words, so its vector, the sum of the piece vectors, is [{{f.ft.fresh.vec.0}}, {{f.ft.fresh.vec.1}}]. Its cosine with {{s.word2}} is {{f.ft.fresh.cos}}." },
    ],
  },
  check: [
    {
      q: "FastText cuts {{s.word3}} into pieces of {{n}} characters, after adding the markers < and >. How many pieces does it get?",
      options: [
        "{{wh.plain}} pieces: the markers are not added",
        "{{wh.oneSided}} pieces: only the start marker is added",
        "{{wh.count}} pieces: both markers are added",
        "{{wh.chars}} pieces: one for each marked character",
      ],
      answer: 2,
      why: [
        "Not correct: {{wh.plain}} is the count without markers, {{wh.letters}} - {{n}} + 1 = {{wh.plain}}. The question adds both markers first.",
        "Not correct: wrapping only the start gives {{wh.oneSidedChars}} characters, so {{wh.oneSidedChars}} - {{n}} + 1 = {{wh.oneSided}}. Both ends get a marker, which makes {{wh.chars}} characters.",
        "Correct: the marked word has {{wh.chars}} characters, so {{wh.chars}} - {{n}} + 1 = {{wh.count}} pieces: {{s.whereMarked}}.",
        "Not correct: one piece per character needs a window of one. A window of {{n}} characters stops only {{wh.chars}} - {{n}} + 1 = {{wh.count}} times.",
      ],
    },
    {
      q: "A new word such as {{s.fresh}} never appeared in training. How does FastText get its vector?",
      options: [
        "It gives the word a vector of zeros until it has been trained",
        "It returns no vector for the word, as Word2Vec and GloVe do",
        "It copies the vector of the training word spelled most like it",
        "It adds up the vectors of its pieces, learned inside other words",
      ],
      answer: 3,
      why: [
        "Not correct: a zero vector would make every unseen word identical. FastText builds a different vector for each one from its own pieces.",
        "Not correct: Word2Vec and GloVe have no vector for an unseen word. That is the gap FastText fills.",
        "Not correct: nothing is copied. The vector is a sum over the new word's own pieces, so what counts is which pieces it shares with other words.",
        "Correct: {{s.fresh}} is cut into {{fresh.count}} pieces and {{fresh.known}} of them already appear in {{s.word}}, {{s.word2}} and {{s.word3}}. Their vectors are added, so the new word is not left without one.",
      ],
    },
    {
      q: "Why does FastText wrap each word in < and > before cutting it into pieces?",
      options: [
        "So a prefix or suffix differs from the same letters mid-word",
        "So the model knows where each sentence starts and ends",
        "So every word is cut into exactly the same number of pieces",
        "So rare pieces are dropped and the whole model stays small",
      ],
      answer: 0,
      why: [
        "Correct: {{s.first}} can only begin a word and {{s.last}} can only end one, while the plain pieces pla and ing can sit anywhere in a word. Without markers the cases look alike.",
        "Not correct: sentence start and end markers belong to n-gram language models. The < and > here mark the edges of a single word.",
        "Not correct: longer words still give more pieces. {{s.word}} gives {{count}} and {{s.word3}} gives {{wh.count}}.",
        "Not correct: the markers add pieces, such as {{s.first}} and {{s.last}}. They remove none, so they do not shrink the model.",
      ],
    },
    {
      q: "With the markers added, {{s.word}} has {{en.a}} distinct pieces, {{s.word2}} has {{en.b}}, and they share {{en.shared}}. What is the Jaccard overlap of the two piece sets?",
      options: [
        "{{f.jac.longer}}: shared over the pieces of the longer word",
        "{{f.en.jaccard}}: shared over the distinct pieces of both words",
        "{{f.jac.shorter}}: shared over the pieces of the shorter word",
        "{{f.jac.sum}}: shared over both words' piece counts added up",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.jac.longer}} divides by the {{en.a}} pieces of {{s.word}} alone. The union also counts the pieces only {{s.word2}} has.",
        "Correct: the two words have {{en.a}} + {{en.b}} - {{en.shared}} = {{en.union}} distinct pieces, so the overlap is {{en.shared}} / {{en.union}} = {{f.en.jaccard}}.",
        "Not correct: {{f.jac.shorter}} divides by the {{en.b}} pieces of {{s.word2}} alone. Pieces only the other word has are left out of the count.",
        "Not correct: {{f.jac.sum}} divides by {{en.a}} + {{en.b}} = {{en.pairSum}}, which counts each of the {{en.shared}} shared pieces twice.",
      ],
    },
    {
      q: "Cut {{input.word}} into pieces of {{input.n}} characters after adding the markers < and >. How many pieces does FastText get?",
      compute: true,
      options: [
        "No markers added",
        "Only the start marker added",
        "Both markers added",
        "One piece for each letter",
      ],
      answer: 2,
      why: [
        "Not correct: {{alt.plain}} comes from the plain word, {{alt.letters}} - {{input.n}} + 1 = {{alt.plain}}. The markers add two characters and two pieces.",
        "Not correct: {{alt.oneSided}} wraps only the start, which gives {{alt.oneSidedChars}} characters and {{alt.oneSidedChars}} - {{input.n}} + 1 = {{alt.oneSided}}. Both ends need a marker.",
        "Correct: with both markers the word has {{alt.letters}} + 2 = {{alt.chars}} characters, so {{alt.chars}} - {{input.n}} + 1 = {{alt.right}} pieces.",
        "Not correct: {{alt.letters}} is one piece per letter, which is a window of one character, not {{input.n}}.",
      ],
    },
  ],
  // Exam numbers are {{placeholders}} filled from app/src/subjects/u2-4-5.js.
  exam: [
    {
      prompt: "FastText n-grams. (5 marks)",
      parts: [
        {
          ask: "FastText cuts a word into character n-grams of length {{n}}, after wrapping it in the markers < and >. List the n-grams of {{s.word3}} and count them.",
          marks: 5,
          answer:
            "With the markers the word reads {{s.whereWrapped}}, which has {{wh.chars}} characters. The n-grams are {{s.whereMarked}}. Count: {{wh.chars}} - {{n}} + 1 = {{wh.count}}.",
          check: {
            label: "Number of n-grams (1 number)",
            expectedKey: "whereCount",
            steps: [
              "Wrap the word in the markers: {{s.whereWrapped}} has {{wh.chars}} characters.",
              "A window of {{n}} characters stops once for each position, which is the marked length minus {{n}} plus 1.",
            ],
          },
        },
      ],
    },
  ],
  data: {
    words: ["playing", "played", "where"],
    n: 3,
    nepali: ["नेपाल", "नेपालमा", "नेपाली"],
    computed: {
      playingPlain: "charNgrams('playing', 3, 3): pla, lay, ayi, yin, ing (5)",
      playingMarked: "charNgrams('playing', 3, 3, {boundary:true}): 7 pieces",
      whereMarked: "charNgrams('where', 3, 3, {boundary:true}): <wh, whe, her, ere, re> (5)",
      overlapEnglish: "ngramOverlap('playing', 'played', 3, 3, {boundary:true}): shared 3, union 10, jaccard 0.3",
      overlapNepali: "ngramOverlap('नेपाल', 'नेपालमा', 3, 3, {boundary:true}): shared 4, union 8, jaccard 0.5",
    },
  },
};
