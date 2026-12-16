import RagFlow from "./rag-flow.jsx";

/** See-it figure for 6.2.2: both lanes of the RAG pipeline on the handbook question. One stage per step. */
export default function See622({ step = 0, values, animate = true }) {
  if (!values?.rag) throw new Error("6.2.2 See it: values.rag is missing");
  return <RagFlow step={step} animate={animate} data={values.rag} lanes={["index", "query"]} label="RAG pipeline for the review question" />;
}
