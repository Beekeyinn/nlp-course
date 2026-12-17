// 9.1.3 Privacy and data governance. Moderate depth. k-anonymity and Laplace scale are plain arithmetic.
// Old fields feed js/pages/u9-1-3.js. New fields (intuition on) use {{x}} filled by app/src/subjects/u9-1-3.js.
const T = String.raw;

export const subject = {
  id: "u9-1-3",
  title: "Privacy and data governance",
  theory: [
    {
      label: "Where privacy leaks",
      points: [
        "Privacy can leak in three places: the prompt, the model, and the outputs and logs.",
        "In the prompt, a user pastes private data into a public tool that may store it or learn from it.",
        "In the model, which can memorise training text.",
        "Public AI tools are not private, so if unsure, do not enter it.",
      ],
      figure: "A prompt box with a lock icon removed, a model with a memory bubble, and a log file, each linked to a leak arrow.",
      pitfalls: [
        { lead: "A chat history is data too.", text: "Prompts may be stored by the service. Never paste confidential, personal or proprietary text into a public tool." },
      ],
    },
    {
      label: "Models can memorise",
      points: [
        "A large language model can reproduce rare training strings, such as an email address or phone number, when given the right prefix (Carlini et al. 2021).",
        "Repeated text is memorised more.",
        "So training data needs cleaning and prompts need care, since what goes in may come out.",
      ],
      figure: "A prompt prefix leading a model to complete a hidden record; the repeated-text count rises beside the completion probability.",
    },
    {
      label: "k-anonymity",
      points: [
        "A release is k-anonymous if every record shares its quasi-identifiers (age band, postcode) with at least k - 1 others.",
        "Six records in groups of 3, 2 and 1 give k = min(3, 2, 1) = 1: one person is unique.",
        "Merging the single record into the pair gives groups 3 and 3: k = 3.",
      ],
      formula: T`k=\min_{g}\ |g|`,
      inWords: "the size of the smallest group of records that look identical on the identifying columns; larger means safer.",
      symbols: [
        { sym: "$k$", means: "the k of the release: the size of its smallest group" },
        { sym: "$\\min_{g}$", means: "the smallest value taken over every group g" },
        { sym: "$g$", means: "one group: records that look identical on the identifying columns" },
        { sym: "$|g|$", means: "how many records group g holds" },
      ],
      figure: "A table of six records coloured by group with the smallest group highlighted, then merged so that two equal groups remain.",
      pitfalls: [
        { lead: "Removing names is not anonymising.", text: "A rare combination of age, place and job can identify a person. Check the smallest group, as in k-anonymity." },
        { lead: "k only counts identical groups.", text: "k = 3 does not mean the records are safe from every attack. Other columns can still reveal a sensitive value." },
      ],
    },
    {
      label: "Differential privacy, conceptually",
      points: [
        "Differential privacy adds noise so the result barely changes if one person joins or leaves.",
        "A count changes by at most 1 per person, so Laplace noise has scale sensitivity / ε.",
        "ε = 0.5 gives scale 2 and ε = 1 gives scale 1.",
        "Smaller ε means more noise and more privacy.",
      ],
      formula: T`\text{scale}=\dfrac{\Delta f}{\varepsilon}`,
      inWords: "noise grows with how much one person can change the answer and shrinks as you accept a weaker privacy guarantee.",
      symbols: [
        { sym: "$\\text{scale}$", means: "the Laplace noise scale: how widely the added noise spreads" },
        { sym: "$\\Delta f$", means: "the sensitivity: the most one person can change the answer to the query" },
        { sym: "$\\varepsilon$", means: "the privacy budget; a smaller value adds more noise and gives more privacy" },
      ],
      figure: "Two histograms of a noisy count for epsilon 0.5 and 1, the first wider; a slider for epsilon moves between them.",
      pitfalls: [
        { lead: "More noise is not free.", text: "A smaller epsilon protects more but makes results less accurate. State both." },
      ],
    },
    {
      label: "Governance in practice",
      points: [
        "Governance sets the rules: what data may go into which tool, who can access it, how long it is kept, and who approves tools.",
        "Use organisation-approved enterprise platforms, not public tools, for confidential data.",
        "Limit what an AI agent can read and do, and check third-party vendors.",
        "Keep consent and deletion records.",
      ],
      figure: "A decision tree: is the data confidential, then use an approved platform; if unsure, do not enter.",
    },
    {
      label: "Two ways to protect people compared",
      reactOnly: true,
      points: [
        "The two methods protect different things. The table sets them side by side.",
        "Treat it as a guide: real releases often combine several safeguards.",
      ],
      table: {
        caption: "k-anonymity against differential privacy",
        cols: ["Aspect", "k-anonymity", "Differential privacy"],
        rows: [
          ["What it protects", "A released table of records: no record stands out", "The answer to a query: one person barely changes it"],
          ["How it works", "Widen the identifying columns until groups are large", "Add random noise to the answer"],
          ["Its parameter", "k, the size of the smallest group; larger is safer", "ε, the privacy budget; smaller is safer"],
          ["Its cost", "The columns lose detail, so the data is less useful", "The answers get noisier, so they are less accurate"],
          ["A limit to remember", "Other columns can still reveal a sensitive value", "A smaller ε protects more but costs accuracy"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Privacy leaks through prompts, the model and its logs.",
        "k is the size of the smallest group of identical records.",
        "To raise k, widen every column that makes a record unique.",
        "Smaller ε means more noise, more privacy and less accuracy.",
        "Confidential data stays out of public tools; if unsure, do not enter it.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "Six records are grouped by age band and postcode into groups of sizes 3, 2 and 1. (6 marks)",
      parts: [
        {
          ask: "What is k for this release, and who is at risk?",
          marks: 2,
          answer: "1 mark: k = min({{t.sizesBefore}}) = {{kBefore}}, the size of the smallest group. 1 mark: that record stands alone, so it is unique and that person can be re-identified.",
          check: { label: "k (1 number)", expectedKey: "exK", steps: ["k is the size of the smallest group."] },
        },
        {
          ask: "Show how to reach k = 3.",
          marks: 2,
          answer: "1 mark: the single record differs from the group of {{sizesBefore.1}} in both the age band and the postcode, so widening one column alone leaves it unique. 1 mark: widen both until it matches; the groups become {{t.sizesAfter}}, so k = {{kAfter}}.",
        },
        {
          ask: "State one cost.",
          marks: 2,
          answer: "1 mark: generalising the columns hides detail, such as the exact age band or postcode. 1 mark: so the data is less useful for analysis.",
        },
      ],
    },
    {
      prompt: "Explain why public AI tools are a data-leakage risk and what governance should require. (8 marks)",
      parts: [
        {
          ask: "Explain the risk.",
          marks: 3,
          answer: "1 mark: public AI tools may store, learn from or expose the prompts. 1 mark: so confidential or personal data pasted into them can leave the organisation. 1 mark: models can also memorise rare training strings and repeat them.",
        },
        {
          ask: "Give three governance rules.",
          marks: 3,
          answer: "1 mark: never enter confidential, personal or proprietary data into public tools; if unsure, do not enter. 1 mark: use organisation-approved enterprise platforms. 1 mark: review what data and systems an AI agent can access and assess third-party vendors; keeping consent and deletion records also counts.",
        },
        {
          ask: "Compute the Laplace noise scale for a count query with epsilon = 0.5.",
          marks: 2,
          answer: "1 mark: the sensitivity of a count is {{sens}}, since one person changes it by at most {{sens}}. 1 mark: scale = {{sens}} / {{n.eps.0}} = {{n.scale.0}}.",
          check: { label: "Noise scale (1 number)", expectedKey: "exScale", steps: ["Scale = sensitivity / ε."] },
        },
      ],
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u9-1-3.js.
  intuition: {
    text: "A release is only as private as its smallest group of identical records. With age band and postcode as given, the groups are {{t.sizesBefore}}, so k is {{kBefore}}. Widening one column alone leaves k at {{kOne}}; widening both gives groups {{t.sizesAfter}} and k {{kAfter}}. A count query gets Laplace noise of scale sensitivity / ε: ε = {{n.eps.0}} gives scale {{n.scale.0}} and ε = {{n.eps.1}} gives {{n.scale.1}}, so a smaller ε adds more noise.",
    figure: "Two checkboxes, widen the age band and cut the postcode, over a table of six records with each group size and the word smallest on the smallest group; groups and k printed. Then an ε slider with the Laplace density for that ε drawn solid against ε = 1 dashed, scale and peak printed. A polite live line per control repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A release holds {{count}} records, each with an age band and a postcode: {{t.rec.0}}; {{t.rec.1}}; {{t.rec.2}}; {{t.rec.3}}; {{t.rec.4}}; {{t.rec.5}}. Find k, the size of the smallest group of identical records. Then widen the bands {{ageFrom.0}} and {{ageFrom.1}} to {{wideAge}} and the postcodes {{t.postFrom}} to {{wideCode}}, group again and find k. A second part follows.`,
    steps: [
      {
        label: "List the records",
        calc: T`{{t.rec.0}}
{{t.rec.1}}
{{t.rec.2}}
{{t.rec.3}}
{{t.rec.4}}
{{t.rec.5}}`,
        why: "Each record is an id with an age band and a postcode. Read together, these two columns can single a person out, so they are the columns to group on.",
      },
      {
        label: "Group the records that look identical",
        calc: T`{{t.before.0}}
{{t.before.1}}
{{t.before.2}}`,
        why: "Two records share a group only when every identifying column matches. A record that differs in either column goes to another group.",
      },
      {
        label: "Take the smallest group",
        formula: T`k=\min_{g}\ |g|`,
        inWords: "count the records in each group and keep the smallest count; that count is k.",
        calc: T`group sizes $|g|$: {{t.sizesBefore}}
$k$ = min({{t.sizesBefore}}) = {{kBefore}}
smallest group: {{t.smallestBefore}}`,
        why: "The weakest group sets the guarantee. A person who is alone in a group is unique, however large the other groups are.",
      },
      {
        label: "Widen both columns",
        calc: T`age band: {{ageFrom.0}} and {{ageFrom.1}} become {{wideAge}}
postcode: {{t.postFrom}} become {{wideCode}}`,
        why: "The single record differs from the pair in both columns, so widening only one leaves it alone. Both must be widened until it matches.",
      },
      {
        label: "Group again and take the smallest",
        formula: T`k=\min_{g}\ |g|`,
        inWords: "the same rule on the widened table: the smallest group size is the new k.",
        calc: T`{{t.after.0}}
{{t.after.1}}
$k$ = min({{t.sizesAfter}}) = {{kAfter}}`,
        why: "The smallest group now holds {{kAfter}} records, so no one stands alone. The cost is detail: the age bands and postcodes are less exact.",
      },
      {
        ask: T`Part 2: a count query has sensitivity {{sens}}. Find the Laplace noise scale for $\varepsilon$ = {{n.eps.0}} and for $\varepsilon$ = {{n.eps.1}}.`,
        label: "Find the noise scale for a count query",
        formula: T`\text{scale}=\dfrac{\Delta f}{\varepsilon}`,
        inWords: "divide the most one person can change the answer by the privacy budget to get the noise scale.",
        calc: T`$\Delta f$ = {{sens}}
$\varepsilon$ = {{n.eps.0}}: scale = {{sens}} / {{n.eps.0}} = {{n.scale.0}}
$\varepsilon$ = {{n.eps.1}}: scale = {{sens}} / {{n.eps.1}} = {{n.scale.1}}`,
        why: "A smaller ε gives a larger scale, so more noise and more privacy, at the cost of accuracy.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Read the table: {{count}} records, each with an age band and a postcode." },
      { caption: "Pick the identifying columns: {{ageN}} different age bands and {{postN}} different postcodes appear." },
      { caption: "Group identical rows: the group sizes are {{t.sizesBefore}}." },
      { caption: "Take the smallest group: k = {{kBefore}}, and {{t.smallestBefore}} stands alone." },
      { caption: "Widen both columns: ages {{ageFrom.0}} and {{ageFrom.1}} become {{wideAge}}, and postcodes {{t.postFrom}} become {{wideCode}}." },
      { caption: "Group again: the sizes are now {{t.sizesAfter}}." },
      { caption: "Take the smallest group again: k = {{kAfter}}." },
      { caption: "Now a count query with sensitivity {{sens}}: ε = {{n.eps.0}} gives scale {{n.scale.0}} and ε = {{n.eps.1}} gives scale {{n.scale.1}}." },
    ],
  },
  check: [
    {
      q: "Six records fall into groups of {{t.sizesBefore}}. Why is k the size of the smallest group, not the mean group size or the total?",
      options: [
        "The mean is the fairest measure, so k would be {{n.kMean}}, the average size of the groups.",
        "The total shows how many people are covered, so k would be the {{count}} records in the release.",
        "The person in the smallest group is easiest to single out, so it sets the guarantee.",
        "Large groups are the riskiest, so k is taken from the largest group and not the smallest.",
      ],
      answer: 2,
      why: [
        "Not correct: an average hides the worst case. The mean of {{t.sizesBefore}} is {{n.kMean}}, yet one record is still alone in its group, so k is {{kBefore}}.",
        "Not correct: the total counts every record however it is grouped. All {{count}} records could include one that stands alone, so the total says nothing about how well each person is hidden.",
        "Correct: a release is only as private as its weakest group. The smallest group holds {{kBefore}} record, so k = min({{t.sizesBefore}}) = {{kBefore}}.",
        "Not correct: the reasoning runs the other way. A larger group hides a person among more people. The largest group, {{kMax}}, would overstate the privacy.",
      ],
    },
    {
      q: "A table drops every name but keeps the age band and the postcode. Why can it still identify someone?",
      options: [
        "A rare mix of age band and postcode can match one person, so it can be re-identified.",
        "Dropping the names makes every group larger, so the smallest group is no longer a worry.",
        "Identification needs at least three columns, so a table with two columns is always safe.",
        "Only the model can identify a person, so a released table is safe whatever it contains.",
      ],
      answer: 0,
      why: [
        "Correct: names are not the only way in. In the six records, {{t.smallestBefore}} is alone in its group, so its age band and postcode appear nowhere else.",
        "Not correct: the groups are made from the age band and the postcode, which the names never entered. Dropping names leaves the group sizes at {{t.sizesBefore}}.",
        "Not correct: no number of columns is safe by itself. Two columns that few records share are enough to single a record out, as {{t.smallestBefore}} shows.",
        "Not correct: a released table can be matched with other data without any model. The groups of {{t.sizesBefore}} are a property of the table itself.",
      ],
    },
    {
      q: "A count query has sensitivity {{input.sensitivity}} and privacy budget ε = {{input.epsilon}}. What is the Laplace noise scale?",
      compute: true,
      options: [
        "Multiply the sensitivity by ε",
        "Ignore ε and keep the sensitivity",
        "Subtract ε from one, reading ε as a probability",
        "Divide the sensitivity by ε",
      ],
      answer: 3,
      why: [
        "Not correct: multiplying gives {{f.alt.product}}, a scale that would shrink as ε falls. A smaller ε means more noise, so the scale must grow.",
        "Not correct: keeping the sensitivity gives {{f.alt.ignored}} and leaves ε out. Halving ε must double the noise, so ε has to enter the scale.",
        "Not correct: one minus ε is {{f.alt.complement}}, which reads ε as a probability. ε is a privacy budget, and the scale is the sensitivity over ε.",
        "Correct: scale = {{input.sensitivity}} / {{input.epsilon}} = {{f.alt.scale}}. A small ε of {{input.epsilon}} means a wide spread of noise.",
      ],
    },
    {
      q: "ε = {{n.eps.0}} gives scale {{n.scale.0}}, and ε = {{n.eps.1}} gives scale {{n.scale.1}}. What does the smaller ε buy, and what does it cost?",
      options: [
        "Less noise and more privacy, so the answer is both safer and more accurate.",
        "More noise and more privacy, so the answer is safer but less accurate.",
        "More noise and less privacy, so the answer is both riskier and less accurate.",
        "Less noise and less privacy, so the answer is riskier but more accurate.",
      ],
      answer: 1,
      why: [
        "Not correct: noise and privacy rise together. A smaller ε gives scale {{n.scale.0}} against {{n.scale.1}}, which is more noise, so the answer cannot be more accurate.",
        "Correct: scale {{n.scale.0}} is wider than scale {{n.scale.1}}, so one person hides behind more noise. The price is a less accurate answer, so state both.",
        "Not correct: more noise is what buys the privacy. Scale {{n.scale.0}} protects people more than scale {{n.scale.1}}, so privacy does not fall.",
        "Not correct: this describes a larger ε, where the scale falls. The smaller ε here gives the larger scale, {{n.scale.0}} against {{n.scale.1}}.",
      ],
    },
    {
      q: "A model was trained on text that held one unique phone number, and it repeats the number when prompted with its first digits. What does this show, and what should governance do?",
      options: [
        "The model worked the number out by reasoning, so nothing about it was stored in the model.",
        "Only long common phrases are memorised, so a rare number like this cannot be reproduced.",
        "Models can memorise rare training strings, so keep personal data out of training sets.",
        "Once a model has seen the number it is public, so it stops being personal data.",
      ],
      answer: 2,
      why: [
        "Not correct: the model reproduced the exact digits, which reasoning cannot do. A rare string comes back because it was stored in the weights.",
        "Not correct: rare strings such as an email address or phone number can be reproduced given the right prefix. Repetition raises memorisation but is not required.",
        "Correct: a large model can memorise a rare training string and repeat it, so what goes into training data may come out. Clean the data and keep personal data out.",
        "Not correct: a number that leaks from a model is still personal data. Appearing in output does not make it public, and the person is still exposed.",
      ],
    },
  ],
  data: {
    groups: [3, 2, 1],
    merged: [3, 3],
    dp: { sensitivity: 1, epsilons: [0.5, 1], slider: { min: 0.25, max: 2, step: 0.25 }, range: 4 },
    // Illustrative records, authored: [id, age band, postcode]. Groups, sizes and k are computed.
    records: [
      ["R1", "30-39", "44600"],
      ["R2", "30-39", "44600"],
      ["R3", "30-39", "44600"],
      ["R4", "40-49", "44600"],
      ["R5", "40-49", "44600"],
      ["R6", "50-59", "44700"],
    ],
    // Illustrative count query for the Check compute question, authored (not the worked ε).
    altDp: { sensitivity: 1, epsilon: 0.25 },
    computed: {
      "kAnonymity.before": "min([3, 2, 1]) = 1",
      "kAnonymity.after": "min([3, 3]) = 3",
      "dp.scale": "sensitivity / epsilon = [1 / 0.5, 1 / 1] = [2, 1]",
    },
  },
};
