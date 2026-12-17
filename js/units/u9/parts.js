// Old-page filters. oldTheory is shared with Unit 7; reactOnly exam problems were never on the old pages.
export { oldTheory } from "../u7/parts.js";

export const oldExam = (subject) => (subject.exam || []).filter((it) => !it.reactOnly);
