// Unit 4 Check questions: text-file choices -> ctx.check specs.
const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });

export const checkQuestions = (check) => check.questions.map(choice);
