// 9.1.1 Ethical issues in NLP and generative AI. Moderate depth. Scenarios reuse js/modules/ethics/data.js SCENARIOS.
const T = String.raw;

export const subject = {
  id: "u9-1-1",
  title: "Ethical issues in NLP and generative AI",
  theory: [
    {
      label: "Helpful, but not risk-free",
      points: [
        "Generative AI writes fluent text quickly, so its output looks reliable.",
        "It can still be inaccurate, biased or misleading.",
        "A person must review the output before it is used or published.",
        "The tool assists; the user stays responsible.",
      ],
      figure: "A fluent paragraph with a check-mark badge removed and a magnifying glass over it; a person's hand approves or rejects.",
      pitfalls: [
        { lead: "Fluent text is not checked text.", text: "A polished answer can contain fabricated facts. Verify claims and sources before using them." },
      ],
    },
    {
      label: "Four key risks",
      points: [
        "Hallucination: incorrect information stated as fact.",
        "Bias: unfair or skewed output.",
        "Misinformation: false or misleading content spread widely, such as phishing or deepfakes.",
        "Data leakage: sensitive information exposed when prompts are stored, learned from or shown to others.",
        "Each risk has a different cause and a different safeguard.",
      ],
      figure: "Four cards in a row, one per risk, with an icon, a one-line meaning and a one-line safeguard.",
    },
    {
      label: "Name the risk in a scenario",
      points: [
        "A scholarship screener scores one ethnic group lower for equal qualifications: bias.",
        "A staff member pastes a confidential report into a public chatbot: data leakage.",
        "A summary cites three papers that do not exist: hallucination.",
        "A polished post carries made-up statistics: misinformation.",
        "Find the main failure, then its cause.",
      ],
      figure: "Four scenario cards on the left joined by lines to four risk labels on the right, as in a matching quiz.",
      pitfalls: [
        { lead: "A scenario can show more than one risk.", text: "Pick the main failure and say why. A pasted confidential report is data leakage even if the summary is good." },
      ],
    },
    {
      label: "Four principles of responsible use",
      points: [
        "Be transparent and accountable: say when AI was used and own the result.",
        "Keep accuracy and integrity: verify facts and sources.",
        "Avoid misuse and plagiarism: do not present AI text as your own work or use it to deceive.",
        "Respect privacy and confidentiality: never enter data you are not allowed to share.",
      ],
      figure: "Four pillars labelled transparency and accountability, accuracy and integrity, no misuse or plagiarism, privacy and confidentiality, under one roof reading accountable use.",
      pitfalls: [
        { lead: "Plagiarism is not only copying.", text: "Presenting AI-written text as your own work, or using it without the disclosure that rules require, is misuse." },
      ],
    },
    {
      label: "Who is accountable",
      points: [
        "The person who produces or publishes AI-assisted content is accountable for it, however it was drafted.",
        "So check facts, check for bias, remove sensitive data, cite sources, and disclose AI use where the rules require it.",
        "An organisation adds policy, approved tools, training and review.",
      ],
      figure: "A chain from the AI draft to a human reviewer to publication, with the reviewer's name attached at the end.",
      pitfalls: [
        { lead: "Do not blame the tool.", text: "The person who publishes the output is accountable. Saying the AI wrote it is not a defence." },
      ],
    },
  ],
  exam: [
    {
      prompt: "Match each scenario with the main risk: hallucination, bias, misinformation or data leakage. (8 marks)",
      parts: [
        { ask: "An AI tool used to screen scholarship applications consistently scores applicants from one ethnic group lower, even when qualifications are similar.", marks: 2, answer: "Bias: it inherits unfair patterns from its training data." },
        { ask: "A staff member pastes a confidential internal report into a public AI chatbot to summarise it.", marks: 2, answer: "Data leakage: public tools may store, learn from or expose prompts." },
        { ask: "A Generative AI tool produces a smooth summary of a paper, with three citations that do not exist.", marks: 2, answer: "Hallucination: it predicts plausible language, not verified facts." },
        { ask: "A polished social media post shared by a colleague includes plausible but fabricated statistics about the university.", marks: 2, answer: "Misinformation: false content that looks convincing and spreads." },
      ],
    },
    {
      prompt: "State the four principles of responsible use of generative AI and who is accountable. (6 marks)",
      parts: [
        { ask: "List the four principles.", marks: 4, answer: "Transparency and accountability; accuracy and integrity; avoiding misuse and plagiarism; respecting privacy and confidentiality." },
        { ask: "Who is accountable for AI-assisted content?", marks: 2, answer: "The person who produces or publishes it is accountable for all content, however it was drafted, so they must review it before use." },
      ],
    },
  ],
  data: {
    risks: ["Bias", "Data leakage", "Hallucination", "Misinformation"],
    scenarios: [
      { id: "A", risk: "Bias" },
      { id: "B", risk: "Data leakage" },
      { id: "C", risk: "Hallucination" },
      { id: "D", risk: "Misinformation" },
    ],
    computed: {
      "scenarioKey": "riskCodes(SCENARIOS) = [1, 2, 3, 4] with codes 1 Bias, 2 Data leakage, 3 Hallucination, 4 Misinformation",
    },
  },
};
