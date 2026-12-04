import { useId } from "react";
import type { Organ } from "../i18n/merge";
import type { UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { OrganArt } from "./OrganArt";

export function Measure({ children }: { children: string }) {
  return <bdi dir={/^[\d(]/.test(children.trim()) ? "ltr" : "auto"}>{children}</bdi>;
}

export function OrganComparison({ organ, reference, options, onSelectReference, t }: {
  organ: Organ;
  reference: Organ;
  options?: Organ[];
  onSelectReference?: (id: OrganId) => void;
  t: UiDictionary;
}) {
  const selectId = useId();
  const choices = options?.filter((item) => item.id !== organ.id) ?? [];
  const rows = [
    { label: t.nav.systems, current: organ.system, other: reference.system },
    { label: t.compare.primaryRole, current: organ.function, other: reference.function },
    { label: t.info.size, current: organ.size, other: reference.size },
    { label: t.info.weight, current: organ.weight, other: reference.weight },
    { label: t.info.location, current: organ.location, other: reference.location },
    { label: t.info.bloodSupply, current: organ.bloodSupply, other: reference.bloodSupply },
  ];
  return (
    <>
      {onSelectReference && choices.length > 0 && (
        <div className="comparison-picker">
          <label htmlFor={selectId}>{t.compare.reference}</label>
          <select id={selectId} value={reference.id} onChange={(event) => onSelectReference(event.target.value as OrganId)}>
            {choices.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.system}
              </option>
            ))}
          </select>
        </div>
      )}
      <table className="organ-comparison">
        <thead>
          <tr>
            <td />
            {[organ, reference].map((item) => (
              <th key={item.id} scope="col">
                <OrganArt organ={item} asset="thumb" alt="" size={64} />
                {item.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, current, other }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td><Measure>{current}</Measure></td>
              <td><Measure>{other}</Measure></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
