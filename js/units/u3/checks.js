// Check questions for Unit 3: text-file choices -> ctx.check specs. Numbers in the choices are the text files' own.
export const checkQuestions = (check) =>
  check.questions.map(({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why }));
