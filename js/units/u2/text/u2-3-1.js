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
      formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d}`,
      inWords: "the share of this document's words that are this word.",
      symbols: [
        { sym: "$\\mathrm{TF}(t,d)$", means: "term frequency: how prominent word t is in document d" },
        { sym: "$t$", means: "the word (term) we are scoring" },
        { sym: "$d$", means: "the document we are looking at" },
        { sym: "$\\text{count of }t\\text{ in }d$", means: "how many times t appears in d" },
      ],
      pitfalls: [
        {
          lead: "Divide by words in the document.",
          text: "“cat cat dog bird” has 4 words, so TF(cat) = 2/4, not 2/3. The 3 there is the vocabulary size, and dividing by the number of documents is another wrong turn.",
        },
        {
          lead: "Counts and TF are different.",
          text: "A count is an integer. TF is a count divided by the document length, so it lies between 0 and 1. Another common convention counts the full stop as a word: in “the cat sat on the mat.” that gives 7 tokens and TF(the) = 2/7, while counting words alone gives 6 words and TF(the) = 2/6.",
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-3-1.js.
  intuition: {
    text: "A bag of words counts how often each word occurs and forgets the order. The document “{{s.doc}}” has {{words}} words but only {{vocabSize}} distinct ones, so its vector has {{vocabSize}} slots. Dividing each count by {{words}} gives the term frequency: {{f.tfMost}} for a word seen {{mostCount}} times, {{f.tfLeast}} for a word seen once. Edit the document, or reverse its word order, and watch the slots.",
    figure: "A text box holding the document and a button that reverses the word order. A table with one row per distinct word shows its count, its term frequency and a bar of that share. The last row totals the counts and the shares. An empty document shows a short message instead of the table.",
  },
  workItOut: {
    kind: "calc",
    question: T`A document reads “{{s.doc}}”. Split it into words, list the distinct words and count each one. Find the term frequency of every word to four decimals, then check that the counts add up to the document length and the TF values to one. Divide by the number of words, not the number of distinct words.`,
    steps: [
      {
        label: "Split the document into words",
        calc: T`document: “{{s.doc}}”
words: {{s.words}}
$N$ = {{words}} words`,
        why: "The number of words is the length every count will be divided by.",
      },
      {
        label: "List the distinct words",
        calc: T`distinct: {{s.vocab}}
