// 6.3.1 Hallucination. Plain data, no DOM. Numbers: js/core/rag.js groundedness (word-overlap toy check), contentTokens.
const T = String.raw;

export const subject = {
  id: "u6-3-1",
  title: "Hallucination",
  theory: [
    {
      label: "What it is",
      points: [
        "A hallucination is a fluent claim that the evidence does not support.",
        "The model writes plausible text whether or not it knows the answer.",
        "The usual fixes are abstention, grounding checks and evaluation.",
      ],
      figure: "A smooth, well-formed answer sentence with a green fluency tick, and below it an evidence panel with no matching line; a red unsupported flag attaches to the sentence.",
      pitfalls: [
        {
          lead: "Fluent is not true",
          text: "A well-written, confident answer can be unsupported. Fluency measures how plausible the text sounds, never whether the facts are right.",
        },
      ],
    },
    {
      label: "Two kinds",
      points: [
        "Intrinsic hallucination contradicts the source it was given: the document says 10 days and the answer says 14.",
        "Extrinsic hallucination adds claims that the source neither supports nor contradicts, such as a made-up fee or citation.",
        "Both are fluent; both fail a faithfulness check.",
        "This split is common in the literature.",
      ],
      figure: "Source card with 10 working days; one answer card contradicting it (intrinsic, red) and one adding a fee line not in the source (extrinsic, orange).",
      pitfalls: [
        {
          lead: "Name the kind",
          text: "Say intrinsic when the answer contradicts the given source and extrinsic when it adds unsupported claims. It shows you understand the failure.",
        },
      ],
    },
    {
      label: "Why it happens",
      points: [
        "AI predicts language patterns, not truth, and when training data is inadequate the gaps are filled with plausible text.",
        "Knowledge in the weights is frozen: missing for rare or private facts and stale for recent ones.",
        "A model rarely says I do not know.",
        "High-temperature sampling adds more variety, which can add errors.",
      ],
      figure: "Probability bars for the next token where the true fact has a small bar and a fluent wrong word has the tall one; a temperature knob flattens the bars.",
    },
    {
      label: "A closed-book example",
      points: [
        "Ask a model without retrieval: “How long do I have to request an assessment review?”",
        "From general patterns it may say “Most universities allow a grade review within 14 days of the result.” The handbook says 10 working days.",
        "The answer is fluent, generic and wrong for this university, and it has no source to check.",
      ],
      figure: "Two answer cards for the same question: closed-book saying 14 days with no source, and grounded saying 10 working days with chunk id [C17].",
    },
    {
      label: "Detect it: a groundedness check",
      points: [
        "Split the answer into sentences and test each against the evidence.",
        "The toy check scores the share of a sentence's content words found in the best chunk; the threshold is 0.6.",
        "For three sentences the scores are 1.0, 0.75 and 0, so 2 of 3 are supported: 2/3 = 0.6667.",
        "The fee sentence is flagged.",
      ],
      formula: T`\text{support}(s)=\dfrac{\#\{\text{content words of }s\text{ in the chunk}\}}{\#\{\text{content words of }s\}},\qquad \text{fraction}=\dfrac{\#\{s:\text{support}(s)\ge\theta\}}{\#\text{sentences}}`,
      inWords: "a sentence counts as supported when the share of its content words found in an evidence chunk reaches the threshold; the fraction is how many sentences pass.",
      symbols: [
        { sym: "$s$", means: "one sentence of the answer" },
        { sym: "$\\text{support}(s)$", means: "share of the content words of $s$ that appear in its best evidence chunk" },
        { sym: "$\\text{content words}$", means: "the words of a sentence left after common function words are dropped" },
        { sym: "$\\theta$", means: "the threshold: a sentence is supported when its support is at least $\\theta$" },
        { sym: "$\\text{fraction}$", means: "the share of answer sentences that are supported" },
      ],
      figure: "Answer split into three sentence rows, each with a support bar (1.0, 0.75, 0) and a threshold line at 0.6; the third row turns red and the summary reads 2 of 3.",
      pitfalls: [
        {
          lead: "Word overlap is a crude check",
          text: "A sentence can be a faithful paraphrase with low overlap, or wrong but made of overlapping words. Treat the score as a screen.",
        },
      ],
    },
    {
      label: "More ways to detect",
      points: [
        "Check that each cited chunk really supports the claim it is attached to.",
        "Sample several answers and compare: disagreement signals risk.",
        "Use stronger entailment models or human review for high-stakes text.",
        "Word overlap is only a first filter: a paraphrase can look unsupported and a wrong sentence made of right words can look supported.",
      ],
      figure: "Checklist of four detectors (citation check, answer agreement, entailment model, human review), each with a reliability and cost bar.",
    },
    {
      label: "Mitigate it",
      points: [
        "Retrieve evidence and instruct the model to answer only from it and to abstain when it is missing (RAG).",
        "Lower the temperature, constrain the output format, and use tools such as a calculator or database for facts and arithmetic.",
        "Add a verification step, show sources, and keep a person in the loop for risky decisions.",
      ],
      figure: "Layered shield diagram: retrieval, instructions, decoding limits, tools, verification, human review, with a hallucination arrow stopped at the outer layers.",
      pitfalls: [
        {
          lead: "RAG reduces hallucination, it does not remove it",
          text: "A wrong, old or misleading retrieved chunk can still produce a confident wrong answer. Check retrieval and grounding together.",
        },
        {
          lead: "Lower temperature is not a cure",
          text: "It makes the likely token more likely. If the likely token is wrong, the answer is repeatedly wrong. It reduces randomness, not ignorance.",
        },
      ],
    },
    {
      label: "Impact",
      points: [
        "The outputs are invented information, unsupported claims and fabricated references.",
        "If the output is not checked, they can lead to inaccurate decisions, communication or reporting.",
        "The risk grows with the stakes, so legal, medical and financial uses need citations, checks and a person who signs off.",
      ],
      figure: "Three output chips (invented information, unsupported claims, fabricated references) feeding a decision box; a check gate in front of the box turns the risk meter from red to green.",
    },
    {
      label: "Claim support rate",
      points: [
        "Treat each checkable statement in an answer as one claim and label it supported or not supported by the evidence.",
        "The claim support rate is the share of claims that are supported.",
        "Every claim counts in the denominator, so one invented claim lowers the rate however fluent the rest is.",
      ],
      formula: T`\text{rate}=\dfrac{\#\{\text{supported claims}\}}{\#\{\text{claims}\}}`,
      inWords: "count the claims the evidence supports and divide by all the claims in the answer.",
      symbols: [
        { sym: "$\\text{rate}$", means: "the claim support rate, a number from 0 to 1" },
        { sym: "$\\#\\{\\text{supported claims}\\}$", means: "how many claims the evidence supports" },
        { sym: "$\\#\\{\\text{claims}\\}$", means: "how many claims the answer makes in all" },
      ],
      figure: "A row of claim chips, each marked supported or not supported, with the rate written beneath as supported over all.",
      pitfalls: [
        {
          lead: "Rate is not the unsupported share",
          text: "The rate counts the supported claims. The unsupported share is its complement, one minus the rate. A high rate is the good outcome.",
        },
      ],
    },
    {
      label: "Intrinsic and extrinsic side by side",
      points: [
        "An intrinsic error contradicts the source; an extrinsic error goes beyond it.",
        "A detector that compares each claim with the evidence can catch both, but each kind shows up differently.",
      ],
      table: {
        caption: "The two kinds of hallucination and how each can be caught",
        cols: ["Kind", "What goes wrong", "Example", "Typical detector"],
        rows: [
          ["Intrinsic", "The answer contradicts the source it was given", "The source gives one time limit and the answer states a different one", "Compare the claim with the cited chunk; a contradiction check or a person"],
          ["Extrinsic", "The answer adds a claim the source neither supports nor contradicts", "An invented fee or a citation that does not exist", "A groundedness check flags the sentence with low support; a citation check"],
        ],
      },
      figure: "Two rows of a small table: intrinsic and extrinsic, each with its failure, an example and a detector.",
    },
    {
      label: "Remember",
      points: [
        "A hallucination is a fluent claim the evidence does not support.",
        "Intrinsic contradicts the given source; extrinsic adds what it never says.",
        "Models predict plausible text, hold frozen knowledge and rarely abstain.",
        "Support is the share of a sentence's content words found; it passes at the threshold.",
        "Retrieval, lower temperature and checks reduce hallucination; none removes it.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-3-1.js.
  intuition: {
    text: T`A fluent answer is only as good as its evidence. The toy check gives each sentence a support score, the share of its content words found in the best chunk, and calls the sentence supported when the score reaches the threshold. At {{s.tau}} the scores {{f.ground.0.support}}, {{f.ground.1.support}} and {{f.ground.2.support}} leave {{supportedCount}} of {{scoredCount}} sentences supported, a rate of {{f.fraction}}. At {{s.hi}} only {{hi.supportedCount}} passes. Move the threshold to see which sentences drop out.`,
    figure: "A threshold slider with a number box. Below it, one row per answer sentence: the sentence, its fixed support score, and the printed verdict supported or not supported. A summary line gives how many sentences are supported and the rate. A live region speaks the summary after each change.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model answers an assessment-review question in three sentences, S1 to S3, using two chunks, C1 and C2, listed in step 1. Score each sentence by the share of its content words found in its best chunk, with threshold {{s.tau}}. Give the fraction supported to four decimals and name the unsupported sentence. A second part scores a closed-book answer.`,
    steps: [
      {
        label: "List the chunks and split the answer into sentences",
        calc: T`C1: {{s.c1}}
C2: {{s.c2}}
S1: {{s.sent.0}}
S2: {{s.sent.1}}
S3: {{s.sent.2}}`,
        why: "The check works one sentence at a time, so one bad sentence cannot hide inside a good answer.",
      },
      {
        label: "List the content words of each sentence",
        calc: T`S1 ({{ground.0.total}} words): {{s.tok.0}}
S2 ({{ground.1.total}} words): {{s.tok.1}}
S3 ({{ground.2.total}} words): {{s.tok.2}}`,
        why: "Function words such as a, the, of, to, you, have and may are dropped; every other word, and every number, is kept, so the numbers and the nouns decide the score.",
      },
      {
        label: "Find the best chunk for each sentence",
        calc: T`S1: best chunk {{s.chunk.0}}, {{ground.0.found}} of {{ground.0.total}} words found, missing {{s.miss.0}}
S2: best chunk {{s.chunk.1}}, {{ground.1.found}} of {{ground.1.total}} words found, missing {{s.miss.1}}
S3: best chunk {{s.chunk.2}}, {{ground.2.found}} of {{ground.2.total}} words found, missing {{s.miss.2}}`,
        why: "When no chunk holds any of a sentence's words, the first chunk is named and the score is 0 either way.",
      },
      {
        label: "Score each sentence",
        formula: T`\text{support}(s)=\dfrac{\text{words of }s\text{ in chunk}}{\text{words of }s}`,
        inWords: "divide the content words of the sentence found in its best chunk by all the content words of the sentence.",
        calc: T`support(S1) = {{ground.0.found}} / {{ground.0.total}} = {{f.ground.0.support}}
support(S2) = {{ground.1.found}} / {{ground.1.total}} = {{f.ground.1.support}}
support(S3) = {{ground.2.found}} / {{ground.2.total}} = {{f.ground.2.support}}`,
        why: "Support is a share, so it lies between zero and one; a sentence with no content word in the chunk scores zero however fluent it reads.",
      },
      {
        label: "Apply the threshold",
        formula: T`\text{support}(s)\ge\theta`,
        inWords: "compare each support with the threshold: at or above it the sentence is supported, below it is not.",
        calc: T`$\theta$ = {{s.tau}}
S1: {{f.ground.0.support}} against {{s.tau}}: {{s.verdict.0}}
S2: {{f.ground.1.support}} against {{s.tau}}: {{s.verdict.1}}
S3: {{f.ground.2.support}} against {{s.tau}}: {{s.verdict.2}}`,
        why: "The threshold is a design choice: raising it turns away paraphrases that share few words, and lowering it lets weak matches through.",
      },
      {
        label: "Take the fraction",
        formula: T`\text{fraction}=\dfrac{\#\{s:\text{support}(s)\ge\theta\}}{\#\text{sentences}}`,
        inWords: "count the sentences whose support reaches the threshold and divide by the number of sentences.",
        calc: T`supported = {{supportedCount}} of {{scoredCount}}
fraction = {{supportedCount}} / {{scoredCount}} = {{f.fraction}}`,
        why: "S3 adds a fee that no evidence mentions, which is an extrinsic hallucination. Counting each sentence as one claim gives the same claim support rate, {{f.fraction}}.",
      },
      {
        ask: T`Part 2: with no retrieval, the model answers the same question. Score its answer against the same chunks and threshold.`,
        label: "Check the closed-book answer the same way",
        formula: T`\text{support}(s)=\dfrac{\text{words of }s\text{ in chunk}}{\text{words of }s}`,
        inWords: "divide the words of the closed-book sentence found in its best chunk by all its content words.",
        calc: T`question: {{s.question}}
closed-book answer: {{s.closed}}
evidence: {{s.c1}}
support = {{closed.found}} / {{closed.total}} = {{f.closed.support}}
{{f.closed.support}} against {{s.tau}}: {{s.closedVerdict}}`,
        why: "The answer says {{closedDays}} days where the evidence says {{days}} working days. It is caught only because most of its words are missing from the evidence; a wrong sentence built from the evidence's own words could slip through, so word overlap is a screen, not proof.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Both lanes get the same question: {{s.question}}" },
      { caption: "Closed book, the model writes from memory alone: {{s.closed}}" },
      { caption: "Checked against the corpus, that answer has support {{f.closed.support}} against the threshold {{s.tau}}, so {{s.closedVerdict}}." },
      { caption: "The retrieval lane asks the same question, but looks up evidence first." },
      { caption: "Retrieval scores every chunk and keeps the top {{rag.topK}}: {{s.retrieved}}." },
      { caption: "The prompt joins the rule, the top {{rag.topK}} chunks and the question: {{rag.prompt.total}} tokens, counting one word as one token." },
      { caption: "The model writes only from that context and cites {{s.cites}}." },
      { caption: "The same check on the grounded answer finds {{rag.grounded.supportedCount}} of {{rag.grounded.scoredCount}} sentences supported, a rate of {{f.rag.grounded.fraction}}." },
    ],
  },
  check: [
    {
      q: "The evidence says a review can be requested within {{days}} working days, but the model answers {{closedDays}} days. What kind of hallucination is this?",
      options: [
        "Extrinsic: it adds a claim that the source never mentions",
        "Intrinsic: it contradicts the source it was given",
        "Neither, because a fluent sentence cannot be a hallucination",
        "A retrieval failure, because the wrong chunk was picked",
      ],
      answer: 1,
      why: [
        "Not correct: an extrinsic claim is one the source neither supports nor contradicts, such as an invented fee. Here the source speaks to the question and the answer disagrees with it.",
        "Correct: the answer states {{closedDays}} days against the {{days}} working days in the source, so it contradicts what it was given. That is an intrinsic hallucination.",
        "Not correct: fluency measures how plausible the text sounds, not whether the facts hold. A smooth sentence can still be unsupported.",
        "Not correct: the evidence is in hand and says {{days}}, so retrieval did its job. The generated answer disagrees with it.",
      ],
    },
    {
      q: "The second sentence has support {{f.ground.1.support}}, so at a threshold of {{s.tau}} it counts as supported. What happens when the threshold is raised to {{s.hi}}?",
      options: [
        "Its support falls to {{s.hi}}, so it fails the check",
        "It stays supported, because passing once is permanent",
        "It is dropped from the count, so the fraction uses fewer sentences",
        "Its support stays {{f.ground.1.support}}, below the new threshold, so it fails",
      ],
      answer: 3,
      why: [
        "Not correct: the support score depends on the sentence and the evidence only. Moving the threshold never changes it.",
        "Not correct: the verdict is recomputed against the current threshold each time, so a stricter threshold can reverse it.",
        "Not correct: every sentence with content words stays in the denominator. The count of supported sentences falls, the number of sentences does not.",
        "Correct: the score {{f.ground.1.support}} is fixed, and {{f.ground.1.support}} is below {{s.hi}}. A stricter threshold supports fewer sentences: {{hi.supportedCount}} of {{scoredCount}} here.",
      ],
    },
    {
      q: "A system retrieves evidence, cites chunk ids and answers only from the context. Why can it still hallucinate?",
      options: [
        "Retrieval can return a wrong or old chunk, and the model can add claims the chunks do not contain",
        "Retrieval leaves the prompt unchanged, so the model still answers from its own memory alone",
        "The model retrains on every retrieved chunk, so one bad chunk changes its weights for good",
        "It cannot, because any answer that carries a citation is true whenever the citation exists",
      ],
      answer: 0,
      why: [
        "Correct: RAG is only as good as its retrieval and the generator's faithfulness. A bad chunk gives a confident wrong answer, and the model can still go beyond the text.",
        "Not correct: retrieval puts the chunks into the prompt, which is the whole point. The failure is in what is retrieved or how it is used.",
        "Not correct: retrieval changes the prompt, not the weights. Nothing is retrained when a chunk is read.",
        "Not correct: a citation shows where a claim came from, not that the claim matches it. The cited chunk may not say what the sentence says.",
      ],
    },
    {
      q: "An answer makes {{input.claims}} claims and the evidence supports {{input.supported}} of them. What is the claim support rate?",
      compute: true,
      options: [
        "The unsupported claims divided by all claims",
        "The supported claims divided by one fewer than all claims",
        "The supported claims divided by all claims",
        "All claims divided by the supported claims",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.share}} is {{alt.unsupported}} / {{input.claims}}, the unsupported share. The rate counts the supported claims, so this is one minus the rate.",
        "Not correct: {{f.alt.short}} divides by {{alt.fewer}}, one fewer than the {{input.claims}} claims. Every claim counts in the denominator, supported or not.",
        "Correct: {{input.supported}} supported claims out of {{input.claims}} gives {{f.alt.rate}}.",
        "Not correct: {{f.alt.inverted}} is {{input.claims}} / {{input.supported}}, the ratio upside down. A rate of supported claims cannot exceed 1.",
      ],
    },
    {
      q: "A model keeps stating a wrong fact. Setting the temperature to 0 has what likely effect?",
      options: [
        "The wrong fact disappears, because randomness was the only cause of it",
        "It is repeated more reliably, because the likeliest token always wins",
        "The model starts to cite its sources, because it is now more careful",
        "The model learns the correct fact, because low randomness sharpens its weights",
      ],
      answer: 1,
      why: [
        "Not correct: temperature changes how spread out the choice is, not what the model knows. If the likeliest token is wrong, it stays wrong.",
        "Correct: a low temperature makes the likeliest token more likely. A likely wrong answer becomes reliably wrong, so this reduces randomness, not ignorance.",
        "Not correct: citing needs evidence in the prompt, which retrieval supplies. Decoding settings add no sources.",
        "Not correct: temperature acts when text is generated and changes no weights. Nothing is learned from it.",
      ],
    },
  ],
  exam: [
    {
      title: "Explain hallucination, its causes and mitigations",
      marks: 10,
      prompt: "Define hallucination in large language models, give three causes and three mitigations, and illustrate with an example.",
      parts: [
        {
          ask: "Define hallucination and give the two kinds.",
          marks: 2,
          answer: "1 mark: a hallucination is a fluent claim not supported by the evidence or by fact. 1 mark: intrinsic means it contradicts the source it was given; extrinsic means it adds claims the source neither supports nor contradicts.",
        },
        {
          ask: "Give three causes.",
          marks: 3,
          answer: "1 mark: the next-token objective rewards plausible text, not truth. 1 mark: parametric knowledge is frozen, missing for rare facts and stale for recent ones. 1 mark: the model almost never abstains, and sampling randomness can add errors.",
        },
        {
          ask: "Give three mitigations.",
          marks: 3,
          answer: "1 mark: RAG with an instruction to answer only from the evidence, cite chunk ids and say when the context is insufficient. 1 mark: lower temperature and constrained output formats. 1 mark: tools for facts and arithmetic, plus a verification step and human review for high-stakes use.",
        },
        {
          ask: "Give an example.",
          marks: 2,
          answer: "1 mark: without retrieval a model answers that reviews are allowed within 14 days, a generic guess, while the handbook chunk says 10 working days. 1 mark: with retrieval the answer says 10 working days with a citation [C17], so the claim can be checked.",
        },
      ],
    },
    {
      title: "Groundedness by hand",
      marks: 5,
      prompt: "Evidence C1: Students may request a review within 10 working days of the result being released. Evidence C2: A review request must include the assessment identifier and a written rationale. An answer says: You have 10 working days to request a review. The request needs a written rationale. A fee of 500 rupees applies. Using content words only, score each sentence against the best chunk and apply a 0.6 threshold.",
      parts: [
        {
          ask: "Score sentence 1.",
          marks: 1,
          answer: "1 mark: content words 10, working, days, request, review; all five are in C1, so support = 5/5 = 1.0.",
          check: { label: "Support of sentence 1 (1 number)", expectedKey: "supportS1", steps: ["Share of its content words found in the best chunk."] },
        },
        {
          ask: "Score sentence 2.",
          marks: 1,
          answer: "1 mark: content words request, needs, written, rationale; three of four are in C2 (needs is missing), so support = 3/4 = 0.75.",
          check: { label: "Support of sentence 2 (1 number)", expectedKey: "supportS2", steps: ["Three of its four content words appear in the chunk."] },
        },
        {
          ask: "Score sentence 3.",
          marks: 1,
          answer: "1 mark: content words fee, 500, rupees, applies; none appears in either chunk, so support = 0.",
          check: { label: "Support of sentence 3 (1 number)", expectedKey: "supportS3", steps: ["None of its content words appear in any chunk."] },
        },
        {
          ask: "Give the fraction supported and name the failure.",
          marks: 2,
          answer: "1 mark: sentences 1 and 2 reach 0.6 and sentence 3 does not, so 2 of 3 are supported: 2/3 = 0.6667. 1 mark: sentence 3 is an extrinsic hallucination, a fee that no evidence mentions.",
          check: { label: "Fraction of sentences supported (1 number, 4 decimals)", expectedKey: "fraction", steps: ["{{supportedCount}} of {{scoredCount}} reach the threshold: divide the count by the number of sentences."] },
        },
      ],
    },
    {
      title: "Groundedness from given overlaps",
      marks: 10,
      prompt: "An assistant answers a question in four sentences. For each sentence, the content words found in its best evidence chunk, out of all its content words, are: S1 4 of 4, S2 3 of 5, S3 2 of 5, S4 3 of 4. Use a threshold of 0.6.",
      parts: [
        {
          ask: "Compute the support of each sentence.",
          marks: 3,
          answer: "1 mark: S1 = {{ex.found.0}}/{{ex.total.0}} = {{f.exSupports.0}}. 1 mark: S2 = {{ex.found.1}}/{{ex.total.1}} = {{f.exSupports.1}} and S3 = {{ex.found.2}}/{{ex.total.2}} = {{f.exSupports.2}}. 1 mark: S4 = {{ex.found.3}}/{{ex.total.3}} = {{f.exSupports.3}}.",
          check: { label: "Support of S1 to S4 (4 numbers)", expectedKey: "exSupports", steps: ["Divide the words found by all the content words of the sentence, one sentence at a time."] },
        },
        {
          ask: "Apply the threshold and give the fraction of sentences supported.",
          marks: 2,
          answer: "1 mark: S1, S2 and S4 reach the threshold, and S2 passes because a score equal to the threshold counts as supported; S3 does not. 1 mark: {{ex.supportedCount}} of {{ex.scoredCount}} are supported, so the fraction is {{f.exFraction}}.",
          check: { label: "Fraction of sentences supported (1 number)", expectedKey: "exFraction", steps: ["A sentence passes when its support is at least the threshold, so equal counts as a pass."] },
        },
        {
          ask: "Say which sentence to flag and what kind of hallucination it may be.",
          marks: 2,
          answer: "1 mark: flag S3, the only unsupported sentence and the one with the lowest support. 1 mark: most of its words are missing from the evidence, so it is probably extrinsic, an added claim; a person checks that it does not contradict the source.",
        },
        {
          ask: "Explain why a high fraction does not prove the answer is true.",
          marks: 3,
          answer: "1 mark: word overlap is only a screen, because a faithful paraphrase can score low. 1 mark: a wrong sentence made of the evidence's own words can score high, and S2 sits exactly on the threshold. 1 mark: for high-stakes text add a citation check, a stronger entailment model or human review.",
        },
      ],
    },
    {
      title: "Causes and mitigation of hallucination",
      marks: 10,
      prompt: "A university deploys a question-answering assistant. Discuss why it may state unsupported claims and how you would reduce and detect them.",
      parts: [
        {
          ask: "Explain three causes of unsupported claims.",
          marks: 3,
          answer: "1 mark: the model is trained to predict plausible next tokens, not true ones, so fluent text is not evidence of fact. 1 mark: its knowledge is frozen in the weights, so rare, private or recent facts are missing or stale. 1 mark: it rarely says it does not know, and high-temperature sampling adds variety and can add errors.",
        },
        {
          ask: "Describe how retrieval reduces the problem, and what it cannot fix.",
          marks: 3,
          answer: "1 mark: RAG puts relevant, current chunks in the prompt with the rule to answer only from them. 1 mark: citations and an abstention rule let each claim be traced, and the assistant says the context is insufficient when the evidence is missing. 1 mark: it cannot fix a wrong or old chunk, or claims the model adds beyond the chunks, so hallucination is reduced, not removed.",
        },
        {
          ask: "Name two further mitigations and say how each works.",
          marks: 2,
          answer: "1 mark: lower temperature and constrained output formats reduce randomness, but a likely wrong token stays wrong. 1 mark: tools for facts and arithmetic, a verification step and human review for risky decisions check the answer outside the model.",
        },
        {
          ask: "Say how you would detect unsupported claims before they reach a student.",
          marks: 2,
          answer: "1 mark: a groundedness check scores each sentence against the evidence and flags those below a threshold. 1 mark: add a citation check, answer agreement across samples, and human review for high-stakes text, since overlap alone can be fooled.",
        },
      ],
    },
  ],
  trainer: {
    question: "Define hallucination in large language models, explain why it happens and how a RAG system reduces it, and say what RAG cannot fix. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition and kinds",
        marks: 2,
        answer: "A hallucination is a fluent claim that the evidence or facts do not support. Intrinsic: contradicts the given source. Extrinsic: adds an unsupported claim.",
        earn: "1 mark for the definition. 1 mark for the two kinds.",
      },
      {
        name: "Causes",
        marks: 3,
        answer: "The objective rewards plausible next tokens, not true ones; knowledge in the weights is frozen, missing or stale; models rarely say I do not know and sampling adds variety.",
        earn: "1 mark for each cause: the objective, frozen knowledge, and no abstention with sampling variety.",
      },
      {
        name: "How RAG reduces it",
        marks: 3,
        answer: "RAG retrieves relevant, current chunks and puts them in the prompt with the rule answer only from the context, cite chunk ids and say the context is insufficient when the answer is missing. Claims can then be traced and checked, and updating knowledge means re-indexing, not retraining.",
        earn: "1 mark for evidence in the prompt. 1 mark for citations. 1 mark for abstention.",
      },
      {
        name: "What RAG cannot fix",
        marks: 2,
        answer: "If retrieval returns the wrong or an outdated chunk the model can still answer confidently from it, and a model can add claims beyond the chunks. So measure Recall@k, MRR and nDCG for retrieval and a groundedness check for the answer, such as a sentence-support fraction (2 of 3 supported in the toy example).",
        earn: "1 mark for the limit. 1 mark for the checks.",
      },
    ],
    mistakes: [
      "Treating a confident, well-written answer as evidence that it is true.",
      "Saying RAG eliminates hallucination.",
      "Naming causes with no link to the training objective or frozen knowledge.",
      "Listing mitigations without saying how they work.",
      "Giving no example, which loses the illustration marks.",
    ],
  },
  data: {
    closedBook: { question: "How long do I have to request an assessment review?", answer: "Most universities allow a grade review within 14 days of the result." },
    grounded: { answer: "10 working days from the release of the result [C17]." },
    chunks: [
      { id: "C1", text: "Students may request a review within 10 working days of the result being released." },
      { id: "C2", text: "A review request must include the assessment identifier and a written rationale." },
    ],
    answer: "You have 10 working days to request a review. The request needs a written rationale. A fee of 500 rupees applies.",
    threshold: 0.6,
    // See-it corpus: the two worked chunks plus two distractors, so retrieval has something to rank. ids follow the handbook set.
    rag: {
      question: "How long do I have to request an assessment review?",
      topK: 2,
      chunks: [
        { id: "C17", text: "Students may request a review within 10 working days of the result being released." },
        { id: "C08", text: "A review request must include the assessment identifier and a written rationale." },
        { id: "C31", text: "Assessment results are released through the student portal after approval." },
        { id: "C04", text: "Parking permits must be renewed annually." },
      ],
    },
    // Exam problem 3 givens: content words found and content words in all, per sentence.
    exam2: { found: [4, 3, 2, 3], total: [4, 5, 5, 4] },
    computed: {
      support1: "groundedness(answer, chunks).sentences[0].support = 1.0 (chunk C1)",
      support2: "groundedness(...).sentences[1].support = 0.75 (chunk C2, missing: needs)",
      support3: "groundedness(...).sentences[2].support = 0 (missing: fee, 500, rupees, applies)",
      fraction: "groundedness(...).fraction = 2/3 = 0.6667",
    },
  },
};
