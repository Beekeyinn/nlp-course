// Subject-page fixture for tests. Shape follows the designer's subject schema (task-7 report).
// Maths-bearing strings copy the shipped u4-2-2 / u4-2-3 content so tests see the same markup the site ships.
// Author-only strings (theory figure, intuition figure) carry markers so tests can prove they never render.
export const subjectFixture = {
  id: "u4-2-2",
  title: "Scaled dot-product attention",
  theory: [
    {
      label: "Score $x$",
      points: ["Score is $q\\cdot k$", "d = {{d}}"],
      formula: "s = {{s}}",
      inWords: "score is s",
      figure: "FIGDESC",
      pitfalls: [
        // Real lead from js/units/u4/text/u4-2-2.js: maths in the lead, text with maths and a fill.
        {
          lead: "Divide by $\\sqrt{d_k}$, not $d_k$.",
          text: "Here $d_k$ = {{d}}, so the divisor is 1.4142, not {{d}}.",
        },
        // Pitfall with no lead: the callout must render its tag and text and no <strong>.
        { text: "Without a lead the callout shows its tag and text only.", tag: "Note" },
      ],
    },
    {
      label: "Scale",
      points: ["Divide by the root of the key size", "Second point"],
    },
  ],
  intuition: { text: "Look {{d}}", figure: "INTUITIONFIG" },
  workItOut: {
    kind: "calc",
    question: "Find the score $x$ for key size {{d}}. Give it to {{d}} decimals.",
    steps: [
      {
        label: "Score $x$ for the first key",
        formula: "x = \\dfrac{q_1 \\cdot k_1}{\\sqrt{d_k}}",
        inWords: "dot the query with the key, then divide by the root of {{d}}.",
        calc: "$q_1 \\cdot k_1$ = 2·1 + 1·0 = {{s}}",
        why: "because {{d}}",
      },
      { label: "Step two", ask: "Part two: find $x$ again for key size {{d}}.", calc: "x = {{s}}", why: "because {{d}}" },
      { label: "Step three", calc: "x = {{s}}", why: "because {{d}}" },
    ],
  },
};

export const boundFixture = { values: { d: 2, s: 1.41 }, compute: null };
