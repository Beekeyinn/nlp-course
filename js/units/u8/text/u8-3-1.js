// 8.3.1 Robustness and debugging. Theory and pitfalls depth. Numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u8-3-1",
  title: "Robustness and debugging",
  theory: [
    {
      label: "Robust means steady under harmless change",
      points: [
        "A model is robust if its output holds when the input changes in ways that should not matter, and shifts when it should.",
        "A sentiment model should treat “great” and the typo “graet” alike, but should flip when “not” is added.",
        "Test both kinds of change.",
      ],
      figure: "A review shown with three small edits: a typo, a synonym swap, an added not; the first two keep the label, the third flips it.",
    },
    {
      label: "How models break",
      points: [
        "Common breaks are typos and spelling variants, paraphrases, and added or removed negation.",
        "Others are new topics or styles (a model trained on film reviews meets product reviews), code-mixed or romanised Nepali, and adversarial edits.",
        "Test accuracy on the training distribution hides all of these.",
      ],
      figure: "A map of the training region with test inputs drifting outside it: typo, paraphrase, new domain, adversarial, each labelled with accuracy falling.",
    },
    {
      label: "Measure the drop",
      points: [
        "Run the same test set clean and perturbed and compare.",
        "If accuracy is 0.92 on clean text and 0.78 on text with typos, the drop is 0.92 - 0.78 = 0.14.",
        "That is 0.14 / 0.92 = 15.2 percent of the clean score.",
        "Report the perturbation type, since each tests a different weakness.",
      ],
      formula: T`\Delta=\text{acc}_{\text{clean}}-\text{acc}_{\text{pert}},\qquad r=\dfrac{\Delta}{\text{acc}_{\text{clean}}}`,
      inWords: "the loss in accuracy when harmless changes are applied to the same inputs; the relative drop divides that loss by the clean accuracy.",
      symbols: [
        { sym: "$\\Delta$", means: "the drop: clean accuracy minus perturbed accuracy" },
        { sym: "$\\text{acc}_{\\text{clean}}$", means: "accuracy on the test set as it is" },
        { sym: "$\\text{acc}_{\\text{pert}}$", means: "accuracy on the same inputs after a harmless change, such as typos" },
        { sym: "$r$", means: "the relative drop: the drop as a share of the clean accuracy" },
      ],
      pitfalls: [
        { lead: "A drop needs a baseline.", text: "Quote the clean score beside the perturbed one. 0.78 means little without the 0.92 it fell from." },
      ],
      figure: "Two bars for clean 0.92 and perturbed 0.78 with a bracket labelling the 0.14 drop and a percentage beside it.",
    },
    {
      label: "Behavioural tests",
      points: [
        "CheckList tests behaviour like software.",
        "A minimum functionality test checks a simple capability, such as “I love it” being positive.",
        "An invariance test changes the input in a way that must not change the label, for example a name.",
        "A directional test changes it so the output must move one way, such as adding “terrible”.",
      ],
      pitfalls: [
        { lead: "Invariance tests need a rule.", text: "Changing a name must not change a sentiment label, but changing “not” must. Decide in advance which edits are label-preserving." },
      ],
      figure: "Three test cards labelled minimum functionality, invariance and directional expectation, each with an example input, an edit and the expected output.",
    },
    {
      label: "Error analysis and slices",
      points: [
        "One overall number hides weak groups.",
        "If 900 test cases score 0.95 and 100 cases of one kind score 0.50, overall accuracy is (855 + 50) / 1000 = 0.905.",
        "That looks fine while the small slice fails half the time.",
        "Sort errors into types, count each type, and slice by group, length, language and topic.",
      ],
      formula: T`\text{acc}_{\text{all}}=\dfrac{\sum_k n_k\,a_k}{\sum_k n_k}`,
      inWords: "each slice's accuracy weighted by its number of cases, then divided by the total number of cases.",
      symbols: [
        { sym: "$\\text{acc}_{\\text{all}}$", means: "the overall accuracy across every slice" },
        { sym: "$n_k$", means: "the number of cases in slice k" },
        { sym: "$a_k$", means: "the accuracy on slice k" },
        { sym: "$k$", means: "one slice of the test set; the sum runs over every slice" },
      ],
      pitfalls: [
        { lead: "Average accuracy hides weak slices.", text: "Report the metric per group, language and topic. A 0.905 overall can contain a 0.50 slice." },
      ],
      figure: "A big bar 0.95 for 900 cases and a small bar 0.50 for 100 cases merging into one overall bar 0.905 that hides the small one.",
    },
    {
      label: "Debug the data first",
      points: [
        "Many failures come from data: label noise teaches wrong answers.",
        "Duplicates and test examples leaked into training inflate scores.",
        "Spurious cues, such as a topic that always co-occurs with a label, become shortcuts.",
        "Fix the data, retrain, and keep failing cases as a regression test so they never return.",
      ],
      pitfalls: [
        { lead: "A leaked test set looks great.", text: "If test sentences also appear in the training data, scores are inflated. Remove duplicates before you split." },
        { lead: "Fixing one failure can break another.", text: "Retrain, then rerun the whole regression suite, not only the case you fixed." },
      ],
      figure: "A loop of find the errors, group them, fix data or model, retest; a regression-suite box collects every fixed failure.",
    },
    {
      label: "Behavioural tests compared",
      reactOnly: true,
      points: [
        "Each kind of test changes the input in its own way and expects its own result.",
        "The table lists the three kinds, with one example each and what a failure shows.",
      ],
      table: {
        caption: "Three kinds of behavioural test",
        cols: ["Test", "What changes", "What must happen", "Example", "A failure shows"],
        rows: [
          ["Minimum functionality", "Nothing: one simple, clear input", "The model gets the easy case right", "“I love it” is positive", "A basic skill is missing"],
          ["Invariance", "Something that should not matter", "The output stays the same", "A new name or an added typo keeps the label", "The model leans on a surface cue"],
          ["Directional expectation", "Something that should matter", "The output moves the expected way", "Adding “terrible” never raises a positive score", "The model ignores a meaningful word"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Robust means steady under harmless edits and responsive to meaningful ones.",
        "A drop is clean accuracy minus perturbed accuracy, so quote both.",
        "Behavioural tests: minimum functionality, invariance, directional.",
        "Overall accuracy is weighted by size and hides small weak slices.",
        "Debug the data first: noise, duplicates, leaks, shortcuts.",
        "Keep fixed failures as a regression suite and rerun it all.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  // New site fields (old site ignores). Numbers are {{placeholders}} from app/src/subjects/u8-3-1.js.
  intuition: {
    text: "Overall accuracy weights each slice by its size, so a small weak slice hardly moves it. Here {{slices.0.cases}} cases score {{n.slices.0.accuracy}} and {{slices.1.cases}} score {{n.slices.1.accuracy}}, giving {{n.overall}}: a healthy number over a slice that gets {{t.rareWrong}} of its cases wrong. Change the rare slice's size or accuracy and watch the overall figure. The rare slice is {{t.caseShare}} of the cases but {{t.errShare}} of the errors.",
    figure: "Two sliders: rare slice size (0 to 500 of 1000 cases) and rare slice accuracy (0 to 1), with the common slice fixed at 0.95. Three bars print the common slice, the rare slice and the overall accuracy, with the gap between the rare slice and the overall figure. A second pair of bars compares the rare slice's share of cases with its share of errors. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A sentiment classifier scores {{n.drop.clean}} accuracy on a test set of reviews and {{n.drop.perturbed}} on the same inputs with typos added (one word edited, {{t.edit.0}}). Find the drop, and the relative drop as a decimal to four places and as a percentage to one place. Further part follows: a second test set in two slices, its overall accuracy and where its errors come from.`,
    steps: [
      {
        label: "Accuracy on the clean test set",
        calc: T`test set of reviews, for example “{{typo.0.clean}}”
clean accuracy = {{n.drop.clean}}`,
        why: "Run the model on the test set exactly as it is. This is the baseline that every later number is compared with.",
      },
      {
        label: "Accuracy on the perturbed test set",
        calc: T`same reviews with a typo added, for example “{{typo.0.typo}}”
perturbed accuracy = {{n.drop.perturbed}}`,
        why: "The inputs are the same and only the harmless change differs, so any fall is caused by the change.",
      },
      {
        label: "The drop",
        formula: T`\Delta=\text{acc}_{\text{clean} }-\text{acc}_{\text{pert} }`,
        inWords: "the clean accuracy minus the accuracy on the same inputs after the change.",
        calc: T`drop = {{n.drop.clean}} - {{n.drop.perturbed}} = {{n.drop.absolute}}`,
        why: "A robust model keeps this number small.",
      },
      {
        label: "The drop as a share of the clean score",
        formula: T`r=\dfrac{\Delta}{\text{acc}_{\text{clean} } }`,
        inWords: "the drop divided by the clean accuracy: the share of the model's accuracy that the change removed.",
        calc: T`relative drop = {{n.drop.absolute}} / {{n.drop.clean}} = {{f.drop.relative}}, or {{t.relative}}`,
        why: "The same absolute drop is a bigger share of a weaker model's score, so the share compares models fairly.",
      },
      {
        ask: T`Part 2: {{slices.0.cases}} {{slices.0.name}} cases score {{n.slices.0.accuracy}}, {{slices.1.cases}} {{slices.1.name}} cases score {{n.slices.1.accuracy}}. Find the overall accuracy and the error shares.`,
        label: "A second test set, in two slices: correct cases in each",
        formula: T`\text{correct in slice }k=n_k\,a_k`,
        inWords: "a slice's size times its accuracy is the number of cases it gets right.",
        calc: T`{{slices.0.name}}: {{slices.0.cases}} × {{n.slices.0.accuracy}} = {{correct.0}}
{{slices.1.name}}: {{slices.1.cases}} × {{n.slices.1.accuracy}} = {{correct.1}}`,
        why: "Working in whole cases keeps the next step to one division.",
      },
      {
        label: "Overall accuracy",
        formula: T`\text{acc}_{\text{all} }=\dfrac{\sum_k n_k\,a_k}{\sum_k n_k}`,
        inWords: "add the correct cases of every slice and divide by all the cases.",
        calc: T`({{correct.0}} + {{correct.1}}) / {{cases}} = {{n.overall}}`,
        why: "The big slice counts for more, so a small weak slice hardly shows in this number.",
      },
      {
        label: "Where the errors come from",
        formula: T`\text{errors in slice }k=n_k-n_k\,a_k\qquad\text{error share}=\dfrac{\text{errors in the slice} }{\text{all errors} }`,
        inWords: "a slice's errors are its cases minus its correct cases; its share is those errors over all errors.",
        calc: T`errors: {{slices.0.cases}} - {{correct.0}} = {{errors.0}} and {{slices.1.cases}} - {{correct.1}} = {{errors.1}}
{{slices.1.name}} slice: {{slices.1.cases}} / {{cases}} = {{t.caseShare}} of the cases, {{errors.1}} / {{errTotal}} = {{f.errShare}} of the errors
{{slices.0.name}} slice: {{errors.0}} / {{errTotal}} = {{f.errShareCommon}} of the errors`,
        why: "The small slice causes more than its share of the failures. These failing cases go into the regression suite.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Run the model on the clean test set: accuracy {{n.drop.clean}}." },
      { caption: "Apply a harmless change to the same inputs, for example {{t.edit.0}}: the label should not change." },
      { caption: "Run the model again on the perturbed inputs: accuracy {{n.drop.perturbed}}." },
      { caption: "Subtract: the drop is {{n.drop.clean}} - {{n.drop.perturbed}} = {{n.drop.absolute}}, which is {{t.relative}} of the clean score." },
      { caption: "A second test set, in two slices: {{slices.0.cases}} cases at {{n.slices.0.accuracy}} and {{slices.1.cases}} cases at {{n.slices.1.accuracy}}." },
      { caption: "Weight by size: ({{correct.0}} + {{correct.1}}) / {{cases}} = {{n.overall}}, which hides the weak slice." },
      { caption: "Keep the {{errTotal}} failing cases as a regression suite: {{errors.1}} of them come from the rare slice." },
    ],
  },
  check: [
    {
      q: "A sentiment model should keep its label when a name in a review is changed, but flip it when “not” is added. Which test checks the first kind of change?",
      options: [
        "A minimum functionality test, which checks one clear and simple input.",
        "An invariance test, which edits the input in a way that must keep the label.",
        "A directional test, which changes the input so that the output must move one way.",
        "A slice test, which reports accuracy separately for each group of inputs.",
      ],
      answer: 1,
      why: [
        "Not correct: a minimum functionality test uses one clear input, such as “I love it”. It does not edit an input to see whether the label holds.",
        "Correct: a name should not matter, so the edit must leave the label alone. The rule has to be decided in advance: “not” changes the label, a name does not.",
        "Not correct: a directional test adds something such as “terrible” and expects the output to move. A name change should not move it at all.",
        "Not correct: a slice test groups the inputs that exist. It does not edit any input.",
      ],
    },
    {
      q: "A report says that the model scores {{n.drop.perturbed}} on text with typos. Why can you not yet call the model fragile?",
      options: [
        "Typos cannot change accuracy, so a lower score must come from something else.",
        "A score on perturbed text cannot be compared with any other score on the model.",
        "The clean score on the same inputs is missing, and the drop from it shows fragility.",
        "One perturbed score is enough, because the typos already prove that the model is weak.",
      ],
      answer: 2,
      why: [
        "Not correct: typos can lower accuracy, and measuring that is the point of the test. Here the score after typos is {{n.drop.perturbed}}.",
        "Not correct: it can be compared with the clean score on the same inputs, {{n.drop.clean}} here, and that comparison is the whole test.",
        "Correct: {{n.drop.perturbed}} means little alone. Beside the clean {{n.drop.clean}} it is a drop of {{n.drop.absolute}}, which is {{t.relative}} of the clean score.",
        "Not correct: a perturbed score proves nothing without a baseline. A model that was only a little better on clean text would have barely dropped.",
      ],
    },
    {
      q: "A test set has two slices: {{input.common}} and {{input.rare}}. What is the overall accuracy?",
      compute: true,
      options: [
        "The plain mean of the two slice accuracies, whatever their sizes",
        "The accuracy of the larger slice alone, since it holds most cases",
        "The gap between the two slice accuracies, large slice minus small",
        "All correct answers added, then divided by all of the cases",
      ],
      answer: 3,
      why: [
        "Not correct: the plain mean is {{f.alt.mean}}. It gives both slices the same weight, but the larger slice holds more of the cases and must count for more.",
        "Not correct: the larger slice alone gives {{f.alt.large}}. It ignores the {{alt.cases.1}} cases of the smaller slice.",
        "Not correct: the gap is {{f.alt.gap}}. It compares the slices; it is not a score over the cases.",
        "Correct: {{alt.cases.0}} × {{n.alt.accuracy.0}} = {{alt.correct.0}} and {{alt.cases.1}} × {{n.alt.accuracy.1}} = {{alt.correct.1}}, so ({{alt.correct.0}} + {{alt.correct.1}}) / {{alt.total}} = {{f.alt.overall}}.",
      ],
    },
    {
      q: "Some test sentences also appear in the training data. What happens to the test score?",
      options: [
        "It is inflated, because the model has seen those sentences, so the score overstates its accuracy.",
        "It is deflated, because repeated sentences confuse the model and lower its accuracy on them.",
        "It is unchanged, because the model scores every test sentence on its own, whatever it saw in training.",
        "It stays honest as long as the repeated sentences are a small share of the test set as a whole.",
      ],
      answer: 0,
      why: [
        "Correct: a model can score well on sentences it has already seen. Remove duplicates before you split the data, so the test set measures new text.",
        "Not correct: seeing a sentence in training usually helps the model on that sentence, so the score rises and does not fall.",
        "Not correct: the score depends on what the model has seen. A leaked sentence is answered from memory, not from skill.",
        "Not correct: even a small leak inflates the score a little, and there is no safe share. The fix is to remove the duplicates.",
      ],
    },
    {
      q: "The regression suite holds {{errTotal}} failing cases. You fix one, retrain, and the new model passes that case. What next?",
      options: [
        "Ship the model, since the case you fixed was the only failure that mattered.",
        "Retest only the case you fixed, since the other cases were not edited.",
        "Rerun the whole suite, because fixing one failure can break another.",
        "Delete the fixed case from the suite, since it can no longer fail.",
      ],
      answer: 2,
      why: [
        "Not correct: the other failing cases still matter, and the retrained model may fail new ones. Check before shipping.",
        "Not correct: retraining changes the whole model, not one case. The cases you did not edit can change too.",
        "Correct: a retrained model can lose what the old one did well. Rerunning the whole suite catches a fix that breaks another case.",
        "Not correct: a fixed case is the one most worth keeping. It stops the same failure from coming back later.",
      ],
    },
  ],
  data: {
    drop: { clean: 0.92, perturbed: 0.78 },
    slices: [{ name: "common", cases: 900, accuracy: 0.95 }, { name: "rare", cases: 100, accuracy: 0.5 }],
    // Illustrative, authored: two sentences before and after a typo.
    typo: [
      { clean: "The food was great", typo: "The food was graet" },
      { clean: "I love this phone", typo: "I lvoe this phone" },
    ],
    // Illustrative slider ranges: rare slice size (common takes the rest) and its accuracy.
    slider: {
      size: { min: 0, max: 500, step: 100 },
      acc: { min: 0, max: 1, step: 0.1 },
    },
    // Illustrative, authored: slices for the Check compute question.
    alt: { slices: [{ name: "common", cases: 800, accuracy: 0.96 }, { name: "rare", cases: 200, accuracy: 0.6 }] },
    computed: {
      "drop.absolute": "clean - perturbed = 0.14",
      "drop.relative": "(clean - perturbed) / clean = 0.1522",
      "slices.overall": "(900 * 0.95 + 100 * 0.50) / 1000 = 0.905",
      "slices.errors": "errors = [45, 50], total 95; rare share of cases 0.1, of errors 0.5263",
      "alt.overall": "(800 * 0.96 + 200 * 0.60) / 1000 = (768 + 120) / 1000 = 0.888; plain mean 0.78, large slice 0.96, gap 0.36",
      "slider.start": "rare size 100 at accuracy 0.5 is the worked slices: overall 0.905",
    },
  },
};
