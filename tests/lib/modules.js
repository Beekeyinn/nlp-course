// Module discovery shared by every test. A module is built when js/modules/<id>.js exists.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modules } from "../../js/modules/registry.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const moduleFile = (id) => path.join(ROOT, "js/modules", `${id}.js`);

/** Registry entries with { built, skip }; skip holds the visible reason when not built. */
export function listModules() {
  return modules.map((m) => {
    const built = existsSync(moduleFile(m.id));
    return { ...m, built, skip: built ? null : `js/modules/${m.id}.js not built yet` };
  });
}
