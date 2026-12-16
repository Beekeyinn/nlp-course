import RagFlow from "./rag-flow.jsx";

/** See-it figure for 6.3.1: one question through a closed-book lane and a retrieval lane, each checked against the corpus (8 steps). */
export default function See631({ step = 0, values, animate = true }) {
  return <RagFlow data={values.rag} lanes={["closed", "rag"]} step={step} animate={animate} label="Closed book against RAG on one question" />;
}