$V$ = {{vocabSize}} words`,
        why: "Each distinct word gets one slot in the vector.",
      },
      {
        label: "Count each word",
        calc: T`{{s.shown.0}}: {{counts.0}}   {{s.shown.1}}: {{counts.1}}   {{s.shown.2}}: {{counts.2}}
{{s.shown.3}}: {{counts.3}}   {{s.shown.4}}: {{counts.4}}   {{s.shown.5}}: {{counts.5}}`,
        why: "The vector is these six counts, in slot order, and nothing about where the words stood.",
      },
      {
        label: "Divide each count by the length",
        formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d}`,
        inWords: "take the count of one word and divide it by the number of words in the whole document. Do it for each word.",
        calc: T`divide by $N$ = {{words}} words
$\mathrm{TF}$({{s.shown.0}}) = {{counts.0}} / {{words}} = {{f.tf.0}}
$\mathrm{TF}$({{s.shown.1}}) = {{counts.1}} / {{words}} = {{f.tf.1}}
$\mathrm{TF}$({{s.shown.2}}) = {{counts.2}} / {{words}} = {{f.tf.2}}
$\mathrm{TF}$({{s.shown.3}}) = {{counts.3}} / {{words}} = {{f.tf.3}}
$\mathrm{TF}$({{s.shown.4}}) = {{counts.4}} / {{words}} = {{f.tf.4}}
$\mathrm{TF}$({{s.shown.5}}) = {{counts.5}} / {{words}} = {{f.tf.5}}`,
        why: "The divisor is all {{words}} words, repeats included, not the {{vocabSize}} distinct ones. A word seen twice gets twice the share of a word seen once.",
      },
      {
        label: "Check the totals",
        formula: T`\sum_t\text{count of }t=\text{words in }d\qquad\sum_t \mathrm{TF}(t,d)=1`,
        inWords: "adding the counts of all the words gives the length of the document, and adding all the shares gives one.",
        calc: T`{{counts.0}} + {{counts.1}} + {{counts.2}} + {{counts.3}} + {{counts.4}} + {{counts.5}} = {{countSum}}
counts add up to {{countSum}}, the length of the document
{{f.tf.0}} + {{f.tf.1}} + {{f.tf.2}} + {{f.tf.3}} + {{f.tf.4}} + {{f.tf.5}} = {{f.tfSumHand}}
TF values add up to {{f.tfSum}}`,
        why: "The shares of one document always add up to 1. Adding the printed four-decimal values gives {{f.tfSumHand}}, a last-digit gap against the exact {{f.tfSum}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Split the document into its {{words}} words, in the order they stand." },
      { caption: "Give each of the {{vocabSize}} distinct words a slot and count it: {{counts.0}}, {{counts.1}}, {{counts.2}}, {{counts.3}}, {{counts.4}}, {{counts.5}}." },
      { caption: "Divide each count by {{words}}: a word seen {{mostCount}} times gets {{f.tfMost}}, a word seen once gets {{f.tfLeast}}." },
      { caption: "Check the totals: the counts add up to {{countSum}} and the TF values to {{f.tfSum}}." },
    ],
  },
  check: [
    {
      q: "“dog bites man” and “man bites dog” are turned into bag-of-words vectors. What does that show?",
      options: [
        "The vectors differ, because the two sentences have a different word order.",
        "The vectors are identical, so a bag of words cannot see word order.",
        "The vectors differ only in the first slot, where the word dog is counted.",
        "The vectors cannot be built, because both sentences use the same three words.",
      ],
      answer: 1,
      why: [
        "Not correct: a bag of words records only how often each word occurs, and each of the {{orderVocabSize}} words occurs once in both sentences, so the order never reaches the vector.",
        "Correct: both sentences give the counts [{{orderCountsA.0}}, {{orderCountsA.1}}, {{orderCountsA.2}}] over the same {{orderVocabSize}} slots, so the vectors are identical and who bites whom is lost.",
        "Not correct: every slot holds the same count in both vectors, so they differ in no slot at all, not even the first.",
        "Not correct: sharing words is no obstacle; a vector is built from one count per word, and the same words simply give the same counts.",
      ],
    },
    {
      q: "In the document “{{s.doc}}” the word like occurs {{askCount}} times among {{words}} words, {{vocabSize}} of them distinct. What is its term frequency?",
      options: [
        "{{askCount}}: the raw count, left as it is, with no division at all",
        "{{f.askOverVocab}}: the count divided by the number of distinct words",
        "{{f.tfAsk}}: the count divided by the number of words in the document",
        "{{f.askPresence}}: one divided by the number of words, counting the word once",
      ],
      answer: 2,
      why: [
        "Not correct: {{askCount}} is the raw count. TF divides the count by the length of the document, so it is a share between 0 and 1.",
        "Not correct: {{f.askOverVocab}} divides by the {{vocabSize}} distinct words. TF divides by all {{words}} words of the document, repeats included.",
        "Correct: {{askCount}} occurrences out of {{words}} words give {{askCount}} / {{words}} = {{f.tfAsk}}.",
        "Not correct: {{f.askPresence}} counts the word once, as if it occurred a single time. TF uses its real count, {{askCount}}, over {{words}} words.",
      ],
    },
    {
      q: "Why does term frequency divide each count by the number of words in the document?",
      options: [
        "So that a long document and a short one can be compared fairly.",
        "So that rare words get a larger weight than common words.",
        "So that the order of the words is kept in the vector.",
        "So that words such as the and is are removed from the document.",
      ],
      answer: 0,
      why: [
        "Correct: a count grows with the length of a document, so a share of the length puts documents of any size on one scale.",
        "Not correct: weighting rare words is the job of IDF, which looks across documents. TF looks only inside one document.",
        "Not correct: dividing changes the size of every number but leaves the bag blind to order; counts never record where a word stood.",
        "Not correct: dividing removes no word. The and is keep a share like any other word, and dropping them is a separate step.",
      ],
    },
    {
      q: "In the documents “AI is useful”, “AI is changing the world” and “AI is everywhere”, why does the count of AI say little about any one of them?",
      options: [
        "AI occurs in only one of the documents, so it cannot be compared across them.",
        "A bag of words lower-cases every word, so the count of AI is lost.",
        "AI always has the largest count in a document, so it hides all the other words.",
        "AI occurs in all {{slideN}} documents with the same count, so it separates none.",
      ],
      answer: 3,
      why: [
        "Not correct: AI occurs in all {{slideDfAi}} documents, not in one. The word changing is the one that occurs in only {{slideDfChanging}}.",
        "Not correct: lower-casing only makes AI and ai count together. The count of AI stays in the vector; the trouble is that it is the same in every document.",
        "Not correct: here AI occurs once in each document, no more often than any other word, so it hides nothing. Its fault is that every document has it.",
        "Correct: AI is in all {{slideDfAi}} documents with count one, so it separates none of them, while changing, in one document only, says far more.",
      ],
    },
    {
      q: "For the document “{{input.doc}}”, what is the term frequency of the word “{{input.word}}”?",
      compute: true,
      options: [
        "One divided by the number of distinct words",
        "The count divided by the number of words in the document",
        "The count divided by the number of distinct words",
        "The count itself, with no division",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.share}} is one over the {{alt.vocab}} distinct words. It counts the word once, however often it occurs; here it occurs {{alt.count}} times.",
        "Correct: {{alt.count}} occurrences out of {{alt.words}} words give {{alt.count}} / {{alt.words}} = {{f.alt.tf}}.",
        "Not correct: {{f.alt.overVocab}} divides by the {{alt.vocab}} distinct words. TF divides by all {{alt.words}} words, repeats included.",
        "Not correct: {{alt.count}} is the raw count. TF divides it by the number of words, so it is a share and never larger than 1.",
      ],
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
