// 1.4.1 Semantics and pragmatics. Plain data, no DOM.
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
};
