// Module discovery shared by every test. A module is built when js/modules/<id>.js exists.
// Old module checks run only for modules that are not redirected: once redirectFor(id) names a subject page, the module is covered by that page.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modules } from "../../js/modules/registry.js";
import { pages, redirectFor, units } from "../../js/curriculum.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const moduleFile = (id) => path.join(ROOT, "js/modules", `${id}.js`);

/**
 * Registry entries with { built, skip }; skip holds the visible reason when not built.
 * Redirected modules are left out unless includeRedirected is true (the Python bridge test needs them).
 */
export function listModules({ includeRedirected = false } = {}) {
  return modules
    .filter((m) => includeRedirected || !redirectFor(m.id))
    .map((m) => {
      const built = existsSync(moduleFile(m.id));
      return { ...m, built, skip: built ? null : `js/modules/${m.id}.js not built yet` };
    });
}

const builtUnits = new Set(units.filter((u) => u.built).map((u) => u.id));

/** Subject pages of every built unit, in teaching order (from js/curriculum.js). */
export const subjectPages = () => pages.filter((p) => p.kind === "subject" && builtUnits.has(p.unitId));

/** Check pages of every built unit, in teaching order. */
export const checkPages = () => pages.filter((p) => p.kind === "check" && builtUnits.has(p.unitId));
