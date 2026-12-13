// 2.3.1 Bag of words and term frequency.
const T = String.raw;

export const subject = {
  id: "u2-3-1",
  title: "Bag of words and term frequency",
  theory: [
    {
      label: "Turn text into numbers",
      points: [
        "A model cannot read words, so each document becomes a vector with one position per vocabulary word.",
        "A bag of words fills each position with how often the word occurs in the document.",
        "It ignores the order of words.",
      ],
      figure: "A sentence dropped into a bag; word chips fall into labelled slots of a vector and each slot's number counts the chips.",
    },
    {
      label: "Counts mislead",
      points: [
        "Take three documents: “AI is useful”, “AI is changing the world”, “AI is everywhere”.",
        "AI and is appear in every document, so they say nothing about any one of them.",
        "“changing” appears once and says a lot.",
        "Raw counts treat the three words alike.",
      ],
      figure: "Three documents as rows; AI and is columns filled in every row, the column for changing filled in one row only, which is outlined.",
    },
    {
      label: "Term frequency",
      points: [
        "Term frequency scales the count by document length, so long and short documents compare fairly.",
        "In the document “cat cat dog bird”, cat occurs 2 times in 4 words, so TF(cat) = 0.5.",
        "TF divides by the total number of words in that document.",
      ],
      formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{total words in }d}`,
      inWords: "the share of this document's words that are this word.",
      pitfalls: [
        {
          lead: "Divide by words in the document.",
          text: "“cat cat dog bird” has 4 words, so TF(cat) = 2/4, not 2/3. The 3 there is the vocabulary size, and dividing by the number of documents is another wrong turn.",
        },
        {
          lead: "Counts and TF are different.",
          text: "A count is an integer. TF is a count divided by the document length, so it lies between 0 and 1. Another common convention counts the full stop as a word, so TF(the) = 2/7 there; words alone give 2/6.",
        },
      ],
      figure: "A document as a row of word tokens; the cat tokens fill half the row and a fraction 2 over 4 equals 0.5 appears.",
    },
    {
      label: "Worked example",
      points: [
        "Document: “I like NLP I like Python NLP is fun”. It has 9 words and 6 distinct ones.",
        "Counts: “I” 2, “like” 2, “NLP” 2, “Python” 1, “is” 1, “fun” 1.",
        "TF of the first three is 2/9 = 0.2222 and of the last three 1/9 = 0.1111.",
        "The TF values add up to 1.",
      ],
      figure: "The nine tokens with a count row beneath and a TF row beneath that; a sum counter reads 9 for counts and 1 for TF.",
    },
    {
      label: "What the bag throws away",
      points: [
        "A bag of words ignores order and treats every word on its own.",
        "“dog bites man” and “man bites dog” give the same vector.",
        "TF also still rewards common words; the next page weights it by how rare a word is across documents.",
      ],
      pitfalls: [
        {
          lead: "Order is lost.",
          text: "Shuffling the words of a document leaves its vector unchanged. Any task that depends on who did what to whom, such as telling a question from a statement, is out of reach of a bag.",
        },
        {
          lead: "TF alone does not find important words.",
          text: "Dropping stop words is only a patch. A domain word such as patient is frequent in every medical document and just as uninformative there, and only a weight by rarity across documents, IDF, catches it.",
        },
      ],
      figure: "Two sentences with the same words in different order drop into bags; the resulting vectors are drawn identical with an equals sign between them.",
    },
  ],
  data: {
    docs: ["I like NLP I like Python NLP is fun"],
    slideDocs: ["AI is useful.", "AI is changing the world.", "AI is everywhere."],
    orderDocs: ["dog bites man", "man bites dog"],
    catDoc: ["cat cat dog bird"],
    computed: {
      counts: "countMatrix(tokens, vocab) from js/core/tfidf.js: [2,2,2,1,1,1]",
      words: "tfidf(docs).lengths[0]: 9; tfidf(docs).V: 6",
      tf: "termFrequency(counts): [0.2222, 0.2222, 0.2222, 0.1111, 0.1111, 0.1111]",
      tfSum: "sum of tf row: 1",
      tfCat: "termFrequency(countMatrix(...))[0][0] on cat cat dog bird: 0.5",
      slideDf: "documentFrequency(counts) on slideDocs: AI 3, is 3, others 1",
      orderSame: "countMatrix(tokens of both orderDocs): identical rows",
    },
  },
};
