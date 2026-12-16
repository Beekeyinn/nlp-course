// Exam focus data for the React app. Pure re-exports: topics, questions, papers, live values.
// Source modules stay in js/units/focus (the old site still reads them); nothing here has DOM.
export { focusGroups, focusTopics, topicById } from "../units/focus/text/topics.js";
export { questions, questionById, questionsByTopic } from "../units/focus/text/questions.js";
export { papers, paperById } from "../units/focus/text/papers.js";
export { computeQuestion, partSpec } from "../units/focus/compute.js";
export { MOCK_ID, MOCK_OLD_PAGE, MOCK_PAGE, MOCK_RULES, MOCK_TITLE, TOPIC_WEIGHTS, drawMock, mockPaper, paperFromRecord, parseSeed, randomSeed, restoreMock } from "./mock.js";
