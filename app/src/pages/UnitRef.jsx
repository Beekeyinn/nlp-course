import { unitMaterials } from "../../../js/unitMaterials.js";

/** Reference-file line for a unit overview; renders nothing when the unit has no mapped files. */
export function UnitRef({ unitId }) {
  const names = Object.hasOwn(unitMaterials, unitId) ? unitMaterials[unitId] : [];
  if (names.length === 0) return null;
  return (
    <p className="unit-ref">
      <span className="unit-ref-label">Reference file(s):</span> {names.join(", ")}
    </p>
  );
}
