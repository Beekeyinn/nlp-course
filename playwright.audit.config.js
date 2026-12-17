// Same as playwright.app.config.js but runs the throwaway _*.spec.js measure specs.
import base from "./playwright.app.config.js";

export default { ...base, testIgnore: [] };
