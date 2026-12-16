import { useLayoutEffect } from "react";
import { useStoredChoice } from "./useStoredChoice.js";

const THEMES = ["dark", "light"];

/** [theme, setTheme]. Persists "nlp.theme"; mirrors onto <html data-theme>. Layout effect = no flash. */
export function useTheme() {
  const [theme, setTheme] = useStoredChoice("nlp.theme", THEMES, "dark");
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return [theme, setTheme];
}
