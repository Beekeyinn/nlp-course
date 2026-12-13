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
      formula: T`\text{drop}=\text{acc}_{\text{clean}}-\text{acc}_{\text{perturbed}}`,
      inWords: "the loss in accuracy when harmless changes are applied to the same inputs.",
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
  ],
  data: {
    drop: { clean: 0.92, perturbed: 0.78 },
    slices: [{ name: "common", cases: 900, accuracy: 0.95 }, { name: "rare", cases: 100, accuracy: 0.5 }],
    computed: {
      "drop.absolute": "clean - perturbed = 0.14",
      "drop.relative": "(clean - perturbed) / clean = 0.1522",
      "slices.overall": "(900 * 0.95 + 100 * 0.50) / 1000 = 0.905",
    },
  },
};
