// Part builders shared by the Unit 7 and Unit 9 pages. examItem (with tol) lives in js/units/u1/parts.js; re-exported so imports stay stable.
export { examItem } from "../u1/parts.js";

// Theory items marked reactOnly (table, Remember recap, late additions) were never on the old pages.
export const oldTheory = (subject) => ({ ...subject, theory: subject.theory.filter((it) => !it.reactOnly) });
