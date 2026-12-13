// Topic 1.3 Check. answer = index into options.
export const check = {
  topic: "1.3",
  questions: [
    {
      q: "In She/PRP reads/VBZ long/JJ reports/NNS quickly/RB, how many nouns and verbs are there (tags starting with NN and VB)?",
      options: ["1 noun and 1 verb", "2 nouns and 1 verb", "1 noun and 2 verbs", "0 nouns and 1 verb"],
      answer: 0,
      why: "reports (NNS) is the only noun and reads (VBZ) the only verb; PRP, JJ and RB are neither.",
    },
    {
      q: "In an HMM tagger, which statement about the two tables is correct?",
      options: [
        "P(tag | previous tag) is the emission and P(word | tag) is the transition.",
        "P(tag | previous tag) is the transition and P(word | tag) is the emission.",
        "Both are transition probabilities.",
        "Both are emission probabilities.",
      ],
      answer: 1,
      why: "Transitions move between hidden tags; emissions are the words each tag produces.",
    },
    {
      q: "A sentence has T = 10 words and the tagger has N = 3 tags. About how many steps does Viterbi take, and how many paths would brute force check?",
      options: ["90 steps, 59,049 paths", "30 steps, 59,049 paths", "90 steps, 90 paths", "59,049 steps, 90 paths"],
      answer: 0,
      why: "Viterbi takes about $T \\times N^{2} = 10 \\times 9 = 90$ steps; brute force checks $N^{T} = 3^{10}$ = 59,049 paths.",
    },
    {
      q: "In the Viterbi table the best score in the last column belongs to NN. What does that tell you?",
      options: [
        "NN is the best tag for every word.",
        "The best path ends in NN; the earlier tags come from following the back-pointers.",
        "The sentence has exactly one noun.",
        "Every other path has probability 0.",
      ],
      answer: 1,
      why: "The last column picks only the final tag. The back-pointers recover the tags before it.",
    },
    {
      q: "A dependency parse of a five-word sentence has how many head-to-dependent arcs, not counting the root marker?",
      options: ["3", "4", "5", "6"],
      answer: 1,
      why: "Every word except the root has exactly one head, so there are n − 1 = 4 arcs.",
    },
    {
      q: "In I saw the man with the telescope, which reading comes from attaching with the telescope to the verb phrase?",
      options: [
        "The man has the telescope.",
        "I used the telescope to see the man.",
        "The telescope saw the man.",
        "The sentence is ungrammatical.",
      ],
      answer: 1,
      why: "Attached to saw, the phrase says how the seeing happened. Attached to man, it says which man.",
    },
  ],
};
