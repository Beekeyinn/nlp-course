// 9.1.3 Privacy and data governance. Moderate depth. k-anonymity and Laplace scale are plain arithmetic.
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
  ],
  exam: [
    {
      prompt: "Six records are grouped by age band and postcode into groups of sizes 3, 2 and 1. (6 marks)",
      parts: [
        { ask: "What is k for this release, and who is at risk?", marks: 2, answer: "k = min(3, 2, 1) = 1. The single record is unique, so that person can be re-identified." },
        { ask: "Show how to reach k = 3.", marks: 2, answer: "Widen the age band or postcode of the single record so that it joins the group of 2. The groups become 3 and 3, so k = 3." },
        { ask: "State one cost.", marks: 2, answer: "Generalising the columns loses detail, so the data is less useful for analysis." },
      ],
    },
    {
      prompt: "Explain why public AI tools are a data-leakage risk and what governance should require. (8 marks)",
      parts: [
        { ask: "Explain the risk.", marks: 3, answer: "Public AI tools may store, learn from or expose the prompts, so confidential or personal data pasted into them can leave the organisation. Models can also memorise rare training strings and repeat them." },
        { ask: "Give three governance rules.", marks: 3, answer: "Never enter confidential, personal or proprietary data into public tools; use organisation-approved enterprise platforms; review what data and systems an AI agent can access and assess third-party vendors; if unsure, do not enter." },
        { ask: "Compute the Laplace noise scale for a count query with epsilon = 0.5.", marks: 2, answer: "Sensitivity of a count is 1, so the scale = 1 / 0.5 = 2." },
      ],
    },
  ],
  data: {
    groups: [3, 2, 1],
    merged: [3, 3],
    dp: { sensitivity: 1, epsilons: [0.5, 1] },
    computed: {
      "kAnonymity.before": "min([3, 2, 1]) = 1",
      "kAnonymity.after": "min([3, 3]) = 3",
      "dp.scale": "sensitivity / epsilon = [1 / 0.5, 1 / 1] = [2, 1]",
    },
  },
};
