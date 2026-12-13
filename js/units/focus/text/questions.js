// data.computed strings only describe each value; never evaluated.
// Real calls live in js/units/focus/compute.js.
import { questionsLanguage } from "./questions-language.js";
import { questionsAttention } from "./questions-attention.js";
import { questionsApplications } from "./questions-applications.js";

export const questions = [...questionsLanguage, ...questionsAttention, ...questionsApplications];

export const questionById = Object.fromEntries(questions.map((q) => [q.id, q]));

export const questionsByTopic = questions.reduce((acc, q) => {
  (acc[q.topic] ||= []).push(q);
  return acc;
}, {});
