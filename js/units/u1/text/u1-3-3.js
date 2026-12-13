// 1.3.3 Parsing. `data` holds trees and arcs so a figure can be drawn. Indices are 1-based, head 0 = root.
const T = String.raw;

export const subject = {
  id: "u1-3-3",
  title: "Parsing: constituency and dependency",
  theory: [
    {
      label: "What parsing does",
      points: [
        "Parsing analyses a sentence's structure using a grammar.",
        "Constituency parsing groups words into nested phrases such as noun phrases (NP) and verb phrases (VP).",
        "Dependency parsing links words by grammatical relations.",
        "Uses: grammar checking, machine translation, information extraction.",
      ],
      figure: "One sentence shown twice side by side, left as nested boxes, right as arcs above the words.",
    },
    {
      label: "Constituency: nested phrases",
      points: [
        "A constituent is a group of words that acts as one unit.",
        "In The cat chased a mouse, the cat is a noun phrase (NP) and chased a mouse is a verb phrase (VP).",
        "A mouse is an NP inside that VP.",
        "The whole sentence (S) is an NP plus a VP.",
      ],
      figure: "Tree drawn top-down from data.examples[0].constituency; hovering a node highlights its words.",
    },
    {
      label: "Grammar rules",
      points: [
        "A context-free grammar (CFG) lists rewrite rules.",
        "Starting at S and applying rules builds the tree.",
        "A sentence is grammatical if some sequence of rules produces it.",
        "Three phrase rules and a short word list cover the example.",
      ],
      formula: T`S\to NP\;VP,\quad NP\to DT\;NN,\quad VP\to VBD\;NP,\qquad DT\to\text{the}\mid\text{a},\ NN\to\text{cat}\mid\text{mouse},\ VBD\to\text{chased}`,
      inWords: "each rule says the symbol on the left can be rewritten as the symbols on the right; applying them from S downwards grows the tree.",
      figure: "Rule list on the left; the tree grows node by node as each rule is applied, with the current rule highlighted.",
    },
    {
      label: "Dependency: heads and dependents",
      points: [
        "Dependency parsing drops phrase labels and links words directly.",
        "Every word except one has a head; the exception, the root, is usually the main verb.",
        "Here chased is the root; cat is its subject (nsubj) and mouse its object (obj).",
        "Each The and a depends on its noun as a determiner (det).",
      ],
      pitfalls: [
        {
          lead: "Draw arrows from head to dependent.",
          text: "chased to cat, not cat to chased, and label each arc. Some books draw it the other way, so say which convention you use.",
        },
        {
          lead: "Label sets differ.",
          text: "Universal Dependencies writes obj where older Stanford labels write dobj. Name the set you use.",
        },
      ],
      figure: "Words in a row with labelled arcs drawn above from data.examples[0].dependency; the root arrow comes from above.",
    },
    {
      label: "Count the arcs",
      points: [
        "Arcs run from head to dependent: chased to cat (nsubj), cat to The (det), chased to mouse (obj), mouse to a (det).",
        "Five words give four arcs plus the root.",
        "In general n words give n − 1 arcs, because every word except the root has exactly one head.",
      ],
      pitfalls: [
        {
          lead: "Count the root separately.",
          text: "n words give n − 1 head-dependent arcs plus a root marker. 5 words: 4 arcs. Each word has exactly one head and there are no loops.",
        },
      ],
      formula: T`\#\text{arcs}=n-1\ \ (\text{plus one root marker})`,
      inWords: "every word except the root has exactly one head, so the arcs number one fewer than the words.",
      figure: "The same arcs drawn one by one with a counter reading 1 of 4, 2 of 4, 3 of 4, 4 of 4.",
    },
    {
      label: "Compare the two views",
      points: [
        "Constituency asks which words group together and names the phrases.",
        "Dependency asks which word modifies which, and has no phrase nodes.",
        "So dependency is simpler and copes well with free word order.",
        "Marking a head in each phrase turns a constituency tree into a dependency tree.",
      ],
      pitfalls: [
        {
          lead: "The two trees are different objects.",
          text: "Constituency has phrase nodes (NP, VP) with words at the leaves. Dependency has only words, joined by labelled arcs. A dependency parse contains no NP.",
        },
      ],
      figure: "Two-column comparison: left tree with phrase nodes, right arcs; matching words linked by a thin line.",
    },
    {
      label: "Ambiguity: where does the phrase attach?",
      points: [
        "I saw the man with the telescope has two valid trees.",
        "If with the telescope attaches to the verb phrase, I used the telescope to see him.",
        "If it attaches to the noun phrase, the man holds it.",
        "The words are identical; only the attachment differs.",
      ],
      pitfalls: [
        {
          lead: "Ambiguity sits in the attachment.",
          text: "Do not just say the sentence has two meanings. Show both trees; the difference is where the prepositional phrase attaches.",
        },
      ],
      formula: T`VP\to VP\;PP\qquad\text{or}\qquad NP\to NP\;PP`,
      inWords: "the same prepositional phrase can hang from the verb phrase or from the noun phrase, and the grammar allows both.",
      figure: "Two trees for the same words, the PP node highlighted in a different position in each, with the paraphrase under each tree.",
    },
    {
      label: "Choosing between trees",
      points: [
        "A parser needs extra knowledge to choose between trees.",
        "A probabilistic CFG gives each rule a probability and keeps the tree with the highest product.",
        "Neural parsers learn which attachment is likely from data.",
        "In dependency terms the whole ambiguity is one head: telescope hangs from saw or from man.",
      ],
      figure: "Dependency arcs for both readings; only the arc into telescope moves, from saw to man.",
    },
  ],
  exam: [
    {
      prompt: "Explain the difference between constituency parsing and dependency parsing, and parse a sentence both ways. (10 marks)",
      parts: [
        {
          ask: "Define constituency parsing and dependency parsing in one sentence each.",
          marks: 3,
          answer:
            "Constituency parsing groups words into nested phrases (NP, VP, S) and gives a phrase-structure tree. Dependency parsing links each word to its head with a labelled grammatical relation and has no phrase nodes.",
        },
        {
          ask: "Draw the dependency parse of Dogs chase small cats. Give the root and every head-to-dependent arc with its relation.",
          marks: 4,
          answer:
            "Root: chase. Arcs: chase to Dogs (nsubj); chase to cats (obj); cats to small (amod). Four words give three arcs plus the root.",
        },
        {
          ask: "Write the constituency parse of the same sentence as a bracketed string.",
          marks: 3,
          answer: "(S (NP (NNS Dogs)) (VP (VBP chase) (NP (JJ small) (NNS cats))))",
        },
      ],
    },
  ],
  data: {
    examples: [
      {
        id: "cat-mouse",
        sentence: "The cat chased a mouse",
        tokens: ["The", "cat", "chased", "a", "mouse"],
        pos: ["DT", "NN", "VBD", "DT", "NN"],
        constituency: "(S (NP (DT The) (NN cat)) (VP (VBD chased) (NP (DT a) (NN mouse))))",
        cfg: ["S -> NP VP", "NP -> DT NN", "VP -> VBD NP", "DT -> the | a", "NN -> cat | mouse", "VBD -> chased"],
        dependency: {
          root: 3,
          arcs: [
            { head: 3, dep: 2, rel: "nsubj" },
            { head: 2, dep: 1, rel: "det" },
            { head: 3, dep: 5, rel: "obj" },
            { head: 5, dep: 4, rel: "det" },
          ],
        },
      },
      {
        id: "dogs-chase",
        sentence: "Dogs chase small cats",
        tokens: ["Dogs", "chase", "small", "cats"],
        pos: ["NNS", "VBP", "JJ", "NNS"],
        constituency: "(S (NP (NNS Dogs)) (VP (VBP chase) (NP (JJ small) (NNS cats))))",
        dependency: {
          root: 2,
          arcs: [
            { head: 2, dep: 1, rel: "nsubj" },
            { head: 2, dep: 4, rel: "obj" },
            { head: 4, dep: 3, rel: "amod" },
          ],
        },
      },
    ],
    ambiguity: {
      sentence: "I saw the man with the telescope",
      tokens: ["I", "saw", "the", "man", "with", "the", "telescope"],
      cfg: ["S -> NP VP", "NP -> PRP | DT NN | NP PP", "VP -> VBD NP | VP PP", "PP -> IN NP"],
      readings: [
        {
          id: "verb-attach",
          paraphrase: "I used the telescope to see the man.",
          constituency: "(S (NP (PRP I)) (VP (VP (VBD saw) (NP (DT the) (NN man))) (PP (IN with) (NP (DT the) (NN telescope)))))",
          dependency: {
            root: 2,
            arcs: [
              { head: 2, dep: 1, rel: "nsubj" },
              { head: 2, dep: 4, rel: "obj" },
              { head: 4, dep: 3, rel: "det" },
              { head: 2, dep: 7, rel: "obl" },
              { head: 7, dep: 5, rel: "case" },
              { head: 7, dep: 6, rel: "det" },
            ],
          },
        },
        {
          id: "noun-attach",
          paraphrase: "I saw the man who had the telescope.",
          constituency: "(S (NP (PRP I)) (VP (VBD saw) (NP (NP (DT the) (NN man)) (PP (IN with) (NP (DT the) (NN telescope))))))",
          dependency: {
            root: 2,
            arcs: [
              { head: 2, dep: 1, rel: "nsubj" },
              { head: 2, dep: 4, rel: "obj" },
              { head: 4, dep: 3, rel: "det" },
              { head: 4, dep: 7, rel: "nmod" },
              { head: 7, dep: 5, rel: "case" },
              { head: 7, dep: 6, rel: "det" },
            ],
          },
        },
      ],
    },
  },
};
