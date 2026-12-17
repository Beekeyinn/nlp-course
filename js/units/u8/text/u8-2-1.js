// 8.2.1 Explainable NLP. Focus topic: all parts. Deletion-test numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u8-2-1",
  title: "Explainable NLP",
  theory: [
    {
      label: "Why we ask for explanations",
      points: [
        "A sentiment model reads The film was not good and answers negative with 0.92; which words made it say so?",
        "Explanations help debug a model, spot shortcuts such as relying on a name, trust a decision and check fairness.",
        "They also meet rules that require a reason.",
        "Accuracy alone cannot show any of this.",
      ],
      figure: "The sentence with a prediction bubble negative 0.92; a magnifier hovers over each word, with a question mark above the whole sentence.",
    },
    {
      label: "Two routes: by design or after the fact",
      points: [
        "A model can be interpretable by design, such as a linear classifier whose word weights you read, or a short rule list.",
        "A black box, such as a transformer, is explained after the fact.",
        "Explanations are local if they cover one prediction and global if they describe the whole model.",
      ],
      figure: "Two lanes: a linear model with readable word weights, and a deep network with a separate explainer box beside it; a local zoom-in on one sentence versus a global overview.",
    },
    {
      label: "The families of methods",
      points: [
        "Attention visualisation shows where weight went.",
        "Feature attribution scores each input word: gradients, occlusion, LIME, SHAP.",
        "Probing tests what a hidden layer knows.",
        "Counterfactuals ask which small change flips the answer.",
        "Example-based methods show similar training cases; a model can also write a rationale in words.",
      ],
      pitfalls: [
        { lead: "Methods can disagree.", text: "Attention, gradients and SHAP often rank words differently. Say which method you used, and do not present one ranking as the truth." },
        { lead: "Tokens are not words.", text: "Models read sub-word tokens, so a score on a piece such as un may need to be combined before you talk about the word." },
      ],
      figure: "A fan of six boxes leaving the model, one per family; the first two, attention and attribution, are linked to the next two subjects.",
    },
    {
      label: "Plausible is not faithful",
      points: [
        "A plausible explanation looks reasonable to a person.",
        "A faithful explanation reflects what actually drove the prediction.",
        "They can disagree: a fluent rationale may hide a shortcut.",
        "An exam answer should say which one a method claims, and how it was checked.",
      ],
      pitfalls: [
        { lead: "Plausible does not mean faithful.", text: "A neat written rationale can come from a model that used a shortcut. Faithfulness needs a test such as deletion." },
      ],
      figure: "A two-by-two grid of plausible against faithful; the corner plausible but not faithful is flagged as the dangerous one.",
    },
    {
      label: "Is attention an explanation?",
      points: [
        "Jain and Wallace (2019) found that attention weights often disagree with gradient importance and that very different weights can give the same prediction.",
        "Wiegreffe and Pinter (2019) replied that the answer depends on what we mean by explanation.",
        "Practical view: attention is a clue to inspect, not proof of a reason.",
      ],
      formula: T`z=\sum_j a_j\,v_j`,
      inWords: "the output adds each value row times its weight, so quite different weights can add up to the same output.",
      symbols: [
        { sym: "$z$", means: "the output of one attention step, a vector" },
        { sym: "$a_j$", means: "the attention weight on value row j" },
        { sym: "$v_j$", means: "value row j, a vector" },
        { sym: "$j$", means: "one value row; the sum runs over every row" },
      ],
      pitfalls: [
        { lead: "A bright word is not always the cause.", text: "Attention shows where weight went. Deleting that word may change nothing, so test it before you say it caused the answer." },
      ],
      figure: "Two attention maps over the same sentence with different bright cells and an equals sign between their identical outputs.",
    },
    {
      label: "Test faithfulness with deletion",
      points: [
        "Remove the word an explanation calls most important and see whether the prediction falls.",
        "With P(negative) = 0.92 on the full text and 0.40 without the top word, comprehensiveness is 0.92 - 0.40 = 0.52.",
        "Keep only the top word and get 0.85: sufficiency is 0.92 - 0.85 = 0.07, small, so that word nearly suffices.",
      ],
      formula: T`\text{comprehensiveness}=p(x)-p(x\ \text{without}\ r),\qquad \text{sufficiency}=p(x)-p(r)`,
      inWords: "a faithful rationale r should, when removed, hurt the prediction a lot, and when kept alone, hurt it very little.",
      symbols: [
        { sym: "$p(x)$", means: "the model's probability for the predicted class on the full text" },
        { sym: "$r$", means: "the rationale: the words the explanation names as most important" },
        { sym: "$x\\ \\text{without}\\ r$", means: "the text with the rationale words removed" },
        { sym: "$p(x\\ \\text{without}\\ r)$", means: "the probability for the same class when the rationale is removed" },
        { sym: "$p(r)$", means: "the probability for the same class when only the rationale is kept" },
        { sym: "$\\text{comprehensiveness}$", means: "the drop caused by removing the rationale; large when the words mattered" },
        { sym: "$\\text{sufficiency}$", means: "the drop when only the rationale is kept; small when the words nearly suffice" },
      ],
      figure: "Three bars for one sentence: full text 0.92, text without the top word 0.40, only the top word 0.85; two brackets label the drops 0.52 and 0.07.",
    },
    {
      label: "Explaining large language models",
      points: [
        "An LLM can write a step-by-step explanation of its answer, but that text is another generated output.",
        "It is not guaranteed to match the computation, so treat self-explanations as plausible stories.",
        "Attribution, deletion tests and probing remain the way to check a claim against the model's behaviour.",
      ],
      figure: "A prompt, an answer and a written rationale; a dotted arrow from the rationale to the hidden computation carries a question mark.",
    },
    {
      label: "What a good explanation answers",
      points: [
        "State the audience, whether it is local or global, the method, and how you checked it.",
        "Then report its limits.",
        "For heatmaps and attribution, the next two subjects give the working: reading an attention map, then computing leave-one-out and Shapley scores by hand.",
      ],
      pitfalls: [
        { lead: "Explaining a wrong answer explains the wrong answer.", text: "An attribution describes why the model said what it said, even if that was a mistake. It does not show the right answer." },
      ],
      figure: "A checklist card with four ticks: audience, scope, method, check; a final box lists the limits.",
    },
    {
      label: "Comparing two explainers",
      reactOnly: true,
      points: [
        "Two explainers may name different words, so score both the same way.",
        "X names “{{cmp.x.word}}”: removing it leaves {{n.cmp.x.without}}, and keeping only it leaves {{n.cmp.x.only}}.",
        "Y names “{{cmp.y.word}}”: removing it leaves {{n.cmp.y.without}}, and keeping only it leaves {{n.cmp.y.only}}.",
        "X has the higher comprehensiveness, {{n.cmp.x.comprehensiveness}} against {{n.cmp.y.comprehensiveness}}, and the lower sufficiency, {{n.cmp.x.sufficiency}} against {{n.cmp.y.sufficiency}}, so X is more faithful here.",
      ],
      figure: "Two small bar pairs side by side, one per explainer, each showing the drop on removal and the drop when only the word is kept.",
    },
    {
      label: "Families of explanation methods compared",
      reactOnly: true,
      points: [
        "Each family reads a different part of the model and has its own cost and its own check.",
        "Treat the table as a guide: cost depends on the model and the text.",
      ],
      table: {
        caption: "Families of explanation methods",
        cols: ["Family", "What it reads", "Local or global", "Cost", "How to check it"],
        rows: [
          ["Attention visualisation", "The attention weights inside the model", "Local: one input at a time", "Low: one forward pass", "Delete the bright word and see whether the prediction moves"],
          ["Feature attribution", "Gradients, or the effect of removing or masking words", "Local, and can be averaged into a global view", "Low for gradients; high for occlusion, LIME, SHAP (many runs)", "Run the deletion test: comprehensiveness and sufficiency"],
          ["Probing", "Hidden vectors, with a small classifier on top", "Global: about the model", "Moderate: a probe must be trained", "Compare the probe with one trained on random vectors"],
          ["Counterfactuals", "The model's answers on edited inputs", "Local: one input at a time", "Moderate: a small edit must be found", "Check that the edited text is natural and the answer really flips"],
          ["Example-based", "Training cases that resemble the input", "Local, or global as a set", "Moderate: a nearest-neighbour search", "Ask whether a person finds the examples alike"],
          ["Written rationale", "Text the model writes about its own answer", "Local: one answer at a time", "Low: one more generation", "Test its claim by deletion: it may not match the computation"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "A model is readable by design or explained after the fact.",
        "Plausible looks reasonable; faithful reflects the real cause.",
        "Comprehensiveness: the drop when the rationale is removed. Sufficiency: the drop when only it is kept.",
        "A faithful rationale has high comprehensiveness and low sufficiency.",
        "Attention is a clue to test, not proof.",
        "A written rationale is another output: check it.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "A sentiment model gives P(negative) = 0.92 for the review. An explanation method names one word as most important. Removing that word gives P(negative) = 0.40; keeping only that word gives 0.85. (10 marks)",
      parts: [
        {
          ask: "Compute comprehensiveness and sufficiency.",
          marks: 4,
          answer: "1 mark: comprehensiveness is the full-text probability minus the probability without the word. 1 mark: {{n.del.full}} - {{n.del.withoutTop}} = {{n.deletion.comprehensiveness}}. 1 mark: sufficiency is the full-text probability minus the probability with only the word. 1 mark: {{n.del.full}} - {{n.del.onlyTop}} = {{n.deletion.sufficiency}}.",
          check: {
            label: "Comprehensiveness and sufficiency (2 numbers)",
            expectedKey: "exDeletion",
            steps: ["Subtract the probability without the word from {{n.del.full}}.", "Subtract the probability with only the word from {{n.del.full}}."],
          },
        },
        {
          ask: "Interpret the two numbers.",
          marks: 3,
          answer: "1 mark: a large comprehensiveness, {{n.deletion.comprehensiveness}}, means that removing the word hurts the prediction a lot, so the word matters. 1 mark: a small sufficiency, {{n.deletion.sufficiency}}, means that the word alone almost gives the same prediction. 1 mark: together they support the claim that the explanation is faithful.",
        },
        {
          ask: "Distinguish a faithful explanation from a plausible one.",
          marks: 3,
          answer: "1 mark: a plausible explanation looks reasonable to a human. 1 mark: a faithful one reflects what really drove the model's prediction. 1 mark: a deletion test like this one checks faithfulness; human approval alone checks only plausibility.",
        },
      ],
    },
    {
      prompt: "Discuss whether attention weights are an explanation of a transformer's prediction. (10 marks)",
      parts: [
        {
          ask: "State what an attention map shows.",
          marks: 3,
          answer: "1 mark: each row shows how a query token distributed its weight over the key tokens. 1 mark: the weights are positive and sum to 1. 1 mark: a bright cell shows where weight went, which is a clue about what information flowed.",
        },
        {
          ask: "Give evidence against treating attention as explanation.",
          marks: 4,
          answer: "1 mark: Jain and Wallace (2019) found that attention weights often disagree with gradient-based importance. 1 mark: quite different weights can give the same output. 1 mark: example: with value rows A = {{t.att.a}}, B = {{t.att.b}} and D = {{t.att.d}}, weights {{n.att.w1.0}} on A and {{n.att.w1.1}} on B give the output {{t.att.out1}}, and weight {{n.att.w2.2}} on D gives the same output {{t.att.out2}}. 1 mark: later layers and many heads also mix information.",
        },
        {
          ask: "Say how you would test or replace it.",
          marks: 3,
          answer: "1 mark: use deletion or perturbation tests (comprehensiveness and sufficiency). 1 mark: use gradient or Shapley attribution, and counterfactual inputs. 1 mark: Wiegreffe and Pinter (2019) argue that attention can be a useful, plausible explanation under some definitions, so use it as a clue and confirm it.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "Two explainers for one review",
      prompt: "A sentiment model gives P(negative) = {{n.exam2.full}} for a review. Explainer X names one word: removing it gives {{n.exam2.x.without}}, and keeping only it gives {{n.exam2.x.only}}. Explainer Y names another word: removing it gives {{n.exam2.y.without}}, and keeping only it gives {{n.exam2.y.only}}. Decide which explainer is the more faithful. (10 marks)",
      parts: [
        {
          ask: "Compute comprehensiveness and sufficiency for X and for Y.",
          marks: 5,
          answer: "1 mark: both scores subtract the probability after the edit from the full-text probability {{n.exam2.full}}. 1 mark: X comprehensiveness = {{n.exam2.full}} - {{n.exam2.x.without}} = {{n.exam2.x.comprehensiveness}}. 1 mark: X sufficiency = {{n.exam2.full}} - {{n.exam2.x.only}} = {{n.exam2.x.sufficiency}}. 1 mark: Y comprehensiveness = {{n.exam2.full}} - {{n.exam2.y.without}} = {{n.exam2.y.comprehensiveness}}. 1 mark: Y sufficiency = {{n.exam2.full}} - {{n.exam2.y.only}} = {{n.exam2.y.sufficiency}}.",
          check: {
            label: "X comprehensiveness and sufficiency, then Y comprehensiveness and sufficiency (4 numbers)",
            expectedKey: "exTwo",
            steps: ["Subtract the probability without X's word from {{n.exam2.full}}, then the probability with only it.", "Do the same for Y's word."],
          },
        },
        {
          ask: "Say which explainer is more faithful, using both scores.",
          marks: 3,
          answer: "1 mark: X is the more faithful. 1 mark: removing X's word drops the probability by {{n.exam2.x.comprehensiveness}}, against {{n.exam2.y.comprehensiveness}} for Y's word, so X's word matters far more. 1 mark: keeping only X's word loses just {{n.exam2.x.sufficiency}}, against {{n.exam2.y.sufficiency}} for Y's word, so X's word nearly suffices alone.",
        },
        {
          ask: "Explain how an explanation can look reasonable and still score badly.",
          marks: 2,
          answer: "1 mark: plausible means a person finds it reasonable; faithful means it reflects what drove the prediction. 1 mark: Y's word may read sensibly yet leave the prediction almost unchanged when removed, so the model did not rely on it.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "Explainability: plausible, faithful and the methods",
      prompt: "Discuss explainable NLP. Say why explanations are needed, tell the routes and the families of methods apart, separate plausible from faithful explanations, and explain how to test faithfulness and why a model's own written rationale is not proof. (10 marks)",
      parts: [
        {
          ask: "Give the reasons for explanations and tell the routes apart.",
          marks: 3,
          answer: "1 mark: explanations help to debug a model, spot shortcuts, build trust, check fairness and meet rules that require a reason. 1 mark: a model is interpretable by design, such as a linear classifier with readable word weights, or a black box that is explained after the fact. 1 mark: an explanation is local when it covers one prediction and global when it describes the whole model.",
        },
        {
          ask: "Name the families of methods and say what each reads.",
          marks: 3,
          answer: "1 mark: attention visualisation shows where weight went, and feature attribution scores each input word by gradients, occlusion, LIME or SHAP. 1 mark: probing tests what a hidden layer knows, and counterfactuals ask which small edit flips the answer. 1 mark: example-based methods show similar training cases, and a model can also write a rationale in words.",
        },
        {
          ask: "Separate plausible from faithful and describe the deletion test.",
          marks: 2,
          answer: "1 mark: a plausible explanation looks reasonable to a person, and a faithful one reflects what drove the prediction. 1 mark: the deletion test removes the rationale to measure comprehensiveness and keeps only the rationale to measure sufficiency; a faithful rationale has a high comprehensiveness and a low sufficiency.",
        },
        {
          ask: "Explain why a written rationale from a language model is not proof, and what to do instead.",
          marks: 2,
          answer: "1 mark: the rationale is another generated output, and nothing guarantees that it matches the computation behind the answer. 1 mark: check the claim against the model's behaviour with deletion tests, attribution or probing, and treat attention as a clue to confirm.",
        },
      ],
    },
  ],
  trainer: {
    question: "Explain explainable NLP: why it is needed, the main families of methods, and whether attention is an explanation. A model gives P(negative) = 0.92; removing the top-ranked word gives 0.40 and keeping only that word gives 0.85. Compute comprehensiveness and sufficiency. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Explainable NLP is the set of methods that tell a person why a language model produced an output. Explanations are local when they cover one prediction and global when they describe the model, and they come from interpretable-by-design models or from post-hoc methods applied to a black box.",
        earn: "1 mark for explaining a prediction in human terms. 1 mark for local versus global or by-design versus post-hoc.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "Comprehensiveness = p(x) - p(x without r). Sufficiency = p(x) - p(r alone), where r is the explanation's rationale and p is the predicted probability of the original class.",
        formula: T`\text{comprehensiveness}=p(x)-p(x\ \text{without}\ r),\qquad \text{sufficiency}=p(x)-p(r)`,
        inWords: "removing a faithful rationale should lower the prediction a lot; keeping only it should lower it very little.",
        earn: "1 mark for comprehensiveness. 1 mark for sufficiency.",
      },
      {
        name: "Why, families and the attention question",
        marks: 3,
        answer: "Explanations help with debugging, shortcut detection, trust, fairness checks and regulation. Families: attention visualisation, feature attribution (gradient, occlusion, LIME, SHAP), probing, counterfactuals, example-based methods and written rationales. Attention is a clue and not proof: Jain and Wallace (2019) show that different weights can give the same output, while Wiegreffe and Pinter (2019) argue it depends on the definition. A plausible explanation can be unfaithful, so test with deletion.",
        earn: "1 mark for a reason. 1 mark for at least three families. 1 mark for the attention debate with plausible versus faithful.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "Comprehensiveness = 0.92 - 0.40 = 0.52, large, so the word matters. Sufficiency = 0.92 - 0.85 = 0.07, small, so the word alone nearly gives the prediction.",
        earn: "1 mark for each value with a one-line reading.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Use explanation methods as evidence to be tested, not as proof, and report which method and which test were used.",
        earn: "1 mark for a conclusion that stresses checking faithfulness.",
      },
    ],
    mistakes: [
      "Calling attention weights the explanation without any caveat.",
      "Mixing up comprehensiveness (remove the rationale) and sufficiency (keep only the rationale).",
      "Treating a human-looking rationale as proof of the real reason.",
      "Listing methods with no one-line description of what each does.",
      "Ignoring the local versus global distinction.",
      "Reporting a number without saying which probability was used.",
    ],
  },
  // new fields, old site ignores. {{numbers}} filled by app/src/subjects/u8-2-1.js.
  intuition: {
    text: "An explainer names one word of the review as the reason for the prediction. Test that claim twice. Remove the word: for “{{top}}” the probability falls from {{n.del.full}} to {{n.del.withoutTop}}, a comprehensiveness of {{n.deletion.comprehensiveness}}. Keep only the word: it leaves {{n.del.onlyTop}}, a sufficiency of {{n.deletion.sufficiency}}. Pick “{{least.word}}” instead and removing it leaves the probability at {{n.least.without}}.",
    figure: "A radio group of the five review words, starting on the word the explainer names, which is also tagged named in words. Beneath it two small bar pairs: the full review against the review without the picked word, with the drop labelled comprehensiveness, and the full review against the picked word alone, with the drop labelled sufficiency. A printed note says the probabilities are illustrative. A polite live line repeats the picked word and both scores.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model labels the review “{{sentence.text}}” as {{sentence.prediction}} with probability {{n.del.full}}. An explainer names “{{top}}” as the top word. Removing it gives {{n.del.withoutTop}}, and keeping only it gives {{n.del.onlyTop}}. Find the comprehensiveness and the sufficiency of “{{top}}”, and say whether the rationale is faithful. Further part: two attention weightings that give one output.`,
    steps: [
      {
        label: "Start from the review and its prediction",
        calc: T`review: {{sentence.text}}
prediction: {{sentence.prediction}}, P(negative) = {{n.del.full}}`,
        why: "Every later probability is compared with this one, so the full-text probability is fixed first.",
      },
      {
        label: "Let the explainer name its top word",
        calc: T`ranked words: {{t.ranking}}
top word: {{top}}`,
        why: "The explainer only claims that this word drove the prediction. The next steps test the claim; they do not trust it.",
      },
      {
        label: "Remove the word and run the model again",
        calc: T`text: {{t.without}}
P(negative) = {{n.del.withoutTop}} (given)`,
        why: "If the model needed the word, the probability of the original class should fall.",
      },
      {
        label: "Comprehensiveness: the drop when the word is removed",
        formula: T`\text{comprehensiveness}=
p(x)-p(x\ \text{without}\ r)`,
        inWords: "the probability on the full text minus the probability after the named word is removed.",
        calc: T`{{n.del.full}} - {{n.del.withoutTop}} = {{n.deletion.comprehensiveness}}`,
        why: "A large drop means the model relied on the word.",
      },
      {
        label: "Keep only the word and run the model again",
        calc: T`text: {{top}}
P(negative) = {{n.del.onlyTop}} (given)`,
        why: "If the word is the reason, it should carry most of the prediction on its own.",
      },
      {
        label: "Sufficiency: the drop when only the word is kept",
        formula: T`\text{sufficiency}=p(x)-p(r)`,
        inWords: "the probability on the full text minus the probability when only the named word is kept.",
        calc: T`{{n.del.full}} - {{n.del.onlyTop}} = {{n.deletion.sufficiency}}`,
        why: "A small drop means the word alone nearly gives the prediction.",
      },
      {
        label: "Read the two numbers together",
        calc: T`comprehensiveness = {{n.deletion.comprehensiveness}}
sufficiency = {{n.deletion.sufficiency}}
high drop on removal, low drop when kept alone: the rationale is faithful`,
        why: "A faithful rationale has a high comprehensiveness and a low sufficiency. One number alone is not enough to say so.",
      },
      {
        ask: T`Part 2: from the value rows and the two weightings listed in this step, find the output under each weighting.`,
        label: "Show that attention weights can differ and give one output",
        formula: T`z=\sum_j a_j\,v_j`,
        inWords: "multiply each value row by its weight and add the rows; do it once for each weighting.",
        calc: T`value rows: A = {{t.att.a}}, B = {{t.att.b}}, D = {{t.att.d}}
weightings: {{t.att.w1}} and {{t.att.w2}}
weights {{t.att.w1}}: {{n.att.w1.0}}·{{t.att.a}} + {{n.att.w1.1}}·{{t.att.b}} + {{n.att.w1.2}}·{{t.att.d}} = {{t.att.out1}}
weights {{t.att.w2}}: {{n.att.w2.0}}·{{t.att.a}} + {{n.att.w2.1}}·{{t.att.b}} + {{n.att.w2.2}}·{{t.att.d}} = {{t.att.out2}}`,
        why: "Very different weights give the same output, so a bright cell shows where weight went and not what caused the answer. That is why the deletion test is needed.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The model reads the review: {{sentence.text}}." },
      { caption: "It predicts {{sentence.prediction}}, with P(negative) = {{n.del.full}}." },
      { caption: "The explainer ranks the words: {{t.ranking}}. The first is the one it names." },
      { caption: "Its rationale is the top word: “{{top}}”." },
      { caption: "Remove “{{top}}” and run the model again: P(negative) falls to {{n.del.withoutTop}}." },
      { caption: "Keep only “{{top}}” and run the model again: P(negative) is {{n.del.onlyTop}}." },
      { caption: "Compare both with the full text: comprehensiveness {{n.deletion.comprehensiveness}}, sufficiency {{n.deletion.sufficiency}}." },
    ],
  },
  check: [
    {
      q: "The attention map for a review is brightest on the word “{{top}}”. How would you test whether that word really drove the prediction?",
      options: [
        "Trust the map, because attention weights are probabilities that add up to one.",
        "Average the weights over every head and then trust the largest of them.",
        "Remove the word, run the model again and see whether the probability falls.",
        "Check that each row of the map sums to one and has no negative weight.",
      ],
      answer: 2,
      why: [
        "Not correct: the weights add up to one by construction. They show where weight went, and very different weights can give the same output, so they do not prove a cause.",
        "Not correct: averaging heads gives another map of where weight went. It is still a description and not a test of what the prediction needs.",
        "Correct: deleting the word and watching the probability is a test of faithfulness. For “{{top}}” the probability falls from {{n.del.full}} to {{n.del.withoutTop}}.",
        "Not correct: every softmax row sums to one with no negative weight, whatever the model did. That check says nothing about the cause.",
      ],
    },
    {
      q: "For another review, the model's probabilities are listed below: on the full review, without the top-ranked word, and with only that word. What is the comprehensiveness?",
      compute: true,
      options: [
        "The full-text probability minus the probability with only the word",
        "The full-text probability minus the probability without the word",
        "The probability with only the word minus the probability without it",
        "The probability without the word, taken as it stands",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.sufficiency}} is the sufficiency, the full-text probability minus the probability with only the word. The question asks for the drop on removal.",
        "Correct: comprehensiveness is the drop when the word is removed: {{n.alt.full}} - {{n.alt.withoutTop}} = {{f.alt.comprehensiveness}}.",
        "Not correct: {{f.alt.gap}} subtracts the two reduced probabilities from each other. Both drops are measured from the full-text probability {{n.alt.full}}.",
        "Not correct: {{f.alt.withoutTop}} is only the probability after removal. The drop is measured from the full-text probability {{n.alt.full}}.",
      ],
    },
    {
      q: "A model writes the rationale: the review is negative because of the word “{{words.4.word}}”. Removing “{{words.4.word}}” moves the probability from {{n.del.full}} to {{n.words.4.without}}. What does the test show?",
      options: [
        "The rationale is faithful, because a fluent sentence from the model reflects its computation.",
        "The rationale is faithful, because the probability changed when the word was removed.",
        "The test is invalid, because deleting a word can never change a probability.",
        "The rationale is plausible but not faithful, because the word hardly changed the prediction.",
      ],
      answer: 3,
      why: [
        "Not correct: a written rationale is another generated output. Fluent text does not show which words drove the prediction; only a test does.",
        "Not correct: the change is only {{n.words.4.comprehensiveness}}, far below the {{n.deletion.comprehensiveness}} that removing “{{top}}” gives. A faithful rationale needs a large drop.",
        "Not correct: deletion can change a probability, as removing “{{top}}” shows: {{n.del.full}} falls to {{n.del.withoutTop}}. Here it changed little.",
        "Correct: the sentence reads well, but removing the word leaves {{n.words.4.without}}, a drop of {{n.words.4.comprehensiveness}}. The rationale is plausible, not faithful.",
      ],
    },
    {
      q: "A linear classifier has word weights that you can read, and a transformer needs a separate explainer. Which description is right?",
      options: [
        "The linear model is interpretable by design; the transformer is explained after the fact.",
        "The transformer is interpretable by design; the linear model is explained only after the fact.",
        "Both are explained after the fact, because every explanation is produced post hoc.",
        "Both are interpretable by design, because each one is built from learned weights.",
      ],
      answer: 0,
      why: [
        "Correct: readable weights make the linear model interpretable by design. A black box such as a transformer is explained after the fact, locally for one prediction or globally for the model.",
        "Not correct: this swaps the roles. The transformer is the black box, and its weights are not readable word by word.",
        "Not correct: a linear model needs no separate explainer, because its word weights already are the explanation.",
        "Not correct: having learned weights is not enough. The transformer's weights are not readable as reasons, so it needs an explainer.",
      ],
    },
    {
      q: "The deletion test supports the explanation that names “{{top}}” for the worked review, so it is called faithful. What does that verdict tell you?",
      options: [
        "That the prediction is correct, because a faithful explanation guarantees accuracy.",
        "That a reader will find it convincing, because faithful means persuasive to people.",
        "That the model really relies on this word, whether or not the prediction is right.",
        "That the word should be deleted from the data, so the model stops relying on it.",
      ],
      answer: 2,
      why: [
        "Not correct: faithfulness is about the explanation matching what the model used, not about the answer being right. A faithful explanation can describe a wrong prediction.",
        "Not correct: convincing a reader is plausibility. An explanation can persuade and still miss what the model used.",
        "Correct: a faithful verdict says the explanation tracks the model's own use of the input. Removing “{{top}}” leaves {{n.del.withoutTop}}, so the model did rely on it; whether the answer is right is a separate question.",
        "Not correct: the verdict describes the model and prescribes nothing. Whether to change the data is a separate decision.",
      ],
    },
  ],
  data: {
    sentence: { text: "The film was not good", prediction: "negative", probability: 0.92 },
    deletion: { full: 0.92, withoutTop: 0.4, onlyTop: 0.85 },
    attentionDemo: { values: { A: [1, 0], B: [0, 1], D: [0.5, 0.5] }, weightsOne: { A: 0.5, B: 0.5, D: 0 }, weightsTwo: { A: 0, B: 0, D: 1 } },
    families: ["attention visualisation", "feature attribution", "probing", "counterfactuals", "example-based", "written rationales"],
    // illustrative ranking, best first. First word = the one named.
    explainer: { ranking: ["not", "good", "film", "The", "was"] },
    // illustrative P(negative) per word: removed, alone. Authored. Named word = worked deletion.
    perWord: [
      { word: "The", without: 0.91, only: 0.5 },
      { word: "film", without: 0.9, only: 0.52 },
      { word: "was", without: 0.92, only: 0.5 },
      { word: "not", without: 0.4, only: 0.85 },
      { word: "good", without: 0.88, only: 0.3 },
    ],
    // illustrative: words named by explainers X, Y in theory comparison
    compare: { x: "not", y: "good" },
    // illustrative Check compute input. Authored, not the worked review.
    alt: { full: 0.88, withoutTop: 0.3, onlyTop: 0.8 },
    // illustrative new exam problem: one review, two explainers. Authored.
    exam2: { full: 0.95, x: { without: 0.35, only: 0.9 }, y: { without: 0.88, only: 0.4 } },
    // years quoted in prose. Pinned by guard test.
    cites: { jainWallace: 2019, wiegreffePinter: 2019 },
    computed: {
      "deletion.comprehensiveness": "full - withoutTop = 0.92 - 0.40 = 0.52",
      "deletion.sufficiency": "full - onlyTop = 0.92 - 0.85 = 0.07",
      "attention.outputOne": "0.5 * A + 0.5 * B = [0.5, 0.5]",
      "attention.outputTwo": "1 * D = [0.5, 0.5]",
      "alt.comprehensiveness": "0.88 - 0.30 = 0.58",
      "exam2.x": "comprehensiveness 0.95 - 0.35 = 0.60, sufficiency 0.95 - 0.90 = 0.05",
      "exam2.y": "comprehensiveness 0.95 - 0.88 = 0.07, sufficiency 0.95 - 0.40 = 0.55",
    },
  },
};
