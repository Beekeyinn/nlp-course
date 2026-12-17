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
      symbols: [
        { sym: "$S$", means: "the sentence, the start symbol" },
        { sym: "$NP$", means: "noun phrase" },
        { sym: "$VP$", means: "verb phrase" },
        { sym: "$DT$", means: "determiner, such as the or a" },
        { sym: "$NN$", means: "common noun" },
        { sym: "$VBD$", means: "past-tense verb" },
        { sym: "$\\to$", means: "can be rewritten as" },
        { sym: "$\\mid$", means: "or: a choice between alternatives" },
      ],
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
      symbols: [
        { sym: "$\\#\\text{arcs}$", means: "number of dependency arcs, one per head-dependent link" },
        { sym: "$n$", means: "number of words in the sentence" },
      ],
      figure: "The same arcs drawn one by one with a counter reading 1 of 4, 2 of 4, 3 of 4, 4 of 4.",
    },
    {
      label: "Compare the two views",
      points: [
        "Constituency asks which words group together and names the phrases.",
        "Dependency asks which word modifies which, and has no phrase nodes.",
        "Dependency is simpler, and it copes well with free word order.",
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
      symbols: [
        { sym: "$VP$", means: "verb phrase" },
        { sym: "$NP$", means: "noun phrase" },
        { sym: "$PP$", means: "prepositional phrase" },
        { sym: "$\\to$", means: "can be rewritten as" },
      ],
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
          check: {
            label: "Number of arcs (root not counted), then the root's position (2 numbers)",
            expectedKey: "dogsArcsRoot",
            steps: [
              "Count the words: {{dogsWords}}. Every word except the root has one head, so n − 1 arcs.",
              "The root is the main verb. Count its position from 1.",
            ],
          },
        },
        {
          ask: "Write the constituency parse of the same sentence as a bracketed string.",
          marks: 3,
          answer: "(S (NP (NNS Dogs)) (VP (VBP chase) (NP (JJ small) (NNS cats))))",
        },
      ],
    },
  ],
  // New site fields (the old site ignores them). {{placeholders}} fill from app/src/subjects/u1-3-3.js.
  intuition: {
    text: "One sentence, {{s.sentence}}, can be drawn two ways. As a phrase tree, words group into nested phrases: {{phrases}} phrase nodes sit over {{words}} words. As dependency arcs, each word points to its head: {{arcs}} arcs, plus a root marker on {{s.root}}. Switch the view and the sentence to see what each drawing counts.",
    figure:
      "Two groups of radio buttons: the sentence (The cat chased a mouse, or Dogs chase small cats) and the view (phrase tree or dependency arcs). The phrase tree shows square boxes for phrases and dashed pills for word tags with the words below, plus the same tree as a nested list. The arc view shows labelled arrows from head to dependent above the words, plus a table of the arcs. A live line states the counts.",
  },
  workItOut: {
    kind: "calc",
    question: T`Give the dependency parse of {{s.sentence}} with Universal Dependencies labels. Count the words, name the root, list every arc as head to dependent with its relation, and count the arcs; the root marker is not an arc. Step 1 holds the tags and phrase rules. A second part, on the phrase tree, follows.`,
    steps: [
      {
        label: "Write down the sentence and count the words",
        calc: T`Words: {{s.tokens}}
$n$ = {{words}}
Tags: {{s.tags}}
Phrase rules: {{s.rules}}`,
        why: "Every word except one will need a head, so the word count comes first.",
      },
      {
        label: "Find the root",
        calc: "The main verb is {{s.root}}, word {{rootPos}}.\nThe root has no head.",
        why: "The root is the one word that depends on nothing; every other word hangs from it.",
      },
      {
        label: "Give every other word one head",
        calc: "{{s.arcs.0}}\n{{s.arcs.1}}\n{{s.arcs.2}}\n{{s.arcs.3}}",
        why: "Each arc runs from a head to its dependent, and no word gets two heads.",
      },
      {
        label: "Count the arcs",
        formula: T`\#\text{arcs}=n-1`,
        inWords: "one arc for every word except the root, which has no head.",
        calc: "$n - 1$ = {{words}} − 1 = {{arcs}}",
        why: "The root marker only shows which word is the root; it is not an arc, and the {{arcs}} arcs listed above confirm the count.",
      },
      {
        ask: "Part 2: build the phrase tree from the tags and rules in step 1, then count its phrase nodes, word tags and all nodes.",
        label: "Count the phrases in the tree",
        formula: T`S\to NP\;VP\qquad NP\to DT\;NN\qquad VP\to VBD\;NP`,
        inWords: "each time a rule rewrites S, NP or VP, the tree gains a phrase node; DT, NN and VBD only tag single words.",
        calc: T`Rules used: {{s.rulesApplied}}
Phrase nodes: {{s.phraseNodes}} = {{phrases}}
Word tags: {{s.tags}} = {{tags}}
All nodes: {{phrases}} + {{tags}} = {{nodes}}`,
        why: "NP counts twice, because one NP sits in the subject and another inside the VP; a tag labels one word and is not a phrase.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the {{words}} words. {{s.root}} is the root, word {{rootPos}}, so it gets no head." },
      { caption: "First arc: {{s.arcs.0}}." },
      { caption: "Second arc: {{s.arcs.1}}." },
      { caption: "Third arc: {{s.arcs.2}}." },
      { caption: "Fourth arc: {{s.arcs.3}}." },
      { caption: "All {{arcs}} arcs are drawn: {{words}} words minus the root, which has no head, gives {{words}} − 1 = {{arcs}}." },
    ],
  },
  check: [
    {
      q: "A dependency parse of the {{words}}-word sentence {{s.sentence}} draws one labelled arc from a head to each of its dependents. How many arcs are there, not counting the root marker?",
      options: [
        "{{words}} arcs, one for every word including the root",
        "{{noDet}} arcs, only those between the content words",
        "{{arcs}} arcs, one for every word except the root",
        "{{plusRoot}} arcs, one for every word plus the root marker",
      ],
      answer: 2,
      why: [
        "Not correct: the root has no head, so no arc runs into it. Counting every word gives {{words}}, which is one too many.",
        "Not correct: the determiners need heads as well. The {{detArcs}} det arcs, to {{s.dets}}, belong in the count, which is {{arcs}}, not {{noDet}}.",
        "Correct: every word except the root has exactly one head, so {{words}} words give {{words}} − 1 = {{arcs}} arcs.",
        "Not correct: the root marker only shows which word is the root. It is not a head-to-dependent arc, so the count stays {{arcs}}.",
      ],
    },
    {
      q: "In {{s.ambiguity}}, which reading comes from attaching with the telescope to the verb phrase?",
      options: [
        "The telescope saw the man.",
        "{{s.nounReading}}",
        "The man used the telescope to see me.",
        "{{s.verbReading}}",
      ],
      answer: 3,
      why: [
        "Not correct: a telescope cannot see. The subject of saw is I in both trees, and the telescope is only the thing the phrase mentions.",
        "Not correct: that is the other reading, where with the telescope attaches to the noun phrase the man and says which man.",
        "Not correct: the subject stays I in both trees, so the man is never the one doing the seeing.",
        "Correct: attached to the verb phrase saw the man, the phrase says how the seeing happened, so the telescope is the instrument.",
      ],
    },
    {
      q: "In the phrase tree of {{s.sentence}}, how many phrase nodes (S, NP or VP) are there, not counting the tags above the words?",
      options: [
        "{{phrases}}: the S, the VP and both NPs",
        "{{labels}}: S, NP and VP, each counted once",
        "{{tags}}: one for each tag such as DT and NN",
        "{{nodes}}: every node, phrases and tags together",
      ],
      answer: 0,
      why: [
        "Correct: S, the NP the cat, the VP chased a mouse and the NP a mouse make {{phrases}} phrase nodes. Each word tag is a leaf, not a phrase.",
        "Not correct: NP appears twice, as the cat and as a mouse. Each appearance is its own node, so counting labels once gives {{labels}}, not {{phrases}}.",
        "Not correct: DT, NN and VBD each label a single word. They are the {{tags}} tags above the words, not phrases.",
        "Not correct: {{nodes}} adds the {{phrases}} phrase nodes to the {{tags}} word tags, but the question asks only for phrases.",
      ],
    },
    {
      q: "Which statement about the two parses of {{s.sentence}} is correct?",
      options: [
        "A dependency parse has phrase nodes such as NP and VP, drawn as arcs.",
        "A dependency parse has no phrase nodes, just words joined by labelled arcs.",
        "A phrase tree joins every word to its own head with a labelled arc.",
        "Both parses hold the same {{nodes}} nodes, just drawn in two different ways.",
      ],
      answer: 1,
      why: [
        "Not correct: arcs join words to words. A dependency parse has no NP or VP node at all, so nothing is drawn for them.",
        "Correct: dependency keeps only the {{words}} words and the {{arcs}} labelled arcs between them; the phrase labels belong to the constituency tree.",
        "Not correct: head-to-dependent arcs belong to the dependency parse. The phrase tree nests words under NP and VP nodes instead.",
        "Not correct: the phrase tree has {{nodes}} nodes, but the dependency parse has only the {{words}} words, so the two are different objects.",
      ],
    },
    {
      q: "A dependency parse is drawn for the sentence {{input.sentence}}. How many head-to-dependent arcs does it have, not counting the root marker?",
      compute: true,
      options: [
        "Two fewer than the number of words",
        "One fewer than the number of words",
        "The same as the number of words",
        "One more than the number of words",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.low}} leaves out a second word. Only the root lacks a head, so just one word is left out of the count.",
        "Correct: the sentence has {{alt.words}} words and every word except the root has one head, so {{alt.words}} − 1 = {{alt.arcs}} arcs.",
        "Not correct: {{alt.words}} counts the root as if it had a head. The root has no arc running into it, so it adds none.",
        "Not correct: {{alt.extra}} adds the root marker as one more arc. The marker is not a head-to-dependent arc, so it is not counted.",
      ],
    },
  ],
  trainer: {
    question:
      "Explain the difference between constituency parsing and dependency parsing, and parse the sentence {{s.dogs}} both ways.",
    marks: 10,
    parts: [
      {
        name: "Definitions",
        marks: 3,
        answer:
          "Constituency parsing groups words into nested phrases (NP, VP, S) and gives a phrase-structure tree. Dependency parsing links each word to its head with a labelled grammatical relation and has no phrase nodes.",
        earn: "1 mark for constituency parsing as nested phrases. 1 mark for dependency parsing as labelled head-to-dependent links. 1 mark for saying that dependency has no phrase nodes.",
      },
      {
        name: "Dependency parse",
        marks: 4,
        tex: T`\#\text{arcs}=n-1\ \ (\text{plus one root marker})`,
        inWords: "every word except the root has exactly one head, so the arcs number one fewer than the words.",
        answer:
          "Root: {{s.dogsRoot}}. Arcs: {{s.dogsArcs.0}}; {{s.dogsArcs.1}}; {{s.dogsArcs.2}}. {{dogsWords}} words give {{dogsArcs}} arcs plus the root.",
        earn: "1 mark for the root. 3 marks for the {{dogsArcs}} arcs, one each, with the head and the dependent the right way round and a relation label.",
      },
      {
        name: "Constituency parse",
        marks: 3,
        answer: "{{s.dogsBracket}}",
        earn: "1 mark for S over an NP and a VP. 1 mark for the NP inside the VP. 1 mark for a tag over every word.",
      },
    ],
    mistakes: [
      "Drawing arrows from dependent to head. Draw chased to cat, not cat to chased, label each arc, and say which convention you use.",
      "Mixing up label sets. Universal Dependencies writes obj where older Stanford labels write dobj, so name the set you use.",
      "Forgetting to count the root separately. n words give n − 1 head-to-dependent arcs plus a root marker, so {{words}} words give {{arcs}} arcs. Each word has exactly one head and there are no loops.",
      "Treating the two trees as the same object. Constituency has phrase nodes (NP, VP) with words at the leaves; dependency has only words joined by labelled arcs, and a dependency parse contains no NP.",
      "Saying only that the sentence has two meanings. Show both trees; the difference is where the prepositional phrase attaches.",
    ],
  },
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
