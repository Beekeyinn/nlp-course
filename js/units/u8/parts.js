// reactOnly theory items (table, Remember, new teaching) were never on the old pages.
export const oldTheory = (subject) => ({ ...subject, theory: subject.theory.filter((it) => !it.reactOnly) });
