// Every migrated subject: labels required, keys match, real Check strip reads well.
import { createElement } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MIGRATED_SUBJECTS } from "../../../js/units/migrated.js";
import { validateCompute } from "../../../tests/content/validate.js";
import { Check } from "../sections/Check.jsx";
import { registry } from "./registry.js";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

describe("compute.labels on every migrated subject", () => {
  it("covers all 94 migrated subjects", () => {
    expect(MIGRATED_SUBJECTS).toHaveLength(94);
  });

  it.each(MIGRATED_SUBJECTS)("%s: labels required, keys match input, strip reads well", async (id) => {
    const { subject, bind } = await registry[id].load();
    const { values, compute } = bind(subject);

    expect(compute, "bound compute").toBeTruthy();
    expect(compute.labels, "compute.labels").toBeTruthy();
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, id)).toEqual([]);
    for (const [k, l] of Object.entries(compute.labels)) expect(l, `label of ${k}`).not.toContain(",");

    const qs = subject.check ?? [];
    expect(qs.some((q) => q.compute === true), "a compute question").toBe(true);
    const { container } = render(createElement(Check, { questions: qs, values, compute }));
    const strip = container.querySelector(".check-input");
    expect(strip, "strip").toBeTruthy();
    const text = strip.textContent;

    expect(text).not.toMatch(/undefined|NaN|\[object Object\]/);
    const spans = [...strip.querySelectorAll("span")].map((s) => s.textContent);
    expect(spans).toHaveLength(Object.keys(compute.input).length);
    let rest = text;
    for (const [k, v] of Object.entries(compute.input)) {
      const label = compute.labels[k];
      expect(text, `label ${label}`).toContain(`${label} = `);
      const span = spans.find((s) => s.startsWith(`${label} = `));
      expect(span, `span for ${label}`).toBeTruthy();
      if (Array.isArray(v)) expect(span.slice(label.length + 3)).toMatch(/^\[.*\]$/);
      rest = rest.replace(`${label} = `, "");
    }
    for (const [k, label] of Object.entries(compute.labels)) {
      if (k.toLowerCase() === label.toLowerCase()) continue;
      expect(rest, `raw key ${k}`).not.toMatch(new RegExp(`(^|[^A-Za-z0-9_])${esc(k)}\\s*=`));
    }
  });
});
