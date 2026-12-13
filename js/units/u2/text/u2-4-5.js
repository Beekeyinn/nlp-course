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
      pitfalls: [
        {
          lead: "Markers change the count.",
          text: "playing has 5 trigrams without markers and 7 with < and >. Some presentations use no markers; the standard form does. Say which.",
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
