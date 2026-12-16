import { createContext, useContext } from "react";
import { useStoredChoice } from "./useStoredChoice.js";

const MODE = ["full", "important"];

// Persists "nlp.important"; default "full" (everything shown).
export function useImportantMode() {
  return useStoredChoice("nlp.important", MODE, "full");
}

// Layout provides { on, set }. set = announcing setter (polite status). Default = off, no-op: tests and pages render without a provider.
export const ImportantModeContext = createContext({ on: false, set: () => {} });
export const useImportantOnly = () => useContext(ImportantModeContext);
