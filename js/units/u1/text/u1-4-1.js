// 1.4.1 Semantics and pragmatics. Plain data, no DOM.
const T = String.raw;

export const subject = {
  id: "u1-4-1",
  title: "Semantics and pragmatics",
  theory: [
    {
      label: "Meaning versus use",
      points: [
        "Semantics studies what words and sentences mean, apart from who says them.",
        "Pragmatics studies what a speaker means by saying them in a context.",
        "The dog barked has one semantic content, but I'm cold said to a host can mean close the window.",
      ],
      pitfalls: [
        {
          lead: "A literal answer can be the wrong answer.",
          text: "Can you pass the salt? answered with Yes is correct semantically and wrong pragmatically. Ask what the speaker wants, not only what the words say.",
        },
      ],
      figure: "Two stacked layers: literal meaning below, speaker intent above, linked by an arrow labelled context.",
    },
    {
      label: "Lexical semantics: word senses",
      points: [
        "Lexical semantics is the meaning of single words.",
        "One spelling can carry several senses: bank is a lender or a river edge.",
        "Polysemy means related senses, such as head of a body and head of a company.",
        "A lexical database such as WordNet lists the senses.",
      ],
      pitfalls: [
        {
          lead: "Polysemy is not homonymy.",
          text: "Calling every shared spelling polysemy hides the split: related senses are polysemy, unrelated ones (the two banks) are homonymy, and a system treats them differently.",
        },
      ],
      figure: "Word bank with two sense bubbles, each with a gloss, and a pair head with two related senses below.",
    },
    {
      label: "Sense relations",
      points: [
        "Synonyms have close meaning (big, large); antonyms are opposites (hot, cold).",
        "A hypernym is a more general word: animal is a hypernym of dog, and dog is a hyponym of animal.",
        "These relations are the links inside WordNet.",
      ],
      figure: "Small tree: animal at the top, dog and cat below it, with synonym and antonym links drawn sideways.",
    },
    {
      label: "Compositional semantics",
      points: [
        "Compositional semantics builds the meaning of a sentence from the meanings of its parts and how they are combined.",
        "Dog bites man and man bites dog use the same words but mean different things, because the structure differs.",
        "Idioms such as kick the bucket break the rule.",
      ],
      pitfalls: [
        {
          lead: "Idioms do not compose.",
          text: "Translating kick the bucket word by word loses the meaning. Word-by-word meaning fails when a phrase has a fixed sense.",
        },
      ],
      figure: "Two parse trees for dog bites man and man bites dog, with the roles agent and patient coloured differently.",
    },
    {
      label: "Semantic ambiguity",
      points: [
        "Even with the words and structure fixed, meaning can vary.",
        "Every student read a book may mean one shared book or a different book each; this is scope ambiguity.",
        "Context dependence adds more: the same sentence means different things in different situations.",
      ],
      formula: T`B_{\text{shared}}=1,\qquad B_{\text{each}}=s,\qquad B_{\text{each}}-B_{\text{shared}}=s-1`,
      inWords: "the shared reading needs one book, the book-each reading needs one per student, so it needs s − 1 more books.",
      symbols: [
        { sym: "$B_{\\text{shared}}$", means: "number of different books the one-shared-book reading needs" },
        { sym: "$B_{\\text{each}}$", means: "number of different books the book-for-each-student reading needs" },
        { sym: "$s$", means: "number of students in the class" },
      ],
      figure: "Two diagrams for Every student read a book: one book shared by all students, and one book per student.",
    },
    {
      label: "Entailment",
      points: [
        "Sentence A entails sentence B if B must be true whenever A is true.",
        "Asha bought a red car entails Asha bought a car, but not the reverse.",
        "Natural language inference labels a pair entailment, contradiction or neutral.",
        "If entailment holds both ways, the sentences are paraphrases.",
      ],
      pitfalls: [
        {
          lead: "Entailment goes one way.",
          text: "red car entails car, not the other way round. Do not call a one-way relation a paraphrase.",
        },
      ],
      figure: "Three pair cards labelled entailment, contradiction, neutral, each with an example premise and hypothesis.",
    },
    {
      label: "Pragmatics: implicature",
      points: [
        "An implicature is meaning beyond the words.",
        "Some students passed suggests that not all did, though it is still true if all did.",
        "Can you pass the salt? is literally a question and in use a request, an indirect speech act.",
        "Implicatures can be cancelled; entailments cannot.",
      ],
      pitfalls: [
        {
          lead: "Implicature is not entailment.",
          text: "Some students passed implies not all did, yet adding in fact all of them did causes no contradiction. If the extra meaning can be cancelled, it is an implicature.",
        },
      ],
      figure: "Utterance with two lines under it: what it says, in blue, and what it implies, in grey; a cancel button removes the implied line.",
    },
    {
      label: "Pragmatics: deixis and speech acts",
      points: [
        "Deictic words point at the situation: I, you, here, now, that.",
        "Their referent changes with speaker, place and time.",
        "A speech act is what an utterance does: it can assert, ask, request, promise or declare.",
        "A system that answers only the literal question often fails the speaker.",
      ],
      figure: "Same sentence I am here now said by two speakers at two places and times, with the pointing words resolved differently.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u1-4-1.js. Plain quotes: no TeX here.
  intuition: {
    text: "A teacher says: some of the {{students}} students passed. You also hear an extra message, not all passed. Now she adds: in fact all {{students}} did. Nothing clashes, so that message was only implied. Add instead: in fact none did. Now the sentence itself breaks, because it also entails that at least one student passed. Implied meaning can be cancelled; entailed meaning cannot.",
    figure: "Three radio choices for what the teacher adds (nothing, all of them did, none did) and two meaning rows under the sentence: not all passed (implied) and at least one passed (entailed). Each row prints its state in words: heard, cancelled with no clash, still true, holds or broken. Border style repeats the state; a live line gives the verdict.",
  },
  workItOut: {
    kind: "walk",
    question: T`The sentence {{s.sentence}} is said of a class of {{students}} students. Name the kind of ambiguity it has, state its {{readings}} readings in words, and find how many different books each reading needs and how many more books the second reading needs than the first.`,
    steps: [
      {
        label: "Fix the sentence and name the ambiguity",
        calc: "Every student read a book\n{{students}} students are in the class\nKind of ambiguity: scope",
        why: "The words and the structure stay fixed, so the readings differ only in whether a book is chosen once or again for every student: that is scope.",
      },
      {
        label: "Reading 1: one shared book",
        formula: T`B_{\text{shared}}=1`,
        inWords: "the shared reading needs just one book, whatever the class size.",
        calc: "all {{students}} students read the same book\nbooks needed: {{shared}}",
        why: "Here the word a points to one book that everybody read.",
      },
      {
        label: "Reading 2: a book each",
        formula: T`B_{\text{each}}=s`,
        inWords: "each student reads a different book, so the number of books equals the number of students.",
        calc: "every student read a different book\nbooks needed: {{each}}",
        why: "Each student has a different book, so the count is one book per student, however large the class.",
      },
      {
        label: "Compare the readings",
        formula: T`B_{\text{each}}-B_{\text{shared}}=s-1`,
        inWords: "the extra books are the book-each count minus the shared count, which is one fewer than the number of students.",
        calc: "{{each}} − {{shared}} = {{extra}} more books in reading 2",
        why: "One sentence makes two different claims about the world, so a system needs context to choose.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the sentence: it has {{words}} words." },
      { caption: "The structure fixes who did what: the students are the readers and a book is what was read." },
      { caption: "The literal meaning still allows {{readings}} readings: {{shared}} shared book, or {{each}} books with one each." },
      { caption: "Context adds a clue: the teacher handed one novel to the whole class." },
      { caption: "The clue keeps the shared reading, so all {{students}} students read {{shared}} book." },
    ],
  },
  check: [
    {
      q: "Which pair of uses is the best example of polysemy (related meanings of one word)?",
      options: [
        "bank for money and bank of a river",
        "head of a body and head of a company",
        "bat the animal and bat in cricket",
        "lead the metal and lead meaning to guide",
      ],
      answer: 1,
      why: [
        "Not correct: the two banks are unrelated senses that only share a spelling, which is homonymy.",
        "Correct: both heads share the idea of the top or the control, so the senses are related. That is polysemy.",
        "Not correct: the animal and the cricket bat are unrelated senses that only share a spelling, which is homonymy.",
        "Not correct: the metal and the verb to guide have no shared idea; they only share a spelling, which is homonymy.",
      ],
    },
    {
      q: "Which pair shows entailment, with the first sentence entailing the second?",
      options: [
        "The cat sat on the mat. / The mat sat on the cat.",
        "Asha bought a car. / Asha bought a red car.",
        "Asha bought a red car. / Asha bought a car.",
        "Asha might buy a car. / Asha bought a car.",
      ],
      answer: 2,
      why: [
        "Not correct: swapping cat and mat changes who sat on what, so the second sentence does not follow from the first.",
        "Not correct: entailment goes one way. A car need not be red, so the second sentence does not follow.",
        "Correct: whenever a red car was bought, a car was bought. The first entails the second, but not the reverse.",
        "Not correct: might buy only states a possibility, so it does not make the purchase true.",
      ],
    },
    {
      q: "A friend asks Can you pass the salt? and you answer Yes without moving. What went wrong?",
      options: [
        "You picked the wrong sense of pass, which has several lexical senses.",
        "You attached a prepositional phrase to the wrong word when parsing.",
        "You resolved the deictic word you to the wrong person in the room.",
        "You answered the literal question and missed the request behind it.",
      ],
      answer: 3,
      why: [
        "Not correct: the sense of pass is clear. The trouble is that a question about ability was meant as a request.",
        "Not correct: the sentence has no prepositional phrase to attach, so parsing is not the problem.",
        "Not correct: you points to the listener and was resolved correctly. The trouble is the purpose of the question.",
        "Correct: literally the sentence asks about ability, but in use it requests the salt. That is an indirect speech act, a pragmatic meaning.",
      ],
    },
    {
      q: "A speaker says Some students passed, then adds In fact all of them did. Nothing is contradicted. What does that show about the extra message not all passed?",
      options: [
        "An implicature: extra meaning that can be cancelled without contradiction.",
        "An entailment: extra meaning that must hold whenever the sentence is true.",
        "A paraphrase: a second sentence that means exactly the same as the first.",
        "A deictic reference: meaning that depends on who speaks, where and when.",
      ],
      answer: 0,
      why: [
        "Correct: adding that all of them passed causes no contradiction, so not all passed was only implied. Implied meaning can be cancelled.",
        "Not correct: an entailment cannot be cancelled, yet here the extra message was dropped without a clash.",
        "Not correct: a paraphrase means the same as the original, and not all passed does not say what Some students passed says.",
        "Not correct: deixis comes from words such as I or here. The extra message comes from how the sentence is used, not from such a word.",
      ],
    },
    {
      q: "Every student read a book has two readings: in one, all {{input.students}} students read the same book; in the other, each student read a different book. How many more distinct books does the second reading need than the first?",
      compute: true,
      options: [
        "The number of books in the shared reading",
        "The book-each total minus the shared book",
        "The book-each total",
        "The book-each total plus the shared book",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.once}} is the number of books in the shared reading. The question asks for how many more the second reading needs.",
        "Correct: the book-each reading needs {{input.students}} books and the shared reading needs {{shared}}, so it needs {{input.students}} minus {{shared}}, which is {{alt.right}} more.",
        "Not correct: {{alt.each}} is the whole book-each total. The shared reading already supplies {{shared}} of those books, so the difference is smaller.",
        "Not correct: {{alt.plus}} adds the shared book to the {{alt.each}} instead of taking it away.",
      ],
    },
  ],
};
