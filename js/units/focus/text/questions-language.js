// Focus questions, Units 1-2. Expressions in data.computed: data fields are free variables, $name = js/core module (see questions.js).

export const questionsLanguage = [
  {
    id: "fq-tok-1",
    topic: "ft-tokenization",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Distinguish between tokenization, stemming and lemmatization. With examples, explain why a lemmatizer needs the part of speech and when you would choose a stemmer instead. Why do modern language models use subword tokenization rather than whole words?",
    parts: [
      {
        ask: "Define tokenization, stemming and lemmatization and say why each is a preprocessing step.",
        marks: 3,
        modelAnswer:
          "Tokenization splits raw text into units called tokens (words, punctuation marks or subwords); it comes first because every later step counts or looks up tokens. Stemming strips affixes with ordered rules and returns a stem that need not be a word: caresses gives caress, ponies gives poni, hopping gives hop, relational gives relat and generalization gives gener. Lemmatization looks the word up in a lexicon, with its part of speech, and returns a real dictionary form: better (adjective) gives good, mice gives mouse, running (verb) gives run and studies gives study. Both steps merge surface variants, which shrinks the vocabulary and reduces sparsity.",
      },
      {
        ask: "Compare stemming and lemmatization: how they work, what they output, their typical errors, and why lemmatization needs the part of speech.",
        marks: 4,
        modelAnswer:
          "Stemming is fast and rule-based and needs no dictionary; lemmatization is slower and needs a lexicon plus morphological analysis. A stemmer can output non-words (poni, relat), while a lemmatizer outputs valid words. Stemmers make two kinds of error: over-stemming joins unrelated words (organization and organ) and under-stemming fails to join related ones (runner stays runner while running becomes run). The part of speech matters because one spelling has different lemmas: running is run as a verb but stays running as a noun, and better becomes good only as an adjective. Choose a stemmer for search and indexing, where speed and recall matter and the stem is only an internal key; choose a lemmatizer when the output is shown to people or the exact meaning matters.",
      },
      {
        ask: "Why do modern language models use subword tokenization, such as byte-pair encoding, instead of whole-word tokens?",
        marks: 3,
        modelAnswer:
          "A whole-word vocabulary is huge and every unseen word (a name, a typo, a rare inflected form, common in Nepali) becomes the unknown token, so information is lost. Character-level tokens never fail but make sequences very long. Byte-pair encoding starts from characters and repeatedly merges the most frequent adjacent pair until the vocabulary reaches the chosen size, so frequent words become single tokens and rare words are cut into reusable pieces. The result is a fixed-size vocabulary with no unknown words and shorter sequences than characters.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for tokenization with an example; 1 for stemming (rules, stem need not be a word) with an example; 1 for lemmatization (lexicon plus part of speech, real word) with an example." },
      { part: 1, marks: 4, earns: "1 mark for rules versus lexicon and speed; 1 for non-words versus valid words; 1 for over-stemming or under-stemming with an example; 1 for why the part of speech is needed (running or better) and when to pick each." },
      { part: 2, marks: 3, earns: "1 mark for the whole-word problem (large vocabulary, unknown words); 1 for how byte-pair encoding builds the vocabulary (merge the most frequent pair repeatedly); 1 for the benefit (fixed vocabulary, no unknowns, rare words split into known pieces)." },
    ],
    commonMistakes: [
      "Saying a stemmer always returns a real word.",
      "Forgetting that lemmatization needs the part of speech (better is good only as an adjective).",
      "Treating tokenization as splitting on spaces; punctuation, clitics and languages written without spaces break that rule.",
      "Describing byte-pair encoding as cutting words into syllables; it merges frequent pairs found in the training data.",
    ],
    data: {
      words: ["caresses", "ponies", "hopping", "relational", "generalization"],
      lemmaIn: [["better", "a"], ["mice", "n"], ["running", "v"], ["studies", "n"]],
      computed: {
        stems: "words.map((w) => $pre.porterStem(w).stem)",
        lemmas: "lemmaIn.map(([w, p]) => $pre.lemmatize(w, p).lemma)",
      },
      expected: { stems: ["caress", "poni", "hop", "relat", "gener"], lemmas: ["good", "mouse", "run", "study"] },
    },
  },
  {
    id: "fq-tok-2",
    topic: "ft-tokenization",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A byte-pair encoding (BPE) tokenizer is trained on a corpus with these word counts: hug x 10, pug x 5, pun x 12, bun x 4, hugs x 5. Words are split into characters (no end-of-word marker). (a) Explain why subword tokenization is preferred to a word-level vocabulary. (b) Count the adjacent pairs and perform the first three merges, giving the pair merged and its count at each step. (c) Using the three learned merges, tokenize the unseen words bugs and hugging.",
    parts: [
      {
        ask: "Explain why subword tokenization is preferred to a word-level vocabulary.",
        marks: 3,
        modelAnswer:
          "A word-level vocabulary must be very large and still meets unseen words at test time, which become the unknown token. A subword vocabulary has a fixed size chosen in advance, can spell any word from its pieces, shares pieces between related words (hug, hugs, hugging) and keeps sequences much shorter than character-level text. Frequent words stay whole; rare words are split into known parts.",
      },
      {
        ask: "Count the adjacent pairs of symbols, weighted by word frequency, and perform the first three merges. Give the pair and its count at each step.",
        marks: 4,
        modelAnswer:
          "Pair counts at the start, each weighted by the word count: u+g = 10 (hug) + 5 (pug) + 5 (hugs) = 20; p+u = 5 (pug) + 12 (pun) = 17; u+n = 12 (pun) + 4 (bun) = 16; h+u = 10 (hug) + 5 (hugs) = 15. Merge 1: u+g with count 20 gives the symbol ug (words become h ug, p ug, p u n, b u n, h ug s). Merge 2: u+n with count 16 gives un. Merge 3: h+ug with count 15 gives hug (the competitor p+un has only 12). After three merges the vocabulary is b, g, h, n, p, s, u, ug, un, hug.",
      },
      {
        ask: "Tokenize the unseen words bugs and hugging with the learned merges, applied in the order they were learned.",
        marks: 3,
        modelAnswer:
          "bugs = b u g s. Merge 1 (u+g) gives b ug s; merges 2 and 3 do not apply. Tokens: b, ug, s. hugging = h u g g i n g. Merge 1 gives h ug g i n g, merge 2 does not apply (there is no u next to n), merge 3 gives hug g i n g. Tokens: hug, g, i, n, g. Letters never seen in training (such as m) would simply stay single characters, so no word is ever unknown.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the unknown-word problem; 1 for a fixed, chosen vocabulary size; 1 for shared pieces and shorter sequences than characters." },
      { part: 1, marks: 4, earns: "1 mark for counting pairs weighted by word frequency (u+g = 20); 1 for merge 1 u+g; 1 for merge 2 u+n (16); 1 for merge 3 h+ug (15) after updating the counts." },
      { part: 2, marks: 3, earns: "1 mark for applying merges in learned order; 1 for bugs as b, ug, s; 1 for hugging as hug, g, i, n, g." },
    ],
    commonMistakes: [
      "Counting pairs without weighting by word frequency (hug counts 10 times, not once).",
      "Applying merges in the wrong order when encoding; the learned order must be reused.",
      "Not updating the counts after a merge: once ug exists, u+g disappears and h+ug appears.",
      "Merging across word boundaries; pairs are counted inside words only.",
    ],
    data: {
      corpus: "hug*10 pug*5 pun*12 bun*4 hugs*5",
      merges: 3,
      enc: ["bugs", "hugging"],
      computed: {
        startPairs: "$bpe.pairCounts($bpe.initWords($bpe.parseCorpus(corpus), { endMarker: false })).slice(0, 4).map((p) => [p.pair.join('+'), p.count])",
        mergeList: "$bpe.bpeTrain($bpe.initWords($bpe.parseCorpus(corpus), { endMarker: false }), merges).merges.map((m) => [m.pair.join('+'), m.count])",
        encoded: "enc.map((w) => $bpe.bpeEncode(w, $bpe.bpeTrain($bpe.initWords($bpe.parseCorpus(corpus), { endMarker: false }), merges).merges, { endMarker: false }))",
      },
      expected: {
        startPairs: [["u+g", 20], ["p+u", 17], ["u+n", 16], ["h+u", 15]],
        mergeList: [["u+g", 20], ["u+n", 16], ["h+ug", 15]],
        encoded: [["b", "ug", "s"], ["hug", "g", "i", "n", "g"]],
      },
    },
  },
  {
    id: "fq-pos-1",
    topic: "ft-pos",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A hidden Markov model tags words with DT, NN or VB. Start probabilities: DT 0.6, NN 0.3, VB 0.1. Transitions P(next | previous): from DT (DT 0.05, NN 0.85, VB 0.10); from NN (0.10, 0.30, 0.60); from VB (0.40, 0.40, 0.20). Emissions: DT emits only 'the' (1.0); NN emits dog 0.40, cat 0.35, barks 0.15, runs 0.10; VB emits barks 0.45, runs 0.55. (a) Explain why POS tagging is ambiguous and what an HMM tagger assumes. (b) Use the Viterbi algorithm to tag 'the cat runs': give the table of best path probabilities and the best tag sequence with its probability. (c) How many tag sequences would brute force score, and why is Viterbi cheaper?",
    parts: [
      {
        ask: "Explain why POS tagging is ambiguous and state the assumptions an HMM tagger makes.",
        marks: 3,
        modelAnswer:
          "Many words can carry more than one tag: runs and barks can each be a plural noun or a verb, and the tagger must use context to choose. An HMM tagger picks the tag sequence that maximises P(tags) x P(words | tags), assuming (1) each tag depends only on the previous tag (first-order Markov, the transition probabilities) and (2) each word depends only on its own tag (the emission probabilities). The score of a sequence is the product over positions of $P(\\text{tag}_i \\mid \\text{tag}_{i-1}) \\times P(\\text{word}_i \\mid \\text{tag}_i)$.",
      },
      {
        ask: "Use the Viterbi algorithm to tag 'the cat runs'. Give the table of best path probabilities and the best tag sequence.",
        marks: 5,
        modelAnswer:
          "Step 1 (the): DT = 0.6 x 1 = 0.6; NN = 0.3 x 0 = 0; VB = 0.1 x 0 = 0. Step 2 (cat): NN = max over previous states of (best x transition) x emission = 0.6 x 0.85 = 0.51, then 0.51 x 0.35 = 0.1785; DT and VB cannot emit cat, so they are 0. Step 3 (runs): NN = 0.1785 x 0.30 x 0.10 = 0.0054 (0.005355); VB = 0.1785 x 0.60 x 0.55 = 0.0589 (0.058905); DT = 0. The best final state is VB with probability 0.0589. Following the back-pointers VB from NN from DT gives the tags DT NN VB. Table (rows are steps, columns DT, NN, VB): [0.6, 0, 0], [0, 0.1785, 0], [0, 0.0054, 0.0589].",
      },
      {
        ask: "How many tag sequences would brute force score for this sentence, and why is Viterbi cheaper in general?",
        marks: 2,
        modelAnswer:
          "Brute force scores every sequence: 3 tags for each of 3 words gives $3^3$ = 27 sequences, and the count grows as $N^T$ (a 10-word sentence would need $3^{10}$ = 59,049). Viterbi keeps only the best path into each state at each position and reuses it, so the work grows as T x $N^2$ (about 90 operations for the 10-word sentence).",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for ambiguity with an example; 1 for the Markov assumption on tags; 1 for the emission independence assumption or the product formula." },
      { part: 1, marks: 5, earns: "1 mark for initialisation (0.6, 0, 0); 1 for the cat step (0.1785); 2 for the runs step (0.0589 for VB, 0.0054 for NN, one each); 1 for the back-traced tag sequence DT NN VB." },
      { part: 2, marks: 2, earns: "1 mark for 27 sequences ($N^T$); 1 for Viterbi reusing the best path per state (T x $N^2$)." },
    ],
    commonMistakes: [
      "Letting a state emit a word it never emits (DT cannot emit cat), so the path probability is 0.",
      "Forgetting to multiply by the transition AND the emission at every step.",
      "Using the sum instead of the max (that gives the forward probability of the words, not the best path).",
      "Reading the answer from the largest cell in the middle of the table instead of tracing back from the best final state.",
    ],
    data: {
      hmm: {
        states: ["DT", "NN", "VB"],
        vocab: ["the", "dog", "cat", "barks", "runs"],
        pi: [0.6, 0.3, 0.1],
        A: [[0.05, 0.85, 0.1], [0.1, 0.3, 0.6], [0.4, 0.4, 0.2]],
        B: [[1, 0, 0, 0, 0], [0, 0.4, 0.35, 0.15, 0.1], [0, 0, 0, 0.45, 0.55]],
      },
      words: ["the", "cat", "runs"],
      computed: {
        delta: "$hmm.viterbi(hmm, $hmm.obsIndex(hmm, words)).delta",
        tags: "$hmm.viterbi(hmm, $hmm.obsIndex(hmm, words)).tags",
        bestProb: "$hmm.viterbi(hmm, $hmm.obsIndex(hmm, words)).bestProb",
        paths: "$hmm.allPaths(hmm, $hmm.obsIndex(hmm, words)).length",
      },
      expected: { delta: [[0.6, 0, 0], [0, 0.1785, 0], [0, 0.0054, 0.0589]], tags: ["DT", "NN", "VB"], bestProb: 0.0589, paths: 27 },
    },
  },
  {
    id: "fq-pos-2",
    topic: "ft-pos",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "What is part-of-speech (POS) tagging? Explain why it is difficult, compare rule-based, HMM-based and neural taggers, and describe two NLP tasks that depend on POS tags. How is a tagger evaluated?",
    parts: [
      {
        ask: "Define POS tagging and the tagset, and explain why the task is difficult.",
        marks: 3,
        modelAnswer:
          "POS tagging assigns every token a grammatical category from a tagset; the Penn Treebank set has tags such as NN (noun), VB (verb), JJ (adjective), DT (determiner) and IN (preposition). It is hard because of ambiguity and unseen words: can may be a modal, a noun or a verb, book is a noun in 'a book' and a verb in 'book a flight', and new words have no entry in any lexicon. The right tag depends on the neighbouring words, so the tagger must model context.",
      },
      {
        ask: "Compare rule-based, HMM-based and neural taggers.",
        marks: 4,
        modelAnswer:
          "Rule-based taggers use a lexicon and hand-written rules (a word ending in -ly is an adverb, a word after 'the' is not a verb); they are transparent but brittle and costly to extend. HMM taggers learn transition and emission probabilities from a tagged corpus and decode with Viterbi; they are statistical and cheap but assume each tag depends only on the previous tag and handle unknown words poorly. Neural taggers (BiLSTM or transformer) learn features from embeddings, read left and right context and use subword or character information for unknown words; they are the most accurate but need more data and computation.",
      },
      {
        ask: "Describe two tasks that use POS tags, and say how a tagger is evaluated.",
        marks: 3,
        modelAnswer:
          "Parsing uses tags as input (a noun phrase is built from determiner, adjective and noun tags), and lemmatization needs the tag to choose the lemma (running as verb gives run). Other uses are named-entity recognition, information extraction and pronunciation in speech synthesis (lead as noun or verb). A tagger is evaluated by token accuracy against gold tags, for example 47 correct out of 50 tokens gives 0.94, together with per-tag precision and recall for rare tags and a comparison with the baseline of tagging each word with its most frequent tag, which is already strong.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the definition and tagset example; 1 for ambiguity with an example; 1 for unknown words or the need for context." },
      { part: 1, marks: 4, earns: "1 mark for the rule-based strengths and weaknesses; 2 for the HMM (probabilities from a corpus, Viterbi, Markov assumption); 1 for the neural tagger (context and embeddings, higher accuracy, more data)." },
      { part: 2, marks: 3, earns: "1 mark for each of two dependent tasks (parsing, lemmatization, NER); 1 for accuracy against gold tags and the most-frequent-tag baseline." },
    ],
    commonMistakes: [
      "Listing tags without explaining ambiguity.",
      "Describing the HMM without naming both probability tables (transition and emission).",
      "Quoting accuracy without a baseline.",
      "Confusing POS tagging with NER (which labels spans such as persons and places).",
    ],
    data: {
      correct: 47,
      total: 50,
      computed: { accuracy: "correct / total" },
      expected: { accuracy: 0.94 },
    },
  },
  {
    id: "fq-tfidf-1",
    topic: "ft-tfidf",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain why TF-IDF describes the importance of a word better than a raw count. Three documents are D1 = 'the cat chased the mouse', D2 = 'the dog chased the cat' and D3 = 'the mouse ate the cheese'. Use TF = count / document length and IDF = log10(N / df). (b) Compute the IDF of every word, then the TF-IDF of cat in D1, of cheese in D3 and of the in D1. (c) Compute the cosine similarity between the TF-IDF vectors of D1 and D2.",
    parts: [
      {
        ask: "Explain why TF-IDF is a better measure of importance than a raw count.",
        marks: 3,
        modelAnswer:
          "A raw count rewards frequent words such as 'the' that occur in every document and say nothing about its topic. Term frequency TF measures how much this document uses the word; inverse document frequency IDF = log(N / df) measures how rare the word is across the collection: it is 0 when the word appears in every document and large when it appears in few. TF x IDF is high only for words that are frequent here but rare elsewhere, so it highlights distinguishing words and suppresses stop words without a stop list.",
      },
      {
        ask: "Compute the IDF of every word, then the TF-IDF of cat in D1, cheese in D3 and the in D1.",
        marks: 4,
        modelAnswer:
          "N = 3. Document frequencies: the 3; cat, chased, mouse 2 each; dog, ate, cheese 1 each. IDF: the = log10(3/3) = 0; cat, chased, mouse = log10(3/2) = 0.1761; dog, ate, cheese = log10(3) = 0.4771. TF-IDF of cat in D1 = (1/5) x 0.1761 = 0.0352. TF-IDF of cheese in D3 = (1/5) x 0.4771 = 0.0954. TF-IDF of the in D1 = (2/5) x 0 = 0: the word is frequent, but it appears in every document, so it carries no weight.",
      },
      {
        ask: "Compute the cosine similarity between the TF-IDF vectors of D1 and D2.",
        marks: 3,
        modelAnswer:
          "Order the vocabulary as the, cat, chased, mouse, dog, ate, cheese. D1 = (0, 0.0352, 0.0352, 0.0352, 0, 0, 0). D2 = (0, 0.0352, 0.0352, 0, 0.0954, 0, 0). Dot product = 0.0352 x 0.0352 + 0.0352 x 0.0352 = 0.00248. |D1| = 0.0352 x sqrt(3) = 0.0610; |D2| = sqrt(2 x $0.0352^2$ + $0.0954^2$) = 0.1076. Cosine = 0.00248 / (0.0610 x 0.1076) = 0.3778. The documents share cat and chased but differ in mouse and dog, so they are moderately similar.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for what TF measures; 1 for what IDF measures (rare across documents, 0 if in all); 1 for why the product highlights distinguishing words and suppresses stop words." },
      { part: 1, marks: 4, earns: "1 mark for the document frequencies; 1 for the IDF values (0, 0.1761, 0.4771); 1 for cat in D1 = 0.0352 and cheese in D3 = 0.0954; 1 for the in D1 = 0 with the reason." },
      { part: 2, marks: 3, earns: "1 mark for the two vectors; 1 for dot product and norms; 1 for the cosine 0.3778." },
    ],
    commonMistakes: [
      "Using natural log when the question says base 10 (all IDF values change).",
      "Forgetting to divide the count by the document length when the question defines TF as a ratio.",
      "Giving the a high weight; with df = N its IDF is exactly 0.",
      "Writing IDF as log(df / N), which is negative.",
    ],
    data: {
      docs: ["the cat chased the mouse", "the dog chased the cat", "the mouse ate the cheese"],
      computed: {
        idf: "$tfidf.tfidf(docs).idf",
        catD1: "$tfidf.tfidf(docs).tfidf[0][1]",
        cheeseD3: "$tfidf.tfidf(docs).tfidf[2][6]",
        theD1: "$tfidf.tfidf(docs).tfidf[0][0]",
        cosineD1D2: "$tfidf.cosine($tfidf.tfidf(docs).tfidf[0], $tfidf.tfidf(docs).tfidf[1])",
      },
      expected: { idf: [0, 0.1761, 0.1761, 0.1761, 0.4771, 0.4771, 0.4771], catD1: 0.0352, cheeseD3: 0.0954, theD1: 0, cosineD1D2: 0.3778 },
    },
  },
  {
    id: "fq-tfidf-2",
    topic: "ft-tfidf",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Describe the TF-IDF weighting scheme and explain how it is used to rank documents for a query. Show how the scikit-learn variant differs from the standard form, and discuss two limitations of TF-IDF vectors.",
    parts: [
      {
        ask: "State the TF-IDF formula and explain the intuition behind each factor.",
        marks: 3,
        modelAnswer:
          "TF-IDF(t, d) = TF(t, d) x IDF(t), with TF(t, d) = count of t in d divided by the length of d (the standard form) and IDF(t) = log10(N / df(t)), where N is the number of documents and df(t) the number containing t. TF says how important the word is inside the document; IDF says how informative it is across the collection. A word in every document gets IDF 0; a word in one document of three gets log10(3) = 0.4771.",
      },
      {
        ask: "Explain how TF-IDF vectors are used to rank documents for a query, and how the scikit-learn variant differs.",
        marks: 4,
        modelAnswer:
          "Each document and the query are turned into TF-IDF vectors over the same vocabulary, and documents are ranked by cosine similarity with the query vector; cosine removes the effect of document length. The scikit-learn variant uses raw counts as TF, a smoothed IDF = ln((1 + N) / (1 + df)) + 1 and then scales each row to unit length (L2). For N = 3 and df = 1, 2, 3 the plain base-10 IDF values are 0.4771, 0.1761 and 0, while the smoothed values are 1.6931, 1.2877 and 1: smoothing keeps a word that is in every document at weight 1 instead of dropping it, and avoids a division by zero for words absent from the collection.",
      },
      {
        ask: "Discuss two limitations of TF-IDF vectors.",
        marks: 3,
        modelAnswer:
          "First, TF-IDF ignores word order and meaning: 'dog bites man' and 'man bites dog' get the same vector, and synonyms such as car and automobile are separate dimensions, so a query using one will miss documents using the other. Second, the vectors are sparse and as long as the vocabulary, and they depend on the collection (IDF changes when documents are added). Dense embeddings, which place similar words close together, address both problems.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the TF definition; 1 for the IDF definition with the log; 1 for the intuition (frequent here, rare elsewhere) or the zero for a word in all documents." },
      { part: 1, marks: 4, earns: "1 mark for the ranking procedure (query vector, cosine); 1 for why cosine handles length; 2 for the scikit-learn differences (smoothed IDF formula, raw-count TF, L2 normalisation), with the numbers or the formula." },
      { part: 2, marks: 3, earns: "1 mark for each of two limitations (order or meaning, sparsity or corpus dependence); 1 for the embedding remedy or an example." },
    ],
    commonMistakes: [
      "Writing IDF as N / df without the logarithm.",
      "Saying TF-IDF captures meaning or word order.",
      "Mixing the two variants (smoothed IDF with ratio TF) without saying which is used.",
      "Ranking by dot product on unnormalised vectors, which favours long documents.",
    ],
    data: {
      N: 3,
      df: [1, 2, 3],
      computed: {
        plainIdf: "$tfidf.idf(df, N)",
        smoothedIdf: "$tfidf.idf(df, N, { smooth: true })",
      },
      expected: { plainIdf: [0.4771, 0.1761, 0], smoothedIdf: [1.6931, 1.2877, 1] },
    },
  },
  {
    id: "fq-w2v-1",
    topic: "ft-word2vec",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Skip-gram with negative sampling is trained on the sentence 'I love natural language processing' with a window of 2 words on each side. (a) Explain the difference between skip-gram and CBOW and why negative sampling is used. (b) List the training pairs for the centre word 'natural' and state how many pairs the whole sentence produces. (c) For the pair (natural, language) with two negative samples, the centre vector is e = [0.4, 0.2], the positive context vector is u+ = [0.5, -0.3] and the negative vectors are u1- = [0.2, 0.6] and u2- = [-0.4, 0.3]. Compute the three scores e.u, their sigmoids, and the loss J = -ln s(e.u+) - sum ln s(-e.u-). (d) With learning rate 0.5, compute the updated centre vector e' = e - 0.5 dJ/de.",
    parts: [
      {
        ask: "Explain the difference between skip-gram and CBOW and why negative sampling is used.",
        marks: 3,
        modelAnswer:
          "Skip-gram predicts each context word from the centre word, so every sentence gives many (centre, context) pairs and rare words get several updates; CBOW predicts the centre word from the average of its context, which is faster but smooths rare words. A full softmax over a vocabulary of V words costs about V x d per training pair. Negative sampling replaces it by one positive example and k randomly drawn negative words, each scored with a sigmoid (a binary classification), costing only (k + 1) x d. Negatives are drawn from the unigram distribution raised to the power 0.75.",
      },
      {
        ask: "List the training pairs for the centre word 'natural' and count the pairs for the whole sentence.",
        marks: 2,
        modelAnswer:
          "'natural' is the third of five words, so its context is I, love, language and processing: the pairs are (natural, I), (natural, love), (natural, language) and (natural, processing), 4 pairs. For the whole sentence the number of context words is 2 for I, 3 for love, 4 for natural, 3 for language and 2 for processing, giving 2 + 3 + 4 + 3 + 2 = 14 pairs.",
      },
      {
        ask: "Compute the three scores, their sigmoid probabilities and the loss.",
        marks: 3,
        modelAnswer:
          "Scores: e.u+ = 0.4 x 0.5 + 0.2 x (-0.3) = 0.14; e.u1- = 0.4 x 0.2 + 0.2 x 0.6 = 0.20; e.u2- = 0.4 x (-0.4) + 0.2 x 0.3 = -0.10. Sigmoids: s(0.14) = 0.5349, s(0.20) = 0.5498, s(-0.10) = 0.4750. Loss J = -ln 0.5349 - ln(1 - 0.5498) - ln(1 - 0.4750) = 0.6256 + 0.7981 + 0.6444 = 2.0681. The model is still unsure: it should give the positive pair a high score and the negatives low scores.",
      },
      {
        ask: "Compute the updated centre vector with learning rate 0.5.",
        marks: 2,
        modelAnswer:
          "The gradient is dJ/de = (s(e.u+) - 1) u+ + s(e.u1-) u1- + s(e.u2-) u2- = -0.4651 x [0.5, -0.3] + 0.5498 x [0.2, 0.6] + 0.4750 x [-0.4, 0.3] = [-0.3126, 0.6119]. Then e' = e - 0.5 x [-0.3126, 0.6119] = [0.4 + 0.1563, 0.2 - 0.3060] = [0.5563, -0.1060]. The centre vector moves towards the positive context word and away from the negatives.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for skip-gram versus CBOW direction; 1 for the cost of the full softmax; 1 for negative sampling (one positive, k negatives, binary sigmoid)." },
      { part: 1, marks: 2, earns: "1 mark for the four pairs of 'natural'; 1 for the total of 14 pairs." },
      { part: 2, marks: 3, earns: "1 mark for the three dot products (0.14, 0.20, -0.10); 1 for the sigmoid values; 1 for the loss 2.0681." },
      { part: 3, marks: 2, earns: "1 mark for the gradient with respect to e; 1 for the updated vector [0.5563, -0.1060]." },
    ],
    commonMistakes: [
      "Using the sigmoid of the score for negatives instead of sigmoid(-score) in the loss.",
      "Counting pairs only to the right of the centre word, or forgetting that the window is cut off at sentence edges.",
      "Mixing up centre and context tables: e is the centre vector, u the context vectors.",
      "Updating with plus instead of minus (gradient descent subtracts the gradient).",
    ],
    data: {
      sentence: ["i", "love", "natural", "language", "processing"],
      window: 2,
      centreIdx: 2,
      e: [0.4, 0.2],
      uPos: [0.5, -0.3],
      uNegs: [[0.2, 0.6], [-0.4, 0.3]],
      lr: 0.5,
      computed: {
        centrePairs: "$emb.skipgramPairs([sentence.map((_, i) => i)], window).filter(([c]) => c === centreIdx).length",
        totalPairs: "$emb.skipgramPairs([sentence.map((_, i) => i)], window).length",
        scores: "$emb.sgnsUpdate(e, uPos, uNegs, lr).scores",
        probs: "$emb.sgnsUpdate(e, uPos, uNegs, lr).probs",
        loss: "$emb.sgnsUpdate(e, uPos, uNegs, lr).loss",
        gradE: "$emb.sgnsUpdate(e, uPos, uNegs, lr).gE",
        newE: "$emb.sgnsUpdate(e, uPos, uNegs, lr).e",
      },
      expected: {
        centrePairs: 4,
        totalPairs: 14,
        scores: [0.14, 0.2, -0.1],
        probs: [0.5349, 0.5498, 0.475],
        loss: 2.0681,
        gradE: [-0.3126, 0.6119],
        newE: [0.5563, -0.106],
      },
    },
  },
  {
    id: "fq-w2v-2",
    topic: "ft-word2vec",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain how Word2Vec learns word embeddings and why the vectors capture meaning. Include the distributional hypothesis, the two architectures, negative sampling, and two limitations of static embeddings.",
    parts: [
      {
        ask: "State the distributional hypothesis and explain why dense embeddings capture meaning better than one-hot vectors.",
        marks: 3,
        modelAnswer:
          "The distributional hypothesis says that words occurring in similar contexts have similar meanings ('a word is known by the company it keeps'). Word2Vec turns this into learning: it trains a classifier to predict context words, and the weights of that classifier become the embedding, so words with similar contexts end up with similar vectors. One-hot vectors have one dimension per word, are as long as the vocabulary and are all orthogonal (cosine 0), so cat is no closer to dog than to car; dense vectors of 50 to 300 numbers place related words close together.",
      },
      {
        ask: "Describe the CBOW and skip-gram architectures and negative sampling, with the cost saving.",
        marks: 4,
        modelAnswer:
          "CBOW predicts the centre word from the average of the context vectors; skip-gram predicts each context word from the centre word and works better for rare words. Each model keeps two tables, a centre table and a context table, each with V rows and d columns: for V = 20,000 and d = 100 that is 2 x V x d = 4,000,000 numbers. A full softmax needs V x d = 2,000,000 multiplications per training pair. Negative sampling turns the task into binary classification of the true pair against k random negatives, drawn from the unigram distribution to the power 0.75, which costs (k + 1) x d: with k = 5 only 600 multiplications.",
      },
      {
        ask: "Give two limitations of static embeddings such as Word2Vec.",
        marks: 3,
        modelAnswer:
          "First, each word has a single vector whatever its sense: bank (river) and bank (money) share one vector, and antonyms such as hot and cold appear in similar contexts and get similar vectors. Second, words not seen in training have no vector (FastText repairs this with character n-grams), and the vectors copy the biases of the training text. Contextual models such as BERT give a different vector to the same word in each sentence.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the hypothesis; 1 for how prediction of context produces embeddings; 1 for the contrast with one-hot (orthogonal, sparse, long)." },
      { part: 1, marks: 4, earns: "1 mark for CBOW and skip-gram directions; 1 for the two tables (centre and context); 1 for the cost of the full softmax; 1 for negative sampling and its cheaper cost." },
      { part: 2, marks: 3, earns: "1 mark per limitation (polysemy, unseen words, bias or antonyms), up to 2; 1 for a remedy (contextual embeddings or FastText)." },
    ],
    commonMistakes: [
      "Saying Word2Vec is a deep network; it is a shallow model with one linear layer.",
      "Mixing up CBOW and skip-gram directions.",
      "Forgetting that there are two embedding tables.",
      "Claiming the vectors distinguish word senses.",
    ],
    data: {
      V: 20000,
      d: 100,
      k: 5,
      computed: {
        tableEntries: "2 * V * d",
        fullSoftmaxCost: "$emb.sgnsCost(V, d, k).fullSoftmax",
        negativeSamplingCost: "$emb.sgnsCost(V, d, k).sgns",
      },
      expected: { tableEntries: 4000000, fullSoftmaxCost: 2000000, negativeSamplingCost: 600 },
    },
  },
  {
    id: "fq-cos-1",
    topic: "ft-cosine",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Three words have 4-dimensional embedding vectors A = [3, 0, 1, 2], B = [6, 0, 2, 4] and C = [1, 2, 0, 3]. (a) Explain why cosine similarity, rather than Euclidean distance, is used to compare word vectors. (b) Compute cos(A, B) and cos(A, C) and the angle between A and C. (c) Compute the Euclidean distances d(A, B) and d(A, C) and comment on what the two measures say.",
    parts: [
      {
        ask: "Explain why cosine similarity is preferred to Euclidean distance for word vectors.",
        marks: 3,
        modelAnswer:
          "Cosine similarity cos = a.b / (|a| |b|) measures the angle between two vectors and ignores their length. In an embedding space the direction encodes which features a word has, while the length often reflects other things such as how frequent the word is, so two words with the same pattern of features but different lengths should count as similar. Euclidean distance mixes direction and length. Cosine ranges from 1 (same direction) through 0 (unrelated, orthogonal) to -1 (opposite).",
      },
      {
        ask: "Compute cos(A, B) and cos(A, C) and the angle between A and C.",
        marks: 4,
        modelAnswer:
          "A.B = 18 + 0 + 2 + 8 = 28; |A| = sqrt(14) = 3.7417; |B| = sqrt(56) = 7.4833, so cos(A, B) = 28 / (3.7417 x 7.4833) = 1.0000: B is just 2A, the same direction. A.C = 3 + 0 + 0 + 6 = 9; |C| = sqrt(14) = 3.7417, so cos(A, C) = 9 / 14 = 0.6429. The angle is arccos(0.6429) = 49.9948 degrees, about 50 degrees.",
      },
      {
        ask: "Compute the Euclidean distances d(A, B) and d(A, C) and comment.",
        marks: 3,
        modelAnswer:
          "d(A, B) = sqrt(9 + 0 + 1 + 4) = sqrt(14) = 3.7417; d(A, C) = sqrt(4 + 4 + 1 + 1) = sqrt(10) = 3.1623. By Euclidean distance C is closer to A than B is, yet B has exactly the same direction as A (cosine 1.0000) while C differs by about 50 degrees. The distance is inflated by the length difference (B = 2A); cosine ignores length, so it reports that A and B are the same kind of word.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the cosine formula; 1 for 'angle, not length' with the reason length can mislead; 1 for the range 1, 0, -1." },
      { part: 1, marks: 4, earns: "1 mark for dot products and norms; 1 for cos(A, B) = 1.0000 with the reason; 1 for cos(A, C) = 0.6429; 1 for the angle 49.9948 degrees." },
      { part: 2, marks: 3, earns: "1 mark for d(A, B) = 3.7417; 1 for d(A, C) = 3.1623; 1 for the comment that the two measures disagree and why." },
    ],
    commonMistakes: [
      "Forgetting the square roots in the norms.",
      "Dividing by the product of the squared norms.",
      "Reporting the cosine in degrees, or the angle in radians without saying so.",
      "Concluding that the smaller Euclidean distance means 'more similar in meaning' without discussing length.",
    ],
    data: {
      A: [3, 0, 1, 2],
      B: [6, 0, 2, 4],
      C: [1, 2, 0, 3],
      computed: {
        cosAB: "$emb.cosine(A, B)",
        cosAC: "$emb.cosine(A, C)",
        angleAC: "$emb.angleDeg(A, C)",
        distAB: "$emb.euclidean(A, B)",
        distAC: "$emb.euclidean(A, C)",
      },
      expected: { cosAB: 1, cosAC: 0.6429, angleAC: 49.9948, distAB: 3.7417, distAC: 3.1623 },
    },
  },
  {
    id: "fq-cos-2",
    topic: "ft-cosine",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Define embeddings in machine learning and NLP, and explain how cosine similarity reflects semantic similarity between vectors. Illustrate with doctor = [0.8, 0.1, 0.5], nurse = [0.7, 0.2, 0.6] and banana = [0.05, 0.9, 0.1].",
    parts: [
      {
        ask: "Define embeddings in machine learning and NLP.",
        marks: 3,
        modelAnswer:
          "An embedding maps a discrete object, such as a word, a sentence or a document, to a dense real-valued vector of fixed small dimension (often 50 to 1000), learned from data so that objects used in similar ways get nearby vectors. Unlike a one-hot vector, whose dimensions are arbitrary and mutually orthogonal, the dimensions of an embedding jointly encode meaning, which lets a model generalise from one word to similar ones.",
      },
      {
        ask: "Explain how cosine similarity reflects semantic similarity.",
        marks: 3,
        modelAnswer:
          "Cosine similarity cos(a, b) = a.b / (|a| |b|) is the cosine of the angle between two vectors. Because embeddings are trained so that words in similar contexts point in similar directions, a small angle (cosine near 1) signals similar meaning, a right angle (cosine near 0) unrelated words and an opposite direction (cosine near -1) opposed features. Dividing by the lengths makes the measure independent of vector magnitude.",
      },
      {
        ask: "Compute cos(doctor, nurse), cos(doctor, banana) and cos(nurse, banana) and interpret them.",
        marks: 3,
        modelAnswer:
          "doctor.nurse = 0.56 + 0.02 + 0.30 = 0.88, |doctor| = 0.9487, |nurse| = 0.9434, so cos(doctor, nurse) = 0.88 / 0.8950 = 0.9833. doctor.banana = 0.04 + 0.09 + 0.05 = 0.18 and |banana| = 0.9069, so cos(doctor, banana) = 0.18 / 0.8604 = 0.2092. nurse.banana = 0.035 + 0.18 + 0.06 = 0.275, so cos(nurse, banana) = 0.275 / 0.8556 = 0.3214. Doctor and nurse (0.9833) are almost parallel, as expected for two medical words; banana is far from both.",
      },
      {
        ask: "State one limitation of using cosine similarity as a measure of meaning.",
        marks: 1,
        modelAnswer:
          "Antonyms (hot and cold) appear in similar contexts and so can have a high cosine, and one static vector per word cannot separate word senses; cosine measures similarity of context, not agreement in meaning.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for 'dense vector'; 1 for 'learned from data / similar use gives nearby vectors'; 1 for the contrast with one-hot or an example use." },
      { part: 1, marks: 3, earns: "1 mark for the formula; 1 for the angle interpretation and the values 1, 0, -1; 1 for length independence." },
      { part: 2, marks: 3, earns: "1 mark for each of the three cosines (0.9833, 0.2092, 0.3214) with working; the interpretation is part of the answer." },
      { part: 3, marks: 1, earns: "1 mark for one valid limitation (antonyms, polysemy, frequency)." },
    ],
    commonMistakes: [
      "Defining an embedding as 'any vector' without saying it is learned and dense.",
      "Computing the dot product but forgetting to divide by both norms.",
      "Saying cosine measures meaning exactly; it measures similarity of usage.",
      "Calling 0 'opposite'; opposite is -1, 0 is unrelated.",
    ],
    data: {
      doctor: [0.8, 0.1, 0.5],
      nurse: [0.7, 0.2, 0.6],
      banana: [0.05, 0.9, 0.1],
      computed: {
        doctorNurse: "$emb.cosine(doctor, nurse)",
        doctorBanana: "$emb.cosine(doctor, banana)",
        nurseBanana: "$emb.cosine(nurse, banana)",
      },
      expected: { doctorNurse: 0.9833, doctorBanana: 0.2092, nurseBanana: 0.3214 },
    },
  },
  {
    id: "fq-ng-1",
    topic: "ft-ngram",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A bigram language model is trained on three sentences, each wrapped in <s> and </s>: 'I like tea', 'I like coffee' and 'You like tea'. Use maximum-likelihood estimates with no smoothing. (a) State the Markov assumption of an n-gram model and the formula for a bigram probability. (b) Compute the probability of the test sentence 'You like coffee'. (c) Compute its perplexity. (d) What does this perplexity tell you?",
    parts: [
      {
        ask: "State the Markov assumption and the maximum-likelihood bigram formula.",
        marks: 3,
        modelAnswer:
          "The chain rule gives P(w1 ... wn) = product of P(wi | w1 ... wi-1). The Markov assumption approximates the full history by the last n - 1 words, so for a bigram model P(wi | w1 ... wi-1) is approximated by P(wi | wi-1). The maximum-likelihood estimate is P(wi | wi-1) = C(wi-1 wi) / C(wi-1): the number of times the pair occurs divided by the number of times the first word occurs.",
      },
      {
        ask: "Compute the probability of the test sentence 'You like coffee'.",
        marks: 3,
        modelAnswer:
          "With boundaries the sentence is <s> you like coffee </s>. P(you | <s>) = 1/3 = 0.3333 (one of three sentences starts with you); P(like | you) = 1/1 = 1; P(coffee | like) = 1/3 = 0.3333 (like is followed by tea twice and coffee once); P(</s> | coffee) = 1/1 = 1. The sentence probability is 0.3333 x 1 x 0.3333 x 1 = 1/9 = 0.1111.",
      },
      {
        ask: "Compute the perplexity of the test sentence.",
        marks: 3,
        modelAnswer:
          "Perplexity PP = $P(w_1 \\dots w_N)^{-1/N}$. The model predicts 4 tokens (you, like, coffee and </s>), so N = 4 and PP = $(1/9)^{-1/4}$ = $9^{1/4}$ = sqrt(3) = 1.7321. Equivalently the cross-entropy is (1/4) log2 9 = 0.7925 bits per token and PP = $2^{0.7925}$ = 1.7321.",
      },
      {
        ask: "Interpret the perplexity value.",
        marks: 1,
        modelAnswer:
          "A perplexity of 1.7321 means the model is, on average, as uncertain as if it had to choose between about 1.7 equally likely words at each step (its weighted average branching factor); lower perplexity is better.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the chain rule; 1 for the Markov approximation; 1 for the count ratio C(pair) / C(first word)." },
      { part: 1, marks: 3, earns: "1 mark for the boundary tokens; 1 for the four correct probabilities (1/3, 1, 1/3, 1); 1 for the product 0.1111." },
      { part: 2, marks: 3, earns: "1 mark for the formula; 1 for N = 4 (including </s>); 1 for 1.7321." },
      { part: 3, marks: 1, earns: "1 mark for the branching-factor interpretation or 'lower is better'." },
    ],
    commonMistakes: [
      "Using N = 3 and leaving out </s>; the end token is predicted too.",
      "Forgetting <s> so that P(you | <s>) is missing.",
      "Dividing by the count of the second word instead of the first.",
      "Taking the root of the wrong index: it is the N-th root, with a negative exponent.",
    ],
    data: {
      corpus: ["i like tea", "i like coffee", "you like tea"],
      test: "you like coffee",
      computed: {
        factors: "$ngram.sentenceProb($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test)).factors.map((f) => f.p)",
        sentenceProb: "$ngram.sentenceProb($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test)).prob",
        perplexity: "$ngram.sentencePerplexity($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test)).perplexity",
        bitsPerToken: "$ngram.sentencePerplexity($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test)).crossEntropyBits",
      },
      expected: { factors: [0.3333, 1, 0.3333, 1], sentenceProb: 0.1111, perplexity: 1.7321, bitsPerToken: 0.7925 },
    },
  },
  {
    id: "fq-ng-2",
    topic: "ft-ngram",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A bigram model is trained on 'I like tea', 'I like coffee' and 'You like tea', each with <s> and </s>. The vocabulary has V = 6 types (i, like, tea, coffee, you, </s>). (a) Explain why an unsmoothed model fails on the test sentence 'I like you' and how add-one (Laplace) smoothing fixes it. (b) Compute the add-one smoothed probability of every bigram in the test sentence. (c) Compute the sentence probability and the perplexity; what is the perplexity without smoothing? (d) After smoothing, how much probability does the model give, after the word 'like', to words that never followed 'like' in training?",
    parts: [
      {
        ask: "Explain why the unsmoothed model fails on 'I like you' and how add-one smoothing fixes it.",
        marks: 3,
        modelAnswer:
          "The bigram 'like you' never occurs in training, so its maximum-likelihood probability is 0/3 = 0; one zero factor makes the whole sentence probability 0 and the perplexity infinite (the log of zero is undefined). Add-one smoothing adds 1 to every bigram count and V to every context count: P(w | prev) = (C(prev w) + 1) / (C(prev) + V). Every pair now gets at least a small probability, taken from the pairs that were seen (discounting).",
      },
      {
        ask: "Compute the add-one smoothed probability of each bigram in <s> i like you </s>.",
        marks: 4,
        modelAnswer:
          "P(i | <s>) = (2 + 1) / (3 + 6) = 3/9 = 0.3333. P(like | i) = (2 + 1) / (2 + 6) = 3/8 = 0.3750. P(you | like) = (0 + 1) / (3 + 6) = 1/9 = 0.1111. P(</s> | you) = (0 + 1) / (1 + 6) = 1/7 = 0.1429.",
      },
      {
        ask: "Compute the sentence probability and perplexity, and give the unsmoothed perplexity.",
        marks: 2,
        modelAnswer:
          "The sentence probability is 1/3 x 3/8 x 1/9 x 1/7 = 1/504 = 0.001984. With N = 4, PP = $504^{1/4}$ = 4.7381. Without smoothing the probability is 0 and the perplexity is infinite.",
      },
      {
        ask: "How much probability mass does the smoothed model give, after 'like', to words that never followed 'like'?",
        marks: 1,
        modelAnswer:
          "C(like) = 3 and 'like' was followed by tea twice and coffee once. The other four vocabulary words (i, like, you, </s>) each get (0 + 1) / (3 + 6) = 1/9, so the unseen mass is 4/9 = 0.4444, taken from the seen successors (tea 3/9, coffee 2/9).",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the zero count giving a zero sentence probability; 1 for the add-one formula with V; 1 for the idea of moving probability mass to unseen pairs." },
      { part: 1, marks: 4, earns: "1 mark for each of the four probabilities (0.3333, 0.3750, 0.1111, 0.1429)." },
      { part: 2, marks: 2, earns: "1 mark for the product 1/504; 1 for perplexity 4.7381 and infinity without smoothing." },
      { part: 3, marks: 1, earns: "1 mark for 4/9 = 0.4444." },
    ],
    commonMistakes: [
      "Adding 1 to the denominator instead of V.",
      "Using the number of word tokens instead of the vocabulary size V (here V includes </s>).",
      "Forgetting </s> as a predicted token.",
      "Smoothing only the zero counts; add-one adds to every count.",
    ],
    data: {
      corpus: ["i like tea", "i like coffee", "you like tea"],
      test: "i like you",
      k: 1,
      computed: {
        vocabSize: "$ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))).V",
        factors: "$ngram.sentenceProb($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test), k).factors.map((f) => f.p)",
        sentenceProb: "$ngram.sentenceProb($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test), k).prob",
        perplexity: "$ngram.sentencePerplexity($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), $ngram.sentenceTokens(test), k).perplexity",
        unseenMassAfterLike: "$ngram.unseenMass($ngram.buildModel(corpus.map((s) => $ngram.sentenceTokens(s))), 'like', k)",
      },
      expected: { vocabSize: 6, factors: [0.3333, 0.375, 0.1111, 0.1429], sentenceProb: 0.001984, perplexity: 4.7381, unseenMassAfterLike: 0.4444 },
    },
  },
  {
    id: "fq-ng-3",
    topic: "ft-ngram",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain n-gram language models: the chain rule and the Markov assumption, the sparsity problem and how smoothing addresses it, and what perplexity measures. Why have neural language models replaced n-grams for most uses?",
    parts: [
      {
        ask: "Explain the chain rule and the Markov assumption behind n-gram models.",
        marks: 3,
        modelAnswer:
          "A language model assigns a probability to a word sequence. By the chain rule P(w1 ... wn) = P(w1) P(w2 | w1) ... P(wn | w1 ... wn-1), but long histories never repeat in a corpus. The Markov assumption keeps only the last n - 1 words: a bigram model uses P(wi | wi-1), a trigram model uses the last two words. Probabilities are estimated by counting, for example P(wi | wi-1) = C(wi-1 wi) / C(wi-1).",
      },
      {
        ask: "Explain the sparsity problem and name the smoothing methods that address it.",
        marks: 3,
        modelAnswer:
          "With a vocabulary of V = 10,000 words there are $V^2$ = 100,000,000 possible bigrams and $V^3$ = 1,000,000,000,000 possible trigrams, far more than any corpus contains, so most valid n-grams have count 0. An unsmoothed model gives them probability 0 and any sentence containing one gets probability 0. Smoothing moves probability mass to unseen n-grams: add-one or add-k adds a pseudo-count, backoff falls back to a shorter n-gram when the longer one is unseen, interpolation mixes the orders, and Kneser-Ney uses how many different contexts a word follows.",
      },
      {
        ask: "Define perplexity and explain how to interpret it.",
        marks: 2,
        modelAnswer:
          "Perplexity is the inverse probability of the test text normalised by length, PP = $P(w_1 \\dots w_N)^{-1/N}$ = $2^H$, where H is the cross-entropy in bits per token. It is the weighted average branching factor. A model that gives every one of 10 words probability 0.1 has perplexity 10; probabilities 0.5, 0.25, 0.125 and 0.125 for four tokens give $2^{2.25}$ = 4.7568. Lower is better, and models are only comparable on the same test set and vocabulary.",
      },
      {
        ask: "Why do neural language models replace n-grams?",
        marks: 2,
        modelAnswer:
          "Neural models share statistical strength through embeddings, so similar words get similar predictions without exact n-gram matches; they handle long contexts (recurrent networks, transformers) instead of a fixed window of n - 1 words; and they need no table that grows exponentially with n. N-grams remain useful as fast, interpretable baselines.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the chain rule; 1 for the Markov approximation; 1 for the count-ratio estimate." },
      { part: 1, marks: 3, earns: "1 mark for the number of possible n-grams growing as $V^n$; 1 for zero probability of unseen n-grams; 1 for at least two smoothing methods." },
      { part: 2, marks: 2, earns: "1 mark for the formula; 1 for the branching-factor interpretation or a numerical example." },
      { part: 3, marks: 2, earns: "1 mark for embeddings generalising to similar words; 1 for long-range context or no exponential table." },
    ],
    commonMistakes: [
      "Treating perplexity as accuracy; it is an uncertainty measure and lower is better.",
      "Comparing perplexities of models with different vocabularies.",
      "Forgetting that smoothing must keep the probabilities summing to 1.",
      "Saying n-gram models understand grammar; they only count local patterns.",
    ],
    data: {
      probs: [0.5, 0.25, 0.125, 0.125],
      uniform: [0.1, 0.1, 0.1, 0.1],
      V: 10000,
      computed: {
        perplexity: "$ngram.perplexity(probs)",
        uniformPerplexity: "$ngram.perplexity(uniform)",
        bitsPerToken: "$ngram.crossEntropy(probs)",
        possibleBigrams: "$ngram.possibleNgrams(V, 2)",
        possibleTrigrams: "$ngram.possibleNgrams(V, 3)",
      },
      expected: { perplexity: 4.7568, uniformPerplexity: 10, bitsPerToken: 2.25, possibleBigrams: 100000000, possibleTrigrams: 1000000000000 },
    },
  },
];
