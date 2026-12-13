// Topic 1.4 Check. answer = index into options.
export const check = {
  topic: "1.4",
  questions: [
    {
      q: "Which pair of uses is the best example of polysemy (related meanings of one word)?",
      options: [
        "bank (money) and bank (river)",
        "head of a body and head of a company",
        "bat (animal) and bat (cricket)",
        "lead (metal) and lead (to guide)",
      ],
      answer: 1,
      why: "The two heads share an idea of top or control. The other pairs are unrelated senses that merely share a spelling.",
    },
    {
      q: "Which pair shows entailment, with the first sentence entailing the second?",
      options: [
        "The cat sat on the mat. / The mat sat on the cat.",
        "Asha bought a red car. / Asha bought a car.",
        "Asha bought a car. / Asha bought a red car.",
        "Asha might buy a car. / Asha bought a car.",
      ],
      answer: 1,
      why: "Whenever a red car was bought, a car was bought; the reverse and the other pairs do not follow.",
    },
    {
      q: "A friend asks Can you pass the salt? and you answer Yes without moving. What went wrong?",
      options: [
        "You missed the intended request: the question is an indirect speech act.",
        "You missed a lexical ambiguity in the word pass.",
        "You misparsed the attachment of a prepositional phrase.",
        "You resolved the deictic word you wrongly.",
      ],
      answer: 0,
      why: "Literally the sentence asks about ability. In use it requests the salt, which is a pragmatic meaning.",
    },
    {
      q: "Which is a valid BIO tagging for the tokens Elon Musk founded SpaceX?",
      options: [
        "I-PER B-PER O B-ORG",
        "B-PER B-PER O B-ORG",
        "B-PER I-ORG O B-ORG",
        "B-PER I-PER O B-ORG",
      ],
      answer: 3,
      why: "An entity starts with B, continues with I of the same type, and the other options start with I, split one name in two or mix types.",
    },
    {
      q: "Simplified Lesk: the context words are river, lends, money, fisherman. Gloss 1 holds financial, institution, accepts, deposits, lends, money. Gloss 2 holds sloping, land, beside, river, stream, body, water. Which sense wins?",
      options: [
        "Sense 2, overlap 2 against 1",
        "A tie, 1 against 1",
        "Sense 1, overlap 2 against 1",
        "Sense 1, overlap 3 against 0",
      ],
      answer: 2,
      why: "Gloss 1 shares lends and money (2); gloss 2 shares only river (1).",
    },
    {
      q: "A rule says: if a review contains good, label it positive. Why does it fail on The movie is not good?",
      options: [
        "Rules cannot use the word good.",
        "The rule ignores context such as negation, and each exception needs another rule.",
        "Rule-based systems always need training data.",
        "Good is a stop word.",
      ],
      answer: 1,
      why: "Hand-written rules do not cover every context, so coverage and upkeep become the limit.",
    },
  ],
};
